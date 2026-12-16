(function () {
  window.KA = window.KA || {};

  const state = {
    root: null,
    editingProfile: false
  };

  function init(root) {
    state.root = root;
    render();
  }

  function onTabActivate() {
    render();
  }

  // =======================
  // ANALYTICS ENGINE
  // =======================
  function computeDiagnostics() {
    const p = KA.storage.getProfile();
    const cp = p.coachProfile;
    const ct = p.coachTelemetry;
    const hist = p.history || [];

    const hasData = hist.length > 0;
    const recent = hist.slice(0, 6);
    const earlier = hist.slice(6, 12);

    const avg3Min = recent.length > 0
      ? Math.round(recent.reduce((s, h) => s + (h.projected3Min || (h.wpm * 3)), 0) / recent.length)
      : 0;
    const prevAvg3Min = earlier.length > 0
      ? Math.round(earlier.reduce((s, h) => s + (h.projected3Min || (h.wpm * 3)), 0) / earlier.length)
      : null;
    const trend3Min = prevAvg3Min !== null ? (avg3Min - prevAvg3Min) : null;

    const avgWpm = recent.length > 0
      ? Math.round(recent.reduce((s, h) => s + (h.wpm || 0), 0) / recent.length)
      : 0;
    const avgAcc = recent.length > 0
      ? Math.round(recent.reduce((s, h) => s + (h.accuracy || 100), 0) / recent.length)
      : 0;

    // 5-Axis Competence Scores (0..100)
    const target3 = cp.targetWords3Min || 130;
    const speedScore = hasData ? Math.min(100, Math.round((avg3Min / target3) * 100)) : 0;
    const accScore = hasData ? Math.max(15, Math.min(100, Math.round((avgAcc - 70) * (100 / 29)))) : 0;
    const consistencyScore = ct.consistencyHistory.length > 0
      ? Math.round(ct.consistencyHistory.slice(0, 8).reduce((a, b) => a + b, 0) / Math.min(8, ct.consistencyHistory.length))
      : (hasData ? 74 : 0);
    const enduranceScore = ct.enduranceHistory.length > 0
      ? Math.round(ct.enduranceHistory.slice(0, 8).reduce((a, b) => a + b, 0) / Math.min(8, ct.enduranceHistory.length))
      : (hasData ? 80 : 0);

    // Turkish special character accuracy (ç ğ ı i ö ş ü)
    const specials = ['ç', 'ğ', 'ı', 'i', 'ö', 'ş', 'ü'];
    let spHits = 0;
    let spMisses = 0;
    specials.forEach(ch => {
      const st = p.keyStats[ch];
      if (st) { spHits += st.hits || 0; spMisses += st.misses || 0; }
    });
    const specialTotal = spHits + spMisses;
    const specialAcc = specialTotal >= 8 ? Math.round((spHits / specialTotal) * 100) : (hasData ? avgAcc : 0);
    const specialScore = hasData ? Math.max(20, Math.min(100, Math.round((specialAcc - 70) * (100 / 29)))) : 0;

    const readiness = hasData
      ? Math.round(speedScore * 0.36 + accScore * 0.24 + consistencyScore * 0.14 + enduranceScore * 0.14 + specialScore * 0.12)
      : 0;

    // Hand balance
    const hs = ct.handStats || { leftHits: 0, leftMisses: 0, rightHits: 0, rightMisses: 0 };
    const lTot = hs.leftHits + hs.leftMisses;
    const rTot = hs.rightHits + hs.rightMisses;
    const leftAcc = lTot >= 10 ? Math.round((hs.leftHits / lTot) * 100) : null;
    const rightAcc = rTot >= 10 ? Math.round((hs.rightHits / rTot) * 100) : null;
    let weakerHand = null;
    if (leftAcc !== null && rightAcc !== null && Math.abs(leftAcc - rightAcc) >= 3) {
      weakerHand = leftAcc < rightAcc ? 'left' : 'right';
    }

    // Slowest keys (ms)
    const slowKeys = Object.entries(ct.keyLatency || {})
      .filter(([ch, st]) => st.count >= 4 && /[a-zçğıöşü]/.test(ch))
      .map(([ch, st]) => ({ ch, avgMs: Math.round(st.sumMs / st.count), count: st.count }))
      .sort((a, b) => b.avgMs - a.avgMs)
      .slice(0, 6);

    // Weakest / slowest bigrams
    const weakBigrams = Object.entries(ct.bigramStats || {})
      .filter(([, st]) => st.count >= 3)
      .map(([bi, st]) => {
        const avgMs = Math.round(st.sumMs / st.count);
        const errPct = Math.round((st.misses / st.count) * 100);
        return { bi, avgMs, errPct, count: st.count, score: avgMs + errPct * 4.5 };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    const weakKeys = KA.storage.getWeakKeys(6);

    // Archive completion progress
    const pgmAll = (KA.archive && KA.archive.PGM_ARCHIVE) ? KA.archive.PGM_ARCHIVE : [];
    const doneSet = new Set(ct.completedTextIds || []);
    const pgmDoneCount = pgmAll.filter(t => doneSet.has(t.id)).length;
    const nextUnsolvedPgm = pgmAll.find(t => !doneSet.has(t.id)) || pgmAll[0] || KA.texts.getRandomExamText('hukuk');

    // Build personalized prescriptions
    const prescriptions = buildPrescriptions({
      hasData, avg3Min, target3, avgAcc, consistencyScore, enduranceScore,
      specialAcc, specialTotal, weakerHand, leftAcc, rightAcc, weakKeys, weakBigrams, slowKeys, cp
    });

    // Build today's 4-step adaptive workout plan
    const workout = buildDailyWorkout({
      cp, ct, avgAcc, specialAcc, weakerHand, weakKeys, weakBigrams, slowKeys, nextUnsolvedPgm
    });

    return {
      hasData, avg3Min, trend3Min, avgWpm, avgAcc, target3,
      readiness,
      axes: { speedScore, accScore, consistencyScore, enduranceScore, specialScore },
      leftAcc, rightAcc, weakerHand,
      slowKeys, weakBigrams, weakKeys,
      pgmDoneCount, pgmTotal: pgmAll.length,
      nextUnsolvedPgm,
      prescriptions,
      workout
    };
  }

  function buildPrescriptions(d) {
    const list = [];
    if (!d.hasData) {
      list.push({
        level: 'warn',
        badge: '🩺 İlk Adım',
        title: 'Henüz yazım profilin ölçülmedi',
        text: '60 saniyelik Seviye Ölçüm Testini tamamla; tuş tepki hızlarını, harf geçişlerini (bigram), el dengeni ve 3 dakika sınav projeksiyonunu analiz edip sana özel program çıkarayım.',
        actionLabel: '🩺 60sn Seviye Testini Başlat',
        actionType: 'diagnostic'
      });
      return list;
    }

    // 1. Accuracy bottleneck
    if (d.avgAcc < 94) {
      list.push({
        level: 'crit',
        badge: '🔴 Kritik Odak',
        title: `Doğruluk Oranın %${d.avgAcc} — Önce Hata Freni`,
        text: `Hızlı yazmaya çalışırken yapılan düzeltmeler hızını gizlice düşürüyor. 2 gün boyunca hızı %10 azaltıp %97+ doğruluk hedefiyle çalışmak, net 3 dakika puanını hızla yukarı taşır.`,
        actionLabel: '🎯 Kontrollü Doğruluk Turu (1 Dk)',
        actionType: 'accuracy_drill'
      });
    } else if (d.avgAcc >= 97) {
      list.push({
        level: 'good',
        badge: '🟢 Güçlü Yön',
        title: `Yüksek İsabet Disiplini (%${d.avgAcc})`,
        text: `Doğruluk oranın sınav standardının üzerinde. Artık hız sınırını zorlayabilir ve süre baskısı altında hız patlaması egzersizlerine ağırlık verebilirsin.`,
        actionLabel: '⚡ Saniye Avı Hız Patlaması',
        actionType: 'open_games'
      });
    }

    // 2. Weak bigrams / slow keys
    if (d.weakBigrams.length >= 2 || d.weakKeys.length >= 2) {
      const biList = d.weakBigrams.slice(0, 3).map(b => `"${b.bi}" (${b.avgMs}ms)`).join(', ');
      const keyList = d.weakKeys.slice(0, 3).map(k => `"${k.ch}"`).join(', ');
      list.push({
        level: 'warn',
        badge: '🟡 Harf & Geçiş Darboğazı',
        title: 'Yavaşladığın Harf Geçişleri Tespit Edildi',
        text: `${biList ? `En yavaş ikili geçişlerin: ${biList}. ` : ''}${keyList ? `Sık hatalı tuşlar: ${keyList}. ` : ''}Bu geçişleri hedefleyen özel dinamik kelime akışıyla kas hafızanı hızlandırabilirsin.`,
        actionLabel: '⚡ Kişisel Bigram Egzersizi Başlat',
        actionType: 'bigram_drill'
      });
    }

    // 3. Special Turkish chars
    if (d.specialTotal >= 10 && d.specialAcc < 93) {
      list.push({
        level: 'crit',
        badge: '🔴 Türkçe Özel Harfler',
        title: `Özel Karakter Doğruluğu %${d.specialAcc} (ç, ğ, ı, ö, ş, ü)`,
        text: 'Resmi PGM metinlerinde Türkçe özel harf yoğunluğu yüksektir. Yumuşak g, ş ve ı/i ayrımına özel 1 dakikalık yoğun tekrar yapmalısın.',
        actionLabel: '🔤 Özel Harf Egzersizi Başlat',
        actionType: 'special_drill'
      });
    }

    // 4. Endurance drop
    if (d.enduranceScore < 82) {
      list.push({
        level: 'warn',
        badge: '🟡 3 Dakika Dayanıklılık',
        title: `Süre Sonuna Doğru Tempo Düşüyor (%${d.enduranceScore})`,
        text: 'İlk dakikada çok sert başlayıp 3. dakikada parmak yorgunluğu yaşıyorsun. 5 dakikalık sabit ritim koşuları 3 dakikalık gerçek sınavı çok rahat hissettirir.',
        actionLabel: '🏃 5 Dk Dayanıklılık Maratonu',
        actionType: 'endurance_drill'
      });
    }

    // 5. Hand imbalance
    if (d.weakerHand) {
      const sideLabel = d.weakerHand === 'left' ? 'Sol El' : 'Sağ El';
      list.push({
        level: 'warn',
        badge: '🟡 El Dengesi',
        title: `${sideLabel} İsabet Oranı Geride (Sol %${d.leftAcc} · Sağ %${d.rightAcc})`,
        text: `${sideLabel} parmaklarının akıcılığı diğer eline göre biraz daha düşük. Kısa tek-el ağırlıklı kelime tekrarlarıyla dengeyi eşitleyebilirsin.`,
        actionLabel: `✋ ${sideLabel} Odaklı Egzersiz`,
        actionType: d.weakerHand === 'left' ? 'left_hand_drill' : 'right_hand_drill'
      });
    }

    // 6. Gap to 3-min goal
    const gap = d.target3 - d.avg3Min;
    if (gap > 0) {
      list.push({
        level: gap > 35 ? 'crit' : 'warn',
        badge: '🏛️ Sınav Hedefi',
        title: `${d.target3} Kelime Hedefine ${gap} Kelime Kaldı`,
        text: `Mevcut 3 dakika ortalaman ${d.avg3Min} kelime. Her gün en az 1 tam 3 dakikalık PGM metni çözerek istikrarlı biçimde baraj üstüne çıkabilirsin.`,
        actionLabel: '🏛️ 3 Dk PGM Sınavı Başlat',
        actionType: 'pgm_exam'
      });
    } else {
      list.push({
        level: 'good',
        badge: '🏆 Hedef Aşıldı!',
        title: `${d.target3} Kelime Hedefinin Üzerindesin (${d.avg3Min} kel/3dk)`,
        text: 'Harika formdasın! Hedefini bir üst seviyeye çıkarabilir veya gerçek sınav stresini simüle etmek için Online Düello ve Battle Royale modlarında yarışabilirsin.',
        actionLabel: '⚔️ Online Düelloda Test Et',
        actionType: 'open_duel'
      });
    }

    return list.slice(0, 4);
  }

  function buildDailyWorkout(ctx) {
    const done = new Set((ctx.ct.dailyWorkout && ctx.ct.dailyWorkout.completedSteps) || []);
    const imlali = ctx.cp.examFormat === 'imlali';

    // Step 2 dynamically adapts to user's #1 bottleneck
    let step2 = {
      id: 'focus',
      icon: '🎯',
      title: 'Türkçe Özel Harf & Akıcılık',
      meta: '1 Dk · ç, ğ, ı, ö, ş, ü yoğunluğu',
      actionType: 'special_drill'
    };
    if (ctx.avgAcc > 0 && ctx.avgAcc < 94) {
      step2 = {
        id: 'focus',
        icon: '🎯',
        title: 'Kontrollü %97 Doğruluk Turu',
        meta: '1 Dk · Hatasız ritim çalışması',
        actionType: 'accuracy_drill'
      };
    } else if (ctx.weakerHand) {
      const lbl = ctx.weakerHand === 'left' ? 'Sol El' : 'Sağ El';
      step2 = {
        id: 'focus',
        icon: '✋',
        title: `${lbl} Denge Egzersizi`,
        meta: `1 Dk · ${lbl} parmak hızlandırma`,
        actionType: ctx.weakerHand === 'left' ? 'left_hand_drill' : 'right_hand_drill'
      };
    }

    const pgmTitle = ctx.nextUnsolvedPgm
      ? `${ctx.nextUnsolvedPgm.code || 'PGM'}: ${ctx.nextUnsolvedPgm.title}`
      : '3 Dakika Resmi Sınav Metni';

    return [
      {
        id: 'warmup',
        icon: '🔥',
        title: 'Kişisel Isınma (Zayıf Tuş & Bigram)',
        meta: '1 Dk · Senin verine göre özel üretilir',
        actionType: 'bigram_drill',
        done: done.has('warmup')
      },
      Object.assign({}, step2, { done: done.has('focus') }),
      {
        id: 'exam3m',
        icon: '🏛️',
        title: `3 Dk Sınav: ${pgmTitle}`,
        meta: `3 Dk · ${imlali ? 'İmlalı' : 'İmlasız (PGM Formatı)'}`,
        actionType: 'pgm_exam',
        done: done.has('exam3m')
      },
      {
        id: 'pressure',
        icon: '⚔️',
        title: 'Sınav Stresi & Tempo Simülasyonu',
        meta: 'Online Düello veya Hakim Diktesi',
        actionType: 'pressure_play',
        done: done.has('pressure')
      }
    ];
  }

  // =======================
  // SVG VISUALIZATIONS
  // =======================
  function buildReadinessGaugeSvg(score) {
    const r = 52;
    const c = 2 * Math.PI * r;
    const offset = c - (Math.max(0, Math.min(100, score)) / 100) * c;
    const strokeCol = score >= 80 ? 'var(--success)' : score >= 55 ? 'var(--accent)' : 'var(--danger)';
    return `
      <svg viewBox="0 0 130 130" class="coach-gauge-svg">
        <circle cx="65" cy="65" r="${r}" fill="none" stroke="var(--bg-card-2)" stroke-width="11"/>
        <circle cx="65" cy="65" r="${r}" fill="none" stroke="${strokeCol}" stroke-width="11"
                stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
                transform="rotate(-90 65 65)"/>
        <text x="65" y="63" text-anchor="middle" fill="var(--text)" font-size="28" font-weight="900" font-family="var(--font-mono)">${score}</text>
        <text x="65" y="81" text-anchor="middle" fill="var(--text-muted)" font-size="9.5" font-weight="700" font-family="var(--font-sans)">HAZIRLIK / 100</text>
      </svg>
    `;
  }

  function buildRadarSvg(axes) {
    const labels = [
      { key: 'speedScore', name: 'Hız' },
      { key: 'accScore', name: 'Doğruluk' },
      { key: 'consistencyScore', name: 'İstikrar' },
      { key: 'enduranceScore', name: 'Dayanıklılık' },
      { key: 'specialScore', name: 'Özel Harf' }
    ];
    const cx = 135;
    const cy = 112;
    const maxR = 76;

    function pt(idx, frac) {
      const angle = (-Math.PI / 2) + (idx * (2 * Math.PI) / 5);
      return {
        x: cx + Math.cos(angle) * maxR * frac,
        y: cy + Math.sin(angle) * maxR * frac
      };
    }

    const rings = [0.33, 0.66, 1].map(f => {
      const pts = labels.map((_, i) => {
        const p = pt(i, f);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="var(--border-strong)" stroke-width="1"/>`;
    }).join('');

    const spokes = labels.map((_, i) => {
      const p = pt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`;
    }).join('');

    const dataPts = labels.map((l, i) => {
      const val = Math.max(8, axes[l.key] || 0) / 100;
      const p = pt(i, val);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

    const textEls = labels.map((l, i) => {
      const p = pt(i, 1.24);
      const val = axes[l.key] || 0;
      return `<text x="${p.x.toFixed(1)}" y="${(p.y + 3).toFixed(1)}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="700" font-family="var(--font-sans)">${l.name} (${val})</text>`;
    }).join('');

    return `
      <svg viewBox="0 0 270 225" class="coach-radar-svg">
        ${rings}
        ${spokes}
        <polygon points="${dataPts}" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round"/>
        ${labels.map((l, i) => {
          const val = Math.max(8, axes[l.key] || 0) / 100;
          const p = pt(i, val);
          return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="var(--accent)"/>`;
        }).join('')}
        ${textEls}
      </svg>
    `;
  }

  // =======================
  // ACTION DISPATCHER
  // =======================
  function executeCoachAction(actionType, workoutStepId, diag) {
    const p = KA.storage.getProfile();
    const cp = p.coachProfile;
    const imlali = cp.examFormat === 'imlali';

    if (actionType === 'diagnostic') {
      const diagText = (KA.archive && KA.archive.PGM_ARCHIVE[0]) || KA.texts.getRandomExamText('hukuk');
      KA.app.switchTab('practice');
      KA.practice.loadCoachAssignment({
        title: '🩺 60 Saniyelik Seviye Ölçüm Testi',
        subtitle: 'Normal sınav temponda yaz — hız, doğruluk, ritim, bigram ve el dengen ölçülecek.',
        textObj: diagText,
        durationSec: 60,
        imlali,
        isDiagnostic: true
      });
    } else if (actionType === 'bigram_drill') {
      const wKeys = diag.weakKeys.map(k => k.ch);
      const wBis = diag.weakBigrams.map(b => b.bi);
      const sKeys = diag.slowKeys.map(k => k.ch);
      const mergedKeys = [...new Set([...wKeys, ...sKeys])];
      const rawText = KA.texts.generateWeakKeyDrill(
        mergedKeys.length ? mergedKeys : ['ğ', 'ş', 'ç', 'ı', 'ö', 'ü'],
        wBis
      );
      KA.app.switchTab('practice');
      KA.practice.loadCoachAssignment({
        title: '⚡ Kişisel Zayıf Tuş & Bigram Isınması',
        subtitle: wBis.length ? `Odak geçişler: ${wBis.slice(0, 4).join(' · ')}` : 'Türkçe özel harfler ve akıcılık ısınması',
        rawText,
        durationSec: 60,
        imlali: false,
        workoutStepId
      });
    } else if (actionType === 'special_drill') {
      const rawText = KA.texts.generateSpecialCharsDrill();
      KA.app.switchTab('practice');
      KA.practice.loadCoachAssignment({
        title: '🔤 Türkçe Özel Harf Hassasiyet Egzersizi',
        subtitle: 'ç, ğ, ı, ö, ş, ü yoğunluklu resmi kelime geçişleri',
        rawText,
        durationSec: 60,
        imlali: false,
        workoutStepId
      });
    } else if (actionType === 'accuracy_drill') {
      const txt = KA.texts.getRandomExamText('edebiyat');
      KA.app.switchTab('practice');
      KA.practice.loadCoachAssignment({
        title: '🎯 Kontrollü %97+ Doğruluk Turu',
        subtitle: 'Hızı zorlama — her kelimeyi tek seferde hatasız yazmaya odaklan!',
        textObj: txt,
        durationSec: 60,
        imlali,
        workoutStepId
      });
    } else if (actionType === 'left_hand_drill' || actionType === 'right_hand_drill') {
      const hand = actionType === 'left_hand_drill' ? 'left' : 'right';
      const layout = p.preferredLayout || 'F';
      const rawText = KA.texts.generateHandDrill(hand, layout);
      KA.app.switchTab('practice');
      KA.practice.loadCoachAssignment({
        title: `✋ ${hand === 'left' ? 'Sol El' : 'Sağ El'} Denge Egzersizi (${layout} Klavye)`,
        subtitle: `${hand === 'left' ? 'Sol el' : 'Sağ el'} ağırlıklı Türkçe kelime tekrarları`,
        rawText,
        durationSec: 60,
        imlali: false,
        workoutStepId
      });
    } else if (actionType === 'endurance_drill') {
      const txt = diag.nextUnsolvedPgm || KA.texts.getRandomExamText('hukuk');
      KA.app.switchTab('practice');
      KA.practice.loadCoachAssignment({
        title: '🏃 5 Dakikalık Dayanıklılık Maratonu',
        subtitle: 'Sabit, yorulmayan ritimle 5 dakika boyunca tempoyu koru!',
        textObj: txt,
        durationSec: 300,
        imlali,
        workoutStepId
      });
    } else if (actionType === 'pgm_exam') {
      const txt = diag.nextUnsolvedPgm || KA.texts.getRandomExamText('hukuk');
      KA.app.switchTab('practice');
      KA.practice.loadCoachAssignment({
        title: `🏛️ 3 Dk PGM Sınavı — ${txt.code || 'PGM'}: ${txt.title}`,
        subtitle: `Hedef: ${cp.targetWords3Min} kelime · 2026 Yönetmeliği (90 net · ≤%25 hata · maks 21 atlama)`,
        textObj: txt,
        durationSec: 180,
        imlali,
        workoutStepId
      });
    } else if (actionType === 'pressure_play' || actionType === 'open_duel') {
      if (workoutStepId) KA.storage.completeWorkoutStep(workoutStepId);
      KA.app.switchTab('duel');
    } else if (actionType === 'open_games') {
      KA.app.switchTab('games');
    }
  }

  // =======================
  // MAIN RENDER
  // =======================
  function render() {
    if (!state.root) return;
    const p = KA.storage.getProfile();
    const cp = p.coachProfile;
    const ct = p.coachTelemetry;
    const diag = computeDiagnostics();
    const showSetup = !cp.onboarded || state.editingProfile;

    const doneStepsCount = diag.workout.filter(w => w.done).length;
    const workoutPct = Math.round((doneStepsCount / diag.workout.length) * 100);

    const gapWords = Math.max(0, diag.target3 - diag.avg3Min);
    const estDays = gapWords === 0 ? 0 : Math.max(5, Math.round((gapWords / Math.max(0.8, (cp.dailyMinutes / 20))) * 1.4));

    state.root.innerHTML = `
      <div class="coach-layout">
        <!-- Top Header -->
        <div class="coach-top-bar">
          <div>
            <h2>🧠 Kişisel Zabıt Katibi Koçun</h2>
            <p>Yazım ritmini, harf geçişlerini ve 3 dakikalık dayanıklılığını ölçen kişiye özel performans merkezi.</p>
          </div>
          <div class="coach-top-actions">
            <button class="btn-primary btn-sm" id="coach-run-diag">🩺 ${ct.diagnosticDone ? 'Seviyeyi Yeniden Ölç (60sn)' : '60sn Seviye Ölçüm Testi'}</button>
            <button class="btn-secondary btn-sm" id="coach-toggle-setup">⚙️ Hedef & Profil</button>
          </div>
        </div>

        <!-- Goal & Profile Calibration Panel -->
        <div class="coach-setup-card ${showSetup ? '' : 'hidden'}" id="coach-setup-card">
          <div class="csc-head">
            <div>
              <h3>🧭 Seni Tanıyalım — Kişisel Sınav Hedefini Ayarla</h3>
              <p>Koçun günlük egzersizlerini, zorluk seviyeni ve sınav hazırlık endeksini bu hedeflere göre kalibre eder.</p>
            </div>
            ${cp.onboarded ? '<button class="btn-ghost btn-xs" id="csc-close">Kapat</button>' : ''}
          </div>
          <div class="csc-grid">
            <div class="csc-field">
              <label>Klavye Düzenin</label>
              <div class="pill-group" data-cf="preferredLayout">
                <button class="pill-btn ${(p.preferredLayout || 'F') === 'F' ? 'active' : ''}" data-v="F">Türkçe F Klavye</button>
                <button class="pill-btn ${p.preferredLayout === 'Q' ? 'active' : ''}" data-v="Q">Türkçe Q Klavye</button>
              </div>
            </div>
            <div class="csc-field">
              <label>3 Dakika Kelime Hedefin</label>
              <div class="pill-group" data-cf="targetWords3Min">
                <button class="pill-btn ${cp.targetWords3Min === 90 ? 'active' : ''}" data-v="90">90+ Baraj</button>
                <button class="pill-btn ${cp.targetWords3Min === 130 ? 'active' : ''}" data-v="130">130+ Güçlü</button>
                <button class="pill-btn ${cp.targetWords3Min === 170 ? 'active' : ''}" data-v="170">170+ Derece</button>
                <button class="pill-btn ${cp.targetWords3Min === 210 ? 'active' : ''}" data-v="210">210+ Efsane</button>
              </div>
            </div>
            <div class="csc-field">
              <label>Sınav Yazım Formatın</label>
              <div class="pill-group" data-cf="examFormat">
                <button class="pill-btn ${cp.examFormat === 'imlasiz' ? 'active' : ''}" data-v="imlasiz">İmlasız (PGM Güncel)</button>
                <button class="pill-btn ${cp.examFormat === 'imlali' ? 'active' : ''}" data-v="imlali">İmlalı (Noktalama Dahil)</button>
              </div>
            </div>
            <div class="csc-field">
              <label>Günlük Çalışma Süresi</label>
              <div class="pill-group" data-cf="dailyMinutes">
                <button class="pill-btn ${cp.dailyMinutes === 15 ? 'active' : ''}" data-v="15">15 Dk</button>
                <button class="pill-btn ${cp.dailyMinutes === 30 ? 'active' : ''}" data-v="30">30 Dk</button>
                <button class="pill-btn ${cp.dailyMinutes === 45 ? 'active' : ''}" data-v="45">45 Dk</button>
                <button class="pill-btn ${cp.dailyMinutes === 60 ? 'active' : ''}" data-v="60">60+ Dk</button>
              </div>
            </div>
          </div>
          <div class="csc-footer">
            <button class="btn-primary" id="csc-save">✓ Profili Kaydet & Programımı Oluştur</button>
            ${!ct.diagnosticDone ? '<button class="btn-secondary" id="csc-save-and-diag">✓ Kaydet ve 60sn Tanı Testine Başla →</button>' : ''}
          </div>
        </div>

        <!-- Executive Hero: Readiness Gauge + 5-Axis Radar + Summary -->
        <div class="coach-hero-grid">
          <div class="coach-card coach-readiness-card">
            <div class="crc-main">
              ${buildReadinessGaugeSvg(diag.readiness)}
              <div class="crc-info">
                <span class="crc-tag">SINAV HAZIRLIK ENDEKSİ · HEDEF ${diag.target3} KELİME / 3 DK</span>
                <h3>${!diag.hasData
                  ? 'İlk Ölçüm Bekleniyor'
                  : diag.readiness >= 82
                    ? 'Sınava Hazır — Derece Seviyesindesin!'
                    : diag.readiness >= 60
                      ? 'İyi İlerliyorsun — Hedefe Yaklaştın'
                      : 'Temel İnşa Aşaması — Hızlı Gelişim Fırsatı'}</h3>
                <p>${!diag.hasData
                  ? 'Henüz veri toplanmadı. 60 saniyelik Seviye Ölçüm Testini veya herhangi bir çalışma oturumunu tamamladığında tüm grafikler canlı olarak dolacak.'
                  : gapWords === 0
                    ? `Son oturum ortalaman <strong>${diag.avg3Min} kelime/3dk</strong> (%${diag.avgAcc} doğruluk). Hedefin olan ${diag.target3} kelimeyi aşmış durumdasın!`
                    : `Son oturum ortalaman <strong>${diag.avg3Min} kelime/3dk</strong> (${diag.avgWpm} KPM, %${diag.avgAcc} doğruluk). <strong>${diag.target3} kelime</strong> hedefine <strong>${gapWords} kelime</strong> kaldı (günde ${cp.dailyMinutes} dk ile tahmini ~${estDays} gün).`}</p>
                <div class="crc-chips mono">
                  <span>📚 PGM Arşivi: <strong>${diag.pgmDoneCount}/${diag.pgmTotal}</strong></span>
                  <span>🎯 Format: <strong>${cp.examFormat === 'imlali' ? 'İmlalı' : 'İmlasız'}</strong></span>
                  ${diag.trend3Min !== null ? `<span class="${diag.trend3Min >= 0 ? 'success' : 'danger'}">📈 Trend: <strong>${diag.trend3Min >= 0 ? '+' : ''}${diag.trend3Min} kel/3dk</strong></span>` : ''}
                </div>
              </div>
            </div>
          </div>

          <div class="coach-card coach-radar-card">
            <div class="cc-head">
              <h4>5 Boyutlu Yetkinlik Radarı</h4>
              <span class="mono">${p.preferredLayout || 'F'} Klavye</span>
            </div>
            ${buildRadarSvg(diag.axes)}
          </div>
        </div>

        <!-- Daily 4-Step Personalized Training Plan -->
        <div class="coach-card coach-workout-card">
          <div class="cw-head">
            <div>
              <h3>📅 Bugünkü Kişiye Özel Antrenman Programın</h3>
              <p>Senin verilerine göre her gün yeniden oluşturulan 4 adımlık profesyonel rutin (${doneStepsCount}/4 tamamlandı · Hepsini bitir: <strong>+100 Bonus XP</strong>)</p>
            </div>
            <div class="cw-prog-pill mono">%${workoutPct}</div>
          </div>
          <div class="ls-progress-track" style="margin-bottom:14px">
            <div class="ls-progress-fill" style="width:${workoutPct}%"></div>
          </div>
          <div class="cw-steps-grid">
            ${diag.workout.map((st, idx) => `
              <div class="cw-step ${st.done ? 'done' : ''}">
                <div class="cws-top">
                  <span class="cws-num mono">ADIM ${idx + 1}</span>
                  <span class="cws-state">${st.done ? '✓ Tamamlandı' : st.icon}</span>
                </div>
                <h4>${st.title}</h4>
                <small>${st.meta}</small>
                <button class="${st.done ? 'btn-ghost' : 'btn-primary'} btn-sm full-w" data-cw-act="${st.actionType}" data-cw-id="${st.id}">
                  ${st.done ? '↺ Tekrar Çalış' : '▶ Başlat'}
                </button>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Prescriptions + Deep Biometrics -->
        <div class="coach-two-col">
          <!-- Adaptive Prescriptions -->
          <div class="coach-card">
            <div class="cc-head">
              <h3>📋 Koç Teşhisleri & Eylem Reçetesi</h3>
              <span class="muted-sm">Gerçek tuş verine dayalı</span>
            </div>
            <div class="presc-list">
              ${diag.prescriptions.map(pr => `
                <div class="presc-item presc-${pr.level}">
                  <div class="pi-top">
                    <span class="pi-badge">${pr.badge}</span>
                  </div>
                  <h4>${pr.title}</h4>
                  <p>${pr.text}</p>
                  <button class="btn-secondary btn-xs" data-pr-act="${pr.actionType}">${pr.actionLabel}</button>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Deep Diagnostics (Hand Balance, Slowest Keys, Weak Bigrams) -->
          <div class="coach-card">
            <div class="cc-head">
              <h3>🔬 Biyometrik Yazım Analizi</h3>
              <span class="muted-sm">Milisaniye & Geçiş Ölçümü</span>
            </div>

            <!-- Hand Balance -->
            <div class="bio-section">
              <div class="bio-label">
                <span>✋ Sol El vs Sağ El İsabet Dengesi</span>
                <strong class="mono">${diag.leftAcc !== null ? `Sol %${diag.leftAcc}` : 'Sol —'} · ${diag.rightAcc !== null ? `Sağ %${diag.rightAcc}` : 'Sağ —'}</strong>
              </div>
              <div class="hand-bar-grid">
                <div class="hb-col">
                  <div class="hb-track"><div class="hb-fill hb-left" style="width:${diag.leftAcc || 50}%"></div></div>
                </div>
                <div class="hb-col">
                  <div class="hb-track"><div class="hb-fill hb-right" style="width:${diag.rightAcc || 50}%"></div></div>
                </div>
              </div>
            </div>

            <!-- Slowest Keys -->
            <div class="bio-section">
              <div class="bio-label">
                <span>⏱️ Tepki Süresi En Yavaş Tuşların</span>
                <small>Ortalama tuş gecikmesi (ms)</small>
              </div>
              ${diag.slowKeys.length > 0 ? `
                <div class="bio-chips">
                  ${diag.slowKeys.map(k => `<span class="bio-chip"><kbd>${k.ch}</kbd> <strong class="mono">${k.avgMs}ms</strong></span>`).join('')}
                </div>
              ` : '<p class="muted-note">En az bir çalışma seansı tamamlandığında tuş hızı (ms) analizin burada oluşur.</p>'}
            </div>

            <!-- Weakest Bigrams -->
            <div class="bio-section">
              <div class="bio-label">
                <span>🔗 Zorlandığın 2’li Harf Geçişleri (Bigram)</span>
                ${diag.weakBigrams.length > 0 ? '<button class="btn-ghost btn-xs" id="coach-drill-bigrams">⚡ Çalış</button>' : ''}
              </div>
              ${diag.weakBigrams.length > 0 ? `
                <div class="bio-chips">
                  ${diag.weakBigrams.map(b => `<span class="bio-chip bio-bi"><kbd>${b.bi[0]}→${b.bi[1]}</kbd> <strong class="mono">${b.avgMs}ms</strong> ${b.errPct > 0 ? `<small class="danger">%${b.errPct} hata</small>` : ''}</span>`).join('')}
                </div>
              ` : '<p class="muted-note">Harf geçişi (bigram) gecikmeleri yazdıkça otomatik ölçülür.</p>'}
            </div>

            <!-- Archive Shortcut -->
            <div class="bio-archive-cta">
              <div>
                <strong>📚 PGM Sınav Metni Arşivi (${diag.pgmDoneCount}/${diag.pgmTotal} Çözüldü)</strong>
                <small>Sıradaki metin: ${diag.nextUnsolvedPgm ? diag.nextUnsolvedPgm.title : ''}</small>
              </div>
              <button class="btn-primary btn-xs" id="coach-next-pgm">Çöz →</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Bind Setup Panel
    const draft = {
      preferredLayout: p.preferredLayout || 'F',
      targetWords3Min: cp.targetWords3Min || 130,
      examFormat: cp.examFormat || 'imlasiz',
      dailyMinutes: cp.dailyMinutes || 30
    };

    state.root.querySelectorAll('#coach-setup-card .pill-group').forEach(grp => {
      const field = grp.dataset.cf;
      grp.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;
        grp.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const val = btn.dataset.v;
        draft[field] = (field === 'targetWords3Min' || field === 'dailyMinutes') ? parseInt(val, 10) : val;
      });
    });

    const saveDraft = () => {
      KA.storage.saveCoachProfile(Object.assign({}, draft, { onboarded: true }));
      state.editingProfile = false;
      KA.app.showToast('🧠', 'Koç Profilin Güncellendi!', `Hedef: ${draft.targetWords3Min} kel/3dk · ${draft.preferredLayout} Klavye`);
      render();
    };

    state.root.querySelector('#csc-save').addEventListener('click', saveDraft);
    const saveDiagBtn = state.root.querySelector('#csc-save-and-diag');
    if (saveDiagBtn) {
      saveDiagBtn.addEventListener('click', () => {
        saveDraft();
        executeCoachAction('diagnostic', null, computeDiagnostics());
      });
    }
    const closeSetupBtn = state.root.querySelector('#csc-close');
    if (closeSetupBtn) {
      closeSetupBtn.addEventListener('click', () => {
        state.editingProfile = false;
        render();
      });
    }

    state.root.querySelector('#coach-toggle-setup').addEventListener('click', () => {
      state.editingProfile = !state.editingProfile;
      render();
    });

    state.root.querySelector('#coach-run-diag').addEventListener('click', () => {
      executeCoachAction('diagnostic', null, diag);
    });

    // Workout steps
    state.root.querySelectorAll('[data-cw-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        executeCoachAction(btn.dataset.cwAct, btn.dataset.cwId, diag);
      });
    });

    // Prescriptions
    state.root.querySelectorAll('[data-pr-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        executeCoachAction(btn.dataset.prAct, null, diag);
      });
    });

    const biBtn = state.root.querySelector('#coach-drill-bigrams');
    if (biBtn) biBtn.addEventListener('click', () => executeCoachAction('bigram_drill', null, diag));

    state.root.querySelector('#coach-next-pgm').addEventListener('click', () => {
      executeCoachAction('pgm_exam', 'exam3m', diag);
    });
  }

  window.KA.coach = {
    init,
    onTabActivate,
    render
  };
})();
