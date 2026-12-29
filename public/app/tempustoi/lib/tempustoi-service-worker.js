const CACHE_NAME = "tempustoi-v6";

const PRECACHE_URLS =
[
  "/app/tempustoi/",
  "/app/tempustoi/index.html",
  "/component/DeDial/dedial.js?v=5",
  "/component/DeInputPeriod/index.js?v=5",
  "/component/DeInputRepeat/index.js?v=5",
  "/component/de-feedback/index.js",
  "/component/de-feedback/style.css",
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
  const response = await caches.match(request);
  if (response)
  {
    return response;
  }

  return fetch(request);
}
