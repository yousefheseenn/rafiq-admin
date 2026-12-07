/* admin-polish.js — إصلاحات شكل لوحة الإدارة على الموبايل. إضافي، مش بيلمس app.js */
(function () {
  var CSS = ''
    + 'html,body{max-width:100%;overflow-x:hidden}'
    + '.pn-top{display:flex;align-items:center;gap:8px}'
    + '.pn-top .pn-mail,.pn-top [class*="mail"],.pn-top small{max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + 'table{max-width:100%}'
    + 'td,th{overflow-wrap:anywhere;word-break:break-word}'
    + '.pn-tscroll{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}'
    + '.pn-tscroll table{min-width:0}'
    + '@media (max-width:520px){'
    + '  .pn-tab{padding-inline:10px;font-size:12.5px}'
    + '  .pn-nav{padding-inline:8px}'
    + '}';

  function injectCss() {
    if (document.getElementById('pn-polish-css')) return;
    var s = document.createElement('style');
    s.id = 'pn-polish-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function wrapTables() {
    var tables = document.querySelectorAll('table');
    for (var i = 0; i < tables.length; i++) {
      var t = tables[i];
      var p = t.parentElement;
      if (p && p.classList && p.classList.contains('pn-tscroll')) continue;
      var box = document.createElement('div');
      box.className = 'pn-tscroll';
      p.insertBefore(box, t);
      box.appendChild(t);
    }
  }

  function navHint() {
    var nav = document.querySelector('.pn-nav');
    if (!nav || nav.getAttribute('data-pn-hint') === '1') return;
    nav.setAttribute('data-pn-hint', '1');
    nav.style.overflowX = 'auto';
    nav.style.scrollBehavior = 'smooth';
  }

  function run() {
    injectCss();
    wrapTables();
    navHint();
  }

  function boot() {
    run();
    setTimeout(run, 800);
    setTimeout(run, 2500);
    var mo = new MutationObserver(function () {
      clearTimeout(window.__pnPolishT);
      window.__pnPolishT = setTimeout(run, 250);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
