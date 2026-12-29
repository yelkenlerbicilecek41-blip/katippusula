const fs = require('fs');
const path = require('path');

const ROOT = 'C:/Users/Alp/.gemini/antigravity/scratch/katip-arena';
const METIN_DIR = path.join(ROOT, 'metin');
const SLUGS_JS_PATH = path.join(ROOT, 'js', 'metin-slugs.js');
const INDEX_JSON_PATH = 'C:/Users/Alp/.gemini/antigravity/brain/1f8aa5aa-97d6-4759-9cf3-e8977222b15e/scratch/metin-index.json';
const DOMAIN = 'https://katippusula.com.tr';
const ASSET_VER = '20261228';
const TODAY = '2026-12-28';

// Load project data modules cleanly
global.window = { KA: {} };
global.KA = global.window.KA;
require(path.join(ROOT, 'js', 'texts.js'));
require(path.join(ROOT, 'js', 'archive.js'));
require(path.join(ROOT, 'js', 'archive-extra.js'));

const allTexts = KA.archive.getAllArchiveTexts();
const coded = allTexts.filter((t) => /^(PGM|ICRA|CTE)-\d+$/i.test(t.code || ''));

console.log(`Loaded ${allTexts.length} total texts, ${coded.length} coded exam texts.`);
if (coded.length !== 86) {
  console.error(`ERROR: Expected 86 coded texts, found ${coded.length}`);
  process.exit(1);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugPart(str) {
  return String(str || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const usedSlugs = new Set();
function makeSlug(code, title) {
  let base = `${slugPart(code)}-${slugPart(title)}`;
  if (!usedSlugs.has(base)) {
    usedSlugs.add(base);
    return base;
  }
  let n = 2;
  while (usedSlugs.has(`${base}-${n}`)) n++;
  const finalSlug = `${base}-${n}`;
  usedSlugs.add(finalSlug);
  return finalSlug;
}

const DIACRITICS_RE = /[çğıöşü]/g;
const HARD_CLUSTER_RE = /(ğ[a-z]|[çşğ][çşğ]|([bcdfgğhjklmnprsştvyz])\2|[bcdfgğhjklmnprsştvyz]{3,})/i;

function getTypingTip(word, diacriticCount) {
  const tips = [];
  if (diacriticCount >= 3) tips.push('Yoğun Türkçe özel harf (ç/ğ/ı/ö/ş/ü)');
  else if (word.includes('ğ')) tips.push('Yumuşak g (ğ) konumu sık karıştırılır');
  else if (word.includes('ı') && word.includes('i')) tips.push('Noktalı i ve noktasız ı ayrımına dikkat');
  else if (diacriticCount >= 1) tips.push('Türkçe özel karakter hassasiyeti');

  if (word.length >= 13) tips.push('uzun hukuki ek zinciri, bölmeden yazın');
  else if (word.length >= 10) tips.push('uzun kelime, hece ritmini koruyun');

  if (/([a-zçğıöşü])\1/i.test(word)) tips.push('çift harf atlama riski');
  else if (/[bcdfgğhjklmnprsştvyz]{3,}/i.test(word)) tips.push('sessiz harf yer değiştirme riski');

  if (!tips.length) return 'Akıcı parmak geçişi gerektirir';
  const joined = tips.join('; ');
  return joined.charAt(0).toUpperCase() + joined.slice(1);
}

function analyzeText(item) {
  const words = KA.texts.prepareWords(item.text, false);
  const imlasizPreview = words.join(' ');
  const wordCount = words.length;
  const charCount = imlasizPreview.length;
  const onlyLetters = words.join('');
  const totalLetters = onlyLetters.length || 1;
  const diacriticMatches = onlyLetters.match(DIACRITICS_RE) || [];
  const diacriticRatio = Number(((diacriticMatches.length / totalLetters) * 100).toFixed(1));
  const avgWordLen = Number((totalLetters / (wordCount || 1)).toFixed(1));
  const longWordCount = words.filter((w) => w.length >= 10).length;
  const longRatio = longWordCount / (wordCount || 1);

  const diffBase = item.difficulty === 'zor' ? 12 : item.difficulty === 'kolay' ? -8 : 3;
  const rawScore = 30 + (avgWordLen - 4.5) * 9.5 + diacriticRatio * 1.45 + longRatio * 52 + diffBase;
  const difficultyScore = Math.max(35, Math.min(96, Math.round(rawScore)));

  let tier = 'Orta';
  if (difficultyScore <= 52) tier = 'Kolay';
  else if (difficultyScore <= 68) tier = 'Orta';
  else if (difficultyScore <= 81) tier = 'Zor';
  else tier = 'İleri Seviye';

  const seen = new Set();
  const candidates = [];
  for (const w of words) {
    if (w.length < 7 || seen.has(w)) continue;
    seen.add(w);
    const dCount = (w.match(DIACRITICS_RE) || []).length;
    const hardBoost = HARD_CLUSTER_RE.test(w) ? 4 : 0;
    const score = w.length * 2 + dCount * 3 + hardBoost;
    candidates.push({ word: w, len: w.length, diacriticCount: dCount, score, tip: getTypingTip(w, dCount) });
  }
  candidates.sort((a, b) => b.score - a.score || b.len - a.len);
  const trickyWords = candidates.slice(0, 10);

  return {
    id: item.id,
    code: item.code,
    era: item.era || 'Genel Hukuk',
    category: item.category || 'hukuk',
    difficulty: item.difficulty || 'orta',
    title: item.title,
    slug: makeSlug(item.code, item.title),
    wordCount,
    charCount,
    avgWordLen,
    diacriticRatio,
    longWordCount,
    difficultyScore,
    tier,
    trickyWords,
    imlasizPreview
  };
}

const analyzed = coded.map(analyzeText);

// Ensure clean metin directory
fs.mkdirSync(METIN_DIR, { recursive: true });
for (const old of fs.readdirSync(METIN_DIR)) {
  if (old.endsWith('.html')) fs.unlinkSync(path.join(METIN_DIR, old));
}

function buildCategoryKey(item) {
  if (item.code.startsWith('ICRA-')) return 'icra';
  if (item.code.startsWith('CTE-')) return 'cte';
  const e = item.era.toLowerCase();
  if (e.includes('ceza')) return 'ceza';
  if (e.includes('muhakeme') || e.includes('usul')) return 'muhakeme';
  if (e.includes('anayasa') || e.includes('idare') || e.includes('genel')) return 'anayasa';
  return 'hukuk';
}

function renderPage(item, idx) {
  const prev = idx > 0 ? analyzed[idx - 1] : analyzed[analyzed.length - 1];
  const next = idx < analyzed.length - 1 ? analyzed[idx + 1] : analyzed[0];
  const sameCat = analyzed
    .filter((x) => x.code !== item.code && buildCategoryKey(x) === buildCategoryKey(item))
    .slice(0, 4);

  const canonical = `${DOMAIN}/metin/${item.slug}`;
  const top3Words = item.trickyWords.slice(0, 3).map((t) => t.word).join(', ');
  const pageTitle = `${item.code} ${item.title} — İmlasız Sınav Metni, Zorluk Puanı (${item.difficultyScore}/100) ve Sık Hatalı Kelimeler | KatipPusula`;
  const metaDesc = `${item.code} "${item.title}" çalışma metni: ${item.wordCount} kelime, ${item.difficultyScore}/100 (${item.tier}) zorluk puanı, %${item.diacriticRatio} özel harf oranı ve en zor kelimeler (${top3Words}). Ücretsiz 3 dk BİGM Onparmak testi.`;

  const tierClass =
    item.tier === 'Kolay' ? 'color:#15803d' :
    item.tier === 'Orta' ? 'color:#1b365d' :
    item.tier === 'Zor' ? 'color:#b45309' : 'color:#b91c1c';

  const trickyRows = item.trickyWords.map((tw) => `
                <tr>
                  <td><strong class="mono">${escapeHtml(tw.word)}</strong></td>
                  <td>${tw.len} harf</td>
                  <td>${tw.diacriticCount} özel harf</td>
                  <td>${escapeHtml(tw.tip)}</td>
                </tr>`).join('');

  const relatedLinks = sameCat.map((rel) => `
          <a class="seo-hub-card" href="/metin/${rel.slug}">
            <strong>${escapeHtml(rel.code)} · ${escapeHtml(rel.title)}</strong>
            <small>${rel.wordCount} kelime · Zorluk ${rel.difficultyScore}/100 (${escapeHtml(rel.tier)})</small>
          </a>`).join('');

  const faqSchema = [
    {
      '@type': 'Question',
      name: `${item.code} "${item.title}" metni kaç kelimedir ve zorluk puanı kaçtır?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${item.code} metni imlasız BİGM Onparmak formatında ${item.wordCount} kelime ve ${item.charCount} karakterdir. Ortalama kelime uzunluğu ${item.avgWordLen} harf ve Türkçe özel harf oranı %${item.diacriticRatio} olup hesaplanan zorluk puanı 100 üzerinden ${item.difficultyScore} (${item.tier}) seviyesindedir.`
      }
    },
    {
      '@type': 'Question',
      name: `${item.code} metninde en sık yanlış yazılan kelimeler hangileridir?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Bu metinde uzunluk ve Türkçe özel harf yoğunluğu nedeniyle en çok hata yapılan kelimeler şunlardır: ${item.trickyWords.slice(0, 6).map((w) => w.word).join(', ')}.`
      }
    },
    {
      '@type': 'Question',
      name: `${item.code} metnini gerçek 3 dakikalık sınav ekranında nasıl çalışabilirim?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Sayfadaki "Bu Metinle 3 Dakikalık Resmi Sınavı Başlat" butonuna tıklayarak ${item.code} metnini doğrudan iki kutulu BİGM Onparmak ekranında 90 net baraj, ≤%25 hata ve maksimum 21 atlama kurallarıyla ücretsiz deneyebilirsiniz.`
      }
    }
  ];

  const ldJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'KatipPusula', item: `${DOMAIN}/` },
          { '@type': 'ListItem', position: 2, name: '2027 Sınav Metinleri', item: `${DOMAIN}/2027-zabit-katipligi-sinav-metinleri` },
          { '@type': 'ListItem', position: 3, name: `${item.code}: ${item.title}`, item: canonical }
        ]
      },
      {
        '@type': 'Article',
        headline: `${item.code} ${item.title} — İmlasız Sınav Metni ve Zorluk Analizi`,
        description: metaDesc,
        inLanguage: 'tr-TR',
        datePublished: TODAY,
        dateModified: TODAY,
        mainEntityOfPage: canonical,
        author: { '@type': 'Organization', name: 'KatipPusula' },
        publisher: {
          '@type': 'Organization',
          name: 'KatipPusula',
          logo: { '@type': 'ImageObject', url: `${DOMAIN}/logo-icon.png` }
        }
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqSchema
      }
    ]
  }, null, 2);

  return `<!DOCTYPE html>
<html lang="tr" data-theme="paper">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <meta name="keywords" content="${escapeHtml(item.code.toLowerCase())}, ${escapeHtml(item.title.toLowerCase())}, zabıt katibi sınav metinleri 2027, imlasız çalışma metni, ${escapeHtml(item.era.toLowerCase())} klavye metni, onparmak" />
  <meta name="robots" content="index, follow, max-snippet:-1" />
  <meta name="google-site-verification" content="dx2meJjzUptGQ_VwO6K_6lSvUSo-84I4Nifas-cG9dY" />
  <meta name="google-site-verification" content="N4Fb96VP3HiPfKRO4WgG6DBTmFuOaK6cA8_eW_SpBJM" />
  <meta name="google-adsense-account" content="ca-pub-8893441897010358" />
  <link rel="canonical" href="${canonical}" />
  <link rel="alternate" hreflang="tr" href="${canonical}" />
  <link rel="alternate" hreflang="x-default" href="${canonical}" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="tr_TR" />
  <meta property="og:site_name" content="KatipPusula" />
  <meta property="og:title" content="${escapeHtml(item.code + ' ' + item.title + ' — Zorluk ' + item.difficultyScore + '/100 | KatipPusula')}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${DOMAIN}/og-image.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(item.code + ' ' + item.title + ' | KatipPusula')}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <meta name="twitter:image" content="${DOMAIN}/og-image.png" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />
  <link rel="apple-touch-icon" sizes="192x192" href="/favicon-192x192.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/styles.css?v=${ASSET_VER}" />
  <script type="application/ld+json">
${ldJson}
  </script>
</head>
<body>
  <header class="app-header">
    <div class="header-inner">
      <a class="brand" href="/" style="text-decoration:none;color:inherit">
        <div class="brand-mark"><img src="/logo-icon.png" width="34" height="34" alt="KatipPusula Resmi Logosu" style="width:34px;height:34px;object-fit:contain;display:block;" /></div>
        <div class="brand-text">
          <strong>KatipPusula</strong>
          <small>On Parmak · Koç · Düello</small>
        </div>
      </a>
      <nav class="nav-tabs" aria-label="Sayfa Menüsü">
        <a class="nav-tab" href="/" style="text-decoration:none">Sınav Simülatörü</a>
        <a class="nav-tab active" href="/2027-zabit-katipligi-sinav-metinleri" style="text-decoration:none">2027 Metinler</a>
        <a class="nav-tab" href="/2027-zabit-katipligi-alimi-ve-sinav-rehberi" style="text-decoration:none">2027 Rehber</a>
        <a class="nav-tab" href="/2027-zabit-katipligi-mulakat-sorulari" style="text-decoration:none">Mülakat Kartları</a>
        <a class="nav-tab" href="/baraj-ve-hiz-hesaplama" style="text-decoration:none">Baraj Hesaplama</a>
      </nav>
    </div>
  </header>

  <main class="seo-guide-section" style="margin-top:24px">
    <div class="sgs-inner">
      <nav style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px" aria-label="Konum">
        <a href="/" style="color:var(--text-muted);text-decoration:none">KatipPusula</a> &rsaquo;
        <a href="/2027-zabit-katipligi-sinav-metinleri" style="color:var(--text-muted);text-decoration:none">2027 Sınav Metinleri</a> &rsaquo;
        <span>${escapeHtml(item.code)}</span>
      </nav>

      <div class="sgs-head">
        <span class="sgs-badge">${escapeHtml(item.code)} · ${escapeHtml(item.era.toUpperCase())} · ZORLUK ${item.difficultyScore}/100 (${escapeHtml(item.tier.toUpperCase())})</span>
        <h1>${escapeHtml(item.code)}: ${escapeHtml(item.title)} (İmlasız Çalışma Metni ve Analiz)</h1>
        <p class="sgs-lead">
          Bu metin <strong>${item.wordCount} kelime</strong> ve <strong>${item.charCount} karakter</strong> uzunluğundadır;
          Türkçe özel harf yoğunluğu <strong>%${item.diacriticRatio}</strong> ve ortalama kelime uzunluğu <strong>${item.avgWordLen} harf</strong> olup
          zorluk endeksi <strong style="${tierClass}">${item.difficultyScore}/100 (${escapeHtml(item.tier)})</strong> olarak hesaplanmıştır.
        </p>
        <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn-primary" href="/?tab=practice&amp;pgm=${encodeURIComponent(item.code)}&amp;dur=180" style="text-decoration:none">Bu Metinle 3 Dakikalık Resmi Sınavı Başlat</a>
          <a class="btn-secondary" href="/?tab=practice&amp;pgm=${encodeURIComponent(item.code)}&amp;dur=60" style="text-decoration:none">1 Dk Hızlı Isınma</a>
          <a class="btn-ghost" href="/2027-zabit-katipligi-sinav-metinleri" style="text-decoration:none">Tüm 86 Metne Dön</a>
        </div>
      </div>

      <div class="sgs-cards" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin-top:18px">
        <article class="sgs-card" style="text-align:center">
          <small style="color:var(--text-muted);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Kelime Sayısı</small>
          <div class="mono" style="font-size:1.75rem;font-weight:800;color:var(--accent);margin-top:6px">${item.wordCount}</div>
          <small style="color:var(--text-muted)">${item.longWordCount} adet 10+ harfli kelime</small>
        </article>
        <article class="sgs-card" style="text-align:center">
          <small style="color:var(--text-muted);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Vuruş / Ort. Uzunluk</small>
          <div class="mono" style="font-size:1.75rem;font-weight:800;color:var(--accent);margin-top:6px">${item.charCount}</div>
          <small style="color:var(--text-muted)">Ort. ${item.avgWordLen} harf / kelime</small>
        </article>
        <article class="sgs-card" style="text-align:center">
          <small style="color:var(--text-muted);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Zorluk Puanı</small>
          <div class="mono" style="font-size:1.75rem;font-weight:800;${tierClass};margin-top:6px">${item.difficultyScore}/100</div>
          <small style="color:var(--text-muted)">${escapeHtml(item.tier)} seviye</small>
        </article>
        <article class="sgs-card" style="text-align:center">
          <small style="color:var(--text-muted);font-weight:700;text-transform:uppercase;letter-spacing:.05em">Özel Harf Oranı</small>
          <div class="mono" style="font-size:1.75rem;font-weight:800;color:var(--accent);margin-top:6px">%${item.diacriticRatio}</div>
          <small style="color:var(--text-muted)">ç, ğ, ı, ö, ş, ü yoğunluğu</small>
        </article>
      </div>

      <div class="page-prose" style="margin-top:22px">
        <section>
          <h2>Sık Yanlış Yazılan ve Dikkat Gerektiren 10 Kelime</h2>
          <p>
            Aşağıdaki kelimeler <strong>${escapeHtml(item.code)}</strong> metninde karakter uzunluğu, Türkçe özel harf sayısı ve sessiz harf kümeleri
            nedeniyle adayların en çok hata yaptığı veya vakit kaybettiği sözcüklerdir. 3 dakikalık sınava geçmeden önce bu kelimeleri gözle taramanız hızınızı artırır.
          </p>
          <div class="comp-table-wrap">
            <table class="comp-table">
              <thead>
                <tr><th>Kelime</th><th>Uzunluk</th><th>Özel Harf</th><th>Yazım İpucu</th></tr>
              </thead>
              <tbody>${trickyRows}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2>3 Dakikalık Sınav İçin Hedef Hız Tablosu</h2>
          <div class="comp-table-wrap">
            <table class="comp-table">
              <thead>
                <tr><th>Hedef Seviye</th><th>3 Dk Net Kelime</th><th>Dakikalık Tempo</th><th>Hata / Atlama Sınırı</th></tr>
              </thead>
              <tbody>
                <tr><td><strong>Resmi Baraj</strong></td><td><strong>90 net kelime</strong></td><td>30 KPM</td><td>≤ %25 hata · maks 21 atlama</td></tr>
                <tr><td><strong>Rekabetçi (Mülakat Bandı)</strong></td><td><strong>130 net kelime</strong></td><td>43 KPM</td><td>≤ %5 hata önerilir</td></tr>
                <tr><td><strong>Derece / Büyükşehir</strong></td><td><strong>160+ net kelime</strong></td><td>53+ KPM</td><td>≤ %2 hata önerilir</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2>İmlasız (BİGM Onparmak) Tam Çalışma Metni</h2>
          <p>
            Güncel BİGM Onparmak standartlarında olduğu gibi noktalama işaretsiz, rakamsız ve tamamı küçük harfli düz metin:
          </p>
          <div class="mono" style="background:var(--bg-elev);border:1px solid var(--border);border-radius:12px;padding:18px 20px;line-height:1.85;font-size:0.94rem;color:var(--text);user-select:text">${escapeHtml(item.imlasizPreview)}</div>
          <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
            <a class="btn-primary" href="/?tab=practice&amp;pgm=${encodeURIComponent(item.code)}&amp;dur=180" style="text-decoration:none">İki Kutulu Sınav Ekranında Yaz &rarr;</a>
            <a class="btn-secondary" href="/imlasiz-metin-cevirici" style="text-decoration:none">Kendi Metnini İmlasız Çevir</a>
          </div>
        </section>
      </div>

      <!-- Rehber İçi Makale Formatı Reklam Alanı -->
      <div id="ad-slot-guide-inarticle" class="ad-slot-container"></div>

      <div class="sgs-faq">
        <h2>Sıkça Sorulan Sorular (${escapeHtml(item.code)})</h2>
        <div class="faq-list">
          <details open>
            <summary>${escapeHtml(item.code)} "${escapeHtml(item.title)}" metni kaç kelimedir ve zorluk puanı kaçtır?</summary>
            <p>${escapeHtml(item.code)} metni imlasız BİGM Onparmak formatında <strong>${item.wordCount} kelime</strong> ve ${item.charCount} karakterdir. Ortalama kelime uzunluğu ${item.avgWordLen} harf ve Türkçe özel harf oranı %${item.diacriticRatio} olup zorluk puanı <strong>${item.difficultyScore}/100 (${escapeHtml(item.tier)})</strong> olarak hesaplanmıştır.</p>
          </details>
          <details>
            <summary>${escapeHtml(item.code)} metninde en sık yanlış yazılan kelimeler hangileridir?</summary>
            <p>Bu metinde en çok dikkat gerektiren kelimeler: <strong class="mono">${escapeHtml(item.trickyWords.slice(0, 6).map((w) => w.word).join(', '))}</strong>.</p>
          </details>
          <details>
            <summary>${escapeHtml(item.code)} metnini gerçek 3 dakikalık sınav ekranında nasıl çalışabilirim?</summary>
            <p>Yukarıdaki <a href="/?tab=practice&amp;pgm=${encodeURIComponent(item.code)}&amp;dur=180">Bu Metinle 3 Dakikalık Resmi Sınavı Başlat</a> butonuna tıklayarak metni iki kutulu BİGM Onparmak ekranında 90 net baraj ve ≤%25 hata kurallarıyla hemen çözebilirsiniz.</p>
          </details>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:24px 0 18px">
        <a class="btn-secondary" href="/metin/${prev.slug}" style="text-decoration:none">&larr; Önceki: ${escapeHtml(prev.code)}</a>
        <a class="btn-secondary" href="/metin/${next.slug}" style="text-decoration:none">Sonraki: ${escapeHtml(next.code)} &rarr;</a>
      </div>

      <div class="seo-hub-wrap">
        <h2>Aynı Kategorideki Diğer Metinler (${escapeHtml(item.era)})</h2>
        <div class="seo-hub-grid">${relatedLinks}
        </div>
      </div>

      <div class="seo-hub-wrap" style="margin-top:18px">
        <h2>2027 Hazırlık Rehberleri</h2>
        <div class="seo-hub-grid">
          <a class="seo-hub-card" href="/2027-zabit-katipligi-alimi-ve-sinav-rehberi">
            <strong>2027 Alım &amp; Sınav Rehberi</strong>
            <small>Yürürlükteki şartlar ve 12 haftalık hazırlık takvimi</small>
          </a>
          <a class="seo-hub-card" href="/2027-zabit-katipligi-sinav-metinleri">
            <strong>86 Kodlu Sınav Metni Kataloğu</strong>
            <small>Zorluk puanına göre filtrele ve hemen başla</small>
          </a>
          <a class="seo-hub-card" href="/2027-zabit-katipligi-mulakat-sorulari">
            <strong>2027 Mülakat Kartları (32 Soru)</strong>
            <small>İnteraktif sözlü sınav çalışma kartları</small>
          </a>
        </div>
      </div>

      <!-- Alt Bilgi Öncesi Multiplex (Önerilen İçerik Izgarası) Reklam Alanı -->
      <div id="ad-slot-footer-multiplex" class="ad-slot-container"></div>
    </div>
  </main>

  <footer class="app-footer no-print">
    <div class="footer-inner">
      <div class="footer-brand">
        <div class="footer-brand-row"><img class="footer-logo" src="/logo-icon.png" width="36" height="36" alt="KatipPusula Logosu" style="width:36px;height:36px;object-fit:contain;display:block;" /><div><strong>KatipPusula</strong>
        <span>2027 Zabıt, İcra ve CTE Katipliği Çalışma, Kişisel Koç ve Online Düello Platformu</span></div></div>
      </div>
      <nav class="footer-links" aria-label="Alt Menü">
        <a href="/">Ana Uygulama</a>
        <a href="/2027-zabit-katipligi-alimi-ve-sinav-rehberi">2027 Rehber</a>
        <a href="/2027-zabit-katipligi-sinav-metinleri">2027 Metinler</a>
        <a href="/2027-zabit-katipligi-mulakat-sorulari">Mülakat Kartları</a>
        <a href="/hakkimizda">Hakkımızda</a>
        <a href="/gizlilik-politikasi">Gizlilik &amp; KVKK</a>
        <a href="/kullanim-kosullari">Kullanım Koşulları</a>
        <a href="/iletisim">İletişim</a>
      </nav>
    </div>
    <p class="footer-legal-disclaimer"><strong>Yasal Uyarı &amp; Sorumluluk Reddi:</strong> KatipPusula bağımsız, ücretsiz bir çalışma simülasyonudur; T.C. Adalet Bakanlığı, PGM veya BİGM ile resmi bir bağı yoktur ve resmi sınav sonucu yerine geçmez.</p>
  </footer>
  <script defer src="/js/ads.js?v=${ASSET_VER}"></script>
  <script defer src="/_vercel/insights/script.js"></script>
  <script>document.addEventListener('DOMContentLoaded', function () { if (window.KA && KA.ads) KA.ads.init(); });</script>
</body>
</html>
`;
}

// Generate all 86 HTML pages
const slugsMap = {};
const statsMap = {};
const indexSummary = [];

analyzed.forEach((item, idx) => {
  const html = renderPage(item, idx);
  fs.writeFileSync(path.join(METIN_DIR, `${item.slug}.html`), html, 'utf8');
  slugsMap[item.code] = item.slug;
  statsMap[item.code] = {
    slug: item.slug,
    score: item.difficultyScore,
    tier: item.tier,
    words: item.wordCount,
    era: item.era,
    title: item.title
  };
  indexSummary.push({
    code: item.code,
    slug: item.slug,
    title: item.title,
    era: item.era,
    catKey: buildCategoryKey(item),
    wordCount: item.wordCount,
    charCount: item.charCount,
    avgWordLen: item.avgWordLen,
    diacriticRatio: item.diacriticRatio,
    difficultyScore: item.difficultyScore,
    tier: item.tier,
    topTricky: item.trickyWords.slice(0, 3).map((w) => w.word)
  });
});

// Write js/metin-slugs.js
const slugsJsContent = `/* Generated by scripts/generate-metin-pages.js — do not edit manually */
(function () {
  window.KA = window.KA || {};
  window.KA.metinSlugs = ${JSON.stringify(slugsMap)};
  window.KA.metinStats = ${JSON.stringify(statsMap)};
})();
`;
fs.writeFileSync(SLUGS_JS_PATH, slugsJsContent, 'utf8');

// Write scratch summary JSON
fs.mkdirSync(path.dirname(INDEX_JSON_PATH), { recursive: true });
fs.writeFileSync(INDEX_JSON_PATH, JSON.stringify(indexSummary, null, 2), 'utf8');

// Update sitemap.xml with 19 existing + 3 new 2027 + 86 /metin/<slug> = 108 URLs
const existingUrls = [
  { loc: '/', prio: '1.0', freq: 'weekly' },
  { loc: '/2027-zabit-katipligi-alimi-ve-sinav-rehberi', prio: '0.95', freq: 'weekly' },
  { loc: '/2027-zabit-katipligi-sinav-metinleri', prio: '0.95', freq: 'weekly' },
  { loc: '/2027-zabit-katipligi-mulakat-sorulari', prio: '0.95', freq: 'weekly' },
  { loc: '/3-dakika-klavye-hiz-testi', prio: '0.95', freq: 'weekly' },
  { loc: '/zabit-katibi-sinav-metinleri', prio: '0.95', freq: 'weekly' },
  { loc: '/imlasiz-metin-cevirici', prio: '0.95', freq: 'weekly' },
  { loc: '/baraj-ve-hiz-hesaplama', prio: '0.90', freq: 'monthly' },
  { loc: '/zabit-katipligi-mulakat-sorulari-2026', prio: '0.90', freq: 'weekly' },
  { loc: '/adalet-bakanligi-onparmak-ekrani', prio: '0.90', freq: 'monthly' },
  { loc: '/klavye-hiz-testi-1-dakika', prio: '0.90', freq: 'monthly' },
  { loc: '/icra-katipligi-klavye-sinavi', prio: '0.90', freq: 'monthly' },
  { loc: '/cezaevi-cte-katipligi-sinavi', prio: '0.90', freq: 'monthly' },
  { loc: '/f-klavye-on-parmak-dersleri', prio: '0.90', freq: 'monthly' },
  { loc: '/q-klavye-on-parmak-dersleri', prio: '0.85', freq: 'monthly' },
  { loc: '/f-klavye-vs-q-klavye', prio: '0.85', freq: 'monthly' },
  { loc: '/zabit-katibi-nasil-olunur-2026', prio: '0.85', freq: 'monthly' },
  { loc: '/online-klavye-duellosu', prio: '0.85', freq: 'monthly' },
  { loc: '/hakkimizda', prio: '0.50', freq: 'monthly' },
  { loc: '/gizlilik-politikasi', prio: '0.40', freq: 'monthly' },
  { loc: '/kullanim-kosullari', prio: '0.40', freq: 'monthly' },
  { loc: '/iletisim', prio: '0.50', freq: 'monthly' }
];

const allSitemapEntries = [
  ...existingUrls,
  ...analyzed.map((it) => ({ loc: `/metin/${it.slug}`, prio: '0.80', freq: 'monthly' }))
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allSitemapEntries
  .map(
    (e) => `  <url>
    <loc>${DOMAIN}${e.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${e.freq}</changefreq>
    <priority>${e.prio}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemapXml, 'utf8');

console.log(`Generated ${analyzed.length} pages in /metin/, js/metin-slugs.js (${Math.round(slugsJsContent.length / 1024)} KB), and sitemap.xml (${allSitemapEntries.length} URLs).`);
