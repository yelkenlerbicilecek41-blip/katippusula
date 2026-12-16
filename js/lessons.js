(function () {
  window.KA = window.KA || {};

  const state = {
    layout: 'F',
    activeLesson: null,
    chars: [],
    pos: 0,
    mistakes: 0,
    totalKeys: 0,
    startedAt: 0,
    finished: false,
    keyMap: {},
    kbCtrl: null,
    dom: {}
  };

  function init(root) {
    state.dom.root = root;
    state.layout = KA.storage.getProfile().preferredLayout || 'F';
    renderShell();
    bindEvents();
    selectLesson(KA.texts.LESSONS[state.layout][0]);
  }

  function renderShell() {
    const root = state.dom.root;
    root.innerHTML = `
      <div class="lessons-layout">
        <div class="lessons-sidebar">
          <div class="ls-head">
            <h3>On Parmak Dersleri</h3>
            <div class="pill-group" id="ls-layout-toggle">
              <button class="pill-btn ${state.layout === 'F' ? 'active' : ''}" data-layout="F">F Klavye</button>
              <button class="pill-btn ${state.layout === 'Q' ? 'active' : ''}" data-layout="Q">Q Klavye</button>
            </div>
          </div>
          <button class="weak-drill-banner" id="ls-weak-btn">
            <span>🎯</span>
            <div>
              <strong>Zayıf Tuş Özel Dersi</strong>
              <small>Hata geçmişine göre otomatik üretilir</small>
            </div>
          </button>
          <div class="ls-list" id="ls-list"></div>
        </div>

        <div class="lessons-main">
          <div class="ls-active-head">
            <div>
              <span class="ls-badge" id="ls-badge">F KLAVYE · DERS 1</span>
              <h2 id="ls-title">Ders Başlığı</h2>
              <p class="ls-sub" id="ls-sub"></p>
            </div>
            <div class="ls-mini-stats">
              <div class="lms-item"><span>Hız</span><strong class="mono" id="ls-wpm">0 KPM</strong></div>
              <div class="lms-item"><span>Doğruluk</span><strong class="mono success" id="ls-acc">%100</strong></div>
              <div class="lms-item"><span>İlerleme</span><strong class="mono accent" id="ls-prog">0%</strong></div>
            </div>
          </div>

          <div class="ls-progress-track">
            <div class="ls-progress-fill" id="ls-prog-bar" style="width:0%"></div>
          </div>

          <div class="ls-stage" id="ls-stage" tabindex="0">
            <div class="ls-ribbon" id="ls-ribbon"></div>
            <input type="text" id="ls-input" class="hidden-type-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          </div>

          <div class="ls-controls-row">
            <label class="checkbox-inline">
              <input type="checkbox" id="ls-virtual-toggle" /> Fiziksel klavyemi seçili düzene (<span id="ls-vkb-label">F</span>) dönüştür
            </label>
            <button class="btn-ghost btn-sm" id="ls-restart">↺ Dersi Sıfırla</button>
          </div>

          <div class="ls-kb-wrap" id="ls-kb-wrap"></div>

          <div class="ls-complete-card hidden" id="ls-complete"></div>
        </div>
      </div>
    `;

    state.dom.list = root.querySelector('#ls-list');
    state.dom.badge = root.querySelector('#ls-badge');
    state.dom.title = root.querySelector('#ls-title');
    state.dom.sub = root.querySelector('#ls-sub');
    state.dom.wpm = root.querySelector('#ls-wpm');
    state.dom.acc = root.querySelector('#ls-acc');
    state.dom.prog = root.querySelector('#ls-prog');
    state.dom.progBar = root.querySelector('#ls-prog-bar');
    state.dom.stage = root.querySelector('#ls-stage');
    state.dom.ribbon = root.querySelector('#ls-ribbon');
    state.dom.input = root.querySelector('#ls-input');
    state.dom.kbWrap = root.querySelector('#ls-kb-wrap');
    state.dom.complete = root.querySelector('#ls-complete');
    state.dom.virtualToggle = root.querySelector('#ls-virtual-toggle');
    state.dom.vkbLabel = root.querySelector('#ls-vkb-label');

    const profile = KA.storage.getProfile();
    state.dom.virtualToggle.checked = profile.virtualKeyboard === state.layout;
    state.dom.vkbLabel.textContent = state.layout;

    renderLessonList();
  }

  function renderLessonList() {
    const profile = KA.storage.getProfile();
    const lessons = KA.texts.LESSONS[state.layout] || [];
    state.dom.list.innerHTML = lessons.map((ls) => {
      const stars = profile.lessonStars[ls.id] || 0;
      const starStr = [1, 2, 3].map(i => `<span class="star ${i <= stars ? 'lit' : ''}">★</span>`).join('');
      const isActive = state.activeLesson && state.activeLesson.id === ls.id;
      return `
        <button class="ls-item ${isActive ? 'active' : ''}" data-id="${ls.id}">
          <div class="ls-item-top">
            <span class="ls-item-title">${ls.title}</span>
            <span class="ls-stars">${starStr}</span>
          </div>
          <span class="ls-item-sub">${ls.subtitle}</span>
        </button>
      `;
    }).join('');
  }

  function bindEvents() {
    const root = state.dom.root;

    root.querySelector('#ls-layout-toggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn) return;
      state.layout = btn.dataset.layout;
      root.querySelectorAll('#ls-layout-toggle .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.dom.vkbLabel.textContent = state.layout;
      KA.storage.updateSettings({ preferredLayout: state.layout });
      renderLessonList();
      selectLesson(KA.texts.LESSONS[state.layout][0]);
    });

    state.dom.list.addEventListener('click', (e) => {
      const item = e.target.closest('.ls-item');
      if (!item) return;
      const lessons = KA.texts.LESSONS[state.layout];
      const found = lessons.find(l => l.id === item.dataset.id);
      if (found) selectLesson(found);
    });

    root.querySelector('#ls-weak-btn').addEventListener('click', () => {
      const weak = KA.storage.getWeakKeys(6);
      const keys = weak.length >= 2 ? weak.map(w => w.ch) : ['ğ', 'ş', 'ç', 'ö', 'ü', 'ı'];
      const customLesson = {
        id: 'weak-custom',
        title: 'Zayıf Tuş Özel Antrenmanı',
        subtitle: `Odak tuşlar: ${keys.join(' · ')}`,
        keys,
        targetWpm: 28,
        text: KA.texts.generateWeakKeyDrill(keys)
      };
      selectLesson(customLesson);
    });

    root.querySelector('#ls-restart').addEventListener('click', () => {
      if (state.activeLesson) selectLesson(state.activeLesson);
    });

    state.dom.virtualToggle.addEventListener('change', () => {
      const checked = state.dom.virtualToggle.checked;
      KA.storage.updateSettings({ virtualKeyboard: checked ? state.layout : 'system' });
      focusInput();
    });

    state.dom.stage.addEventListener('click', () => focusInput());

    document.addEventListener('keydown', (e) => {
      if (KA.app && KA.app.getActiveTab() !== 'lessons') return;
      if (state.finished) return;
      if (document.activeElement !== state.dom.input && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
        focusInput();
      }
    });

    state.dom.input.addEventListener('keydown', (e) => {
      if (state.finished) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (state.activeLesson) selectLesson(state.activeLesson);
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        return;
      }
      if (state.dom.virtualToggle.checked) {
        const mapped = KA.keyboards.mapPhysicalKey(e, state.layout);
        if (mapped !== null) {
          e.preventDefault();
          processChar(mapped);
        }
      }
    });

    state.dom.input.addEventListener('input', () => {
      if (state.finished) {
        state.dom.input.value = '';
        return;
      }
      if (state.dom.virtualToggle.checked) {
        state.dom.input.value = '';
        return;
      }
      const val = state.dom.input.value;
      state.dom.input.value = '';
      for (const ch of val) {
        processChar(ch);
      }
    });
  }

  function selectLesson(lesson) {
    state.activeLesson = lesson;
    state.chars = Array.from(lesson.text);
    state.pos = 0;
    state.mistakes = 0;
    state.totalKeys = 0;
    state.startedAt = 0;
    state.finished = false;
    state.keyMap = {};

    state.dom.badge.textContent = `${state.layout} KLAVYE · HEDEF ${lesson.targetWpm} KPM`;
    state.dom.title.textContent = lesson.title;
    state.dom.sub.textContent = lesson.subtitle;
    state.dom.complete.classList.add('hidden');
    state.dom.stage.classList.remove('hidden');

    renderLessonList();
    renderRibbon();
    updateStats();

    state.kbCtrl = KA.keyboards.renderKeyboard(state.dom.kbWrap, state.layout, {
      showHintBar: true,
      showLegend: true
    });
    if (state.kbCtrl && state.chars.length > 0) {
      state.kbCtrl.highlightChar(state.chars[0]);
    }
    focusInput();
  }

  function renderRibbon() {
    // Show a clean focused window around current pos (18 chars behind, 46 chars ahead)
    const start = Math.max(0, state.pos - 18);
    const end = Math.min(state.chars.length, start + 64);
    let html = '';
    for (let i = start; i < end; i++) {
      const ch = state.chars[i];
      const disp = ch === ' ' ? '␣' : ch;
      let cls = 'lr-ch';
      if (i < state.pos) cls += ' done';
      else if (i === state.pos) cls += ' cur';
      if (ch === ' ') cls += ' sp';
      html += `<span class="${cls}">${disp}</span>`;
    }
    state.dom.ribbon.innerHTML = html;
  }

  function processChar(ch) {
    if (!state.startedAt) state.startedAt = performance.now();
    const expected = state.chars[state.pos];
    if (expected === undefined) return;

    state.totalKeys += 1;
    const ok = ch === expected;
    const k = expected.toLocaleLowerCase('tr-TR');
    if (!state.keyMap[k]) state.keyMap[k] = { hits: 0, misses: 0 };

    if (ok) {
      state.keyMap[k].hits += 1;
      state.pos += 1;
      KA.sound.keyClick();
      if (state.kbCtrl) state.kbCtrl.flashChar(ch, true);
    } else {
      state.keyMap[k].misses += 1;
      state.mistakes += 1;
      KA.sound.keyError();
      if (state.kbCtrl) state.kbCtrl.flashChar(ch, false);
      state.dom.stage.classList.remove('shake');
      void state.dom.stage.offsetWidth;
      state.dom.stage.classList.add('shake');
    }

    updateStats();

    if (state.pos >= state.chars.length) {
      completeLesson();
      return;
    }

    renderRibbon();
    if (state.kbCtrl) state.kbCtrl.highlightChar(state.chars[state.pos]);
  }

  function updateStats() {
    const elapsedMin = state.startedAt ? Math.max(0.05, (performance.now() - state.startedAt) / 60000) : 1;
    const wpm = state.startedAt ? Math.round((state.pos / 5) / elapsedMin) : 0;
    const acc = state.totalKeys > 0
      ? Math.max(0, Math.round(((state.totalKeys - state.mistakes) / state.totalKeys) * 100))
      : 100;
    const pct = state.chars.length > 0 ? Math.round((state.pos / state.chars.length) * 100) : 0;

    state.dom.wpm.textContent = `${wpm} KPM`;
    state.dom.acc.textContent = `%${acc}`;
    state.dom.prog.textContent = `%${pct}`;
    state.dom.progBar.style.width = `${pct}%`;
  }

  function completeLesson() {
    state.finished = true;
    const elapsedMin = Math.max(0.05, (performance.now() - state.startedAt) / 60000);
    const wpm = Math.round((state.chars.length / 5) / elapsedMin);
    const acc = state.totalKeys > 0
      ? Math.max(0, Math.round(((state.totalKeys - state.mistakes) / state.totalKeys) * 100))
      : 100;

    let stars = 1;
    if (acc >= 92) stars = 2;
    if (acc >= 96 && wpm >= state.activeLesson.targetWpm) stars = 3;

    const xpGain = KA.storage.recordLessonComplete(state.activeLesson.id, stars, wpm, acc, state.keyMap);
    KA.sound.victory();
    renderLessonList();

    const lessons = KA.texts.LESSONS[state.layout];
    const curIdx = lessons.findIndex(l => l.id === state.activeLesson.id);
    const nextLesson = curIdx >= 0 && curIdx < lessons.length - 1 ? lessons[curIdx + 1] : null;

    state.dom.complete.innerHTML = `
      <div class="ls-done-stars">${[1, 2, 3].map(i => `<span class="big-star ${i <= stars ? 'lit' : ''}">★</span>`).join('')}</div>
      <h3>Ders Tamamlandı!</h3>
      <p class="ls-done-meta">Hız: <strong>${wpm} KPM</strong> · Doğruluk: <strong>%${acc}</strong> · <span class="xp-pill">+${xpGain} XP</span></p>
      <div class="ls-done-actions">
        ${nextLesson ? '<button class="btn-primary" id="ls-next-btn">Sonraki Ders →</button>' : ''}
        <button class="btn-secondary" id="ls-again-btn">↺ Tekrarla</button>
      </div>
    `;
    state.dom.complete.classList.remove('hidden');

    const nextBtn = state.dom.complete.querySelector('#ls-next-btn');
    if (nextBtn && nextLesson) {
      nextBtn.addEventListener('click', () => selectLesson(nextLesson));
    }
    state.dom.complete.querySelector('#ls-again-btn').addEventListener('click', () => {
      selectLesson(state.activeLesson);
    });
  }

  function focusInput() {
    if (state.dom.input && !state.finished) {
      state.dom.input.focus({ preventScroll: true });
    }
  }

  function onTabActivate() {
    renderLessonList();
    setTimeout(() => focusInput(), 50);
  }

  window.KA.lessons = {
    init,
    onTabActivate
  };
})();
