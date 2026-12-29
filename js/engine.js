(function () {
  window.KA = window.KA || {};

  const state = {
    durationSec: 180,          // 60 | 180 | 300 | 0 (until end)
    examStyle: 'strict',       // 'strict' (Gerçek Sınav - saf kör takip) | 'assisted' (Takip İzi)
    imlali: false,             // Official PGM exam default: lowercase & no punctuation (İmlasız)
    category: 'hukuk',
    customText: '',
    currentTextObj: null,
    sourceWords: [],
    sourceNorm: [],
    sourceSpans: [],
    lastEstIdx: 0,
    lastTrackedCommitted: 0,
    lastTrackedCur: -1,
    lastTrackedStyle: '',
    lastOkLive: 0,
    lastErrLive: 0,
    fontSizeRem: 1.24,

    running: false,
    finished: false,
    startTime: 0,
    elapsedSec: 0,
    timerId: null,
    hideTimer: false,

    // Live psychomotor telemetry (feeds Personal Coach & Heatmap)
    totalKeystrokes: 0,
    backspaceCount: 0,
    lastKeyTs: 0,
    prevTypedChar: '',
    intervals: [],
    keyLatency: {},
    bigramStats: {},
    handStats: { leftHits: 0, leftMisses: 0, rightHits: 0, rightMisses: 0 },
    wpmSamples: [],
    lastSampleSec: 0,

    // Coach & Archive UI state
    coachAssignment: null,
    archiveFilter: 'all',
    archiveSearch: '',
    guideController: null,
    runSeq: 0,
    suppressRoutePush: false,
    dom: {}
  };

  function init(root) {
    state.dom.root = root;
    state.suppressRoutePush = true;
    const p = KA.storage.getProfile();
    if (p && p.coachProfile && p.coachProfile.examFormat === 'imlali') {
      state.imlali = true;
    }
    renderShell();
    bindEvents();
    loadNewText();
    state.suppressRoutePush = false;
  }

  // ======================================================
  // OFFICIAL ADALET BAKANLIĞI GRADING & ALIGNMENT ENGINE
  // ======================================================
  function normWord(w, imlali) {
    return imlali ? w : KA.texts.toTurkishLower(w);
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const al = a.length;
    const bl = b.length;
    if (al === 0) return bl;
    if (bl === 0) return al;
    const prev = new Array(bl + 1);
    const curr = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) prev[j] = j;
    for (let i = 1; i <= al; i++) {
      curr[0] = i;
      for (let j = 1; j <= bl; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= bl; j++) prev[j] = curr[j];
    }
    return prev[bl];
  }

  function isAdjacentTransposition(a, b) {
    if (a.length !== b.length || a.length < 2) return false;
    const diffs = [];
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) diffs.push(i);
    }
    return diffs.length === 2 &&
      diffs[1] === diffs[0] + 1 &&
      a[diffs[0]] === b[diffs[1]] &&
      a[diffs[1]] === b[diffs[0]];
  }

  function isSubsequence(shorter, longer) {
    let i = 0;
    for (let j = 0; j < longer.length && i < shorter.length; j++) {
      if (shorter[i] === longer[j]) i++;
    }
    return i === shorter.length;
  }

  // 2027 Official Adalet Bakanlığı Memur Sınav, Atama ve Nakil Yönetmeliği Thresholds
  const OFFICIAL_RULES_2027 = {
    BARAJ_WORDS_3MIN: 90,
    MAX_ERROR_RATIO_PCT: 25,   // Güncel yönetmelik: >%25 yanlış oranı = anlam bütünlüğü bozuldu (başarısız)
    MAX_SKIPPED_WORDS: 21      // Güncel yönetmelik: 22 ve üzeri kelime atlama = anlam bütünlüğü bozuldu (başarısız)
  };

  function classifyWordError(typed, expected, imlali) {
    if (typed === expected) return 'ok';
    // In 2027 PGM punctuation-free/digit-free mode, adding stray digits or punctuation = Karışık Hata
    if (!imlali && /[^a-zçğıöşü]/.test(typed)) return 'mixed_error';
    if (isAdjacentTransposition(typed, expected)) return 'transposition';
    if (typed.length < expected.length && (isSubsequence(typed, expected) || levenshtein(typed, expected) <= 2)) {
      return 'missing_char';
    }
    if (typed.length > expected.length && (isSubsequence(expected, typed) || levenshtein(typed, expected) <= 2)) {
      return 'extra_char';
    }
    return 'char_typo';
  }

  function extractKeyStatsFromPair(expected, typed, keyMap, handStats, layout) {
    const expL = KA.texts.toTurkishLower(expected || '');
    const typL = KA.texts.toTurkishLower(typed || '');
    const maxL = Math.max(expL.length, typL.length);
    for (let i = 0; i < maxL; i++) {
      const ec = expL[i];
      if (!ec) continue;
      const ok = typL[i] === ec;
      if (!keyMap[ec]) keyMap[ec] = { hits: 0, misses: 0 };
      if (ok) keyMap[ec].hits += 1;
      else keyMap[ec].misses += 1;

      const info = KA.keyboards.lookupChar(ec, layout);
      if (info && info.key && info.key.f) {
        const f = info.key.f;
        const isL = f === 'LP' || f === 'LR' || f === 'LM' || f === 'LI';
        const isR = f === 'RI' || f === 'RM' || f === 'RR' || f === 'RP';
        if (isL) {
          if (ok) handStats.leftHits += 1;
          else handStats.leftMisses += 1;
        } else if (isR) {
          if (ok) handStats.rightHits += 1;
          else handStats.rightMisses += 1;
        }
      }
    }
  }

  function measureSourceLineMap() {
    const lineMap = [];
    if (!state.dom.sourceBox) return lineMap;
    const spans = state.dom.sourceBox.querySelectorAll('.es-w');
    let lineIdx = 0;
    let lastTop = null;
    spans.forEach((sp, i) => {
      const top = sp.offsetTop;
      if (lastTop !== null && Math.abs(top - lastTop) > 8) {
        lineIdx += 1;
      }
      lastTop = top;
      lineMap[i] = lineIdx;
    });
    return lineMap;
  }

  function evaluateOfficialExam(rawTyped, sourceWords, imlali, endedByTimer, lineMap) {
    const trimmedStart = (rawTyped || '').replace(/^\s+/, '');
    const endsWithSpace = /\s$/.test(rawTyped || '');

    // 1. Extra spaces between words (official rule: >1 space = error per extra space)
    const strippedEnd = trimmedStart.replace(/\s+$/, '');
    let extraSpaces = 0;
    const multiSpaceMatches = strippedEnd.match(/ {2,}/g);
    if (multiSpaceMatches) {
      multiSpaceMatches.forEach(m => { extraSpaces += (m.length - 1); });
    }

    const allTokens = strippedEnd ? strippedEnd.split(/\s+/).filter(Boolean) : [];
    let holdLastToken = null;
    let tokensToAlign = allTokens;

    // Official rule: When timer ends mid-word (no trailing space), check unfinished last word separately
    if (endedByTimer && !endsWithSpace && allTokens.length > 0) {
      holdLastToken = allTokens[allTokens.length - 1];
      tokensToAlign = allTokens.slice(0, -1);
    }

    const srcNorm = sourceWords.map(w => normWord(w, imlali));
    const typNorm = tokensToAlign.map(w => normWord(w, imlali));

    const items = []; // alignment records
    let i = 0;
    let j = 0;

    while (j < typNorm.length && i < srcNorm.length) {
      const tw = typNorm[j];
      const sw = srcNorm[i];

      // A. Exact match
      if (tw === sw) {
        items.push({ kind: 'ok', expected: sourceWords[i], typed: tokensToAlign[j], srcIdx: i });
        i += 1;
        j += 1;
        continue;
      }

      // B. Merged 2 words (e.g. "adaletbakanlığı" for "adalet bakanlığı") -> 1 error
      if (i + 1 < srcNorm.length) {
        const mergedTarget = sw + srcNorm[i + 1];
        if (tw === mergedTarget || (tw.length >= mergedTarget.length - 2 && levenshtein(tw, mergedTarget) <= 2)) {
          items.push({
            kind: 'merged',
            expected: `${sourceWords[i]} ${sourceWords[i + 1]}`,
            typed: tokensToAlign[j],
            srcIdx: i,
            srcSpan: 2
          });
          i += 2;
          j += 1;
          continue;
        }
      }

      // C. Split 1 word into 2 or 3 tokens
      // Official rule: Clean split of correct word = 1 error; corrupt split = error per broken part!
      if (j + 1 < typNorm.length) {
        const joined2 = tw + typNorm[j + 1];
        if (joined2 === sw) {
          items.push({
            kind: 'split',
            cost: 1,
            expected: sourceWords[i],
            typed: `${tokensToAlign[j]} ${tokensToAlign[j + 1]}`,
            srcIdx: i
          });
          i += 1;
          j += 2;
          continue;
        } else if (sw.length >= 5 && joined2.length >= sw.length - 1 && joined2.length <= sw.length + 1 && levenshtein(joined2, sw) === 1 && levenshtein(tw, sw) > 2) {
          items.push({
            kind: 'split',
            cost: 2,
            expected: sourceWords[i],
            typed: `${tokensToAlign[j]} ${tokensToAlign[j + 1]}`,
            srcIdx: i
          });
          i += 1;
          j += 2;
          continue;
        }
      }
      if (j + 2 < typNorm.length && (tw + typNorm[j + 1] + typNorm[j + 2]) === sw) {
        items.push({
          kind: 'split',
          cost: 1,
          expected: sourceWords[i],
          typed: `${tokensToAlign[j]} ${tokensToAlign[j + 1]} ${tokensToAlign[j + 2]}`,
          srcIdx: i
        });
        i += 1;
        j += 3;
        continue;
      }

      // D. Lookahead for Skipped Word(s) or Skipped Line(s) (up to 42 words ahead)
      let foundSkipK = -1;
      const maxSkipLook = Math.min(42, srcNorm.length - i - 1);
      for (let k = 1; k <= maxSkipLook; k++) {
        if (tw === srcNorm[i + k]) {
          const nextConfirms = (j + 1 < typNorm.length && i + k + 1 < srcNorm.length && typNorm[j + 1] === srcNorm[i + k + 1]);
          const singleSkipLikely = (k === 1 && tw.length >= 4 && levenshtein(tw, sw) > 2);
          const endTokenMatch = (j === typNorm.length - 1 && k <= 2 && levenshtein(tw, sw) > 2);
          if (nextConfirms || singleSkipLikely || endTokenMatch) {
            foundSkipK = k;
            break;
          }
        }
      }
      if (foundSkipK > 0) {
        for (let s = 0; s < foundSkipK; s++) {
          items.push({ kind: 'skipped', expected: sourceWords[i + s], typed: '', srcIdx: i + s });
        }
        i += foundSkipK;
        continue;
      }

      // E. Lookahead for Extra Inserted / Repeated Word in typed stream (up to 3 tokens)
      let foundExtraM = -1;
      for (let m = 1; m <= 3 && j + m < typNorm.length; m++) {
        if (typNorm[j + m] === sw) {
          const nextConfirms = (j + m + 1 < typNorm.length && i + 1 < srcNorm.length && typNorm[j + m + 1] === srcNorm[i + 1]);
          if (nextConfirms || m === 1) {
            foundExtraM = m;
            break;
          }
        }
      }
      if (foundExtraM > 0) {
        for (let e = 0; e < foundExtraM; e++) {
          items.push({ kind: 'extra_word', expected: '', typed: tokensToAlign[j + e], srcIdx: i });
        }
        j += foundExtraM;
        continue;
      }

      // F. Standard 1-to-1 Word Error
      const errType = classifyWordError(tw, sw, imlali);
      items.push({ kind: errType, expected: sourceWords[i], typed: tokensToAlign[j], srcIdx: i });
      i += 1;
      j += 1;
    }

    // Any remaining extra typed words after source text ended
    while (j < typNorm.length) {
      items.push({ kind: 'mixed_error', expected: '', typed: tokensToAlign[j], srcIdx: i });
      j += 1;
    }

    // Handle held unfinished last word per Official Adalet Bakanlığı Rule
    let unfinishedIgnored = null;
    if (holdLastToken !== null) {
      const lastNorm = normWord(holdLastToken, imlali);
      const nextExp = i < srcNorm.length ? srcNorm[i] : null;
      if (nextExp && lastNorm === nextExp) {
        items.push({ kind: 'ok', expected: sourceWords[i], typed: holdLastToken, srcIdx: i });
        i += 1;
      } else if (nextExp && nextExp.startsWith(lastNorm)) {
        unfinishedIgnored = { typed: holdLastToken, expected: sourceWords[i] };
      } else if (nextExp) {
        items.push({ kind: classifyWordError(lastNorm, nextExp, imlali), expected: sourceWords[i], typed: holdLastToken, srcIdx: i });
        i += 1;
      } else {
        items.push({ kind: 'mixed_error', expected: '', typed: holdLastToken, srcIdx: i });
      }
    }

    // Summarize official counts & 8 Official BİGM Onparmak Error Categories
    const breakdown = {
      ok: 0,
      char_typo: 0,
      missing_char: 0,
      extra_char: 0,
      transposition: 0,
      merged: 0,
      split: 0,
      mixed_error: 0,   // Karışık hata (metin dışı noktalama/rakam/fazla veya tekrar kelime)
      extra_space: extraSpaces,
      skipped: 0
    };

    const keyMap = {};
    const prof = KA.storage.getProfile();
    const layout = prof.virtualKeyboard === 'Q' ? 'Q' : prof.virtualKeyboard === 'F' ? 'F' : (prof.preferredLayout || 'F');
    const handStats = { leftHits: 0, leftMisses: 0, rightHits: 0, rightMisses: 0 };

    const srcStatus = {};
    let maxReachedSrcIdx = -1;

    items.forEach(it => {
      const bucket = it.kind === 'extra_word' ? 'mixed_error' : it.kind;
      const weight = it.cost || 1;
      if (breakdown[bucket] !== undefined) breakdown[bucket] += weight;
      if (it.kind === 'skipped') {
        srcStatus[it.srcIdx] = 'skipped';
      } else if (it.kind !== 'extra_word' && !(it.kind === 'mixed_error' && !it.expected)) {
        srcStatus[it.srcIdx] = 'typed';
        if (it.srcSpan === 2) srcStatus[it.srcIdx + 1] = 'typed';
        if (it.srcIdx > maxReachedSrcIdx) maxReachedSrcIdx = it.srcIdx;
      }

      if (it.expected && it.kind !== 'skipped') {
        extractKeyStatsFromPair(it.expected, it.typed, keyMap, handStats, layout);
      }
    });

    // Compute visual skipped lines (informative integrity metric)
    let skippedLines = 0;
    if (lineMap && lineMap.length > 0 && maxReachedSrcIdx > 0) {
      const lineWords = {};
      for (let idx = 0; idx <= maxReachedSrcIdx; idx++) {
        const ln = lineMap[idx];
        if (ln === undefined) continue;
        if (!lineWords[ln]) lineWords[ln] = { total: 0, skipped: 0 };
        lineWords[ln].total += 1;
        if (srcStatus[idx] === 'skipped') lineWords[ln].skipped += 1;
      }
      for (const ln in lineWords) {
        if (lineWords[ln].total >= 4 && lineWords[ln].skipped === lineWords[ln].total) {
          skippedLines += 1;
        }
      }
    }

    const correctWords = breakdown.ok;
    const wrongWords =
      breakdown.char_typo +
      breakdown.missing_char +
      breakdown.extra_char +
      breakdown.transposition +
      breakdown.merged +
      breakdown.split +
      breakdown.mixed_error +
      breakdown.extra_space;
    const totalEvaluatedWords = correctWords + wrongWords;
    const errorRatioExact = totalEvaluatedWords > 0 ? (wrongWords / totalEvaluatedWords) * 100 : 0;
    const errorRatio = Number(errorRatioExact.toFixed(1));
    const accuracy = totalEvaluatedWords > 0 ? Math.round((correctWords / totalEvaluatedWords) * 100) : 100;

    return {
      items,
      breakdown,
      correctWords,
      wrongWords,
      totalEvaluatedWords,
      skippedWords: breakdown.skipped,
      skippedLines,
      errorRatioExact,
      errorRatio,
      accuracy,
      unfinishedIgnored,
      keyMap,
      handStats,
      maxReachedSrcIdx
    };
  }

  // ======================================================
  // RENDER SHELL (AUTHENTIC TWO-BOX OFFICIAL EXAM UI)
  // ======================================================
  function renderShell() {
    const root = state.dom.root;
    const profile = KA.storage.getProfile();
    const totalArchive = (KA.archive && KA.archive.getAllArchiveTexts) ? KA.archive.getAllArchiveTexts().length : 46;
    const dwSteps = (profile.coachTelemetry && profile.coachTelemetry.dailyWorkout && profile.coachTelemetry.dailyWorkout.completedSteps) || [];

    root.innerHTML = `
      <div class="practice-layout" id="prac-layout">
        <!-- Streamlined Single-Row Floating Control Pill Bar -->
        <div class="control-bar zen-dim" id="prac-controls">
          <div class="pill-group" data-group="duration">
            <button class="pill-btn ${state.durationSec === 60 ? 'active' : ''}" data-val="60">1 Dk</button>
            <button class="pill-btn ${state.durationSec === 180 ? 'active' : ''}" data-val="180">3 Dk Sınav</button>
            <button class="pill-btn ${state.durationSec === 300 ? 'active' : ''}" data-val="300">5 Dk</button>
          </div>
          <div class="bar-sep"></div>
          <div class="pill-group" data-group="examStyle">
            <button class="pill-btn ${state.examStyle === 'strict' ? 'active' : ''}" data-val="strict" title="Gerçek Adalet Bakanlığı sınavı: renkli ipucu yok, saf göz takibi">🏛️ Gerçek Sınav</button>
            <button class="pill-btn ${state.examStyle === 'assisted' ? 'active' : ''}" data-val="assisted" title="Çalışma modu: üst metinde bulunduğun kelime izi gösterilir">👁️ Takip İzi</button>
          </div>
          <div class="bar-sep"></div>
          <div class="pill-group" data-group="imla">
            <button class="pill-btn ${!state.imlali ? 'active' : ''}" data-val="0" title="Güncel PGM sınav standardı: küçük harf ve noktalama işaretsiz">İmlasız</button>
            <button class="pill-btn ${state.imlali ? 'active' : ''}" data-val="1">İmlalı</button>
          </div>
          <div class="bar-sep"></div>
          <div class="pill-group" data-group="vkb">
            <button class="pill-btn ${profile.virtualKeyboard === 'system' ? 'active' : ''}" data-val="system">Sistem</button>
            <button class="pill-btn ${profile.virtualKeyboard === 'F' ? 'active' : ''}" data-val="F" title="Fiziksel Q klavyeyi anında Türkçe F Klavyeye dönüştür">Sanal F</button>
            <button class="pill-btn ${profile.virtualKeyboard === 'Q' ? 'active' : ''}" data-val="Q">Sanal Q</button>
          </div>
          <div class="bar-sep"></div>
          <button class="pill-toggle" id="prac-archive-toggle" title="46+ PGM Sınav Metni Arşivini Aç">
            📚 Arşiv <span class="pill-count mono" id="prac-archive-badge">${totalArchive}</span>
          </button>
          <button class="pill-toggle" id="prac-custom-toggle" title="Kendi metnini yapıştır">
            ✎ Özel
          </button>
          <button class="pill-toggle ${profile.showGuideInPractice ? 'active' : ''}" id="prac-guide-toggle" title="Ekranda canlı parmak rehberi göster">
            ⌨️ Rehber
          </button>
        </div>

        <!-- Coach Mission Active Banner -->
        <div class="coach-mission-banner hidden" id="prac-coach-banner">
          <div class="cmb-left">
            <span class="cmb-icon">🧠</span>
            <div>
              <strong id="prac-coach-title">Koç Görevi</strong>
              <small id="prac-coach-sub"></small>
            </div>
          </div>
          <button class="btn-ghost btn-xs" id="prac-coach-exit">Görevden Çık</button>
        </div>

        <!-- Exam Archive Browser Drawer -->
        <div class="archive-drawer hidden" id="prac-archive-drawer">
          <div class="ad-head">
            <div>
              <h3>📚 Katiplik Sınav Metni Arşivi (<span id="ad-total-count">0</span> Metin)</h3>
              <small>Adalet Bakanlığı Zabıt, İcra ve CTE Katipliği müfredatı + Kendi içe aktardığın kitapçıklar</small>
            </div>
            <div class="ad-head-actions">
              <button class="btn-secondary btn-sm" id="ad-import-toggle">📂 .TXT / Kitapçık İçe Aktar</button>
              <button class="btn-ghost btn-sm" id="ad-close">Kapat ✕</button>
            </div>
          </div>

          <div class="ad-import-panel hidden" id="ad-import-panel">
            <div class="ad-imp-row">
              <label class="btn-secondary btn-sm file-upload-btn">
                📄 .TXT Dosyası Seç
                <input type="file" id="ad-file-input" accept=".txt,text/plain" style="display:none" />
              </label>
              <span class="ad-imp-tip">veya PGM duyurusundan kopyaladığın metinleri (<code>Metin 1</code>, <code>Metin 2</code> veya <code>---</code> ile ayırarak) yapıştır:</span>
            </div>
            <textarea id="ad-import-text" rows="4" placeholder="Metin 1&#10;İlk sınav metnini buraya yapıştır...&#10;&#10;Metin 2&#10;İkinci sınav metnini buraya yapıştır..."></textarea>
            <div class="ad-imp-actions">
              <button class="btn-primary btn-sm" id="ad-import-save">Arşivime Kaydet</button>
              <button class="btn-ghost btn-sm" id="ad-import-cancel">Vazgeç</button>
            </div>
          </div>

          <div class="ad-controls">
            <div class="pill-group" id="ad-filter-pills">
              <button class="pill-btn active" data-f="all">Tümü</button>
              <button class="pill-btn" data-f="ceza">Ceza Hukuku</button>
              <button class="pill-btn" data-f="usul">Muhakeme & Usul</button>
              <button class="pill-btn" data-f="anayasa">Anayasa & İdare</button>
              <button class="pill-btn" data-f="icra">İcra Katipliği</button>
              <button class="pill-btn" data-f="cte">CTE (Cezaevi)</button>
              <button class="pill-btn" data-f="edebiyat">Edebiyat</button>
              <button class="pill-btn" data-f="zor">Zor İmla</button>
              <button class="pill-btn" data-f="fav">⭐ Favoriler</button>
              <button class="pill-btn" data-f="ozel_arsiv">📂 Kendi Arşivim</button>
            </div>
            <input type="text" id="ad-search-input" class="ad-search-input" placeholder="🔍 Başlık veya kelime ara..." />
          </div>

          <div class="ad-grid" id="ad-grid"></div>
        </div>

        <!-- Custom text drawer -->
        <div class="custom-text-drawer hidden" id="prac-custom-drawer">
          <div class="drawer-head">
            <span>Kendi Sınav Metnini Yapıştır</span>
            <button class="btn-ghost btn-sm" id="prac-custom-close">Kapat</button>
          </div>
          <textarea id="prac-custom-input" rows="4" placeholder="Adalet Bakanlığı veya kendi seçtiğiniz çalışma metnini buraya yapıştırın..."></textarea>
          <div class="drawer-actions">
            <label class="checkbox-inline">
              <input type="checkbox" id="prac-custom-until-end" /> Metin bitene kadar süresiz çalış
            </label>
            <button class="btn-primary btn-sm" id="prac-custom-apply">Metni Yükle & Başla</button>
          </div>
        </div>

        <!-- =======================================================
             OFFICIAL TWO-BOX EXAM SIMULATOR CONSOLE (ONPARMAK)
             ======================================================= -->
        <div class="exam-console" id="exam-console">
          <!-- Official Console Header Bar -->
          <div class="ec-header">
            <div class="ec-id-block">
              <span class="ec-seal">T.C. ADALET BAKANLIĞI · BİGM ONPARMAK SINAVI (2027)</span>
              <div class="ec-meta-row">
                <strong id="prac-text-title">Metin yükleniyor...</strong>
                <span class="ec-tag mono" id="ec-format-tag">2027 PGM · İmlasız · 300 Kelime</span>
              </div>
            </div>

            <div class="ec-clock-center">
              <button class="ec-clock-btn" id="ec-clock-toggle" title="Stres azaltmak için süreyi gizle/göster">
                <strong class="hud-clock mono" id="prac-timer">03:00</strong>
                <span class="ec-clock-lbl" id="ec-clock-lbl">KALAN SÜRE</span>
              </button>
            </div>

            <div class="ec-tools">
              <div class="ec-font-btns" title="Metin yazı boyutu">
                <button class="btn-ghost btn-xs" id="ec-font-dec">A-</button>
                <button class="btn-ghost btn-xs" id="ec-font-inc">A+</button>
              </div>
              <button class="btn-secondary btn-sm" id="ec-kura-btn" title="Gerçek sınav provası: Otomatik kura ile kapalı metin çek + klavye ısınma kontrolü">Kura Provası</button>
              <button class="btn-ghost btn-sm" id="prac-restart-same" title="Sınavı sıfırla (Esc)">Sıfırla</button>
              <button class="btn-ghost btn-sm" id="prac-new-text" title="Rastgele başka sınav metni getir">Yeni Metin</button>
              <button class="btn-primary btn-sm hidden" id="ec-finish-now" title="Sınavı şimdi bitir ve resmi tutanağı gör">Bitir &amp; Tutanak</button>
            </div>
          </div>

          <!-- Official 2027 Kura & Pre-Exam Keyboard Check Drawer -->
          <div class="kura-overlay hidden" id="ec-kura-panel">
            <div class="kura-card">
              <div class="kc-badge">🎰 RESMİ 2027 SINAV PROVASI · OTOMATİK KURA</div>
              <h3 id="kc-status-title">Sistem PGM havuzundan otomatik metin seçti!</h3>
              <p id="kc-status-sub">Gerçek sınavdaki gibi metin sen başlatana kadar gizli tutulur. Aşağıda klavyeni test edip hazır olduğunda 3 dakikalık resmi sınava geçebilirsin.</p>
              <input type="text" id="kc-warmup-input" class="kc-warmup-input mono" autocomplete="off" spellcheck="false" placeholder="Klavye kontrolü için birkaç tuşa bas (örn: adalet bakanlığı zabıt katibi)..." />
              <div class="kc-options">
                <label class="checkbox-inline">
                  <input type="checkbox" id="kc-hall-check" /> 🏛️ Kalabalık Sınav Salonu Stres Sesini sınavla birlikte başlat
                </label>
              </div>
              <div class="kc-actions">
                <button class="btn-primary btn-lg" id="kc-launch-btn">🚀 3 Dakikalık Resmi Sınavı Başlat</button>
                <button class="btn-ghost" id="kc-cancel-btn">Vazgeç</button>
              </div>
            </div>
          </div>

          <!-- Official 2027 Rules Status Micro-Strip -->
          <div class="ec-rules-bar">
            <div class="ec-rule-pills">
              <span class="erp-item">Baraj: <strong>90 Doğru (Tekrarsız)</strong></span>
              <span class="erp-item">Hata Sınırı: <strong>≤ %25</strong></span>
              <span class="erp-item">Atlama: <strong>Maks 21 Kelime (22+ Elenir)</strong></span>
            </div>
            <div class="ec-live-counters mono" id="ec-live-counters">
              <span>Yazılan: <strong id="prac-typed-count">0</strong> kelime</span>
              <span id="ec-assisted-stats" class="hidden">· Doğru: <strong class="success" id="prac-correct">0</strong> · Yanlış: <strong class="danger" id="prac-wrong">0</strong> · <strong class="accent" id="prac-wpm">0</strong> KPM</span>
            </div>
          </div>

          <!-- BOX 1: TOP FIXED READING TEXT BOX (ÜST KUTU) -->
          <div class="exam-pane exam-source-pane">
            <div class="ep-head">
              <span class="ep-label">1. SINAV METNİ (OKUMA ALANI)</span>
              <span class="ep-hint" id="ec-mode-hint">Gerçek sınav modu: renkli ipucu kapalı — gözünle takip edip alt kutuya yaz</span>
            </div>
            <div class="exam-source-box" id="exam-source-box" aria-label="Sınav Metni Okuma Alanı"></div>
          </div>

          <!-- BOX 2: BOTTOM FREE-TYPING EXAM BOX (ALT KUTU) -->
          <div class="exam-pane exam-input-pane" id="prac-stage">
            <div class="ep-head">
              <span class="ep-label">2. YAZIM ALANI</span>
              <span class="ep-status" id="prac-blur-hint"><span class="idle-dot"></span> İlk harfe bastığın anda 3 dakikalık sınav otomatik başlar</span>
            </div>
            <textarea
              id="exam-textarea"
              class="exam-textarea"
              rows="6"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              placeholder="Sınav metnini buradan yazmaya başlayın... (İlk tuşla kronometre başlar, yapıştırma kapalıdır)"
              aria-label="Sınav Yazım Alanı"
            ></textarea>
          </div>
        </div>

        <!-- Optional Live Keyboard Guide -->
        <div class="prac-guide-wrap ${profile.showGuideInPractice ? '' : 'hidden'}" id="prac-guide-wrap"></div>

        <!-- Post-Exam Official Evaluation & Diff Report -->
        <div class="result-overlay hidden" id="prac-result"></div>

        <!-- Real-time 3-Minute Leaderboard directly below writing area -->
        <div id="prac-leaderboard-wrap" class="lb-mount zen-dim no-print"></div>

        <!-- Quick-Launch Discovery Strip -->
        <div class="discovery-strip zen-dim" id="prac-discovery">
          <button class="disc-card disc-coach" data-disc-tab="coach">
            <span class="disc-icon">🧠</span>
            <div class="disc-body">
              <strong>Kişisel Koçun</strong>
              <small id="prac-disc-coach-sub">Günlük program: ${dwSteps.length}/4 adım · Biyometrik analiz</small>
            </div>
            <span class="disc-arrow">→</span>
          </button>
          <button class="disc-card disc-duel" data-disc-tab="duel">
            <span class="disc-icon">⚔️</span>
            <div class="disc-body">
              <strong>Online Düello</strong>
              <small>Gerçek rakiplerle 1v1 yarış veya özel oda kur</small>
            </div>
            <span class="disc-arrow">→</span>
          </button>
          <button class="disc-card disc-games" data-disc-tab="games">
            <span class="disc-icon">💣</span>
            <div class="disc-body">
              <strong>4 Online Parti Oyunu</strong>
              <small>İtiraz Bombası · Halat Çekme · Battle Royale · Bayrak</small>
            </div>
            <span class="disc-arrow">→</span>
          </button>
        </div>

        <!-- Practice Bottom AdSense Slot (hidden during active Zen typing) -->
        <div id="ad-slot-practice-bottom" class="ad-slot-container zen-dim no-print"></div>
      </div>
    `;

    state.dom.layout = root.querySelector('#prac-layout');
    state.dom.console = root.querySelector('#exam-console');
    state.dom.timer = root.querySelector('#prac-timer');
    state.dom.clockLbl = root.querySelector('#ec-clock-lbl');
    state.dom.typedCount = root.querySelector('#prac-typed-count');
    state.dom.assistedStats = root.querySelector('#ec-assisted-stats');
    state.dom.correct = root.querySelector('#prac-correct');
    state.dom.wrong = root.querySelector('#prac-wrong');
    state.dom.wpm = root.querySelector('#prac-wpm');
    state.dom.title = root.querySelector('#prac-text-title');
    state.dom.formatTag = root.querySelector('#ec-format-tag');
    state.dom.modeHint = root.querySelector('#ec-mode-hint');
    state.dom.sourceBox = root.querySelector('#exam-source-box');
    state.dom.textarea = root.querySelector('#exam-textarea');
    state.dom.stage = root.querySelector('#prac-stage');
    state.dom.blurHint = root.querySelector('#prac-blur-hint');
    state.dom.finishNow = root.querySelector('#ec-finish-now');
    const pracAdSlot = root.querySelector('#ad-slot-practice-bottom');
    if (pracAdSlot && KA.ads) {
      KA.ads.mountSlot(pracAdSlot, 'practiceBottom', 'Hızlı Çalış Altı Reklam Alanı (728×90 / Responsive)');
    }
    state.dom.guideWrap = root.querySelector('#prac-guide-wrap');
    state.dom.result = root.querySelector('#prac-result');
    const lbWrap = root.querySelector('#prac-leaderboard-wrap');
    if (lbWrap && KA.leaderboard && KA.leaderboard.mount) {
      KA.leaderboard.mount(lbWrap);
    }
    state.dom.customDrawer = root.querySelector('#prac-custom-drawer');
    state.dom.customInput = root.querySelector('#prac-custom-input');
    state.dom.customUntilEnd = root.querySelector('#prac-custom-until-end');
    state.dom.archiveDrawer = root.querySelector('#prac-archive-drawer');
    state.dom.archiveGrid = root.querySelector('#ad-grid');
    state.dom.archiveTotal = root.querySelector('#ad-total-count');
    state.dom.importPanel = root.querySelector('#ad-import-panel');
    state.dom.coachBanner = root.querySelector('#prac-coach-banner');
    state.dom.coachTitle = root.querySelector('#prac-coach-title');
    state.dom.coachSub = root.querySelector('#prac-coach-sub');

    applyFontSize();
    renderGuideKeyboard();
  }

  function applyFontSize() {
    const val = `${state.fontSizeRem.toFixed(2)}rem`;
    if (state.dom.sourceBox) state.dom.sourceBox.style.fontSize = val;
    if (state.dom.textarea) state.dom.textarea.style.fontSize = val;
  }

  function renderGuideKeyboard() {
    const profile = KA.storage.getProfile();
    const layout = profile.virtualKeyboard === 'Q'
      ? 'Q'
      : profile.virtualKeyboard === 'F'
        ? 'F'
        : profile.preferredLayout;
    state.guideController = KA.keyboards.renderKeyboard(state.dom.guideWrap, layout, {
      showHintBar: true,
      showLegend: false
    });
    updateGuideHighlight();
  }

  function bindEvents() {
    const root = state.dom.root;

    // Pill group controls
    root.querySelectorAll('.pill-group').forEach(group => {
      const grpName = group.dataset.group;
      group.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;
        const val = btn.dataset.val;
        group.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (grpName === 'duration') {
          state.durationSec = parseInt(val, 10);
          rebuildWordsFromCurrent();
        } else if (grpName === 'examStyle') {
          state.examStyle = val;
          updateExamStyleUI();
          focusTextarea();
        } else if (grpName === 'imla') {
          state.imlali = val === '1';
          rebuildWordsFromCurrent();
        } else if (grpName === 'vkb') {
          KA.storage.updateSettings({
            virtualKeyboard: val,
            preferredLayout: val === 'F' || val === 'Q' ? val : KA.storage.getProfile().preferredLayout
          });
          renderGuideKeyboard();
          focusTextarea();
        }
      });
    });

    // Archive drawer toggle & controls
    const archiveBtn = root.querySelector('#prac-archive-toggle');
    archiveBtn.addEventListener('click', () => {
      const opening = state.dom.archiveDrawer.classList.contains('hidden');
      state.dom.archiveDrawer.classList.toggle('hidden', !opening);
      archiveBtn.classList.toggle('active', opening);
      if (opening) {
        state.dom.customDrawer.classList.add('hidden');
        renderArchiveList();
      } else {
        focusTextarea();
      }
    });

    root.querySelector('#ad-close').addEventListener('click', () => {
      state.dom.archiveDrawer.classList.add('hidden');
      archiveBtn.classList.remove('active');
      focusTextarea();
    });

    root.querySelector('#ad-filter-pills').addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn) return;
      state.archiveFilter = btn.dataset.f;
      root.querySelectorAll('#ad-filter-pills .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderArchiveList();
    });

    root.querySelector('#ad-search-input').addEventListener('input', (e) => {
      state.archiveSearch = e.target.value.trim();
      renderArchiveList();
    });

    root.querySelector('#ad-import-toggle').addEventListener('click', () => {
      state.dom.importPanel.classList.toggle('hidden');
    });
    root.querySelector('#ad-import-cancel').addEventListener('click', () => {
      state.dom.importPanel.classList.add('hidden');
    });
    root.querySelector('#ad-file-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { root.querySelector('#ad-import-text').value = String(reader.result || ''); };
      reader.readAsText(file, 'utf-8');
    });
    root.querySelector('#ad-import-save').addEventListener('click', () => {
      const raw = root.querySelector('#ad-import-text').value;
      const parsed = KA.archive.parseBulkTexts(raw);
      if (parsed.length === 0) {
        KA.app.showToast('⚠️', 'Metin algılanamadı', 'En az 12 kelimelik bir Türkçe metin girin veya .txt yükleyin.');
        return;
      }
      const added = KA.storage.addCustomArchiveTexts(parsed);
      root.querySelector('#ad-import-text').value = '';
      state.dom.importPanel.classList.add('hidden');
      state.archiveFilter = 'ozel_arsiv';
      root.querySelectorAll('#ad-filter-pills .pill-btn').forEach(b => b.classList.toggle('active', b.dataset.f === 'ozel_arsiv'));
      renderArchiveList();
      const badge = root.querySelector('#prac-archive-badge');
      if (badge) badge.textContent = String(KA.archive.getAllArchiveTexts().length);
      KA.app.showToast('📂', `${added} metin arşivine eklendi!`, 'İstediğin zaman seçip gerçek sınav simülasyonunda çalışabilirsin.');
    });

    // Quick custom text toggle
    root.querySelector('#prac-custom-toggle').addEventListener('click', () => {
      const opening = state.dom.customDrawer.classList.contains('hidden');
      state.dom.customDrawer.classList.toggle('hidden', !opening);
      if (opening) {
        state.dom.archiveDrawer.classList.add('hidden');
        archiveBtn.classList.remove('active');
        state.dom.customInput.focus();
      } else {
        focusTextarea();
      }
    });

    root.querySelector('#prac-custom-close').addEventListener('click', () => {
      state.dom.customDrawer.classList.add('hidden');
      focusTextarea();
    });

    root.querySelector('#prac-custom-apply').addEventListener('click', () => {
      const txt = state.dom.customInput.value.trim();
      if (txt.length < 10) {
        KA.app.showToast('⚠️', 'Metin çok kısa', 'Lütfen en az birkaç kelimelik bir metin yapıştırın.');
        return;
      }
      state.customText = txt;
      state.currentTextObj = { id: 'custom', code: 'ÖZEL', title: 'Özel Çalışma Metni', category: 'ozel', text: txt };
      state.category = 'ozel';
      if (state.dom.customUntilEnd.checked) state.durationSec = 0;
      else if (state.durationSec === 0) state.durationSec = 180;
      state.dom.customDrawer.classList.add('hidden');
      rebuildWordsFromCurrent();
      focusTextarea();
    });

    // Coach mission exit
    root.querySelector('#prac-coach-exit').addEventListener('click', () => {
      state.coachAssignment = null;
      state.dom.coachBanner.classList.add('hidden');
      loadNewText();
      focusTextarea();
    });

    // Guide toggle
    root.querySelector('#prac-guide-toggle').addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const next = !btn.classList.contains('active');
      btn.classList.toggle('active', next);
      state.dom.guideWrap.classList.toggle('hidden', !next);
      KA.storage.updateSettings({ showGuideInPractice: next });
      if (next) renderGuideKeyboard();
      focusTextarea();
    });

    // Console tools
    root.querySelector('#ec-clock-toggle').addEventListener('click', () => {
      state.hideTimer = !state.hideTimer;
      state.dom.timer.classList.toggle('clock-masked', state.hideTimer);
      state.dom.clockLbl.textContent = state.hideTimer ? 'SÜRE GİZLİ' : 'KALAN SÜRE';
      focusTextarea();
    });

    root.querySelector('#ec-font-dec').addEventListener('click', () => {
      state.fontSizeRem = Math.max(0.98, state.fontSizeRem - 0.1);
      applyFontSize();
      focusTextarea();
    });
    root.querySelector('#ec-font-inc').addEventListener('click', () => {
      state.fontSizeRem = Math.min(1.68, state.fontSizeRem + 0.1);
      applyFontSize();
      focusTextarea();
    });

    root.querySelector('#prac-restart-same').addEventListener('click', () => {
      resetRun();
      focusTextarea();
    });
    root.querySelector('#prac-new-text').addEventListener('click', () => {
      loadNewText();
      focusTextarea();
    });

    // 2027 Official Kura Rehearsal Modal
    const kuraPanel = root.querySelector('#ec-kura-panel');
    const kuraWarmup = root.querySelector('#kc-warmup-input');
    const kuraHallChk = root.querySelector('#kc-hall-check');
    let kuraDrawnText = null;

    root.querySelector('#ec-kura-btn').addEventListener('click', () => {
      resetRun();
      const pgmPool = (KA.archive && KA.archive.PGM_ARCHIVE) ? KA.archive.PGM_ARCHIVE : KA.texts.EXAM_TEXTS;
      const exclude = state.currentTextObj ? state.currentTextObj.id : null;
      const cand = pgmPool.filter(t => t.id !== exclude);
      kuraDrawnText = cand[Math.floor(Math.random() * cand.length)] || pgmPool[0];
      kuraWarmup.value = '';
      kuraHallChk.checked = Boolean(KA.storage.getProfile().audioSettings && KA.storage.getProfile().audioSettings.hallEnabled);
      root.querySelector('#kc-status-title').textContent = `🎰 Kura Çekildi: [${kuraDrawnText.code || 'PGM'}] Gizli Resmi Sınav Metni Hazır!`;
      kuraPanel.classList.remove('hidden');
      KA.sound.gavel();
      setTimeout(() => kuraWarmup.focus(), 50);
    });

    root.querySelector('#kc-cancel-btn').addEventListener('click', () => {
      kuraPanel.classList.add('hidden');
      focusTextarea();
    });

    root.querySelector('#kc-launch-btn').addEventListener('click', () => {
      kuraPanel.classList.add('hidden');
      if (kuraHallChk.checked) {
        KA.storage.updateAudioSettings({ hallEnabled: true, hallOnlyWhileTyping: true });
      }
      state.examStyle = 'strict';
      state.imlali = false;
      state.durationSec = 180;
      if (kuraDrawnText) {
        loadArchiveText(kuraDrawnText, 180, false);
      } else {
        rebuildWordsFromCurrent();
      }
      KA.sound.countdown(true);
      KA.app.showToast('🏛️', 'Resmi 3 Dk Sınav Hazır!', 'İlk harfe bastığın anda 03:00 sayacı otomatik başlar.');
      focusTextarea();
    });

    state.dom.finishNow.addEventListener('click', () => {
      if (state.running && !state.finished) finishRun(false);
    });

    // Discovery strip quick links
    root.querySelectorAll('[data-disc-tab]').forEach(btn => {
      btn.addEventListener('click', () => KA.app.switchTab(btn.dataset.discTab));
    });

    // Wake Zen dimmed controls on mouse movement
    let zenMouseTimer = null;
    root.addEventListener('mousemove', () => {
      if (state.dom.layout && state.dom.layout.classList.contains('zen-typing')) {
        state.dom.layout.classList.add('zen-peek');
        clearTimeout(zenMouseTimer);
        zenMouseTimer = setTimeout(() => {
          if (state.dom.layout) state.dom.layout.classList.remove('zen-peek');
        }, 1600);
      }
    });

    // Global Esc shortcut
    document.addEventListener('keydown', (e) => {
      if (KA.app && KA.app.getActiveTab() !== 'practice') return;
      if (e.key === 'Escape') {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || (tag === 'TEXTAREA' && document.activeElement !== state.dom.textarea)) return;
        e.preventDefault();
        resetRun();
        focusTextarea();
      }
    });

    // ===============================================
    // REAL EXAM TEXTAREA SECURITY & VIRTUAL F/Q INPUT
    // ===============================================
    const ta = state.dom.textarea;

    // Disable copy from top reading box & disable paste/drop in exam textarea (official rules!)
    state.dom.sourceBox.addEventListener('copy', (e) => e.preventDefault());
    ta.addEventListener('paste', (e) => {
      e.preventDefault();
      KA.app.showToast('⚠️', 'Yapıştırma Kapalı', 'Gerçek sınav simülasyonunda yapıştırmaya izin verilmez.');
    });
    ta.addEventListener('drop', (e) => e.preventDefault());

    ta.addEventListener('keydown', (e) => {
      if (state.finished) {
        if (e.key === 'Escape') {
          e.preventDefault();
          resetRun();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        resetRun();
        return;
      }

      if (e.key === 'Enter') {
        // In official exam text (continuous prose), Enter acts as Space or ignored to avoid broken paragraphs
        e.preventDefault();
        insertTextAtCaret(ta, ' ');
        onKeyActivity(' ', 'space');
        return;
      }

      if (e.key === 'Backspace') {
        state.backspaceCount += 1;
        KA.sound.keyClick('backspace');
        return;
      }

      if (e.key === ' ' || e.code === 'Space') {
        // Let native space happen in System mode, or intercept in Virtual mode
        const vkb = KA.storage.getProfile().virtualKeyboard;
        if (vkb === 'F' || vkb === 'Q') {
          e.preventDefault();
          insertTextAtCaret(ta, ' ');
          onKeyActivity(' ', 'space');
        } else {
          KA.sound.keyClick('space');
        }
        return;
      }

      // Virtual Turkish F / Q Keyboard Remapping directly inside real <textarea>!
      const vkb = KA.storage.getProfile().virtualKeyboard;
      if (vkb === 'F' || vkb === 'Q') {
        const mapped = KA.keyboards.mapPhysicalKey(e, vkb);
        if (mapped !== null) {
          e.preventDefault();
          insertTextAtCaret(ta, mapped);
          onKeyActivity(mapped, mapped === ' ' ? 'space' : 'char');
        }
      }
    });

    ta.addEventListener('input', (e) => {
      if (state.finished) return;
      const vkb = KA.storage.getProfile().virtualKeyboard;
      if (vkb === 'F' || vkb === 'Q') return; // already processed in keydown

      const data = e.data;
      if (data && data.length > 0) {
        const lastCh = data[data.length - 1];
        if (lastCh !== ' ') KA.sound.keyClick('char');
        onKeyActivity(lastCh, lastCh === ' ' ? 'space' : 'char', true);
      } else {
        updateLiveCountsAndTrack();
      }
    });
  }

  function insertTextAtCaret(ta, str) {
    const start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
    const end = ta.selectionEnd != null ? ta.selectionEnd : ta.value.length;
    ta.value = ta.value.slice(0, start) + str + ta.value.slice(end);
    const pos = start + str.length;
    ta.selectionStart = ta.selectionEnd = pos;
    // Keep textarea smoothly scrolled to bottom as user types
    ta.scrollTop = ta.scrollHeight;
  }

  function onKeyActivity(ch, kind, skipClickSound) {
    if (!state.running && !state.finished) {
      startRun();
    }
    if (!skipClickSound) {
      KA.sound.keyClick(kind || 'char');
    }

    state.totalKeystrokes += 1;
    const nowTs = performance.now();
    const deltaMs = state.lastKeyTs > 0 ? (nowTs - state.lastKeyTs) : 0;
    state.lastKeyTs = nowTs;

    const k = KA.texts.toTurkishLower(ch || '');
    if (k && /[a-zçğıöşü]/.test(k) && deltaMs >= 30 && deltaMs <= 1400) {
      state.intervals.push(deltaMs);
      if (!state.keyLatency[k]) state.keyLatency[k] = { sumMs: 0, count: 0 };
      state.keyLatency[k].sumMs += deltaMs;
      state.keyLatency[k].count += 1;

      if (state.prevTypedChar && /[a-zçğıöşü]/.test(state.prevTypedChar)) {
        const bi = state.prevTypedChar + k;
        if (!state.bigramStats[bi]) state.bigramStats[bi] = { sumMs: 0, count: 0, misses: 0 };
        state.bigramStats[bi].sumMs += deltaMs;
        state.bigramStats[bi].count += 1;
      }
      state.prevTypedChar = k;
    } else if (ch === ' ') {
      state.prevTypedChar = '';
    }

    if (state.guideController && ch) {
      state.guideController.flashChar(ch, true);
    }

    updateLiveCountsAndTrack();
  }

  function focusTextarea() {
    if (state.dom.textarea && !state.finished) {
      state.dom.textarea.focus({ preventScroll: true });
    }
  }

  function getPracticeRouteInfo(mode, extra) {
    const obj = state.currentTextObj;
    const dur = state.durationSec || 180;
    const durMin = Math.max(1, Math.round(dur / 60));
    const sp = new URLSearchParams();
    sp.set('tab', 'practice');
    if (obj && obj.code && /^(PGM|ICRA|CTE)-\d+$/i.test(obj.code)) {
      sp.set('pgm', obj.code.toUpperCase());
    } else if (obj && obj.id) {
      sp.set('metin', obj.id);
    }
    sp.set('dur', String(dur));
    if (mode === 'result') {
      sp.set('sonuc', '1');
      sp.set('deneme', String(state.runSeq));
    }
    const label = obj ? `${obj.code ? obj.code + ': ' : ''}${obj.title || 'Sınav Metni'}` : 'Sınav Metni';
    const title = mode === 'result'
      ? `Sonuç Tutanağı (${extra && typeof extra.correctWords === 'number' ? extra.correctWords : 0} Net) — ${label} | KatipPusula`
      : `${label} — ${durMin} Dk Sınav | KatipPusula`;
    return { url: '/?' + sp.toString(), title };
  }

  function syncPracticeRoute(mode, extra) {
    // İlk açılışta (boot / Googlebot taraması) ana sayfanın SEO <title> ve "/" URL'sini bozma
    if (state.suppressRoutePush) return;
    if (!KA.ads || !KA.ads.syncRoute) return;
    const info = getPracticeRouteInfo(mode, extra);
    KA.ads.syncRoute(info.url, info.title, { replace: false });
  }

  // ======================================================
  // TEXT LOADING & EXAM LIFECYCLE
  // ======================================================
  function loadNewText() {
    const exclude = state.currentTextObj ? state.currentTextObj.id : null;
    state.currentTextObj = KA.texts.getRandomExamText(state.category === 'ozel' ? 'hukuk' : state.category, exclude);
    if (state.category === 'ozel') state.category = 'hukuk';
    rebuildWordsFromCurrent();
    syncPracticeRoute('text');
  }

  function loadSpecificText(title, rawText, durationSec, imlali) {
    state.category = 'ozel';
    state.customText = rawText;
    state.currentTextObj = { id: 'custom-drill', code: 'ÖZEL', title, category: 'ozel', text: rawText };
    if (typeof durationSec === 'number') state.durationSec = durationSec;
    if (typeof imlali === 'boolean') state.imlali = imlali;
    syncControlPills();
    rebuildWordsFromCurrent();
    syncPracticeRoute('text');
    focusTextarea();
  }

  function loadArchiveText(textObj, durationSec, imlali, opts) {
    const prevSuppress = state.suppressRoutePush;
    if (opts && (opts.fromPopstate || opts.replaceRoute)) state.suppressRoutePush = true;
    state.coachAssignment = null;
    state.dom.coachBanner.classList.add('hidden');
    state.category = textObj.category || 'hukuk';
    state.currentTextObj = textObj;
    if (typeof durationSec === 'number') state.durationSec = durationSec;
    if (typeof imlali === 'boolean') state.imlali = imlali;
    syncControlPills();
    rebuildWordsFromCurrent();
    syncPracticeRoute('text');
    state.suppressRoutePush = prevSuppress;
    focusTextarea();
  }

  function loadCoachAssignment(assignment) {
    state.coachAssignment = assignment;
    state.dom.coachTitle.textContent = assignment.title || 'Kişisel Koç Görevi';
    state.dom.coachSub.textContent = assignment.subtitle || '';
    state.dom.coachBanner.classList.remove('hidden');
    state.dom.archiveDrawer.classList.add('hidden');

    if (typeof assignment.durationSec === 'number') state.durationSec = assignment.durationSec;
    if (typeof assignment.imlali === 'boolean') state.imlali = assignment.imlali;

    if (assignment.textObj) {
      state.category = assignment.textObj.category || 'hukuk';
      state.currentTextObj = assignment.textObj;
    } else if (assignment.rawText) {
      state.category = 'ozel';
      state.customText = assignment.rawText;
      state.currentTextObj = { id: 'coach-drill', code: 'KOÇ', title: assignment.title, category: 'ozel', text: assignment.rawText };
    }
    syncControlPills();
    rebuildWordsFromCurrent();
    syncPracticeRoute('text');
    focusTextarea();
  }

  function rebuildWordsFromCurrent() {
    if (!state.currentTextObj) return;
    if (state.category === 'ozel') {
      state.sourceWords = KA.texts.prepareWords(state.currentTextObj.text, state.imlali);
    } else {
      // Official PGM exams are ~300 words (or ~450 for 5-min endurance)
      const minWords = state.durationSec >= 300 ? 440 : 300;
      state.sourceWords = KA.texts.buildWordStream(state.currentTextObj, state.imlali, minWords);
    }
    resetRun();
  }

  function resetRun() {
    stopTimer();
    state.running = false;
    state.finished = false;
    state.startTime = 0;
    state.elapsedSec = 0;
    state.totalKeystrokes = 0;
    state.backspaceCount = 0;
    state.lastKeyTs = 0;
    state.prevTypedChar = '';
    state.intervals = [];
    state.keyLatency = {};
    state.bigramStats = {};
    state.handStats = { leftHits: 0, leftMisses: 0, rightHits: 0, rightMisses: 0 };
    state.wpmSamples = [];
    state.lastSampleSec = 0;

    if (state.dom.textarea) {
      state.dom.textarea.value = '';
      state.dom.textarea.disabled = false;
    }
    if (state.dom.sourceBox) {
      state.dom.sourceBox.scrollTop = 0;
    }
    state.dom.result.classList.add('hidden');
    state.dom.finishNow.classList.add('hidden');
    if (state.dom.layout) state.dom.layout.classList.remove('zen-typing', 'zen-peek');
    if (state.dom.blurHint) {
      state.dom.blurHint.innerHTML = '<span class="idle-dot"></span> İlk harfe bastığın anda sınav otomatik başlar';
    }
    if (KA.sound && KA.sound.setTypingActive) KA.sound.setTypingActive(false);

    if (state.currentTextObj) {
      const code = state.currentTextObj.code ? `${state.currentTextObj.code} · ` : '';
      state.dom.title.textContent = `${code}${state.currentTextObj.title}`;
      state.dom.formatTag.textContent = `${state.imlali ? 'İmlalı' : 'İmlasız (PGM)'} · ${state.sourceWords.length} kelime`;
    }

    renderSourceParagraph();
    updateExamStyleUI();
    updateClockDisplay();
    updateLiveCountsAndTrack();
  }

  function renderSourceParagraph() {
    const frag = document.createDocumentFragment();
    const spans = new Array(state.sourceWords.length);
    const normArr = new Array(state.sourceWords.length);
    state.sourceWords.forEach((word, idx) => {
      const sp = document.createElement('span');
      sp.className = 'es-w';
      sp.dataset.i = String(idx);
      sp.textContent = word;
      spans[idx] = sp;
      normArr[idx] = normWord(word, state.imlali);
      frag.appendChild(sp);
      if (idx < state.sourceWords.length - 1) {
        frag.appendChild(document.createTextNode(' '));
      }
    });
    state.sourceSpans = spans;
    state.sourceNorm = normArr;
    state.lastEstIdx = 0;
    state.lastTrackedCommitted = 0;
    state.lastTrackedCur = -1;
    state.lastTrackedStyle = '';
    state.lastOkLive = 0;
    state.lastErrLive = 0;
    state.dom.sourceBox.innerHTML = '';
    state.dom.sourceBox.appendChild(frag);
  }

  function updateExamStyleUI() {
    const isAssisted = state.examStyle === 'assisted';
    state.dom.console.classList.toggle('style-assisted', isAssisted);
    state.dom.assistedStats.classList.toggle('hidden', !isAssisted);
    state.dom.modeHint.textContent = isAssisted
      ? 'Çalışma modu (Takip İzi): üst metinde tahmini bulunduğun kelime vurgulanır'
      : 'Gerçek sınav modu: renkli ipucu kapalı — üst kutudan okuyup alt kutuya serbest yaz';
    updateLiveCountsAndTrack();
  }

  function startRun() {
    if (state.running) return;
    state.running = true;
    state.startTime = performance.now();
    if (state.dom.layout) state.dom.layout.classList.add('zen-typing');
    state.dom.finishNow.classList.remove('hidden');
    if (state.dom.blurHint) {
      state.dom.blurHint.innerHTML = '<span class="idle-dot live"></span> Sınav devam ediyor — süre bitince otomatik değerlendirilir';
    }
    if (KA.sound && KA.sound.setTypingActive) KA.sound.setTypingActive(true);
    state.timerId = setInterval(onTick, 200);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function updateClockDisplay() {
    if (state.durationSec > 0) {
      const rem = state.running ? Math.max(0, state.durationSec - state.elapsedSec) : state.durationSec;
      state.dom.timer.textContent = formatTime(rem);
      state.dom.timer.classList.toggle('urgent', state.running && rem <= 15);
    } else {
      state.dom.timer.textContent = formatTime(state.elapsedSec);
      state.dom.timer.classList.remove('urgent');
    }
  }

  function onTick() {
    if (!state.running) return;
    state.elapsedSec = (performance.now() - state.startTime) / 1000;
    updateClockDisplay();

    // Sample gross/net WPM every 5s for post-exam chart & endurance calculation
    const secInt = Math.floor(state.elapsedSec);
    if (secInt >= state.lastSampleSec + 5 && secInt > 0) {
      state.lastSampleSec = secInt;
      const raw = state.dom.textarea.value.trim();
      const count = raw ? raw.split(/\s+/).filter(Boolean).length : 0;
      const wpm = Math.round((count / state.elapsedSec) * 60);
      state.wpmSamples.push({ sec: secInt, wpm });
    }

    if (state.durationSec > 0 && state.elapsedSec >= state.durationSec) {
      state.elapsedSec = state.durationSec;
      finishRun(true);
    }
  }

  function estimateSourceIndex(typedWords, endsSpace) {
    const total = state.sourceNorm.length;
    if (total === 0 || typedWords.length === 0) {
      state.lastEstIdx = 0;
      return 0;
    }
    const baseIdx = Math.min(total - 1, endsSpace ? typedWords.length : Math.max(0, typedWords.length - 1));
    const anchorToken = endsSpace ? typedWords[typedWords.length - 1] : (typedWords.length >= 2 ? typedWords[typedWords.length - 2] : '');
    if (!anchorToken || anchorToken.length < 3) {
      state.lastEstIdx = baseIdx;
      return baseIdx;
    }
    const normAnchor = normWord(anchorToken, state.imlali);
    const center = Math.max(baseIdx, state.lastEstIdx);
    const lo = Math.max(0, center - 3);
    const hi = Math.min(total - 1, center + 8);
    // Prefer closest match to lastEstIdx to handle skipped/repeated words accurately
    let bestIdx = baseIdx;
    let bestDist = Infinity;
    for (let k = lo; k <= hi; k++) {
      if (state.sourceNorm[k] === normAnchor) {
        const target = Math.min(total - 1, k + (endsSpace ? 1 : 2));
        const d = Math.abs(target - center);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = target;
        }
      }
    }
    state.lastEstIdx = bestIdx;
    return bestIdx;
  }

  function updateLiveCountsAndTrack() {
    if (!state.dom.textarea) return;
    const raw = state.dom.textarea.value;
    const trimmed = raw.trim();
    const typedWords = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const endsSpace = /\s$/.test(raw);
    const estIdx = state.examStyle === 'strict'
      ? estimateSourceIndex(typedWords, endsSpace)
      : Math.min(state.sourceWords.length - 1, endsSpace ? typedWords.length : Math.max(0, typedWords.length - 1));

    state.dom.typedCount.textContent = String(typedWords.length);

    const spans = state.sourceSpans;
    if (state.examStyle === 'assisted') {
      const committed = endsSpace ? typedWords.length : Math.max(0, typedWords.length - 1);
      const canIncremental = (
        state.lastTrackedStyle === 'assisted' &&
        committed >= state.lastTrackedCommitted &&
        committed - state.lastTrackedCommitted <= 2
      );

      if (canIncremental) {
        for (let i = state.lastTrackedCommitted; i < committed && i < spans.length; i++) {
          const sp = spans[i];
          sp.classList.remove('es-cur', 'es-ok', 'es-err');
          const match = normWord(typedWords[i], state.imlali) === state.sourceNorm[i];
          sp.classList.add(match ? 'es-ok' : 'es-err');
          if (match) state.lastOkLive++;
          else state.lastErrLive++;
        }
        if (state.lastTrackedCur >= committed && state.lastTrackedCur < spans.length) {
          spans[state.lastTrackedCur].classList.remove('es-cur');
        }
        if (estIdx >= committed && estIdx < spans.length) {
          spans[estIdx].classList.add('es-cur');
        }
      } else {
        let okLive = 0;
        let errLive = 0;
        for (let i = 0; i < spans.length; i++) {
          const sp = spans[i];
          sp.classList.remove('es-cur', 'es-ok', 'es-err');
          if (i < committed) {
            const match = normWord(typedWords[i], state.imlali) === state.sourceNorm[i];
            sp.classList.add(match ? 'es-ok' : 'es-err');
            if (match) okLive++;
            else errLive++;
          } else if (i === estIdx) {
            sp.classList.add('es-cur');
          }
        }
        state.lastOkLive = okLive;
        state.lastErrLive = errLive;
      }

      state.lastTrackedStyle = 'assisted';
      state.lastTrackedCommitted = committed;
      state.lastTrackedCur = estIdx;

      state.dom.correct.textContent = String(state.lastOkLive);
      state.dom.wrong.textContent = String(state.lastErrLive);
      const elapsed = Math.max(0.5, state.elapsedSec);
      state.dom.wpm.textContent = state.running ? String(Math.round((state.lastOkLive / elapsed) * 60)) : '0';

      if (typedWords.length === 0) {
        state.dom.sourceBox.scrollTop = 0;
      } else {
        const curSpan = spans[estIdx];
        if (curSpan) {
          const targetTop = Math.max(0, curSpan.offsetTop - 52);
          if (Math.abs(state.dom.sourceBox.scrollTop - targetTop) > 28) {
            state.dom.sourceBox.scrollTo({ top: targetTop, behavior: 'smooth' });
          }
        }
      }
    } else {
      // Pure Real Exam Mode: clear highlight classes ONLY once on style switch
      if (state.lastTrackedStyle !== 'strict') {
        for (let i = 0; i < spans.length; i++) {
          spans[i].classList.remove('es-cur', 'es-ok', 'es-err');
        }
        state.lastTrackedStyle = 'strict';
        state.lastTrackedCur = -1;
      }
      if (typedWords.length === 0) {
        state.dom.sourceBox.scrollTop = 0;
      } else {
        const curSpan = spans[estIdx];
        if (curSpan && curSpan.offsetTop > state.dom.sourceBox.scrollTop + state.dom.sourceBox.clientHeight - 48) {
          state.dom.sourceBox.scrollTo({ top: curSpan.offsetTop - 44, behavior: 'smooth' });
        }
      }
    }

    updateGuideHighlight();

    // Auto-finish if durationSec === 0 (until end) and user reached the end accurately
    if (state.durationSec === 0 && state.running && typedWords.length >= state.sourceWords.length) {
      const lastSrc = state.sourceNorm[state.sourceNorm.length - 1];
      const lastTyp = normWord(typedWords[typedWords.length - 1], state.imlali);
      if (lastTyp === lastSrc) {
        finishRun(false);
      }
    }
  }

  function updateGuideHighlight() {
    if (!state.guideController || state.finished || !state.dom.textarea) return;
    const raw = state.dom.textarea.value;
    const endsSpace = /\s$/.test(raw);
    const trimmed = raw.trim();
    const typedWords = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const wordIdx = endsSpace ? typedWords.length : Math.max(0, typedWords.length - 1);
    const targetWord = state.sourceWords[wordIdx];
    if (!targetWord) return;
    const curPartial = endsSpace ? '' : (typedWords[typedWords.length - 1] || '');
    const nextChar = curPartial.length < targetWord.length ? targetWord[curPartial.length] : ' ';
    state.guideController.highlightChar(nextChar);
  }

  // ======================================================
  // FINISH & OFFICIAL ADALET BAKANLIĞI REPORT
  // ======================================================
  function finishRun(endedByTimer) {
    stopTimer();
    state.running = false;
    state.finished = true;
    state.dom.textarea.disabled = true;
    state.dom.finishNow.classList.add('hidden');
    if (state.dom.layout) state.dom.layout.classList.remove('zen-typing', 'zen-peek');
    if (KA.sound && KA.sound.setTypingActive) KA.sound.setTypingActive(false);
    if (state.dom.blurHint) {
      state.dom.blurHint.innerHTML = '🔒 Süre sona erdi — Resmi sınav karnesi aşağıda oluşturuldu';
    }

    const lineMap = measureSourceLineMap();
    const rawTyped = state.dom.textarea.value;
    const evalRes = evaluateOfficialExam(rawTyped, state.sourceWords, state.imlali, Boolean(endedByTimer), lineMap);

    const elapsed = Math.max(1, state.elapsedSec);
    const wpm = Math.round((evalRes.correctWords / elapsed) * 60);
    const cpm = Math.round((rawTyped.length / elapsed) * 60);
    const projected3Min = state.durationSec === 180 ? evalRes.correctWords : Math.round(wpm * 3);

    // Official 2027 Adalet Bakanlığı Memur Sınav, Atama ve Nakil Yönetmeliği Pass Criteria
    const critBaraj = state.durationSec === 180
      ? evalRes.correctWords >= OFFICIAL_RULES_2027.BARAJ_WORDS_3MIN
      : projected3Min >= OFFICIAL_RULES_2027.BARAJ_WORDS_3MIN;
    const critErrorRatio = evalRes.errorRatioExact <= OFFICIAL_RULES_2027.MAX_ERROR_RATIO_PCT;
    const critWordSkip = evalRes.skippedWords <= OFFICIAL_RULES_2027.MAX_SKIPPED_WORDS;
    const critLineSkip = evalRes.skippedLines < 2;
    // Per 2027 Yönetmelik: Baraj (90), <=%25 hata oranı, ve <=21 (22 altı) kelime atlama şartları esastır
    const passed = critBaraj && critErrorRatio && critWordSkip;

    // Final WPM point
    state.wpmSamples.push({ sec: Math.round(elapsed), wpm });

    // Rhythm Consistency (0-100)
    let consistency = 78;
    if (state.intervals.length >= 12) {
      const mean = state.intervals.reduce((a, b) => a + b, 0) / state.intervals.length;
      const variance = state.intervals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / state.intervals.length;
      const cv = Math.sqrt(variance) / Math.max(1, mean);
      consistency = Math.max(30, Math.min(100, Math.round(100 - cv * 55)));
    }

    // Endurance (last-third WPM vs first-third WPM)
    let endurance = 86;
    if (state.wpmSamples.length >= 6) {
      const third = Math.max(2, Math.floor(state.wpmSamples.length / 3));
      const firstAvg = state.wpmSamples.slice(0, third).reduce((a, s) => a + s.wpm, 0) / third;
      const lastAvg = state.wpmSamples.slice(-third).reduce((a, s) => a + s.wpm, 0) / third;
      if (firstAvg > 5) {
        endurance = Math.max(40, Math.min(100, Math.round((lastAvg / firstAvg) * 100)));
      }
    }

    const activeAssignment = state.coachAssignment;
    const xpGain = KA.storage.recordPracticeSession({
      mode: state.durationSec === 180 ? 'exam3m' : 'practice',
      durationSec: state.durationSec || Math.round(elapsed),
      imlali: state.imlali,
      category: state.category,
      textId: state.currentTextObj ? state.currentTextObj.id : null,
      isDiagnostic: Boolean(activeAssignment && activeAssignment.isDiagnostic),
      correctWords: evalRes.correctWords,
      wrongWords: evalRes.wrongWords,
      wpm,
      projected3Min,
      accuracy: evalRes.accuracy,
      passed,
      keyMap: evalRes.keyMap,
      telemetry: {
        keyLatency: state.keyLatency,
        bigramStats: state.bigramStats,
        handStats: evalRes.handStats,
        consistency,
        endurance
      }
    });

    if (activeAssignment && activeAssignment.workoutStepId) {
      KA.storage.completeWorkoutStep(activeAssignment.workoutStepId);
    }

    if (KA.leaderboard && KA.leaderboard.submitScore && state.durationSec === 180) {
      KA.leaderboard.submitScore({
        durationSec: state.durationSec,
        correctWords: evalRes.correctWords,
        wpm,
        accuracy: evalRes.accuracy
      });
    }

    if (passed) {
      KA.sound.victory();
      if (KA.fx) KA.fx.celebrate();
    } else {
      KA.sound.gavel();
    }

    renderOfficialResultCard({
      evalRes,
      wpm,
      cpm,
      rawChars: rawTyped.length,
      projected3Min,
      elapsed,
      consistency,
      endurance,
      critBaraj,
      critErrorRatio,
      critWordSkip,
      critLineSkip,
      passed,
      xpGain,
      wasCoach: Boolean(activeAssignment)
    });
  }

  function buildSessionChartSvg(samples) {
    if (!samples || samples.length < 2) {
      return '<div class="chart-empty">Hız grafiği için en az 10 saniye yazın.</div>';
    }
    const w = 460;
    const h = 110;
    const pad = 18;
    const maxWpm = Math.max(45, ...samples.map(s => s.wpm)) + 10;
    const maxSec = Math.max(1, samples[samples.length - 1].sec);

    const pts = samples.map(s => {
      const x = pad + (s.sec / maxSec) * (w - pad * 2);
      const y = h - pad - (s.wpm / maxWpm) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const barajY = h - pad - (30 / maxWpm) * (h - pad * 2);
    const areaPts = `${pad},${h - pad} ${pts.join(' ')} ${(w - pad).toFixed(1)},${h - pad}`;
    return `
      <svg viewBox="0 0 ${w} ${h}" class="result-chart-svg">
        <defs>
          <linearGradient id="kaChartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <line x1="${pad}" y1="${barajY.toFixed(1)}" x2="${w - pad}" y2="${barajY.toFixed(1)}"
              stroke="var(--success)" stroke-dasharray="4 4" stroke-width="1.2" opacity="0.7"/>
        <text x="${w - pad - 2}" y="${(barajY - 4).toFixed(1)}" text-anchor="end"
              fill="var(--success)" font-size="9" font-family="var(--font-mono)">30 KPM (90 Baraj)</text>
        <polygon points="${areaPts}" fill="url(#kaChartGrad)"/>
        <polyline points="${pts.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>
      </svg>
    `;
  }

  function errorLabelTr(kind) {
    const map = {
      char_typo: 'Karakter Hatası',
      missing_char: 'Eksik Vuruş Hatası',
      extra_char: 'Fazla Vuruş Hatası',
      transposition: 'Harf Yer Değiştirme Hatası',
      merged: 'Kelime Birleştirme Hatası',
      split: 'Kelime Bölme Hatası',
      mixed_error: 'Karışık / Tekrar Hata',
      extra_word: 'Karışık / Tekrar Hata',
      skipped: 'Atlanan Kelime'
    };
    return map[kind] || 'Kelime Hatası';
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderOfficialResultCard(r) {
    const ev = r.evalRes;
    const bd = ev.breakdown;
    const prof = KA.storage.getProfile();
    const nowStr = new Date().toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const kbLabel = prof.virtualKeyboard === 'F' ? 'Türkçe F Klavye (Sanal)' : prof.virtualKeyboard === 'Q' ? 'Türkçe Q Klavye (Sanal)' : `Türkçe ${prof.preferredLayout || 'F'} Klavye (Sistem)`;

    const failReasons = [];
    if (!r.critBaraj) failReasons.push(state.durationSec === 180 ? `90 net kelime barajı altı (${ev.correctWords}/90)` : `3 dk tahmini 90 barajı altı (${r.projected3Min})`);
    if (!r.critErrorRatio) failReasons.push(`2027 %25 yanlış kelime sınırı aşıldı (%${ev.errorRatio})`);
    if (!r.critWordSkip) failReasons.push(`22+ kelime atlama nedeniyle anlam bütünlüğü bozuldu (${ev.skippedWords} atlama)`);

    const verdictHtml = r.passed
      ? `<div class="res-verdict verdict-pass">🏛️ RESMİ SONUÇ: BAŞARILI! (${ev.correctWords} Net Kelime)</div>`
      : `<div class="res-verdict verdict-fail">❌ RESMİ SONUÇ: BAŞARISIZ — ${failReasons.join(' · ')}</div>`;

    const weakEntries = Object.entries(ev.keyMap)
      .filter(([, st]) => st.misses > 0)
      .sort((a, b) => b[1].misses - a[1].misses)
      .slice(0, 6);

    const diffHtml = ev.items.length > 0
      ? ev.items.map(it => {
          if (it.kind === 'ok') {
            return `<span class="df-ok">${escapeHtml(it.typed)}</span>`;
          }
          if (it.kind === 'skipped') {
            return `<span class="df-skip" title="Atlanan kelime">[atlandı: ${escapeHtml(it.expected)}]</span>`;
          }
          if (it.kind === 'extra_word' || (it.kind === 'mixed_error' && !it.expected)) {
            return `<span class="df-err" title="Karışık / Tekrar Hata (metinde yok)"><s>${escapeHtml(it.typed)}</s></span>`;
          }
          return `<span class="df-err" title="${errorLabelTr(it.kind)} — Doğrusu: ${escapeHtml(it.expected)}"><s>${escapeHtml(it.typed)}</s><em>${escapeHtml(it.expected)}</em></span>`;
        }).join(' ') + (ev.unfinishedIgnored
          ? ` <span class="df-unfinished" title="Süre biterken yarım kalan son kelime resmi kılavuza göre hata sayılmaz">${escapeHtml(ev.unfinishedIgnored.typed)}… <small>(yarım · hatasız)</small></span>`
          : '')
      : '<span class="muted-note">Hiç kelime yazılmadı.</span>';

    const taxonomyItems = [
      { label: 'Fazla Vuruş', val: bd.extra_char },
      { label: 'Eksik Vuruş', val: bd.missing_char },
      { label: 'Harf Yer Değiştirme', val: bd.transposition },
      { label: 'Karakter Hatası', val: bd.char_typo },
      { label: 'Kelime Bölme', val: bd.split },
      { label: 'Kelime Birleştirme', val: bd.merged },
      { label: 'Fazla Boşluk', val: bd.extra_space },
      { label: 'Karışık / Tekrar', val: bd.mixed_error },
      { label: 'Atlanan Kelime', val: bd.skipped }
    ];

    state.dom.result.innerHTML = `
      <div class="result-card official-result-card">
        <!-- Official BİGM Onparmak Protocol Header -->
        <div class="tutanak-header">
          <div class="th-title">
            <strong>T.C. ADALET BAKANLIĞI · UYGULAMALI KLAVYE SINAVI SONUÇ TUTANAĞI</strong>
            <small>BİGM Onparmak 2027 Yönetmelik Simülasyonu · Kelime Bazlı Değerlendirme Esastır</small>
          </div>
          <div class="th-meta mono">
            <span>Aday: <strong>${escapeHtml(prof.name)}</strong></span>
            <span>Tarih: <strong>${nowStr}</strong></span>
            <span>Klavye: <strong>${kbLabel}</strong></span>
            <span>Metin: <strong>${escapeHtml(state.currentTextObj ? (state.currentTextObj.code || state.currentTextObj.title) : 'PGM')}</strong></span>
          </div>
        </div>

        <div class="result-top">
          ${verdictHtml}
          <span class="xp-pill">+${r.xpGain} XP</span>
        </div>

        <!-- Official 2027 Regulations Criteria Grid -->
        <div class="official-criteria-grid">
          <div class="oc-pill ${r.critBaraj ? 'oc-pass' : 'oc-fail'}">
            <span>${r.critBaraj ? '✓' : '✕'} 90 Kelime Barajı (Tekrarsız)</span>
            <strong class="mono">${state.durationSec === 180 ? `${ev.correctWords} / 90` : `~${r.projected3Min} / 90`}</strong>
          </div>
          <div class="oc-pill ${r.critErrorRatio ? 'oc-pass' : 'oc-fail'}">
            <span>${r.critErrorRatio ? '✓' : '✕'} 2027 %25 Hata Sınırı</span>
            <strong class="mono">%${ev.errorRatio} / %25</strong>
          </div>
          <div class="oc-pill ${r.critWordSkip ? 'oc-pass' : 'oc-fail'}">
            <span>${r.critWordSkip ? '✓' : '✕'} Kelime Atlama (Maks 21)</span>
            <strong class="mono">${ev.skippedWords} / 21</strong>
          </div>
          <div class="oc-pill ${r.critLineSkip ? 'oc-pass' : 'oc-warn'}">
            <span>${r.critLineSkip ? '✓' : '⚠️'} Görsel Satır Atlama (Bilgi)</span>
            <strong class="mono">${ev.skippedLines} satır</strong>
          </div>
        </div>

        <!-- Split Official Word-Based (Primary) vs Keystroke-Based (Informational) -->
        <div class="result-kpis">
          <div class="rkpi"><span>Doğru Kelime (Esas)</span><strong class="mono accent">${ev.correctWords}</strong></div>
          <div class="rkpi"><span>Yanlış Kelime</span><strong class="mono danger">${ev.wrongWords}</strong></div>
          <div class="rkpi"><span>Toplam Kelime</span><strong class="mono">${ev.totalEvaluatedWords}</strong></div>
          <div class="rkpi"><span>Doğruluk</span><strong class="mono success">%${ev.accuracy}</strong></div>
          <div class="rkpi"><span>Vuruş (Bilgi)</span><strong class="mono">${r.rawChars} <small>(${r.cpm}/dk)</small></strong></div>
          <div class="rkpi"><span>Silme (⌫)</span><strong class="mono">${state.backspaceCount}</strong></div>
        </div>

        <!-- 8 Official BİGM Error Types -->
        <div class="err-taxonomy-box">
          <div class="rcb-title">Resmi 8 Hata Türü Dökümü (Adalet Bakanlığı BİGM Onparmak Kılavuzu)</div>
          <div class="err-tax-grid">
            ${taxonomyItems.map(t => `
              <div class="et-chip ${t.val > 0 ? 'has-err' : ''}">
                <span>${t.label}</span>
                <strong class="mono">${t.val}</strong>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Word-by-Word Official Diff Comparison -->
        <div class="official-diff-box">
          <div class="rcb-title">Kelime Kelime Resmi Karşılaştırma (Hatalı kelimenin üzerine gelerek türünü gör)</div>
          <div class="official-diff-stream mono">${diffHtml}</div>
        </div>

        <!-- Speed Chart -->
        <div class="result-chart-box">
          <div class="rcb-title">Hız & Tempo Grafiği (KPM)</div>
          ${buildSessionChartSvg(state.wpmSamples)}
        </div>

        ${weakEntries.length > 0 ? `
          <div class="result-weak-row">
            <span class="rw-label">En Çok Hata Yapılan Tuşlar:</span>
            <div class="rw-chips">
              ${weakEntries.map(([ch, st]) => `<span class="weak-chip"><kbd>${ch}</kbd> <small>${st.misses} hata</small></span>`).join('')}
            </div>
            <button class="btn-ghost btn-xs" id="res-drill-weak">🎯 Bu Tuşlarla Çalış</button>
          </div>
        ` : '<div class="result-perfect-note">💎 Harika! Bu sınavda kayda değer bir tuş hatası tespit edilmedi.</div>'}

        <div id="ad-slot-post-exam" class="ad-slot-container no-print"></div>

        <p style="font-size:0.74rem;color:var(--text-dim);margin:8px 0 12px;text-align:center">
          Bilgi Notu: Bu tutanak KatipPusula çalışma simülasyonu tarafından üretilmiştir; resmi kurum belgesi niteliği taşımaz.
        </p>

        <div class="result-actions no-print">
          ${r.wasCoach ? '<button class="btn-primary" id="res-back-coach">🧠 Kişisel Koç Raporuna Dön →</button>' : '<button class="btn-primary" id="res-next">🎲 Yeni Sınav Metniyle Devam Et</button>'}
          <button class="btn-secondary" id="res-retry">↺ Aynı Metni Tekrarla</button>
          ${(state.currentTextObj && state.currentTextObj.code && KA.metinSlugs && KA.metinSlugs[state.currentTextObj.code]) ? `<a class="btn-secondary" href="/metin/${KA.metinSlugs[state.currentTextObj.code]}" style="text-decoration:none">📊 Zorluk Analizi</a>` : ''}
          <button class="btn-secondary" id="res-print">🖨️ Tutanağı Yazdır / PDF</button>
          <button class="btn-secondary" id="res-share">📤 Sonucu Paylaş</button>
          <button class="btn-ghost" id="res-duel">⚔️ Online Düello</button>
          ${!r.wasCoach ? '<button class="btn-ghost" id="res-open-coach">🧠 Koç Analizi</button>' : ''}
        </div>
      </div>
    `;

    state.runSeq += 1;
    syncPracticeRoute('result', { correctWords: ev.correctWords });
    state.dom.result.classList.remove('hidden');
    const resAdSlot = state.dom.result.querySelector('#ad-slot-post-exam');
    if (resAdSlot && KA.ads) {
      KA.ads.mountSlot(resAdSlot, 'postExamResult', 'Sınav Sonuç Tutanağı Altı Reklam Alanı (Responsive Display)');
    }
    state.dom.result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const printBtn = state.dom.result.querySelector('#res-print');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    const shareBtn = state.dom.result.querySelector('#res-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const shareUrl = window.location.origin && window.location.origin.startsWith('http')
          ? window.location.origin
          : 'KatipPusula';
        const msg = `⚖️ KatipPusula 2027 Sınav Simülasyonunda ${ev.correctWords} net kelime (%${ev.accuracy} doğruluk, ${r.wpm} KPM) yazdım! Sen kaç yaparsın? 👉 ${shareUrl}`;
        if (navigator.share) {
          navigator.share({ title: 'KatipPusula Sınav Sonucum', text: msg, url: shareUrl }).catch(() => {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).then(() => {
            KA.app.showToast('📤', 'Sonuç Kopyalandı!', 'WhatsApp veya Telegram grubuna yapıştırıp arkadaşlarına meydan okuyabilirsin.');
          }).catch(() => {});
        }
      });
    }

    const backCoachBtn = state.dom.result.querySelector('#res-back-coach');
    if (backCoachBtn) {
      backCoachBtn.addEventListener('click', () => {
        state.coachAssignment = null;
        state.dom.coachBanner.classList.add('hidden');
        KA.app.switchTab('coach');
      });
    }
    const openCoachBtn = state.dom.result.querySelector('#res-open-coach');
    if (openCoachBtn) openCoachBtn.addEventListener('click', () => KA.app.switchTab('coach'));
    const nextBtn = state.dom.result.querySelector('#res-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (state.category === 'ozel') resetRun();
        else loadNewText();
        focusTextarea();
      });
    }
    state.dom.result.querySelector('#res-retry').addEventListener('click', () => {
      resetRun();
      syncPracticeRoute('text');
      focusTextarea();
    });
    state.dom.result.querySelector('#res-duel').addEventListener('click', () => KA.app.switchTab('duel'));
    const drillBtn = state.dom.result.querySelector('#res-drill-weak');
    if (drillBtn) {
      drillBtn.addEventListener('click', () => {
        const keys = weakEntries.map(([ch]) => ch);
        const drillText = KA.texts.generateWeakKeyDrill(keys);
        loadSpecificText(`Zayıf Tuş Egzersizi (${keys.join(', ')})`, drillText, 60, false);
      });
    }
  }

  // ======================================================
  // ARCHIVE BROWSER
  // ======================================================
  function renderArchiveList() {
    if (!KA.archive || !state.dom.archiveGrid) return;
    const all = KA.archive.getAllArchiveTexts();
    const prof = KA.storage.getProfile();
    const ct = prof.coachTelemetry;
    const favs = new Set(ct.favoriteTextIds || []);
    const q = KA.texts.toTurkishLower(state.archiveSearch || '');

    if (state.dom.archiveTotal) state.dom.archiveTotal.textContent = String(all.length);

    const filtered = all.filter(item => {
      if (state.archiveFilter === 'fav' && !favs.has(item.id)) return false;
      else if (state.archiveFilter !== 'all' && state.archiveFilter !== 'fav' && item.category !== state.archiveFilter) return false;
      if (q) {
        const hay = KA.texts.toTurkishLower((item.title || '') + ' ' + (item.code || '') + ' ' + (item.text || '').slice(0, 120));
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      state.dom.archiveGrid.innerHTML = '<div class="ad-empty">Bu filtrede eşleşen metin bulunamadı. Farklı bir kategori seç veya kendi metnini içe aktar!</div>';
      return;
    }

    state.dom.archiveGrid.innerHTML = filtered.map(item => {
      const wCount = KA.archive.countWords(item.text);
      const best = ct.textBestScores && ct.textBestScores[item.id];
      const isFav = favs.has(item.id);
      const isCustom = item.category === 'ozel_arsiv';
      return `
        <div class="ad-card ${best ? 'ad-solved' : ''}">
          <div class="ad-card-top">
            <span class="ad-code mono">${item.code || item.category.toUpperCase()}</span>
            <span class="ad-wcount mono">${wCount} kelime</span>
            <button class="ad-fav-btn ${isFav ? 'fav' : ''}" data-fav="${item.id}" title="Favorilere ekle/çıkar">${isFav ? '★' : '☆'}</button>
          </div>
          <h4>${item.title}</h4>
          <p class="ad-preview">${item.text.slice(0, 108)}...</p>
          <div class="ad-card-foot">
            ${best ? `<span class="ad-best mono">✓ En iyi: ${best.words} kel/3dk (%${best.accuracy})</span>` : `<span class="ad-era">${item.era || 'Sınav Metni'}</span>`}
            <div class="ad-foot-btns">
              ${(item.code && KA.metinSlugs && KA.metinSlugs[item.code]) ? `<a class="btn-ghost btn-xs" href="/metin/${KA.metinSlugs[item.code]}" style="text-decoration:none" title="Zorluk puanı ve sık hatalı kelimeler">📊 Analiz</a>` : ''}
              ${isCustom ? `<button class="btn-ghost btn-xs" data-del-usr="${item.id}" title="Sil">🗑️</button>` : ''}
              <button class="btn-primary btn-xs" data-pick-txt="${item.id}">Seç & Çalış</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    state.dom.archiveGrid.querySelectorAll('[data-pick-txt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const picked = all.find(t => t.id === btn.dataset.pickTxt);
        if (!picked) return;
        loadArchiveText(picked, state.durationSec || 180, state.imlali);
        state.dom.archiveDrawer.classList.add('hidden');
        state.dom.root.querySelector('#prac-archive-toggle').classList.remove('active');
      });
    });

    state.dom.archiveGrid.querySelectorAll('[data-fav]').forEach(btn => {
      btn.addEventListener('click', () => {
        KA.storage.toggleFavoriteText(btn.dataset.fav);
        renderArchiveList();
      });
    });

    state.dom.archiveGrid.querySelectorAll('[data-del-usr]').forEach(btn => {
      btn.addEventListener('click', () => {
        KA.storage.deleteCustomArchiveText(btn.dataset.delUsr);
        renderArchiveList();
      });
    });
  }

  function syncControlPills() {
    state.dom.root.querySelectorAll('.pill-group[data-group="duration"] .pill-btn').forEach(b => {
      b.classList.toggle('active', parseInt(b.dataset.val, 10) === state.durationSec);
    });
    state.dom.root.querySelectorAll('.pill-group[data-group="imla"] .pill-btn').forEach(b => {
      b.classList.toggle('active', (b.dataset.val === '1') === state.imlali);
    });
    state.dom.root.querySelectorAll('.pill-group[data-group="examStyle"] .pill-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.val === state.examStyle);
    });
  }

  function onTabActivate() {
    renderGuideKeyboard();
    const p = KA.storage.getProfile();
    const dw = (p.coachTelemetry && p.coachTelemetry.dailyWorkout && p.coachTelemetry.dailyWorkout.completedSteps) || [];
    const sub = state.dom.root && state.dom.root.querySelector('#prac-disc-coach-sub');
    if (sub) sub.textContent = `Günlük program: ${dw.length}/4 adım · Biyometrik analiz`;
    const badge = state.dom.root && state.dom.root.querySelector('#prac-archive-badge');
    if (badge && KA.archive) badge.textContent = String(KA.archive.getAllArchiveTexts().length);
    if (!state.finished) {
      setTimeout(() => focusTextarea(), 50);
    }
  }

  window.KA.practice = {
    init,
    onTabActivate,
    loadSpecificText,
    loadArchiveText,
    loadCoachAssignment,
    renderGuideKeyboard,
    evaluateOfficialExam,
    getCurrentTextObj: () => state.currentTextObj,
    getCurrentRoute: () => getPracticeRouteInfo('text')
  };
})();
