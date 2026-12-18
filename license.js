/* منشأتي — نظام التسجيل والتجربة ورمز الاشتراك — Design Wail Elzain
   ------------------------------------------------------------------
   - أول فتح: يسجّل العميل اسمه وإيميله وتلفونه واسم منشأته، وتوصلك بياناته على إيميلك مع رمز الاشتراك الخاص فيه.
   - بعدها يجرّب التطبيق TRIAL_MIN دقيقة، ثم يُقفل برسالة حقوق النشر حتى يدخّل رمز الاشتراك.
   - رمز كل عميل مختلف ومربوط بإيميله.
   - صفحة المتجر (#/shop) للزبائن لا تُقفل أبداً.
*/
(function () {
  'use strict';
  var OWNER_EMAIL = 'walzainn@gmail.com';
  var OWNER_WA = '96894705916';
  var CODES_URL = 'https://walzainn-creator.github.io/orders-payroll_Elzain/codes.html';                 // رقم واتساب المصمم مع رمز الدولة بدون + أو أصفار
  var TRIAL_MIN = 1;                       // مدة التجربة بالدقائق
  var KEY = 'mnst_lic_v1';
  var P = ['mN', 'sh', '@T', 'i-W', 'aiL', '#El', 'zA', 'in', '-26'];  // جزء من مفتاح توليد الرموز
  var ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  /* ---------- SHA-256 (يعمل حتى بدون crypto.subtle) ---------- */
  function sha256(str) {
    function r(n, x) { return (x >>> n) | (x << (32 - n)); }
    var K = [], H = [], i, j, isP = {}, c = 0;
    for (i = 2; c < 64; i++) { if (!isP[i]) { for (j = i * i; j < 313; j += i) isP[j] = 1; H[c] = (Math.pow(i, .5) * 4294967296) | 0; K[c++] = (Math.pow(i, 1 / 3) * 4294967296) | 0; } }
    H = H.slice(0, 8);
    var b = unescape(encodeURIComponent(str)), w = [], l = b.length * 8;
    for (i = 0; i < b.length; i++) w[i >> 2] |= b.charCodeAt(i) << ((3 - i) % 4) * 8;
    w[l >> 5] |= 0x80 << (24 - l % 32); w[((l + 64 >> 9) << 4) + 15] = l;
    for (j = 0; j < w.length; j += 16) {
      var a = H.slice(0), W = []; for (var q = 0; q < 16; q++) W[q] = w[j + q] | 0;
      for (i = 0; i < 64; i++) {
        if (i >= 16) { var x = W[i - 15], y = W[i - 2]; W[i] = (W[i - 16] + (r(7, x) ^ r(18, x) ^ (x >>> 3)) + W[i - 7] + (r(17, y) ^ r(19, y) ^ (y >>> 10))) | 0; }
        var t1 = a[7] + (r(6, a[4]) ^ r(11, a[4]) ^ r(25, a[4])) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[i] + (W[i] | 0);
        var t2 = (r(2, a[0]) ^ r(13, a[0]) ^ r(22, a[0])) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]));
        a = [(t1 + t2) | 0].concat(a); a[4] = (a[4] + t1) | 0; a.length = 8;
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
    }
    var out = []; for (i = 0; i < 8; i++) for (j = 3; j >= 0; j--) out.push((H[i] >>> (j * 8)) & 255);
    return out;
  }
  function norm(e) { return String(e || '').trim().toLowerCase(); }
  function makeCode(email) {
    var h = sha256(P.join('') + '|' + norm(email)), s = '';
    for (var i = 0; i < 8; i++) s += ALPHA[h[i] % 32];
    return 'MN-' + s.slice(0, 4) + '-' + s.slice(4);
  }
  window.MNST_makeCode = makeCode; // تستخدمها صفحة توليد الرموز
  window.MNST_sha = function (t) { return sha256(t).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); };
  if (window.MNST_NO_GATE) return;

  /* ---------- التخزين ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) {} try { document.cookie = KEY + '=' + encodeURIComponent(JSON.stringify({ e: s.email, u: s.used, a: s.act ? 1 : 0 })) + ';max-age=31536000;path=/'; } catch (_) {} }
  function fromCookie() { try { var m = document.cookie.match(new RegExp(KEY + '=([^;]+)')); return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch (_) { return null; } }
  var S = load();
  (function merge() { var c = fromCookie(); if (c && !S.email && c.e) { S.email = c.e; S.used = c.u || 0; S.reg = 1; } if (c && (c.u || 0) > (S.used || 0)) S.used = c.u; })();
  function cleanCode(v) { v = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.indexOf('MN') === 0) v = v.slice(2); return v; }
  function isActive() { return !!(S.act && S.email && cleanCode(S.code) === cleanCode(makeCode(S.email))); }
  function leftMs() { return Math.max(0, TRIAL_MIN * 60000 - (S.used || 0)); }
  function isShop() { return /^#\/?shop/.test(location.hash || ''); }

  /* ---------- الإرسال إلى إيميل المصمم ---------- */
  function sendToOwner(kind) {
    var data = {
      _subject: (kind === 'req' ? '🔑 طلب رمز اشتراك منشأتي: ' : '🆕 مشترك جديد في منشأتي: ') + (S.name || ''),
      _template: 'table', _captcha: 'false',
      'الاسم': S.name || '', 'الإيميل': S.email || '', 'رقم الهاتف': S.phone || '', 'اسم المنشأة': S.biz || '',
      'رمز الاشتراك الخاص به (أرسله له بعد الدفع)': makeCode(S.email),
      'نوع الرسالة': kind === 'req' ? 'انتهت التجربة ويطلب الرمز' : 'تسجيل جديد وبدأ التجربة',
      'التاريخ': new Date().toLocaleString('ar-OM'), 'الجهاز': (navigator.userAgent || '').slice(0, 120)
    };
    var pend = function () { try { var q = JSON.parse(localStorage.getItem(KEY + '_q') || '[]'); q.push(data); localStorage.setItem(KEY + '_q', JSON.stringify(q.slice(-5))); } catch (_) {} };
    if (!navigator.onLine) { pend(); return Promise.resolve('offline'); }
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    return fetch('https://formsubmit.co/ajax/' + OWNER_EMAIL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return { success: r.ok }; }); })
      .then(function (j) {
        clearTimeout(to);
        var okv = j && (j.success === true || j.success === 'true');
        if (okv) return 'ok';
        if (j && /activ/i.test(String(j.message || ''))) return 'activate';   // الخدمة تنتظر تفعيل إيميل المصمم
        return 'fail';
      })
      .catch(function () { clearTimeout(to); return 'fail'; });
  }
  function flushQueue() {
    var q; try { q = JSON.parse(localStorage.getItem(KEY + '_q') || '[]'); } catch (_) { q = []; }
    if (!q.length || !navigator.onLine) return;
    localStorage.removeItem(KEY + '_q');
    q.forEach(function (d) {
      fetch('https://formsubmit.co/ajax/' + OWNER_EMAIL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { if (!r.ok) throw 0; })
        .catch(function () { try { var k = JSON.parse(localStorage.getItem(KEY + '_q') || '[]'); k.push(d); localStorage.setItem(KEY + '_q', JSON.stringify(k.slice(-5))); } catch (_) {} });
    });
  }

  /* ---------- واتساب ---------- */
  function waText(kind) {
    return (kind === 'req' ? 'السلام عليكم 👋\nخلصت التجربة وأبغى رمز الاشتراك لتطبيق منشأتي.' : 'السلام عليكم 👋\nسجّلت في تطبيق منشأتي وبديت التجربة المجانية.') +
      '\n\nالاسم: ' + (S.name || '') + '\nالإيميل: ' + (S.email || '') + '\nالتلفون: ' + (S.phone || '') + '\nالمنشأة: ' + (S.biz || '-') +
      '\n\n🔑 رابط المصمم:\n' + CODES_URL + '#e=' + encodeURIComponent(S.email || '') + '&n=' + encodeURIComponent(S.name || '') + '&p=' + encodeURIComponent(S.phone || '');
  }
  function waUrl(kind) { return 'https://wa.me/' + OWNER_WA + '?text=' + encodeURIComponent(waText(kind)); }
  function mailUrl(kind) { return 'mailto:' + OWNER_EMAIL + '?subject=' + encodeURIComponent(kind === 'req' ? 'طلب رمز اشتراك منشأتي' : 'تسجيل جديد في منشأتي') + '&body=' + encodeURIComponent(waText(kind)); }

  /* ---------- الواجهة ---------- */
  var css = '#mnst{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(circle at 50% 20%,#17305a 0,#0a1428 70%);font-family:inherit,system-ui,sans-serif;direction:rtl;overflow-y:auto}' +
    '#mnst .mnbx{width:100%;max-width:420px;background:#fff;color:#14213d;border-radius:22px;padding:22px 20px;box-shadow:0 20px 60px #0008;margin:auto}' +
    '#mnst h2{font-size:22px;margin:0 0 4px;font-weight:900}#mnst p{margin:0 0 12px;font-size:14.5px;line-height:1.7;color:#3b4a66}' +
    '#mnst label{display:block;font-size:13px;font-weight:700;margin:10px 0 4px;color:#14213d}' +
    '#mnst input{width:100%;box-sizing:border-box;border:1.5px solid #d5dcea;border-radius:12px;padding:12px;font-size:16px;font-family:inherit;background:#f7f9fc;color:#14213d}' +
    '#mnst input:focus{outline:none;border-color:#c9a227;background:#fff}' +
    '#mnst .mngo{width:100%;margin-top:16px;border:0;border-radius:14px;padding:14px;font-size:16px;font-weight:900;font-family:inherit;background:linear-gradient(135deg,#f3c552,#c9971c);color:#1a1300;cursor:pointer}' +
    '#mnst .mnsec{width:100%;margin-top:8px;border:1.5px solid #d5dcea;border-radius:14px;padding:12px;font-size:14.5px;font-weight:700;font-family:inherit;background:#fff;color:#14213d;cursor:pointer;text-decoration:none;display:block;text-align:center;box-sizing:border-box}' +
    '#mnst .mnwa{width:100%;margin-top:10px;border:0;border-radius:14px;padding:14px;font-size:16px;font-weight:900;font-family:inherit;background:#25d366;color:#fff;cursor:pointer;text-decoration:none;display:block;text-align:center;box-sizing:border-box}' +
    '#mnst .mnerr{color:#c62828;font-size:13px;min-height:18px;margin-top:6px}#mnst .mnerr.mnok{color:#1b7f4b}' +
    '#mnst .mnic{font-size:44px;text-align:center;margin-bottom:6px}#mnst .mnsm{font-size:12px;color:#7a869e;text-align:center;margin-top:12px}' +
    '#mnst .mnsig{direction:ltr;text-align:center;font:italic 900 15px Georgia,serif;color:#c9971c;margin-top:10px;letter-spacing:.06em}' +
    '#mnst .mnnote{background:#fff7e0;border:1px solid #f1d37a;border-radius:12px;padding:10px 12px;font-size:13px;color:#6b5200;margin-bottom:12px}' +
    '#mnstT{position:fixed;left:10px;bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:2147482000;background:#14213d;color:#f3c552;border:1px solid #c9971c;border-radius:20px;padding:6px 12px;font:700 12px system-ui,sans-serif;direction:rtl;box-shadow:0 4px 14px #0005;pointer-events:none}';
  function ensureCss() { if (document.getElementById('mnstCss')) return; var st = document.createElement('style'); st.id = 'mnstCss'; st.textContent = css; document.head.appendChild(st); }
  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function overlay(html) { ensureCss(); var o = document.getElementById('mnst'); if (!o) { o = document.createElement('div'); o.id = 'mnst'; document.body.appendChild(o); } o.innerHTML = '<div class="mnbx">' + html + '<div class="mnsig">Design Wail Elzain</div></div>'; return o; }
  function closeOverlay() { var o = document.getElementById('mnst'); if (o) o.remove(); }

  function showRegister() {
    var o = overlay(
      '<div class="mnic">👋</div><h2>هلا وغلا، حيّاك في منشأتي</h2>' +
      '<p>قبل لا تبدا، عطنا بياناتك عشان نفعّل لك <b>التجربة المجانية</b> (' + (TRIAL_MIN === 1 ? 'دقيقة وحدة' : TRIAL_MIN === 2 ? 'دقيقتين' : TRIAL_MIN + ' دقايق') + ') وتشوف التطبيق على راحتك.</p>' +
      '<label>اسمك الكريم</label><input id="mnN" autocomplete="name" placeholder="مثال: سالم البلوشي">' +
      '<label>إيميلك</label><input id="mnE" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com">' +
      '<label>رقم تلفونك</label><input id="mnP" type="tel" dir="ltr" autocomplete="tel" placeholder="9XXXXXXX">' +
      '<label>اسم المنشأة / المحل</label><input id="mnB" placeholder="مثال: مطعم الخير">' +
      '<div class="mnerr" id="mnErr"></div>' +
      '<button class="mngo" id="mnGo">يلا نبدا التجربة 🚀</button>' +
      '<div class="mnsm">بياناتك توصل للمصمم بس، عشان يتواصل وياك ويرسل لك رمز الاشتراك.</div>');
    o.querySelector('#mnGo').onclick = function () {
      var n = o.querySelector('#mnN').value.trim(), e = o.querySelector('#mnE').value.trim(), p = o.querySelector('#mnP').value.trim(), b = o.querySelector('#mnB').value.trim();
      var er = o.querySelector('#mnErr');
      if (n.length < 2) { er.textContent = 'لو سمحت اكتب اسمك'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) { er.textContent = 'الإيميل مب صحيح، تأكد منه'; return; }
      if (p.replace(/\D/g, '').length < 7) { er.textContent = 'اكتب رقم تلفون صحيح'; return; }
      S.name = n; S.email = norm(e); S.phone = p; S.biz = b; S.reg = Date.now(); S.used = S.used || 0; save(S);
      sendToOwner('new');                    // محاولة إضافية بالإيميل (لو اشتغلت)
      showSendStep();
    };
  }

  function showSendStep() {
    var o = overlay(
      '<div class="mnic">✅</div><h2>تم تسجيلك يا ' + esc(S.name) + '</h2>' +
      '<p>آخر خطوة: أرسل بياناتك للمصمم على الواتساب عشان يثبّت تسجيلك، وبعدها تبدا التجربة المجانية مباشرة 🚀</p>' +
      '<a class="mnwa" id="mnWa" href="' + waUrl('new') + '" target="_blank" rel="noopener">💬 أرسل للمصمم على واتساب</a>' +
      '<a class="mnsec" id="mnMl" href="' + mailUrl('new') + '">✉️ ما عندي واتساب، أرسل بالإيميل</a>' +
      '<div class="mnsm">بيفتح لك الواتساب والرسالة جاهزة، بس اضغط إرسال ✔️</div>');
    function go() { setTimeout(function () { closeOverlay(); startTrial(); }, 400); }
    o.querySelector('#mnWa').addEventListener('click', go);
    o.querySelector('#mnMl').addEventListener('click', go);
  }

  function showLock(msg) {
    stopTrial();
    var o = overlay(
      '<div class="mnic">🔒</div><h2>لحظة لو سمحت!</h2>' +
      '<p><b>التطبيق محمي بحقوق النشر</b>، وخلصت مدة التجربة المجانية.<br>عشان تكمل استخدامه، تواصل ويا المصمم وبيرسل لك <b>رمز الاشتراك</b> الخاص فيك.</p>' +
      (msg ? '<div class="mnnote">' + msg + '</div>' : '') +
      '<label>إيميلك المسجّل</label><input id="mnE" type="email" dir="ltr" value="' + esc(S.email) + '">' +
      '<label>رمز الاشتراك</label><input id="mnC" dir="ltr" placeholder="MN-XXXX-XXXX" autocomplete="off" style="text-transform:uppercase;letter-spacing:.08em;font-weight:700">' +
      '<div class="mnerr" id="mnErr"></div>' +
      '<button class="mngo" id="mnAct">فعّل الاشتراك ✅</button>' +
      '<a class="mnwa" id="mnReq" href="' + waUrl('req') + '" target="_blank" rel="noopener">💬 اطلب الرمز على واتساب</a>' +
      '<a class="mnsec" id="mnMl" href="' + mailUrl('req') + '">✉️ راسل المصمم من إيميلك</a>' +
      '<div class="mnsm" dir="ltr">' + OWNER_EMAIL + '</div>');
    o.querySelector('#mnAct').onclick = function () {
      var e = norm(o.querySelector('#mnE').value), c = o.querySelector('#mnC').value, er = o.querySelector('#mnErr');
      if (cleanCode(c) && cleanCode(c) === cleanCode(makeCode(e))) {
        S.email = e; S.code = makeCode(e); S.act = Date.now(); save(S);
        o.querySelector('.mnbx').innerHTML = '<div class="mnic">🎉</div><h2>مبروك عليك!</h2><p>تم تفعيل اشتراكك بنجاح، والتطبيق صار مفتوح لك بالكامل.<br>الله يوفقك ويبارك لك في شغلك 🤍</p><button class="mngo" id="mnDone">يلا ندخل</button><div class="mnsig">Design Wail Elzain</div>';
        o.querySelector('#mnDone').onclick = closeOverlay;
      } else { er.className = 'mnerr'; er.textContent = 'الرمز مب صحيح، تأكد منه (ومن الإيميل) وجرّب مرة ثانية'; }
    };
    function upd() { var e = norm(o.querySelector('#mnE').value); if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) { S.email = e; save(S); } o.querySelector('#mnReq').href = waUrl('req'); o.querySelector('#mnMl').href = mailUrl('req'); }
    o.querySelector('#mnE').addEventListener('input', upd);
    o.querySelector('#mnReq').addEventListener('click', function () { upd(); sendToOwner('req'); var er = o.querySelector('#mnErr'); er.className = 'mnerr mnok'; er.textContent = 'أرسل الرسالة في الواتساب، والمصمم بيرد عليك بالرمز إن شاء الله 🤍'; });
  }

  /* ---------- عدّاد التجربة ---------- */
  var timer = null, last = 0, badge = null;
  function fmt(ms) { var m = Math.ceil(ms / 60000); return m <= 1 ? 'أقل من دقيقة' : m + ' دقايق'; }
  function tick() {
    if (isActive()) { stopTrial(); return; }
    var now = Date.now();
    if (!document.hidden && !isShop() && last) { S.used = (S.used || 0) + Math.min(now - last, 5000); save(S); }
    last = now;
    if (!badge) { ensureCss(); badge = document.createElement('div'); badge.id = 'mnstT'; document.body.appendChild(badge); }
    badge.style.display = isShop() ? 'none' : '';
    badge.textContent = '⏳ تجربة مجانية · باقي ' + fmt(leftMs());
    if (leftMs() <= 0 && !isShop()) showLock();
  }
  function startTrial() { if (timer) return; last = Date.now(); tick(); timer = setInterval(tick, 1000); }
  function stopTrial() { if (timer) clearInterval(timer); timer = null; if (badge) { badge.remove(); badge = null; } }

  function gate() {
    flushQueue();
    if (isActive()) return;
    if (isShop()) { stopTrial(); return; }          // متجر الزبائن مفتوح دائماً
    if (!S.email || !S.reg) { stopTrial(); showRegister(); return; }
    if (leftMs() <= 0) { showLock(); return; }
    startTrial();
  }
  function init() { gate(); window.addEventListener('hashchange', function () { if (!isActive() && !document.getElementById('mnst')) gate(); else if (isShop() && document.getElementById('mnst') && !isActive()) { closeOverlay(); stopTrial(); } }); window.addEventListener('online', flushQueue); }
  // ننتظر حتى تختفي الشاشة الافتتاحية (مع توقيع المصمم) ثم نعرض التسجيل/القفل
  function whenReady() { var t0 = Date.now(); (function w() { if (!document.getElementById('splash') || Date.now() - t0 > 4000) init(); else setTimeout(w, 200); })(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', whenReady); else whenReady();
})();
