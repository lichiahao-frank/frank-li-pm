/* main.js — 僅限互動行為:語言切換、列印、平滑捲動、閱讀進度、章節淡入、
   目前章節標示、聯絡方式點擊顯示(防爬蟲)。
   內容不放在此檔;中英文皆已寫入 HTML,本檔只切換 <html data-lang>。 */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- 語言切換(zh <-> en),記憶於 localStorage --------------------------
  var STORAGE_KEY = 'frank-lang';
  function setLang(lang) {
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang === 'en' ? 'en' : 'zh-Hant');
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
  }
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') setLang(saved);
  } catch (e) {}

  var toggle = document.getElementById('lang-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      setLang(root.getAttribute('data-lang') === 'zh' ? 'en' : 'zh');
    });
  }

  // --- 聯絡方式:點擊才解碼顯示(反轉字串 + base64,擋一般爬蟲) ------------
  function decode(s) {
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var text = new TextDecoder('utf-8').decode(bytes);
    return text.split('').reverse().join('');
  }
  function revealContact(btn, focus) {
    var kind = btn.getAttribute('data-reveal');
    var value = decode(btn.getAttribute('data-c'));
    var a = document.createElement('a');
    if (kind === 'phone') {
      var parts = value.split('|');          // 顯示用號碼|tel 用號碼
      a.href = 'tel:' + parts[1];
      a.textContent = parts[0];
    } else {
      a.href = 'mailto:' + value;
      a.textContent = value;
    }
    a.className = 'revealed';
    btn.replaceWith(a);
    if (focus) a.focus();
  }
  function revealAll() {
    document.querySelectorAll('[data-reveal]').forEach(function (b) { revealContact(b, false); });
  }
  document.querySelectorAll('[data-reveal]').forEach(function (btn) {
    btn.addEventListener('click', function () { revealContact(btn, true); });
  });

  // --- 履歷列印:一頁式(one)/ 完整(full) -----------------------------------
  // 以 <html data-print="one|full"> 切換 print.css 的兩種版型;
  // 直接按 Cmd+P 時沒有此屬性,預設印完整版。
  // 網址加 ?print=one 或 ?print=full 可預先指定版型(供產生 PDF 檔用)。
  window.addEventListener('beforeprint', revealAll);
  window.addEventListener('afterprint', function () { root.removeAttribute('data-print'); });
  document.querySelectorAll('[data-print]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      revealAll();
      root.setAttribute('data-print', btn.getAttribute('data-print') === 'one' ? 'one' : 'full');
      window.print();
    });
  });
  var qp = /[?&]print=(one|full)\b/.exec(location.search);
  if (qp) { root.setAttribute('data-print', qp[1]); revealAll(); }

  // --- 平滑錨點捲動 -------------------------------------------------------
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var id = link.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', id);
    });
  });

  // --- 閱讀進度條 ---------------------------------------------------------
  var bar = document.getElementById('progress-bar');
  var ticking = false;
  function updateProgress() {
    var max = root.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (bar) bar.style.transform = 'scaleX(' + ratio + ')';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(updateProgress); }
  }, { passive: true });
  updateProgress();

  // --- 章節淡入(無 IntersectionObserver 或減少動態時直接顯示) -------------
  var reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  // --- 導覽列標示目前章節 -------------------------------------------------
  var navLinks = {};
  document.querySelectorAll('[data-nav]').forEach(function (a) { navLinks[a.getAttribute('data-nav')] = a; });
  if ('IntersectionObserver' in window) {
    var current = null;
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        if (current && navLinks[current]) navLinks[current].removeAttribute('aria-current');
        if (navLinks[id]) navLinks[id].setAttribute('aria-current', 'true');
        current = id;
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(navLinks).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) spy.observe(sec);
    });
  }
})();
