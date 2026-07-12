/* main.js — 僅限互動行為:語言切換、列印、平滑錨點捲動。
   內容不放在此檔;中英文皆已寫入 HTML,本檔只切換 <html data-lang>。 */
(function () {
  'use strict';
  var root = document.documentElement;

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

  // --- 下載一頁履歷:觸發列印對話框 --------------------------------------
  document.querySelectorAll('[data-print]').forEach(function (btn) {
    btn.addEventListener('click', function () { window.print(); });
  });

  // --- 平滑錨點捲動(尊重 reduced-motion 由 CSS 處理) --------------------
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var id = link.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', id);
    });
  });
})();
