const CACHE_NAME = "tempustoi-v25";

const PRECACHE_URLS =
[
  "/app/tempustoi/",
  "/app/tempustoi/index.html",
  "/app/dashboard/lib/analytics-helpers.js",
  "/component/DeDial/dedial.js?v=5",
  "/component/de-btn-check/index.js",
  "/component/de-btn-check/style.css?v=2",
  "/component/de-toolbar-menu/index.js",
  "/component/de-toolbar-menu/style.css?v=3",
  "/component/de-input-int/index.js",
  "/component/de-input-int/style.css?v=1",
  "/component/de-input-period/index.js?v=6",
  "/component/de-input-period/style.css?v=6",
  "/component/de-input-repeat/index.js?v=6",
  "/component/de-input-repeat/style.css?v=6",
  "/component/de-feedback/index.js",
  "/component/de-feedback/style.css?v=2",
  "/audio/alarm-1.wav",
  "https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Roboto+Slab:wght@100..900&family=Rye&family=Slabo+27px&display=swap",
];

self.addEventListener("install", On_Install);
self.addEventListener("activate", On_Activate);
self.addEventListener("fetch", On_Fetch);

function On_Install(event)
{
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
  );
}

function On_Activate(event)
{
  event.waitUntil(
    caches
      .keys()
      .then((cache_names) =>
        Promise.all(
          cache_names
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
}

function On_Fetch(event)
{
  event.respondWith(Handle_Fetch(event.request));
}

async function Handle_Fetch(request)
{
  let res = null;
  const req_url = new URL(request.url);

  if (request.method !== "GET" || req_url.pathname.startsWith("/api/"))
  {
    res = await fetch(request);
  }
  else
  {
    const cached = await caches.match(request);
    res = cached || await fetch(request);
  }

  return res;
}
