const CACHE_NAME = 'ETO-v40';   

const APP_SHELL = [
    './',
    './index.html',
    './dark.css',
    './manifest.json'
];

const EXTRA_SHELL = [
    './css/main.css?v=5',
    './css/courses.css',
    './css/fontawesome.min.css',
    './js/main.js?v=4',
    './courses/courses.js?v=8',
    './courses/summaries.js?v=5'
];

const SCOPE = new URL('./', self.location).href;             
const isHome = (url) => url.href.split(/[?#]/)[0] === SCOPE ||
                        url.href.split(/[?#]/)[0] === SCOPE + 'index.html';
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL).then(() =>
                Promise.all(EXTRA_SHELL.map((url) => cache.add(url).catch(() => {})))
            ))
            .then(() => self.skipWaiting())
    );
});
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});
function networkFirst(request, cacheKey) {
    return fetch(request)
        .then((res) => {
            if (res && res.ok && res.type !== 'opaque') {
                const copy = res.clone();
                caches.open(CACHE_NAME).then((c) => c.put(cacheKey || request, copy));
            }
            return res;
        })
        .catch(() => caches.match(cacheKey || request).then((r) => r || Response.error()));
}
function cacheFirst(request) {
    return caches.match(request).then((cached) => cached || fetch(request).then((res) => {
        if (res && res.status === 200 && res.type !== 'opaque') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
        }
        return res;
    }));
}
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET' || req.headers.has('range')) return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (req.mode === 'navigate' || req.destination === 'document' || req.destination === 'iframe') {
        event.respondWith(networkFirst(req, isHome(url) ? './index.html' : undefined));
        return;
    }
    if (/\.(js|css|json|html|srt|txt)$/i.test(url.pathname)) {
        event.respondWith(networkFirst(req));
        return;
    }
    event.respondWith(cacheFirst(req));
});
