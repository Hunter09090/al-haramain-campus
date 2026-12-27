/* =========================================================
   AL-HARAMAIN SERVICE WORKER
   Network-first strategy with an offline homepage fallback.
========================================================= */
const CACHE_NAME = "al-haramain-campus-v36";

const APP_SHELL = [
  "./",
  "./index.html",
  "./campus-quick-links.css",
  "./style.css",
  "./design-refresh.css",
  "./variables.css",
  "./responsive.css",
  "./theme.css",
  "./professional-design-system.css",
  "./admin-workspace.css",
  "./auth-pages.css",
  "./admin.html",
  "./portal-login.html",
  "./portal-login.js",
  "./admin.js",
  "./departments.html",
  "./departments.js",
  "./departments.css",
  "./admin-departments.html",
  "./admin-departments.js",
  "./admin-departments.css",
  "./admin-users.html",
  "./site-settings.js",
  "./admin-site-settings.js",
  "./admin-site-settings.html",
  "./teacher-academics.html",
  "./teacher-academics.js",
  "./admin-users.js",
  "./student-login.html",
  "./student-login.js",
  "./dashboard.html",
  "./dashboard.js",
  "./result.html",
  "./result.js",
  "./teacher-login.html",
  "./teacher-login.js",
  "./teacher-dashboard.html",
  "./teacher-dashboard.js",
  "./campus-navigation.json",
  "./script.js",
  "./drive-image.js",
  "./theme.js",
  "./header.html",
  "./footer.html",
  "./app.js",
  "./home-notice.js",
  "./stats.js",
  "./campus-portal.html",
  "./quarterly-attendance.html",
  "./quarterly-attendance.js",
  "./admin-campus-operations.html",
  "./admin-campus-operations.js",
  "./admin-campus-operations.css",
  "./guardian-portal.html",
  "./guardian-portal.js",
  "./student-attendance.html",
  "./student-attendance.js",
  "./campus-family.css",
  "./logo.png.jpg",
  "./admin-campus-management.html",
  "./admin-campus-management.js",
  "./notice.html",
  "./notice.js",
  "./notice.css",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(APP_SHELL.map(path => cache.add(path).catch(error => console.warn("Offline asset unavailable:", path, error)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("al-haramain-campus-") && key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Firebase and other third-party requests must use their own network flow.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) || (await caches.match("./index.html"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      return cached || Response.error();
    }
  })());
});
