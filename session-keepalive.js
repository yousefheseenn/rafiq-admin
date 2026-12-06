/* session-keepalive.js — بيجدّد توكن الجلسة قبل ما يخلص، وبيعيد المحاولة لوحة واحدة لو السيرفر رفض بـ401.
   إضافي: مش بيلمس الـbundle. بيشتغل على الموقع ولوحة الإدارة (bac.session و bac.admin.session). */
(function () {
  var SUPA = 'https://rwnpsdfqanojmwwcanpp.supabase.co';
  var KEY = 'sb_publishable_ikZFoUeoSM31C1qb4NS7ZA_la9DmZu6';
  var KEYS = ['bac.session', 'bac.admin.session'];
  var REFRESH_BEFORE_MS = 10 * 60 * 1000; // جدّد قبل الانتهاء بـ10 دقايق
  var CHECK_EVERY_MS = 5 * 60 * 1000;
  var refreshing = {};
  var deadShown = false;

  function read(k) {
    try {
      var s = JSON.parse(localStorage.getItem(k) || 'null');
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }
  function write(k, s) { try { localStorage.setItem(k, JSON.stringify(s)); } catch (e) {} }
  function expMs(s) { return Number(s && s.expires_at) || 0; }
  function needsRefresh(s) { return !!s && expMs(s) > 0 && (expMs(s) - Date.now()) < REFRESH_BEFORE_MS; }

  function banner(text) {
    try {
      var d = document.getElementById('sk-banner');
      if (!d) {
        d = document.createElement('div');
        d.id = 'sk-banner';
        d.setAttribute('style', 'position:fixed;inset-inline:12px;top:12px;z-index:2147483000;background:#1f3a6e;color:#fff;'
          + 'font:14px/1.8 system-ui,"Segoe UI",Tahoma,sans-serif;padding:12px 16px;border-radius:14px;'
          + 'box-shadow:0 12px 30px rgba(6,14,40,.3);text-align:center;direction:rtl');
        document.body.appendChild(d);
      }
      d.textContent = text;
    } catch (e) {}
  }

  // الجلسة ماتت فعلًا: امسحها وروّح لصفحة الدخول
  function sessionDead() {
    if (deadShown) return;
    deadShown = true;
    banner('الجلسة انتهت، بنوديك تسجّل دخول تاني…');
    KEYS.forEach(function (k) {
      if (read(k)) { try { localStorage.removeItem(k); } catch (e) {} }
    });
    setTimeout(function () { location.reload(); }, 1400);
  }

  function refreshKey(k) {
    if (refreshing[k]) return refreshing[k];
    var s = read(k);
    if (!s || !s.refresh_token) return Promise.resolve(null);
    refreshing[k] = (async function () {
      try {
        var r = await rawFetch(SUPA + '/auth/v1/token?grant_type=refresh_token', {
          method: 'POST',
          headers: { apikey: KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: s.refresh_token })
        });
        if (!r.ok) return null;
        var d = await r.json();
        if (!d || !d.access_token) return null;
        var ns = {
          access_token: d.access_token,
          refresh_token: d.refresh_token || s.refresh_token,
          email: (d.user && d.user.email) || s.email || '',
          user_id: (d.user && d.user.id) || s.user_id || '',
          expires_at: Date.now() + (Number(d.expires_in) || 3600) * 1000
        };
        write(k, ns);
        return ns;
      } catch (e) { return null; }
      finally { setTimeout(function () { refreshing[k] = null; }, 0); }
    })();
    return refreshing[k];
  }

  function refreshAll() {
    return Promise.all(KEYS.map(function (k) { return needsRefresh(read(k)) ? refreshKey(k) : Promise.resolve(null); }));
  }

  // التوكن الحالي لأي مفتاح
  function tokenFor(k) { var s = read(k); return s && s.access_token ? s.access_token : null; }

  function rebuild(init, token) {
    var out = {};
    for (var p in init) { if (Object.prototype.hasOwnProperty.call(init, p)) out[p] = init[p]; }
    var h = new Headers(init && init.headers ? init.headers : {});
    h.set('Authorization', 'Bearer ' + token);
    out.headers = h;
    return out;
  }

  var rawFetch = window.fetch.bind(window);
  var patched = false;

  function patchFetch() {
    if (patched) return;
    patched = true;
    window.fetch = async function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var isSupa = url.indexOf(SUPA) !== -1;
      if (!isSupa) return rawFetch(input, init);

      var auth = null;
      try {
        if (init && init.headers) {
          var hh = new Headers(init.headers);
          auth = hh.get('Authorization');
        }
      } catch (e) {}
      var usedKey = null;
      if (auth && auth.indexOf('Bearer ') === 0) {
        var tok = auth.slice(7);
        for (var i = 0; i < KEYS.length; i++) {
          if (tokenFor(KEYS[i]) === tok) { usedKey = KEYS[i]; break; }
        }
      }

      // جدّد قبل الإرسال لو قرب يخلص
      if (usedKey && needsRefresh(read(usedKey))) {
        var fresh = await refreshKey(usedKey);
        if (fresh) return rawFetch(input, rebuild(init, fresh.access_token));
      }

      var res = await rawFetch(input, init);

      // السيرفر رفض: جرّب تجديد مرة واحدة وبعدين أعد المحاولة مرة واحدة
      if (res.status === 401 && usedKey) {
        var ns = await refreshKey(usedKey);
        if (ns) return rawFetch(input, rebuild(init, ns.access_token));
        sessionDead();
      }
      return res;
    };
  }

  function start() {
    patchFetch();
    refreshAll();
    setInterval(refreshAll, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') refreshAll();
    });
    window.addEventListener('online', function () { refreshAll(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
