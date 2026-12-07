/* verify-questions.js — تاب «توثيق الأسئلة» في لوحة الإدارة.
   لكل سؤال: خانة مصدر + «وثّق» + «إلغاء التوثيق»، والحفظ في عمود source.
   فلتر «غير موثق» + بحث + تصفية بالمادة، والعدّاد بيقول الحقيقة.
   إضافي: مش بيلمس app.js بتاع اللوحة. */
(function () {
  'use strict';
  var SUPA = 'https://rwnpsdfqanojmwwcanpp.supabase.co';
  var KEY = 'sb_publishable_ikZFoUeoSM31C1qb4NS7ZA_la9DmZu6';
  var SK = 'bac.admin.session';
  var state = { on: false, filter: 'draft', subject: '', q: '', page: 0, per: 20, counts: null, rows: [], total: 0, busy: false };
  var box = null;

  function session() {
    try { return JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) { return null; }
  }

  function refreshIfNeeded() {
    var s = session();
    if (!s || !s.refresh_token) return Promise.resolve(s);
    if (Number(s.expires_at || 0) - Date.now() > 60000) return Promise.resolve(s);
    return fetch(SUPA + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.access_token) return s;
      var n = { access_token: j.access_token, refresh_token: j.refresh_token, email: (j.user && j.user.email) || s.email, user_id: (j.user && j.user.id) || s.user_id, expires_at: Date.now() + (j.expires_in || 3600) * 1000 };
      try { localStorage.setItem(SK, JSON.stringify(n)); } catch (e) {}
      return n;
    });
  }

  function api(path, opts) {
    return refreshIfNeeded().then(function (s) {
      var o = opts || {};
      o.headers = Object.assign({
        apikey: KEY,
        Authorization: 'Bearer ' + ((s && s.access_token) || ''),
        'Content-Type': 'application/json'
      }, o.headers || {});
      return fetch(SUPA + '/rest/v1' + path, o);
    });
  }

  function countQuery(extra) {
    return api('/content_questions?select=id&active=eq.true' + (extra || ''), {
      method: 'HEAD', headers: { Prefer: 'count=exact', Range: '0-0' }
    }).then(function (r) {
      return Number((((r.headers.get('content-range') || '0/0').split('/'))[1]) || 0);
    }).catch(function () { return 0; });
  }

  function fetchAll(path) {
    var out = [], off = 0;
    function step() {
      return api(path + '&limit=1000&offset=' + off)
        .then(function (r) { return r.json(); })
        .then(function (rows) {
          if (!Array.isArray(rows) || !rows.length) return out;
          out = out.concat(rows);
          off += rows.length;
          if (rows.length < 1000) return out;
          return step();
        });
    }
    return step();
  }

  function loadCounts() {
    return Promise.all([
      countQuery(''),
      fetchAll('/content_questions?select=id,source&active=eq.true&source=not.is.null').catch(function () { return []; })
    ]).then(function (res) {
      var ver = (res[1] || []).filter(function (q) { return q.source != null && String(q.source).trim() !== ''; }).length;
      state.counts = { total: res[0], verified: ver, draft: Math.max(0, res[0] - ver) };
      return state.counts;
    });
  }

  function listQuery() {
    var q = '/content_questions?select=id,subject,lesson,kind,prompt,source&active=eq.true&order=id&limit=' + state.per + '&offset=' + (state.page * state.per);
    if (state.filter === 'draft') q += '&or=(source.is.null,source.eq.)';
    if (state.filter === 'verified') q += '&source=not.is.null';
    if (state.subject) q += '&subject=eq.' + encodeURIComponent(state.subject);
    if (state.q) q += '&prompt=ilike.*' + encodeURIComponent(state.q) + '*';
    return api(q).then(function (r) { return r.json(); }).then(function (rows) {
      state.rows = (rows || []).filter(function (x) { return state.filter !== 'verified' || (x.source && String(x.source).trim() !== ''); });
      return state.rows;
    });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function render() {
    if (!box) return;
    box.innerHTML = '';
    var head = el('section', 'pn-hero');
    head.appendChild(el('p', 'pn-eyebrow', 'بنك الأسئلة'));
    head.appendChild(el('h2', 'pn-h2', 'توثيق الأسئلة'));
    var c = state.counts || { total: 0, verified: 0, draft: 0 };
    head.appendChild(el('p', 'pn-lead', c.total + ' سؤال: ' + c.verified + ' موثق، ' + c.draft + ' محتاج توثيق. السؤال يتحسب موثق لما يتكتب مصدره هنا، والطالب يشوف «موثق» أو «تدريب» على السؤال.'));
    box.appendChild(head);

    var card = el('section', 'bac-card');
    var chips = el('div', 'bac-chips');
    [['draft', 'غير موثق (' + c.draft + ')'], ['verified', 'موثق (' + c.verified + ')'], ['all', 'الكل (' + c.total + ')']].forEach(function (pair) {
      var b = el('button', 'bac-chip' + (state.filter === pair[0] ? ' is-active' : ''), pair[1]);
      b.type = 'button';
      b.addEventListener('click', function () { state.filter = pair[0]; state.page = 0; reload(); });
      chips.appendChild(b);
    });
    card.appendChild(chips);

    var tools = el('div', 'bac-chips');
    var input = el('input', 'bac-input');
    input.type = 'text';
    input.placeholder = 'دوّر في نص السؤال…';
    input.value = state.q;
    input.style.maxWidth = '320px';
    input.addEventListener('change', function () { state.q = input.value.trim(); state.page = 0; reload(); });
    tools.appendChild(input);
    var sel = el('select', 'bac-input');
    sel.style.maxWidth = '200px';
    [['', 'كل المواد'], ['arabic', 'عربي'], ['english', 'إنجليزي'], ['history', 'تاريخ'], ['psychology', 'علم نفس'], ['math', 'رياضيات'], ['physics', 'فيزياء'], ['chemistry', 'كيمياء'], ['programming', 'برمجة']].forEach(function (pair) {
      var o = el('option', null, pair[1]);
      o.value = pair[0];
      if (state.subject === pair[0]) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { state.subject = sel.value; state.page = 0; reload(); });
    tools.appendChild(sel);
    card.appendChild(tools);

    var list = el('div', 'pn-list');
    list.style.cssText = 'display:flex;flex-direction:column;gap:12px';
    if (state.busy) list.appendChild(el('p', 'bac-meta', 'بجيب الأسئلة…'));
    state.rows.forEach(function (q) {
      var row = el('div', 'bac-card');
      row.style.cssText = 'gap:8px;padding:12px;border-radius:12px';
      row.appendChild(el('p', 'bac-meta', (q.subject || '') + ' · ' + (q.lesson || '') + ' · ' + (q.kind === 'mcq' ? 'اختياري' : 'مقالي')));
      var p = el('p', null, q.prompt || '');
      p.style.cssText = 'margin:0;font-size:14px;line-height:1.8';
      row.appendChild(p);
      var src = el('input', 'bac-input');
      src.type = 'text';
      src.placeholder = 'المصدر: كتاب الوزارة — المادة، الجزء، صفحة …';
      src.value = q.source || '';
      row.appendChild(src);
      var btns = el('div', 'bac-chips');
      var ok = el('button', 'bac-btn is-primary is-compact', 'وثّق');
      ok.type = 'button';
      ok.addEventListener('click', function () {
        var v = (src.value || '').trim();
        if (!v) { alert('اكتب المصدر الأول.'); return; }
        save(q.id, v, ok);
      });
      var no = el('button', 'bac-btn is-ghost is-compact', 'إلغاء التوثيق');
      no.type = 'button';
      no.addEventListener('click', function () { save(q.id, '', no); });
      btns.appendChild(ok);
      btns.appendChild(no);
      row.appendChild(btns);
      list.appendChild(row);
    });
    if (!state.busy && !state.rows.length) list.appendChild(el('p', 'bac-empty', 'مفيش أسئلة في الفلتر ده.'));
    card.appendChild(list);

    var pager = el('div', 'bac-chips');
    var prev = el('button', 'bac-btn is-compact', 'اللي قبل');
    prev.type = 'button';
    prev.disabled = state.page === 0;
    prev.addEventListener('click', function () { state.page = Math.max(0, state.page - 1); reload(); });
    var next = el('button', 'bac-btn is-compact', 'اللي بعد');
    next.type = 'button';
    next.addEventListener('click', function () { state.page += 1; reload(); });
    pager.appendChild(prev);
    pager.appendChild(el('span', 'bac-meta', 'صفحة ' + (state.page + 1)));
    pager.appendChild(next);
    card.appendChild(pager);
    box.appendChild(card);
  }

  function save(id, value, btn) {
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = 'بيحفظ…';
    api('/content_questions?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ source: value })
    }).then(function (r) {
      btn.disabled = false;
      btn.textContent = r.ok ? 'اتحفظ ✓' : 'فشل';
      if (r.ok) { state.counts = null; loadCounts().then(reload); }
      setTimeout(function () { btn.textContent = old; }, 1800);
    }).catch(function () { btn.disabled = false; btn.textContent = 'فشل'; });
  }

  function reload() {
    state.busy = true;
    render();
    var p = state.counts ? Promise.resolve(state.counts) : loadCounts();
    p.then(listQuery).then(function () { state.busy = false; render(); })
      .catch(function () { state.busy = false; render(); });
  }

  function activate() {
    var main = document.querySelector('main.pn-body');
    if (!main) return;
    if (!box) {
      box = document.createElement('div');
      box.id = 'vq-root';
    }
    Array.prototype.forEach.call(main.children, function (c) { c.style.display = 'none'; });
    if (!box.parentNode) main.appendChild(box);
    state.on = true;
    markTab();
    reload();
  }

  function deactivate() {
    state.on = false;
    if (box && box.parentNode) box.parentNode.removeChild(box);
    var main = document.querySelector('main.pn-body');
    if (main) Array.prototype.forEach.call(main.children, function (c) { c.style.display = ''; });
    markTab();
  }

  function markTab() {
    var tabs = document.querySelectorAll('nav.pn-tabs .pn-tab');
    Array.prototype.forEach.call(tabs, function (t) {
      if (t.dataset.vq === '1') t.classList.toggle('is-on', state.on);
      else if (state.on) t.classList.remove('is-on');
    });
  }

  function addTab() {
    var nav = document.querySelector('nav.pn-tabs');
    if (!nav || nav.querySelector('[data-vq="1"]')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pn-tab';
    b.dataset.vq = '1';
    b.textContent = 'توثيق الأسئلة';
    b.addEventListener('click', function () { activate(); });
    nav.appendChild(b);
  }

  function boot() {
    addTab();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('nav.pn-tabs .pn-tab');
      if (t && t.dataset.vq !== '1' && state.on) deactivate();
    }, true);
    new MutationObserver(function () {
      addTab();
      if (state.on) {
        var main = document.querySelector('main.pn-body');
        if (main && box && !box.parentNode) activate();
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
