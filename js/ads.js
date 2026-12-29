(function () {
  window.KA = window.KA || {};

  // =====================================================================
  // GOOGLE ADSENSE & ANALYTICS (GA4) YAPILANDIRMASI
  // Tüm reklam birimleri mevcut onaylı Publisher ID ve Slot ID'ler ile
  // çalışır. GA4 ölçüm kimliği (G-XXXXXXXXXX) aşağıya girildiğinde
  // Google Consent Mode v2 uyumlu olarak otomatik yüklenir.
  // =====================================================================
  const ANALYTICS_CONFIG = {
    measurementId: 'G-YBR4GPTXH5'
  };

  const ADSENSE_CONFIG = {
    clientId: 'ca-pub-8893441897010358',
    showPreviewSlots: false,
    slots: {
      practiceBottom:  '4827331860', // katip-hizli-calis-alti (Yatay Responsive)
      postExamResult:  '4664514488', // katip-sonuc-tutanagi (Sonuç Tutanağı Dikdörtgen)
      guideInFeed:     '2201168525', // katip-rehber-ici (Rehber İçi Akış)
      guideInArticle:  '2201168525', // Makale İçi (Fluid / In-Article)
      footerMultiplex: '4827331860', // Önerilen İçerik Izgarası (Multiplex)
      tabCoach:        '4827331860', // Kişisel Koç alt şerit
      tabLessons:      '4827331860', // On Parmak alt şerit
      tabDuel:         '4827331860', // Online Düello alt şerit
      tabGames:        '4827331860', // Oyunlar alt şerit
      tabProfile:      '4827331860', // Gelişim alt şerit
      stickyAnchor:    '4827331860'  // Alt sabit kapatılabilir şerit
    }
  };

  const SLOT_FORMATS = {
    practiceBottom:  { type: 'responsive', label: 'REKLAM' },
    postExamResult:  { type: 'rectangle',  label: 'REKLAM' },
    guideInFeed:     { type: 'infeed',     label: 'REKLAM' },
    guideInArticle:  { type: 'inarticle',  label: 'REKLAM' },
    footerMultiplex: { type: 'multiplex',  label: 'SPONSORLU İÇERİKLER' },
    tabCoach:        { type: 'infeed',     label: 'REKLAM' },
    tabLessons:      { type: 'infeed',     label: 'REKLAM' },
    tabDuel:         { type: 'infeed',     label: 'REKLAM' },
    tabGames:        { type: 'infeed',     label: 'REKLAM' },
    tabProfile:      { type: 'infeed',     label: 'REKLAM' },
    stickyAnchor:    { type: 'anchor',     label: 'REKLAM' }
  };

  const TAB_SLOT_MAP = {
    coach:   'tabCoach',
    lessons: 'tabLessons',
    duel:    'tabDuel',
    games:   'tabGames',
    profile: 'tabProfile'
  };

  const CONSENT_KEY = 'ka_cookie_consent_v1';
  const ANCHOR_DISMISS_KEY = 'ka_ad_anchor_dismissed_v1';
  let scriptLoaded = false;
  let gaScriptLoaded = false;
  let statusObserver = null;

  function isConfigured() {
    return /^ca-pub-\d{10,20}$/.test((ADSENSE_CONFIG.clientId || '').trim());
  }

  function isAnalyticsConfigured() {
    return /^G-[A-Z0-9]{6,15}$/i.test((ANALYTICS_CONFIG.measurementId || '').trim());
  }

  function ensureDataLayer() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }
  }

  function getConsentParams(consentVal) {
    const granted = consentVal === 'all';
    return {
      ad_storage: granted ? 'granted' : 'denied',
      ad_user_data: granted ? 'granted' : 'denied',
      ad_personalization: granted ? 'granted' : 'denied',
      analytics_storage: granted ? 'granted' : 'denied'
    };
  }

  function ensureGA4(consentVal) {
    if (!isAnalyticsConfigured()) return;
    const id = ANALYTICS_CONFIG.measurementId.trim();
    ensureDataLayer();
    if (!gaScriptLoaded && !document.querySelector('script[data-ka-ga4="1"]')) {
      window.gtag('consent', 'default', {
        ...getConsentParams(consentVal),
        wait_for_update: 500
      });
      window.gtag('js', new Date());
      window.gtag('config', id, { anonymize_ip: true });
      const s = document.createElement('script');
      s.async = true;
      s.dataset.kaGa4 = '1';
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(s);
      gaScriptLoaded = true;
    } else if (consentVal) {
      updateGAConsent(consentVal);
    }
  }

  function updateGAConsent(consentVal) {
    if (!isAnalyticsConfigured()) return;
    ensureDataLayer();
    window.gtag('consent', 'update', getConsentParams(consentVal));
  }

  function trackEvent(name, params) {
    if (!name || typeof window.gtag !== 'function' || !isAnalyticsConfigured()) return;
    try {
      window.gtag('event', name, params || {});
    } catch (_) {}
  }

  // SPA / test / metin geçişlerinde URL ve başlık günceller.
  // GA4 Enhanced Measurement açıksa history.pushState otomatik page_view üretir;
  // çift sayım olmaması için burada ayrıca manuel page_view GÖNDERİLMEZ.
  function syncRoute(urlPath, pageTitle, opts) {
    const options = opts || {};
    if (pageTitle) {
      document.title = pageTitle;
    }
    if (!urlPath || !window.history || typeof history.pushState !== 'function') return;
    try {
      const current = window.location.pathname + window.location.search;
      if (urlPath === current) return;
      const stateObj = { kaUrl: urlPath, ts: Date.now() };
      if (options.replace) history.replaceState(stateObj, '', urlPath);
      else history.pushState(stateObj, '', urlPath);
    } catch (_) {}
  }

  function getConsent() {
    try {
      return localStorage.getItem(CONSENT_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function isAnchorDismissed() {
    try {
      return sessionStorage.getItem(ANCHOR_DISMISS_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function setConsent(val) {
    try {
      localStorage.setItem(CONSENT_KEY, val);
    } catch (_) {}
    const bar = document.getElementById('ka-cookie-banner');
    if (bar) bar.classList.add('hidden');
    if (isAnalyticsConfigured()) {
      ensureGA4(val);
      updateGAConsent(val);
    }
    if (isConfigured()) {
      if (val === 'essential') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.requestNonPersonalizedAds = 1;
      }
      ensureAdSenseScript();
      hydrateAllSlots();
      initStickyAnchor();
    }
  }

  function ensureAdSenseScript() {
    if (scriptLoaded || !isConfigured()) return;
    if (document.querySelector('script[data-ka-adsense="1"]')) {
      scriptLoaded = true;
      return;
    }
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.dataset.kaAdsense = '1';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CONFIG.clientId.trim())}`;
    document.head.appendChild(s);
    scriptLoaded = true;
  }

  function ensureStatusObserver() {
    if (statusObserver || typeof MutationObserver === 'undefined') return;
    statusObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'data-ad-status') {
          syncWrapStatus(m.target);
        }
      }
    });
  }

  function syncWrapStatus(insEl) {
    if (!insEl) return;
    const wrap = insEl.closest('.ka-ad-wrap, .ka-ad-anchor');
    if (!wrap) return;
    const status = insEl.getAttribute('data-ad-status') || '';
    if (status === 'filled') {
      wrap.classList.remove('ka-ad-pending', 'ka-ad-unfilled');
      wrap.classList.add('ka-ad-filled');
    } else if (status === 'unfilled') {
      wrap.classList.remove('ka-ad-pending', 'ka-ad-filled');
      wrap.classList.add('ka-ad-unfilled');
    }
  }

  function watchAdElement(insEl) {
    if (!insEl || insEl.dataset.kaWatched === '1') return;
    insEl.dataset.kaWatched = '1';
    ensureStatusObserver();
    if (statusObserver) {
      statusObserver.observe(insEl, { attributes: true, attributeFilter: ['data-ad-status'] });
    }
    syncWrapStatus(insEl);

    // Eğer reklam uzun süre dolmazsa (örn. inceleme aşaması / AdBlock) alanı gizli tut
    setTimeout(() => {
      if (!insEl.getAttribute('data-ad-status')) {
        const wrap = insEl.closest('.ka-ad-wrap, .ka-ad-anchor');
        if (wrap && !wrap.classList.contains('ka-ad-filled')) {
          wrap.classList.add('ka-ad-unfilled');
          wrap.classList.remove('ka-ad-pending');
        }
      }
    }, 6500);
  }

  function buildInsTag(slotKey, formatType) {
    const client = ADSENSE_CONFIG.clientId.trim();
    const slotId = ADSENSE_CONFIG.slots[slotKey] || '';
    if (formatType === 'inarticle') {
      return `<ins class="adsbygoogle"
                   style="display:block;text-align:center;"
                   data-ad-layout="in-article"
                   data-ad-format="fluid"
                   data-ad-client="${client}"
                   data-ad-slot="${slotId}"></ins>`;
    }
    if (formatType === 'multiplex') {
      return `<ins class="adsbygoogle"
                   style="display:block"
                   data-ad-format="autorelaxed"
                   data-ad-client="${client}"
                   data-ad-slot="${slotId}"></ins>`;
    }
    if (formatType === 'rectangle') {
      return `<ins class="adsbygoogle"
                   style="display:block"
                   data-ad-client="${client}"
                   data-ad-slot="${slotId}"
                   data-ad-format="rectangle"
                   data-full-width-responsive="true"></ins>`;
    }
    return `<ins class="adsbygoogle"
                 style="display:block"
                 data-ad-client="${client}"
                 data-ad-slot="${slotId}"
                 data-ad-format="auto"
                 data-full-width-responsive="true"></ins>`;
  }

  function renderSlotHtml(slotKey, labelText) {
    const slotId = ADSENSE_CONFIG.slots[slotKey] || '';
    const meta = SLOT_FORMATS[slotKey] || { type: 'responsive', label: 'REKLAM' };
    if (isConfigured() && slotId) {
      return `
        <div class="ka-ad-wrap ka-ad-${meta.type} ka-ad-pending" data-ad-key="${slotKey}">
          <span class="ka-ad-label">${labelText || meta.label}</span>
          ${buildInsTag(slotKey, meta.type)}
        </div>
      `;
    }
    if (!ADSENSE_CONFIG.showPreviewSlots) return '';
    return `
      <div class="ka-ad-wrap ka-ad-preview zen-dim" data-ad-key="${slotKey}" aria-label="Reklam Alanı Önizlemesi">
        <span class="ka-ad-label">REKLAM ALANI · ADSENSE HAZIR</span>
        <div class="ka-ad-placeholder">
          <strong>${labelText || 'Sponsorlu Alan'}</strong>
          <small>Google AdSense <code>ca-pub-...</code> kimliğinizi <code>js/ads.js</code> dosyasına girdiğinizde otomatik aktif olur.</small>
        </div>
      </div>
    `;
  }

  function hydrateElement(container) {
    if (!container || !isConfigured() || !getConsent()) return;
    ensureAdSenseScript();
    container.querySelectorAll('ins.adsbygoogle').forEach((ins) => {
      watchAdElement(ins);
      if (ins.dataset.kaPushed === '1') return;
      ins.dataset.kaPushed = '1';
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (_) {}
    });
  }

  function hydrateAllSlots() {
    document.querySelectorAll('.ka-ad-wrap, .ka-ad-anchor').forEach((wrap) => hydrateElement(wrap));
  }

  function mountSlot(targetEl, slotKey, labelText) {
    if (!targetEl) return;
    const html = renderSlotHtml(slotKey, labelText);
    targetEl.innerHTML = html;
    if (html) hydrateElement(targetEl);
  }

  // Her sekmenin en altına, yalnızca ilk açılışta 1 dengeli reklam alanı ekler
  function mountTabSlot(tabName) {
    const slotKey = TAB_SLOT_MAP[tabName];
    if (!slotKey) return;
    const section = document.getElementById(`tab-${tabName}`);
    if (!section) return;
    const slotId = `ad-slot-tab-${tabName}`;
    let holder = section.querySelector(`#${slotId}`);
    if (!holder) {
      holder = document.createElement('div');
      holder.id = slotId;
      holder.className = 'ad-slot-container ad-slot-tab zen-dim no-print';
      section.appendChild(holder);
    }
    if (!holder.dataset.kaMounted) {
      holder.dataset.kaMounted = '1';
      mountSlot(holder, slotKey);
    } else {
      hydrateElement(holder);
    }
  }

  // Alt sabit, kapatılabilir şerit reklam (yazı yazarken otomatik gizlenir, dolmazsa görünmez)
  function initStickyAnchor() {
    if (!isConfigured() || !getConsent() || isAnchorDismissed()) return;
    if (document.getElementById('ka-ad-anchor')) return;
    const slotId = ADSENSE_CONFIG.slots.stickyAnchor || '';
    if (!slotId) return;

    const anchor = document.createElement('div');
    anchor.id = 'ka-ad-anchor';
    anchor.className = 'ka-ad-anchor ka-ad-pending no-print';
    anchor.setAttribute('aria-label', 'Alt Reklam Şeridi');
    anchor.innerHTML = `
      <div class="ka-ad-anchor-inner">
        <span class="ka-ad-label">REKLAM</span>
        <button type="button" class="ka-ad-anchor-close" aria-label="Reklamı gizle" title="Kapat">✕</button>
        ${buildInsTag('stickyAnchor', 'responsive')}
      </div>
    `;
    document.body.appendChild(anchor);
    anchor.querySelector('.ka-ad-anchor-close').addEventListener('click', () => {
      try {
        sessionStorage.setItem(ANCHOR_DISMISS_KEY, '1');
      } catch (_) {}
      anchor.remove();
    });
    hydrateElement(anchor);
  }

  function renderCookieBanner() {
    if (getConsent()) return;
    if (document.getElementById('ka-cookie-banner')) return;

    const bar = document.createElement('div');
    bar.id = 'ka-cookie-banner';
    bar.className = 'ka-cookie-modal no-print';
    bar.setAttribute('data-nosnippet', '');
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-modal', 'true');
    bar.setAttribute('aria-label', 'Çerez ve Gizlilik Tercihi Zorunludur');
    bar.innerHTML = `
      <div class="kcm-backdrop"></div>
      <div class="kcm-card">
        <div class="kcm-head">
          <img class="kcm-logo" src="logo-icon.png" width="42" height="42" alt="KatipPusula Logosu" style="width:42px;height:42px;object-fit:contain;display:block;" />
          <div>
            <div class="kcm-badge">KVKK VE ÇEREZ TERCİHİ</div>
            <h3>Devam Etmeden Önce Çerez Tercihinizi Seçin</h3>
          </div>
        </div>
        <p>
          <strong>KatipPusula</strong>, klavye hızı ve çalışma istatistiklerinizi yalnızca kendi tarayıcınızda saklar;
          ücretsiz hizmeti sürdürebilmek için ise <strong>Google AdSense</strong> reklam çerezlerinden yararlanır.
          Devam etmek için aşağıdaki seçeneklerden birini onaylamanız gerekir.
        </p>
        <div class="kcm-details">
          <div><strong>Zorunlu Yerel Depolama:</strong> Çalışma geçmişi, F/Q klavye seçimi ve ses ayarları (Her zaman aktif).</div>
          <div><strong>Reklam &amp; Analiz Çerezleri:</strong> Google AdSense tarafından gösterilen reklamların sunulması ve ölçümü.</div>
        </div>
        <div class="kcm-actions">
          <button class="btn-secondary" id="kcb-essential">Yalnızca Gerekli</button>
          <button class="btn-primary" id="kcb-accept">Tümünü Kabul Et ve Devam Et</button>
        </div>
        <div class="kcm-foot">
          <a href="/gizlilik-politikasi" data-legal-open="gizlilik">Gizlilik Politikası ve KVKK Aydınlatma Metni</a>
        </div>
      </div>
    `;
    document.body.appendChild(bar);

    bar.querySelector('#kcb-accept').addEventListener('click', () => setConsent('all'));
    bar.querySelector('#kcb-essential').addEventListener('click', () => setConsent('essential'));
    bar.querySelector('[data-legal-open]').addEventListener('click', (e) => {
      if (KA.app && KA.app.openLegalModal) {
        e.preventDefault();
        KA.app.openLegalModal('gizlilik');
      } else {
        window.location.href = '/gizlilik-politikasi';
      }
    });
  }

  function init() {
    const consent = getConsent();
    if (isAnalyticsConfigured() && consent) {
      ensureGA4(consent);
    }
    if (isConfigured() && consent) {
      if (consent === 'essential') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.requestNonPersonalizedAds = 1;
      }
      ensureAdSenseScript();
    }

    const guideSlot = document.getElementById('ad-slot-guide');
    if (guideSlot) mountSlot(guideSlot, 'guideInFeed');

    const inArticleSlot = document.getElementById('ad-slot-guide-inarticle');
    if (inArticleSlot) mountSlot(inArticleSlot, 'guideInArticle');

    const multiplexSlot = document.getElementById('ad-slot-footer-multiplex');
    if (multiplexSlot) mountSlot(multiplexSlot, 'footerMultiplex');

    renderCookieBanner();
    initStickyAnchor();
  }

  KA.ads = {
    init,
    mountSlot,
    mountTabSlot,
    renderSlotHtml,
    hydrateElement,
    isConfigured,
    isAnalyticsConfigured,
    trackEvent,
    syncRoute,
    getConfig: () => ({ ...ADSENSE_CONFIG }),
    getAnalyticsConfig: () => ({ ...ANALYTICS_CONFIG })
  };
})();
