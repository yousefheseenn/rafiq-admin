/* قسم الإحصائيات جوه لوحة الإدارة — إضافي، من غير تعديل app.js */
(function () {
    var SUPA = 'https://rwnpsdfqanojmwwcanpp.supabase.co';
    var KEY = 'sb_publishable_ikZFoUeoSM31C1qb4NS7ZA_la9DmZu6';
    var BOX = 'rafiqStatsBox';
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
    function card(title, meta) {
        var c = el('section', 'background:#fff;border:1px solid rgba(27,21,51,.12);border-radius:16px;padding:16px;margin:14px 0');
        var h = el('div', 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px');
        h.appendChild(el('strong', 'font-size:15px', title));
        if (meta) h.appendChild(el('span', 'font-size:12px;opacity:.65', meta));
        c.appendChild(h);
        return c;
    }
    function table(headers, rows) {
        var t = el('table', 'width:100%;border-collapse:collapse;font-size:13px');
        var tr = el('tr');
        headers.forEach(function (h) { tr.appendChild(el('th', 'text-align:start;padding:6px 4px;font-weight:600;opacity:.7;border-bottom:1px solid rgba(27,21,51,.12)', h)); });
        t.appendChild(tr);
        rows.forEach(function (r) {
            var row = el('tr');
            r.forEach(function (v) { row.appendChild(el('td', 'padding:6px 4px;border-bottom:1px solid rgba(27,21,51,.08)', v)); });
            t.appendChild(row);
        });
        return t;
    }
    function kpi(n, label) {
        var d = el('div', 'background:#fff;border:1px solid rgba(27,21,51,.12);border-radius:16px;padding:14px;min-width:120px;flex:1 1 120px');
        d.appendChild(el('strong', 'display:block;font-size:22px', String(n)));
        d.appendChild(el('span', 'font-size:12px;opacity:.7', label));
        return d;
    }

    function build(data) {
        var box = el('div', '');
        box.id = BOX;
        var hero = el('section', 'margin-bottom:6px');
        hero.appendChild(el('p', 'font-size:12px;letter-spacing:.14em;opacity:.6;margin:0 0 6px', 'الإحصائيات'));
        hero.appendChild(el('h1', 'font-size:24px;margin:0 0 6px', 'إحصائيات الموقع'));
        hero.appendChild(el('p', 'font-size:14px;opacity:.75;margin:0', 'أرقام حقيقية من زوار الموقع، بتتحدث لوحدها كل ١٥ ثانية.'));
        box.appendChild(hero);

        var kpis = el('div', 'display:flex;flex-wrap:wrap;gap:10px;margin:12px 0');
        kpis.appendChild(kpi(data.active_5m || 0, 'دلوقتي (٥ دقايق)'));
        kpis.appendChild(kpi(data.views_today || 0, 'زيارات النهاردة'));
        kpis.appendChild(kpi(data.visitors_today || 0, 'زوار النهاردة'));
        kpis.appendChild(kpi(data.views_7d || 0, 'آخر ٧ أيام'));
        kpis.appendChild(kpi(data.views_30d || 0, 'آخر ٣٠ يوم'));
        kpis.appendChild(kpi(data.views_all || 0, 'كل الزيارات'));
        box.appendChild(kpis);

        var act = card('مين فاتح الموقع دلوقتي (آخر ٥ دقايق)');
        if (!data.active_list || !data.active_list.length) {
            act.appendChild(el('p', 'font-size:13px;opacity:.65;margin:0', 'مفيش حد فاتح الموقع دلوقتي.'));
        } else {
            act.appendChild(table(['الجلسة', 'آخر صفحة', 'آخر ظهور', 'التوقيت', 'الشاشة'], data.active_list.map(function (a) {
                return [a.session || '', a.page || '', fmt(a.last), a.tz || '', a.screen || ''];
            })));
        }
        box.appendChild(act);

        var pg = card('أكتر الصفحات', (data.top_pages || []).length + ' صفحة');
        pg.appendChild(table(['الصفحة', 'عدد الفتحات'], (data.top_pages || []).map(function (p) { return [p.page || '', String(p.c)]; })));
        box.appendChild(pg);

        var dy = card('آخر ٧ أيام');
        dy.appendChild(table(['اليوم', 'زيارات', 'زوار'], (data.by_day || []).map(function (p) { return [p.day, String(p.views), String(p.visitors)]; })));
        box.appendChild(dy);

        box.appendChild(el('p', 'font-size:12px;opacity:.6', 'آخر تحديث: ' + new Date().toLocaleTimeString('ar-EG', { hour12: false })));
        return box;
    }

    function load() {
        var main = document.querySelector('main.pn-body');
        if (!main) return;
        var t = token();
        if (!t) return;
        if (Date.now() - last < 12000) return;
        last = Date.now();
        fetch(SUPA + '/rest/v1/rpc/site_stats', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: '{}' })
            .then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
            .then(function (d) {
                if (!d || d.message) throw new Error('x');
                var old = document.getElementById(BOX);
                var box = build(d);
                if (old) old.replaceWith(box); else main.appendChild(box);
            })
            .catch(function () {
                var main2 = document.querySelector('main.pn-body');
                if (!main2 || document.getElementById(BOX)) return;
                var e = el('div', 'background:#fff;border:1px solid rgba(27,21,51,.12);border-radius:16px;padding:16px;font-size:14px', 'مش عارف أجيب الأرقام دلوقتي. حدّث الصفحة أو ادخل تاني.');
                e.id = BOX;
                main2.appendChild(e);
            });
    }

    function ensureTab() {
        var nav = document.querySelector('nav.pn-tabs');
        if (!nav || nav.querySelector('[data-rafiq-stats]')) return;
        var b = el('button', '', 'الإحصائيات');
        b.type = 'button';
        b.setAttribute('data-rafiq-stats', '1');
        b.className = 'pn-tab';
        b.addEventListener('click', function () { window.location.hash = '#/stats'; });
        nav.appendChild(b);
    }

    function tick() {
        ensureTab();
        var onStats = (window.location.hash || '').replace(/^#\/?/, '') === 'stats';
        var nav = document.querySelector('nav.pn-tabs');
        if (nav) {
            var b = nav.querySelector('[data-rafiq-stats]');
            if (b) b.className = 'pn-tab' + (onStats ? ' is-on' : '');
        }
        if (!onStats) { var old = document.getElementById(BOX); if (old) old.remove(); return; }
        var main = document.querySelector('main.pn-body');
        if (!main) return;
        if (!document.getElementById(BOX)) { load(); }
    }

    window.addEventListener('hashchange', function () { last = 0; tick(); });
    setInterval(tick, 1200);
    setInterval(function () { if ((window.location.hash || '').indexOf('stats') >= 0) { last = 0; load(); } }, 15000);
    tick();
})();
