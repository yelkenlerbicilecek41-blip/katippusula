(function () {
  window.KA = window.KA || {};

  // Finger codes:
  // LP: Sol Serçe, LR: Sol Yüzük, LM: Sol Orta, LI: Sol İşaret
  // TH: Başparmak
  // RI: Sağ İşaret, RM: Sağ Orta, RR: Sağ Yüzük, RP: Sağ Serçe
  const FINGER_META = {
    LP: { name: 'Sol Serçe', color: '#f43f5e' },
    LR: { name: 'Sol Yüzük', color: '#f97316' },
    LM: { name: 'Sol Orta', color: '#eab308' },
    LI: { name: 'Sol İşaret', color: '#10b981' },
    TH: { name: 'Başparmak', color: '#64748b' },
    RI: { name: 'Sağ İşaret', color: '#06b6d4' },
    RM: { name: 'Sağ Orta', color: '#3b82f6' },
    RR: { name: 'Sağ Yüzük', color: '#8b5cf6' },
    RP: { name: 'Sağ Serçe', color: '#ec4899' }
  };

  // TS 2117 Official Turkish F Keyboard
  const LAYOUT_F = [
    [
      { code: 'Backquote', n: '+', s: '*', f: 'LP', isLetter: false },
      { code: 'Digit1', n: '1', s: '!', f: 'LP', isLetter: false },
      { code: 'Digit2', n: '2', s: '"', f: 'LR', isLetter: false },
      { code: 'Digit3', n: '3', s: '^', f: 'LM', isLetter: false },
      { code: 'Digit4', n: '4', s: '$', f: 'LI', isLetter: false },
      { code: 'Digit5', n: '5', s: '%', f: 'LI', isLetter: false },
      { code: 'Digit6', n: '6', s: '&', f: 'RI', isLetter: false },
      { code: 'Digit7', n: '7', s: "'", f: 'RI', isLetter: false },
      { code: 'Digit8', n: '8', s: '(', f: 'RM', isLetter: false },
      { code: 'Digit9', n: '9', s: ')', f: 'RR', isLetter: false },
      { code: 'Digit0', n: '0', s: '=', f: 'RP', isLetter: false },
      { code: 'Minus', n: '/', s: '?', f: 'RP', isLetter: false },
      { code: 'Equal', n: '-', s: '_', f: 'RP', isLetter: false },
      { code: 'Backspace', n: '⌫', s: '⌫', f: 'RP', wide: 1.7, special: true }
    ],
    [
      { code: 'Tab', n: 'Tab', s: 'Tab', f: 'LP', wide: 1.4, special: true },
      { code: 'KeyQ', n: 'f', s: 'F', f: 'LP', isLetter: true },
      { code: 'KeyW', n: 'g', s: 'G', f: 'LR', isLetter: true },
      { code: 'KeyE', n: 'ğ', s: 'Ğ', f: 'LM', isLetter: true },
      { code: 'KeyR', n: 'ı', s: 'I', f: 'LI', isLetter: true },
      { code: 'KeyT', n: 'o', s: 'O', f: 'LI', isLetter: true },
      { code: 'KeyY', n: 'd', s: 'D', f: 'RI', isLetter: true },
      { code: 'KeyU', n: 'r', s: 'R', f: 'RI', isLetter: true },
      { code: 'KeyI', n: 'n', s: 'N', f: 'RM', isLetter: true },
      { code: 'KeyO', n: 'h', s: 'H', f: 'RR', isLetter: true },
      { code: 'KeyP', n: 'p', s: 'P', f: 'RP', isLetter: true },
      { code: 'BracketLeft', n: 'q', s: 'Q', f: 'RP', isLetter: true },
      { code: 'BracketRight', n: 'w', s: 'W', f: 'RP', isLetter: true },
      { code: 'Backslash', n: 'x', s: 'X', f: 'RP', isLetter: true, wide: 1.3 }
    ],
    [
      { code: 'CapsLock', n: 'Caps', s: 'Caps', f: 'LP', wide: 1.7, special: true },
      { code: 'KeyA', n: 'u', s: 'U', f: 'LP', isLetter: true, home: true },
      { code: 'KeyS', n: 'i', s: 'İ', f: 'LR', isLetter: true, home: true },
      { code: 'KeyD', n: 'e', s: 'E', f: 'LM', isLetter: true, home: true },
      { code: 'KeyF', n: 'a', s: 'A', f: 'LI', isLetter: true, home: true, bump: true },
      { code: 'KeyG', n: 'ü', s: 'Ü', f: 'LI', isLetter: true },
      { code: 'KeyH', n: 't', s: 'T', f: 'RI', isLetter: true },
      { code: 'KeyJ', n: 'k', s: 'K', f: 'RI', isLetter: true, home: true, bump: true },
      { code: 'KeyK', n: 'm', s: 'M', f: 'RM', isLetter: true, home: true },
      { code: 'KeyL', n: 'l', s: 'L', f: 'RR', isLetter: true, home: true },
      { code: 'Semicolon', n: 'y', s: 'Y', f: 'RP', isLetter: true, home: true },
      { code: 'Quote', n: 'ş', s: 'Ş', f: 'RP', isLetter: true },
      { code: 'Enter', n: '↵', s: '↵', f: 'RP', wide: 1.9, special: true }
    ],
    [
      { code: 'ShiftLeft', n: 'Shift', s: 'Shift', f: 'LP', wide: 2.1, special: true },
      { code: 'KeyZ', n: 'j', s: 'J', f: 'LP', isLetter: true },
      { code: 'KeyX', n: 'ö', s: 'Ö', f: 'LR', isLetter: true },
      { code: 'KeyC', n: 'v', s: 'V', f: 'LM', isLetter: true },
      { code: 'KeyV', n: 'c', s: 'C', f: 'LI', isLetter: true },
      { code: 'KeyB', n: 'ç', s: 'Ç', f: 'LI', isLetter: true },
      { code: 'KeyN', n: 'z', s: 'Z', f: 'RI', isLetter: true },
      { code: 'KeyM', n: 's', s: 'S', f: 'RI', isLetter: true },
      { code: 'Comma', n: 'b', s: 'B', f: 'RM', isLetter: true },
      { code: 'Period', n: '.', s: ':', f: 'RR', isLetter: false },
      { code: 'Slash', n: ',', s: ';', f: 'RP', isLetter: false },
      { code: 'ShiftRight', n: 'Shift', s: 'Shift', f: 'RP', wide: 2.5, special: true }
    ],
    [
      { code: 'Space', n: ' ', s: ' ', label: 'BOŞLUK', f: 'TH', wide: 7.5, isSpace: true }
    ]
  ];

  // Official Turkish Q Keyboard
  const LAYOUT_Q = [
    [
      { code: 'Backquote', n: '"', s: 'é', f: 'LP', isLetter: false },
      { code: 'Digit1', n: '1', s: '!', f: 'LP', isLetter: false },
      { code: 'Digit2', n: '2', s: "'", f: 'LR', isLetter: false },
      { code: 'Digit3', n: '3', s: '^', f: 'LM', isLetter: false },
      { code: 'Digit4', n: '4', s: '+', f: 'LI', isLetter: false },
      { code: 'Digit5', n: '5', s: '%', f: 'LI', isLetter: false },
      { code: 'Digit6', n: '6', s: '&', f: 'RI', isLetter: false },
      { code: 'Digit7', n: '7', s: '/', f: 'RI', isLetter: false },
      { code: 'Digit8', n: '8', s: '(', f: 'RM', isLetter: false },
      { code: 'Digit9', n: '9', s: ')', f: 'RR', isLetter: false },
      { code: 'Digit0', n: '0', s: '=', f: 'RP', isLetter: false },
      { code: 'Minus', n: '*', s: '?', f: 'RP', isLetter: false },
      { code: 'Equal', n: '-', s: '_', f: 'RP', isLetter: false },
      { code: 'Backspace', n: '⌫', s: '⌫', f: 'RP', wide: 1.7, special: true }
    ],
    [
      { code: 'Tab', n: 'Tab', s: 'Tab', f: 'LP', wide: 1.4, special: true },
      { code: 'KeyQ', n: 'q', s: 'Q', f: 'LP', isLetter: true },
      { code: 'KeyW', n: 'w', s: 'W', f: 'LR', isLetter: true },
      { code: 'KeyE', n: 'e', s: 'E', f: 'LM', isLetter: true },
      { code: 'KeyR', n: 'r', s: 'R', f: 'LI', isLetter: true },
      { code: 'KeyT', n: 't', s: 'T', f: 'LI', isLetter: true },
      { code: 'KeyY', n: 'y', s: 'Y', f: 'RI', isLetter: true },
      { code: 'KeyU', n: 'u', s: 'U', f: 'RI', isLetter: true },
      { code: 'KeyI', n: 'ı', s: 'I', f: 'RM', isLetter: true },
      { code: 'KeyO', n: 'o', s: 'O', f: 'RR', isLetter: true },
      { code: 'KeyP', n: 'p', s: 'P', f: 'RP', isLetter: true },
      { code: 'BracketLeft', n: 'ğ', s: 'Ğ', f: 'RP', isLetter: true },
      { code: 'BracketRight', n: 'ü', s: 'Ü', f: 'RP', isLetter: true },
      { code: 'Backslash', n: ',', s: ';', f: 'RP', isLetter: false, wide: 1.3 }
    ],
    [
      { code: 'CapsLock', n: 'Caps', s: 'Caps', f: 'LP', wide: 1.7, special: true },
      { code: 'KeyA', n: 'a', s: 'A', f: 'LP', isLetter: true, home: true },
      { code: 'KeyS', n: 's', s: 'S', f: 'LR', isLetter: true, home: true },
      { code: 'KeyD', n: 'd', s: 'D', f: 'LM', isLetter: true, home: true },
      { code: 'KeyF', n: 'f', s: 'F', f: 'LI', isLetter: true, home: true, bump: true },
      { code: 'KeyG', n: 'g', s: 'G', f: 'LI', isLetter: true },
      { code: 'KeyH', n: 'h', s: 'H', f: 'RI', isLetter: true },
      { code: 'KeyJ', n: 'j', s: 'J', f: 'RI', isLetter: true, home: true, bump: true },
      { code: 'KeyK', n: 'k', s: 'K', f: 'RM', isLetter: true, home: true },
      { code: 'KeyL', n: 'l', s: 'L', f: 'RR', isLetter: true, home: true },
      { code: 'Semicolon', n: 'ş', s: 'Ş', f: 'RP', isLetter: true, home: true },
      { code: 'Quote', n: 'i', s: 'İ', f: 'RP', isLetter: true },
      { code: 'Enter', n: '↵', s: '↵', f: 'RP', wide: 1.9, special: true }
    ],
    [
      { code: 'ShiftLeft', n: 'Shift', s: 'Shift', f: 'LP', wide: 2.1, special: true },
      { code: 'KeyZ', n: 'z', s: 'Z', f: 'LP', isLetter: true },
      { code: 'KeyX', n: 'x', s: 'X', f: 'LR', isLetter: true },
      { code: 'KeyC', n: 'c', s: 'C', f: 'LM', isLetter: true },
      { code: 'KeyV', n: 'v', s: 'V', f: 'LI', isLetter: true },
      { code: 'KeyB', n: 'b', s: 'B', f: 'LI', isLetter: true },
      { code: 'KeyN', n: 'n', s: 'N', f: 'RI', isLetter: true },
      { code: 'KeyM', n: 'm', s: 'M', f: 'RI', isLetter: true },
      { code: 'Comma', n: 'ö', s: 'Ö', f: 'RM', isLetter: true },
      { code: 'Period', n: 'ç', s: 'Ç', f: 'RR', isLetter: true },
      { code: 'Slash', n: '.', s: ':', f: 'RP', isLetter: false },
      { code: 'ShiftRight', n: 'Shift', s: 'Shift', f: 'RP', wide: 2.5, special: true }
    ],
    [
      { code: 'Space', n: ' ', s: ' ', label: 'BOŞLUK', f: 'TH', wide: 7.5, isSpace: true }
    ]
  ];

  // Build quick lookup tables
  function buildMaps(layout) {
    const byCode = {};
    const byChar = {};
    for (const row of layout) {
      for (const k of row) {
        byCode[k.code] = k;
        if (!k.special) {
          if (k.n && !byChar[k.n]) byChar[k.n] = { key: k, shifted: false };
          if (k.s && k.s !== k.n && !byChar[k.s]) byChar[k.s] = { key: k, shifted: true };
        }
      }
    }
    return { byCode, byChar };
  }

  const MAPS = {
    F: buildMaps(LAYOUT_F),
    Q: buildMaps(LAYOUT_Q)
  };

  function getLayout(type) {
    return type === 'Q' ? LAYOUT_Q : LAYOUT_F;
  }

  function mapPhysicalKey(event, virtualMode) {
    if (!virtualMode || virtualMode === 'system') return null;
    if (event.ctrlKey || event.metaKey || event.altKey) return null;
    const map = MAPS[virtualMode];
    if (!map) return null;
    const def = map.byCode[event.code];
    if (!def || def.special) return null;
    if (def.isSpace) return ' ';

    const shift = event.shiftKey;
    const caps = event.getModifierState && event.getModifierState('CapsLock');
    const useShifted = def.isLetter ? (shift !== caps) : shift;
    return useShifted ? def.s : def.n;
  }

  function lookupChar(char, layoutType) {
    const map = MAPS[layoutType === 'Q' ? 'Q' : 'F'];
    return map.byChar[char] || null;
  }

  function isLeftHand(finger) {
    return finger === 'LP' || finger === 'LR' || finger === 'LM' || finger === 'LI';
  }

  function renderKeyboard(container, layoutType, options) {
    if (!container) return;
    const opts = options || {};
    const layout = getLayout(layoutType);
    const keyStats = opts.heatmap || null;

    container.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'vkb-wrapper' + (keyStats ? ' vkb-heatmap-mode' : '');

    // Hint bar for guidance mode
    let hintEl = null;
    if (opts.showHintBar) {
      hintEl = document.createElement('div');
      hintEl.className = 'vkb-hint-bar';
      hintEl.innerHTML = '<span class="vkb-hint-dot"></span><span class="vkb-hint-text">Yazmaya başlamak için klavyeden bir tuşa basın</span>';
      wrapper.appendChild(hintEl);
    }

    const rowsEl = document.createElement('div');
    rowsEl.className = 'vkb-rows';

    const keyEls = {};

    for (const row of layout) {
      const rowDiv = document.createElement('div');
      rowDiv.className = 'vkb-row';
      for (const k of row) {
        const keyDiv = document.createElement('div');
        keyDiv.className = 'vkb-key';
        keyDiv.dataset.code = k.code;
        keyDiv.dataset.finger = k.f;
        if (k.special) keyDiv.classList.add('vkb-special');
        if (k.home) keyDiv.classList.add('vkb-home');
        if (k.bump) keyDiv.classList.add('vkb-bump');
        if (k.isSpace) keyDiv.classList.add('vkb-space');
        if (k.wide) keyDiv.style.flex = String(k.wide);

        const fingerColor = FINGER_META[k.f] ? FINGER_META[k.f].color : '#64748b';
        keyDiv.style.setProperty('--finger-color', fingerColor);

        if (k.isSpace) {
          keyDiv.innerHTML = `<span class="vkb-main">${k.label}</span>`;
        } else if (k.special) {
          keyDiv.innerHTML = `<span class="vkb-main">${k.n}</span>`;
        } else {
          const displayMain = k.isLetter ? k.s : k.n;
          const displaySub = k.isLetter ? '' : k.s;
          keyDiv.innerHTML =
            (displaySub ? `<span class="vkb-sub">${displaySub}</span>` : '') +
            `<span class="vkb-main">${displayMain}</span>` +
            (k.bump ? '<span class="vkb-bump-mark"></span>' : '');
        }

        // Heatmap shading
        if (keyStats && !k.special && !k.isSpace) {
          const st = keyStats[k.n];
          if (st && (st.hits + st.misses) >= 3) {
            const total = st.hits + st.misses;
            const acc = Math.round((st.hits / total) * 100);
            keyDiv.title = `"${k.n}" — Doğruluk: %${acc} (${st.hits} doğru / ${st.misses} hata)`;
            if (acc >= 96) keyDiv.classList.add('hm-great');
            else if (acc >= 88) keyDiv.classList.add('hm-ok');
            else if (acc >= 78) keyDiv.classList.add('hm-warn');
            else keyDiv.classList.add('hm-bad');

            const badge = document.createElement('span');
            badge.className = 'vkb-hm-badge';
            badge.textContent = `${acc}%`;
            keyDiv.appendChild(badge);
          } else {
            keyDiv.classList.add('hm-none');
          }
        }

        keyEls[k.code] = keyDiv;
        rowDiv.appendChild(keyDiv);
      }
      rowsEl.appendChild(rowDiv);
    }

    wrapper.appendChild(rowsEl);

    if (opts.showLegend) {
      const legend = document.createElement('div');
      legend.className = 'vkb-legend';
      if (keyStats) {
        legend.innerHTML = `
          <span class="leg-item"><i class="leg-swatch hm-great"></i>%96+ Mükemmel</span>
          <span class="leg-item"><i class="leg-swatch hm-ok"></i>%88–95 İyi</span>
          <span class="leg-item"><i class="leg-swatch hm-warn"></i>%78–87 Dikkat</span>
          <span class="leg-item"><i class="leg-swatch hm-bad"></i>%78 Altı Zayıf</span>
          <span class="leg-item"><i class="leg-swatch hm-none"></i>Yetersiz Veri</span>
        `;
      } else {
        legend.innerHTML = ['LP', 'LR', 'LM', 'LI', 'RI', 'RM', 'RR', 'RP'].map(fc => {
          const fm = FINGER_META[fc];
          return `<span class="leg-item"><i class="leg-dot" style="background:${fm.color}"></i>${fm.name}</span>`;
        }).join('');
      }
      wrapper.appendChild(legend);
    }

    container.appendChild(wrapper);

    return {
      highlightChar(ch) {
        for (const code in keyEls) {
          keyEls[code].classList.remove('vkb-target', 'vkb-shift-target');
        }
        if (!ch) return;
        const info = lookupChar(ch, layoutType);
        if (!info) return;
        const el = keyEls[info.key.code];
        if (el) el.classList.add('vkb-target');

        let shiftHint = '';
        if (info.shifted) {
          const shiftCode = isLeftHand(info.key.f) ? 'ShiftRight' : 'ShiftLeft';
          if (keyEls[shiftCode]) keyEls[shiftCode].classList.add('vkb-shift-target');
          shiftHint = (shiftCode === 'ShiftRight' ? 'Sağ Shift + ' : 'Sol Shift + ');
        }

        if (hintEl) {
          const fm = FINGER_META[info.key.f];
          const charLabel = ch === ' ' ? 'BOŞLUK' : ch;
          const dot = hintEl.querySelector('.vkb-hint-dot');
          const txt = hintEl.querySelector('.vkb-hint-text');
          if (dot) dot.style.background = fm ? fm.color : '#eab308';
          if (txt) txt.innerHTML = `Sıradaki tuş: <strong>${charLabel}</strong> · <span>${shiftHint}${fm ? fm.name : ''}</span>`;
        }
      },
      flashCode(code, ok) {
        const el = keyEls[code];
        if (!el) return;
        const cls = ok ? 'vkb-flash-ok' : 'vkb-flash-err';
        el.classList.remove('vkb-flash-ok', 'vkb-flash-err');
        void el.offsetWidth;
        el.classList.add(cls);
        setTimeout(() => el.classList.remove(cls), 220);
      },
      flashChar(ch, ok) {
        const info = lookupChar(ch, layoutType);
        if (info) this.flashCode(info.key.code, ok);
      }
    };
  }

  window.KA.keyboards = {
    FINGER_META,
    LAYOUT_F,
    LAYOUT_Q,
    getLayout,
    mapPhysicalKey,
    lookupChar,
    renderKeyboard
  };
})();
