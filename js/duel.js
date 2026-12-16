(function () {
  window.KA = window.KA || {};

  const state = {
    view: 'hub', // hub | searching | room | racing | results
    netStatus: 'idle',
    roomCode: null,
    isHost: false,
    unsubRoom: null,
    unsubQuick: null,
    seekTimer: null,
    seekElapsed: 0,
    heartbeatTimer: null,
    raceTimer: null,
    countdownTimer: null,
    botRunners: [],

    // Selected duel config
    config: {
      mode: 'words40',   // words40 | timed60 | timed180
      imlali: true,
      category: 'hukuk'
    },

    // Room participants: Map<id, playerObj>
    players: new Map(),
    bots: [],            // array of { id, presetId, name, avatar, wpm, acc }

    // Active race state
    words: [],
    wordIdx: 0,
    currentInput: '',
    wordResults: [],
    totalKeys: 0,
    correctKeys: 0,
    raceStartedAt: 0,
    raceActive: false,
    myFinished: false,
    myFinishTime: 0,
    lastBroadcastAt: 0,
    dom: {}
  };

  function myId() {
    return KA.storage.getProfile().id;
  }

  function myPlayerObj(extra) {
    const p = KA.storage.getProfile();
    return Object.assign({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isHost: state.isHost,
      isBot: false,
      ready: true,
      progress: 0,
      words: 0,
      wpm: 0,
      accuracy: 100,
      finished: false,
      finishTime: null,
      lastSeen: Date.now()
    }, extra || {});
  }

  function init(root) {
    state.dom.root = root;
    KA.multiplayer.transport.onStatus((st) => {
      state.netStatus = st;
      updateNetBadge();
    });
    renderHub();

    // Check URL ?oda=XXXXXX for instant frictionless invite join!
    try {
      const params = new URLSearchParams(window.location.search);
      const inviteCode = params.get('oda');
      if (inviteCode && inviteCode.trim().length >= 4) {
        KA.multiplayer.transport.connect();
        setTimeout(() => {
          KA.app.switchTab('duel');
          joinRoom(inviteCode.trim().toUpperCase(), false);
        }, 250);
      }
    } catch (e) {}
  }

  function onTabActivate() {
    KA.multiplayer.transport.connect();
    updateNetBadge();
  }

  function updateNetBadge() {
    const el = state.dom.root && state.dom.root.querySelector('#duel-net-badge');
    if (!el) return;
    if (state.netStatus === 'online') {
      el.className = 'net-badge net-online';
      el.innerHTML = '<span class="net-dot"></span> Çevrimiçi Sunucu Aktif · Gerçek Zamanlı Düello Hazır';
    } else if (state.netStatus === 'connecting') {
      el.className = 'net-badge net-connecting';
      el.innerHTML = '<span class="net-dot"></span> Çevrimiçi Arena Bağlanıyor...';
    } else {
      el.className = 'net-badge net-local';
      el.innerHTML = '<span class="net-dot"></span> Yerel Çoklu Sekme + AI Bot Modu Aktif';
    }
  }

  function cleanupRoom() {
    if (state.unsubRoom) { state.unsubRoom(); state.unsubRoom = null; }
    if (state.unsubQuick) { state.unsubQuick(); state.unsubQuick = null; }
    clearInterval(state.seekTimer); state.seekTimer = null;
    clearInterval(state.heartbeatTimer); state.heartbeatTimer = null;
    clearInterval(state.raceTimer); state.raceTimer = null;
    clearTimeout(state.countdownTimer); state.countdownTimer = null;
    state.botRunners.forEach(b => b.stop());
    state.botRunners = [];
    state.raceActive = false;
    state.myFinished = false;
  }

  function modeLabel(mode) {
    if (mode === 'timed60') return '1 Dakika Düello';
    if (mode === 'timed180') return '3 Dakika Resmi Sınav';
    return '40 Kelime Sprint';
  }

  function modeDuration(mode) {
    if (mode === 'timed60') return 60;
    if (mode === 'timed180') return 180;
    return 0;
  }

  // =======================
  // VIEW 1: HUB
  // =======================
  function renderHub() {
    cleanupRoom();
    state.view = 'hub';
    state.roomCode = null;
    state.players.clear();
    state.bots = [];

    state.dom.root.innerHTML = `
      <div class="duel-hub">
        <div class="duel-hub-head">
          <div>
            <h2>⚔️ Online Katip Düellosu</h2>
            <p>Gerçek rakiplerle eş zamanlı yarış, özel oda kurup arkadaşlarını davet et veya yapay zeka katiplere meydan oku.</p>
          </div>
          <div id="duel-net-badge" class="net-badge net-connecting">
            <span class="net-dot"></span> Bağlanıyor...
          </div>
        </div>

        <!-- Mode Selector Strip -->
        <div class="duel-mode-strip">
          <div class="pill-group" id="duel-cfg-mode">
            <button class="pill-btn ${state.config.mode === 'words40' ? 'active' : ''}" data-val="words40">⚡ 40 Kelime Sprint</button>
            <button class="pill-btn ${state.config.mode === 'timed60' ? 'active' : ''}" data-val="timed60">⏱️ 1 Dk Düello</button>
            <button class="pill-btn ${state.config.mode === 'timed180' ? 'active' : ''}" data-val="timed180">🏛️ 3 Dk Sınav</button>
          </div>
          <div class="pill-group" id="duel-cfg-imla">
            <button class="pill-btn ${state.config.imlali ? 'active' : ''}" data-val="1">İmlalı</button>
            <button class="pill-btn ${!state.config.imlali ? 'active' : ''}" data-val="0">İmlasız</button>
          </div>
          <div class="pill-group" id="duel-cfg-cat">
            <button class="pill-btn ${state.config.category === 'hukuk' ? 'active' : ''}" data-val="hukuk">Hukuk</button>
            <button class="pill-btn ${state.config.category === 'edebiyat' ? 'active' : ''}" data-val="edebiyat">Edebiyat</button>
            <button class="pill-btn ${state.config.category === 'zor' ? 'active' : ''}" data-val="zor">Zor</button>
          </div>
        </div>

        <!-- 3 Main Entry Cards -->
        <div class="duel-cards-grid">
          <div class="duel-card duel-card-featured">
            <div class="dc-icon">⚡</div>
            <h3>Hızlı Online Eşleşme</h3>
            <p>Çevrimiçi sıradaki gerçek bir katiple otomatik eşleş ve 3 saniyede yarışa başla.</p>
            <button class="btn-primary btn-lg" id="duel-quick-btn">Rakip Ara & Eşleş</button>
          </div>

          <div class="duel-card">
            <div class="dc-icon">🏛️</div>
            <h3>Özel Oda Kur (2–8 Kişi)</h3>
            <p>Oda kodu ve davet bağlantısı oluştur. Arkadaşlarınla veya eklediğin botlarla aynı metinde yarış.</p>
            <button class="btn-secondary btn-lg" id="duel-create-btn">Yeni Oda Oluştur</button>
          </div>

          <div class="duel-card">
            <div class="dc-icon">🚪</div>
            <h3>Odaya Katıl</h3>
            <p>Arkadaşından aldığın 6 haneli oda kodunu girerek doğrudan yarış salonuna bağlan.</p>
            <div class="join-input-row">
              <input type="text" id="duel-join-code" maxlength="8" placeholder="Örn: KTP482" class="code-input" />
              <button class="btn-secondary" id="duel-join-btn">Katıl</button>
            </div>
          </div>
        </div>

        <!-- Instant AI Bot Duel Strip -->
        <div class="bot-strip-box">
          <div class="bs-head">
            <h4>🤖 Anında Yapay Zeka Katip Düellosu</h4>
            <span>Beklemeden seviyene göre bir rakibe meydan oku</span>
          </div>
          <div class="bot-presets-grid">
            ${KA.multiplayer.BOT_PRESETS.map(b => `
              <button class="bot-preset-card" data-bot="${b.id}">
                <span class="bp-avatar">${b.avatar}</span>
                <strong>${b.name.replace(' Bot', '')}</strong>
                <small class="mono">${b.wpm} KPM · ~${b.wpm * 3} kel/3dk</small>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Quick Link to 4 New Online Multiplayer Party Games -->
        <div class="bot-strip-box" style="margin-top:16px">
          <div class="bs-head">
            <h4>🌐 Online Çok Oyunculu Parti & Egzersiz Oyunları</h4>
            <span>Standart yarış dışında 4 farklı çevrimiçi oyun modu</span>
          </div>
          <div class="bot-presets-grid" style="grid-template-columns:repeat(4,1fr)">
            <button class="bot-preset-card" data-jump-mp="bomb"><span class="bp-avatar">💣</span><strong>İtiraz Bombası</strong><small>2–8 Kişi · Kelime</small></button>
            <button class="bot-preset-card" data-jump-mp="tug"><span class="bp-avatar">⚖️</span><strong>Halat Çekme</strong><small>1v1 / 3v3 · Takım</small></button>
            <button class="bot-preset-card" data-jump-mp="royale"><span class="bp-avatar">👑</span><strong>Battle Royale</strong><small>15sn Eleme</small></button>
            <button class="bot-preset-card" data-jump-mp="relay"><span class="bp-avatar">🤝</span><strong>Bayrak Yarışı</strong><small>Online Co-op</small></button>
          </div>
        </div>
      </div>
    `;

    updateNetBadge();

    // Config pills
    const bindPill = (id, fn) => {
      const grp = state.dom.root.querySelector(id);
      grp.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;
        grp.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        fn(btn.dataset.val);
      });
    };
    bindPill('#duel-cfg-mode', v => { state.config.mode = v; });
    bindPill('#duel-cfg-imla', v => { state.config.imlali = v === '1'; });
    bindPill('#duel-cfg-cat', v => { state.config.category = v; });

    state.dom.root.querySelector('#duel-quick-btn').addEventListener('click', startQuickMatch);
    state.dom.root.querySelector('#duel-create-btn').addEventListener('click', () => {
      const code = KA.multiplayer.generateRoomCode();
      joinRoom(code, true);
    });

    const joinAction = () => {
      const code = state.dom.root.querySelector('#duel-join-code').value.trim().toUpperCase();
      if (code.length < 4) {
        KA.app.showToast('⚠️', 'Geçersiz oda kodu', 'Lütfen en az 4 karakterli bir oda kodu girin.');
        return;
      }
      joinRoom(code, false);
    };
    state.dom.root.querySelector('#duel-join-btn').addEventListener('click', joinAction);
    state.dom.root.querySelector('#duel-join-code').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') joinAction();
    });

    state.dom.root.querySelectorAll('.bot-preset-card[data-bot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = KA.multiplayer.BOT_PRESETS.find(b => b.id === btn.dataset.bot);
        if (preset) startInstantBotDuel(preset);
      });
    });

    state.dom.root.querySelectorAll('[data-jump-mp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const gType = btn.dataset.jumpMp;
        KA.app.switchTab('games');
        if (KA.mpGames) KA.mpGames.openGameLobby(gType);
      });
    });
  }

  // =======================
  // QUICK MATCHMAKING
  // =======================
  function startQuickMatch() {
    cleanupRoom();
    KA.multiplayer.transport.connect();
    state.view = 'searching';
    state.seekElapsed = 0;

    const qTopic = `katippusula/v1/quickmatch/${state.config.mode}_${state.config.imlali ? '1' : '0'}`;
    const me = KA.storage.getProfile();
    let matched = false;

    state.dom.root.innerHTML = `
      <div class="duel-searching-box">
        <div class="radar-ring"><span>⚔️</span></div>
        <h3>Çevrimiçi Rakip Aranıyor...</h3>
        <p class="ds-meta">${modeLabel(state.config.mode)} · ${state.config.imlali ? 'İmlalı' : 'İmlasız'}</p>
        <div class="ds-timer mono" id="ds-timer">00:00</div>
        <p class="ds-tip" id="ds-tip">Aynı anda başka bir sekme açarak veya arkadaşınla "Hızlı Eşleş" diyerek anında eşleşebilirsin.</p>
        <div class="ds-actions">
          <button class="btn-primary" id="ds-bot-now">🤖 Beklemeden AI Katiple Başla</button>
          <button class="btn-ghost" id="ds-cancel">İptal Et</button>
        </div>
      </div>
    `;

    state.dom.root.querySelector('#ds-cancel').addEventListener('click', renderHub);
    state.dom.root.querySelector('#ds-bot-now').addEventListener('click', () => {
      const myBest = Math.max(30, Math.min(75, KA.storage.getProfile().bestWpm || 42));
      const nearest = KA.multiplayer.BOT_PRESETS.reduce((prev, cur) =>
        Math.abs(cur.wpm - myBest) < Math.abs(prev.wpm - myBest) ? cur : prev
      );
      startInstantBotDuel(nearest);
    });

    state.unsubQuick = KA.multiplayer.transport.subscribe(qTopic, (msg) => {
      if (matched || !msg || msg.senderId === me.id) return;

      if (msg.type === 'SEEK') {
        // Deterministic host resolution
        if (me.id < msg.senderId) {
          matched = true;
          const roomCode = 'QM' + KA.multiplayer.generateRoomCode().slice(0, 4);
          KA.multiplayer.transport.publish(qTopic, {
            type: 'MATCH_OFFER',
            senderId: me.id,
            targetId: msg.senderId,
            roomCode,
            config: state.config
          });
          joinRoom(roomCode, true, true);
        }
      } else if (msg.type === 'MATCH_OFFER' && msg.targetId === me.id) {
        matched = true;
        if (msg.config) state.config = Object.assign({}, state.config, msg.config);
        joinRoom(msg.roomCode, false, true);
      }
    });

    const sendSeek = () => {
      if (matched) return;
      KA.multiplayer.transport.publish(qTopic, {
        type: 'SEEK',
        senderId: me.id,
        name: me.name,
        avatar: me.avatar,
        ts: Date.now()
      });
    };
    sendSeek();

    state.seekTimer = setInterval(() => {
      state.seekElapsed += 1;
      const tEl = state.dom.root.querySelector('#ds-timer');
      if (tEl) tEl.textContent = `00:${String(state.seekElapsed).padStart(2, '0')}`;
      if (state.seekElapsed % 2 === 0) sendSeek();
      if (state.seekElapsed === 10) {
        const tip = state.dom.root.querySelector('#ds-tip');
        if (tip) tip.innerHTML = 'Şu an sırada başka bir katip bulunamadı. Dilersen <strong>AI Katip</strong> ile hemen başlayabilir ya da beklemeye devam edebilirsin.';
      }
    }, 1000);
  }

  function startInstantBotDuel(botPreset) {
    const code = 'BOT' + KA.multiplayer.generateRoomCode().slice(0, 3);
    joinRoom(code, true, false);
    addBotToRoom(botPreset);
    startRoomRace();
  }

  // =======================
  // VIEW 2: PRIVATE / MATCH ROOM
  // =======================
  function joinRoom(roomCode, asHost, autoStartOnGuest) {
    cleanupRoom();
    KA.multiplayer.transport.connect();
    state.view = 'room';
    state.roomCode = roomCode;
    state.isHost = asHost;
    state.players.clear();
    state.bots = [];

    const me = myPlayerObj();
    state.players.set(me.id, me);

    const topic = `katippusula/v1/room/${roomCode}`;

    state.unsubRoom = KA.multiplayer.transport.subscribe(topic, (msg) => {
      if (!msg || msg.senderId === myId()) return;
      handleRoomMessage(msg, autoStartOnGuest);
    });

    renderRoomLobby();

    // Announce presence
    publishRoom({ type: 'JOIN', player: me });

    // Periodic heartbeat while in room/race
    state.heartbeatTimer = setInterval(() => {
      if (state.view === 'room') {
        publishRoom({ type: 'PING', player: state.players.get(myId()) || myPlayerObj() });
        // Prune stale remote human players (> 14s silence in lobby)
        const now = Date.now();
        let changed = false;
        for (const [pid, pl] of state.players.entries()) {
          if (pid !== myId() && !pl.isBot && now - (pl.lastSeen || now) > 14000) {
            state.players.delete(pid);
            changed = true;
          }
        }
        if (changed) updateLobbyRoster();
      }
    }, 3000);
  }

  function publishRoom(payload) {
    if (!state.roomCode) return;
    KA.multiplayer.transport.publish(`katippusula/v1/room/${state.roomCode}`, Object.assign({
      senderId: myId(),
      ts: Date.now()
    }, payload));
  }

  function handleRoomMessage(msg, autoStartOnGuest) {
    if (msg.type === 'JOIN' || msg.type === 'PING') {
      if (msg.player) {
        const existing = state.players.get(msg.player.id) || {};
        state.players.set(msg.player.id, Object.assign({}, existing, msg.player, { lastSeen: Date.now() }));
        if (state.view === 'room') updateLobbyRoster();
      }
      if (msg.type === 'JOIN' && state.isHost) {
        publishRoom({
          type: 'SYNC',
          hostPlayer: state.players.get(myId()),
          config: state.config,
          bots: state.bots
        });
        // If quickmatch host and first real guest arrived, launch automatically!
        if (autoStartOnGuest && state.view === 'room' && state.players.size >= 2) {
          setTimeout(() => {
            if (state.view === 'room') startRoomRace();
          }, 900);
        }
      }
    } else if (msg.type === 'SYNC') {
      if (msg.hostPlayer) {
        state.players.set(msg.hostPlayer.id, Object.assign({}, msg.hostPlayer, { lastSeen: Date.now() }));
      }
      if (msg.config) state.config = Object.assign({}, state.config, msg.config);
      if (Array.isArray(msg.bots)) {
        state.bots = msg.bots;
        syncBotsIntoPlayers();
      }
      if (state.view === 'room') renderRoomLobby();
    } else if (msg.type === 'EMOTE') {
      showEmoteBubble(msg.senderId, msg.emoji);
    } else if (msg.type === 'START') {
      if (msg.config) state.config = Object.assign({}, state.config, msg.config);
      if (Array.isArray(msg.bots)) {
        state.bots = msg.bots;
        syncBotsIntoPlayers();
      }
      beginRaceCountdown(msg.words, msg.countdownMs || 3000);
    } else if (msg.type === 'PROGRESS') {
      const pl = state.players.get(msg.senderId);
      if (pl) {
        pl.progress = msg.progress;
        pl.words = msg.words;
        pl.wpm = msg.wpm;
        pl.accuracy = msg.accuracy;
        pl.finished = Boolean(msg.finished);
        if (msg.finishTime) pl.finishTime = msg.finishTime;
        pl.lastSeen = Date.now();
        if (state.view === 'racing') updateLanesUI();
        if (state.view === 'results') renderPodiumList();
        checkAllFinished();
      }
    } else if (msg.type === 'LEAVE') {
      state.players.delete(msg.senderId);
      if (state.view === 'room') updateLobbyRoster();
      if (state.view === 'racing') updateLanesUI();
    }
  }

  function addBotToRoom(preset) {
    if (state.bots.length >= 5) return;
    const botId = `${preset.id}_${Math.random().toString(36).slice(2, 5)}`;
    const botObj = {
      id: botId,
      presetId: preset.id,
      name: preset.name,
      avatar: preset.avatar,
      wpm: preset.wpm,
      acc: preset.acc
    };
    state.bots.push(botObj);
    syncBotsIntoPlayers();
    if (state.isHost) {
      publishRoom({ type: 'SYNC', hostPlayer: state.players.get(myId()), config: state.config, bots: state.bots });
    }
    if (state.view === 'room') updateLobbyRoster();
  }

  function removeBotFromRoom(botId) {
    state.bots = state.bots.filter(b => b.id !== botId);
    state.players.delete(botId);
    if (state.isHost) {
      publishRoom({ type: 'SYNC', hostPlayer: state.players.get(myId()), config: state.config, bots: state.bots });
    }
    if (state.view === 'room') updateLobbyRoster();
  }

  function syncBotsIntoPlayers() {
    // Remove old bots not in list
    for (const [id, pl] of state.players.entries()) {
      if (pl.isBot && !state.bots.some(b => b.id === id)) {
        state.players.delete(id);
      }
    }
    for (const b of state.bots) {
      if (!state.players.has(b.id)) {
        state.players.set(b.id, {
          id: b.id,
          name: b.name,
          avatar: b.avatar,
          isHost: false,
          isBot: true,
          botWpm: b.wpm,
          botAcc: b.acc,
          ready: true,
          progress: 0,
          words: 0,
          wpm: 0,
          accuracy: 100,
          finished: false,
          finishTime: null
        });
      }
    }
  }

  function renderRoomLobby() {
    const shareUrl = `${window.location.origin}${window.location.pathname}?oda=${state.roomCode}`;
    state.dom.root.innerHTML = `
      <div class="duel-room-lobby">
        <div class="drl-top">
          <button class="btn-ghost btn-sm" id="drl-leave">← Odadan Çık</button>
          <div class="room-code-box">
            <span class="rcb-lbl">ODA KODU</span>
            <strong class="mono">${state.roomCode}</strong>
            <button class="btn-secondary btn-xs" id="drl-copy-link">🔗 Davet Linkini Kopyala</button>
          </div>
          <div id="duel-net-badge" class="net-badge net-connecting"><span class="net-dot"></span></div>
        </div>

        <div class="drl-grid">
          <div class="drl-roster-panel">
            <div class="drl-panel-head">
              <h3>Yarışçılar (<span id="drl-count">${state.players.size}</span>/8)</h3>
              <div class="emote-bar">
                ${['🔥', '⚡', '⚖️', '👏', '😎'].map(em => `<button class="emote-btn" data-em="${em}">${em}</button>`).join('')}
              </div>
            </div>
            <div class="drl-roster" id="drl-roster"></div>
          </div>

          <div class="drl-settings-panel">
            <h3>Yarış Ayarları</h3>
            <div class="drl-setting-row">
              <span>Mod</span>
              <strong>${modeLabel(state.config.mode)}</strong>
            </div>
            <div class="drl-setting-row">
              <span>İmla</span>
              <strong>${state.config.imlali ? 'İmlalı (Noktalama dahil)' : 'İmlasız (Küçük harf)'}</strong>
            </div>
            <div class="drl-setting-row">
              <span>Kategori</span>
              <strong style="text-transform:capitalize">${state.config.category}</strong>
            </div>

            ${state.isHost ? `
              <div class="drl-bot-adder">
                <label>Salona Yapay Zeka Katip Ekle:</label>
                <div class="bot-add-row">
                  <select id="drl-bot-select" class="ka-select">
                    ${KA.multiplayer.BOT_PRESETS.map(b => `<option value="${b.id}">${b.label}</option>`).join('')}
                  </select>
                  <button class="btn-secondary btn-sm" id="drl-add-bot">+ Bot Ekle</button>
                </div>
              </div>
              <button class="btn-primary btn-lg full-w" id="drl-start-btn">🚀 Yarışı Başlat!</button>
              <p class="drl-hint">Tek başına test etmek için en az 1 bot ekleyebilir veya davet linkini yeni bir sekmede/arkadaşında açabilirsin.</p>
            ` : `
              <div class="drl-guest-wait">
                <div class="spinner-dot"></div>
                <span>Oda kurucusunun yarışı başlatması bekleniyor...</span>
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    updateNetBadge();
    updateLobbyRoster();

    state.dom.root.querySelector('#drl-leave').addEventListener('click', () => {
      publishRoom({ type: 'LEAVE' });
      renderHub();
    });

    state.dom.root.querySelector('#drl-copy-link').addEventListener('click', () => {
      const toCopy = window.location.protocol === 'file:' ? state.roomCode : shareUrl;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(toCopy).catch(() => {});
      }
      KA.app.showToast('🔗', 'Kopyalandı!', window.location.protocol === 'file:' ? `Oda kodu: ${state.roomCode}` : 'Davet linki panoya kopyalandı.');
    });

    state.dom.root.querySelectorAll('.emote-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const emoji = btn.dataset.em;
        showEmoteBubble(myId(), emoji);
        publishRoom({ type: 'EMOTE', emoji });
      });
    });

    if (state.isHost) {
      state.dom.root.querySelector('#drl-add-bot').addEventListener('click', () => {
        const selId = state.dom.root.querySelector('#drl-bot-select').value;
        const preset = KA.multiplayer.BOT_PRESETS.find(b => b.id === selId);
        if (preset) addBotToRoom(preset);
      });

      state.dom.root.querySelector('#drl-start-btn').addEventListener('click', () => {
        if (state.players.size < 2) {
          // Auto-add an evenly matched bot if user wants to start solo
          addBotToRoom(KA.multiplayer.BOT_PRESETS[1]);
        }
        startRoomRace();
      });
    }
  }

  function updateLobbyRoster() {
    const el = state.dom.root.querySelector('#drl-roster');
    const countEl = state.dom.root.querySelector('#drl-count');
    if (!el) return;
    if (countEl) countEl.textContent = String(state.players.size);

    el.innerHTML = Array.from(state.players.values()).map(pl => `
      <div class="roster-row" data-pid="${pl.id}">
        <div class="rr-left">
          <span class="rr-avatar">${pl.avatar || '⌨️'}</span>
          <div>
            <strong>${pl.name} ${pl.id === myId() ? '<em class="tag-you">(Sen)</em>' : ''}</strong>
            <div class="rr-tags">
              ${pl.isHost ? '<span class="tag-host">KURUCU</span>' : ''}
              ${pl.isBot ? `<span class="tag-bot">🤖 BOT · ${pl.botWpm} KPM</span>` : '<span class="tag-live">CANLI</span>'}
            </div>
          </div>
        </div>
        <div class="rr-right">
          <span class="rr-emote-slot" id="emote-${pl.id}"></span>
          ${pl.isBot && state.isHost ? `<button class="btn-ghost btn-xs" data-rm-bot="${pl.id}">✕</button>` : '<span class="ready-pill">Hazır ✓</span>'}
        </div>
      </div>
    `).join('');

    el.querySelectorAll('[data-rm-bot]').forEach(btn => {
      btn.addEventListener('click', () => removeBotFromRoom(btn.dataset.rmBot));
    });
  }

  function showEmoteBubble(pid, emoji) {
    const slot = state.dom.root.querySelector(`#emote-${pid}`);
    if (!slot) return;
    slot.textContent = emoji;
    slot.classList.remove('pop');
    void slot.offsetWidth;
    slot.classList.add('pop');
    setTimeout(() => { if (slot.textContent === emoji) slot.textContent = ''; }, 2400);
  }

  // =======================
  // VIEW 3: LIVE RACING
  // =======================
  function startRoomRace() {
    const txtObj = KA.texts.getRandomExamText(state.config.category);
    const needed = state.config.mode === 'words40' ? 40 : state.config.mode === 'timed60' ? 140 : 280;
    const words = KA.texts.buildWordStream(txtObj, state.config.imlali, needed).slice(0, needed);

    publishRoom({
      type: 'START',
      config: state.config,
      bots: state.bots,
      words,
      countdownMs: 3000
    });
    beginRaceCountdown(words, 3000);
  }

  function beginRaceCountdown(words, countdownMs) {
    state.view = 'racing';
    state.words = words;
    state.wordIdx = 0;
    state.currentInput = '';
    state.wordResults = [];
    state.totalKeys = 0;
    state.correctKeys = 0;
    state.raceActive = false;
    state.myFinished = false;
    state.myFinishTime = 0;

    // Reset all player progress
    for (const pl of state.players.values()) {
      pl.progress = 0;
      pl.words = 0;
      pl.wpm = 0;
      pl.accuracy = 100;
      pl.finished = false;
      pl.finishTime = null;
    }

    renderRaceArena();

    let count = Math.max(1, Math.round(countdownMs / 1000));
    const overlay = state.dom.root.querySelector('#duel-countdown');
    const numEl = state.dom.root.querySelector('#duel-cd-num');

    function tickCd() {
      if (count > 0) {
        if (numEl) numEl.textContent = String(count);
        KA.sound.countdown(false);
        count -= 1;
        state.countdownTimer = setTimeout(tickCd, 1000);
      } else {
        if (numEl) numEl.textContent = 'YAZ!';
        KA.sound.countdown(true);
        setTimeout(() => {
          if (overlay) overlay.classList.add('hidden');
          launchRaceLive();
        }, 350);
      }
    }
    tickCd();
  }

  function renderRaceArena() {
    const dur = modeDuration(state.config.mode);
    state.dom.root.innerHTML = `
      <div class="duel-race-wrap">
        <div class="dr-head">
          <div class="dr-meta">
            <span class="dr-code mono">ODA: ${state.roomCode}</span>
            <span>${modeLabel(state.config.mode)} · ${state.config.imlali ? 'İmlalı' : 'İmlasız'}</span>
          </div>
          <div class="dr-live-clock mono" id="dr-clock">${dur > 0 ? `${String(Math.floor(dur / 60)).padStart(2, '0')}:00` : `0 / ${state.words.length} kelime`}</div>
          <button class="btn-ghost btn-xs" id="dr-quit">Ayrıl</button>
        </div>

        <!-- Live Racing Lanes -->
        <div class="race-lanes" id="dr-lanes"></div>

        <!-- Shared Typing Area -->
        <div class="typing-stage duel-typing-stage" id="dr-stage" tabindex="0">
          <div class="duel-countdown-overlay" id="duel-countdown">
            <div class="cd-label">HAZIRLAN — PARMAKLAR TEMEL SIRADA!</div>
            <div class="cd-number mono" id="duel-cd-num">3</div>
          </div>
          <div class="words-viewport" id="dr-viewport">
            <div class="words-track" id="dr-words"></div>
          </div>
          <input type="text" id="dr-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
        </div>
      </div>
    `;

    state.dom.lanes = state.dom.root.querySelector('#dr-lanes');
    state.dom.clock = state.dom.root.querySelector('#dr-clock');
    state.dom.wordsTrack = state.dom.root.querySelector('#dr-words');
    state.dom.input = state.dom.root.querySelector('#dr-input');
    state.dom.stage = state.dom.root.querySelector('#dr-stage');

    // Render words
    const frag = document.createDocumentFragment();
    state.words.forEach((word, wIdx) => {
      const wSpan = document.createElement('span');
      wSpan.className = 'tw' + (wIdx === 0 ? ' active' : '');
      for (let i = 0; i < word.length; i++) {
        const cSpan = document.createElement('span');
        cSpan.className = 'tc' + (wIdx === 0 && i === 0 ? ' caret' : '');
        cSpan.textContent = word[i];
        wSpan.appendChild(cSpan);
      }
      frag.appendChild(wSpan);
    });
    state.dom.wordsTrack.innerHTML = '';
    state.dom.wordsTrack.appendChild(frag);

    updateLanesUI();

    state.dom.root.querySelector('#dr-quit').addEventListener('click', () => {
      publishRoom({ type: 'LEAVE' });
      renderHub();
    });

    state.dom.stage.addEventListener('click', () => {
      if (state.raceActive && !state.myFinished) state.dom.input.focus();
    });

    state.dom.input.addEventListener('keydown', onDuelKeyDown);
    state.dom.input.addEventListener('input', onDuelInput);
  }

  function launchRaceLive() {
    state.raceActive = true;
    state.raceStartedAt = performance.now();
    state.dom.input.focus();

    const dur = modeDuration(state.config.mode);

    // Start bots (only host runs bots, or solo player runs bots)
    state.botRunners.forEach(b => b.stop());
    state.botRunners = [];
    if (state.isHost) {
      for (const b of state.bots) {
        const runner = KA.multiplayer.createBotRunner(
          { wpm: b.wpm, acc: b.acc },
          state.words.length,
          dur,
          (tick) => {
            const pl = state.players.get(b.id);
            if (!pl) return;
            pl.progress = tick.progress;
            pl.words = tick.words;
            pl.wpm = tick.wpm;
            pl.accuracy = tick.accuracy;
            if (state.view === 'racing') updateLanesUI();
            publishRoom({
              type: 'PROGRESS',
              senderId: b.id,
              progress: pl.progress,
              words: pl.words,
              wpm: pl.wpm,
              accuracy: pl.accuracy,
              finished: false
            });
          },
          (fin) => {
            const pl = state.players.get(b.id);
            if (!pl) return;
            pl.progress = 100;
            pl.words = fin.words;
            pl.wpm = fin.wpm;
            pl.accuracy = fin.accuracy;
            pl.finished = true;
            pl.finishTime = fin.finishTime;
            publishRoom({
              type: 'PROGRESS',
              senderId: b.id,
              progress: 100,
              words: pl.words,
              wpm: pl.wpm,
              accuracy: pl.accuracy,
              finished: true,
              finishTime: fin.finishTime
            });
            if (state.view === 'racing') updateLanesUI();
            if (state.view === 'results') renderPodiumList();
            checkAllFinished();
          }
        );
        state.botRunners.push(runner);
      }
    }

    state.raceTimer = setInterval(() => {
      const elapsed = (performance.now() - state.raceStartedAt) / 1000;
      if (dur > 0) {
        const rem = Math.max(0, dur - elapsed);
        const m = Math.floor(Math.ceil(rem) / 60);
        const s = Math.ceil(rem) % 60;
        if (state.dom.clock) state.dom.clock.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        if (rem <= 0 && !state.myFinished) {
          finishMyRace();
        }
      } else {
        if (state.dom.clock) state.dom.clock.textContent = `${state.wordIdx} / ${state.words.length} kelime`;
      }
      broadcastMyProgress(false);
    }, 350);
  }

  function onDuelKeyDown(e) {
    if (!state.raceActive || state.myFinished) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      state.currentInput = e.ctrlKey ? '' : state.currentInput.slice(0, -1);
      state.dom.input.value = '';
      renderDuelActiveWord();
      return;
    }
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      commitDuelWord();
      return;
    }
    const vkb = KA.storage.getProfile().virtualKeyboard;
    if (vkb === 'F' || vkb === 'Q') {
      const mapped = KA.keyboards.mapPhysicalKey(e, vkb);
      if (mapped !== null) {
        e.preventDefault();
        typeDuelChar(mapped);
      }
    }
  }

  function onDuelInput(e) {
    if (e && e.isComposing) return;
    const val = state.dom.input.value;
    state.dom.input.value = '';
    if (!state.raceActive || state.myFinished || !val) return;
    const vkb = KA.storage.getProfile().virtualKeyboard;
    if (vkb === 'F' || vkb === 'Q') return;
    for (const ch of val) {
      if (ch === ' ') commitDuelWord();
      else typeDuelChar(ch);
    }
  }

  function typeDuelChar(ch) {
    const target = state.words[state.wordIdx] || '';
    const pos = state.currentInput.length;
    state.currentInput += ch;
    state.totalKeys += 1;
    if (target[pos] === ch) {
      state.correctKeys += 1;
      KA.sound.keyClick();
    } else {
      KA.sound.keyError();
    }
    renderDuelActiveWord();

    if (state.wordIdx === state.words.length - 1 && state.currentInput === target) {
      commitDuelWord();
    }
  }

  function commitDuelWord() {
    if (!state.currentInput.length) return;
    const target = state.words[state.wordIdx];
    const ok = state.currentInput === target;
    state.wordResults.push(ok);

    const wEl = state.dom.wordsTrack.children[state.wordIdx];
    if (wEl) {
      wEl.classList.remove('active');
      wEl.classList.add(ok ? 'word-ok' : 'word-err');
      wEl.querySelectorAll('.caret, .caret-end').forEach(el => el.classList.remove('caret', 'caret-end'));
    }

    state.wordIdx += 1;
    state.currentInput = '';
    state.dom.input.value = '';

    if (state.wordIdx >= state.words.length) {
      finishMyRace();
      return;
    }

    const nextEl = state.dom.wordsTrack.children[state.wordIdx];
    if (nextEl) {
      nextEl.classList.add('active');
      if (nextEl.children[0]) nextEl.children[0].classList.add('caret');
      const shift = Math.max(0, nextEl.offsetTop - (nextEl.offsetHeight + 10));
      state.dom.wordsTrack.style.transform = `translateY(-${shift}px)`;
    }
    broadcastMyProgress(true);
  }

  function renderDuelActiveWord() {
    const wEl = state.dom.wordsTrack.children[state.wordIdx];
    const target = state.words[state.wordIdx];
    if (!wEl || target === undefined) return;
    const typed = state.currentInput;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < target.length; i++) {
      const sp = document.createElement('span');
      sp.className = 'tc';
      sp.textContent = target[i];
      if (i < typed.length) sp.classList.add(typed[i] === target[i] ? 'ok' : 'err');
      if (i === typed.length) sp.classList.add('caret');
      frag.appendChild(sp);
    }
    for (let i = target.length; i < Math.min(typed.length, target.length + 8); i++) {
      const sp = document.createElement('span');
      sp.className = 'tc extra';
      sp.textContent = typed[i];
      frag.appendChild(sp);
    }
    wEl.innerHTML = '';
    wEl.appendChild(frag);
    if (typed.length >= target.length && wEl.lastElementChild) {
      wEl.lastElementChild.classList.add('caret-end');
    }
  }

  function computeMyRaceStats() {
    const elapsed = Math.max(0.5, (performance.now() - state.raceStartedAt) / 1000);
    const correctWords = state.wordResults.filter(Boolean).length;
    const wpm = Math.round((correctWords / elapsed) * 60);
    const accuracy = state.totalKeys > 0 ? Math.round((state.correctKeys / state.totalKeys) * 100) : 100;
    const dur = modeDuration(state.config.mode);
    const progress = state.myFinished
      ? 100
      : dur > 0
        ? Math.min(99, Math.round((elapsed / dur) * 100))
        : Math.min(100, Math.round((state.wordIdx / Math.max(1, state.words.length)) * 100));
    return { correctWords, wpm, accuracy, progress, elapsed };
  }

  function broadcastMyProgress(force) {
    if (!state.raceActive) return;
    const now = Date.now();
    if (!force && now - state.lastBroadcastAt < 300) return;
    state.lastBroadcastAt = now;

    const st = computeMyRaceStats();
    const me = state.players.get(myId());
    if (me) {
      me.progress = st.progress;
      me.words = st.correctWords;
      me.wpm = st.wpm;
      me.accuracy = st.accuracy;
      me.finished = state.myFinished;
      if (state.myFinished) me.finishTime = state.myFinishTime;
    }
    if (state.view === 'racing') updateLanesUI();
    publishRoom({
      type: 'PROGRESS',
      progress: st.progress,
      words: st.correctWords,
      wpm: st.wpm,
      accuracy: st.accuracy,
      finished: state.myFinished,
      finishTime: state.myFinishTime || null
    });
  }

  function finishMyRace() {
    if (state.myFinished) return;
    state.myFinished = true;
    state.myFinishTime = Math.max(1, (performance.now() - state.raceStartedAt) / 1000);
    clearInterval(state.raceTimer);
    broadcastMyProgress(true);
    showResultsView();
  }

  function updateLanesUI() {
    if (!state.dom.lanes) return;
    const sorted = getRankedPlayers();
    const leaderId = sorted.length > 0 && sorted[0].words > 0 ? sorted[0].id : null;

    state.dom.lanes.innerHTML = Array.from(state.players.values()).map(pl => {
      const isMe = pl.id === myId();
      const isLeader = pl.id === leaderId;
      return `
        <div class="race-lane ${isMe ? 'lane-me' : ''} ${pl.finished ? 'lane-done' : ''}">
          <div class="rl-info">
            <span class="rl-name">
              ${isLeader ? '👑 ' : ''}${pl.avatar || '⌨️'} ${pl.name}
              ${pl.isBot ? '<small class="tag-bot-mini">BOT</small>' : ''}
            </span>
            <span class="rl-stats mono">
              <strong>${pl.wpm}</strong> KPM · ${pl.words} kel · %${pl.accuracy}
            </span>
          </div>
          <div class="rl-track">
            <div class="rl-fill" style="width:${Math.max(2, pl.progress)}%"></div>
            <div class="rl-runner" style="left:calc(${Math.min(97, Math.max(2, pl.progress))}% - 12px)">${pl.avatar || '⌨️'}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function getRankedPlayers() {
    const dur = modeDuration(state.config.mode);
    return Array.from(state.players.values()).sort((a, b) => {
      if (dur === 0) {
        // Sprint mode: finished first by lowest time, then highest progress
        if (a.finished && b.finished) return (a.finishTime || 999) - (b.finishTime || 999);
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.words - a.words || b.wpm - a.wpm;
      }
      // Timed mode: highest correct words, then accuracy
      return b.words - a.words || b.accuracy - a.accuracy;
    });
  }

  function checkAllFinished() {
    const allDone = Array.from(state.players.values()).every(p => p.finished);
    if (allDone) {
      state.botRunners.forEach(b => b.stop());
      state.botRunners = [];
    }
  }

  // =======================
  // VIEW 4: PODIUM & REMATCH
  // =======================
  function showResultsView() {
    state.view = 'results';
    const ranked = getRankedPlayers();
    const myRankIdx = ranked.findIndex(p => p.id === myId());
    const me = state.players.get(myId());
    const won = myRankIdx === 0 && ranked.length > 1;
    const xpGain = KA.storage.recordDuelResult(won, me ? me.wpm : 0, me ? me.words : 0, me ? me.accuracy : 100);

    if (won) {
      KA.sound.victory();
      if (KA.fx) KA.fx.celebrate();
    } else KA.sound.stamp();

    state.dom.root.innerHTML = `
      <div class="duel-results-card">
        <div class="drc-head">
          <div class="drc-trophy">${won ? '🏆' : myRankIdx === 1 ? '🥈' : '⚔️'}</div>
          <h2>${won ? 'Düelloyu Kazandın!' : `Yarışı ${myRankIdx + 1}. Sırada Tamamladın!`}</h2>
          <p class="drc-sub">${modeLabel(state.config.mode)} · <span class="xp-pill">+${xpGain} XP</span></p>
        </div>

        <div class="podium-list" id="dr-podium-list"></div>

        <div class="drc-actions">
          ${state.isHost
            ? '<button class="btn-primary btn-lg" id="dr-rematch">🔄 Rövanş (Tekrar Yarış)</button>'
            : '<button class="btn-secondary btn-lg" id="dr-back-room">🏛️ Odaya Dön</button>'}
          <button class="btn-ghost" id="dr-hub">← Düello Lobisi</button>
        </div>
      </div>
    `;

    renderPodiumList();

    const remBtn = state.dom.root.querySelector('#dr-rematch');
    if (remBtn) {
      remBtn.addEventListener('click', () => {
        state.botRunners.forEach(b => b.stop());
        state.botRunners = [];
        startRoomRace();
      });
    }
    const backBtn = state.dom.root.querySelector('#dr-back-room');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        state.view = 'room';
        renderRoomLobby();
      });
    }
    state.dom.root.querySelector('#dr-hub').addEventListener('click', () => {
      publishRoom({ type: 'LEAVE' });
      renderHub();
    });
  }

  function renderPodiumList() {
    const el = state.dom.root.querySelector('#dr-podium-list');
    if (!el) return;
    const medals = ['🥇', '🥈', '🥉'];
    const ranked = getRankedPlayers();
    el.innerHTML = ranked.map((pl, idx) => `
      <div class="podium-row ${pl.id === myId() ? 'podium-me' : ''}">
        <div class="pr-rank">${medals[idx] || `#${idx + 1}`}</div>
        <div class="pr-player">
          <span class="pr-av">${pl.avatar || '⌨️'}</span>
          <strong>${pl.name} ${pl.isBot ? '<small class="tag-bot-mini">BOT</small>' : ''}</strong>
        </div>
        <div class="pr-metrics mono">
          <span><strong>${pl.wpm}</strong> KPM</span>
          <span><strong>${pl.words}</strong> kelime</span>
          <span class="success">%${pl.accuracy}</span>
          <span class="pr-state">${pl.finished ? `${(pl.finishTime || 0).toFixed(1)}sn` : 'Yazıyor...'}</span>
        </div>
      </div>
    `).join('');
  }

  window.KA.duel = {
    init,
    onTabActivate
  };
})();
