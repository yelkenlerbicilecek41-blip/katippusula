(function () {
  window.KA = window.KA || {};

  const CACHE_KEY = 'ka_leaderboard_3min_v1';
  const TOPIC_PREFIX = 'katip_pusula_v1/lb3min';
  const TOPIC_WILD = TOPIC_PREFIX + '/+';
  const MAX_ENTRIES = 50;

  let containerEl = null;
  let transport = null;
  let entriesMap = new Map(); // userId -> { id, name, avatar, words, accuracy, wpm, layout, ts }
  let liveStatus = 'connecting';
  let subscribed = false;

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getTier(words) {
    const w = Number(words) || 0;
    if (w >= 135) return { key: 'derece', label: 'Derece', desc: '135+' };
    if (w >= 110) return { key: 'guvenli', label: 'Güvenli', desc: '110–135' };
    if (w >= 90)  return { key: 'sinirda', label: 'Sınırda', desc: '90–110' };
    return { key: 'elendi', label: 'Elendi', desc: '<90' };
  }

  function isValidEntry(raw) {
    if (!raw || typeof raw !== 'object') return false;
    if (typeof raw.id !== 'string' || raw.id.length < 3 || raw.id.length > 48) return false;
    if (typeof raw.name !== 'string' || raw.name.trim().length < 1 || raw.name.length > 28) return false;
    const words = Number(raw.words);
    if (!Number.isFinite(words) || words < 0 || words > 400) return false;
    return true;
  }

  function loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return;
      list.forEach((it) => {
        if (isValidEntry(it)) upsertLocal(it, false);
      });
    } catch (_) {}
  }

  function saveCache() {
    try {
      const sorted = getSortedEntries().slice(0, MAX_ENTRIES);
      localStorage.setItem(CACHE_KEY, JSON.stringify(sorted));
    } catch (_) {}
  }

  function upsertLocal(raw, shouldRender) {
    if (!isValidEntry(raw)) return false;
    const clean = {
      id: raw.id,
      name: raw.name.trim().slice(0, 24),
      avatar: typeof raw.avatar === 'string' ? raw.avatar.slice(0, 4) : '⚖️',
      words: Math.round(Number(raw.words)),
      accuracy: Math.max(0, Math.min(100, Math.round(Number(raw.accuracy) || 0))),
      wpm: Math.max(0, Math.min(200, Math.round(Number(raw.wpm) || Math.round(Number(raw.words) / 3)))),
      layout: raw.layout === 'Q' ? 'Q' : 'F',
      ts: Number(raw.ts) || Date.now()
    };

    const existing = entriesMap.get(clean.id);
    if (!existing) {
      entriesMap.set(clean.id, clean);
      saveCache();
      if (shouldRender) render();
      return true;
    }

    // Her kullanıcının 3 dakikada yazdığı EN YÜKSEK skor geçerlidir.
    if (clean.words > existing.words) {
      entriesMap.set(clean.id, clean);
      saveCache();
      if (shouldRender) render();
      return true;
    }

    // Aynı skorda daha yüksek doğruluk veya güncel isim/avatar bilgisini güncelle.
    if (clean.words === existing.words && clean.accuracy > existing.accuracy) {
      entriesMap.set(clean.id, clean);
      saveCache();
      if (shouldRender) render();
      return true;
    }

    if ((clean.name !== existing.name || clean.avatar !== existing.avatar) && clean.ts >= existing.ts) {
      existing.name = clean.name;
      existing.avatar = clean.avatar;
      saveCache();
      if (shouldRender) render();
      return true;
    }

    return false;
  }

  function getSortedEntries() {
    return Array.from(entriesMap.values()).sort((a, b) => {
      if (b.words !== a.words) return b.words - a.words;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return a.ts - b.ts;
    });
  }

  function ensureTransport() {
    if (subscribed) return;
    if (!KA.multiplayer || !KA.multiplayer.HybridTransport) {
      liveStatus = 'local';
      return;
    }
    try {
      transport = KA.multiplayer.getSharedTransport
        ? KA.multiplayer.getSharedTransport()
        : new KA.multiplayer.HybridTransport();
      subscribed = true;
      transport.onStatus((st) => {
        liveStatus = st === 'online' ? 'online' : st === 'connecting' ? 'connecting' : 'local';
        updateStatusBadge();
        if (st === 'online') {
          publishCurrentProfileBest();
        }
      });
      transport.subscribe(TOPIC_WILD, (payload) => {
        upsertLocal(payload, true);
      });
      transport.connect();
    } catch (_) {
      liveStatus = 'local';
    }
  }

  function publishEntry(entry) {
    if (!isValidEntry(entry)) return;
    upsertLocal(entry, true);
    if (transport) {
      try {
        transport.publish(`${TOPIC_PREFIX}/${entry.id}`, entry, { retain: true });
      } catch (_) {}
    }
  }

  function publishCurrentProfileBest() {
    if (!KA.storage) return;
    const p = KA.storage.getProfile();
    if (!p || !p.id || !(p.best3MinWords > 0)) return;
    // Son 3 dk denemesinin doğruluğunu bulmaya çalış
    let bestAcc = 0;
    let bestWpm = Math.round(p.best3MinWords / 3);
    if (Array.isArray(p.history)) {
      for (const h of p.history) {
        if (h.durationSec === 180 && h.correctWords === p.best3MinWords) {
          bestAcc = Math.max(bestAcc, h.accuracy || 0);
          bestWpm = Math.max(bestWpm, h.wpm || bestWpm);
        }
      }
    }
    const existing = entriesMap.get(p.id);
    if (existing && existing.words > p.best3MinWords) return;
    publishEntry({
      id: p.id,
      name: p.name || 'Katip',
      avatar: p.avatar || '⚖️',
      words: p.best3MinWords,
      accuracy: bestAcc,
      wpm: bestWpm,
      layout: p.preferredLayout || 'F',
      ts: Date.now()
    });
  }

  function submitScore(payload) {
    if (!KA.storage || !payload) return;
    if (payload.durationSec !== 180) return; // Sadece 3 dakikalık gerçek sınav skorları
    const p = KA.storage.getProfile();
    if (!p || !p.id) return;
    const words = Math.round(Number(payload.correctWords) || 0);
    if (words < 1 || words > 400) return;
    const entry = {
      id: p.id,
      name: p.name || 'Katip',
      avatar: p.avatar || '⚖️',
      words,
      accuracy: Math.max(0, Math.min(100, Math.round(Number(payload.accuracy) || 0))),
      wpm: Math.max(0, Math.min(200, Math.round(Number(payload.wpm) || Math.round(words / 3)))),
      layout: p.preferredLayout || 'F',
      ts: Date.now()
    };
    publishEntry(entry);
  }

  function updateStatusBadge() {
    if (!containerEl) return;
    const badge = containerEl.querySelector('#lb-live-badge');
    if (!badge) return;
    if (liveStatus === 'online') {
      badge.className = 'lb-live-badge online';
      badge.innerHTML = '<i class="lb-dot"></i> Canlı';
      badge.title = 'Diğer kullanıcıların yeni 3 dk skorları anlık olarak güncellenir';
    } else if (liveStatus === 'connecting') {
      badge.className = 'lb-live-badge connecting';
      badge.innerHTML = '<i class="lb-dot"></i> Bağlanıyor';
    } else {
      badge.className = 'lb-live-badge local';
      badge.innerHTML = '<i class="lb-dot"></i> Yerel';
      badge.title = 'Anlık sunucu bağlantısı yoksa skorlar bu tarayıcıda tutulur';
    }
  }

  function render() {
    if (!containerEl) return;
    const list = getSortedEntries();
    const myId = KA.storage ? KA.storage.getProfile().id : '';

    const rowsHtml = list.length === 0
      ? `<div class="lb-empty">
           <strong>Henüz 3 dakikalık gerçek sınav skoru kaydedilmedi.</strong>
           <small>İlk 3 dakikalık sınavı tamamlayıp tabloda <strong>1. sırayı</strong> sen al!</small>
         </div>`
      : `<div class="lb-table-wrap">
           <table class="lb-table" aria-label="3 Dakika Klavye Liderlik Tablosu">
             <thead>
               <tr>
                 <th class="lb-col-rank">#</th>
                 <th>Katip</th>
                 <th class="lb-col-num">3 Dk Net</th>
                 <th class="lb-col-num lb-hide-sm">Doğruluk</th>
                 <th class="lb-col-tier">Durum</th>
               </tr>
             </thead>
             <tbody>
               ${list.map((it, i) => {
                 const tier = getTier(it.words);
                 const isMe = myId && it.id === myId;
                 const rank = i + 1;
                 const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank;
                 return `<tr class="lb-row lb-tier-${tier.key}${isMe ? ' lb-me' : ''}">
                   <td class="lb-col-rank mono">${medal}</td>
                   <td class="lb-col-user">
                     <span class="lb-av">${esc(it.avatar)}</span>
                     <strong class="lb-name">${esc(it.name)}</strong>
                     ${isMe ? '<span class="lb-me-tag">Sen</span>' : ''}
                   </td>
                   <td class="lb-col-num mono"><strong>${it.words}</strong> <small>kelime</small></td>
                   <td class="lb-col-num lb-hide-sm mono">${it.accuracy > 0 ? '%' + it.accuracy : '—'}</td>
                   <td class="lb-col-tier"><span class="lb-tier-pill lb-tier-${tier.key}">${tier.label}</span></td>
                 </tr>`;
               }).join('')}
             </tbody>
           </table>
         </div>`;

    containerEl.innerHTML = `
      <div class="lb-card">
        <div class="lb-head">
          <div class="lb-title-wrap">
            <h3>🏆 Liderlik Tablosu <small>3 Dakika En İyi Skorlar</small></h3>
            <span class="lb-sub">Her kullanıcının 3 dakikada yazdığı en yüksek net kelime skoru sıralanır · ${list.length} gerçek katip</span>
          </div>
          <div class="lb-head-right">
            <span id="lb-live-badge" class="lb-live-badge connecting"><i class="lb-dot"></i> Bağlanıyor</span>
          </div>
        </div>
        <div class="lb-legend" aria-label="Skor Durum Renkleri">
          <span class="lb-leg-pill lb-tier-elendi">&lt; 90 · Elendi</span>
          <span class="lb-leg-pill lb-tier-sinirda">90–110 · Sınırda</span>
          <span class="lb-leg-pill lb-tier-guvenli">110–135 · Güvenli</span>
          <span class="lb-leg-pill lb-tier-derece">135+ · Derece</span>
        </div>
        ${rowsHtml}
      </div>
    `;
    updateStatusBadge();
  }

  function mount(el) {
    if (!el) return;
    containerEl = el;
    loadCache();
    publishCurrentProfileBest();
    render();
    ensureTransport();
  }

  document.addEventListener('ka:profile-updated', () => {
    if (!containerEl) return;
    publishCurrentProfileBest();
    render();
  });

  window.KA.leaderboard = {
    mount,
    submitScore,
    render,
    getTier,
    getEntries: getSortedEntries
  };
})();
