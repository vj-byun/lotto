const CACHE = 'random-v1';
const LOCAL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const EXTERNAL = [
  'https://cdn.tailwindcss.com/',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Noto+Sans+KR:wght@400;500;700&display=swap'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(LOCAL);
    await Promise.allSettled(EXTERNAL.map(async (u) => c.put(u, await fetch(u, { mode: 'no-cors' }))));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('random-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // 당첨번호 자료는 저장하지 않고 항상 새로 받음
  if (url.hostname === 'raw.githubusercontent.com' || url.hostname === 'smok95.github.io') return;
  const own = url.origin === self.location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const save = async () => {
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone());
      return res;
    };
    // 내 파일은 최신 버전 우선, 외부 파일은 저장본 우선
    if (own) return save().catch(async () => (await cache.match(e.request, { ignoreSearch: true })) || Response.error());
    return (await cache.match(e.request)) || save();
  })());
});
