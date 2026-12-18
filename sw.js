// منشأتي — service worker — Design Wail Elzain
// عند نشر نسخة جديدة: غيّر رقم الإصدار هنا وفي version.json وفي APP_VER داخل index.html
const VER = '3.6';
const CACHE = 'ordpay-v3-' + VER;
const LIBC = 'ordpay-lib';
const ASSETS = ['./', './index.html', './license.js', './manifest.json', './version.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
const LIB = /^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com)\/(npm\/)?(@zxing\/library)/;
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ordpay-') && k !== CACHE && k !== LIBC).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (LIB.test(r.url)) { e.respondWith(caches.open(LIBC).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; })))); return; }
  if (u.origin !== location.origin) return;
  if (u.pathname.endsWith('/version.json') || u.pathname.endsWith('/sw.js')) return; // دائماً من الإنترنت لكشف التحديثات
  if (r.mode === 'navigate') { e.respondWith(fetch(r, { cache: 'no-cache' }).catch(() => fetch(r)).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); } return res; }).catch(() => caches.match('./index.html').then(m => m || caches.match('./')))); return; }
  e.respondWith(caches.match(r).then(m => { const f = fetch(r).then(res => { if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; }).catch(() => m); return m || f; }));
});

// ===== التنبيهات في الخلفية (حسب دعم الهاتف) =====
const idbAll = (db, s) => new Promise(r => { try { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); } catch (_) { r([]); } });
async function bgAlerts() {
  const db = await new Promise((res, rej) => { const r = indexedDB.open('ordpay_db'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onupgradeneeded = () => { try { r.transaction.abort(); } catch (_) {} }; });
  const meta = await idbAll(db, 'meta'), papers = await idbAll(db, 'papers'), emps = await idbAll(db, 'employees'), pay = await idbAll(db, 'payroll');
  db.close();
  const C = Object.assign({ days: [90, 60, 30], payDay: 28, payBefore: 3, notify: false }, meta.find(m => m.id === 'alerts') || {});
  const S = meta.find(m => m.id === 'settings') || {};
  if (!C.notify) return;
  const now = new Date(); const t = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const left = d => Math.round((new Date(d + 'T12:00:00') - new Date(t + 'T12:00:00')) / 864e5);
  const due = [];
  const chk = (title, sub, d, days) => { if (!d) return; const ds = (days && days.length ? days : C.days).map(Number); const l = left(d); if (l < 0 || l <= Math.max(...ds)) due.push({ title, sub, l }); };
  papers.forEach(p => chk(p.type, '', p.expiry, p.days));
  const ED = [['resExpiry', 'الإقامة'], ['passExpiry', 'جواز السفر'], ['drvExpiry', 'رخصة القيادة'], ['healthExpiry', 'البطاقة الصحية']];
  emps.filter(e => (e.status || 'active') !== 'left').forEach(e => ED.forEach(([k, l]) => chk(l, e.name, e[k])));
  const m = t.slice(0, 7), paid = new Set(pay.filter(p => p.month === m).map(p => p.empId));
  const unpaid = emps.filter(e => (e.status || 'active') !== 'left' && +e.salary > 0 && !paid.has(e.id)).length;
  if (unpaid) { const last = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); const pd = m + '-' + String(Math.min(+C.payDay || 28, last)).padStart(2, '0'); const l = left(pd); if (l <= (+C.payBefore || 0)) due.push({ title: 'صرف الرواتب', sub: unpaid + ' موظف', l }); }
  if (!due.length) return;
  due.sort((a, b) => a.l - b.l);
  const txt = l => l < 0 ? 'انتهت منذ ' + (-l) + ' يوم' : l === 0 ? 'اليوم' : 'بعد ' + l + ' يوم';
  await self.registration.showNotification('تنبيهات (' + due.length + ') — ' + (S.company || 'منشأتي'), { body: due.slice(0, 5).map(a => '• ' + a.title + (a.sub ? ' (' + a.sub + ')' : '') + ': ' + txt(a.l)).join('\n'), icon: 'icon-192.png', badge: 'icon-192.png', tag: 'ordpay-alerts', dir: 'rtl', lang: 'ar', data: { url: './#/alerts' } });
}
self.addEventListener('periodicsync', e => { if (e.tag === 'ordpay-alerts') e.waitUntil(bgAlerts().catch(() => {})); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './#/alerts', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) { if (c.url.startsWith(self.registration.scope)) { c.navigate(url).catch(() => {}); return c.focus(); } } return self.clients.openWindow(url); }));
});
