(function () {
  window.KA = window.KA || {};

  // =====================================================================
  // GOOGLE ADSENSE YAPILANDIRMASI
  // Canlıya aldıktan sonra Google AdSense hesabınızdan aldığınız:
  // 1) Publisher ID'nizi (ca-pub-XXXXXXXXXXXXXXXX) aşağıya yazın.
  // 2) Reklam birimi Slot ID'lerini (10 haneli) ilgili alanlara girin.
  // 3) Kök dizindeki ads.txt dosyasını da aynı Publisher ID ile güncelleyin.
  // =====================================================================
  const ADSENSE_CONFIG = {
    clientId: 'ca-pub-8893441897010358',
    showPreviewSlots: false, // Canlı yayında gerçek AdSense birimleri + Otomatik Reklamlar aktif
    slots: {
      practiceBottom: '4827331860', // katip-hizli-calis-alti
      postExamResult: '4664514488', // katip-sonuc-tutanagi
      guideInFeed: '2201168525'     // katip-rehber-ici
    }
  };

  const CONSENT_KEY = 'ka_cookie_consent_v1';
  let scriptLoaded = false;

  function isConfigured() {
    return /^ca-pub-\d{10,20}$/.test((ADSENSE_CONFIG.clientId || '').trim());
  }

  function getConsent() {
    try {
      return localStorage.getItem(CONSENT_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function setConsent(val) {
    try {
      localStorage.setItem(CONSENT_KEY, val);
    } catch (_) {}
    const bar = document.getElementById('ka-cookie-banner');
    if (bar) bar.classList.add('hidden');
    if (isConfigured()) {
      if (val === 'essential') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.requestNonPersonalizedAds = 1;
      }
      ensureAdSenseScript();
      hydrateAllSlots();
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

  function renderSlotHtml(slotKey, labelText) {
    const slotId = ADSENSE_CONFIG.slots[slotKey] || '';
    if (isConfigured() && slotId) {
      return `
        <div class="ka-ad-wrap" data-ad-key="${slotKey}">
          <span class="ka-ad-label">REKLAM</span>
          <ins class="adsbygoogle"
               style="display:block"
               data-ad-client="${ADSENSE_CONFIG.clientId.trim()}"
               data-ad-slot="${slotId}"
               data-ad-format="auto"
               data-full-width-responsive="true"></ins>
        </div>
      `;
    }
    if (!ADSENSE_CONFIG.showPreviewSlots) return '';
    return `
      <div class="ka-ad-wrap ka-ad-preview zen-dim" data-ad-key="${slotKey}" aria-label="Reklam Alanı Önizlemesi">
        <span class="ka-ad-label">REKLAM ALANI · ADSENSE HAZIR</span>
        <div class="ka-ad-placeholder">
          <strong>${labelText || 'Sponsorlu Alan (728×90 / Responsive)'}</strong>
          <small>Google AdSense <code>ca-pub-...</code> kimliğinizi <code>js/ads.js</code> dosyasına girdiğinizde otomatik aktif olur.</small>
        </div>
      </div>
    `;
  }

  function hydrateElement(container) {
    if (!container || !isConfigured() || !getConsent()) return;
    ensureAdSenseScript();
    container.querySelectorAll('ins.adsbygoogle').forEach((ins) => {
      if (ins.dataset.kaPushed === '1') return;
      ins.dataset.kaPushed = '1';
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (_) {}
    });
  }

  function hydrateAllSlots() {
    document.querySelectorAll('.ka-ad-wrap').forEach((wrap) => hydrateElement(wrap));
  }

  function mountSlot(targetEl, slotKey, labelText) {
    if (!targetEl) return;
    const html = renderSlotHtml(slotKey, labelText);
    targetEl.innerHTML = html;
    if (html) hydrateElement(targetEl);
  }

  function renderCookieBanner() {
    if (getConsent()) return;
    if (document.getElementById('ka-cookie-banner')) return;

    const bar = document.createElement('div');
    bar.id = 'ka-cookie-banner';
    bar.className = 'ka-cookie-modal no-print';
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
    if (isConfigured() && consent) {
      if (consent === 'essential') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.requestNonPersonalizedAds = 1;
      }
      ensureAdSenseScript();
    }
    const guideSlot = document.getElementById('ad-slot-guide');
    if (guideSlot) {
      mountSlot(guideSlot, 'guideInFeed', 'Rehber İçi Reklam Alanı (Responsive Display / Multiplex)');
    }
    renderCookieBanner();
  }

  KA.ads = {
    init,
    mountSlot,
    renderSlotHtml,
    hydrateElement,
    isConfigured,
    getConfig: () => ({ ...ADSENSE_CONFIG })
  };
})();
