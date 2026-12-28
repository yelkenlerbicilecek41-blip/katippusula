(function () {
  window.KA = window.KA || {};

  const STORAGE_KEY = 'katip_arena_profile_v1';
  const COOKIE_KEY = 'ka_profile_core_v1';
  const IDB_NAME = 'katip_pusula_db';
  const IDB_STORE = 'kv';
  const IDB_KEY = 'profile_v1';
  const storageStatus = { localStorageOk: true, cookieOk: true, lastError: '' };
  let hadLocalRecord = false;

  const RANKS = [
    { minXp: 0, title: 'Stajyer Katip', badge: '🌱', color: '#64748b' },
    { minXp: 1200, title: 'Aday Katip', badge: '📝', color: '#0284c7' },
    { minXp: 3600, title: 'Zabıt Katibi', badge: '⚖️', color: '#059669' },
    { minXp: 9000, title: 'Kıdemli Katip', badge: '📜', color: '#b4832c' },
    { minXp: 20000, title: 'Başkatip', badge: '🏛️', color: '#c2410c' },
    { minXp: 45000, title: 'Yazı İşleri Müdürü', badge: '👑', color: '#7c3aed' },
    { minXp: 90000, title: 'Efsane On Parmak', badge: '⚡', color: '#be123c' }
  ];

  const AVATARS = ['⚖️', '🏛️', '⌨️', '📜', '🦅', '⚡', '🔥', '🎯', '🦁', '🦉'];

  const NICK_PREFIXES = ['Hızlı', 'Keskin', 'Usta', 'Çevik', 'Atik', 'Berrak', 'Sakin', 'Yıldırım'];
  const NICK_SUFFIXES = ['Katip', 'Parmak', 'Kalem', 'Daktilo', 'Tutanak', 'Başkatip', 'Adalet'];

  const ACHIEVEMENTS_DEF = [
    { id: 'first_test', title: 'İlk Adım', desc: 'İlk çalışma seansını tamamla', icon: '🎯' },
    { id: 'baraj_90', title: '90 Barajını Aştı!', desc: '3 dk sınavda 90+ net kelime yaz', icon: '🏛️' },
    { id: 'baraj_140', title: 'Derece Adayı', desc: '3 dk sınavda 140+ net kelime yaz', icon: '🏅' },
    { id: 'baraj_180', title: 'Adliye Efsanesi', desc: '3 dk sınavda 180+ net kelime yaz', icon: '👑' },
    { id: 'perfect_acc', title: 'Kusursuz Zabıt', desc: 'En az 30 kelimede %100 doğruluk yakala', icon: '💎' },
    { id: 'duel_win', title: 'Düello Galibi', desc: 'Bir çevrimiçi veya bot düellosunu kazan', icon: '⚔️' },
    { id: 'lesson_3', title: 'On Parmak Yolcusu', desc: 'En az 3 on parmak dersini tamamla', icon: '🎓' },
    { id: 'rain_1500', title: 'Arşiv Koruyucusu', desc: 'Dosya Yağmurunda 1500+ puan yap', icon: '📄' },
    { id: 'judge_10', title: 'Hakimin Gözdesi', desc: 'Hakim Diktesinde 10+ cümle tutanağa geçir', icon: '⚖️' },
    { id: 'time_35', title: 'Saniye Avcısı', desc: 'Saniye Avında 35+ kelimeye ulaş', icon: '⚡' },
    { id: 'mp_bomb_win', title: 'Bomba İmha Katibi', desc: 'Online İtiraz Bombasında hayatta kal ve kazan', icon: '💣' },
    { id: 'mp_tug_win', title: 'Adaletin Ağırlığı', desc: 'Adalet Terazisi Halat Çekme maçını kazan', icon: '⚖️' },
    { id: 'mp_royale_win', title: 'Kale Şampiyonu', desc: 'Kelime Kalesi Battle Royale birincisi ol', icon: '👑' },
    { id: 'mp_relay_s', title: 'Altın Bayrak Ekibi', desc: 'Ortak Zabıt Bayrak Yarışını başarıyla bitir', icon: '🤝' },
    { id: 'coach_diag', title: 'Kendini Tanı', desc: 'Kişisel Koç seviye ölçüm testini tamamla', icon: '🩺' },
    { id: 'coach_plan', title: 'Disiplinli Aday', desc: 'Kişisel Koç günlük 4 adımlık programını bitir', icon: '🧠' },
    { id: 'archive_10', title: 'Arşiv Uzmanı', desc: 'Sınav metin arşivinden 10 farklı metin çöz', icon: '📚' }
  ];

  function randomNick() {
    const p = NICK_PREFIXES[Math.floor(Math.random() * NICK_PREFIXES.length)];
    const s = NICK_SUFFIXES[Math.floor(Math.random() * NICK_SUFFIXES.length)];
    const n = Math.floor(10 + Math.random() * 89);
    return `${p}${s}${n}`;
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function createDefaultProfile() {
    return {
      id: 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4),
      name: randomNick(),
      avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
      theme: 'paper',
      preferredLayout: 'F',     // 'F' or 'Q' (for lessons/guide/heatmap)
      virtualKeyboard: 'system', // 'system', 'F', 'Q'
      soundEnabled: true,
      audioSettings: {
        keyEnabled: true,
        keyProfile: 'office',
        keyVolume: 0.72,
        sfxEnabled: true,
        hallEnabled: false,
        hallIntensity: 'medium',
        hallVolume: 0.62,
        hallOnlyWhileTyping: false
      },
      showGuideInPractice: false,
      xp: 0,
      streak: 0,
      lastActiveDate: null,
      dailyCompleted: 0,
      dailyDate: todayStr(),
      best3MinWords: 0,
      bestWpm: 0,
      totalWordsTyped: 0,
      totalSessions: 0,
      duelsPlayed: 0,
      duelsWon: 0,
      history: [],         // recent sessions (up to 40)
      keyStats: {},        // { 'e': { hits: 10, misses: 1 }, ... }
      lessonStars: {},     // { 'f-1': 3, ... }
      gameScores: {
        rain: 0,
        judge: 0,
        timeattack: 0,
        bombWins: 0,
        tugWins: 0,
        royaleWins: 0,
        relayBestWpm: 0
      },
      coachProfile: {
        onboarded: false,
        targetWords3Min: 130,
        examFormat: 'imlasiz', // 'imlasiz' | 'imlali'
        weeksToExam: 8,
        dailyMinutes: 30
      },
      coachTelemetry: {
        keyLatency: {},      // char -> { sumMs, count }
        bigramStats: {},     // 'ab' -> { sumMs, count, misses }
        handStats: { leftHits: 0, leftMisses: 0, rightHits: 0, rightMisses: 0 },
        consistencyHistory: [],
        enduranceHistory: [],
        diagnosticDone: false,
        lastDiagnostic: null,
        completedTextIds: [],
        textBestScores: {},  // textId -> { words, wpm, accuracy }
        favoriteTextIds: [],
        dailyWorkout: { date: todayStr(), completedSteps: [], bonusAwarded: false }
      },
      customArchive: [],
      achievements: []
    };
  }

  function mergeProfileData(parsed) {
    const def = createDefaultProfile();
    if (!parsed || typeof parsed !== 'object') return def;
    const merged = Object.assign({}, def, parsed);
    merged.gameScores = Object.assign({}, def.gameScores, parsed.gameScores || {});
    merged.audioSettings = Object.assign({}, def.audioSettings, parsed.audioSettings || {});
    merged.coachProfile = Object.assign({}, def.coachProfile, parsed.coachProfile || {});
    merged.coachTelemetry = Object.assign({}, def.coachTelemetry, parsed.coachTelemetry || {});
    merged.coachTelemetry.handStats = Object.assign({}, def.coachTelemetry.handStats, (parsed.coachTelemetry && parsed.coachTelemetry.handStats) || {});
    merged.coachTelemetry.keyLatency = (parsed.coachTelemetry && parsed.coachTelemetry.keyLatency) || {};
    merged.coachTelemetry.bigramStats = (parsed.coachTelemetry && parsed.coachTelemetry.bigramStats) || {};
    merged.coachTelemetry.consistencyHistory = Array.isArray(merged.coachTelemetry.consistencyHistory) ? merged.coachTelemetry.consistencyHistory : [];
    merged.coachTelemetry.enduranceHistory = Array.isArray(merged.coachTelemetry.enduranceHistory) ? merged.coachTelemetry.enduranceHistory : [];
    merged.coachTelemetry.completedTextIds = Array.isArray(merged.coachTelemetry.completedTextIds) ? merged.coachTelemetry.completedTextIds : [];
    merged.coachTelemetry.textBestScores = (parsed.coachTelemetry && parsed.coachTelemetry.textBestScores) || {};
    merged.coachTelemetry.favoriteTextIds = Array.isArray(merged.coachTelemetry.favoriteTextIds) ? merged.coachTelemetry.favoriteTextIds : [];
    merged.coachTelemetry.dailyWorkout = Object.assign({}, def.coachTelemetry.dailyWorkout, (parsed.coachTelemetry && parsed.coachTelemetry.dailyWorkout) || {});
    merged.customArchive = Array.isArray(parsed.customArchive) ? parsed.customArchive : [];
    merged.keyStats = parsed.keyStats || {};
    merged.lessonStars = parsed.lessonStars || {};
    merged.history = Array.isArray(parsed.history) ? parsed.history : [];
    merged.achievements = Array.isArray(parsed.achievements) ? parsed.achievements : [];
    // Reset daily counter & daily coach workout if new day
    const today = todayStr();
    if (merged.dailyDate !== today) {
      merged.dailyDate = today;
      merged.dailyCompleted = 0;
    }
    if (merged.coachTelemetry.dailyWorkout.date !== today) {
      merged.coachTelemetry.dailyWorkout = { date: today, completedSteps: [], bonusAwarded: false };
    }
    return merged;
  }

  function writeCookieBackup(prof) {
    try {
      if (typeof document === 'undefined' || typeof document.cookie !== 'string') return;
      const core = {
        id: prof.id,
        name: prof.name,
        avatar: prof.avatar,
        theme: prof.theme,
        preferredLayout: prof.preferredLayout,
        virtualKeyboard: prof.virtualKeyboard,
        xp: prof.xp,
        streak: prof.streak,
        lastActiveDate: prof.lastActiveDate,
        dailyCompleted: prof.dailyCompleted,
        dailyDate: prof.dailyDate,
        best3MinWords: prof.best3MinWords,
        bestWpm: prof.bestWpm,
        totalWordsTyped: prof.totalWordsTyped,
        totalSessions: prof.totalSessions,
        duelsPlayed: prof.duelsPlayed,
        duelsWon: prof.duelsWon,
        lessonStars: prof.lessonStars || {},
        achievements: Array.isArray(prof.achievements) ? prof.achievements.slice(0, 30) : [],
        gameScores: prof.gameScores || {}
      };
      const encoded = encodeURIComponent(JSON.stringify(core));
      if (encoded.length > 3400) {
        delete core.lessonStars;
        const compact = encodeURIComponent(JSON.stringify(core));
        if (compact.length > 3400) return;
        const sec = (typeof location !== 'undefined' && location.protocol === 'https:') ? '; Secure' : '';
        document.cookie = `${COOKIE_KEY}=${compact}; max-age=31536000; path=/; SameSite=Lax${sec}`;
      } else {
        const sec = (typeof location !== 'undefined' && location.protocol === 'https:') ? '; Secure' : '';
        document.cookie = `${COOKIE_KEY}=${encoded}; max-age=31536000; path=/; SameSite=Lax${sec}`;
      }
      storageStatus.cookieOk = true;
    } catch (_) {
      storageStatus.cookieOk = false;
    }
  }

  function readCookieBackup() {
    try {
      if (typeof document === 'undefined' || !document.cookie) return null;
      const parts = document.cookie.split(';');
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i].trim();
        if (p.startsWith(COOKIE_KEY + '=')) {
          const val = p.slice(COOKIE_KEY.length + 1);
          if (!val) return null;
          return JSON.parse(decodeURIComponent(val));
        }
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function openIdb() {
    return new Promise((resolve, reject) => {
      try {
        if (typeof indexedDB === 'undefined' || !indexedDB) return reject(new Error('no_idb'));
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('idb_open_err'));
      } catch (e) {
        reject(e);
      }
    });
  }

  function writeIdbBackup(prof) {
    try {
      if (typeof indexedDB === 'undefined' || !indexedDB) return;
      const snapshot = JSON.stringify(prof);
      openIdb().then((db) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(snapshot, IDB_KEY);
          tx.oncomplete = () => { try { db.close(); } catch (_) {} };
          tx.onerror = () => { try { db.close(); } catch (_) {} };
        } catch (_) {
          try { db.close(); } catch (__) {}
        }
      }).catch(() => {});
    } catch (_) {}
  }

  function hydrateFromIdb() {
    if (hadLocalRecord) return;
    if (typeof indexedDB === 'undefined' || !indexedDB) return;
    openIdb().then((db) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
        req.onsuccess = () => {
          try {
            const raw = req.result;
            if (typeof raw === 'string' && raw.length > 2) {
              const parsed = JSON.parse(raw);
              if (parsed && typeof parsed === 'object' && (parsed.xp > 0 || parsed.totalSessions > 0 || parsed.name)) {
                profile = mergeProfileData(parsed);
                hadLocalRecord = true;
                try {
                  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
                  storageStatus.localStorageOk = true;
                } catch (_) {}
                writeCookieBackup(profile);
                document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
              }
            }
          } catch (_) {}
          try { db.close(); } catch (_) {}
        };
        req.onerror = () => { try { db.close(); } catch (_) {} };
      } catch (_) {
        try { db.close(); } catch (__) {}
      }
    }).catch(() => {});
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        hadLocalRecord = true;
        storageStatus.localStorageOk = true;
        const parsed = JSON.parse(raw);
        return mergeProfileData(parsed);
      }
    } catch (e) {
      storageStatus.localStorageOk = false;
      storageStatus.lastError = (e && e.message) ? String(e.message) : 'localStorage read error';
    }
    const cookieData = readCookieBackup();
    if (cookieData && typeof cookieData === 'object') {
      return mergeProfileData(cookieData);
    }
    return createDefaultProfile();
  }

  function trimProfileForQuota(prof) {
    if (Array.isArray(prof.history) && prof.history.length > 20) prof.history.length = 20;
    if (Array.isArray(prof.customArchive) && prof.customArchive.length > 15) prof.customArchive.length = 15;
    if (prof.coachTelemetry && prof.coachTelemetry.bigramStats) {
      const keys = Object.keys(prof.coachTelemetry.bigramStats);
      if (keys.length > 80) {
        keys.sort((a, b) => prof.coachTelemetry.bigramStats[b].count - prof.coachTelemetry.bigramStats[a].count);
        keys.slice(80).forEach(k => { delete prof.coachTelemetry.bigramStats[k]; });
      }
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      storageStatus.localStorageOk = true;
      storageStatus.lastError = '';
    } catch (e) {
      try {
        trimProfileForQuota(profile);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        storageStatus.localStorageOk = true;
        storageStatus.lastError = '';
      } catch (e2) {
        storageStatus.localStorageOk = false;
        storageStatus.lastError = (e2 && e2.message) ? String(e2.message) : 'localStorage write error';
      }
    }
    writeCookieBackup(profile);
    writeIdbBackup(profile);
  }

  let profile = load();
  // Kritik düzeltme: İlk ziyarette oluşturulan varsayılan profil anında kaydedilsin ki
  // her sayfa yenilemede yeni rastgele isim/avatar üretilmesin.
  if (!hadLocalRecord) {
    save();
    hydrateFromIdb();
  } else {
    writeCookieBackup(profile);
  }

  // Sekmeler arası senkronizasyon ve sayfa kapanırken son kaydı güvenceye alma
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', (e) => {
      if (e && e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object') {
            profile = mergeProfileData(parsed);
            writeCookieBackup(profile);
            document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
          }
        } catch (_) {}
      }
    });
    window.addEventListener('pagehide', () => save());
  }
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') save();
    });
  }

  function getStorageStatus() {
    return Object.assign({}, storageStatus);
  }

  function exportProfileJson() {
    return JSON.stringify(profile, null, 2);
  }

  function importProfileJson(rawText) {
    try {
      const parsed = JSON.parse(String(rawText || ''));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: 'Geçersiz JSON dosyası.' };
      }
      if (typeof parsed.name !== 'string' && typeof parsed.xp !== 'number' && !Array.isArray(parsed.history)) {
        return { ok: false, error: 'Bu dosya KatipPusula profil yedeği gibi görünmüyor.' };
      }
      profile = mergeProfileData(parsed);
      save();
      document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: 'JSON okunamadı: ' + ((e && e.message) || 'Bilinmeyen hata') };
    }
  }

  function getProfile() {
    return profile;
  }

  function updateSettings(patch) {
    Object.assign(profile, patch);
    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
  }

  function getRankInfo(xpVal) {
    const xp = xpVal != null ? xpVal : profile.xp;
    let current = RANKS[0];
    let next = null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const progress = next
      ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
      : 100;
    return { current, next, progress, xp };
  }

  function touchStreak() {
    const today = todayStr();
    if (profile.lastActiveDate !== today) {
      if (profile.lastActiveDate) {
        const prev = new Date(profile.lastActiveDate + 'T00:00:00');
        const cur = new Date(today + 'T00:00:00');
        const diffDays = Math.round((cur - prev) / 86400000);
        if (diffDays === 1) {
          profile.streak += 1;
        } else if (diffDays > 1) {
          profile.streak = 1;
        }
      } else {
        profile.streak = 1;
      }
      profile.lastActiveDate = today;
    }
    if (profile.dailyDate !== today) {
      profile.dailyDate = today;
      profile.dailyCompleted = 0;
    }
    profile.dailyCompleted += 1;
  }

  function unlockAchievement(id) {
    if (!profile.achievements.includes(id)) {
      profile.achievements.push(id);
      const def = ACHIEVEMENTS_DEF.find(a => a.id === id);
      if (def) {
        document.dispatchEvent(new CustomEvent('ka:toast', {
          detail: { icon: def.icon, title: `Rozet Açıldı: ${def.title}`, sub: def.desc }
        }));
      }
      return true;
    }
    return false;
  }

  function recordKeystrokes(charMap) {
    if (!charMap) return;
    for (const ch in charMap) {
      const k = ch.toLocaleLowerCase('tr-TR');
      if (!profile.keyStats[k]) profile.keyStats[k] = { hits: 0, misses: 0 };
      profile.keyStats[k].hits += charMap[ch].hits || 0;
      profile.keyStats[k].misses += charMap[ch].misses || 0;
    }
    save();
  }

  function getWeakKeys(limit) {
    const entries = [];
    for (const ch in profile.keyStats) {
      const st = profile.keyStats[ch];
      const total = st.hits + st.misses;
      if (total >= 5 && ch.trim().length === 1) {
        const errRate = st.misses / total;
        if (st.misses > 0) {
          entries.push({ ch, acc: Math.round((st.hits / total) * 100), misses: st.misses, total, errRate });
        }
      }
    }
    entries.sort((a, b) => b.errRate - a.errRate || b.misses - a.misses);
    return entries.slice(0, limit || 6);
  }

  function recordPracticeSession(result) {
    // result: { mode, durationSec, imlali, category, correctWords, wrongWords, netWords, wpm, projected3Min, accuracy, keyMap }
    touchStreak();
    profile.totalSessions += 1;
    profile.totalWordsTyped += result.correctWords || 0;

    if (result.wpm > profile.bestWpm) profile.bestWpm = result.wpm;
    if (result.durationSec === 180 && result.correctWords > profile.best3MinWords) {
      profile.best3MinWords = result.correctWords;
    }

    const xpGain = Math.max(5, Math.round((result.correctWords || 0) * 0.35 + (result.accuracy >= 96 ? 10 : 0) + (result.passed ? 15 : 0)));
    profile.xp += xpGain;

    profile.history.unshift({
      ts: Date.now(),
      mode: result.mode || 'practice',
      durationSec: result.durationSec,
      imlali: result.imlali,
      correctWords: result.correctWords,
      wrongWords: result.wrongWords,
      wpm: result.wpm,
      projected3Min: result.projected3Min,
      accuracy: result.accuracy
    });
    if (profile.history.length > 40) profile.history.length = 40;

    if (result.keyMap) recordKeystrokes(result.keyMap);
    if (result.telemetry) applyRichTelemetry(result.telemetry, result);

    unlockAchievement('first_test');
    if (result.durationSec === 180 && result.correctWords >= 90 && result.passed) unlockAchievement('baraj_90');
    if (result.durationSec === 180 && result.correctWords >= 140 && result.passed) unlockAchievement('baraj_140');
    if (result.durationSec === 180 && result.correctWords >= 180 && result.passed) unlockAchievement('baraj_180');
    if (result.correctWords >= 30 && result.accuracy === 100) unlockAchievement('perfect_acc');
    if (profile.coachTelemetry.completedTextIds.length >= 10) unlockAchievement('archive_10');

    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
    return xpGain;
  }

  function applyRichTelemetry(tel, result) {
    const ct = profile.coachTelemetry;
    if (tel.keyLatency) {
      for (const ch in tel.keyLatency) {
        if (!ct.keyLatency[ch]) ct.keyLatency[ch] = { sumMs: 0, count: 0 };
        ct.keyLatency[ch].sumMs += tel.keyLatency[ch].sumMs;
        ct.keyLatency[ch].count += tel.keyLatency[ch].count;
      }
    }
    if (tel.bigramStats) {
      for (const bi in tel.bigramStats) {
        if (!ct.bigramStats[bi]) ct.bigramStats[bi] = { sumMs: 0, count: 0, misses: 0 };
        ct.bigramStats[bi].sumMs += tel.bigramStats[bi].sumMs;
        ct.bigramStats[bi].count += tel.bigramStats[bi].count;
        ct.bigramStats[bi].misses += tel.bigramStats[bi].misses;
      }
      // Keep top 160 bigrams by volume to prevent unbounded storage growth
      const keys = Object.keys(ct.bigramStats);
      if (keys.length > 180) {
        keys.sort((a, b) => ct.bigramStats[b].count - ct.bigramStats[a].count);
        keys.slice(160).forEach(k => { delete ct.bigramStats[k]; });
      }
    }
    if (tel.handStats) {
      ct.handStats.leftHits += tel.handStats.leftHits || 0;
      ct.handStats.leftMisses += tel.handStats.leftMisses || 0;
      ct.handStats.rightHits += tel.handStats.rightHits || 0;
      ct.handStats.rightMisses += tel.handStats.rightMisses || 0;
    }
    if (typeof tel.consistency === 'number' && tel.consistency > 0) {
      ct.consistencyHistory.unshift(tel.consistency);
      if (ct.consistencyHistory.length > 20) ct.consistencyHistory.length = 20;
    }
    if (typeof tel.endurance === 'number' && tel.endurance > 0) {
      ct.enduranceHistory.unshift(tel.endurance);
      if (ct.enduranceHistory.length > 20) ct.enduranceHistory.length = 20;
    }
    if (result && result.textId && result.textId !== 'custom' && result.textId !== 'custom-drill') {
      if (!ct.completedTextIds.includes(result.textId)) {
        ct.completedTextIds.push(result.textId);
      }
      const prev = ct.textBestScores[result.textId];
      const curWords = result.projected3Min || result.correctWords || 0;
      if (!prev || curWords > prev.words) {
        ct.textBestScores[result.textId] = {
          words: curWords,
          wpm: result.wpm,
          accuracy: result.accuracy
        };
      }
    }
    if (result && result.isDiagnostic) {
      ct.diagnosticDone = true;
      ct.lastDiagnostic = {
        ts: Date.now(),
        wpm: result.wpm,
        projected3Min: result.projected3Min,
        accuracy: result.accuracy,
        consistency: tel.consistency || 75,
        endurance: tel.endurance || 85
      };
      unlockAchievement('coach_diag');
    }
  }

  function updateAudioSettings(patch) {
    Object.assign(profile.audioSettings, patch);
    profile.soundEnabled = Boolean(profile.audioSettings.keyEnabled || profile.audioSettings.sfxEnabled);
    if (KA.sound && KA.sound.applyConfig) {
      KA.sound.applyConfig(profile.audioSettings);
    }
    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
  }

  function saveCoachProfile(patch) {
    Object.assign(profile.coachProfile, patch);
    if (patch.preferredLayout) profile.preferredLayout = patch.preferredLayout;
    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
  }

  function completeWorkoutStep(stepId) {
    const today = todayStr();
    if (profile.coachTelemetry.dailyWorkout.date !== today) {
      profile.coachTelemetry.dailyWorkout = { date: today, completedSteps: [], bonusAwarded: false };
    }
    const dw = profile.coachTelemetry.dailyWorkout;
    if (!dw.completedSteps.includes(stepId)) {
      dw.completedSteps.push(stepId);
      if (dw.completedSteps.length >= 4 && !dw.bonusAwarded) {
        dw.bonusAwarded = true;
        profile.xp += 40;
        unlockAchievement('coach_plan');
        document.dispatchEvent(new CustomEvent('ka:toast', {
          detail: { icon: '🧠', title: 'Günlük Koç Programı Tamamlandı!', sub: '+40 Bonus XP kazandın!' }
        }));
      }
      save();
      document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
    }
  }

  function toggleFavoriteText(textId) {
    const favs = profile.coachTelemetry.favoriteTextIds;
    const idx = favs.indexOf(textId);
    if (idx >= 0) favs.splice(idx, 1);
    else favs.push(textId);
    save();
    return idx < 0;
  }

  function getCustomArchive() {
    return profile.customArchive || [];
  }

  function addCustomArchiveTexts(items) {
    if (!Array.isArray(items) || !items.length) return 0;
    profile.customArchive = [...items, ...(profile.customArchive || [])].slice(0, 60);
    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
    return items.length;
  }

  function deleteCustomArchiveText(id) {
    profile.customArchive = (profile.customArchive || []).filter(t => t.id !== id);
    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
  }

  function recordLessonComplete(lessonId, stars, wpm, accuracy, keyMap) {
    touchStreak();
    const prev = profile.lessonStars[lessonId] || 0;
    if (stars > prev) profile.lessonStars[lessonId] = stars;
    const xpGain = 12 + stars * 6;
    profile.xp += xpGain;
    if (keyMap) recordKeystrokes(keyMap);

    const completedCount = Object.values(profile.lessonStars).filter(s => s > 0).length;
    if (completedCount >= 3) unlockAchievement('lesson_3');

    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
    return xpGain;
  }

  function recordDuelResult(won, wpm, correctWords, accuracy) {
    touchStreak();
    profile.duelsPlayed += 1;
    if (won) profile.duelsWon += 1;
    profile.totalWordsTyped += correctWords || 0;
    if (wpm > profile.bestWpm) profile.bestWpm = wpm;

    const xpGain = (won ? 35 : 12) + Math.min(35, Math.round((correctWords || 0) * 0.25));
    profile.xp += xpGain;
    if (won) unlockAchievement('duel_win');

    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
    return xpGain;
  }

  function recordGameScore(gameKey, score, extraMeta) {
    touchStreak();
    const isRecord = score > (profile.gameScores[gameKey] || 0);
    if (isRecord) profile.gameScores[gameKey] = score;
    const xpGain = Math.min(45, Math.max(8, Math.round(score / 60)));
    profile.xp += xpGain;

    if (gameKey === 'rain' && score >= 1500) unlockAchievement('rain_1500');
    if (gameKey === 'judge' && extraMeta && extraMeta.sentences >= 10) unlockAchievement('judge_10');
    if (gameKey === 'timeattack' && extraMeta && extraMeta.words >= 35) unlockAchievement('time_35');

    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
    return { isRecord, xpGain };
  }

  function recordMpGameResult(mpType, won, metricVal, wordsTyped) {
    touchStreak();
    profile.totalWordsTyped += wordsTyped || 0;
    let xpGain = won ? 35 : 15;
    xpGain += Math.min(25, Math.round((wordsTyped || 0) * 0.3));
    profile.xp += xpGain;

    if (mpType === 'bomb' && won) {
      profile.gameScores.bombWins = (profile.gameScores.bombWins || 0) + 1;
      unlockAchievement('mp_bomb_win');
    } else if (mpType === 'tug' && won) {
      profile.gameScores.tugWins = (profile.gameScores.tugWins || 0) + 1;
      unlockAchievement('mp_tug_win');
    } else if (mpType === 'royale' && won) {
      profile.gameScores.royaleWins = (profile.gameScores.royaleWins || 0) + 1;
      unlockAchievement('mp_royale_win');
    } else if (mpType === 'relay' && won) {
      if ((metricVal || 0) > (profile.gameScores.relayBestWpm || 0)) {
        profile.gameScores.relayBestWpm = metricVal;
      }
      unlockAchievement('mp_relay_s');
    }

    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
    return xpGain;
  }

  function resetStats() {
    const keepName = profile.name;
    const keepAvatar = profile.avatar;
    const keepTheme = profile.theme;
    const keepLayout = profile.preferredLayout;
    profile = createDefaultProfile();
    profile.name = keepName;
    profile.avatar = keepAvatar;
    profile.theme = keepTheme;
    profile.preferredLayout = keepLayout;
    save();
    document.dispatchEvent(new CustomEvent('ka:profile-updated', { detail: profile }));
  }

  window.KA.storage = {
    RANKS,
    AVATARS,
    ACHIEVEMENTS_DEF,
    getProfile,
    updateSettings,
    getRankInfo,
    getWeakKeys,
    recordKeystrokes,
    recordPracticeSession,
    recordLessonComplete,
    recordDuelResult,
    recordGameScore,
    recordMpGameResult,
    saveCoachProfile,
    updateAudioSettings,
    completeWorkoutStep,
    toggleFavoriteText,
    getCustomArchive,
    addCustomArchiveTexts,
    deleteCustomArchiveText,
    getStorageStatus,
    exportProfileJson,
    importProfileJson,
    resetStats
  };
})();
