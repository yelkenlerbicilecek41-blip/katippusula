(function () {
  window.KA = window.KA || {};

  const state = {
    activeGame: null, // null | 'rain' | 'judge' | 'timeattack'
    rafId: null,
    timers: [],
    cleanupFn: null,
    dom: {}
  };

  function init(root) {
    state.dom.root = root;
    if (KA.mpGames) KA.mpGames.init(root, renderArcadeHub);
    renderArcadeHub();
  }

  function stopCurrentGame(skipMp) {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.timers.forEach(t => clearInterval(t));
    state.timers = [];
    if (state.cleanupFn) {
      try { state.cleanupFn(); } catch (e) {}
      state.cleanupFn = null;
    }
    if (!skipMp && KA.mpGames) {
      KA.mpGames.cleanupAll();
    }
    state.activeGame = null;
  }

  function onTabActivate() {
    KA.multiplayer.transport.connect();
    if (!state.activeGame) renderArcadeHub();
  }

  function onTabDeactivate() {
    stopCurrentGame(false);
    renderArcadeHub();
  }

  // Helper to attach virtual-keyboard-aware input handler
  function attachGameInput(inputEl, onChar, onBackspace, onSubmit) {
    const keydownHandler = (e) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        onBackspace(e.ctrlKey);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
        if (onSubmit) {
          const handled = onSubmit(e.key === 'Enter' ? 'enter' : 'space');
          if (handled) {
            e.preventDefault();
            return;
          }
        }
      }
      const vkb = KA.storage.getProfile().virtualKeyboard;
      if (vkb === 'F' || vkb === 'Q') {
        const mapped = KA.keyboards.mapPhysicalKey(e, vkb);
        if (mapped !== null) {
          e.preventDefault();
          onChar(mapped);
        }
      }
    };

    const inputHandler = () => {
      const vkb = KA.storage.getProfile().virtualKeyboard;
      if (vkb === 'F' || vkb === 'Q') {
        inputEl.value = '';
        return;
      }
      const val = inputEl.value;
      inputEl.value = '';
      for (const ch of val) {
        if (ch === ' ' && onSubmit && onSubmit('space')) continue;
        onChar(ch);
      }
    };

    inputEl.addEventListener('keydown', keydownHandler);
    inputEl.addEventListener('input', inputHandler);
    return () => {
      inputEl.removeEventListener('keydown', keydownHandler);
      inputEl.removeEventListener('input', inputHandler);
    };
  }

  // =======================
  // ARCADE HUB (ONLINE MULTIPLAYER + SOLO GAMES)
  // =======================
  function renderArcadeHub() {
    stopCurrentGame(false);
    const scores = KA.storage.getProfile().gameScores;
    const mpMeta = KA.mpGames ? KA.mpGames.GAME_META : {};
    const netStatus = KA.multiplayer.transport.status;
    const netText = netStatus === 'online'
      ? 'Çevrimiçi Sunucu Aktif'
      : netStatus === 'connecting'
        ? 'Bağlanıyor...'
        : 'Çoklu Sekme + Bot Aktif';
    const netCls = netStatus === 'online' ? 'net-online' : netStatus === 'connecting' ? 'net-connecting' : 'net-local';

    const mpCards = [
      { id: 'bomb', stat: `${scores.bombWins || 0} zafer`, accent: 'mp-card-bomb' },
      { id: 'tug', stat: `${scores.tugWins || 0} zafer`, accent: 'mp-card-tug' },
      { id: 'royale', stat: `${scores.royaleWins || 0} şampiyonluk`, accent: 'mp-card-royale' },
      { id: 'relay', stat: `${scores.relayBestWpm || 0} KPM`, accent: 'mp-card-relay' }
    ];

    state.dom.root.innerHTML = `
      <div class="arcade-hub">
        <div class="arcade-head">
          <div>
            <h2>🎮 Katip Oyun Salonu</h2>
            <p>Online çok oyunculu parti egzersizleri ve adrenalin dolu bireysel arcade oyunlarıyla hızını zirveye taşı.</p>
          </div>
          <div class="arcade-head-right">
            <div class="net-badge ${netCls}" id="hub-net-badge"><span class="net-dot"></span> ${netText}</div>
            <div class="vkb-mini-hint">
              Klavye: <strong>${KA.storage.getProfile().virtualKeyboard === 'system' ? 'Sistem' : 'Sanal ' + KA.storage.getProfile().virtualKeyboard}</strong>
            </div>
          </div>
        </div>

        <!-- SECTION 1: ONLINE MULTIPLAYER GAMES -->
        <div class="arcade-section-head">
          <div>
            <h3>🌐 Online Çok Oyunculu Oyunlar <span class="badge-gold">4 YENİ OYUN</span></h3>
            <p>Gerçek rakiplerle anında eşleş, özel oda kurup arkadaşlarını davet et veya yapay zeka katiplerle hemen başla.</p>
          </div>
          <div class="hub-join-inline">
            <input type="text" id="hub-mp-code" maxlength="8" placeholder="Oyun Oda Kodu" class="code-input code-input-sm" />
            <button class="btn-secondary btn-sm" id="hub-mp-join">🚪 Katıl</button>
          </div>
        </div>

        <div class="mp-games-grid">
          ${mpCards.map(c => {
            const g = mpMeta[c.id];
            if (!g) return '';
            return `
              <div class="game-card mp-game-card ${c.accent}">
                <div class="gc-top">
                  <span class="gc-icon">${g.icon}</span>
                  <div class="gc-top-badges">
                    <span class="mp-live-pill">ONLINE</span>
                    <span class="gc-record mono"><strong>${c.stat}</strong></span>
                  </div>
                </div>
                <h3>${g.name}</h3>
                <p>${g.desc}</p>
                <div class="gc-tags">
                  <span>${g.tag}</span>
                </div>
                <div class="mp-card-actions">
                  <button class="btn-primary btn-sm" data-mp-quick="${g.id}">⚡ Hızlı Eşleş</button>
                  <button class="btn-secondary btn-sm" data-mp-room="${g.id}">🏛️ Oda Kur</button>
                  <button class="btn-ghost btn-sm" data-mp-bot="${g.id}">🤖 Hemen Oyna</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- SECTION 2: SOLO ARCADE GAMES -->
        <div class="arcade-section-head solo-section-head">
          <div>
            <h3>🎯 Bireysel Egzersiz & Arcade Oyunları</h3>
            <p>Kendi hız rekorunu zorla, duruşma temposuna alış ve hatasız seri kasını geliştir.</p>
          </div>
        </div>

        <div class="arcade-grid">
          <div class="game-card gc-rain">
            <div class="gc-top">
              <span class="gc-icon">📄</span>
              <span class="gc-record mono">Rekor: <strong>${scores.rain || 0}</strong></span>
            </div>
            <h3>Dosya Yağmuru</h3>
            <p>Dava dosyaları masaya yığılmadan kelimeleri yaz ve onayla! <strong>MÜHLET</strong> ile zamanı yavaşlat, <strong>ARŞİVLE</strong> ile ekranı temizle.</p>
            <div class="gc-tags">
              <span>Refleks</span><span>Güçlendiriciler</span><span>Dalga Sistemi</span>
            </div>
            <button class="btn-primary full-w" id="play-rain">Oyna →</button>
          </div>

          <div class="game-card gc-judge">
            <div class="gc-top">
              <span class="gc-icon">⚖️</span>
              <span class="gc-record mono">Rekor: <strong>${scores.judge || 0}</strong></span>
            </div>
            <h3>Hakim Diktesi</h3>
            <p>Canlı duruşma salonundasın! Hakim, savcı ve tanıkların beyanları birikmeden anlık tutanağa geçir, duruşma temposunu yakala.</p>
            <div class="gc-tags">
              <span>Duruşma Simülasyonu</span><span>Cümle Akışı</span><span>Gerçek Terimler</span>
            </div>
            <button class="btn-primary full-w" id="play-judge">Oyna →</button>
          </div>

          <div class="game-card gc-time">
            <div class="gc-top">
              <span class="gc-icon">⚡</span>
              <span class="gc-record mono">Rekor: <strong>${scores.timeattack || 0}</strong></span>
            </div>
            <h3>Saniye Avı & Kusursuz Seri</h3>
            <p>15 saniyeyle başla — her doğru kelime ekstra saniye ve kombo çarpanı kazandırır! Cesaretin varsa <strong>Tek Hata = Bitti</strong> modunu aç.</p>
            <div class="gc-tags">
              <span>Zaman Yarışı</span><span>x5 Overdrive</span><span>Kusursuz Mod</span>
            </div>
            <button class="btn-primary full-w" id="play-time">Oyna →</button>
          </div>
        </div>
      </div>
    `;

    // Multiplayer hub listeners
    const joinMpByCode = () => {
      const code = state.dom.root.querySelector('#hub-mp-code').value.trim().toUpperCase();
      if (code.length < 4) {
        KA.app.showToast('⚠️', 'Geçersiz oda kodu', 'Lütfen en az 4 karakterli bir oyun oda kodu girin.');
        return;
      }
      state.activeGame = 'mp';
      KA.mpGames.joinRoom(code, false, 'bomb', false);
    };
    state.dom.root.querySelector('#hub-mp-join').addEventListener('click', joinMpByCode);
    state.dom.root.querySelector('#hub-mp-code').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') joinMpByCode();
    });

    state.dom.root.querySelectorAll('[data-mp-quick]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeGame = 'mp';
        KA.mpGames.startQuickMatch(btn.dataset.mpQuick);
      });
    });
    state.dom.root.querySelectorAll('[data-mp-room]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeGame = 'mp';
        KA.mpGames.openGameLobby(btn.dataset.mpRoom);
      });
    });
    state.dom.root.querySelectorAll('[data-mp-bot]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeGame = 'mp';
        KA.mpGames.quickPlayWithBots(btn.dataset.mpBot);
      });
    });

    // Solo arcade listeners
    state.dom.root.querySelector('#play-rain').addEventListener('click', startRainGame);
    state.dom.root.querySelector('#play-judge').addEventListener('click', startJudgeGame);
    state.dom.root.querySelector('#play-time').addEventListener('click', startTimeAttackGame);
  }

  // =======================
  // GAME 1: DOSYA YAĞMURU
  // =======================
  function startRainGame() {
    stopCurrentGame();
    state.activeGame = 'rain';

    const g = {
      running: true,
      score: 0,
      wave: 1,
      cleared: 0,
      combo: 0,
      maxCombo: 0,
      lives: 5,
      slowUntil: 0,
      typed: '',
      items: [], // { id, word, xPct, y, speed, powerup, el }
      nextId: 1,
      lastFrame: performance.now(),
      lastSpawn: 0
    };

    state.dom.root.innerHTML = `
      <div class="game-shell">
        <div class="game-hud">
          <button class="btn-ghost btn-sm" id="rain-back">← Oyunlar</button>
          <div class="hud-pills">
            <div class="hp-item"><span>PUAN</span><strong class="mono accent" id="rain-score">0</strong></div>
            <div class="hp-item"><span>DALGA</span><strong class="mono" id="rain-wave">1</strong></div>
            <div class="hp-item"><span>KOMBO</span><strong class="mono success" id="rain-combo">x1</strong></div>
            <div class="hp-item"><span>CAN</span><strong id="rain-lives">❤️❤️❤️❤️❤️</strong></div>
          </div>
          <div class="slow-badge hidden" id="rain-slow-badge">⏳ MÜHLET AKTİF</div>
        </div>

        <div class="rain-arena" id="rain-arena">
          <div class="rain-danger-line"><span>⚠️ MASA SINIRI — DOSYALAR BURAYA ULAŞMADAN YAZ!</span></div>
          <div class="rain-fx-layer" id="rain-fx"></div>
          <div class="rain-items-layer" id="rain-items"></div>
          <div class="game-over-overlay hidden" id="rain-over"></div>
        </div>

        <div class="rain-input-dock" id="rain-dock">
          <span class="rid-label">YAZILAN:</span>
          <div class="rid-buffer mono" id="rain-buffer"><span class="placeholder">Düşen herhangi bir dosyanın kelimesini yaz...</span></div>
          <button class="btn-ghost btn-xs" id="rain-clear-buf">Temizle (Esc)</button>
          <input type="text" id="rain-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
        </div>
      </div>
    `;

    const arena = state.dom.root.querySelector('#rain-arena');
    const itemsLayer = state.dom.root.querySelector('#rain-items');
    const fxLayer = state.dom.root.querySelector('#rain-fx');
    const bufferEl = state.dom.root.querySelector('#rain-buffer');
    const inputEl = state.dom.root.querySelector('#rain-input');
    const scoreEl = state.dom.root.querySelector('#rain-score');
    const waveEl = state.dom.root.querySelector('#rain-wave');
    const comboEl = state.dom.root.querySelector('#rain-combo');
    const livesEl = state.dom.root.querySelector('#rain-lives');
    const slowBadge = state.dom.root.querySelector('#rain-slow-badge');
    const overEl = state.dom.root.querySelector('#rain-over');

    state.dom.root.querySelector('#rain-back').addEventListener('click', renderArcadeHub);
    state.dom.root.querySelector('#rain-clear-buf').addEventListener('click', () => {
      g.typed = '';
      updateBuffer();
      inputEl.focus();
    });

    const focusFn = () => { if (g.running) inputEl.focus(); };
    arena.addEventListener('click', focusFn);
    state.dom.root.querySelector('#rain-dock').addEventListener('click', focusFn);

    function pickWord() {
      // 11% chance for a powerup dossier
      if (g.cleared >= 4 && Math.random() < 0.11 && !g.items.some(it => it.powerup)) {
        const pu = KA.texts.GAME_WORDS.powerups[Math.floor(Math.random() * KA.texts.GAME_WORDS.powerups.length)];
        return { word: pu.word, powerup: pu };
      }
      const pools = g.wave <= 1
        ? KA.texts.GAME_WORDS.kolay
        : g.wave <= 3
          ? [...KA.texts.GAME_WORDS.kolay, ...KA.texts.GAME_WORDS.orta]
          : [...KA.texts.GAME_WORDS.orta, ...KA.texts.GAME_WORDS.zor];
      // Avoid duplicate active words
      for (let tries = 0; tries < 10; tries++) {
        const w = pools[Math.floor(Math.random() * pools.length)];
        if (!g.items.some(it => it.word === w)) return { word: w, powerup: null };
      }
      return { word: pools[0], powerup: null };
    }

    function spawnItem() {
      const picked = pickWord();
      // Pick from 5 well-spaced horizontal lanes avoiding any dossier near the top
      const lanes = [13, 31, 50, 69, 87];
      const freeLanes = lanes.filter(lx =>
        !g.items.some(it => it.y < 125 && Math.abs(it.xPct - lx) < 17)
      );
      const poolLanes = freeLanes.length > 0 ? freeLanes : lanes;
      const laneX = poolLanes[Math.floor(Math.random() * poolLanes.length)];
      const xPct = Math.max(10, Math.min(90, laneX + (Math.random() * 6 - 3)));
      const baseSpeed = 34 + g.wave * 9 + Math.random() * 14;
      const el = document.createElement('div');
      el.className = 'dossier-drop' + (picked.powerup ? ` pu-${picked.powerup.type}` : '');
      el.style.left = `${xPct}%`;
      el.style.top = `-40px`;
      el.innerHTML = picked.powerup
        ? `<span class="dd-tag">${picked.powerup.label}</span><span class="dd-word mono">${picked.word}</span>`
        : `<span class="dd-icon">📄</span><span class="dd-word mono">${picked.word}</span>`;

      itemsLayer.appendChild(el);
      g.items.push({
        id: g.nextId++,
        word: picked.word,
        powerup: picked.powerup,
        xPct,
        y: -36,
        speed: baseSpeed,
        el
      });
    }

    function spawnStampFx(xPct, yPx, text, cls) {
      const fx = document.createElement('div');
      fx.className = 'stamp-burst ' + (cls || '');
      fx.style.left = `${xPct}%`;
      fx.style.top = `${yPx}px`;
      fx.textContent = text;
      fxLayer.appendChild(fx);
      setTimeout(() => fx.remove(), 800);
    }

    function updateHud() {
      scoreEl.textContent = String(g.score);
      waveEl.textContent = String(g.wave);
      const mult = Math.min(5, 1 + Math.floor(g.combo / 5));
      comboEl.textContent = `x${mult} (${g.combo})`;
      livesEl.textContent = '❤️'.repeat(Math.max(0, g.lives)) + '🖤'.repeat(Math.max(0, 5 - g.lives));
    }

    function updateBuffer() {
      if (!g.typed) {
        bufferEl.innerHTML = '<span class="placeholder">Düşen dosyanın kelimesini yaz...</span>';
      } else {
        bufferEl.textContent = g.typed;
      }
      // Highlight matching prefixes on active dossiers
      const low = KA.texts.toTurkishLower(g.typed);
      g.items.forEach(it => {
        const wEl = it.el.querySelector('.dd-word');
        if (low && it.word.startsWith(low)) {
          it.el.classList.add('locked');
          wEl.innerHTML = `<em class="dd-matched">${it.word.slice(0, low.length)}</em>${it.word.slice(low.length)}`;
        } else {
          it.el.classList.remove('locked');
          wEl.textContent = it.word;
        }
      });
    }

    function destroyItem(idx, byPowerup) {
      const it = g.items[idx];
      if (!it) return;
      g.items.splice(idx, 1);
      it.el.remove();

      g.cleared += 1;
      if (!byPowerup) {
        g.combo += 1;
        if (g.combo > g.maxCombo) g.maxCombo = g.combo;
      }
      const mult = Math.min(5, 1 + Math.floor(g.combo / 5));
      const pts = (it.word.length * 14) * mult;
      g.score += pts;
      g.wave = 1 + Math.floor(g.cleared / 10);

      if (it.powerup && !byPowerup) {
        KA.sound.powerup();
        if (it.powerup.type === 'slow') {
          g.slowUntil = performance.now() + 6000;
          spawnStampFx(it.xPct, it.y, '⏳ MÜHLET!', 'fx-cyan');
        } else if (it.powerup.type === 'heal') {
          g.lives = Math.min(5, g.lives + 1);
          spawnStampFx(it.xPct, it.y, '❤️ +1 CAN!', 'fx-green');
        } else if (it.powerup.type === 'clear') {
          spawnStampFx(50, 180, '💥 TÜMÜ ARŞİVLENDİ!', 'fx-gold');
          while (g.items.length > 0) {
            destroyItem(0, true);
          }
        }
      } else {
        if (!byPowerup) KA.sound.stamp();
        spawnStampFx(it.xPct, it.y, `ONAY +${pts}`, 'fx-ok');
      }
      updateHud();
    }

    function checkExactMatch() {
      const low = KA.texts.toTurkishLower(g.typed.trim());
      if (!low) return false;
      // Find lowest matching dossier
      let matchIdx = -1;
      let maxY = -999;
      for (let i = 0; i < g.items.length; i++) {
        if (g.items[i].word === low && g.items[i].y > maxY) {
          maxY = g.items[i].y;
          matchIdx = i;
        }
      }
      if (matchIdx >= 0) {
        destroyItem(matchIdx, false);
        g.typed = '';
        updateBuffer();
        return true;
      }
      return false;
    }

    function onGameOver() {
      g.running = false;
      KA.sound.fail();
      const { isRecord, xpGain } = KA.storage.recordGameScore('rain', g.score, { cleared: g.cleared });
      overEl.innerHTML = `
        <div class="go-box">
          <div class="go-icon">📑</div>
          <h3>Masa Doldu! ${isRecord ? '<span class="badge-gold">🏆 YENİ REKOR!</span>' : ''}</h3>
          <div class="go-stats mono">
            <div><span>Puan</span><strong class="accent">${g.score}</strong></div>
            <div><span>Onaylanan Dosya</span><strong>${g.cleared}</strong></div>
            <div><span>En Yüksek Kombo</span><strong class="success">${g.maxCombo}</strong></div>
            <div><span>Dalga</span><strong>${g.wave}</strong></div>
          </div>
          <p class="xp-pill">+${xpGain} XP Kazanıldı</p>
          <div class="go-actions">
            <button class="btn-primary" id="rain-retry">↺ Tekrar Oyna</button>
            <button class="btn-ghost" id="rain-hub">Oyun Salonuna Dön</button>
          </div>
        </div>
      `;
      overEl.classList.remove('hidden');
      overEl.querySelector('#rain-retry').addEventListener('click', startRainGame);
      overEl.querySelector('#rain-hub').addEventListener('click', renderArcadeHub);
    }

    const detachInput = attachGameInput(
      inputEl,
      (ch) => {
        if (!g.running) return;
        const lowCh = KA.texts.toTurkishLower(ch);
        const candidate = g.typed + lowCh;
        const anyMatch = g.items.some(it => it.word.startsWith(candidate));
        if (anyMatch) {
          g.typed = candidate;
          KA.sound.keyClick();
          updateBuffer();
          checkExactMatch();
        } else {
          // Allow typing if buffer is empty to show feedback, else buzz error
          g.combo = 0;
          KA.sound.keyError();
          updateHud();
          bufferEl.classList.remove('shake');
          void bufferEl.offsetWidth;
          bufferEl.classList.add('shake');
        }
      },
      (ctrl) => {
        if (!g.running) return;
        g.typed = ctrl ? '' : g.typed.slice(0, -1);
        updateBuffer();
      },
      () => {
        if (!g.running) return false;
        if (!checkExactMatch()) {
          g.typed = '';
          updateBuffer();
        }
        return true;
      }
    );

    const escHandler = (e) => {
      if (e.key === 'Escape' && g.running) {
        g.typed = '';
        updateBuffer();
      }
    };
    document.addEventListener('keydown', escHandler);

    state.cleanupFn = () => {
      g.running = false;
      detachInput();
      document.removeEventListener('keydown', escHandler);
    };

    // Spawn 2 initial dossiers right away so action is instant!
    spawnItem();
    setTimeout(() => { if (g.running) spawnItem(); }, 900);
    inputEl.focus();

    function loop(now) {
      if (!g.running) return;
      const dt = Math.min(0.08, (now - g.lastFrame) / 1000);
      g.lastFrame = now;

      const isSlow = now < g.slowUntil;
      slowBadge.classList.toggle('hidden', !isSlow);
      const speedMult = isSlow ? 0.32 : 1;

      const spawnIntervalMs = Math.max(850, 2350 - g.wave * 190);
      if (now - g.lastSpawn > spawnIntervalMs && g.items.length < 9) {
        g.lastSpawn = now;
        spawnItem();
      }

      const arenaHeight = arena.clientHeight || 420;
      const dangerY = arenaHeight - 44;

      for (let i = g.items.length - 1; i >= 0; i--) {
        const it = g.items[i];
        it.y += it.speed * speedMult * dt;
        it.el.style.top = `${it.y}px`;
        if (it.y >= dangerY) {
          it.el.remove();
          g.items.splice(i, 1);
          g.lives -= 1;
          g.combo = 0;
          g.typed = '';
          KA.sound.keyError();
          arena.classList.remove('damage-flash');
          void arena.offsetWidth;
          arena.classList.add('damage-flash');
          updateBuffer();
          updateHud();
          if (g.lives <= 0) {
            onGameOver();
            return;
          }
        }
      }

      state.rafId = requestAnimationFrame(loop);
    }

    state.rafId = requestAnimationFrame(loop);
  }

  // =======================
  // GAME 2: HAKİM DİKTESİ
  // =======================
  function startJudgeGame() {
    stopCurrentGame();
    state.activeGame = 'judge';

    const g = {
      running: true,
      imlali: false,
      score: 0,
      completedSentences: 0,
      streak: 0,
      impatience: 15, // 0..100 (100 = gameover)
      queue: [],      // pending phrase objects
      scriptIdx: 0,
      activeText: '',
      pos: 0,
      mistakes: 0,
      totalChars: 0,
      startedAt: performance.now(),
      transcript: [],
      lastFrame: performance.now(),
      nextDictationAt: performance.now() + 8000
    };

    // Shuffled courtroom script
    const script = [...KA.texts.COURTROOM_SCRIPT];

    function nextPhrase() {
      const item = script[g.scriptIdx % script.length];
      g.scriptIdx += 1;
      const txt = g.imlali ? item.text : KA.texts.stripPunctuation(item.text);
      return { speaker: item.speaker, text: txt, raw: item.text };
    }

    state.dom.root.innerHTML = `
      <div class="game-shell">
        <div class="game-hud">
          <button class="btn-ghost btn-sm" id="judge-back">← Oyunlar</button>
          <div class="hud-pills">
            <div class="hp-item"><span>PUAN</span><strong class="mono accent" id="jg-score">0</strong></div>
            <div class="hp-item"><span>TUTANAK</span><strong class="mono success" id="jg-count">0 cümle</strong></div>
            <div class="hp-item"><span>BEKLEYEN</span><strong class="mono" id="jg-qlen">0</strong></div>
          </div>
          <label class="checkbox-inline">
            <input type="checkbox" id="jg-imla" /> İmlalı Mod (+%30 Puan)
          </label>
        </div>

        <div class="judge-stage" id="jg-stage">
          <!-- Judge Impatience Meter -->
          <div class="judge-meter-row">
            <div class="jm-label">
              <span>⚖️ HAKİM BEKLEME DÜZEYİ</span>
              <strong id="jg-mood">Sakin Dinliyor</strong>
            </div>
            <div class="jm-track">
              <div class="jm-fill" id="jg-bar" style="width:15%"></div>
            </div>
          </div>

          <!-- Active Speech Bubble -->
          <div class="judge-speech-card" id="jg-speech-card">
            <div class="jsc-speaker" id="jg-speaker">⚖️ Hakim Konuşuyor:</div>
            <div class="jsc-text mono" id="jg-text"></div>
          </div>

          <!-- Pending Queue Preview -->
          <div class="judge-queue-strip" id="jg-queue-strip"></div>

          <!-- Official Live Transcript Log -->
          <div class="judge-transcript-box">
            <div class="jtb-head">📜 CANLI DURUŞMA ZABIT TUTANAĞI</div>
            <div class="jtb-lines" id="jg-transcript">
              <div class="jtb-empty">Yazdığın cümleler burada resmi tutanağa geçecek...</div>
            </div>
          </div>

          <input type="text" id="jg-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <div class="game-over-overlay hidden" id="jg-over"></div>
        </div>
      </div>
    `;

    const scoreEl = state.dom.root.querySelector('#jg-score');
    const countEl = state.dom.root.querySelector('#jg-count');
    const qlenEl = state.dom.root.querySelector('#jg-qlen');
    const moodEl = state.dom.root.querySelector('#jg-mood');
    const barEl = state.dom.root.querySelector('#jg-bar');
    const speakerEl = state.dom.root.querySelector('#jg-speaker');
    const textEl = state.dom.root.querySelector('#jg-text');
    const queueEl = state.dom.root.querySelector('#jg-queue-strip');
    const transEl = state.dom.root.querySelector('#jg-transcript');
    const inputEl = state.dom.root.querySelector('#jg-input');
    const overEl = state.dom.root.querySelector('#jg-over');
    const imlaToggle = state.dom.root.querySelector('#jg-imla');

    state.dom.root.querySelector('#judge-back').addEventListener('click', renderArcadeHub);
    state.dom.root.querySelector('#jg-stage').addEventListener('click', () => { if (g.running) inputEl.focus(); });

    imlaToggle.addEventListener('change', () => {
      g.imlali = imlaToggle.checked;
      inputEl.focus();
    });

    function loadActiveFromQueue() {
      if (g.queue.length === 0) {
        g.queue.push(nextPhrase());
      }
      const cur = g.queue[0];
      g.activeText = cur.text;
      g.pos = 0;
      speakerEl.textContent = `⚖️ ${cur.speaker} Beyanı:`;
      renderActivePhrase();
      renderQueueStrip();
    }

    function renderActivePhrase() {
      let html = '';
      for (let i = 0; i < g.activeText.length; i++) {
        const ch = g.activeText[i];
        let cls = 'jg-c';
        if (i < g.pos) cls += ' done';
        else if (i === g.pos) cls += ' cur';
        html += `<span class="${cls}">${ch}</span>`;
      }
      textEl.innerHTML = html;
    }

    function renderQueueStrip() {
      const waiting = g.queue.slice(1);
      qlenEl.textContent = String(waiting.length);
      if (waiting.length === 0) {
        queueEl.innerHTML = '<span class="jq-calm">✓ Bekleyen beyan yok — Harika gidiyorsun!</span>';
      } else {
        queueEl.innerHTML = waiting.map((it, i) =>
          `<span class="jq-chip">Sırada ${i + 1}: <strong>${it.speaker}</strong> — "${it.text.slice(0, 28)}..."</span>`
        ).join('');
      }
    }

    function finishSentence() {
      const done = g.queue.shift();
      g.completedSentences += 1;
      g.streak += 1;
      const pts = Math.round((done.text.length * 4 + g.streak * 15) * (g.imlali ? 1.3 : 1));
      g.score += pts;
      g.impatience = Math.max(0, g.impatience - 22);

      KA.sound.wordOk(g.streak);
      scoreEl.textContent = String(g.score);
      countEl.textContent = `${g.completedSentences} cümle`;

      g.transcript.unshift({ speaker: done.speaker, text: done.raw });
      if (g.transcript.length > 6) g.transcript.length = 6;
      transEl.innerHTML = g.transcript.map(row =>
        `<div class="jtb-line"><strong>${row.speaker}:</strong> ${row.text}</div>`
      ).join('');

      loadActiveFromQueue();
    }

    function onGameOver() {
      g.running = false;
      KA.sound.fail();
      const elapsedMin = Math.max(0.1, (performance.now() - g.startedAt) / 60000);
      const wpm = Math.round((g.totalChars / 5) / elapsedMin);
      const { isRecord, xpGain } = KA.storage.recordGameScore('judge', g.score, { sentences: g.completedSentences });

      overEl.innerHTML = `
        <div class="go-box">
          <div class="go-icon">⚖️</div>
          <h3>Duruşmaya Ara Verildi! ${isRecord ? '<span class="badge-gold">🏆 YENİ REKOR!</span>' : ''}</h3>
          <div class="go-stats mono">
            <div><span>Puan</span><strong class="accent">${g.score}</strong></div>
            <div><span>Tutanağa Geçen</span><strong>${g.completedSentences} cümle</strong></div>
            <div><span>Ortalama Hız</span><strong class="success">${wpm} KPM</strong></div>
          </div>
          <p class="xp-pill">+${xpGain} XP Kazanıldı</p>
          <div class="go-actions">
            <button class="btn-primary" id="jg-retry">↺ Yeni Duruşma</button>
            <button class="btn-ghost" id="jg-hub">Oyun Salonuna Dön</button>
          </div>
        </div>
      `;
      overEl.classList.remove('hidden');
      overEl.querySelector('#jg-retry').addEventListener('click', startJudgeGame);
      overEl.querySelector('#jg-hub').addEventListener('click', renderArcadeHub);
    }

    const detachInput = attachGameInput(
      inputEl,
      (ch) => {
        if (!g.running) return;
        const expected = g.activeText[g.pos];
        if (ch === expected) {
          g.pos += 1;
          g.totalChars += 1;
          g.impatience = Math.max(0, g.impatience - 0.55);
          KA.sound.keyClick();
          if (g.pos >= g.activeText.length) {
            finishSentence();
          } else {
            renderActivePhrase();
          }
        } else {
          g.mistakes += 1;
          g.streak = 0;
          g.impatience = Math.min(100, g.impatience + 1.5);
          KA.sound.keyError();
          textEl.classList.remove('shake');
          void textEl.offsetWidth;
          textEl.classList.add('shake');
        }
      },
      () => {},
      (kind) => {
        if (kind === 'space' && g.activeText[g.pos] === ' ') {
          g.pos += 1;
          g.totalChars += 1;
          KA.sound.keyClick();
          renderActivePhrase();
          return true;
        }
        return false;
      }
    );

    state.cleanupFn = () => {
      g.running = false;
      detachInput();
    };

    // Start first sentence
    g.queue.push(nextPhrase());
    loadActiveFromQueue();
    inputEl.focus();

    function loop(now) {
      if (!g.running) return;
      const dt = Math.min(0.08, (now - g.lastFrame) / 1000);
      g.lastFrame = now;

      // Queue builds pressure over time
      const difficulty = 1 + Math.floor(g.completedSentences / 4) * 0.22;
      const waitingCount = Math.max(0, g.queue.length - 1);
      const fillRate = (2.1 + waitingCount * 2.4) * difficulty;
      g.impatience = Math.min(100, g.impatience + fillRate * dt);

      // Dictate a new phrase into queue periodically
      if (now >= g.nextDictationAt) {
        if (g.queue.length < 5) {
          g.queue.push(nextPhrase());
          renderQueueStrip();
        }
        const nextDelay = Math.max(4800, 10500 - g.completedSentences * 340);
        g.nextDictationAt = now + nextDelay;
      }

      barEl.style.width = `${Math.round(g.impatience)}%`;
      barEl.classList.toggle('warn', g.impatience >= 55 && g.impatience < 80);
      barEl.classList.toggle('danger', g.impatience >= 80);

      if (g.impatience < 40) moodEl.textContent = 'Sakin Dinliyor ✓';
      else if (g.impatience < 75) moodEl.textContent = 'Biraz Hızlanalım...';
      else moodEl.textContent = '⚠️ Hakim Bekliyor! Hızlan!';

      if (g.impatience >= 100) {
        onGameOver();
        return;
      }

      state.rafId = requestAnimationFrame(loop);
    }

    state.rafId = requestAnimationFrame(loop);
  }

  // =======================
  // GAME 3: SANİYE AVI & KUSURSUZ SERİ
  // =======================
  function startTimeAttackGame() {
    stopCurrentGame();
    state.activeGame = 'timeattack';

    const allWords = [
      ...KA.texts.GAME_WORDS.kolay,
      ...KA.texts.GAME_WORDS.orta,
      ...KA.texts.GAME_WORDS.zor
    ];

    const g = {
      running: false, // starts on first keystroke!
      ended: false,
      suddenDeath: false,
      timeLeft: 15.0,
      maxTime: 25.0,
      score: 0,
      wordsDone: 0,
      combo: 0,
      maxCombo: 0,
      queue: [],
      typed: '',
      lastFrame: performance.now()
    };

    function pickNextWord() {
      if (g.wordsDone < 8) {
        return KA.texts.GAME_WORDS.kolay[Math.floor(Math.random() * KA.texts.GAME_WORDS.kolay.length)];
      }
      if (g.wordsDone < 20) {
        const p = [...KA.texts.GAME_WORDS.kolay, ...KA.texts.GAME_WORDS.orta];
        return p[Math.floor(Math.random() * p.length)];
      }
      return allWords[Math.floor(Math.random() * allWords.length)];
    }

    for (let i = 0; i < 6; i++) g.queue.push(pickNextWord());

    state.dom.root.innerHTML = `
      <div class="game-shell">
        <div class="game-hud">
          <button class="btn-ghost btn-sm" id="ta-back">← Oyunlar</button>
          <div class="hud-pills">
            <div class="hp-item"><span>PUAN</span><strong class="mono accent" id="ta-score">0</strong></div>
            <div class="hp-item"><span>KELİME</span><strong class="mono" id="ta-words">0</strong></div>
            <div class="hp-item"><span>OVERDRIVE</span><strong class="mono success" id="ta-mult">x1</strong></div>
          </div>
          <label class="checkbox-inline" id="ta-sd-wrap">
            <input type="checkbox" id="ta-sd" /> 💀 Kusursuz Mod (Tek Hata = Bitti, 1.5x Puan)
          </label>
        </div>

        <div class="ta-stage" id="ta-stage">
          <div class="ta-timer-bar-wrap">
            <div class="ta-timer-val mono" id="ta-time">15.0s</div>
            <div class="ta-bonus-pop" id="ta-bonus-pop"></div>
            <div class="ta-track"><div class="ta-fill" id="ta-fill" style="width:60%"></div></div>
          </div>

          <div class="ta-focus-word mono" id="ta-word"></div>
          <div class="ta-upcoming mono" id="ta-upcoming"></div>
          <div class="ta-start-hint" id="ta-hint">⚡ İlk harfe bastığın anda kronometre başlar!</div>

          <input type="text" id="ta-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <div class="game-over-overlay hidden" id="ta-over"></div>
        </div>
      </div>
    `;

    const scoreEl = state.dom.root.querySelector('#ta-score');
    const wordsEl = state.dom.root.querySelector('#ta-words');
    const multEl = state.dom.root.querySelector('#ta-mult');
    const timeEl = state.dom.root.querySelector('#ta-time');
    const fillEl = state.dom.root.querySelector('#ta-fill');
    const bonusPop = state.dom.root.querySelector('#ta-bonus-pop');
    const wordEl = state.dom.root.querySelector('#ta-word');
    const upEl = state.dom.root.querySelector('#ta-upcoming');
    const hintEl = state.dom.root.querySelector('#ta-hint');
    const inputEl = state.dom.root.querySelector('#ta-input');
    const overEl = state.dom.root.querySelector('#ta-over');
    const sdCheck = state.dom.root.querySelector('#ta-sd');

    state.dom.root.querySelector('#ta-back').addEventListener('click', renderArcadeHub);
    state.dom.root.querySelector('#ta-stage').addEventListener('click', () => { if (!g.ended) inputEl.focus(); });

    sdCheck.addEventListener('change', () => {
      if (!g.running) g.suddenDeath = sdCheck.checked;
      inputEl.focus();
    });

    function renderWords() {
      const target = g.queue[0];
      let html = '';
      for (let i = 0; i < target.length; i++) {
        let cls = 'ta-ch';
        if (i < g.typed.length) cls += ' ok';
        else if (i === g.typed.length) cls += ' cur';
        html += `<span class="${cls}">${target[i]}</span>`;
      }
      wordEl.innerHTML = html;
      upEl.innerHTML = g.queue.slice(1, 5).map(w => `<span>${w}</span>`).join('');
    }

    function showBonus(txt) {
      bonusPop.textContent = txt;
      bonusPop.classList.remove('pop');
      void bonusPop.offsetWidth;
      bonusPop.classList.add('pop');
    }

    function finishGame(reason) {
      g.running = false;
      g.ended = true;
      KA.sound.fail();
      const { isRecord, xpGain } = KA.storage.recordGameScore('timeattack', g.score, { words: g.wordsDone });

      overEl.innerHTML = `
        <div class="go-box">
          <div class="go-icon">${reason === 'sd' ? '💀' : '⚡'}</div>
          <h3>${reason === 'sd' ? 'Kusursuz Seri Bozuldu!' : 'Süre Doldu!'} ${isRecord ? '<span class="badge-gold">🏆 YENİ REKOR!</span>' : ''}</h3>
          <div class="go-stats mono">
            <div><span>Puan</span><strong class="accent">${g.score}</strong></div>
            <div><span>Kelime</span><strong>${g.wordsDone}</strong></div>
            <div><span>En Uzun Seri</span><strong class="success">${g.maxCombo}</strong></div>
          </div>
          <p class="xp-pill">+${xpGain} XP Kazanıldı</p>
          <div class="go-actions">
            <button class="btn-primary" id="ta-retry">↺ Tekrar Oyna</button>
            <button class="btn-ghost" id="ta-hub">Oyun Salonuna Dön</button>
          </div>
        </div>
      `;
      overEl.classList.remove('hidden');
      overEl.querySelector('#ta-retry').addEventListener('click', startTimeAttackGame);
      overEl.querySelector('#ta-hub').addEventListener('click', renderArcadeHub);
    }

    function startLoopIfNeeded() {
      if (g.running) return;
      g.running = true;
      g.suddenDeath = sdCheck.checked;
      sdCheck.disabled = true;
      hintEl.classList.add('hidden');
      g.lastFrame = performance.now();

      function tick(now) {
        if (!g.running) return;
        const dt = Math.min(0.08, (now - g.lastFrame) / 1000);
        g.lastFrame = now;
        g.timeLeft = Math.max(0, g.timeLeft - dt);
        timeEl.textContent = `${g.timeLeft.toFixed(1)}s`;
        timeEl.classList.toggle('urgent', g.timeLeft <= 4.5);
        fillEl.style.width = `${Math.min(100, (g.timeLeft / g.maxTime) * 100)}%`;
        fillEl.classList.toggle('danger', g.timeLeft <= 4.5);

        if (g.timeLeft <= 0) {
          finishGame('time');
          return;
        }
        state.rafId = requestAnimationFrame(tick);
      }
      state.rafId = requestAnimationFrame(tick);
    }

    const detachInput = attachGameInput(
      inputEl,
      (ch) => {
        if (g.ended) return;
        startLoopIfNeeded();
        const target = g.queue[0];
        const expected = target[g.typed.length];
        if (KA.texts.toTurkishLower(ch) === expected) {
          g.typed += expected;
          KA.sound.keyClick();
          if (g.typed === target) {
            g.wordsDone += 1;
            g.combo += 1;
            if (g.combo > g.maxCombo) g.maxCombo = g.combo;
            const mult = Math.min(5, 1 + Math.floor(g.combo / 5));
            const bonusSec = Math.max(0.55, 1.35 - g.wordsDone * 0.015);
            g.timeLeft = Math.min(g.maxTime, g.timeLeft + bonusSec);
            const pts = Math.round(target.length * 15 * mult * (g.suddenDeath ? 1.5 : 1));
            g.score += pts;

            KA.sound.wordOk(g.combo);
            showBonus(`+${bonusSec.toFixed(2)}sn · +${pts}`);
            scoreEl.textContent = String(g.score);
            wordsEl.textContent = String(g.wordsDone);
            multEl.textContent = `x${mult} (${g.combo})`;

            g.queue.shift();
            g.queue.push(pickNextWord());
            g.typed = '';
          }
          renderWords();
        } else {
          KA.sound.keyError();
          if (g.suddenDeath) {
            finishGame('sd');
            return;
          }
          g.combo = 0;
          g.timeLeft = Math.max(0.1, g.timeLeft - 0.6);
          multEl.textContent = 'x1 (0)';
          wordEl.classList.remove('shake');
          void wordEl.offsetWidth;
          wordEl.classList.add('shake');
        }
      },
      () => {},
      () => true
    );

    state.cleanupFn = () => {
      g.running = false;
      detachInput();
    };

    renderWords();
    inputEl.focus();
  }

  window.KA.games = {
    init,
    onTabActivate,
    onTabDeactivate
  };
})();
