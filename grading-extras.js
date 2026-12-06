/* قسم التصحيح جوه لوحة الإدارة — إضافي */
(function () {
    var S = 'https://rwnpsdfqanojmwwcanpp.supabase.co';
    var KEY = 'sb_publishable_ikZFoUeoSM31C1qb4NS7ZA_la9DmZu6';
    var BOX = 'rafiqGradingBox';

    function token() {
        try { var o = JSON.parse(localStorage.getItem('bac.admin.session') || 'null'); return o && o.access_token; } catch (e) { return null; }
    }
    function H() { return { apikey: KEY, Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }; }
    function el(t, style, text) {
        var e = document.createElement(t);
        if (style) e.setAttribute('style', style);
        if (text !== undefined) e.textContent = text;
        return e;
    }
    function fmt(iso) { try { return new Date(iso).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return '—'; } }

    var prompts = {};
    function loadPrompts() {
        return fetch(S + '/rest/v1/content_questions?select=id,prompt,model_answer&limit=5000', { headers: H() })
            .then(function (r) { return r.json(); })
            .then(function (rows) { (rows || []).forEach(function (q) { prompts[q.id] = q; }); })
            .catch(function () {});
    }

    function card(title, meta) {
        var c = el('section', 'background:#fff;border:1px solid rgba(27,21,51,.12);border-radius:16px;padding:16px;margin:14px 0');
        var h = el('div', 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px');
        h.appendChild(el('strong', 'font-size:15px', title));
        if (meta) h.appendChild(el('span', 'font-size:12px;opacity:.65', meta));
        c.appendChild(h);
        return c;
    }
    function btn(label, primary) {
        var b = el('button', 'padding:8px 14px;border-radius:10px;border:1px solid ' + (primary ? '#1b1533' : 'rgba(27,21,51,.2)') + ';background:' + (primary ? '#1b1533' : '#fff') + ';color:' + (primary ? '#fff' : '#1b1533') + ';font-family:inherit;font-size:13px;cursor:pointer;margin-inline-end:6px', label);
        b.type = 'button';
        return b;
    }

    function renderAttempt(a, host, refresh) {
        var box = card(a.lesson + ' · ' + (a.subject || ''), 'محاولة #' + a.id + ' · ' + (a.email || '') + ' · ' + fmt(a.created_at));
        var essays = Array.isArray(a.essays) ? a.essays : [];
        if (!essays.length) { box.appendChild(el('p', 'font-size:13px;opacity:.7;margin:0', 'المحاولة دي ملهاش أسئلة مقالية.')); host.appendChild(box); return; }

        var state = essays.map(function (e) { return typeof e.score === 'number' ? e.score : 0; });

        var totalLine = el('p', 'font-size:13px;margin:0 0 10px', 'اختياري: ' + (a.mcq_score || 0) + '/' + (a.mcq_total || 0) + ' · مقالي: ' + essays.length + ' سؤال');
        box.appendChild(totalLine);

        essays.forEach(function (e, i) {
            var q = prompts[e.id] || {};
            var wrap = el('div', 'border:1px solid rgba(27,21,51,.12);border-radius:12px;padding:12px;margin:10px 0');
            wrap.appendChild(el('div', 'font-size:13px;font-weight:600;margin-bottom:6px', 'سؤال ' + (i + 1) + ': ' + (q.prompt || e.id)));
            wrap.appendChild(el('div', 'font-size:13px;background:#f6f5fa;border-radius:10px;padding:10px;white-space:pre-wrap;margin-bottom:6px', 'إجابة الطالب: ' + (e.answer || '(فاضية)')));
            if (q.model_answer) wrap.appendChild(el('div', 'font-size:12px;opacity:.75;margin-bottom:8px;white-space:pre-wrap', 'الإجابة النموذجية: ' + q.model_answer));

            var row = el('div', 'display:flex;flex-wrap:wrap;gap:6px;align-items:center');
            var out = el('span', 'font-size:13px;font-weight:600;min-width:70px', 'الدرجة: 0');
            var setScore = function (v) {
                state[i] = v;
                out.textContent = 'الدرجة: ' + v;
                inp.value = String(v);
            };
            var bFull = btn('صح', true); bFull.addEventListener('click', function () { setScore(1); });
            var bHalf = btn('نص درجة'); bHalf.addEventListener('click', function () { setScore(0.5); });
            var bZero = btn('غلط'); bZero.addEventListener('click', function () { setScore(0); });
            var inp = el('input', 'width:70px;padding:7px 9px;border:1px solid rgba(27,21,51,.2);border-radius:10px;font-family:inherit;font-size:13px');
            inp.type = 'number'; inp.step = '0.25'; inp.min = '0'; inp.max = '1'; inp.value = String(state[i]);
            inp.addEventListener('input', function () { var v = parseFloat(inp.value); state[i] = isNaN(v) ? 0 : Math.max(0, Math.min(1, v)); out.textContent = 'الدرجة: ' + state[i]; });

            row.appendChild(bFull); row.appendChild(bHalf); row.appendChild(bZero); row.appendChild(inp); row.appendChild(out);
            wrap.appendChild(row);
            box.appendChild(wrap);
        });

        var save = btn('حفظ الدرجات', true);
        save.setAttribute('style', 'padding:10px 18px;border-radius:12px;border:0;background:#1b1533;color:#fff;font-family:inherit;font-size:14px;cursor:pointer;margin-top:6px');
        var msg = el('span', 'font-size:13px;margin-inline-start:10px');
        save.addEventListener('click', function () {
            save.disabled = true; msg.textContent = 'بتحفظ...'; msg.style.color = '#1b1533';
            var essays2 = essays.map(function (e, i) { return { id: e.id, answer: e.answer || '', score: state[i] }; });
            var sum = state.reduce(function (x, y) { return x + y; }, 0);
            fetch(S + '/rest/v1/exam_attempts?id=eq.' + a.id, {
                method: 'PATCH', headers: Object.assign(H(), { Prefer: 'return=representation' }),
                body: JSON.stringify({ essays: essays2, essay_score: sum, essay_total: essays.length, status: 'graded', graded_at: new Date().toISOString() })
            }).then(function (r) { return r.text().then(function (tx) { return { ok: r.ok, status: r.status, tx: tx }; }); })
                .then(function (res) {
                    save.disabled = false;
                    if (!res.ok) { msg.textContent = 'الحفظ فشل (' + res.status + ') ' + res.tx.slice(0, 120); msg.style.color = '#b3261e'; return; }
                    msg.textContent = 'اتحفظ ✓ ' + sum + '/' + essays.length;
                    msg.style.color = '#1b6e3c';
                    if (refresh) refresh();
                })
                .catch(function () { save.disabled = false; msg.textContent = 'مشكلة في الاتصال.'; msg.style.color = '#b3261e'; });
        });
        var actions = el('div', 'display:flex;align-items:center;gap:6px;margin-top:4px');
        actions.appendChild(save); actions.appendChild(msg);
        box.appendChild(actions);
        host.appendChild(box);
    }

    function load() {
        var main = document.querySelector('main.pn-body');
        if (!main || !token()) return;
        var box = el('div', ''); box.id = BOX;
        var hero = el('section', 'margin-bottom:6px');
        hero.appendChild(el('p', 'font-size:12px;letter-spacing:.14em;opacity:.6;margin:0 0 6px', 'التصحيح'));
        hero.appendChild(el('h1', 'font-size:24px;margin:0 0 6px', 'تصحيح المقالي'));
        hero.appendChild(el('p', 'font-size:14px;opacity:.75;margin:0', 'المحاولات اللي مستنية تصحيح. اضغط صح / نص درجة / غلط أو اكتب درجة، وبعدها حفظ.'));
        box.appendChild(hero);

        fetch(S + '/rest/v1/exam_attempts?select=*&status=eq.pending&order=id.desc&limit=50', { headers: H() })
            .then(function (r) { return r.json(); })
            .then(function (rows) {
                var pending = (rows || []).filter(function (r) { return r.status === 'pending'; });
                var list = el('div', '');
                if (!pending.length) list.appendChild(el('p', 'font-size:14px;opacity:.7', 'مفيش محاولات مستنية تصحيح دلوقتي.'));
                pending.forEach(function (a) { renderAttempt(a, list, function () { setTimeout(function () { var old = document.getElementById(BOX); if (old) old.remove(); load(); }, 600); }); });
                box.appendChild(list);
                var old = document.getElementById(BOX);
                if (old) old.replaceWith(box); else main.appendChild(box);
            })
            .catch(function () {
                box.appendChild(el('p', 'font-size:14px', 'مش عارف أجيب المحاولات دلوقتي.'));
                var old = document.getElementById(BOX);
                if (old) old.replaceWith(box); else main.appendChild(box);
            });
    }

    function ensureTab() {
        var nav = document.querySelector('nav.pn-tabs');
        if (!nav || nav.querySelector('[data-rafiq-grade]')) return;
        var b = el('button', '', 'التصحيح');
        b.type = 'button'; b.className = 'pn-tab'; b.setAttribute('data-rafiq-grade', '1');
        b.addEventListener('click', function () { window.location.hash = '#/grade'; });
        nav.appendChild(b);
    }

    var loaded = false;
    function tick() {
        ensureTab();
        var on = (window.location.hash || '').replace(/^#\/?/, '') === 'grade';
        var nav = document.querySelector('nav.pn-tabs');
        if (nav) { var b = nav.querySelector('[data-rafiq-grade]'); if (b) b.className = 'pn-tab' + (on ? ' is-on' : ''); }
        if (!on) { var old = document.getElementById(BOX); if (old) old.remove(); loaded = false; return; }
        var main = document.querySelector('main.pn-body');
        if (!main) return;
        if (!document.getElementById(BOX) && !loaded) {
            loaded = true;
            loadPrompts().then(load);
        }
    }

    window.addEventListener('hashchange', function () { loaded = false; tick(); });
    setInterval(tick, 1200);
    tick();
})();
