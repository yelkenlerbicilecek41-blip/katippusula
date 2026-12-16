(function () {
  window.KA = window.KA || {};

  let ctx = null;
  let noiseBuf = null;
  let pinkBuf = null;

  // User-configurable audio state
  const cfg = {
    keyEnabled: true,
    keyProfile: 'office',   // 'office' | 'blue' | 'thock' | 'typewriter'
    keyVolume: 0.72,
    sfxEnabled: true,
    hallEnabled: false,
    hallIntensity: 'medium', // 'low' | 'medium' | 'high'
    hallVolume: 0.62,
    hallOnlyWhileTyping: false
  };

  // Exam Hall Ambience Engine state
  const hall = {
    active: false,
    typingActive: false,
    masterGain: null,
    roomSource: null,
    typistTimers: [],
    coughTimer: null,
    rustleTimer: null
  };

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      buildNoiseBuffers(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function buildNoiseBuffers(ac) {
    // 1.5s white noise buffer for sharp mechanical/membrane transients
    const sr = ac.sampleRate;
    const len = Math.floor(sr * 1.5);
    noiseBuf = ac.createBuffer(1, len, sr);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = Math.random() * 2 - 1;
    }

    // 4s pink noise buffer for realistic courthouse exam-hall room air
    const pLen = Math.floor(sr * 4.0);
    pinkBuf = ac.createBuffer(1, pLen, sr);
    const pd = pinkBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < pLen; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
      b6 = w * 0.115926;
    }
  }

  // Synthesize a single realistic physical keystroke into a target AudioNode
  function synthKeystroke(ac, dest, opts) {
    const now = opts.time || ac.currentTime;
    const profile = opts.profile || 'office';
    const kind = opts.kind || 'char'; // 'char' | 'space' | 'backspace'
    const vol = Math.max(0.001, (opts.vol != null ? opts.vol : 0.6));
    const jitter = opts.pitchJitter != null ? opts.pitchJitter : (0.9 + Math.random() * 0.2);

    const isSpace = kind === 'space';
    const isBack = kind === 'backspace';

    // 1. Short noise burst (plastic keycap impact / switch click)
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const startOffset = Math.random() * 1.1;

    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';

    const nGain = ac.createGain();
    let clickDur = 0.032;

    if (profile === 'office') {
      // Authentic Turkish courthouse membrane keyboard (Logitech K120 / A4Tech KR-83 clack)
      bp.frequency.setValueAtTime((isSpace ? 1050 : isBack ? 1350 : 1850) * jitter, now);
      bp.Q.setValueAtTime(isSpace ? 1.5 : 2.1, now);
      clickDur = isSpace ? 0.048 : 0.030;
      nGain.gain.setValueAtTime(vol * (isSpace ? 0.58 : 0.44), now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + clickDur);
    } else if (profile === 'blue') {
      // Crisp high-frequency tactile click jacket
      bp.frequency.setValueAtTime((isSpace ? 2100 : 3700) * jitter, now);
      bp.Q.setValueAtTime(3.2, now);
      clickDur = 0.022;
      nGain.gain.setValueAtTime(vol * 0.52, now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + clickDur);
    } else if (profile === 'thock') {
      // Deep creamy lubricated PBT thock
      bp.frequency.setValueAtTime((isSpace ? 520 : 880) * jitter, now);
      bp.Q.setValueAtTime(1.3, now);
      clickDur = 0.038;
      nGain.gain.setValueAtTime(vol * 0.48, now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + clickDur);
    } else {
      // Retro typewriter sharp metallic striker
      bp.frequency.setValueAtTime((isSpace ? 1400 : 2850) * jitter, now);
      bp.Q.setValueAtTime(4.2, now);
      clickDur = 0.045;
      nGain.gain.setValueAtTime(vol * 0.62, now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + clickDur);
    }

    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    src.start(now, startOffset, clickDur + 0.01);

    // 2. Bottom-out resonant body thud (gives physical plastic/desk weight)
    const body = ac.createOscillator();
    const bGain = ac.createGain();
    body.type = profile === 'thock' ? 'sine' : 'triangle';

    let baseF = 240;
    let endF = 72;
    let bodyVol = 0.24;
    let bodyDur = 0.035;

    if (profile === 'office') {
      baseF = (isSpace ? 155 : isBack ? 195 : 275) * jitter;
      endF = isSpace ? 52 : 85;
      bodyVol = isSpace ? 0.36 : 0.22;
      bodyDur = isSpace ? 0.055 : 0.032;
    } else if (profile === 'blue') {
      baseF = (isSpace ? 190 : 360) * jitter;
      endF = 110;
      bodyVol = 0.2;
      bodyDur = 0.025;
    } else if (profile === 'thock') {
      baseF = (isSpace ? 135 : 205) * jitter;
      endF = 48;
      bodyVol = isSpace ? 0.45 : 0.34;
      bodyDur = 0.052;
    } else {
      baseF = (isSpace ? 210 : 480) * jitter;
      endF = 140;
      bodyVol = 0.26;
      bodyDur = 0.036;
    }

    body.frequency.setValueAtTime(baseF, now);
    body.frequency.exponentialRampToValueAtTime(endF, now + bodyDur);
    bGain.gain.setValueAtTime(vol * bodyVol, now);
    bGain.gain.exponentialRampToValueAtTime(0.0008, now + bodyDur);

    body.connect(bGain);
    bGain.connect(dest);
    body.start(now);
    body.stop(now + bodyDur + 0.008);

    // 3. Subtle key release upstroke clack (~32ms later) for office/blue/typewriter
    if (!opts.skipRelease && (profile === 'office' || profile === 'blue' || profile === 'typewriter')) {
      const upTime = now + 0.026 + Math.random() * 0.016;
      const uSrc = ac.createBufferSource();
      uSrc.buffer = noiseBuf;
      const uBp = ac.createBiquadFilter();
      uBp.type = 'highpass';
      uBp.frequency.setValueAtTime(2200 * jitter, upTime);
      const uGain = ac.createGain();
      uGain.gain.setValueAtTime(vol * 0.12, upTime);
      uGain.gain.exponentialRampToValueAtTime(0.0008, upTime + 0.018);
      uSrc.connect(uBp);
      uBp.connect(uGain);
      uGain.connect(dest);
      uSrc.start(upTime, Math.random() * 1.1, 0.024);
    }
  }

  // ======================================================
  // CROWDED EXAM HALL STRESS AMBIENCE (PROCEDURAL STEREO)
  // ======================================================
  function shouldHallSoundPlay() {
    if (!cfg.hallEnabled) return false;
    if (cfg.hallOnlyWhileTyping && !hall.typingActive) return false;
    return true;
  }

  function syncHallEngine() {
    if (shouldHallSoundPlay()) {
      if (!hall.active) startHallEngine();
      else updateHallGain();
    } else {
      if (hall.active) stopHallEngine();
    }
  }

  function updateHallGain() {
    if (!hall.masterGain || !ctx) return;
    const now = ctx.currentTime;
    hall.masterGain.gain.cancelScheduledValues(now);
    hall.masterGain.gain.setTargetAtTime(cfg.hallVolume * 0.95, now, 0.08);
  }

  function startHallEngine() {
    const ac = ensureCtx();
    if (!ac) return;
    stopHallEngine();
    hall.active = true;

    const master = ac.createGain();
    master.gain.setValueAtTime(0.001, ac.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.01, cfg.hallVolume * 0.95), ac.currentTime + 0.45);
    master.connect(ac.destination);
    hall.masterGain = master;
    document.dispatchEvent(new CustomEvent('ka:hall-state', { detail: { active: true } }));

    // 1. Subtle courthouse exam hall room air / HVAC bed
    const roomSrc = ac.createBufferSource();
    roomSrc.buffer = pinkBuf;
    roomSrc.loop = true;
    const roomFilter = ac.createBiquadFilter();
    roomFilter.type = 'bandpass';
    roomFilter.frequency.setValueAtTime(230, ac.currentTime);
    roomFilter.Q.setValueAtTime(0.65, ac.currentTime);
    const roomGain = ac.createGain();
    roomGain.gain.setValueAtTime(cfg.hallIntensity === 'high' ? 0.24 : cfg.hallIntensity === 'medium' ? 0.17 : 0.11, ac.currentTime);
    roomSrc.connect(roomFilter);
    roomFilter.connect(roomGain);
    roomGain.connect(master);
    roomSrc.start();
    hall.roomSource = roomSrc;

    // 2. Spawn spatialized virtual exam candidates sitting around you!
    const count = cfg.hallIntensity === 'high' ? 24 : cfg.hallIntensity === 'medium' ? 14 : 7;

    for (let i = 0; i < count; i++) {
      spawnVirtualCandidate(ac, master, i, count);
    }

    // 3. Occasional subtle paper rustle / chair shift (adds uncanny hall realism)
    function scheduleRustle() {
      if (!hall.active) return;
      const delay = 4200 + Math.random() * 7500;
      hall.rustleTimer = setTimeout(() => {
        if (!hall.active || !ctx) return;
        playHallRustle(ctx, master);
        scheduleRustle();
      }, delay);
    }
    scheduleRustle();
  }

  function spawnVirtualCandidate(ac, master, idx, total) {
    // Stereo spread: left neighbors, right neighbors, front/back rows
    const panVal = total <= 1 ? 0 : ((idx / (total - 1)) * 1.75 - 0.875) + (Math.random() * 0.16 - 0.08);
    const clampedPan = Math.max(-0.92, Math.min(0.92, panVal));

    // Distance factor: first 3-4 candidates sit close (desk neighbors), rest sit farther in the hall
    const isNeighbor = idx < (cfg.hallIntensity === 'low' ? 2 : 4);
    const distance = isNeighbor ? (0.18 + Math.random() * 0.22) : (0.45 + Math.random() * 0.5);

    // Per-candidate room air filter (farther desks sound warmer/softer)
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isNeighbor ? (3800 + Math.random() * 1400) : (1650 + Math.random() * 1300), ac.currentTime);

    const candGain = ac.createGain();
    const baseGain = isNeighbor ? (0.30 - distance * 0.25) : (0.19 - distance * 0.10);
    candGain.gain.setValueAtTime(Math.max(0.055, baseGain), ac.currentTime);

    let outNode = candGain;
    if (ac.createStereoPanner) {
      const panner = ac.createStereoPanner();
      panner.pan.setValueAtTime(clampedPan, ac.currentTime);
      candGain.connect(panner);
      panner.connect(master);
    } else {
      candGain.connect(master);
    }
    lp.connect(outNode);

    // Distinct physical keyboard voice per candidate (mostly clacky office membrane boards, a few sharp mechanicals)
    const profile = Math.random() < 0.78 ? 'office' : (Math.random() < 0.65 ? 'blue' : 'thock');
    const pitchBase = 0.78 + Math.random() * 0.44;

    // Candidate's personal speed (KPM equivalent: fast/frantic in high stress!)
    const speedMult = cfg.hallIntensity === 'high' ? 0.74 : cfg.hallIntensity === 'medium' ? 0.94 : 1.15;
    const baseIntervalMs = (82 + Math.random() * 78) * speedMult;

    let burstRemaining = 3 + Math.floor(Math.random() * 8);

    function step() {
      if (!hall.active || !ctx) return;

      // Determine key kind: end of burst is usually a deeper spacebar clack, occasionally double-backspace!
      let kind = 'char';
      if (burstRemaining <= 0) {
        kind = Math.random() < 0.82 ? 'space' : 'backspace';
        burstRemaining = 3 + Math.floor(Math.random() * 9);
      } else {
        burstRemaining -= 1;
      }

      const keyJitter = pitchBase * (0.93 + Math.random() * 0.14);
      const dynVol = (0.72 + Math.random() * 0.42);

      synthKeystroke(ctx, lp, {
        profile,
        kind,
        vol: dynVol,
        pitchJitter: keyJitter,
        skipRelease: !isNeighbor
      });

      // Natural human burst timing: short reading pause after spacebar, fast cluster mid-word
      let nextMs;
      if (kind === 'space') {
        const readPause = Math.random() < 0.28 ? (220 + Math.random() * 440) : (95 + Math.random() * 140);
        nextMs = readPause * speedMult;
      } else {
        nextMs = Math.max(46, baseIntervalMs * (0.65 + Math.random() * 0.72));
      }

      const tid = setTimeout(step, nextMs);
      hall.typistTimers[idx] = tid;
    }

    // Stagger initial burst start so the hall swells organically
    const startDelay = 40 + Math.random() * 680;
    hall.typistTimers[idx] = setTimeout(step, startDelay);
  }

  function playHallRustle(ac, master) {
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900 + Math.random() * 700, now);
    bp.Q.setValueAtTime(1.8, now);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);

    if (ac.createStereoPanner) {
      const pan = ac.createStereoPanner();
      pan.pan.setValueAtTime(Math.random() * 1.4 - 0.7, now);
      src.connect(bp);
      bp.connect(g);
      g.connect(pan);
      pan.connect(master);
    } else {
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
    }
    src.start(now, Math.random() * 0.8, 0.36);
  }

  function stopHallEngine() {
    const wasActive = hall.active;
    hall.active = false;
    hall.typistTimers.forEach(t => clearTimeout(t));
    hall.typistTimers = [];
    if (hall.rustleTimer) { clearTimeout(hall.rustleTimer); hall.rustleTimer = null; }
    if (hall.coughTimer) { clearTimeout(hall.coughTimer); hall.coughTimer = null; }
    if (hall.roomSource) {
      try { hall.roomSource.stop(); } catch (e) {}
      hall.roomSource = null;
    }
    if (hall.masterGain) {
      try { hall.masterGain.disconnect(); } catch (e) {}
      hall.masterGain = null;
    }
    if (wasActive) {
      document.dispatchEvent(new CustomEvent('ka:hall-state', { detail: { active: false } }));
    }
  }

  // ======================================================
  // PUBLIC KEYBOARD & GAME SFX METHODS
  // ======================================================
  function keyClick(kind) {
    if (!cfg.keyEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    synthKeystroke(ac, ac.destination, {
      profile: cfg.keyProfile,
      kind: kind || 'char',
      vol: cfg.keyVolume * 0.75
    });
  }

  function keyError() {
    if (cfg.keyEnabled) {
      // Still play dull physical key thud
      const ac = ensureCtx();
      if (ac) {
        synthKeystroke(ac, ac.destination, {
          profile: cfg.keyProfile,
          kind: 'backspace',
          vol: cfg.keyVolume * 0.5,
          pitchJitter: 0.78
        });
      }
    }
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.075);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  function wordOk(combo) {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const step = Math.min(combo || 0, 12);
    const freq = 440 * Math.pow(1.045, step);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.065);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  function stamp() {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function powerup() {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.065, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.19);
    });
  }

  function countdown(finalGo) {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(finalGo ? 880 : 440, now);
    gain.gain.setValueAtTime(finalGo ? 0.11 : 0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (finalGo ? 0.25 : 0.13));
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + (finalGo ? 0.26 : 0.14));
  }

  function victory() {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  function fail() {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [330, 260, 196].forEach((f, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  function tick(urgent) {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(urgent ? 980 : 620, now);
    gain.gain.setValueAtTime(urgent ? 0.055 : 0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function boom() {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const oGain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    oGain.gain.setValueAtTime(0.22, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(oGain);
    oGain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.44);

    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(700, now);
    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(ac.destination);
    src.start(now, 0, 0.35);
  }

  function surge() {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [392, 523.25, 659.25].forEach((f, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.16);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  function baton() {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [587.33, 880].forEach((f, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  function gavel() {
    if (!cfg.sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [0, 0.14].forEach((delay) => {
      const t = now + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.08);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  // Config & State Setters
  function applyConfig(patch) {
    const prevIntensity = cfg.hallIntensity;
    if (patch.keyEnabled !== undefined) cfg.keyEnabled = Boolean(patch.keyEnabled);
    if (patch.keyProfile !== undefined) cfg.keyProfile = patch.keyProfile;
    if (patch.keyVolume !== undefined) cfg.keyVolume = Math.max(0, Math.min(1, Number(patch.keyVolume)));
    if (patch.sfxEnabled !== undefined) cfg.sfxEnabled = Boolean(patch.sfxEnabled);
    if (patch.hallEnabled !== undefined) cfg.hallEnabled = Boolean(patch.hallEnabled);
    if (patch.hallIntensity !== undefined) cfg.hallIntensity = patch.hallIntensity;
    if (patch.hallVolume !== undefined) cfg.hallVolume = Math.max(0, Math.min(1, Number(patch.hallVolume)));
    if (patch.hallOnlyWhileTyping !== undefined) cfg.hallOnlyWhileTyping = Boolean(patch.hallOnlyWhileTyping);

    if (hall.active && prevIntensity !== cfg.hallIntensity) {
      startHallEngine();
    } else {
      syncHallEngine();
    }
  }

  function getConfig() {
    return Object.assign({}, cfg, { hallActive: hall.active });
  }

  function setTypingActive(isActive) {
    hall.typingActive = Boolean(isActive);
    syncHallEngine();
  }

  // Unlock AudioContext on first user interaction if hall was persisted ON
  function unlockOnGesture() {
    if (shouldHallSoundPlay() && !hall.active) {
      startHallEngine();
    } else if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }
  window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
  window.addEventListener('keydown', unlockOnGesture, { passive: true });

  // Backwards-compatible aliases
  function setEnabled(val) {
    applyConfig({ keyEnabled: Boolean(val), sfxEnabled: Boolean(val) });
  }

  function isEnabled() {
    return cfg.keyEnabled;
  }

  window.KA.sound = {
    applyConfig,
    getConfig,
    setTypingActive,
    setEnabled,
    isEnabled,
    keyClick,
    keyError,
    wordOk,
    stamp,
    powerup,
    countdown,
    victory,
    fail,
    tick,
    boom,
    surge,
    baton,
    gavel
  };
})();
