// Service worker của app Check-in. CHỈ lưu trang báo mất mạng. Không lưu API, trang đăng nhập hay dữ liệu vé: check-in luôn phải hỏi máy chủ để một vé không vào được hai lần.
const CACHE = "shotties-staff-v1", OFFLINE = "/staff-offline.html";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("shotties-staff-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE))); });
