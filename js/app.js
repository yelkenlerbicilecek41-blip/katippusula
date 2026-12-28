(function () {
  window.KA = window.KA || {};

  let activeTab = 'practice';
  let isBooting = true;

  const TAB_TITLES = {
    practice: 'KatipPusula — 2026/2027 Zabıt Katipliği Klavye Sınavı Simülatörü',
    coach: 'Kişisel Koç & Hata Analizi | KatipPusula',
    lessons: 'F & Q Klavye On Parmak Dersleri | KatipPusula',
    duel: 'Online Klavye Düellosu (1v1) | KatipPusula',
    games: 'Klavye Hız ve Refleks Oyunları | KatipPusula',
    profile: 'Gelişim ve İstatistikler | KatipPusula'
  };

  function init() {
    const profile = KA.storage.getProfile();
    applyTheme(profile.theme || 'obsidian');
    if (KA.sound && KA.sound.applyConfig && profile.audioSettings) {
      KA.sound.applyConfig(profile.audioSettings);
    } else {
      KA.sound.setEnabled(profile.soundEnabled !== false);
    }

    renderHeaderState();
    bindNav();
    bindHeaderControls();

    // Initialize feature modules
    KA.practice.init(document.getElementById('tab-practice'));
    if (KA.coach) KA.coach.init(document.getElementById('tab-coach'));
    KA.lessons.init(document.getElementById('tab-lessons'));
    KA.duel.init(document.getElementById('tab-duel'));
    KA.games.init(document.getElementById('tab-games'));
    renderProfileTab();

    // Listen to profile updates & toasts
    document.addEventListener('ka:profile-updated', () => {
      renderHeaderState();
      if (activeTab === 'profile') renderProfileTab();
      if (activeTab === 'coach' && KA.coach) KA.coach.render();
    });

    document.addEventListener('ka:hall-state', () => {
      renderHeaderState();
    });

    document.addEventListener('ka:toast', (e) => {
      if (e.detail) {
        showToast(e.detail.icon, e.detail.title, e.detail.sub);
        if (KA.fx && e.detail.title && (e.detail.title.includes('Rozet') || e.detail.title.includes('Tamamlandı'))) {
          KA.fx.goldSparks();
        }
      }
    });

    // Focus practice typing stage cleanly on load
    KA.practice.onTabActivate();

    // Initialize AdSense & Legal Modal
    if (KA.ads) KA.ads.init();
    bindLegalAndFooter();

    // Support SEO landing-page deep links (?tab=lessons, ?layout=Q, ?dur=60, ?pgm=PGM-05, ?import=session, ?kura=1)
    handleQueryParams();
    isBooting = false;
    window.addEventListener('popstate', handlePopstate);
  }

  function handlePopstate() {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab') || 'practice';
      if (['practice', 'coach', 'lessons', 'duel', 'games', 'profile'].includes(tab)) {
        switchTab(tab, { fromPopstate: true });
      }
      const pgmCode = params.get('pgm');
      if (tab === 'practice' && pgmCode && KA.archive && KA.practice && KA.practice.loadArchiveText) {
        const cur = KA.practice.getCurrentTextObj ? KA.practice.getCurrentTextObj() : null;
        if (!cur || (cur.code || '').toUpperCase() !== pgmCode.toUpperCase()) {
          const all = KA.archive.getAllArchiveTexts();
          const found = all.find(t => (t.code || '').toUpperCase() === pgmCode.toUpperCase());
          const dur = parseInt(params.get('dur') || '180', 10) || 180;
          if (found) KA.practice.loadArchiveText(found, dur, false, { fromPopstate: true });
        }
      }
    } catch (_) {}
  }

  function handleQueryParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const layout = (params.get('layout') || '').toUpperCase();
      if (layout === 'F' || layout === 'Q') {
        KA.storage.updateSettings({ preferredLayout: layout });
      }
      const tab = params.get('tab');
      if (tab && ['practice', 'coach', 'lessons', 'duel', 'games', 'profile'].includes(tab)) {
        switchTab(tab, { replaceRoute: true });
      }
      const dur = params.get('dur');
      if (dur && ['60', '180', '300'].includes(dur)) {
        const durBtn = document.querySelector(`.pill-group[data-group="duration"] .pill-btn[data-val="${dur}"]`);
        if (durBtn) durBtn.click();
      }
      if (params.get('import') === 'session') {
        const pending = sessionStorage.getItem('ka_pending_custom_text');
        if (pending && pending.trim().length >= 15) {
          sessionStorage.removeItem('ka_pending_custom_text');
          if (KA.practice && KA.practice.loadSpecificText) {
            KA.practice.loadSpecificText('İmlasız Çevrilen Sınav Metni', pending.trim(), 180, false);
          }
        }
      }
      const pgmCode = params.get('pgm');
      if (pgmCode && KA.archive && KA.practice && KA.practice.loadArchiveText) {
        const all = KA.archive.getAllArchiveTexts();
        const found = all.find(t => (t.code || '').toUpperCase() === pgmCode.toUpperCase());
        const pDur = dur && ['60', '180', '300'].includes(dur) ? parseInt(dur, 10) : 180;
        if (found) KA.practice.loadArchiveText(found, pDur, false, { replaceRoute: true });
      }
      if (params.get('kura') === '1') {
        const kuraBtn = document.getElementById('ec-kura-btn');
        if (kuraBtn) setTimeout(() => kuraBtn.click(), 120);
      }
    } catch (_) {}
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('theme-cycle-btn');
    if (btn) {
      const labels = {
        obsidian: '🌙',
        paper: '📄',
        emerald: '🌲'
      };
      const titles = {
        obsidian: 'Tema: Gece (değiştirmek için tıkla)',
        paper: 'Tema: Adliye Kâğıdı (değiştirmek için tıkla)',
        emerald: 'Tema: Zümrüt (değiştirmek için tıkla)'
      };
      btn.textContent = labels[theme] || '🌙';
      btn.title = titles[theme] || 'Tema değiştir';
    }
  }

  function renderHeaderState() {
    const p = KA.storage.getProfile();
    const rk = KA.storage.getRankInfo(p.xp);
    const aud = p.audioSettings || { keyEnabled: true, sfxEnabled: true, hallEnabled: false };

    const soundBtn = document.getElementById('sound-toggle-btn');
    if (soundBtn) {
      const anyOn = Boolean(aud.keyEnabled || aud.sfxEnabled || aud.hallEnabled);
      soundBtn.textContent = anyOn ? '🔊' : '🔇';
      soundBtn.classList.toggle('muted', !anyOn);
    }

    const hallBtn = document.getElementById('hall-quick-btn');
    if (hallBtn) {
      const playing = KA.sound && KA.sound.getConfig ? KA.sound.getConfig().hallActive : false;
      hallBtn.classList.toggle('active', Boolean(aud.hallEnabled));
      hallBtn.classList.toggle('playing', Boolean(aud.hallEnabled && playing));
    }

    const pop = document.getElementById('audio-popover');
    if (pop && !pop.classList.contains('hidden')) {
      renderAudioPopover();
    }

    const chip = document.getElementById('header-profile-chip');
    if (chip) {
      chip.innerHTML = `
        <span class="hpc-av">${p.avatar}</span>
        <span class="hpc-meta">
          <strong>${p.name}</strong>
          <small>${rk.current.badge} ${rk.current.title} · 🔥 ${p.streak}</small>
          <span class="hpc-xp-line"><i style="width:${rk.progress}%"></i></span>
        </span>
      `;
    }
  }

  function renderAudioPopover() {
    const pop = document.getElementById('audio-popover');
    if (!pop) return;
    const a = KA.storage.getProfile().audioSettings;
    const keyPct = Math.round((a.keyVolume || 0.72) * 100);
    const hallPct = Math.round((a.hallVolume || 0.62) * 100);

    pop.innerHTML = `
      <div class="ap-head">
        <strong>🎧 Ses Stüdyosu</strong>
        <button class="btn-ghost btn-xs" id="ap-close">✕</button>
      </div>

      <!-- 1. Keyboard Sound -->
      <div class="ap-section">
        <div class="ap-row">
          <div>
            <strong>⌨️ Klavye Yazım Sesi</strong>
            <small>Her harf, boşluk ve silme tuşunda fiziksel ses</small>
          </div>
          <label class="ka-switch">
            <input type="checkbox" id="ap-key-toggle" ${a.keyEnabled ? 'checked' : ''} />
            <span></span>
          </label>
        </div>

        <div class="ap-sub ${a.keyEnabled ? '' : 'dimmed'}">
          <div class="ap-pills" id="ap-key-profiles">
            <button class="ap-pill ${a.keyProfile === 'office' ? 'active' : ''}" data-kp="office">🏛️ Adliye Ofis</button>
            <button class="ap-pill ${a.keyProfile === 'blue' ? 'active' : ''}" data-kp="blue">⚙️ Mekanik Blue</button>
            <button class="ap-pill ${a.keyProfile === 'thock' ? 'active' : ''}" data-kp="thock">🟤 Thock</button>
            <button class="ap-pill ${a.keyProfile === 'typewriter' ? 'active' : ''}" data-kp="typewriter">📠 Daktilo</button>
          </div>
          <div class="ap-slider-row">
            <span>Ses</span>
            <input type="range" id="ap-key-vol" min="10" max="100" value="${keyPct}" />
            <strong class="mono">${keyPct}%</strong>
          </div>
        </div>
      </div>

      <!-- 2. Crowded Exam Hall Stress Ambience -->
      <div class="ap-section ap-hall-section ${a.hallEnabled ? 'hall-on' : ''}">
        <div class="ap-row">
          <div>
            <strong>🏛️ Kalabalık Sınav Salonu Sesi</strong>
            <small>Adliye sınavındaki çoklu klavye stres ambiyansı</small>
          </div>
          <label class="ka-switch">
            <input type="checkbox" id="ap-hall-toggle" ${a.hallEnabled ? 'checked' : ''} />
            <span></span>
          </label>
        </div>

        <div class="ap-sub ${a.hallEnabled ? '' : 'dimmed'}">
          <div class="ap-pills" id="ap-hall-intensity">
            <button class="ap-pill ${a.hallIntensity === 'low' ? 'active' : ''}" data-hi="low">Sakin (7)</button>
            <button class="ap-pill ${a.hallIntensity === 'medium' ? 'active' : ''}" data-hi="medium">Kalabalık (14)</button>
            <button class="ap-pill ${a.hallIntensity === 'high' ? 'active' : ''}" data-hi="high">Yoğun Stres (24)</button>
          </div>
          <div class="ap-slider-row">
            <span>Ortam</span>
            <input type="range" id="ap-hall-vol" min="10" max="100" value="${hallPct}" />
            <strong class="mono">${hallPct}%</strong>
          </div>
          <label class="checkbox-inline ap-only-typing">
            <input type="checkbox" id="ap-hall-only-typing" ${a.hallOnlyWhileTyping ? 'checked' : ''} />
            Yalnızca test/yazım sırasında otomatik çalsın
          </label>
        </div>
      </div>

      <!-- 3. UI & Game SFX -->
      <div class="ap-section ap-last">
        <div class="ap-row">
          <div>
            <strong>🔔 Oyun & Bildirim Efektleri</strong>
            <small>Kombo, geri sayım, damga ve zafer sesleri</small>
          </div>
          <label class="ka-switch">
            <input type="checkbox" id="ap-sfx-toggle" ${a.sfxEnabled ? 'checked' : ''} />
            <span></span>
          </label>
        </div>
      </div>
    `;

    pop.querySelector('#ap-close').addEventListener('click', () => pop.classList.add('hidden'));

    pop.querySelector('#ap-key-toggle').addEventListener('change', (e) => {
      KA.storage.updateAudioSettings({ keyEnabled: e.target.checked });
      if (e.target.checked) KA.sound.keyClick('char');
    });

    pop.querySelector('#ap-key-profiles').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-kp]');
      if (!btn) return;
      KA.storage.updateAudioSettings({ keyEnabled: true, keyProfile: btn.dataset.kp });
      // Tactile 3-tap acoustic preview (char, char, spacebar!)
      KA.sound.keyClick('char');
      setTimeout(() => KA.sound.keyClick('char'), 95);
      setTimeout(() => KA.sound.keyClick('space'), 195);
    });

    const keyVolEl = pop.querySelector('#ap-key-vol');
    keyVolEl.addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10) / 100;
      e.target.nextElementSibling.textContent = `${e.target.value}%`;
      KA.sound.applyConfig({ keyVolume: v });
    });
    keyVolEl.addEventListener('change', (e) => {
      KA.storage.updateAudioSettings({ keyVolume: parseInt(e.target.value, 10) / 100 });
      KA.sound.keyClick('char');
    });

    pop.querySelector('#ap-hall-toggle').addEventListener('change', (e) => {
      KA.storage.updateAudioSettings({ hallEnabled: e.target.checked });
    });

    pop.querySelector('#ap-hall-intensity').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-hi]');
      if (!btn) return;
      KA.storage.updateAudioSettings({ hallEnabled: true, hallIntensity: btn.dataset.hi });
    });

    const hallVolEl = pop.querySelector('#ap-hall-vol');
    hallVolEl.addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10) / 100;
      e.target.nextElementSibling.textContent = `${e.target.value}%`;
      KA.sound.applyConfig({ hallVolume: v });
    });
    hallVolEl.addEventListener('change', (e) => {
      KA.storage.updateAudioSettings({ hallVolume: parseInt(e.target.value, 10) / 100 });
    });

    pop.querySelector('#ap-hall-only-typing').addEventListener('change', (e) => {
      KA.storage.updateAudioSettings({ hallOnlyWhileTyping: e.target.checked });
    });

    pop.querySelector('#ap-sfx-toggle').addEventListener('change', (e) => {
      KA.storage.updateAudioSettings({ sfxEnabled: e.target.checked });
      if (e.target.checked) KA.sound.wordOk(2);
    });
  }

  function bindNav() {
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    const chip = document.getElementById('header-profile-chip');
    if (chip) chip.addEventListener('click', () => switchTab('profile'));
  }

  function bindHeaderControls() {
    const hallBtn = document.getElementById('hall-quick-btn');
    if (hallBtn) {
      hallBtn.addEventListener('click', () => {
        const cur = KA.storage.getProfile().audioSettings.hallEnabled;
        const next = !cur;
        KA.storage.updateAudioSettings({ hallEnabled: next });
        showToast(
          next ? '🏛️' : '🔇',
          next ? 'Sınav Salonu Stres Sesi Açıldı' : 'Sınav Salonu Sesi Kapatıldı',
          next ? 'Kalabalık adliye klavye ambiyansı aktif · Ayarlar için 🔊 simgesine tıkla.' : 'Sessiz ortama dönüldü.'
        );
      });
    }

    const soundBtn = document.getElementById('sound-toggle-btn');
    const pop = document.getElementById('audio-popover');
    if (soundBtn && pop) {
      soundBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const opening = pop.classList.contains('hidden');
        pop.classList.toggle('hidden', !opening);
        if (opening) renderAudioPopover();
      });

      pop.addEventListener('click', (e) => e.stopPropagation());
      document.addEventListener('click', () => {
        if (!pop.classList.contains('hidden')) pop.classList.add('hidden');
      });
    }

    const themeBtn = document.getElementById('theme-cycle-btn');
    if (themeBtn) {
      const order = ['obsidian', 'paper', 'emerald'];
      themeBtn.addEventListener('click', () => {
        const cur = KA.storage.getProfile().theme || 'obsidian';
        const next = order[(order.indexOf(cur) + 1) % order.length];
        applyTheme(next);
        KA.storage.updateSettings({ theme: next });
      });
    }
  }

  function switchTab(tabName, opts) {
    if (activeTab === tabName) return;
    const options = opts || {};

    if (activeTab === 'games' && KA.games.onTabDeactivate) {
      KA.games.onTabDeactivate();
    }

    activeTab = tabName;
    window.scrollTo(0, 0);
    document.querySelectorAll('.nav-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach(p => {
      p.classList.toggle('active', p.id === `tab-${tabName}`);
    });

    if (tabName === 'practice') KA.practice.onTabActivate();
    else if (tabName === 'coach' && KA.coach) KA.coach.onTabActivate();
    else if (tabName === 'lessons') KA.lessons.onTabActivate();
    else if (tabName === 'duel') KA.duel.onTabActivate();
    else if (tabName === 'games') KA.games.onTabActivate();
    else if (tabName === 'profile') renderProfileTab();

    if (KA.ads && KA.ads.mountTabSlot) {
      KA.ads.mountTabSlot(tabName);
    }

    if (KA.ads && KA.ads.syncRoute && !options.fromPopstate) {
      const replace = Boolean(isBooting || options.replaceRoute);
      if (tabName === 'practice' && KA.practice && KA.practice.getCurrentRoute) {
        const info = KA.practice.getCurrentRoute();
        KA.ads.syncRoute(info.url, info.title, { replace });
      } else {
        KA.ads.syncRoute('/?tab=' + encodeURIComponent(tabName), TAB_TITLES[tabName] || document.title, { replace });
      }
    }
  }

  function getActiveTab() {
    return activeTab;
  }

  function showToast(icon, title, sub) {
    const tray = document.getElementById('toast-tray');
    if (!tray) return;
    const el = document.createElement('div');
    el.className = 'ka-toast';
    el.innerHTML = `
      <span class="kt-icon">${icon || '✨'}</span>
      <div class="kt-body">
        <strong>${title}</strong>
        ${sub ? `<small>${sub}</small>` : ''}
      </div>
    `;
    tray.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 350);
    }, 3800);
  }

  // =======================
  // PROFILE & ANALYTICS TAB
  // =======================
  function buildHistorySvg(history) {
    const items = [...history].reverse().slice(-15);
    if (items.length < 2) {
      return '<div class="chart-empty">Gelişim grafiğini görmek için en az 2 çalışma oturumu tamamla.</div>';
    }
    const w = 520;
    const h = 150;
    const pad = 24;
    const maxWords = Math.max(120, ...items.map(i => i.projected3Min || (i.wpm * 3))) + 15;

    const pts = items.map((it, idx) => {
      const val = it.projected3Min || (it.wpm * 3);
      const x = pad + (idx / (items.length - 1)) * (w - pad * 2);
      const y = h - pad - (val / maxWords) * (h - pad * 2);
      return { x, y, val, wpm: it.wpm };
    });

    const barajY = h - pad - (90 / maxWords) * (h - pad * 2);
    const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area = `${pad},${h - pad} ${poly} ${(w - pad).toFixed(1)},${h - pad}`;

    return `
      <svg viewBox="0 0 ${w} ${h}" class="history-svg">
        <defs>
          <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <line x1="${pad}" y1="${barajY.toFixed(1)}" x2="${w - pad}" y2="${barajY.toFixed(1)}"
              stroke="var(--success)" stroke-dasharray="5 4" stroke-width="1.4" opacity="0.8"/>
        <text x="${pad + 4}" y="${(barajY - 5).toFixed(1)}" fill="var(--success)" font-size="10" font-family="var(--font-mono)">90 Kelime Barajı (3 Dk)</text>
        <polygon points="${area}" fill="url(#profGrad)"/>
        <polyline points="${poly}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>
        ${pts.map(p => `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="var(--bg-card)" stroke="var(--accent)" stroke-width="2">
            <title>3 Dk Tahmini: ${p.val} kelime (${p.wpm} KPM)</title>
          </circle>
        `).join('')}
      </svg>
    `;
  }

  function renderProfileTab() {
    const root = document.getElementById('tab-profile');
    if (!root) return;
    const p = KA.storage.getProfile();
    const rk = KA.storage.getRankInfo(p.xp);
    const weakKeys = KA.storage.getWeakKeys(6);
    const stStatus = (KA.storage.getStorageStatus && KA.storage.getStorageStatus()) || { localStorageOk: true };

    root.innerHTML = `
      <div class="profile-layout">
        ${!stStatus.localStorageOk ? `
          <div style="padding:12px 16px;border-radius:12px;border:1px solid #d97706;background:#fef3c7;color:#92400e;font-size:0.86rem;line-height:1.5">
            <strong>⚠️ Tarayıcı Yerel Depolamayı Engelliyor:</strong> Gizli sekme veya tarayıcı ayarı nedeniyle ilerlemeniz kalıcı kaydedilemeyebilir.
            Çalışmalarınızı kaybetmemek için aşağıdaki <strong>Yedeği İndir</strong> butonunu kullanabilirsiniz.
          </div>
        ` : ''}
        <!-- Identity & Rank Hero -->
        <div class="prof-hero">
          <div class="prof-id-block">
            <button class="prof-avatar-btn" id="prof-avatar-cycle" title="Avatarı değiştir">${p.avatar}</button>
            <div class="prof-name-block">
              <div class="prof-name-row">
                <input type="text" id="prof-name-input" class="prof-name-input" maxlength="20" value="${p.name}" aria-label="Kullanıcı adı" />
                <button class="btn-secondary btn-xs" id="prof-name-save">Kaydet</button>
              </div>
              <div class="prof-rank-line">
                <span class="rank-pill" style="border-color:${rk.current.color}">${rk.current.badge} ${rk.current.title}</span>
                <span class="mono">${p.xp} XP ${rk.next ? `/ ${rk.next.minXp} XP (${rk.next.title})` : '· MAX RÜTBE'}</span>
              </div>
              <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${rk.progress}%"></div></div>
            </div>
          </div>

          <div class="prof-daily-box">
            <span>🔥 GÜNLÜK SERİ</span>
            <strong class="mono">${p.streak} Gün</strong>
            <small>Bugün ${p.dailyCompleted}/3 hedef oturum</small>
          </div>
        </div>

        <!-- Core KPIs -->
        <div class="prof-kpis">
          <div class="pk-card">
            <span>En İyi 3 Dk Sınav</span>
            <strong class="mono accent">${p.best3MinWords} <small>kelime</small></strong>
          </div>
          <div class="pk-card">
            <span>En Yüksek Hız</span>
            <strong class="mono">${p.bestWpm} <small>KPM</small></strong>
          </div>
          <div class="pk-card">
            <span>Düello Galibiyeti</span>
            <strong class="mono success">${p.duelsWon} / ${p.duelsPlayed}</strong>
          </div>
          <div class="pk-card">
            <span>Toplam Yazılan</span>
            <strong class="mono">${p.totalWordsTyped.toLocaleString('tr-TR')} <small>kelime</small></strong>
          </div>
        </div>

        <!-- History Chart + Weak Keys -->
        <div class="prof-two-col">
          <div class="prof-panel">
            <h3>📈 3 Dakika Sınav Gelişim Grafiği</h3>
            ${buildHistorySvg(p.history)}
          </div>

          <div class="prof-panel">
            <h3>🎯 Zayıf Tuş Analizi</h3>
            ${weakKeys.length > 0 ? `
              <div class="weak-list">
                ${weakKeys.map(w => `
                  <div class="wl-row">
                    <kbd>${w.ch}</kbd>
                    <div class="wl-bar-wrap"><div class="wl-bar" style="width:${w.acc}%"></div></div>
                    <span class="mono">%${w.acc} <small>(${w.misses} hata)</small></span>
                  </div>
                `).join('')}
              </div>
              <button class="btn-primary btn-sm full-w" id="prof-drill-weak">Bu Tuşlarla Özel Egzersiz Başlat →</button>
            ` : '<p class="muted-note">Henüz yeterli tuş verisi birikmedi. Bireysel çalışmada veya derslerde yazdıkça hata analizin burada otomatik oluşur.</p>'}
          </div>
        </div>

        <!-- Keyboard Accuracy Heatmap -->
        <div class="prof-panel">
          <div class="prof-panel-head">
            <h3>🔥 Klavye Doğruluk Isı Haritası (${p.preferredLayout} Klavye)</h3>
            <div class="pill-group" id="hm-layout-toggle">
              <button class="pill-btn ${p.preferredLayout === 'F' ? 'active' : ''}" data-l="F">F Klavye</button>
              <button class="pill-btn ${p.preferredLayout === 'Q' ? 'active' : ''}" data-l="Q">Q Klavye</button>
            </div>
          </div>
          <div id="prof-heatmap-kb"></div>
        </div>

        <!-- Achievements -->
        <div class="prof-panel">
          <h3>🏅 Başarım Rozetleri (${p.achievements.length}/${KA.storage.ACHIEVEMENTS_DEF.length})</h3>
          <div class="ach-grid">
            ${KA.storage.ACHIEVEMENTS_DEF.map(a => {
              const unlocked = p.achievements.includes(a.id);
              return `
                <div class="ach-card ${unlocked ? 'unlocked' : 'locked'}">
                  <span class="ach-icon">${a.icon}</span>
                  <div>
                    <strong>${a.title}</strong>
                    <small>${a.desc}</small>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="prof-danger-footer" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;align-items:center">
          <button class="btn-secondary btn-xs" id="prof-export-btn">💾 Yedeği İndir (JSON)</button>
          <button class="btn-secondary btn-xs" id="prof-import-btn">📂 Yedek Yükle</button>
          <input type="file" id="prof-import-file" accept=".json,application/json" style="display:none" />
          <button class="btn-ghost btn-xs" id="prof-reset-btn">🗑️ İstatistikleri Sıfırla</button>
        </div>
      </div>
    `;

    // Render heatmap keyboard
    KA.keyboards.renderKeyboard(root.querySelector('#prof-heatmap-kb'), p.preferredLayout, {
      heatmap: p.keyStats,
      showLegend: true
    });

    // Events
    root.querySelector('#prof-avatar-cycle').addEventListener('click', () => {
      const avs = KA.storage.AVATARS;
      const idx = avs.indexOf(p.avatar);
      const next = avs[(idx + 1) % avs.length];
      KA.storage.updateSettings({ avatar: next });
    });

    const nameInput = root.querySelector('#prof-name-input');
    const saveName = (silent) => {
      const val = (nameInput.value || '').trim();
      if (val.length >= 2 && val !== KA.storage.getProfile().name) {
        KA.storage.updateSettings({ name: val });
        if (!silent) showToast('✓', 'İsim güncellendi', `Yeni katip adın: ${val}`);
      }
    };
    root.querySelector('#prof-name-save').addEventListener('click', () => saveName(false));
    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveName(false);
        nameInput.blur();
      }
    });
    nameInput.addEventListener('blur', () => saveName(false));

    const exportBtn = root.querySelector('#prof-export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        if (!KA.storage.exportProfileJson) return;
        const blob = new Blob([KA.storage.exportProfileJson()], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `katippusula-profil-yedek-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('💾', 'Yedek indirildi', 'Profil ve ilerlemeniz JSON olarak kaydedildi.');
      });
    }

    const importBtn = root.querySelector('#prof-import-btn');
    const importFile = root.querySelector('#prof-import-file');
    if (importBtn && importFile) {
      importBtn.addEventListener('click', () => importFile.click());
      importFile.addEventListener('change', () => {
        const file = importFile.files && importFile.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const res = KA.storage.importProfileJson(String(reader.result || ''));
          if (res.ok) showToast('✓', 'Yedek yüklendi', 'Profiliniz ve ilerlemeniz geri yüklendi.');
          else showToast('⚠️', 'Yedek yüklenemedi', res.error || 'Geçersiz dosya.');
        };
        reader.readAsText(file, 'utf-8');
        importFile.value = '';
      });
    }

    root.querySelector('#hm-layout-toggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn) return;
      KA.storage.updateSettings({ preferredLayout: btn.dataset.l });
    });

    const drillBtn = root.querySelector('#prof-drill-weak');
    if (drillBtn) {
      drillBtn.addEventListener('click', () => {
        const keys = weakKeys.map(w => w.ch);
        const text = KA.texts.generateWeakKeyDrill(keys);
        switchTab('practice');
        KA.practice.loadSpecificText(`Zayıf Tuş Egzersizi (${keys.join(', ')})`, text, 60, false);
      });
    }

    root.querySelector('#prof-reset-btn').addEventListener('click', () => {
      if (confirm('Tüm çalışma geçmişin, XP ve rozetlerin sıfırlansın mı?')) {
        KA.storage.resetStats();
        showToast('🗑️', 'İstatistikler sıfırlandı', 'Temiz bir sayfayla yeniden başla!');
      }
    });
  }

  const LEGAL_DOCS = {
    hakkimizda: {
      title: '⚖️ Hakkımızda — KatipPusula',
      html: `
        <p><strong>KatipPusula</strong>, Adalet Bakanlığı Zabıt Katipliği uygulamalı klavye sınavına hazırlanan adaylar için geliştirilmiş tamamen ücretsiz, reklamsız yazım deneyimi odaklı bir çalışma, kişisel koçluk ve online düello platformudur.</p>
        <h3>Neden KatipPusula?</h3>
        <ul>
          <li><strong>2026 Yönetmeliğine Tam Uyum:</strong> 3 dakika 90 net kelime barajı, %25 hata oranı sınırı ve maksimum 21 kelime atlama kuralıyla gerçek sınav deneyimi sunar.</li>
          <li><strong>BİGM Onparmak İki Kutulu Ekran:</strong> Kopyala/yapıştır korumalı, noktalama ve rakamsız imlasız mod, Kura Provası ve yazdırılabilir Resmi Sonuç Tutanağı içerir.</li>
          <li><strong>Sürtünmesiz ve Ücretsiz:</strong> Üyelik veya kurulum gerektirmeden tarayıcıdan anında F veya Q klavye çalışması yapabilirsiniz.</li>
        </ul>
      `
    },
    gizlilik: {
      title: '🔒 Gizlilik Politikası & KVKK Aydınlatma Metni',
      html: `
        <p><em>Son güncelleme: 16 Aralık 2026</em></p>
        <p>KatipPusula olarak ziyaretçilerimizin gizliliğine önem veriyoruz. Platformumuz üyelik veya kişisel kimlik bilgisi talep etmeden çalışır.</p>
        <h3>1. Yerel Depolama (LocalStorage)</h3>
        <p>Yazım hızınız (KPM), hata oranınız, çalıştığınız metin geçmişi, klavye tercihiniz ve ses ayarlarınız yalnızca kendi tarayıcınızın yerel belleğinde (<code>localStorage</code>) saklanır; sunucularımıza kişisel veri aktarılmaz.</p>
        <h3>2. Google AdSense ve Üçüncü Taraf Çerezleri</h3>
        <p>Sitemizi ücretsiz sunabilmek için Google AdSense reklam teknolojilerinden yararlanabiliriz. Google, kullanıcıların sitemize ve diğer sitelere yaptığı önceki ziyaretlere dayalı reklamlar sunmak için çerezler (DART/DoubleClick vb.) kullanabilir.</p>
        <p>Kullanıcılar, <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Reklam Ayarları</a> sayfasından kişiselleştirilmiş reklamları diledikleri zaman devre dışı bırakabilirler.</p>
        <h3>3. Online Düello &amp; Oyun İletişimi</h3>
        <p>Online düello ve parti oyunları sırasında yalnızca seçtiğiniz takma ad ve anlık yazım ilerlemesi geçici oda kanalı üzerinden diğer oyuncularla paylaşılır; oturum bitiminde saklanmaz.</p>
      `
    },
    kosullar: {
      title: 'Yasal Uyarı, Kullanım Koşulları & Sorumluluk Reddi',
      html: `
        <p><strong>KatipPusula</strong> web platformunu kullanarak aşağıdaki yasal uyarı ve kullanım koşullarını kabul etmiş sayılırsınız:</p>
        <h3>1. Resmi Kurumlarla Bağlantısızlık Beyanı</h3>
        <p>KatipPusula tamamen bağımsız ve ücretsiz bir eğitim/alıştırma platformudur. <strong>T.C. Adalet Bakanlığı</strong>, <strong>Personel Genel Müdürlüğü (PGM)</strong>, <strong>Bilgi İşlem Genel Müdürlüğü (BİGM)</strong> veya herhangi bir adli/idari komisyon ile hiçbir resmi bağı, ortaklığı veya yetkisi bulunmamaktadır.</p>
        <h3>2. Sorumluluk Reddi (Simülasyon Niteliği)</h3>
        <ul>
          <li>Platformdaki 3 dakikalık süre, 90 kelime barajı, %25 hata oranı ve 21 kelime atlama kontrolleri güncel yönetmelik esas alınarak hazırlanan birer <strong>çalışma simülasyonudur</strong>; gerçek sınav yazılımı veya resmi sınav sonucu yerine geçmez.</li>
          <li>Sınav kuralları, barajlar, başvuru şartları ve tarihler için yalnızca resmi kurumların yayımladığı güncel duyurular geçerlidir. KatipPusula, sınav sonuçlarından veya olası kural değişikliklerinden doğabilecek hiçbir doğrudan ya da dolaylı zarardan sorumlu tutulamaz.</li>
        </ul>
        <h3>3. İçerik, Fikri Mülkiyet ve Kullanıcı Sorumluluğu</h3>
        <ul>
          <li>Arşivdeki yerleşik alıştırma metinleri eğitim amaçlı özgün çalışma metinleridir. Kullanıcının kendi yüklediği <code>.txt</code> metinler yalnızca kullanıcının kendi tarayıcısında (<code>localStorage</code>) tutulur; sunucularımıza yüklenmez.</li>
          <li>Online düello ve çok oyunculu odalarda genel ahlaka, yasalara ve kişilik haklarına aykırı takma ad kullanımı yasaktır; kullanıcı kaynaklı takma adlardan doğan sorumluluk kullanıcıya aittir.</li>
          <li>Platform yazılımı ve özgün arayüz unsurları izinsiz kopyalanamaz veya ticari amaçla yeniden dağıtılamaz.</li>
        </ul>
      `
    },
    iletisim: {
      title: '✉️ İletişim & Geri Bildirim',
      html: `
        <p>Sınav metni önerileri, teknik hata bildirimleri, gizlilik talepleri veya iş birliği için bizimle doğrudan iletişime geçebilirsiniz:</p>
        <ul>
          <li><strong>Resmi İletişim E-postası:</strong> <code>iletisim@katippusula.com</code></li>
          <li><strong>Konu Başlıkları:</strong> Metin Arşivi Önerisi, Teknik Geri Bildirim, Gizlilik &amp; KVKK Başvurusu, Reklam İş Birliği</li>
        </ul>
        <p>Detaylı iletişim formu ve yönlendirmeler için <a href="/iletisim">İletişim sayfamızı</a> ziyaret edebilirsiniz.</p>
      `
    }
  };

  function openLegalModal(type) {
    const doc = LEGAL_DOCS[type] || LEGAL_DOCS.hakkimizda;
    const modal = document.getElementById('legal-modal');
    const title = document.getElementById('lm-title');
    const body = document.getElementById('lm-body');
    if (!modal || !title || !body) return;
    title.textContent = doc.title;
    body.innerHTML = doc.html;
    modal.classList.remove('hidden');
  }

  function closeLegalModal() {
    const modal = document.getElementById('legal-modal');
    if (modal) modal.classList.add('hidden');
  }

  function bindLegalAndFooter() {
    document.querySelectorAll('[data-legal]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        openLegalModal(link.dataset.legal);
      });
    });
    document.querySelectorAll('[data-scroll-guide]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const sec = document.getElementById('seo-guide-section');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      });
    });
    const closeBtn = document.getElementById('lm-close');
    const backdrop = document.getElementById('lm-backdrop');
    if (closeBtn) closeBtn.addEventListener('click', closeLegalModal);
    if (backdrop) backdrop.addEventListener('click', closeLegalModal);

    // Support direct hash links (#gizlilik, #hakkimizda, #kullanim-kosullari, #iletisim)
    const hashMap = {
      '#gizlilik': 'gizlilik',
      '#hakkimizda': 'hakkimizda',
      '#kullanim-kosullari': 'kosullar',
      '#iletisim': 'iletisim'
    };
    if (hashMap[window.location.hash]) {
      openLegalModal(hashMap[window.location.hash]);
    }
  }

  window.KA.app = {
    init,
    switchTab,
    getActiveTab,
    showToast,
    openLegalModal
  };

  document.addEventListener('DOMContentLoaded', init);
})();
