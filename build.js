#!/usr/bin/env node
/**
 * build.js — 將 data/content.json 注入 src/template.html,產出靜態 index.html。
 * 中英雙語皆寫入 DOM,預設顯示中文;語言切換由 src/main.js 於 <html data-lang> 切換,
 * 因此無 JavaScript 時仍可讀到完整中文內容(SEO 友善)。
 *
 * 使用方式:node build.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'content.json'), 'utf8'));
const template = fs.readFileSync(path.join(ROOT, 'src', 'template.html'), 'utf8');

// --- 小工具 -----------------------------------------------------------------
const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

// 純文字(用於 attribute):只取中文,英文由 main.js 於切換時處理者不適用 attribute
const zh = (o) => (o && o.zh) || '';
const en = (o) => (o && o.en) || '';

// 行內雙語:預設顯示 zh,切換後顯示 en
const bi = (o) => o ? `<span class="t"><span lang="zh">${esc(zh(o))}</span><span lang="en">${esc(en(o))}</span></span>` : '';

// 段落陣列 {zh:[],en:[]} → 多個 <p>
const paragraphs = (o) => {
  const a = o.zh || [], b = o.en || [];
  return a.map((_, i) =>
    `<p class="t"><span lang="zh">${esc(a[i])}</span><span lang="en">${esc(b[i] || '')}</span></p>`
  ).join('\n');
};

// 清單陣列 {zh:[],en:[]} → <li>
const listItems = (o) => {
  const a = o.zh || [], b = o.en || [];
  return a.map((_, i) =>
    `<li><span class="t"><span lang="zh">${esc(a[i])}</span><span lang="en">${esc(b[i] || '')}</span></span></li>`
  ).join('\n');
};

const U = content.ui;

// --- HEAD:meta / OG / JSON-LD ----------------------------------------------
const meta = content.site.meta;
const headMeta = `
<title>${esc(zh(meta.title))}</title>
<meta name="description" content="${esc(zh(meta.description))}">
<meta name="keywords" content="${esc(zh(meta.keywords))}">
<meta name="author" content="${esc(content.site.author)}">
<link rel="canonical" href="${esc(content.site.url)}">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(zh(meta.title))}">
<meta property="og:description" content="${esc(zh(meta.description))}">
<meta property="og:url" content="${esc(content.site.url)}">
<meta property="og:image" content="${esc(content.site.url)}assets/img/og-card.png">
<meta property="og:locale" content="zh_TW">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0D0D0D">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230066FF'/%3E%3Ctext x='16' y='22' font-family='Space Grotesk,Arial' font-size='16' font-weight='700' fill='%23fff' text-anchor='middle'%3EF%3C/text%3E%3C/svg%3E">`.trim();

const jsonld = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: content.site.author,
  jobTitle: 'Project Manager (PMP)',
  description: en(meta.description),
  email: `mailto:${content.site.email}`,
  url: content.site.url,
  sameAs: [content.site.linkedin],
  knowsAbout: ['Project Management', 'AI Adoption', 'Digital Transformation', 'Healthy Ageing', 'ESG']
};
const jsonldTag = `<script type="application/ld+json">\n${JSON.stringify(jsonld, null, 2)}\n</script>`;

// --- NAV --------------------------------------------------------------------
const navLinks = [
  ['#about', U.nav.intro], ['#pillars', U.nav.pillars], ['#cases', U.nav.cases],
  ['#method', U.nav.method], ['#credentials', U.nav.credentials], ['#contact', U.nav.contact]
].map(([href, label]) => `<a href="${href}">${bi(label)}</a>`).join('');

const nav = `
<header class="nav" id="site-nav">
  <div class="wrap nav__inner">
    <a class="nav__brand" href="#top">Frank Li</a>
    <nav class="nav__links" aria-label="主要導覽">${navLinks}</nav>
    <button class="nav__lang" id="lang-toggle" type="button" aria-label="Switch language">
      <span lang="zh">${esc(zh(U.lang_toggle))}</span><span lang="en">${esc(en(U.lang_toggle))}</span>
    </button>
  </div>
</header>`;

// --- HERO -------------------------------------------------------------------
const H = content.hero;
const badges = H.badges.map((b) => `<li class="badge">${bi(b)}</li>`).join('');
const actions = H.actions.map((a) => {
  const cls = 'btn' + (a.primary ? ' btn--primary' : '');
  if (a.type === 'print') return `<button type="button" class="${cls}" data-print>${bi(a.label)}</button>`;
  const ext = a.type === 'link' ? ' target="_blank" rel="noopener"' : '';
  return `<a class="${cls}" href="${esc(a.href)}"${ext}>${bi(a.label)}</a>`;
}).join('');

// Hero 右側:四項能力主張(全站記憶點)
const heroCaps = `
<ul class="caps">
  ${H.capabilities.map((c, i) => `
  <li class="cap">
    <span class="cap__no">${String(i + 1).padStart(2, '0')}</span>
    <span class="cap__label">${bi(c)}</span>
  </li>`).join('')}
</ul>`;

const hero = `
<section class="hero" id="top">
  <div class="wrap hero__grid">
    <div class="hero__lede">
      <p class="hero__eyebrow">${bi(H.eyebrow)}</p>
      <h1 class="hero__headline">${bi(H.headline)}</h1>
      <p class="hero__subhead">${bi(H.subhead)}</p>
      <ul class="badges">${badges}</ul>
      <div class="hero__actions">${actions}</div>
    </div>
    <div class="hero__aside">
      ${heroCaps}
    </div>
  </div>
</section>`;

// --- ABOUT ------------------------------------------------------------------
const I = content.intro;
const about = `
<section class="section section--about" id="about">
  <div class="wrap about__grid">
    <figure class="about__photo">
      <img src="${esc(I.photo.src)}" alt="${esc(zh(I.photo.alt))}" width="1000" loading="lazy">
    </figure>
    <div class="about__body prose">
      ${paragraphs(I.paragraphs)}
    </div>
  </div>
</section>`;

// --- PILLARS ----------------------------------------------------------------
const pillarCards = content.pillars.map((p, i) => `
  <article class="pillar">
    <span class="pillar__no">${String(i + 1).padStart(2, '0')}</span>
    <h3 class="pillar__title">${bi(p.title)}</h3>
    <p class="pillar__desc">${bi(p.desc)}</p>
  </article>`).join('');

const pillars = `
<section class="section section--alt" id="pillars">
  <div class="wrap">
    <h2 class="section__title">${bi(U.section_titles.pillars)}</h2>
    <div class="pillars">${pillarCards}</div>
  </div>
</section>`;

// --- CASES ------------------------------------------------------------------
const caseBlocks = content.cases.map((c, i) => {
  const links = (c.links && c.links.length)
    ? `<div class="case__links">${c.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>`
    : '';
  return `
  <article class="case" id="case-${esc(c.id)}">
    <div class="case__head">
      <span class="case__no">${String(i + 1).padStart(2, '0')}</span>
      <span class="case__pillar">${bi(c.pillar)}</span>
    </div>
    <h3 class="case__title">${bi(c.title)}</h3>
    <p class="case__context">${bi(c.context)}</p>
    <div class="case__grid">
      <div class="case__col">
        <h4 class="case__label">${bi(U.labels.role)}</h4>
        <p>${bi(c.role)}</p>
        <h4 class="case__label">${bi(U.labels.actions)}</h4>
        <ul class="case__list">${listItems(c.actions)}</ul>
      </div>
      <div class="case__col case__col--results">
        <h4 class="case__label">${bi(U.labels.results)}</h4>
        <ul class="case__results">${listItems(c.results)}</ul>
        ${links}
      </div>
    </div>
  </article>`;
}).join('');

const cases = `
<section class="section" id="cases">
  <div class="wrap">
    <h2 class="section__title">${bi(U.section_titles.cases)}</h2>
    <div class="cases">${caseBlocks}</div>
  </div>
</section>`;

// --- METHOD -----------------------------------------------------------------
const M = content.method;
const envNodes = M.environments.map((e, i) => `
  <li class="env">
    <span class="env__step">${i + 1}</span>
    <h3 class="env__name">${bi(e.name)}</h3>
    <p class="env__role">${bi(e.role)}</p>
  </li>`).join('<li class="env__arrow" aria-hidden="true">→</li>');

const method = `
<section class="section section--alt" id="method">
  <div class="wrap">
    <h2 class="section__title">${bi(U.section_titles.method)}</h2>
    <p class="method__principle">${bi(M.principle)}</p>
    <ol class="envs">${envNodes}</ol>
  </div>
</section>`;

// --- CREDENTIALS ------------------------------------------------------------
const C = content.credentials;
const certs = C.certifications.map((x) => `
  <li class="cred__item">
    <span class="cred__year">${esc(x.year)}</span>
    <span class="cred__name">${bi(x.name)} <em>${bi(x.issuer)}</em></span>
  </li>`).join('');
const langs = C.languages.map((l) => `<li>${bi(l)}</li>`).join('');
const timeline = C.timeline.map((t) => `
  <li class="tl__item">
    <span class="tl__period">${bi(t.period)}</span>
    <div class="tl__body">
      <p class="tl__org">${bi(t.org)} — <span class="tl__role">${bi(t.role)}</span></p>
      <p class="tl__note">${bi(t.note)}</p>
    </div>
  </li>`).join('');

const credentials = `
<section class="section" id="credentials">
  <div class="wrap">
    <h2 class="section__title">${bi(U.section_titles.credentials)}</h2>
    <div class="cred__grid">
      <div class="cred__block">
        <h3 class="cred__h">${bi(U.labels.certifications)}</h3>
        <ul class="cred__list">${certs}</ul>
        <h3 class="cred__h">${bi(U.labels.languages)}</h3>
        <ul class="cred__langs">${langs}</ul>
      </div>
      <div class="cred__block">
        <h3 class="cred__h">${bi(U.labels.experience)}</h3>
        <ol class="tl">${timeline}</ol>
      </div>
    </div>
  </div>
</section>`;

// --- CONTACT ----------------------------------------------------------------
const K = content.contact;
const contact = `
<section class="section section--contact" id="contact">
  <div class="wrap contact__inner">
    <h2 class="section__title">${bi(U.section_titles.contact)}</h2>
    <p class="contact__line">${bi(K.line)}</p>
    <div class="contact__actions">
      <a class="btn btn--primary" href="mailto:${esc(K.email)}">${bi(U.labels.email_me)} · ${esc(K.email)}</a>
      <a class="btn" href="${esc(K.linkedin)}" target="_blank" rel="noopener">${bi(U.labels.view_linkedin)}</a>
    </div>
  </div>
</section>`;

// --- FOOTER -----------------------------------------------------------------
const year = new Date().getFullYear();
const footer = `
<footer class="foot">
  <div class="wrap foot__inner">
    <span>© ${year} ${esc(content.site.author)}</span>
    <span class="foot__meta">PMP · AI-Enabled Project Manager</span>
  </div>
</footer>`;

// --- 組裝 -------------------------------------------------------------------
const body = [hero, about, pillars, cases, method, credentials, contact].join('\n');

let out = template
  .replace('<!--HEAD_META-->', headMeta)
  .replace('<!--JSONLD-->', jsonldTag)
  .replace('<!--SKIP-->', `<span lang="zh">${esc(zh(U.skip_to_content))}</span><span lang="en">${esc(en(U.skip_to_content))}</span>`)
  .replace('<!--NAV-->', nav)
  .replace('<!--MAIN-->', body)
  .replace('<!--FOOTER-->', footer);

fs.writeFileSync(path.join(ROOT, 'index.html'), out, 'utf8');
console.log('✓ 已產出 index.html(' + out.length + ' bytes,' + content.cases.length + ' 個案例)');
