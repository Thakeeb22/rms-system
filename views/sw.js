// sw.js (Must be inside the 'views' folder)

const CACHE_NAME = 'edulog-cache-v1';

// ✅ USE RELATIVE PATHS (NO leading slash). 
// This resolves relative to sw.js's location, working perfectly on BOTH Node (port 5000) and Live Server (port 5500).
const urlsToCache = [
  'attendance-scanner.html',
  'teacher/dashboard.html',
  'teacher/js/dashboard.js',
  'teacher/students.html',
  'teacher/assessments.html',
  'teacher/js/assessments.js',
  'teacher/js/students.js',
  'teacher/js/results.js',
  'teacher/results.html',
  'teacher/attendance-view.html',
  'teacher/js/teacher-attendance.js',
  'admin/dashboard.html',
  'admin/js/dashboard.js',
  'admin/assessments.html',
  'admin/js/assessments.js',
  'assets/css/output.css',
  'admin/js/config.js',
  'admin/js/api.js',
  'admin/js/auth.js',
  'admin/js/utils.js',
  'admin/js/guard.js',
  'admin/js/offline-db.js',
  'admin/js/offline-sync.js',
  'scanner.js'
];

// 1. INSTALL EVENT
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[SW] Caching core assets...');
      for (const url of urlsToCache) {
        try {
          const response = await fetch(url);
          if (response.ok) {
            await cache.put(url, response);
            console.log(`[SW] Cached: ${url}`);
          }
        } catch (error) {
          console.warn(`[SW] Skipped (Network Error): ${url}`);
        }
      }
      console.log('[SW] Installation complete!');
    })
  );
});

// 2. FETCH EVENT
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Ignore non-HTTP/HTTPS requests (e.g., chrome-extension://)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  // Only intercept GET requests. EXCLUDE /api/ so backend data is always fresh.
  if (event.request.method === 'GET' && !url.pathname.includes('/api/')) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse; // Return cached version immediately
        }

        // If not in cache, fetch from network
        return fetch(event.request)
          .then((response) => {
            // Don't cache if it's not a valid response or not basic (CORS)
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone the response to cache it
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });

            return response;
          })
          .catch((error) => {
            // ✅ FIX: If fetch fails (offline) and it's not in cache, return a safe fallback 
            // instead of undefined, which prevents the "Failed to convert value to Response" crash.
            console.warn('[SW] Fetch failed and not in cache:', url.pathname);
            return new Response('Offline - Page not cached', { status: 503, statusText: 'Service Unavailable' });
          });
      })
    );
  }
});

// 3. ACTIVATE EVENT
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log(`[SW] Deleting old cache: ${cacheName}`);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});