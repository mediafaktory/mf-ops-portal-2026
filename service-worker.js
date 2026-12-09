// Media Faktory Ops v5.0 service worker
// Network first (so staff always get the latest version), cache as the offline fallback.
const CACHE_NAME = "mf-ops-v5.7.0";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/theme.css",
  "./css/fonts.css",
  "./css/app.css",
  "./css/styles.css",
  "./css/mobile-v48.css",
  "./fonts/Inter-latin.woff2",
  "./fonts/Inter-latin-ext.woff2",
  "./fonts/JetBrainsMono-latin.woff2",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./js/01-auth-permissions.js",
  "./js/02-config-dedupe.js",
  "./js/03-storage-sync.js",
  "./js/04-reports-admin.js",
  "./js/05-quotations-builds-service.js",
  "./js/06-quote-builder.js",
  "./js/07-prebuilts-master.js",
  "./js/08-enquiries-init.js",
  "./js/09-v48-extensions.js",
  "./js/10-v5-core.js",
  "./js/11-v51-pdf-builds.js",
  "./js/12-studio.js",
  "./js/13-v53.js",
  "./js/14-studio-sheet.js",
  "./js/15-modules.js",
  "./js/16-v57.js",
  "./js/vendor/jspdf.umd.min.js",
  "./js/vendor/qrcode.js",
  "./js/vendor/mf-pdf-fonts.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Only this app's own files. Cloud sync, Google Sheets, Firebase sign-in and WhatsApp links always go to the network.
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        // FIX v5.0: only keep good responses (errors used to be cached and served offline)
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("./index.html") : undefined)))
  );
});
