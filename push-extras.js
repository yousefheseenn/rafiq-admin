/* قسم إشعارات Push جوه لوحة الإدارة — إضافي، من غير تعديل app.js
   بيستخدم Edge Function site-api / notif_send عشان الإشعار يوصل كـ Web Push كمان،
   مش بس يتسجل جوه الموقع. */
(function () {
    var S = 'https://rwnpsdfqanojmwwcanpp.supabase.co';
    var KEY = 'sb_publishable_ikZFoUeoSM31C1qb4NS7ZA_la9DmZu6';
    var BOX = 'rafiqPushBox';

    function token() {
        try { var o = JSON.parse(localStorage.getItem('bac.admin.session') || 'null'); return o && o.access_token; } catch (e) { return null; }
    }
    function el(t, style, text) {
        var e = document.createElement(t);
        if (style) e.setAttribute('style', style);
        if (text !== undefined) e.textContent = text;
        return e;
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
        var b = el('button', 'padding:8px 14px;border-radius:10px;border:1px solid ' + (primary ? '#1b1533' : 'rgba(27,21,51,.2)') + ';background:' + (primary ? '#1b1533' : '#fff') + ';color:' + (primary ? '#fff' : '#1b1533') + ';font-family:inherit;font-size:13px;cursor:pointer', label);
        b.type = 'button';
        return b;
    }
    function field(labelText, placeholder) {
        var w = el('label', 'display:block;margin:8px 0');
        w.appendChild(el('span', 'display:block;font-size:12px;opacity:.7;margin-bottom:4px', labelText));
        var i = el('input', 'width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid rgba(27,21,51,.18);border-radius:10px;font-family:inherit;font-size:14px');
        i.placeholder = placeholder || '';
        w.appendChild(i);
        return { wrap: w, input: i };
    }

    async function send(title, body, audience, ids) {
        var r = await fetch(S + '/functions/v1/site-api', {
            method: 'POST',
            headers: { apikey: KEY, Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'notif_send', title: title, body: body, audience: audience, user_ids: ids })
        });
        return await r.json().catch(function () { return {}; });
    }

    function build(main) {
        var box = el('div', '');
        box.id = BOX;
        box.appendChild(el('p', 'font-size:12px;letter-spacing:.14em;opacity:.6;margin:0 0 6px', 'الإشعارات'));
        box.appendChild(el('h1', 'font-size:24px;margin:0 0 6px', 'إرسال إشعار + Web Push'));
        box.appendChild(el('p', 'font-size:14px;opacity:.75;margin:0 0 12px', 'الإرسال هنا بيسجّل الإشعار جوه الموقع وكمان بيبعته Web Push للأجهزة اللي مفعّلة الإشعارات. لو الـpushed = 0 يبقى مفيش جهاز مسجّل.'));

        var c = card('إشعار جديد');
        var t = field('العنوان', 'مثال: امتحان بكرة');
        var b = field('النص', 'اكتب نص الإشعار');
        var a = field('المستهدف: all لكل الطلبة النشطين، أو اكتب user_id واحد', 'all');
        a.input.value = 'all';
        c.appendChild(t.wrap); c.appendChild(b.wrap); c.appendChild(a.wrap);
        var out = el('p', 'font-size:13px;margin:10px 0 0;min-height:20px', '');
        var go = btn('إرسال', true);
        go.addEventListener('click', async function () {
            var aud = (a.input.value || 'all').trim();
            var ids = aud === 'all' ? [] : aud.split(/[,\s]+/).filter(Boolean);
            go.disabled = true; out.style.color = '#1b1533'; out.textContent = 'بيتبعت…';
            try {
                var res = await send((t.input.value || '').trim(), (b.input.value || '').trim(), aud === 'all' ? 'all' : 'users', ids);
                if (res && res.ok) {
                    out.textContent = 'تم: اتسجل ' + res.sent + ' إشعار، ووصل Push فعليًا لـ' + res.pushed + ' جهاز.';
                    out.style.color = res.pushed > 0 ? '#0a7d4f' : '#a15c00';
                } else {
                    out.textContent = 'فشل: ' + ((res && (res.error || res.detail)) || 'مفيش رد');
                    out.style.color = '#b3261e';
                }
            } catch (e) {
                out.textContent = 'فشل الاتصال بالدالة.';
                out.style.color = '#b3261e';
            }
            go.disabled = false;
        });
        var row = el('div', 'margin-top:12px;display:flex;align-items:center;gap:10px');
        row.appendChild(go); row.appendChild(out);
        c.appendChild(row);
        box.appendChild(c);
        main.appendChild(box);
    }

    function ensureTab() {
        var nav = document.querySelector('nav.pn-tabs');
        if (!nav || nav.querySelector('[data-rafiq-push]')) return;
        var b = el('button', '', 'Push');
        b.type = 'button'; b.className = 'pn-tab'; b.setAttribute('data-rafiq-push', '1');
        b.addEventListener('click', function () { window.location.hash = '#/push'; });
        nav.appendChild(b);
    }

    var loaded = false;
    function tick() {
        ensureTab();
        var on = (window.location.hash || '').replace(/^#\/?/, '') === 'push';
        var nav = document.querySelector('nav.pn-tabs');
        if (nav) { var b = nav.querySelector('[data-rafiq-push]'); if (b) b.className = 'pn-tab' + (on ? ' is-on' : ''); }
        if (!on) { var old = document.getElementById(BOX); if (old) old.remove(); loaded = false; return; }
        var main = document.querySelector('main.pn-body');
        if (!main || document.getElementById(BOX)) return;
        build(main);
    }

    window.addEventListener('hashchange', function () { loaded = false; tick(); });
    setInterval(tick, 1200);
    tick();
})();
