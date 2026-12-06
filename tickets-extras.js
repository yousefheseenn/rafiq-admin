/* قسم «تذاكر الدعم» جوه لوحة الإدارة — إضافي، مش بيلمس app.js */
(function () {
    var SUPA = 'https://rwnpsdfqanojmwwcanpp.supabase.co';
    var KEY = 'sb_publishable_ikZFoUeoSM31C1qb4NS7ZA_la9DmZu6';
    var BOX = 'rafiqTicketsBox';
    var last = 0;

    function token() {
        try {
            var o = JSON.parse(window.localStorage.getItem('bac.admin.session') || 'null');
            return o && o.access_token ? o.access_token : null;
        } catch (e) { return null; }
    }
    function el(t, style, text) {
        var e = document.createElement(t);
        if (style) e.setAttribute('style', style);
        if (text !== undefined) e.textContent = text;
        return e;
    }
    function fmt(iso) {
        try { return new Date(iso).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
        catch (e) { return '—'; }
    }

    function card(t) {
        var c = el('section', 'background:#fff;border:1px solid rgba(27,21,51,.12);border-radius:16px;padding:16px;margin:14px 0');
        var head = el('div', 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px');
        head.appendChild(el('strong', 'font-size:14px', t.kind === 'psych' ? 'دعم نفسي' : 'دعم فني'));
        head.appendChild(el('span', 'font-size:12px;opacity:.65', fmt(t.created_at) + ' · ' + (t.status === 'answered' ? 'اترد عليها' : 'مفتوحة')));
        c.appendChild(head);
        c.appendChild(el('p', 'font-size:14px;line-height:1.9;margin:0 0 10px;white-space:pre-line', t.body));
        if (t.admin_reply) {
            c.appendChild(el('p', 'font-size:13px;background:#f4f6fb;border-radius:12px;padding:10px;margin:0 0 10px;white-space:pre-line', 'ردك: ' + t.admin_reply));
        }
        var ta = document.createElement('textarea');
        ta.placeholder = 'اكتب الرد…';
        ta.value = t.admin_reply || '';
        ta.setAttribute('style', 'width:100%;box-sizing:border-box;min-height:70px;border:1px solid rgba(27,21,51,.2);border-radius:12px;padding:10px;font:inherit;font-size:14px');
        c.appendChild(ta);
        var btn = el('button', 'margin-top:8px;border:0;border-radius:12px;background:#1f3a6e;color:#fff;font:inherit;font-size:14px;padding:10px 18px;cursor:pointer', 'ابعت الرد');
        btn.type = 'button';
        btn.addEventListener('click', function () {
            var v = (ta.value || '').trim();
            if (!v) { ta.focus(); return; }
            btn.disabled = true;
            btn.textContent = 'بنبعت…';
            fetch(SUPA + '/rest/v1/support_tickets?id=eq.' + t.id, {
                method: 'PATCH',
                headers: { apikey: KEY, Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
                body: JSON.stringify({ admin_reply: v, status: 'answered', replied_at: new Date().toISOString() })
            }).then(function (r) {
                if (!r.ok) throw new Error('x');
                btn.textContent = 'اتبعت ✓';
                last = 0;
            }).catch(function () {
                btn.disabled = false;
                btn.textContent = 'مش اتبعت، جرّب تاني';
            });
        });
        c.appendChild(btn);
        return c;
    }

    function build(rows) {
        var box = el('div', '');
        box.id = BOX;
        var hero = el('section', 'margin-bottom:6px');
        hero.appendChild(el('p', 'font-size:12px;letter-spacing:.14em;opacity:.6;margin:0 0 6px', 'الدعم'));
        hero.appendChild(el('h1', 'font-size:24px;margin:0 0 6px', 'تذاكر الدعم'));
        hero.appendChild(el('p', 'font-size:14px;opacity:.75;margin:0', 'التذاكر النفسية بتظهر هنا بس. الرد بيوصل للمستخدم في شات الدعم عنده.'));
        box.appendChild(hero);
        var open = rows.filter(function (r) { return r.status !== 'answered'; }).length;
        box.appendChild(el('p', 'font-size:13px;margin:10px 0;opacity:.8', 'مفتوحة: ' + open + ' · الكل: ' + rows.length));
        if (!rows.length) {
            box.appendChild(el('div', 'background:#fff;border:1px solid rgba(27,21,51,.12);border-radius:16px;padding:16px;font-size:14px', 'مفيش تذاكر لحد الآن.'));
            return box;
        }
        rows.forEach(function (t) { box.appendChild(card(t)); });
        return box;
    }

    function load() {
        var main = document.querySelector('main.pn-body');
        if (!main) return;
        var t = token();
        if (!t) return;
        if (Date.now() - last < 8000) return;
        last = Date.now();
        fetch(SUPA + '/rest/v1/support_tickets?select=id,kind,body,status,admin_reply,created_at,replied_at&order=created_at.desc&limit=50', {
            headers: { apikey: KEY, Authorization: 'Bearer ' + t }
        }).then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
            .then(function (rows) {
                var old = document.getElementById(BOX);
                var box = build(rows || []);
                if (old) old.replaceWith(box); else main.appendChild(box);
            })
            .catch(function () {
                var main2 = document.querySelector('main.pn-body');
                if (!main2 || document.getElementById(BOX)) return;
                var e = el('div', 'background:#fff;border:1px solid rgba(27,21,51,.12);border-radius:16px;padding:16px;font-size:14px', 'مش عارف أجيب التذاكر دلوقتي. حدّث الصفحة أو ادخل تاني.');
                e.id = BOX;
                main2.appendChild(e);
            });
    }

    function ensureTab() {
        var nav = document.querySelector('nav.pn-tabs');
        if (!nav || nav.querySelector('[data-rafiq-tickets]')) return;
        var b = el('button', '', 'تذاكر الدعم');
        b.type = 'button';
        b.setAttribute('data-rafiq-tickets', '1');
        b.className = 'pn-tab';
        b.addEventListener('click', function () { window.location.hash = '#/tickets'; });
        nav.appendChild(b);
    }

    function tick() {
        ensureTab();
        var onTickets = (window.location.hash || '').replace(/^#\/?/, '') === 'tickets';
        var nav = document.querySelector('nav.pn-tabs');
        if (nav) {
            var b = nav.querySelector('[data-rafiq-tickets]');
            if (b) b.className = 'pn-tab' + (onTickets ? ' is-on' : '');
        }
        if (!onTickets) { var old = document.getElementById(BOX); if (old) old.remove(); return; }
        var main = document.querySelector('main.pn-body');
        if (!main) return;
        if (!document.getElementById(BOX)) load();
    }

    window.addEventListener('hashchange', function () { last = 0; tick(); });
    setInterval(tick, 1200);
    setInterval(function () { if ((window.location.hash || '').indexOf('tickets') >= 0) { last = 0; load(); } }, 12000);
    tick();
})();
