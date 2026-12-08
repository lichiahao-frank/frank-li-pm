#!/usr/bin/env node
/**
 * build.js — 將 data/content.json 注入 src/template.html,產出靜態 index.html。
 * 中英雙語皆寫入 DOM,預設顯示中文;語言切換由 src/main.js 於 <html data-lang> 切換,
 * 因此無 JavaScript 時仍可讀到完整中文內容(SEO 友善)。
 *
 * 版面風格:Storytelling(敘事章節)— 序章 → 第一～五章 → 終章,
 * 案例以「起・承・轉・合」四段呈現。
 *
 * 電話與 Email 以編碼形式寫入 HTML(防爬蟲),訪客點擊後由 main.js 解碼顯示。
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

const zh = (o) => (o && o.zh) || '';
const en = (o) => (o && o.en) || '';

// 行內雙語:預設顯示 zh,切換後顯示 en
const bi = (o) => o ? `<span class="t"><span lang="zh">${esc(zh(o))}</span><span lang="en">${esc(en(o))}</span></span>` : '';

const paragraphs = (o) => {
  const a = o.zh || [], b = o.en || [];
  return a.map((_, i) =>
    `<p class="t"><span lang="zh">${esc(a[i])}</span><span lang="en">${esc(b[i] || '')}</span></p>`
  ).join('\n');
};

const listItems = (o) => {
  const a = o.zh || [], b = o.en || [];
  return a.map((_, i) =>
    `<li><span class="t"><span lang="zh">${esc(a[i])}</span><span lang="en">${esc(b[i] || '')}</span></span></li>`
  ).join('\n');
};

const pad2 = (n) => String(n).padStart(2, '0');

// 允許標題用 \n 指定斷行(只用於標題,避免中文詞被拆開)
const lines = (s) => {
  // 斷行兩側若是英數字,保留一個空格,讓列印(不換行)時英文與中文之間仍有半形空格
  const parts = String(s).split('\n');
  return parts.map((p, i) => {
    if (i === parts.length - 1) return esc(p);
    const next = parts[i + 1] || '';
    const sp = /[A-Za-z0-9]$/.test(p) || /^[A-Za-z0-9]/.test(next) ? ' ' : '';
    return esc(p) + sp + '<br>';
  }).join('');
};
const biLines = (o) => o ? `<span class="t"><span lang="zh">${lines(zh(o))}</span><span lang="en">${lines(en(o))}</span></span>` : '';

// 防爬蟲編碼:字串反轉後轉 base64。main.js 以相反步驟解碼。
const encode = (s) => Buffer.from(String(s).split('').reverse().join(''), 'utf8').toString('base64');

const U = content.ui;
const CH = U.chapters;
const ST = U.section_titles;

// 章節標頭:章節編號 + 標題
const chapterHead = (key) => `
    <header class="chapter__head reveal">
      <p class="chapter__no">${bi(CH[key])}</p>
      <h2 class="chapter__title">${bi(ST[key])}</h2>
    </header>`;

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
<meta name="theme-color" content="#111827">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%232563EB'/%3E%3Ctext x='16' y='23' font-family='Georgia,serif' font-size='19' font-weight='700' fill='%23fff' text-anchor='middle'%3EF%3C/text%3E%3C/svg%3E">`.trim();

// JSON-LD 刻意不放電話與 Email(防爬蟲),只留官網與 LinkedIn。
const jsonld = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: content.site.author,
  jobTitle: 'Project Manager (PMP)',
  description: en(meta.description),
  url: content.site.url,
  sameAs: [content.site.linkedin],
  knowsAbout: ['Project Management', 'AI Adoption', 'AI Application Planning', 'Digital Transformation', 'Healthy Ageing', 'Education'],
  hasCredential: content.credentials.certifications.map((c) => ({
    '@type': 'EducationalOccupationalCredential',
    name: en(c.name),
    recognizedBy: { '@type': 'Organization', name: en(c.issuer) },
    dateCreated: c.year
  }))
};
const jsonldTag = `<script type="application/ld+json">\n${JSON.stringify(jsonld, null, 2)}\n</script>`;

// --- 進度條 + NAV -----------------------------------------------------------
const navItems = [
  ['about', U.nav.intro], ['pillars', U.nav.pillars], ['cases', U.nav.cases],
  ['method', U.nav.method], ['credentials', U.nav.credentials], ['contact', U.nav.contact]
];
const navLinks = navItems.map(([id, label], i) =>
  `<a href="#${id}" data-nav="${id}"><span class="nav__no" aria-hidden="true">${pad2(i + 1)}</span>${bi(label)}</a>`
).join('');

const nav = `
<div class="progress" aria-hidden="true"><span class="progress__bar" id="progress-bar"></span></div>
<header class="nav" id="site-nav">
  <div class="wrap nav__inner">
    <a class="nav__brand" href="#top">Frank Li<span class="nav__dot" aria-hidden="true">.</span></a>
    <nav class="nav__links" aria-label="主要導覽">${navLinks}</nav>
    <button class="nav__lang" id="lang-toggle" type="button" aria-label="Switch language / 切換語言">
      <span lang="zh">${esc(zh(U.lang_toggle))}</span><span lang="en">${esc(en(U.lang_toggle))}</span>
    </button>
  </div>
</header>`;

// --- 序章 HERO --------------------------------------------------------------
const H = content.hero;
const S = H.signature;
const badges = H.badges.map((b) => `<li class="badge">${bi(b)}</li>`).join('');
const actions = H.actions.map((a) => {
  const cls = 'btn' + (a.primary ? ' btn--primary' : '');
  if (a.type === 'print') return `<button type="button" class="${cls} btn--print" data-print="${esc(a.mode || 'full')}">${bi(a.label)}</button>`;
  const ext = a.type === 'link' ? ' target="_blank" rel="noopener"' : '';
  return `<a class="${cls}" href="${esc(a.href)}"${ext}>${bi(a.label)}</a>`;
}).join('');

const caps = H.capabilities.map((c, i) =>
  `<li class="cap"><span class="cap__no">${pad2(i + 1)}</span>${bi(c)}</li>`).join('');

const hero = `
<section class="hero" id="top">
  <div class="wrap hero__grid">
    <div class="hero__lede">
      <p class="chapter__no hero__chapter reveal">${bi(CH.prologue)}</p>
      <p class="hero__eyebrow reveal">${bi(H.eyebrow)}</p>
      <h1 class="hero__headline reveal">${biLines(H.headline)}</h1>
      <p class="hero__subhead reveal">${bi(H.subhead)}</p>
      <ul class="badges reveal" aria-label="證照">${badges}</ul>
      <div class="hero__actions reveal">${actions}</div>
    </div>
    <figure class="signature reveal" aria-label="${esc(zh(S.caption))}">
      <p class="signature__kicker">${bi(S.kicker)}</p>
      <div class="signature__nums">
        <span class="signature__from"><b>${esc(S.from.num)}</b>${bi(S.from.unit)}</span>
        <svg class="signature__arrow" viewBox="0 0 120 24" aria-hidden="true" focusable="false">
          <path d="M2 12 H110" /><path d="M100 3 L114 12 L100 21" />
        </svg>
        <span class="signature__to"><b>${esc(S.to.num)}</b>${bi(S.to.unit)}</span>
      </div>
      <figcaption class="signature__caption">${bi(S.caption)}</figcaption>
      <ul class="caps">${caps}</ul>
    </figure>
  </div>
  <a class="hero__scroll" href="#about">${bi(U.labels.scroll_hint)}<span aria-hidden="true">↓</span></a>
</section>`;

// --- 第一章 ABOUT -----------------------------------------------------------
const I = content.intro;
const about = `
<section class="chapter" id="about">
  <div class="wrap">
    ${chapterHead('about')}
    <div class="about__grid">
      <figure class="about__photo reveal">
        <img src="${esc(I.photo.src)}" srcset="${esc(I.photo.src_sm)} 500w, ${esc(I.photo.src)} 1000w" sizes="(max-width: 760px) 80vw, 380px" alt="${esc(zh(I.photo.alt))}" width="1000" height="1000" loading="lazy">
      </figure>
      <div class="about__body prose reveal">
        ${paragraphs(I.paragraphs)}
      </div>
    </div>
  </div>
</section>`;

// --- 第二章 PILLARS ---------------------------------------------------------
const pillarCards = content.pillars.map((p, i) => `
  <article class="pillar reveal">
    <span class="pillar__no">${pad2(i + 1)}</span>
    <h3 class="pillar__title">${bi(p.title)}</h3>
    <p class="pillar__desc">${bi(p.desc)}</p>
  </article>`).join('');

const pillars = `
<section class="chapter chapter--tint" id="pillars">
  <div class="wrap">
    ${chapterHead('pillars')}
    <div class="pillars">${pillarCards}</div>
  </div>
</section>`;

// --- 第三章 CASES(起・承・轉・合) ------------------------------------------
const caseBlocks = content.cases.map((c, i) => {
  const links = (c.links && c.links.length)
    ? `<div class="case__links">${c.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>`
    : '';
  return `
  <article class="story reveal" id="case-${esc(c.id)}">
    <div class="story__rail" aria-hidden="true"><span class="story__no">${pad2(i + 1)}</span></div>
    <div class="story__body">
      <p class="story__pillar">${bi(c.pillar)}</p>
      <h3 class="story__title">${bi(c.title)}</h3>
      <ol class="arc">
        <li class="arc__step arc__step--1">
          <h4 class="arc__label">${bi(U.labels.context)}</h4>
          <p>${bi(c.context)}</p>
        </li>
        <li class="arc__step arc__step--2">
          <h4 class="arc__label">${bi(U.labels.role)}</h4>
          <p>${bi(c.role)}</p>
        </li>
        <li class="arc__step arc__step--3">
          <h4 class="arc__label">${bi(U.labels.actions)}</h4>
          <ul class="arc__list">${listItems(c.actions)}</ul>
        </li>
        <li class="arc__step arc__step--4 arc__payoff">
          <h4 class="arc__label">${bi(U.labels.results)}</h4>
          <ul class="arc__results">${listItems(c.results)}</ul>
          ${links}
        </li>
      </ol>
    </div>
  </article>`;
}).join('');

const cases = `
<section class="chapter" id="cases">
  <div class="wrap">
    ${chapterHead('cases')}
    <div class="stories">${caseBlocks}</div>
  </div>
</section>`;

// --- 第四章 METHOD ----------------------------------------------------------
const M = content.method;
const envNodes = M.environments.map((e, i) => `
  <li class="env reveal">
    <span class="env__step">${pad2(i + 1)}</span>
    <h3 class="env__name">${bi(e.name)}</h3>
    <p class="env__role">${bi(e.role)}</p>
  </li>`).join('');

const method = `
<section class="chapter chapter--dark" id="method">
  <div class="wrap">
    ${chapterHead('method')}
    <blockquote class="method__principle reveal"><p>${bi(M.principle)}</p></blockquote>
    <ol class="envs">${envNodes}</ol>
  </div>
</section>`;

// --- 第五章 CREDENTIALS -----------------------------------------------------
const C = content.credentials;
const certs = C.certifications.map((x) => `
  <li class="cred__item">
    <span class="cred__year">${esc(x.year)}</span>
    <span class="cred__name">${bi(x.name)}<em>${bi(x.issuer)}</em></span>
  </li>`).join('');
const langs = C.languages.map((l) => `<li>${bi(l)}</li>`).join('');
const timeline = C.timeline.map((t) => `
  <li class="tl__item">
    <span class="tl__period">${bi(t.period)}</span>
    <p class="tl__org">${bi(t.org)}</p>
    <p class="tl__role">${bi(t.role)}</p>
    <p class="tl__note">${bi(t.note)}</p>
  </li>`).join('');

const credentials = `
<section class="chapter" id="credentials">
  <div class="wrap">
    ${chapterHead('credentials')}
    <div class="cred__grid">
      <div class="cred__block reveal">
        <h3 class="cred__h">${bi(U.labels.certifications)}</h3>
        <ul class="cred__list">${certs}</ul>
        <h3 class="cred__h">${bi(U.labels.languages)}</h3>
        <ul class="cred__langs">${langs}</ul>
      </div>
      <div class="cred__block reveal">
        <h3 class="cred__h">${bi(U.labels.experience)}</h3>
        <ol class="tl">${timeline}</ol>
      </div>
    </div>
  </div>
</section>`;

// --- 終章 CONTACT -----------------------------------------------------------
const K = content.contact;
const icon = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2.3V17h16V7.3l-8 5.3zM5.6 7 12 11.2 18.4 7z"/></svg>',
  line: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3C6.5 3 2 6.6 2 11c0 3.9 3.5 7.2 8.3 7.9.3.1.8.2.9.5.1.3.1.7 0 1l-.1.9c0 .3-.2 1 .9.5s5.9-3.5 8-5.9C21.4 14.3 22 12.7 22 11c0-4.4-4.5-8-10-8zM8.3 13.4H6.4a.5.5 0 0 1-.5-.5V9.1a.5.5 0 0 1 1 0v3.3h1.4a.5.5 0 0 1 0 1zm2 -.5a.5.5 0 0 1-1 0V9.1a.5.5 0 0 1 1 0zm4.6 0a.5.5 0 0 1-.9.3l-1.9-2.6v2.3a.5.5 0 0 1-1 0V9.1a.5.5 0 0 1 .9-.3l1.9 2.6V9.1a.5.5 0 0 1 1 0zm3.1-2.4a.5.5 0 0 1 0 1h-1.4v.9h1.4a.5.5 0 0 1 0 1h-1.9a.5.5 0 0 1-.5-.5V9.1a.5.5 0 0 1 .5-.5h1.9a.5.5 0 0 1 0 1h-1.4v.9z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4.5 3A1.5 1.5 0 1 1 4.5 6 1.5 1.5 0 0 1 4.5 3zM3 8h3v13H3zm6 0h2.9v1.8c.4-.8 1.5-2 3.4-2 3.6 0 4.2 2.3 4.2 5.4V21h-3v-6.9c0-1.6 0-3.6-2.2-3.6s-2.5 1.7-2.5 3.5V21H9z"/></svg>'
};

// 可點擊顯示的聯絡卡(電話、Email):值以編碼寫入 data-c,點擊後解碼
const revealCard = (kind, label, showLabel, value) => `
  <li class="contact-card reveal">
    <span class="contact-card__icon">${icon[kind]}</span>
    <span class="contact-card__label">${bi(label)}</span>
    <span class="contact-card__value" data-reveal-slot>
      <button type="button" class="reveal-btn" data-reveal="${kind}" data-c="${encode(value)}">${bi(showLabel)}</button>
    </span>
  </li>`;

const linkCard = (kind, label, value, href) => `
  <li class="contact-card reveal">
    <span class="contact-card__icon">${icon[kind]}</span>
    <span class="contact-card__label">${bi(label)}</span>
    <span class="contact-card__value"><a href="${esc(href)}" target="_blank" rel="noopener">${esc(value)}<span class="ext" aria-hidden="true"> ↗</span></a></span>
  </li>`;

const contactCards = [
  revealCard('phone', U.labels.phone, U.labels.show_phone, `${K.phone.display}|${K.phone.tel}`),
  revealCard('mail', U.labels.email, U.labels.show_email, K.email),
  linkCard('line', U.labels.line, K.line_id, K.line_url),
  linkCard('linkedin', U.labels.view_linkedin, 'franklichiahaopm', K.linkedin)
].join('');

const contact = `
<section class="chapter chapter--finale" id="contact">
  <div class="wrap">
    ${chapterHead('contact')}
    <p class="contact__line reveal">${bi(K.line)}</p>
    <ul class="contact-cards">${contactCards}</ul>
  </div>
</section>`;

// --- FOOTER -----------------------------------------------------------------
const year = new Date().getFullYear();
const footer = `
<footer class="foot">
  <div class="wrap foot__inner">
    <span>© ${year} ${esc(content.site.author)}</span>
    <span class="foot__meta">PMP · iPAS AI Application Planner · AI-Enabled Project Manager</span>
  </div>
</footer>`;

// --- 組裝 -------------------------------------------------------------------
const body = [hero, about, pillars, cases, method, credentials, contact].join('\n');

const out = template
  .replace('<!--HEAD_META-->', headMeta)
  .replace('<!--JSONLD-->', jsonldTag)
  .replace('<!--SKIP-->', `<span lang="zh">${esc(zh(U.skip_to_content))}</span><span lang="en">${esc(en(U.skip_to_content))}</span>`)
  .replace('<!--NAV-->', nav)
  .replace('<!--MAIN-->', body)
  .replace('<!--FOOTER-->', footer);

fs.writeFileSync(path.join(ROOT, 'index.html'), out, 'utf8');
console.log('✓ 已產出 index.html(' + out.length + ' bytes,' + content.cases.length + ' 個案例)');
