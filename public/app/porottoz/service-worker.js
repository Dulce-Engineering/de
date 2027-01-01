const CACHE_NAME = "porottoz-v8";
const PRECACHE_URLS =
[
  "/app/porottoz/",
  "/app/porottoz/index.html",
  "/app/porottoz/manifest.json",
  "/app/porottoz/style/index.css",
  "/app/porottoz/page/index.js",
  "/app/porottoz/db/schema.js",
  "/app/porottoz/lib/ctx.js",
  "/app/porottoz/component/p-budgets/index.js",
  "/app/porottoz/component/p-budgets/style.css",
  "/app/dashboard/lib/analytics-helpers.js",
  "/lib/Idx_Db.js",
  "/component/de-feedback/index.js",
  "/component/de-feedback/style.css",
  "/app/porottoz/image/favicon.ico",
  "/app/porottoz/image/icon-192x192.png",
  "/app/porottoz/image/icon-512x512.png"
];

/**
 * Pre-caches core Porottoz app shell assets into `CACHE_NAME` on service worker install.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Install_SW()
{
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(PRECACHE_URLS);
  await self.skipWaiting();
}

/**
 * Removes outdated Porottoz caches on activation and claims active clients.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Activate_SW()
{
  const cache_names = await caches.keys();
  const delete_jobs = [];

  for (const cache_name of cache_names)
  {
    if (cache_name !== CACHE_NAME && cache_name.startsWith("porottoz"))
    {
      delete_jobs.push(caches.delete(cache_name));
    }
  }

  await Promise.all(delete_jobs);
  await self.clients.claim();
}

/**
 * Handles fetch requests using Network-First for HTML navigations (preventing stale app shells)
 * and Stale-While-Revalidate for same-origin static assets.
 *
 * @async
 * @param {Request} request - Incoming FetchEvent request.
 * @returns {Promise<Response>} Network or cached HTTP response.
 */
async function Fetch_SW(request)
{
  let res = null;
  const req_url = new URL(request.url);

  if (request.method !== "GET" || req_url.pathname.startsWith("/api/"))
  {
    res = await fetch(request);
  }
  else if (request.mode === "navigate")
  {
    res = await Fetch_Network_First(request);
  }
  else
  {
    res = await Fetch_Stale_While_Revalidate(request);
  }

  return res;
}

/**
 * Fetches from network first and updates the cache; falls back to cached response when offline.
 *
 * @async
 * @param {Request} request - Navigation request.
 * @returns {Promise<Response>} Network or fallback cached response.
 */
async function Fetch_Network_First(request)
{
  let res = null;

  try
  {
    const net_res = await fetch(request);
    if (net_res && net_res.status === 200 && net_res.type === "basic")
    {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, net_res.clone());
    }
    res = net_res;
  }
  catch (err)
  {
    const cached_res = await caches.match(request);
    const fallback_res = cached_res || await caches.match("/app/porottoz/index.html");
    res = fallback_res || new Response("Offline", { status: 503, statusText: "Offline" });
  }

  return res;
}

/**
 * Serves cached static assets immediately while refreshing them in the background.
 *
 * @async
 * @param {Request} request - Static asset GET request.
 * @returns {Promise<Response>} Cached or fresh network response.
 */
async function Fetch_Stale_While_Revalidate(request)
{
  let res = null;
  const cached_res = await caches.match(request);

  const network_promise = fetch(request)
    .then(async (net_res) =>
    {
      if (net_res && net_res.status === 200 && net_res.type === "basic")
      {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, net_res.clone());
      }
      return net_res;
    })
    .catch(() => null);

  if (cached_res)
  {
    res = cached_res;
  }
  else
  {
    const net_res = await network_promise;
    res = net_res || new Response("Offline", { status: 503, statusText: "Offline" });
  }

  return res;
}

self.addEventListener("install", (event) => { event.waitUntil(Install_SW()); });
self.addEventListener("activate", (event) => { event.waitUntil(Activate_SW()); });
self.addEventListener("fetch", (event) => { event.respondWith(Fetch_SW(event.request)); });
