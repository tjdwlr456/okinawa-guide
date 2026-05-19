const CACHE = 'okinawa-v1';
const PRECACHE = ['/', '/index.html'];

// 설치: 핵심 파일 미리 캐시
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE))
  );
  self.skipWaiting();
});

// 활성화: 이전 버전 캐시 삭제
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// 요청 처리: 캐시 우선 → 네트워크 → 캐시 fallback
self.addEventListener('fetch', e => {
  // GET 요청만 처리
  if (e.request.method !== 'GET') return;
  // chrome-extension 등 무시
  if (!e.request.url.startsWith('http')) return;
  // 구글맵 등 외부 요청은 네트워크 직접
  if (e.request.url.includes('maps.google.com') ||
      e.request.url.includes('tel:')) return;

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        // 성공한 응답은 캐시에 저장
        if (res && res.status === 200 && res.type !== 'opaque') {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => {
        // 오프라인 + 캐시 없음 → 루트 반환
        return caches.match('/') || caches.match('/index.html');
      });
    })
  );
});
