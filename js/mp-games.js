(function () {
  window.KA = window.KA || {};

  const GAME_META = {
    bomb: {
      id: 'bomb',
      name: 'İtiraz Bombası',
      shortName: 'Bomba',
      icon: '💣',
      minPlayers: 2,
      maxPlayers: 8,
      defaultBots: 2,
      tag: '2–8 Oyuncu · Kelime Türetme',
      desc: 'Verilen Türkçe heceyi içeren kelimeyi fitil bitmeden yaz ve bombayı sıradaki katibe at! Hukuk terimi yazarsan fitil hızlanır.'
    },
    tug: {
      id: 'tug',
      name: 'Adalet Terazisi: Halat Çekme',
      shortName: 'Halat Çekme',
      icon: '⚖️',
      minPlayers: 2,
      maxPlayers: 6,
      defaultBots: 1,
      tag: '1v1 / 3v3 · Takım Savaşı',
      desc: 'Mavi Savunma ve Altın İddia karşı karşıya! Hızlı ve kombolu yazarak teraziyi kendi tarafına çek, 5 komboyla dalga başlat.'
    },
    royale: {
      id: 'royale',
      name: 'Kelime Kalesi: Battle Royale',
      shortName: 'Battle Royale',
      icon: '👑',
      minPlayers: 2,
      maxPlayers: 8,
      defaultBots: 3,
      tag: '2–8 Oyuncu · 15sn Eleme',
      desc: 'Her 15 saniyede en düşük puanlı katip elenir! Kalkan ve baskı kelimelerini kap, duruşma salonunun son kalan şampiyonu ol.'
    },
    relay: {
      id: 'relay',
      name: 'Zabıt Bayrak Yarışı',
      shortName: 'Bayrak Yarışı',
      icon: '🤝',
      minPlayers: 2,
      maxPlayers: 4,
      defaultBots: 2,
      tag: '2–4 Oyuncu · Online Co-op',
      desc: 'Ekibinle 5’er kelimelik etaplarda canlı bayrak devret! Sıranı beklerken takım arkadaşını canlı izle, alkışla ve kendi etabına hazırlan.'
    }
  };

  const state = {
    root: null,
    onExitToHub: null,
    view: 'idle', // idle | searching | lobby | playing | gameover
    gameType: null,
    roomCode: null,
    isHost: false,
    imlali: false,
    netStatus: 'idle',

    players: new Map(), // id -> { id, name, avatar, isHost, isBot, botWpm, botAcc, team, lastSeen }
    bots: [],

    unsubRoom: null,
    unsubQuick: null,
    timers: [],
    timeouts: [],
    rafId: null,
    inputDetach: null,

    // Active game-specific state
    match: null
  };

  function myProfile() {
    return KA.storage.getProfile();
  }

  function myId() {
    return KA.storage.getProfile().id;
  }

  function addInterval(fn, ms) {
    const id = setInterval(fn, ms);
    state.timers.push(id);
    return id;
  }

  function addTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    state.timeouts.push(id);
    return id;
  }

  function clearRuntimeOnly() {
    if (state.match) {
      state.match.ended = true;
      if (state.match.botTimer) clearTimeout(state.match.botTimer);
      if (Array.isArray(state.match.botRunners)) {
        state.match.botRunners.forEach(b => { try { b.stop(); } catch (e) {} });
        state.match.botRunners = [];
      }
    }
    state.timers.forEach(t => clearInterval(t));
    state.timers = [];
    state.timeouts.forEach(t => clearTimeout(t));
    state.timeouts = [];
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    if (state.inputDetach) { try { state.inputDetach(); } catch (e) {} state.inputDetach = null; }
  }

  function cleanupAll() {
    clearRuntimeOnly();
    if (state.unsubRoom) { state.unsubRoom(); state.unsubRoom = null; }
    if (state.unsubQuick) { state.unsubQuick(); state.unsubQuick = null; }
    state.view = 'idle';
    state.match = null;
  }

  function attachCleanInput(inputEl, onChar, onBackspace, onSubmit) {
    const kd = (e) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        onBackspace(e.ctrlKey);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
        if (onSubmit && onSubmit(e.key === 'Enter' ? 'enter' : 'space')) {
          e.preventDefault();
          return;
        }
      }
      const vkb = myProfile().virtualKeyboard;
      if (vkb === 'F' || vkb === 'Q') {
        const mapped = KA.keyboards.mapPhysicalKey(e, vkb);
        if (mapped !== null) {
          e.preventDefault();
          onChar(mapped);
        }
      }
    };
    const inp = (e) => {
      if (e && e.isComposing) return;
      const val = inputEl.value;
      inputEl.value = '';
      if (!val) return;
      const vkb = myProfile().virtualKeyboard;
      if (vkb === 'F' || vkb === 'Q') return;
      for (const ch of val) {
        if (ch === ' ' && onSubmit && onSubmit('space')) continue;
        onChar(ch);
      }
    };
    const comp = () => {
      const val = inputEl.value;
      inputEl.value = '';
      if (!val) return;
      const vkb = myProfile().virtualKeyboard;
      if (vkb === 'F' || vkb === 'Q') return;
      for (const ch of val) {
        if (ch === ' ' && onSubmit && onSubmit('space')) continue;
        onChar(ch);
      }
    };
    inputEl.addEventListener('keydown', kd);
    inputEl.addEventListener('input', inp);
    inputEl.addEventListener('compositionend', comp);
    return () => {
      inputEl.removeEventListener('keydown', kd);
      inputEl.removeEventListener('input', inp);
      inputEl.removeEventListener('compositionend', comp);
    };
  }

  function init(root, onExitToHub) {
    state.root = root;
    state.onExitToHub = onExitToHub;
    KA.multiplayer.transport.onStatus((st) => {
      state.netStatus = st;
      updateNetBadge();
    });

    // Check URL deep link ?oyun=XXXXXX
    try {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('oyun');
      const gType = params.get('tur') || 'bomb';
      if (code && code.trim().length >= 4) {
        KA.multiplayer.transport.connect();
        setTimeout(() => {
          KA.app.switchTab('games');
          joinRoom(code.trim().toUpperCase(), false, GAME_META[gType] ? gType : 'bomb');
        }, 300);
      }
    } catch (e) {}
  }

  function updateNetBadge() {
    if (!state.root) return;
    const el = state.root.querySelector('#mpg-net-badge');
    if (!el) return;
    if (state.netStatus === 'online') {
      el.className = 'net-badge net-online';
      el.innerHTML = '<span class="net-dot"></span> Çevrimiçi Sunucu Aktif';
    } else if (state.netStatus === 'connecting') {
      el.className = 'net-badge net-connecting';
      el.innerHTML = '<span class="net-dot"></span> Bağlanıyor...';
    } else {
      el.className = 'net-badge net-local';
      el.innerHTML = '<span class="net-dot"></span> Yerel Çoklu Sekme + Bot';
    }
  }

  function exitToHub() {
    if (state.roomCode) publishRoom({ type: 'LEAVE' });
    cleanupAll();
    state.roomCode = null;
    state.players.clear();
    state.bots = [];
    if (state.onExitToHub) state.onExitToHub();
  }

  function publishRoom(payload) {
    if (!state.roomCode) return;
    KA.multiplayer.transport.publish(`katippusula/v1/mpgame/${state.roomCode}`, Object.assign({
      senderId: myId(),
      ts: Date.now()
    }, payload));
  }

  function myPlayerEntry(teamOverride) {
    const p = myProfile();
    return {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isHost: state.isHost,
      isBot: false,
      team: teamOverride || 'blue',
      lastSeen: Date.now()
    };
  }

  // =======================
  // ENTRY POINTS (Called from games.js Hub)
  // =======================
  function openGameLobby(gameType) {
    KA.multiplayer.transport.connect();
    const code = KA.multiplayer.generateRoomCode();
    joinRoom(code, true, gameType, false);
  }

  function quickPlayWithBots(gameType) {
    KA.multiplayer.transport.connect();
    const meta = GAME_META[gameType];
    if (!meta) return;
    const code = 'MP' + KA.multiplayer.generateRoomCode().slice(0, 4);
    joinRoom(code, true, gameType, false);
    const botPool = KA.multiplayer.BOT_PRESETS;
    for (let i = 0; i < meta.defaultBots; i++) {
      addBot(botPool[i % 3]);
    }
    startMatchAsHost();
  }

  function startQuickMatch(gameType) {
    cleanupAll();
    KA.multiplayer.transport.connect();
    state.view = 'searching';
    state.gameType = gameType;
    const meta = GAME_META[gameType];
    const me = myProfile();
    const qTopic = `katippusula/v1/mpquick/${gameType}`;
    let matched = false;
    let elapsed = 0;

    state.root.innerHTML = `
      <div class="duel-searching-box">
        <div class="radar-ring"><span>${meta.icon}</span></div>
        <h3>${meta.name} — Rakip Aranıyor...</h3>
        <p class="ds-meta">${meta.tag}</p>
        <div class="ds-timer mono" id="mpq-timer">00:00</div>
        <p class="ds-tip" id="mpq-tip">Aynı oyunda sıra bekleyen gerçek katiplerle otomatik eşleşirsin. İstersen hemen botlarla başlayabilirsin!</p>
        <div class="ds-actions">
          <button class="btn-primary" id="mpq-bots">🤖 Hemen Botlarla Oyna</button>
          <button class="btn-secondary" id="mpq-room">🏛️ Özel Oda Kur</button>
          <button class="btn-ghost" id="mpq-cancel">← Vazgeç</button>
        </div>
      </div>
    `;

    state.root.querySelector('#mpq-cancel').addEventListener('click', exitToHub);
    state.root.querySelector('#mpq-bots').addEventListener('click', () => quickPlayWithBots(gameType));
    state.root.querySelector('#mpq-room').addEventListener('click', () => openGameLobby(gameType));

    state.unsubQuick = KA.multiplayer.transport.subscribe(qTopic, (msg) => {
      if (matched || !msg || msg.senderId === me.id) return;
      if (msg.type === 'SEEK' && me.id < msg.senderId) {
        matched = true;
        const code = 'QM' + KA.multiplayer.generateRoomCode().slice(0, 4);
        KA.multiplayer.transport.publish(qTopic, {
          type: 'MATCH',
          senderId: me.id,
          targetId: msg.senderId,
          roomCode: code,
          gameType
        });
        joinRoom(code, true, gameType, true);
      } else if (msg.type === 'MATCH' && msg.targetId === me.id) {
        matched = true;
        joinRoom(msg.roomCode, false, msg.gameType || gameType, true);
      }
    });

    const pingSeek = () => {
      if (matched) return;
      KA.multiplayer.transport.publish(qTopic, { type: 'SEEK', senderId: me.id, name: me.name, gameType });
    };
    pingSeek();

    addInterval(() => {
      elapsed += 1;
      const tEl = state.root.querySelector('#mpq-timer');
      if (tEl) tEl.textContent = `00:${String(elapsed).padStart(2, '0')}`;
      if (elapsed % 2 === 0) pingSeek();
    }, 1000);
  }

  function joinRoom(roomCode, asHost, gameType, autoStartOnGuest) {
    cleanupAll();
    KA.multiplayer.transport.connect();
    state.view = 'lobby';
    state.roomCode = roomCode;
    state.isHost = asHost;
    state.gameType = gameType || 'bomb';
    state.players.clear();
    state.bots = [];

    const me = myPlayerEntry('blue');
    state.players.set(me.id, me);

    const topic = `katippusula/v1/mpgame/${roomCode}`;
    state.unsubRoom = KA.multiplayer.transport.subscribe(topic, (msg) => {
      if (!msg || msg.senderId === myId()) return;
      handleRoomMessage(msg, autoStartOnGuest);
    });

    renderLobby();
    publishRoom({ type: 'JOIN', player: me });

    addInterval(() => {
      if (state.view === 'lobby') {
        publishRoom({ type: 'PING', player: state.players.get(myId()) || myPlayerEntry() });
        const now = Date.now();
        let changed = false;
        for (const [pid, pl] of state.players.entries()) {
          if (pid !== myId() && !pl.isBot && now - (pl.lastSeen || now) > 15000) {
            state.players.delete(pid);
            changed = true;
          }
        }
        if (changed) updateLobbyRoster();
      }
    }, 3000);
  }

  function addBot(preset) {
    const meta = GAME_META[state.gameType];
    if (state.players.size >= meta.maxPlayers) return;
    const bid = `${preset.id}_${Math.random().toString(36).slice(2, 5)}`;
    const blueCount = Array.from(state.players.values()).filter(p => p.team === 'blue').length;
    const goldCount = Array.from(state.players.values()).filter(p => p.team === 'gold').length;
    const team = goldCount <= blueCount ? 'gold' : 'blue';
    const bObj = {
      id: bid,
      name: preset.name,
      avatar: preset.avatar,
      isHost: false,
      isBot: true,
      botWpm: preset.wpm,
      botAcc: preset.acc,
      team
    };
    state.bots.push(bObj);
    state.players.set(bid, bObj);
    if (state.isHost) broadcastSync();
    if (state.view === 'lobby') updateLobbyRoster();
  }

  function removeBot(bid) {
    state.bots = state.bots.filter(b => b.id !== bid);
    state.players.delete(bid);
    if (state.isHost) broadcastSync();
    if (state.view === 'lobby') updateLobbyRoster();
  }

  function broadcastSync() {
    publishRoom({
      type: 'SYNC',
      gameType: state.gameType,
      imlali: state.imlali,
      hostPlayer: state.players.get(myId()),
      bots: state.bots
    });
  }

  function syncBots(botsArr) {
    for (const [id, pl] of state.players.entries()) {
      if (pl.isBot && !botsArr.some(b => b.id === id)) state.players.delete(id);
    }
    botsArr.forEach(b => state.players.set(b.id, Object.assign({}, b)));
  }

  function handleRoomMessage(msg, autoStartOnGuest) {
    if (msg.type === 'JOIN' || msg.type === 'PING') {
      if (msg.player) {
        const cur = state.players.get(msg.player.id) || {};
        state.players.set(msg.player.id, Object.assign({}, cur, msg.player, { lastSeen: Date.now() }));
        if (state.view === 'lobby') updateLobbyRoster();
      }
      if (msg.type === 'JOIN' && state.isHost) {
        broadcastSync();
        if (autoStartOnGuest && state.view === 'lobby' && state.players.size >= 2) {
          addTimeout(() => { if (state.view === 'lobby') startMatchAsHost(); }, 900);
        }
      }
    } else if (msg.type === 'SYNC') {
      if (msg.gameType && GAME_META[msg.gameType]) state.gameType = msg.gameType;
      if (typeof msg.imlali === 'boolean') state.imlali = msg.imlali;
      if (msg.hostPlayer) state.players.set(msg.hostPlayer.id, Object.assign({}, msg.hostPlayer, { lastSeen: Date.now() }));
      if (Array.isArray(msg.bots)) {
        state.bots = msg.bots;
        syncBots(state.bots);
      }
      if (state.view === 'lobby') renderLobby();
    } else if (msg.type === 'EMOTE') {
      showEmote(msg.senderId, msg.emoji);
    } else if (msg.type === 'TEAM_SWITCH') {
      const pl = state.players.get(msg.senderId);
      if (pl) {
        pl.team = msg.team;
        if (state.view === 'lobby') updateLobbyRoster();
      }
    } else if (msg.type === 'LEAVE') {
      state.players.delete(msg.senderId);
      if (state.view === 'lobby') updateLobbyRoster();
    } else if (msg.type === 'MATCH_START') {
      if (msg.gameType) state.gameType = msg.gameType;
      if (typeof msg.imlali === 'boolean') state.imlali = msg.imlali;
      if (Array.isArray(msg.roster)) {
        state.players.clear();
        msg.roster.forEach(p => state.players.set(p.id, Object.assign({}, p)));
      }
      launchGameClient(msg.payload);
    } else if (state.view === 'playing' && state.match && state.match.onMessage) {
      state.match.onMessage(msg);
    }
  }

  // =======================
  // SHARED MULTIPLAYER LOBBY
  // =======================
  function renderLobby() {
    const meta = GAME_META[state.gameType];
    const shareUrl = `${window.location.origin}${window.location.pathname}?oyun=${state.roomCode}&tur=${state.gameType}`;

    state.root.innerHTML = `
      <div class="duel-room-lobby">
        <div class="drl-top">
          <button class="btn-ghost btn-sm" id="mpg-leave">← Oyun Salonuna Dön</button>
          <div class="room-code-box">
            <span class="rcb-lbl">${meta.icon} OYUN ODASI</span>
            <strong class="mono">${state.roomCode}</strong>
            <button class="btn-secondary btn-xs" id="mpg-copy">🔗 Davet Linki</button>
          </div>
          <div id="mpg-net-badge" class="net-badge net-connecting"><span class="net-dot"></span></div>
        </div>

        <div class="mpg-lobby-banner">
          <span class="mpg-lb-icon">${meta.icon}</span>
          <div>
            <h2>${meta.name}</h2>
            <p>${meta.desc}</p>
          </div>
        </div>

        <div class="drl-grid">
          <div class="drl-roster-panel">
            <div class="drl-panel-head">
              <h3>Oyuncular (<span id="mpg-count">${state.players.size}</span>/${meta.maxPlayers})</h3>
              <div class="emote-bar">
                ${['🔥', '💣', '⚖️', '👏', '😎'].map(em => `<button class="emote-btn" data-em="${em}">${em}</button>`).join('')}
              </div>
            </div>
            <div class="drl-roster" id="mpg-roster"></div>
          </div>

          <div class="drl-settings-panel">
            <h3>Oda Ayarları</h3>
            ${state.isHost ? `
              <div class="drl-setting-row">
                <span>Oyun Türü</span>
                <select id="mpg-type-sel" class="ka-select">
                  ${Object.values(GAME_META).map(g => `<option value="${g.id}" ${g.id === state.gameType ? 'selected' : ''}>${g.icon} ${g.name}</option>`).join('')}
                </select>
              </div>
              ${state.gameType !== 'bomb' ? `
                <div class="drl-setting-row">
                  <span>Yazım Kuralı</span>
                  <div class="pill-group" id="mpg-imla-grp">
                    <button class="pill-btn ${!state.imlali ? 'active' : ''}" data-val="0">İmlasız</button>
                    <button class="pill-btn ${state.imlali ? 'active' : ''}" data-val="1">İmlalı</button>
                  </div>
                </div>
              ` : ''}
              ${state.gameType === 'tug' ? `
                <div class="drl-setting-row">
                  <span>Takımın</span>
                  <div class="pill-group" id="mpg-team-grp">
                    <button class="pill-btn ${state.players.get(myId()).team === 'blue' ? 'active' : ''}" data-val="blue">🔵 Savunma</button>
                    <button class="pill-btn ${state.players.get(myId()).team === 'gold' ? 'active' : ''}" data-val="gold">🟡 İddia</button>
                  </div>
                </div>
              ` : ''}
              <div class="drl-bot-adder">
                <label>Salona Yapay Zeka Katip Ekle:</label>
                <div class="bot-add-row">
                  <select id="mpg-bot-sel" class="ka-select">
                    ${KA.multiplayer.BOT_PRESETS.map(b => `<option value="${b.id}">${b.label}</option>`).join('')}
                  </select>
                  <button class="btn-secondary btn-sm" id="mpg-add-bot">+ Bot</button>
                </div>
              </div>
              <button class="btn-primary btn-lg full-w" id="mpg-start">🚀 Oyunu Başlat!</button>
              <p class="drl-hint">Eksik koltuk varsa başlattığında otomatik dengeli bot eklenir.</p>
            ` : `
              ${state.gameType === 'tug' ? `
                <div class="drl-setting-row">
                  <span>Takımın</span>
                  <div class="pill-group" id="mpg-team-grp">
                    <button class="pill-btn ${state.players.get(myId()).team === 'blue' ? 'active' : ''}" data-val="blue">🔵 Savunma</button>
                    <button class="pill-btn ${state.players.get(myId()).team === 'gold' ? 'active' : ''}" data-val="gold">🟡 İddia</button>
                  </div>
                </div>
              ` : ''}
              <div class="drl-guest-wait">
                <div class="spinner-dot"></div>
                <span>Oda kurucusunun oyunu başlatması bekleniyor...</span>
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    updateNetBadge();
    updateLobbyRoster();

    state.root.querySelector('#mpg-leave').addEventListener('click', exitToHub);
    state.root.querySelector('#mpg-copy').addEventListener('click', () => {
      const copyStr = window.location.protocol === 'file:' ? state.roomCode : shareUrl;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copyStr).catch(() => {});
      KA.app.showToast('🔗', 'Davet Kopyalandı!', window.location.protocol === 'file:' ? `Oda Kodu: ${state.roomCode}` : 'Linki arkadaşına gönderip hemen oynayabilirsin.');
    });

    state.root.querySelectorAll('.emote-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        showEmote(myId(), btn.dataset.em);
        publishRoom({ type: 'EMOTE', emoji: btn.dataset.em });
      });
    });

    const teamGrp = state.root.querySelector('#mpg-team-grp');
    if (teamGrp) {
      teamGrp.addEventListener('click', (e) => {
        const b = e.target.closest('.pill-btn');
        if (!b) return;
        const me = state.players.get(myId());
        if (me) me.team = b.dataset.val;
        teamGrp.querySelectorAll('.pill-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        publishRoom({ type: 'TEAM_SWITCH', team: b.dataset.val });
        if (state.isHost) broadcastSync();
        updateLobbyRoster();
      });
    }

    if (state.isHost) {
      state.root.querySelector('#mpg-type-sel').addEventListener('change', (e) => {
        state.gameType = e.target.value;
        broadcastSync();
        renderLobby();
      });
      const imlaGrp = state.root.querySelector('#mpg-imla-grp');
      if (imlaGrp) {
        imlaGrp.addEventListener('click', (e) => {
          const b = e.target.closest('.pill-btn');
          if (!b) return;
          state.imlali = b.dataset.val === '1';
          imlaGrp.querySelectorAll('.pill-btn').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
          broadcastSync();
        });
      }
      state.root.querySelector('#mpg-add-bot').addEventListener('click', () => {
        const sid = state.root.querySelector('#mpg-bot-sel').value;
        const pr = KA.multiplayer.BOT_PRESETS.find(b => b.id === sid);
        if (pr) addBot(pr);
      });
      state.root.querySelector('#mpg-start').addEventListener('click', () => {
        const minP = GAME_META[state.gameType].minPlayers;
        let idx = 0;
        while (state.players.size < minP) {
          addBot(KA.multiplayer.BOT_PRESETS[idx % 3]);
          idx++;
        }
        startMatchAsHost();
      });
    }
  }

  function updateLobbyRoster() {
    const el = state.root && state.root.querySelector('#mpg-roster');
    const cEl = state.root && state.root.querySelector('#mpg-count');
    if (!el) return;
    if (cEl) cEl.textContent = String(state.players.size);
    el.innerHTML = Array.from(state.players.values()).map(pl => `
      <div class="roster-row">
        <div class="rr-left">
          <span class="rr-avatar">${pl.avatar || '⌨️'}</span>
          <div>
            <strong>${pl.name} ${pl.id === myId() ? '<em class="tag-you">(Sen)</em>' : ''}</strong>
            <div class="rr-tags">
              ${pl.isHost ? '<span class="tag-host">KURUCU</span>' : ''}
              ${pl.isBot ? `<span class="tag-bot">🤖 BOT · ${pl.botWpm} KPM</span>` : '<span class="tag-live">CANLI</span>'}
              ${state.gameType === 'tug' ? `<span class="tag-team-${pl.team || 'blue'}">${pl.team === 'gold' ? '🟡 İddia' : '🔵 Savunma'}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="rr-right">
          <span class="rr-emote-slot" id="mp-emote-${pl.id}"></span>
          ${pl.isBot && state.isHost ? `<button class="btn-ghost btn-xs" data-rm="${pl.id}">✕</button>` : '<span class="ready-pill">Hazır ✓</span>'}
        </div>
      </div>
    `).join('');
    el.querySelectorAll('[data-rm]').forEach(btn => {
      btn.addEventListener('click', () => removeBot(btn.dataset.rm));
    });
  }

  function showEmote(pid, emoji) {
    const slot = state.root && state.root.querySelector(`#mp-emote-${pid}`);
    if (!slot) return;
    slot.textContent = emoji;
    slot.classList.remove('pop');
    void slot.offsetWidth;
    slot.classList.add('pop');
    setTimeout(() => { if (slot.textContent === emoji) slot.textContent = ''; }, 2400);
  }

  // =======================
  // MATCH LAUNCHER
  // =======================
  function startMatchAsHost() {
    const roster = Array.from(state.players.values());
    // Ensure balanced teams for Tug-of-War
    if (state.gameType === 'tug') {
      const hasBlue = roster.some(p => p.team === 'blue');
      const hasGold = roster.some(p => p.team === 'gold');
      if (!hasBlue || !hasGold) {
        roster.forEach((p, idx) => { p.team = idx % 2 === 0 ? 'blue' : 'gold'; });
      }
    }

    let payload = {};
    if (state.gameType === 'bomb') {
      const syl = pickSyllable();
      payload = { turnOrder: roster.map(p => p.id), firstSyllable: syl, fuseSec: 9.5 };
    } else if (state.gameType === 'tug') {
      const txtObj = KA.texts.getRandomExamText('karisik');
      const words = KA.texts.buildWordStream(txtObj, state.imlali, 180);
      payload = { durationSec: 60, words };
    } else if (state.gameType === 'royale') {
      const txtObj = KA.texts.getRandomExamText('hukuk');
      const words = KA.texts.buildWordStream(txtObj, state.imlali, 240);
      payload = { roundSec: 15, words };
    } else if (state.gameType === 'relay') {
      const txtObj = KA.texts.getRandomExamText('hukuk');
      const totalWords = roster.length <= 2 ? 40 : 60;
      const words = KA.texts.buildWordStream(txtObj, state.imlali, totalWords).slice(0, totalWords);
      payload = { legSize: 5, timeLimitSec: totalWords <= 40 ? 75 : 105, words, order: roster.map(p => p.id) };
    }

    publishRoom({
      type: 'MATCH_START',
      gameType: state.gameType,
      imlali: state.imlali,
      roster,
      payload
    });
    launchGameClient(payload);
  }

  function launchGameClient(payload) {
    clearRuntimeOnly();
    state.view = 'playing';
    KA.sound.countdown(true);

    if (state.gameType === 'bomb') startBombGame(payload);
    else if (state.gameType === 'tug') startTugGame(payload);
    else if (state.gameType === 'royale') startRoyaleGame(payload);
    else if (state.gameType === 'relay') startRelayGame(payload);
  }

  function pickSyllable(exclude) {
    const arr = KA.texts.BOMB_SYLLABLES;
    let s = arr[Math.floor(Math.random() * arr.length)];
    if (exclude && arr.length > 1 && s === exclude) {
      s = arr[(arr.indexOf(s) + 1) % arr.length];
    }
    return s;
  }

  // ==========================================================
  // GAME 1: 💣 İTİRAZ BOMBASI (Online Hot Potato / BombParty)
  // ==========================================================
  function startBombGame(payload) {
    const roster = Array.from(state.players.values());
    const turnOrder = payload.turnOrder || roster.map(p => p.id);
    const lives = {};
    const stats = {};
    turnOrder.forEach(id => { lives[id] = 3; stats[id] = { words: 0, legal: 0 }; });

    const m = {
      turnOrder,
      turnIdx: 0,
      lives,
      stats,
      syllable: payload.firstSyllable || pickSyllable(),
      fuseTotal: payload.fuseSec || 9.5,
      fuseLeft: payload.fuseSec || 9.5,
      roundNum: 1,
      usedSet: new Set(),
      history: [],
      liveText: '',
      myTyped: '',
      lastTickInt: 10,
      ended: false,
      botTimer: null,
      hintWord: ''
    };
    state.match = m;

    function activeHolderId() {
      return m.turnOrder[m.turnIdx % m.turnOrder.length];
    }

    function nextLivingIndex(fromIdx) {
      for (let step = 1; step <= m.turnOrder.length; step++) {
        const idx = (fromIdx + step) % m.turnOrder.length;
        if (m.lives[m.turnOrder[idx]] > 0) return idx;
      }
      return fromIdx;
    }

    function livingPlayers() {
      return m.turnOrder.filter(id => m.lives[id] > 0);
    }

    state.root.innerHTML = `
      <div class="game-shell">
        <div class="game-hud">
          <button class="btn-ghost btn-sm" id="bomb-quit">← Çık</button>
          <div class="hud-pills">
            <div class="hp-item"><span>ODA</span><strong class="mono accent">${state.roomCode}</strong></div>
            <div class="hp-item"><span>TUR</span><strong class="mono" id="bomb-round">1</strong></div>
            <div class="hp-item"><span>KULLANILAN</span><strong class="mono" id="bomb-used">0 kelime</strong></div>
          </div>
          <span class="badge-gold">⚖️ Hukuk terimi = Hızlı Fitil!</span>
        </div>

        <div class="bomb-arena" id="bomb-arena">
          <!-- Players Ring -->
          <div class="bomb-players-grid" id="bomb-players"></div>

          <!-- Center Bomb Core -->
          <div class="bomb-core" id="bomb-core">
            <div class="bomb-turn-label" id="bomb-turn-lbl">Sıra yükleniyor...</div>
            <div class="bomb-orb" id="bomb-orb">
              <div class="bomb-spark">💥</div>
              <span class="bomb-syl-hint">BU HECEYİ İÇEREN KELİME YAZ</span>
              <strong class="bomb-syllable mono" id="bomb-syl">${m.syllable.toLocaleUpperCase('tr-TR')}</strong>
            </div>
            <div class="bomb-fuse-wrap">
              <div class="bomb-fuse-track"><div class="bomb-fuse-fill" id="bomb-fuse-fill" style="width:100%"></div></div>
              <span class="mono bomb-fuse-sec" id="bomb-fuse-sec">${m.fuseLeft.toFixed(1)}s</span>
            </div>
            <div class="bomb-live-box mono" id="bomb-live-box"></div>
            <div class="bomb-feedback" id="bomb-feedback"></div>
            <div class="bomb-hint-chip hidden" id="bomb-hint-chip"></div>
          </div>

          <!-- Recent Plays Feed -->
          <div class="bomb-feed" id="bomb-feed">
            <span class="bf-empty">Henüz kelime atılmadı — fitil yanıyor!</span>
          </div>

          <input type="text" id="bomb-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <div class="game-over-overlay hidden" id="bomb-over"></div>
        </div>
      </div>
    `;

    const playersEl = state.root.querySelector('#bomb-players');
    const turnLbl = state.root.querySelector('#bomb-turn-lbl');
    const sylEl = state.root.querySelector('#bomb-syl');
    const orbEl = state.root.querySelector('#bomb-orb');
    const fuseFill = state.root.querySelector('#bomb-fuse-fill');
    const fuseSec = state.root.querySelector('#bomb-fuse-sec');
    const liveBox = state.root.querySelector('#bomb-live-box');
    const fbEl = state.root.querySelector('#bomb-feedback');
    const hintEl = state.root.querySelector('#bomb-hint-chip');
    const feedEl = state.root.querySelector('#bomb-feed');
    const roundEl = state.root.querySelector('#bomb-round');
    const usedEl = state.root.querySelector('#bomb-used');
    const inputEl = state.root.querySelector('#bomb-input');
    const overEl = state.root.querySelector('#bomb-over');

    state.root.querySelector('#bomb-quit').addEventListener('click', exitToHub);
    state.root.querySelector('#bomb-arena').addEventListener('click', () => {
      if (!m.ended && activeHolderId() === myId()) inputEl.focus();
    });

    function showFeedback(text, isErr) {
      fbEl.textContent = text;
      fbEl.className = 'bomb-feedback ' + (isErr ? 'err' : 'ok');
    }

    function renderBombUI() {
      const holderId = activeHolderId();
      const holder = state.players.get(holderId);
      const isMyTurn = holderId === myId();

      roundEl.textContent = String(m.roundNum);
      usedEl.textContent = `${m.usedSet.size} kelime`;
      sylEl.textContent = m.syllable.toLocaleUpperCase('tr-TR');

      turnLbl.innerHTML = isMyTurn
        ? '<span class="accent">🔥 SIRA SENDE! Kelimeyi yaz ve ENTER / BOŞLUK bas!</span>'
        : `<span>💣 Bomba <strong>${holder ? holder.name : '?'}</strong> adlı katibin elinde...</span>`;

      playersEl.innerHTML = m.turnOrder.map(pid => {
        const pl = state.players.get(pid) || { name: 'Katip', avatar: '⌨️' };
        const hp = m.lives[pid] || 0;
        const active = pid === holderId && !m.ended;
        return `
          <div class="bp-card ${active ? 'bp-active' : ''} ${hp <= 0 ? 'bp-dead' : ''} ${pid === myId() ? 'bp-me' : ''}">
            <div class="bp-top">
              <span class="bp-av">${pl.avatar || '⌨️'}</span>
              <strong>${pl.name}</strong>
              ${active ? '<span class="bp-bomb-tag">💣</span>' : ''}
            </div>
            <div class="bp-hearts">${hp > 0 ? '❤️'.repeat(hp) + '🖤'.repeat(3 - hp) : '💀 Elendi'}</div>
            <small class="mono">${m.stats[pid].words} kelime</small>
          </div>
        `;
      }).join('');

      updateLiveTypingDisplay();

      if (m.history.length > 0) {
        feedEl.innerHTML = m.history.slice(0, 5).map(h =>
          h.boom
            ? `<span class="bf-chip bf-boom">💥 ${h.name} patladı!</span>`
            : `<span class="bf-chip ${h.isLegal ? 'bf-legal' : ''}">${h.isLegal ? '⚖️ ' : '✓ '}${h.name}: <strong>${h.word}</strong></span>`
        ).join('');
      }

      if (isMyTurn && !m.ended) {
        inputEl.focus();
      }
    }

    function updateLiveTypingDisplay() {
      const holderId = activeHolderId();
      const isMyTurn = holderId === myId();
      const txt = isMyTurn ? m.myTyped : m.liveText;
      liveBox.classList.toggle('my-turn', isMyTurn);
      if (!txt) {
        liveBox.innerHTML = isMyTurn
          ? '<span class="placeholder">Kelimeyi yazmaya başla...</span>'
          : '<span class="placeholder">Rakip düşünüyor...</span>';
      } else {
        const low = KA.texts.toTurkishLower(txt);
        const idx = low.indexOf(m.syllable);
        if (idx >= 0) {
          liveBox.innerHTML = `${txt.slice(0, idx)}<mark>${txt.slice(idx, idx + m.syllable.length)}</mark>${txt.slice(idx + m.syllable.length)}`;
        } else {
          liveBox.textContent = txt;
        }
      }
    }

    function scheduleBotIfNeeded() {
      clearTimeout(m.botTimer);
      if (!state.isHost || m.ended) return;
      const holderId = activeHolderId();
      const holder = state.players.get(holderId);
      if (!holder || !holder.isBot) return;

      const candidates = KA.texts.findBombMatches(m.syllable, m.usedSet, 10);
      // Small chance bot gets stumped on high rounds / short fuses
      const failChance = holder.botWpm < 40 ? 0.16 : holder.botWpm < 60 ? 0.09 : 0.04;
      if (candidates.length === 0 || Math.random() < failChance) {
        return; // Let fuse burn out organically!
      }
      const chosen = candidates[Math.floor(Math.random() * Math.min(5, candidates.length))];
      const thinkMs = Math.max(650, 2200 - holder.botWpm * 18 + Math.random() * 750);
      const msPerChar = Math.max(70, Math.round(11500 / (holder.botWpm * 5)));

      let typedLen = 0;
      m.botTimer = setTimeout(function typeStep() {
        if (m.ended || activeHolderId() !== holderId) return;
        typedLen += 1;
        const partial = chosen.slice(0, typedLen);
        m.liveText = partial;
        updateLiveTypingDisplay();
        publishRoom({ type: 'BOMB_TYPING', holderId, text: partial });

        if (typedLen >= chosen.length) {
          m.botTimer = setTimeout(() => {
            if (!m.ended && activeHolderId() === holderId) {
              hostAcceptWord(holderId, chosen);
            }
          }, 180);
        } else {
          m.botTimer = setTimeout(typeStep, msPerChar * (0.75 + Math.random() * 0.5));
        }
      }, thinkMs);
    }

    function hostAcceptWord(pid, word) {
      const check = KA.texts.isValidBombWord(word, m.syllable, m.usedSet);
      if (!check.ok) return false;
      const nextIdx = nextLivingIndex(m.turnIdx);
      const nextSyl = pickSyllable(m.syllable);
      const baseFuse = Math.max(5.5, 9.5 - Math.floor(m.roundNum / 4) * 0.6);
      const nextFuse = check.isLegal ? Math.max(4.8, baseFuse - 1.4) : baseFuse;

      const update = {
        type: 'BOMB_ACCEPTED',
        pid,
        word: check.word,
        isLegal: check.isLegal,
        nextIdx,
        nextSyl,
        nextFuse,
        roundNum: m.roundNum + 1
      };
      applyBombAccepted(update);
      publishRoom(update);
      return true;
    }

    function applyBombAccepted(u) {
      clearTimeout(m.botTimer);
      m.usedSet.add(u.word);
      if (m.stats[u.pid]) {
        m.stats[u.pid].words += 1;
        if (u.isLegal) m.stats[u.pid].legal += 1;
      }
      const pl = state.players.get(u.pid);
      m.history.unshift({ name: pl ? pl.name : 'Katip', word: u.word, isLegal: u.isLegal });
      m.turnIdx = u.nextIdx;
      m.syllable = u.nextSyl;
      m.fuseTotal = u.nextFuse;
      m.fuseLeft = u.nextFuse;
      m.roundNum = u.roundNum;
      m.myTyped = '';
      m.liveText = '';
      m.hintWord = '';
      hintEl.classList.add('hidden');

      if (u.isLegal) {
        KA.sound.surge();
        showFeedback(`⚖️ HUKUK TERİMİ! "${u.word}" (+Hızlı Fitil!)`, false);
      } else {
        KA.sound.wordOk(3);
        showFeedback(`✓ ${pl ? pl.name : ''}: "${u.word}"`, false);
      }

      renderBombUI();
      scheduleBotIfNeeded();
    }

    function applyBombExplode(u) {
      clearTimeout(m.botTimer);
      KA.sound.boom();
      m.lives[u.pid] = u.livesLeft;
      const pl = state.players.get(u.pid);
      m.history.unshift({ name: pl ? pl.name : 'Katip', boom: true });
      orbEl.classList.remove('shake');
      void orbEl.offsetWidth;
      orbEl.classList.add('shake');
      showFeedback(`💥 BOMBA PATLADI! ${pl ? pl.name : ''} -1 Can`, true);

      if (u.winnerId) {
        endBombMatch(u.winnerId);
        return;
      }

      m.turnIdx = u.nextIdx;
      m.syllable = u.nextSyl;
      m.fuseTotal = u.nextFuse;
      m.fuseLeft = u.nextFuse;
      m.myTyped = '';
      m.liveText = '';
      m.hintWord = '';
      hintEl.classList.add('hidden');

      renderBombUI();
      scheduleBotIfNeeded();
    }

    function endBombMatch(winnerId) {
      m.ended = true;
      clearRuntimeOnly();
      const winner = state.players.get(winnerId);
      const won = winnerId === myId();
      const mySt = m.stats[myId()] || { words: 0, legal: 0 };
      const xpGain = KA.storage.recordMpGameResult('bomb', won, mySt.words, mySt.words);
      if (won) { KA.sound.victory(); if (KA.fx) KA.fx.celebrate(); }
      else KA.sound.stamp();

      overEl.innerHTML = `
        <div class="go-box">
          <div class="go-icon">${won ? '🏆' : '💣'}</div>
          <h3>${won ? 'İtiraz Bombasını Kazandın!' : `Kazanan: ${winner ? winner.name : 'Katip'}`}</h3>
          <div class="go-stats mono">
            <div><span>Yazdığın Kelime</span><strong class="accent">${mySt.words}</strong></div>
            <div><span>Hukuk Bonusu</span><strong class="success">${mySt.legal}</strong></div>
            <div><span>Toplam Tur</span><strong>${m.roundNum}</strong></div>
          </div>
          <p class="xp-pill">+${xpGain} XP Kazanıldı</p>
          <div class="go-actions">
            ${state.isHost ? '<button class="btn-primary" id="bomb-rematch">🔄 Rövanş</button>' : ''}
            <button class="btn-secondary" id="bomb-lobby">🏛️ Odaya Dön</button>
            <button class="btn-ghost" id="bomb-exit">← Oyunlar</button>
          </div>
        </div>
      `;
      overEl.classList.remove('hidden');
      const rem = overEl.querySelector('#bomb-rematch');
      if (rem) rem.addEventListener('click', startMatchAsHost);
      overEl.querySelector('#bomb-lobby').addEventListener('click', () => { state.view = 'lobby'; renderLobby(); });
      overEl.querySelector('#bomb-exit').addEventListener('click', exitToHub);
    }

    function submitMyWord() {
      if (m.ended || activeHolderId() !== myId()) return false;
      const raw = m.myTyped.trim();
      if (!raw) return true;
      const check = KA.texts.isValidBombWord(raw, m.syllable, m.usedSet);
      if (!check.ok) {
        KA.sound.keyError();
        showFeedback(`⚠️ ${check.reason}`, true);
        liveBox.classList.remove('shake');
        void liveBox.offsetWidth;
        liveBox.classList.add('shake');
        return true;
      }
      if (state.isHost) {
        hostAcceptWord(myId(), check.word);
      } else {
        publishRoom({ type: 'BOMB_SUBMIT', word: check.word });
      }
      return true;
    }

    m.onMessage = (msg) => {
      if (m.ended) return;
      if (msg.type === 'BOMB_TYPING' && msg.holderId === activeHolderId()) {
        m.liveText = msg.text || '';
        updateLiveTypingDisplay();
      } else if (msg.type === 'BOMB_SUBMIT' && state.isHost && msg.senderId === activeHolderId()) {
        hostAcceptWord(msg.senderId, msg.word);
      } else if (msg.type === 'BOMB_ACCEPTED') {
        applyBombAccepted(msg);
      } else if (msg.type === 'BOMB_EXPLODE') {
        applyBombExplode(msg);
      }
    };

    state.inputDetach = attachCleanInput(
      inputEl,
      (ch) => {
        if (m.ended || activeHolderId() !== myId()) return;
        m.myTyped += ch;
        KA.sound.keyClick();
        updateLiveTypingDisplay();
        publishRoom({ type: 'BOMB_TYPING', holderId: myId(), text: m.myTyped });
      },
      (ctrl) => {
        if (m.ended || activeHolderId() !== myId()) return;
        m.myTyped = ctrl ? '' : m.myTyped.slice(0, -1);
        updateLiveTypingDisplay();
        publishRoom({ type: 'BOMB_TYPING', holderId: myId(), text: m.myTyped });
      },
      () => submitMyWord()
    );

    renderBombUI();
    scheduleBotIfNeeded();

    let lastFrame = performance.now();
    function tick(now) {
      if (m.ended) return;
      const dt = Math.min(0.1, (now - lastFrame) / 1000);
      lastFrame = now;
      m.fuseLeft = Math.max(0, m.fuseLeft - dt);

      const pct = Math.max(0, (m.fuseLeft / m.fuseTotal) * 100);
      fuseFill.style.width = `${pct}%`;
      fuseFill.classList.toggle('danger', m.fuseLeft <= 3.0);
      orbEl.classList.toggle('urgent', m.fuseLeft <= 3.0);
      fuseSec.textContent = `${m.fuseLeft.toFixed(1)}s`;

      const secInt = Math.ceil(m.fuseLeft);
      if (secInt < m.lastTickInt && secInt > 0) {
        m.lastTickInt = secInt;
        if (secInt <= 5) KA.sound.tick(secInt <= 2);
      }

      // Emergency helpful Turkish example if user has <= 2.6s left
      if (activeHolderId() === myId() && m.fuseLeft <= 2.6 && !m.hintWord) {
        const ex = KA.texts.findBombMatches(m.syllable, m.usedSet, 1);
        if (ex.length > 0) {
          m.hintWord = ex[0];
          hintEl.textContent = `💡 Acil İpucu: ${m.hintWord}`;
          hintEl.classList.remove('hidden');
        }
      }

      if (m.fuseLeft <= 0 && state.isHost) {
        const pid = activeHolderId();
        const left = Math.max(0, (m.lives[pid] || 1) - 1);
        m.lives[pid] = left;
        const alive = livingPlayers();
        const winnerId = alive.length <= 1 ? (alive[0] || pid) : null;
        const nextIdx = nextLivingIndex(m.turnIdx);
        const expMsg = {
          type: 'BOMB_EXPLODE',
          pid,
          livesLeft: left,
          winnerId,
          nextIdx,
          nextSyl: pickSyllable(m.syllable),
          nextFuse: Math.max(6.0, 9.0 - Math.floor(m.roundNum / 5) * 0.5)
        };
        m.lastTickInt = 10;
        applyBombExplode(expMsg);
        publishRoom(expMsg);
        if (winnerId) return;
      }

      state.rafId = requestAnimationFrame(tick);
    }
    state.rafId = requestAnimationFrame(tick);
  }

  // ==========================================================
  // GAME 2: ⚖️ ADALET TERAZİSİ: HALAT ÇEKME (Online 1v1 / Team)
  // ==========================================================
  function startTugGame(payload) {
    const words = payload.words || KA.texts.buildWordStream(KA.texts.getRandomExamText('karisik'), state.imlali, 160);
    const durationSec = payload.durationSec || 60;
    const myTeam = (state.players.get(myId()) && state.players.get(myId()).team) || 'blue';

    const contrib = {};
    for (const pid of state.players.keys()) contrib[pid] = { words: 0, force: 0 };

    const m = {
      words,
      wordIdx: 0,
      typed: '',
      combo: 0,
      myWords: 0,
      balance: 0, // -100 (Blue wins) .. 0 .. +100 (Gold wins)
      timeLeft: durationSec,
      contrib,
      ended: false,
      botRunners: []
    };
    state.match = m;

    state.root.innerHTML = `
      <div class="game-shell">
        <div class="game-hud">
          <button class="btn-ghost btn-sm" id="tug-quit">← Çık</button>
          <div class="hud-pills">
            <div class="hp-item"><span>TAKIMIN</span><strong class="${myTeam === 'gold' ? 'accent' : 'tug-blue-txt'}">${myTeam === 'gold' ? '🟡 ALTIN İDDİA' : '🔵 MAVİ SAVUNMA'}</strong></div>
            <div class="hp-item"><span>SÜRE</span><strong class="mono" id="tug-clock">${durationSec}s</strong></div>
            <div class="hp-item"><span>KOMBO</span><strong class="mono success" id="tug-combo">0 / 5 ⚡</strong></div>
            <div class="hp-item"><span>KELİME</span><strong class="mono" id="tug-words">0</strong></div>
          </div>
          <span class="badge-gold">5 Kombo = Süper Çekiş Dalgası!</span>
        </div>

        <div class="tug-arena" id="tug-arena">
          <!-- Tug Rope & Scale Header -->
          <div class="tug-scoreboard">
            <div class="tug-side side-blue">
              <strong>🔵 MAVİ SAVUNMA</strong>
              <span class="mono" id="tug-blue-list"></span>
            </div>
            <div class="tug-scale-icon" id="tug-scale">⚖️</div>
            <div class="tug-side side-gold">
              <strong>ALTIN İDDİA 🟡</strong>
              <span class="mono" id="tug-gold-list"></span>
            </div>
          </div>

          <div class="tug-rope-wrap">
            <div class="tug-rope-track">
              <div class="tug-zone-blue" id="tug-blue-fill" style="width:50%"></div>
              <div class="tug-zone-gold" id="tug-gold-fill" style="width:50%"></div>
              <div class="tug-center-line"></div>
              <div class="tug-knot" id="tug-knot" style="left:50%">⚖️</div>
            </div>
            <div class="tug-fx-banner" id="tug-fx-banner">Halatı kendi tarafına çek!</div>
          </div>

          <!-- Active Word Focus + Upcoming -->
          <div class="tug-typing-box">
            <div class="ta-focus-word mono" id="tug-cur-word"></div>
            <div class="ta-upcoming mono" id="tug-next-words"></div>
          </div>

          <input type="text" id="tug-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <div class="game-over-overlay hidden" id="tug-over"></div>
        </div>
      </div>
    `;

    const clockEl = state.root.querySelector('#tug-clock');
    const comboEl = state.root.querySelector('#tug-combo');
    const wordsEl = state.root.querySelector('#tug-words');
    const blueList = state.root.querySelector('#tug-blue-list');
    const goldList = state.root.querySelector('#tug-gold-list');
    const blueFill = state.root.querySelector('#tug-blue-fill');
    const goldFill = state.root.querySelector('#tug-gold-fill');
    const knotEl = state.root.querySelector('#tug-knot');
    const scaleEl = state.root.querySelector('#tug-scale');
    const fxBanner = state.root.querySelector('#tug-fx-banner');
    const curWordEl = state.root.querySelector('#tug-cur-word');
    const nextWordsEl = state.root.querySelector('#tug-next-words');
    const inputEl = state.root.querySelector('#tug-input');
    const overEl = state.root.querySelector('#tug-over');

    state.root.querySelector('#tug-quit').addEventListener('click', exitToHub);
    state.root.querySelector('#tug-arena').addEventListener('click', () => { if (!m.ended) inputEl.focus(); });

    function renderWords() {
      const target = m.words[m.wordIdx % m.words.length];
      let html = '';
      for (let i = 0; i < target.length; i++) {
        let cls = 'ta-ch';
        if (i < m.typed.length) cls += ' ok';
        else if (i === m.typed.length) cls += ' cur';
        html += `<span class="${cls}">${target[i]}</span>`;
      }
      curWordEl.innerHTML = html;
      const up = [];
      for (let k = 1; k <= 4; k++) up.push(m.words[(m.wordIdx + k) % m.words.length]);
      nextWordsEl.innerHTML = up.map(w => `<span>${w}</span>`).join('');
    }

    function updateRopeUI() {
      const pctBlue = Math.max(0, Math.min(100, 50 - m.balance / 2));
      const pctGold = 100 - pctBlue;
      blueFill.style.width = `${pctBlue}%`;
      goldFill.style.width = `${pctGold}%`;
      knotEl.style.left = `${pctBlue}%`;
      scaleEl.style.transform = `rotate(${(m.balance / 100) * 18}deg)`;

      const blues = [];
      const golds = [];
      for (const pl of state.players.values()) {
        const st = m.contrib[pl.id] || { words: 0 };
        const txt = `${pl.name} (${st.words})`;
        if (pl.team === 'gold') golds.push(txt);
        else blues.push(txt);
      }
      blueList.textContent = blues.join(' · ');
      goldList.textContent = golds.join(' · ');
    }

    function applyPull(pid, team, force, isSurge, word) {
      if (m.ended) return;
      if (!m.contrib[pid]) m.contrib[pid] = { words: 0, force: 0 };
      m.contrib[pid].words += 1;
      m.contrib[pid].force += force;

      // Blue pulls negative (-), Gold pulls positive (+)
      const delta = team === 'gold' ? force : -force;
      m.balance = Math.max(-100, Math.min(100, m.balance + delta));
      updateRopeUI();

      const pl = state.players.get(pid);
      if (isSurge) {
        KA.sound.surge();
        fxBanner.innerHTML = `<strong class="${team === 'gold' ? 'accent' : 'tug-blue-txt'}">⚡ ${pl ? pl.name : 'Katip'} SÜPER DALGA! (+${force} GÜÇ)</strong>`;
      } else if (pid === myId()) {
        fxBanner.textContent = `✓ "${word}" → +${force} çekiş gücü`;
      }

      if (Math.abs(m.balance) >= 100) {
        finishTug(m.balance <= -100 ? 'blue' : 'gold', true);
      }
    }

    function finishTug(winTeam, knockout) {
      if (m.ended) return;
      m.ended = true;
      m.botRunners.forEach(b => b.stop());
      clearRuntimeOnly();

      const isDraw = winTeam === 'draw';
      const won = !isDraw && winTeam === myTeam;
      const xpGain = KA.storage.recordMpGameResult('tug', won, m.myWords, m.myWords);
      if (won) { KA.sound.victory(); if (KA.fx) KA.fx.celebrate(); }
      else KA.sound.stamp();

      const title = isDraw
        ? 'Berabere! Terazi Dengede Kaldı!'
        : (won ? (knockout ? 'Tam Çekişle Kazandın! 🏆' : 'Teraziyi Takımın Kazandı! 🏆') : (winTeam === 'gold' ? 'Altın İddia Takımı Kazandı!' : 'Mavi Savunma Takımı Kazandı!'));

      overEl.innerHTML = `
        <div class="go-box">
          <div class="go-icon">${won ? '🏆' : '⚖️'}</div>
          <h3>${title}</h3>
          <div class="go-stats mono">
            <div><span>Senin Kelimen</span><strong class="accent">${m.myWords}</strong></div>
            <div><span>Senin Gücün</span><strong class="success">${(m.contrib[myId()] || { force: 0 }).force}</strong></div>
            <div><span>Son Denge</span><strong>${Math.abs(Math.round(m.balance))}%</strong></div>
          </div>
          <p class="xp-pill">+${xpGain} XP Kazanıldı</p>
          <div class="go-actions">
            ${state.isHost ? '<button class="btn-primary" id="tug-rematch">🔄 Rövanş</button>' : ''}
            <button class="btn-secondary" id="tug-lobby">🏛️ Odaya Dön</button>
            <button class="btn-ghost" id="tug-exit">← Oyunlar</button>
          </div>
        </div>
      `;
      overEl.classList.remove('hidden');
      const rem = overEl.querySelector('#tug-rematch');
      if (rem) rem.addEventListener('click', startMatchAsHost);
      overEl.querySelector('#tug-lobby').addEventListener('click', () => { state.view = 'lobby'; renderLobby(); });
      overEl.querySelector('#tug-exit').addEventListener('click', exitToHub);
    }

    m.onMessage = (msg) => {
      if (m.ended) return;
      if (msg.type === 'TUG_PULL') {
        applyPull(msg.pid || msg.senderId, msg.team, msg.force, msg.isSurge, msg.word);
      }
    };

    state.inputDetach = attachCleanInput(
      inputEl,
      (ch) => {
        if (m.ended) return;
        const target = m.words[m.wordIdx % m.words.length];
        const expected = target[m.typed.length];
        const cmpCh = state.imlali ? ch : KA.texts.toTurkishLower(ch);
        if (cmpCh === expected) {
          m.typed += expected;
          KA.sound.keyClick();
          if (m.typed === target) {
            m.myWords += 1;
            m.combo += 1;
            const isSurge = m.combo > 0 && m.combo % 5 === 0;
            const baseForce = Math.min(8, 3 + Math.floor(target.length / 2));
            const force = isSurge ? baseForce + 9 : baseForce;
            wordsEl.textContent = String(m.myWords);
            comboEl.textContent = `${m.combo % 5} / 5 ⚡`;
            if (!isSurge) KA.sound.wordOk(m.combo);

            m.wordIdx += 1;
            m.typed = '';
            applyPull(myId(), myTeam, force, isSurge, target);
            publishRoom({ type: 'TUG_PULL', pid: myId(), team: myTeam, force, isSurge, word: target });
          }
          renderWords();
        } else {
          m.combo = 0;
          comboEl.textContent = '0 / 5 ⚡';
          KA.sound.keyError();
          curWordEl.classList.remove('shake');
          void curWordEl.offsetWidth;
          curWordEl.classList.add('shake');
        }
      },
      () => {},
      () => true
    );

    // Host runs AI bots for Tug-of-War
    if (state.isHost) {
      for (const pl of state.players.values()) {
        if (!pl.isBot) continue;
        let bCombo = 0;
        const runner = KA.multiplayer.createBotRunner(
          { wpm: pl.botWpm || 42, acc: pl.botAcc || 96 },
          200,
          durationSec,
          () => {
            if (m.ended) return;
            bCombo += 1;
            const isSurge = bCombo % 6 === 0;
            const force = isSurge ? 11 : 5;
            applyPull(pl.id, pl.team, force, isSurge, 'kelime');
            publishRoom({ type: 'TUG_PULL', pid: pl.id, team: pl.team, force, isSurge, word: 'kelime' });
          },
          () => {}
        );
        m.botRunners.push(runner);
      }
    }

    addInterval(() => {
      if (m.ended) return;
      m.timeLeft -= 1;
      clockEl.textContent = `${Math.max(0, m.timeLeft)}s`;
      clockEl.classList.toggle('urgent', m.timeLeft <= 10);
      if (m.timeLeft <= 0) {
        const winTeam = m.balance < -1 ? 'blue' : m.balance > 1 ? 'gold' : 'draw';
        finishTug(winTeam, false);
      }
    }, 1000);

    renderWords();
    updateRopeUI();
    inputEl.focus();
  }

  // ==========================================================
  // GAME 3: 👑 KELİME KALESİ: BATTLE ROYALE (15s Eliminations)
  // ==========================================================
  function startRoyaleGame(payload) {
    const words = payload.words || KA.texts.buildWordStream(KA.texts.getRandomExamText('hukuk'), state.imlali, 240);
    const roundSec = payload.roundSec || 15;

    const scores = {};
    const alive = {};
    const totalWords = {};
    for (const pid of state.players.keys()) {
      scores[pid] = 0;
      alive[pid] = true;
      totalWords[pid] = 0;
    }

    const m = {
      words,
      wordIdx: 0,
      typed: '',
      roundNum: 1,
      roundLeft: roundSec,
      roundSec,
      scores,
      alive,
      totalWords,
      eliminatedOrder: [],
      pressureUntil: 0,
      ended: false,
      botRunners: []
    };
    state.match = m;

    function wordPowerType(idx) {
      if (idx > 0 && idx % 6 === 0) return idx % 12 === 0 ? 'attack' : 'shield';
      return null;
    }

    state.root.innerHTML = `
      <div class="game-shell">
        <div class="game-hud">
          <button class="btn-ghost btn-sm" id="roy-quit">← Çık</button>
          <div class="hud-pills">
            <div class="hp-item"><span>TUR</span><strong class="mono accent" id="roy-round">1</strong></div>
            <div class="hp-item"><span>ELEMEYE KALAN</span><strong class="mono danger" id="roy-clock">${roundSec}s</strong></div>
            <div class="hp-item"><span>HAYATTA</span><strong class="mono success" id="roy-alive">${state.players.size}</strong></div>
          </div>
          <span class="badge-gold">🛡️ Kalkan (+35) · ⚡ Baskı (Lidere Darbe!)</span>
        </div>

        <div class="royale-arena" id="roy-arena">
          <div class="roy-banner" id="roy-banner">👑 En düşük puanlı katip 15 saniyede bir elenir!</div>

          <!-- Live Elimination Board -->
          <div class="roy-board" id="roy-board"></div>

          <!-- Typing Box -->
          <div class="roy-typing-stage" id="roy-type-stage">
            <div class="roy-spec-badge hidden" id="roy-spec-badge">👀 ELENDİN — FİNALİSTLERİ CANLI İZLİYORSUN</div>
            <div class="roy-power-chip hidden" id="roy-power-chip"></div>
            <div class="ta-focus-word mono" id="roy-cur-word"></div>
            <div class="ta-upcoming mono" id="roy-next-words"></div>
          </div>

          <input type="text" id="roy-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <div class="game-over-overlay hidden" id="roy-over"></div>
        </div>
      </div>
    `;

    const roundEl = state.root.querySelector('#roy-round');
    const clockEl = state.root.querySelector('#roy-clock');
    const aliveEl = state.root.querySelector('#roy-alive');
    const bannerEl = state.root.querySelector('#roy-banner');
    const boardEl = state.root.querySelector('#roy-board');
    const stageEl = state.root.querySelector('#roy-type-stage');
    const specEl = state.root.querySelector('#roy-spec-badge');
    const powerChip = state.root.querySelector('#roy-power-chip');
    const curWordEl = state.root.querySelector('#roy-cur-word');
    const nextWordsEl = state.root.querySelector('#roy-next-words');
    const inputEl = state.root.querySelector('#roy-input');
    const overEl = state.root.querySelector('#roy-over');

    state.root.querySelector('#roy-quit').addEventListener('click', exitToHub);
    state.root.querySelector('#roy-arena').addEventListener('click', () => {
      if (!m.ended && m.alive[myId()]) inputEl.focus();
    });

    function getLivingSorted() {
      return Array.from(state.players.values())
        .filter(p => m.alive[p.id])
        .sort((a, b) => (m.scores[b.id] || 0) - (m.scores[a.id] || 0));
    }

    function renderBoard() {
      const living = getLivingSorted();
      const dead = Array.from(state.players.values()).filter(p => !m.alive[p.id]);
      aliveEl.textContent = String(living.length);

      const maxSc = Math.max(40, ...living.map(p => m.scores[p.id] || 0));
      boardEl.innerHTML = living.map((pl, idx) => {
        const isDanger = living.length > 1 && idx === living.length - 1;
        const pct = Math.min(100, Math.round(((m.scores[pl.id] || 0) / maxSc) * 100));
        return `
          <div class="roy-row ${pl.id === myId() ? 'roy-me' : ''} ${isDanger ? 'roy-danger' : ''}">
            <span class="roy-rank mono">${idx === 0 ? '👑' : `#${idx + 1}`}</span>
            <span class="roy-name">${pl.avatar || '⌨️'} ${pl.name} ${isDanger ? '<em class="danger-tag">⚠️ ELENME RİSKİ</em>' : ''}</span>
            <div class="roy-bar-track"><div class="roy-bar-fill" style="width:${Math.max(4, pct)}%"></div></div>
            <strong class="mono roy-pts">${m.scores[pl.id] || 0} p</strong>
          </div>
        `;
      }).join('') + dead.map(pl => `
        <div class="roy-row roy-dead">
          <span class="roy-rank">💀</span>
          <span class="roy-name">${pl.avatar || '⌨️'} ${pl.name} (Elendi)</span>
          <div class="roy-bar-track"></div>
          <strong class="mono roy-pts">—</strong>
        </div>
      `).join('');
    }

    function renderWords() {
      const target = m.words[m.wordIdx % m.words.length];
      const pType = wordPowerType(m.wordIdx);
      if (pType === 'shield') {
        powerChip.textContent = '🛡️ KALKAN KELİMESİ (+35 PUAN!)';
        powerChip.className = 'roy-power-chip rpc-shield';
      } else if (pType === 'attack') {
        powerChip.textContent = '⚡ BASKI KELİMESİ (LİDERE DARBE +20!)';
        powerChip.className = 'roy-power-chip rpc-attack';
      } else {
        powerChip.className = 'roy-power-chip hidden';
      }

      let html = '';
      for (let i = 0; i < target.length; i++) {
        let cls = 'ta-ch';
        if (i < m.typed.length) cls += ' ok';
        else if (i === m.typed.length) cls += ' cur';
        html += `<span class="${cls}">${target[i]}</span>`;
      }
      curWordEl.innerHTML = html;
      const up = [];
      for (let k = 1; k <= 3; k++) up.push(m.words[(m.wordIdx + k) % m.words.length]);
      nextWordsEl.innerHTML = up.map(w => `<span>${w}</span>`).join('');
    }

    function triggerPressureFx(attackerName) {
      KA.sound.keyError();
      stageEl.classList.add('pressure-fx');
      bannerEl.innerHTML = `<span class="danger">⚡ ${attackerName} sana Mübaşir Baskısı gönderdi!</span>`;
      addTimeout(() => stageEl.classList.remove('pressure-fx'), 1600);
    }

    function applyElimination(elimId, winnerId, nextRoundNum) {
      KA.sound.gavel();
      m.alive[elimId] = false;
      m.eliminatedOrder.push(elimId);
      const elimPl = state.players.get(elimId);
      bannerEl.innerHTML = `<strong class="danger">🔨 ${elimPl ? elimPl.name : 'Katip'} elendi!</strong>`;

      if (elimId === myId()) {
        specEl.classList.remove('hidden');
      }

      if (winnerId) {
        finishRoyale(winnerId);
        return;
      }

      // Reset round scores for remaining players
      for (const pid in m.scores) m.scores[pid] = 0;
      m.roundNum = nextRoundNum;
      m.roundLeft = m.roundSec;
      roundEl.textContent = String(m.roundNum);
      renderBoard();
    }

    function finishRoyale(winnerId) {
      if (m.ended) return;
      m.ended = true;
      m.botRunners.forEach(b => b.stop());
      clearRuntimeOnly();

      const winner = state.players.get(winnerId);
      const won = winnerId === myId();
      const myTotal = m.totalWords[myId()] || 0;
      const xpGain = KA.storage.recordMpGameResult('royale', won, m.roundNum, myTotal);
      if (won) { KA.sound.victory(); if (KA.fx) KA.fx.celebrate(); }
      else KA.sound.stamp();

      overEl.innerHTML = `
        <div class="go-box">
          <div class="go-icon">${won ? '👑' : '🔨'}</div>
          <h3>${won ? 'Kelime Kalesinin Şampiyonu Oldun!' : `Şampiyon: ${winner ? winner.name : 'Katip'} 👑`}</h3>
          <div class="go-stats mono">
            <div><span>Dayandığın Tur</span><strong class="accent">${m.roundNum}</strong></div>
            <div><span>Toplam Kelimen</span><strong class="success">${myTotal}</strong></div>
          </div>
          <p class="xp-pill">+${xpGain} XP Kazanıldı</p>
          <div class="go-actions">
            ${state.isHost ? '<button class="btn-primary" id="roy-rematch">🔄 Yeni Turnuva</button>' : ''}
            <button class="btn-secondary" id="roy-lobby">🏛️ Odaya Dön</button>
            <button class="btn-ghost" id="roy-exit">← Oyunlar</button>
          </div>
        </div>
      `;
      overEl.classList.remove('hidden');
      const rem = overEl.querySelector('#roy-rematch');
      if (rem) rem.addEventListener('click', startMatchAsHost);
      overEl.querySelector('#roy-lobby').addEventListener('click', () => { state.view = 'lobby'; renderLobby(); });
      overEl.querySelector('#roy-exit').addEventListener('click', exitToHub);
    }

    m.onMessage = (msg) => {
      if (m.ended) return;
      if (msg.type === 'ROY_SCORE') {
        const pid = msg.pid || msg.senderId;
        if (m.alive[pid]) {
          m.scores[pid] = msg.score;
          m.totalWords[pid] = msg.totalWords || m.totalWords[pid];
          renderBoard();
        }
      } else if (msg.type === 'ROY_ATTACK' && msg.targetId === myId() && m.alive[myId()]) {
        triggerPressureFx(msg.fromName || 'Rakip');
      } else if (msg.type === 'ROY_ELIM') {
        applyElimination(msg.elimId, msg.winnerId, msg.nextRoundNum);
      }
    };

    state.inputDetach = attachCleanInput(
      inputEl,
      (ch) => {
        if (m.ended || !m.alive[myId()]) return;
        const target = m.words[m.wordIdx % m.words.length];
        const cmpCh = state.imlali ? ch : KA.texts.toTurkishLower(ch);
        if (cmpCh === target[m.typed.length]) {
          m.typed += target[m.typed.length];
          KA.sound.keyClick();
          if (m.typed === target) {
            const pType = wordPowerType(m.wordIdx);
            const pts = target.length * 3 + (pType === 'shield' ? 35 : pType === 'attack' ? 20 : 5);
            m.scores[myId()] = (m.scores[myId()] || 0) + pts;
            m.totalWords[myId()] = (m.totalWords[myId()] || 0) + 1;

            if (pType === 'shield') {
              KA.sound.surge();
              bannerEl.innerHTML = '<span class="success">🛡️ Kalkan aktif! +35 tur puanı!</span>';
            } else if (pType === 'attack') {
              KA.sound.surge();
              const living = getLivingSorted();
              const targetLead = living.find(p => p.id !== myId());
              if (targetLead) {
                bannerEl.innerHTML = `<span class="accent">⚡ ${targetLead.name} üzerine baskı gönderdin!</span>`;
                publishRoom({ type: 'ROY_ATTACK', targetId: targetLead.id, fromName: myProfile().name });
              }
            } else {
              KA.sound.wordOk(2);
            }

            m.wordIdx += 1;
            m.typed = '';
            renderBoard();
            publishRoom({ type: 'ROY_SCORE', pid: myId(), score: m.scores[myId()], totalWords: m.totalWords[myId()] });
          }
          renderWords();
        } else {
          KA.sound.keyError();
          curWordEl.classList.remove('shake');
          void curWordEl.offsetWidth;
          curWordEl.classList.add('shake');
        }
      },
      () => {},
      () => true
    );

    // Host runs AI bots
    if (state.isHost) {
      for (const pl of state.players.values()) {
        if (!pl.isBot) continue;
        const runner = KA.multiplayer.createBotRunner(
          { wpm: pl.botWpm || 40, acc: pl.botAcc || 95 },
          400,
          0,
          () => {
            if (m.ended || !m.alive[pl.id]) return;
            const gain = 18 + Math.floor(Math.random() * 14);
            m.scores[pl.id] = (m.scores[pl.id] || 0) + gain;
            m.totalWords[pl.id] = (m.totalWords[pl.id] || 0) + 1;
            renderBoard();
            publishRoom({ type: 'ROY_SCORE', pid: pl.id, score: m.scores[pl.id], totalWords: m.totalWords[pl.id] });
          },
          () => {}
        );
        m.botRunners.push(runner);
      }
    }

    // Round elimination clock
    addInterval(() => {
      if (m.ended) return;
      m.roundLeft -= 1;
      clockEl.textContent = `${Math.max(0, m.roundLeft)}s`;
      clockEl.classList.toggle('urgent', m.roundLeft <= 4);
      if (m.roundLeft <= 3 && m.roundLeft > 0) KA.sound.tick(true);

      if (m.roundLeft <= 0 && state.isHost) {
        const living = getLivingSorted();
        if (living.length <= 1) {
          finishRoyale(living[0] ? living[0].id : myId());
          return;
        }
        const elim = living[living.length - 1];
        const remaining = living.slice(0, -1);
        const winnerId = remaining.length === 1 ? remaining[0].id : null;
        const nextRoundNum = m.roundNum + 1;
        publishRoom({ type: 'ROY_ELIM', elimId: elim.id, winnerId, nextRoundNum });
        applyElimination(elim.id, winnerId, nextRoundNum);
      }
    }, 1000);

    renderBoard();
    renderWords();
    inputEl.focus();
  }

  // ==========================================================
  // GAME 4: 🤝 ZABIT BAYRAK YARIŞI (Online Co-op Team Relay)
  // ==========================================================
  function startRelayGame(payload) {
    const words = payload.words || KA.texts.buildWordStream(KA.texts.getRandomExamText('hukuk'), state.imlali, 45).slice(0, 45);
    const legSize = payload.legSize || 5;
    const order = payload.order || Array.from(state.players.keys());
    const timeLimit = payload.timeLimitSec || 90;

    const myStats = { words: 0 };

    const m = {
      words,
      legSize,
      order,
      wordIdx: 0,
      typed: '',
      liveRemoteTyped: '',
      timeLeft: timeLimit,
      startedAt: performance.now(),
      claps: 0,
      ended: false,
      botTimer: null,
      myStats
    };
    state.match = m;

    function legIndexFor(wIdx) {
      return Math.floor(wIdx / m.legSize);
    }

    function runnerIdFor(wIdx) {
      return m.order[legIndexFor(wIdx) % m.order.length];
    }

    function isMyLeg() {
      return runnerIdFor(m.wordIdx) === myId();
    }

    function myNextLegWords() {
      // Find next leg index owned by me after current leg
      const curLeg = legIndexFor(m.wordIdx);
      for (let lg = curLeg + 1; lg <= curLeg + m.order.length; lg++) {
        if (m.order[lg % m.order.length] === myId()) {
          const start = lg * m.legSize;
          if (start < m.words.length) {
            return m.words.slice(start, start + m.legSize);
          }
        }
      }
      return [];
    }

    state.root.innerHTML = `
      <div class="game-shell">
        <div class="game-hud">
          <button class="btn-ghost btn-sm" id="rel-quit">← Çık</button>
          <div class="hud-pills">
            <div class="hp-item"><span>DOSYA İLERLEMESİ</span><strong class="mono accent" id="rel-prog">0 / ${words.length}</strong></div>
            <div class="hp-item"><span>KALAN SÜRE</span><strong class="mono" id="rel-clock">${timeLimit}s</strong></div>
            <div class="hp-item"><span>TAKIM HIZI</span><strong class="mono success" id="rel-wpm">0 KPM</strong></div>
          </div>
          <button class="btn-secondary btn-sm" id="rel-clap">👏 Alkışla & Moral Ver</button>
        </div>

        <div class="relay-arena" id="rel-arena">
          <!-- Team Progress Bar -->
          <div class="rel-bar-track"><div class="rel-bar-fill" id="rel-bar-fill" style="width:0%"></div></div>

          <!-- Relay Roster Strip -->
          <div class="rel-roster" id="rel-roster"></div>

          <!-- Active Baton Stage -->
          <div class="rel-stage" id="rel-stage">
            <div class="rel-turn-banner" id="rel-turn-banner">Bayrak hazırlanıyor...</div>
            <div class="rel-leg-words mono" id="rel-leg-words"></div>
            <div class="rel-preview-box hidden" id="rel-preview-box"></div>
            <div class="rel-clap-fx" id="rel-clap-fx"></div>
          </div>

          <input type="text" id="rel-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <div class="game-over-overlay hidden" id="rel-over"></div>
        </div>
      </div>
    `;

    const progEl = state.root.querySelector('#rel-prog');
    const clockEl = state.root.querySelector('#rel-clock');
    const wpmEl = state.root.querySelector('#rel-wpm');
    const barFill = state.root.querySelector('#rel-bar-fill');
    const rosterEl = state.root.querySelector('#rel-roster');
    const stageEl = state.root.querySelector('#rel-stage');
    const bannerEl = state.root.querySelector('#rel-turn-banner');
    const legWordsEl = state.root.querySelector('#rel-leg-words');
    const previewEl = state.root.querySelector('#rel-preview-box');
    const clapFx = state.root.querySelector('#rel-clap-fx');
    const inputEl = state.root.querySelector('#rel-input');
    const overEl = state.root.querySelector('#rel-over');

    state.root.querySelector('#rel-quit').addEventListener('click', exitToHub);
    state.root.querySelector('#rel-arena').addEventListener('click', () => {
      if (!m.ended && isMyLeg()) inputEl.focus();
    });
    state.root.querySelector('#rel-clap').addEventListener('click', () => {
      showClap(myProfile().name);
      publishRoom({ type: 'REL_CLAP', fromName: myProfile().name });
      if (isMyLeg()) inputEl.focus();
    });

    function showClap(name) {
      KA.sound.wordOk(6);
      clapFx.textContent = `👏🔥 ${name} ekibe moral veriyor!`;
      clapFx.classList.remove('pop');
      void clapFx.offsetWidth;
      clapFx.classList.add('pop');
    }

    function renderRelayUI() {
      const curRunnerId = runnerIdFor(m.wordIdx);
      const nextRunnerId = runnerIdFor((legIndexFor(m.wordIdx) + 1) * m.legSize);
      const curPl = state.players.get(curRunnerId);
      const mine = curRunnerId === myId();

      const pct = Math.min(100, Math.round((m.wordIdx / m.words.length) * 100));
      progEl.textContent = `${m.wordIdx} / ${m.words.length}`;
      barFill.style.width = `${pct}%`;

      const elapsedMin = Math.max(0.05, (performance.now() - m.startedAt) / 60000);
      wpmEl.textContent = `${Math.round(m.wordIdx / elapsedMin)} KPM`;

      rosterEl.innerHTML = m.order.map(pid => {
        const pl = state.players.get(pid) || { name: 'Katip', avatar: '⌨️' };
        const active = pid === curRunnerId;
        const upNext = !active && pid === nextRunnerId;
        return `
          <div class="rel-runner-card ${active ? 'rrc-active' : ''} ${upNext ? 'rrc-next' : ''}">
            <span class="rrc-av">${pl.avatar || '⌨️'}</span>
            <div>
              <strong>${pl.name} ${pid === myId() ? '(Sen)' : ''}</strong>
              <small>${active ? '🏃 Bayrak Onda!' : upNext ? '⏭️ Sıradaki' : '⏳ Hazır'}</small>
            </div>
          </div>
        `;
      }).join('');

      stageEl.classList.toggle('my-baton', mine);
      bannerEl.innerHTML = mine
        ? '<span class="accent">📜 BAYRAK SENDE! Bu 5 kelimeyi hızla bitir ve devret!</span>'
        : `<span>👀 <strong>${curPl ? curPl.name : 'Takım Arkadaşın'}</strong> yazıyor... Sıranı bekle!</span>`;

      // Render the 5 words of the current leg
      const legStart = legIndexFor(m.wordIdx) * m.legSize;
      const legEnd = Math.min(m.words.length, legStart + m.legSize);
      const typedNow = mine ? m.typed : m.liveRemoteTyped;

      let html = '';
      for (let i = legStart; i < legEnd; i++) {
        const w = m.words[i];
        if (i < m.wordIdx) {
          html += `<span class="rw-chip rw-done">${w}</span>`;
        } else if (i === m.wordIdx) {
          let inner = '';
          for (let c = 0; c < w.length; c++) {
            let cls = 'ta-ch';
            if (c < typedNow.length) cls += (typedNow[c] === w[c] ? ' ok' : ' err-ch');
            else if (c === typedNow.length) cls += ' cur';
            inner += `<span class="${cls}">${w[c]}</span>`;
          }
          html += `<span class="rw-chip rw-cur">${inner}</span>`;
        } else {
          html += `<span class="rw-chip">${w}</span>`;
        }
      }
      legWordsEl.innerHTML = html;

      // Show upcoming leg preview while waiting for your turn
      if (!mine) {
        const preview = myNextLegWords();
        if (preview.length > 0) {
          previewEl.innerHTML = `<span>⏭️ Senin Sıradaki Etabın:</span> <strong class="mono">${preview.join(' · ')}</strong>`;
          previewEl.classList.remove('hidden');
        } else {
          previewEl.classList.add('hidden');
        }
      } else {
        previewEl.classList.add('hidden');
        inputEl.focus();
      }
    }

    function advanceWord(newIdx) {
      const prevRunner = runnerIdFor(m.wordIdx);
      m.wordIdx = newIdx;
      m.typed = '';
      m.liveRemoteTyped = '';

      if (m.wordIdx >= m.words.length) {
        finishRelay(true);
        return;
      }

      const nextRunner = runnerIdFor(m.wordIdx);
      if (nextRunner !== prevRunner) {
        KA.sound.baton();
        if (nextRunner === myId()) {
          KA.app.showToast('📜', 'BAYRAK SENDE!', 'Sıradaki 5 kelimeyi hemen yaz!');
        }
      }
      renderRelayUI();
      scheduleRelayBot();
    }

    function scheduleRelayBot() {
      clearTimeout(m.botTimer);
      if (!state.isHost || m.ended) return;
      const rid = runnerIdFor(m.wordIdx);
      const runner = state.players.get(rid);
      if (!runner || !runner.isBot) return;

      const target = m.words[m.wordIdx];
      const msPerChar = Math.max(55, Math.round(11800 / ((runner.botWpm || 44) * 5)));
      let cLen = 0;

      m.botTimer = setTimeout(function stepChar() {
        if (m.ended || runnerIdFor(m.wordIdx) !== rid) return;
        cLen += 1;
        m.liveRemoteTyped = target.slice(0, cLen);
        renderRelayUI();
        publishRoom({ type: 'REL_TYPING', wordIdx: m.wordIdx, text: m.liveRemoteTyped });

        if (cLen >= target.length) {
          m.botTimer = setTimeout(() => {
            if (m.ended || runnerIdFor(m.wordIdx) !== rid) return;
            const nextIdx = m.wordIdx + 1;
            publishRoom({ type: 'REL_WORD_DONE', nextIdx });
            advanceWord(nextIdx);
          }, 110);
        } else {
          m.botTimer = setTimeout(stepChar, msPerChar * (0.75 + Math.random() * 0.45));
        }
      }, 280);
    }

    function finishRelay(success) {
      if (m.ended) return;
      m.ended = true;
      clearTimeout(m.botTimer);
      clearRuntimeOnly();

      const elapsedSec = Math.max(1, (performance.now() - m.startedAt) / 1000);
      const teamWpm = Math.round((m.wordIdx / elapsedSec) * 60);
      const grade = !success ? 'D' : teamWpm >= 62 ? 'S+' : teamWpm >= 48 ? 'A' : teamWpm >= 35 ? 'B' : 'C';
      const xpGain = KA.storage.recordMpGameResult('relay', success, teamWpm, m.myStats.words);
      if (success) KA.sound.victory();
      else KA.sound.fail();

      overEl.innerHTML = `
        <div class="go-box">
          <div class="go-icon">${success ? '🤝' : '⏱️'}</div>
          <h3>${success ? `Tutanak Tamamlandı! Derece: ${grade}` : 'Mahkeme Süresi Doldu!'}</h3>
          <div class="go-stats mono">
            <div><span>Takım Hızı</span><strong class="accent">${teamWpm} KPM</strong></div>
            <div><span>Tamamlanan</span><strong class="success">${m.wordIdx}/${m.words.length}</strong></div>
            <div><span>Süre</span><strong>${elapsedSec.toFixed(1)}sn</strong></div>
          </div>
          <p class="xp-pill">+${xpGain} XP Kazanıldı</p>
          <div class="go-actions">
            ${state.isHost ? '<button class="btn-primary" id="rel-rematch">🔄 Yeni Dosya</button>' : ''}
            <button class="btn-secondary" id="rel-lobby">🏛️ Odaya Dön</button>
            <button class="btn-ghost" id="rel-exit">← Oyunlar</button>
          </div>
        </div>
      `;
      overEl.classList.remove('hidden');
      const rem = overEl.querySelector('#rel-rematch');
      if (rem) rem.addEventListener('click', startMatchAsHost);
      overEl.querySelector('#rel-lobby').addEventListener('click', () => { state.view = 'lobby'; renderLobby(); });
      overEl.querySelector('#rel-exit').addEventListener('click', exitToHub);
    }

    m.onMessage = (msg) => {
      if (m.ended) return;
      if (msg.type === 'REL_TYPING' && msg.wordIdx === m.wordIdx) {
        m.liveRemoteTyped = msg.text || '';
        renderRelayUI();
      } else if (msg.type === 'REL_WORD_DONE' && msg.nextIdx > m.wordIdx) {
        advanceWord(msg.nextIdx);
      } else if (msg.type === 'REL_CLAP') {
        showClap(msg.fromName || 'Ekip');
      }
    };

    state.inputDetach = attachCleanInput(
      inputEl,
      (ch) => {
        if (m.ended || !isMyLeg()) return;
        const target = m.words[m.wordIdx];
        const cmpCh = state.imlali ? ch : KA.texts.toTurkishLower(ch);
        if (cmpCh === target[m.typed.length]) {
          m.typed += target[m.typed.length];
          KA.sound.keyClick();
          if (m.typed === target) {
            m.myStats.words += 1;
            const nextIdx = m.wordIdx + 1;
            publishRoom({ type: 'REL_WORD_DONE', nextIdx });
            advanceWord(nextIdx);
          } else {
            publishRoom({ type: 'REL_TYPING', wordIdx: m.wordIdx, text: m.typed });
            renderRelayUI();
          }
        } else {
          KA.sound.keyError();
          legWordsEl.classList.remove('shake');
          void legWordsEl.offsetWidth;
          legWordsEl.classList.add('shake');
        }
      },
      () => {},
      () => true
    );

    addInterval(() => {
      if (m.ended) return;
      m.timeLeft -= 1;
      clockEl.textContent = `${Math.max(0, m.timeLeft)}s`;
      clockEl.classList.toggle('urgent', m.timeLeft <= 12);
      if (m.timeLeft <= 0) finishRelay(false);
    }, 1000);

    renderRelayUI();
    scheduleRelayBot();
  }

  window.KA.mpGames = {
    GAME_META,
    init,
    openGameLobby,
    quickPlayWithBots,
    startQuickMatch,
    joinRoom,
    cleanupAll
  };
})();
