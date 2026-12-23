// 一度開いたら、電波がなくても開けるようにする。更新は次に開いたときに反映される。
const C = 'okusuri-web-v6', FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(x => x.startsWith('okusuri-web-') && x !== C);
  await Promise.all(old.map(x => caches.delete(x)));
  await self.clients.claim();
  // 前の版の画面でお薬データのQRコードを開いたときは、新しい画面で開き直す
  if (old.length) for (const w of await self.clients.matchAll({ type: 'window' })) {
    const u = new URL(w.url);
    if (u.hash.startsWith('#k=')) { u.searchParams.set('v', '6'); w.navigate(u.href).catch(() => {}); } // 待つと、開き直しと互いに待ち合って止まる
  }
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.location);
  if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const key = e.request.mode === 'navigate' ? base.href : u.origin + u.pathname;
  const net = caches.open(C).then(async c => { const r = await fetch(key, { cache: 'no-cache' }); if (r.ok) await c.put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(caches.open(C).then(c => c.match(key)).then(r => r || net));
});
