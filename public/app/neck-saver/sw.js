const CACHE_NAME = "neck-saver-v1";
const API_CACHE_NAME = "neck-saver-api-v1";

const PRECACHE_URLS =
[
  "/app/neck-saver/",
  "/app/neck-saver/index.html",
  "/app/neck-saver/main.css",
  "/app/neck-saver/manifest.json",
  "/app/neck-saver/image/icon.svg",
  "/app/neck-saver/image/icon-192x192.png",
  "/app/neck-saver/image/icon-512x512.png",
  "/app/neck-saver/lib/ctx.js",
  "/app/neck-saver/lib/ImaxApi.js",
  "/app/neck-saver/lib/SeatingImageRenderer.js",
  "/app/neck-saver/component/DeSessionSeatingCard/index.js",
  "/app/neck-saver/component/DeSessionSeatingCard/style.css",
  "/app/neck-saver/component/DeSeatingModal/index.js",
  "/app/neck-saver/component/DeSeatingModal/style.css",
  "/lib/Utils.js"
];

self.addEventListener("install", On_Install);
self.addEventListener("activate", On_Activate);
self.addEventListener("fetch", On_Fetch);

/**
 * Precaches core Neck Saver PWA app-shell assets during installation.
 * @param {ExtendableEvent} event - Service Worker install event.
 */
function On_Install(event)
{
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
  );
}

/**
 * Cleans up outdated cache buckets when a new service worker activates.
 * @param {ExtendableEvent} event - Service Worker activate event.
 */
function On_Activate(event)
{
  const valid_caches = [CACHE_NAME, API_CACHE_NAME];
  event.waitUntil(
    caches
      .keys()
      .then((cache_names) =>
        Promise.all(
          cache_names
            .filter((name) => !valid_caches.includes(name))
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
}

/**
 * Routes fetch requests: network-first for live API responses, cache-first for static app shell.
 * @param {FetchEvent} event - Service Worker fetch event.
 */
function On_Fetch(event)
{
  const request = event.request;
  if (request.method === "GET")
  {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/imax/"))
    {
      event.respondWith(Handle_Api_Fetch(request));
    }
    else if (url.origin === self.location.origin)
    {
      event.respondWith(Handle_Asset_Fetch(request));
    }
  }
}

/**
 * Network-first strategy for /api/imax/* endpoints with offline fallback to the last cached response.
 * @param {Request} request - Incoming API request.
 * @returns {Promise<Response>} Live or cached JSON response.
 */
async function Handle_Api_Fetch(request)
{
  let res = null;
  const cache = await caches.open(API_CACHE_NAME);

  try
  {
    const network_response = await fetch(request);
    if (network_response && network_response.ok)
    {
      await cache.put(request, network_response.clone());
    }
    res = network_response;
  }
  catch
  {
    const cached_response = await cache.match(request);
    if (cached_response)
    {
      res = cached_response;
    }
    else
    {
      res = new Response(
        JSON.stringify({ ok: false, error: "Offline and no cached seating data available." }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  return res;
}

/**
 * Stale-while-revalidate / cache-first strategy for static PWA assets.
 * @param {Request} request - Incoming static asset request.
 * @returns {Promise<Response>} Cached or fetched response.
 */
async function Handle_Asset_Fetch(request)
{
  let res = await caches.match(request);

  if (!res)
  {
    const network_response = await fetch(request);
    if (network_response && network_response.ok && network_response.type === "basic")
    {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, network_response.clone());
    }
    res = network_response;
  }

  return res;
}
