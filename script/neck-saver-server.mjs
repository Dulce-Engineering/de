import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ImaxScraper from "../functions/lib/ImaxScraper.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, "../public");
const PORT = Number.parseInt(process.env.PORT || "8080", 10);

const MIME_TYPES =
{
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff"
};

/**
 * Sends a JSON HTTP response with CORS headers.
 * @param {http.ServerResponse} res - HTTP response object.
 * @param {number} status_code - HTTP status code.
 * @param {object} payload - Serializable JSON body.
 */
function Send_Json(res, status_code, payload)
{
  const body = JSON.stringify(payload);
  res.writeHead(status_code,
  {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

/**
 * Handles API requests under /api/imax/*.
 * @param {URL} req_url - Parsed request URL.
 * @param {http.ServerResponse} res - HTTP response object.
 * @returns {Promise<boolean>} True if request was handled by an API route.
 */
async function Handle_Api_Request(req_url, res)
{
  let handled = false;
  const pathname = req_url.pathname;

  if (pathname === "/api/imax/month")
  {
    handled = true;
    try
    {
      const month_str = req_url.searchParams.get("month");
      const cinema_slug = req_url.searchParams.get("cinema") || undefined;
      const force_refresh = req_url.searchParams.get("refresh") === "1"
        || req_url.searchParams.get("refresh") === "true";
      const data = await ImaxScraper.Fetch_Month_Sessions(month_str, cinema_slug, force_refresh);
      Send_Json(res, 200, { ok: true, data });
    }
    catch (err)
    {
      Send_Json(res, 502, { ok: false, error: err.message || "Failed to scrape month sessions" });
    }
  }
  else if (pathname === "/api/imax/sessions")
  {
    handled = true;
    try
    {
      const date_str = req_url.searchParams.get("date");
      const cinema_slug = req_url.searchParams.get("cinema") || undefined;
      const force_refresh = req_url.searchParams.get("refresh") === "1"
        || req_url.searchParams.get("refresh") === "true";
      const data = await ImaxScraper.Fetch_Sessions(date_str, cinema_slug, force_refresh);
      Send_Json(res, 200, { ok: true, data });
    }
    catch (err)
    {
      Send_Json(res, 502, { ok: false, error: err.message || "Failed to scrape sessions" });
    }
  }
  else if (pathname === "/api/imax/seating")
  {
    handled = true;
    try
    {
      const raw_id = req_url.searchParams.get("sessionId") || "";
      const force_refresh = req_url.searchParams.get("refresh") === "1"
        || req_url.searchParams.get("refresh") === "true";
      const data = await ImaxScraper.Fetch_Seating(raw_id, force_refresh);
      Send_Json(res, 200, { ok: true, data });
    }
    catch (err)
    {
      Send_Json(res, 502, { ok: false, error: err.message || "Failed to scrape seating" });
    }
  }
  else if (pathname === "/api/imax/day")
  {
    handled = true;
    try
    {
      const date_str = req_url.searchParams.get("date");
      const cinema_slug = req_url.searchParams.get("cinema") || undefined;
      const force_refresh = req_url.searchParams.get("refresh") === "1"
        || req_url.searchParams.get("refresh") === "true";
      const data = await ImaxScraper.Fetch_Day_With_Seating(date_str, cinema_slug, force_refresh);
      Send_Json(res, 200, { ok: true, data });
    }
    catch (err)
    {
      Send_Json(res, 502, { ok: false, error: err.message || "Failed to scrape day data" });
    }
  }

  return handled;
}

/**
 * Resolves a safe file path inside the public directory.
 * @param {string} url_path - Request pathname.
 * @returns {string | null} Absolute path inside PUBLIC_DIR, or null if invalid.
 */
function Resolve_Static_Path(url_path)
{
  let res = null;
  let decoded_path = decodeURIComponent(url_path);

  if (decoded_path === "/" || decoded_path === "/neck-saver" || decoded_path === "/neck-saver/")
  {
    decoded_path = "/app/neck-saver/index.html";
  }
  else if (decoded_path.endsWith("/"))
  {
    decoded_path += "index.html";
  }

  const candidate_path = path.resolve(PUBLIC_DIR, `.${decoded_path}`);
  if (candidate_path.startsWith(PUBLIC_DIR))
  {
    if (fs.existsSync(candidate_path) && fs.statSync(candidate_path).isDirectory())
    {
      const index_candidate = path.join(candidate_path, "index.html");
      if (fs.existsSync(index_candidate))
      {
        res = index_candidate;
      }
    }
    else if (fs.existsSync(candidate_path))
    {
      res = candidate_path;
    }
  }

  return res;
}

/**
 * Serves static files from the public directory.
 * @param {URL} req_url - Parsed request URL.
 * @param {http.ServerResponse} res - HTTP response object.
 */
function Handle_Static_Request(req_url, res)
{
  const file_path = Resolve_Static_Path(req_url.pathname);
  if (file_path)
  {
    const ext = path.extname(file_path).toLowerCase();
    const content_type = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": content_type });
    fs.createReadStream(file_path).pipe(res);
  }
  else
  {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

/**
 * Main HTTP request router.
 * @param {http.IncomingMessage} req - Incoming HTTP request.
 * @param {http.ServerResponse} res - HTTP response object.
 */
async function On_Request(req, res)
{
  const req_url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "OPTIONS")
  {
    res.writeHead(204,
    {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
  }
  else
  {
    const is_api = await Handle_Api_Request(req_url, res);
    if (!is_api)
    {
      Handle_Static_Request(req_url, res);
    }
  }
}

const server = http.createServer(On_Request);
server.listen(PORT, "127.0.0.1", () =>
{
  console.log(`Neck Saver PWA listening at http://127.0.0.1:${PORT}/app/neck-saver/`);
});
