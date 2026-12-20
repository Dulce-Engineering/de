import { test, expect } from "@playwright/test";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, "../../public");

const MIME_MAP =
{
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

let test_server = null;
let base_url = "";

test.beforeAll(On_Before_All);
test.afterAll(On_After_All);
test.beforeEach(On_Before_Each);

test("NeckSaverPage.Main() renders monthly sessions and generates PNG seating images", Test_Main);
test("NeckSaverPage.On_Preview_Seating() opens full-resolution modal", Test_On_Preview_Seating);
test("NeckSaverPage.On_Submit_Lookup() generates image from Event Cinemas ticket URL", Test_On_Submit_Lookup);

async function On_Before_All()
{
  test_server = http.createServer(Handle_Static_Request);
  await new Promise((resolve) =>
  {
    test_server.listen(0, "127.0.0.1", resolve);
  });
  const addr = test_server.address();
  base_url = `http://127.0.0.1:${addr.port}`;
}

async function On_After_All()
{
  if (test_server)
  {
    await new Promise((resolve) => test_server.close(resolve));
  }
}

async function On_Before_Each({ page })
{
  await page.addInitScript(() => localStorage.clear());
  await page.route("**/api/imax/**", Handle_Mock_Api_Route);
}

function Handle_Static_Request(req, res)
{
  const req_url = new URL(req.url || "/", "http://127.0.0.1");
  let rel_path = decodeURIComponent(req_url.pathname);
  if (rel_path.endsWith("/"))
  {
    rel_path += "index.html";
  }

  const file_path = path.resolve(PUBLIC_DIR, `.${rel_path}`);
  if (file_path.startsWith(PUBLIC_DIR) && fs.existsSync(file_path) && !fs.statSync(file_path).isDirectory())
  {
    const ext = path.extname(file_path).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_MAP[ext] || "application/octet-stream" });
    fs.createReadStream(file_path).pipe(res);
  }
  else
  {
    res.writeHead(404);
    res.end("Not found");
  }
}

function Build_Mock_Seating(session_id)
{
  const res =
  {
    session_id,
    session_code: 8160,
    booking_url: `https://www.eventcinemas.com.au/orders/tickets#sessionId=${session_id}&bookingSource=www|cinemas`,
    max_cols: 12,
    areas:
    [
      { id: 1, name: "Standard", code: "standard", is_double_height: false },
      { id: 6, name: "Full Recliner", code: "club", is_double_height: false },
      { id: 15, name: "Couples Seat", code: "doublerec", is_double_height: false },
      { id: 16, name: "Coca-Cola Private Box", code: "boxpod", is_double_height: true },
      { id: 20, name: "Front Section View", code: "StandardFront", is_double_height: false }
    ],
    rows:
    [
      {
        row_name: "A",
        is_aisle: false,
        seats:
        [
          { col: 0, kind: "spacer", is_available: false },
          { col: 1, kind: "standard_front", seat_name: "A1", is_available: true },
          { col: 2, kind: "standard_front", seat_name: "A2", is_available: false }
        ]
      },
      {
        row_name: "D",
        is_aisle: false,
        seats:
        [
          { col: 0, kind: "companion", seat_name: "D1", is_available: true },
          { col: 1, kind: "wheelchair", seat_name: "D3", is_available: true },
          { col: 2, kind: "doublerec", seat_name: "D4", related_seats: ["D5"], is_available: false },
          { col: 3, kind: "doublerec", seat_name: "D5", related_seats: ["D4"], is_available: false }
        ]
      },
      { row_name: "", is_aisle: true, seats: [] },
      {
        row_name: "M",
        is_aisle: false,
        seats:
        [
          { col: 0, kind: "standard", seat_name: "M2", is_available: true },
          { col: 1, kind: "club", seat_name: "M7", is_available: false }
        ]
      },
      { row_name: "", is_aisle: true, seats: [] },
      {
        row_name: "R",
        is_aisle: false,
        seats:
        [
          { col: 0, kind: "boxpod", seat_name: "R1", is_available: false, is_double_height: true },
          { col: 1, kind: "boxpod", seat_name: "R2", is_available: false, is_double_height: true },
          { col: 2, kind: "boxpod", seat_name: "R3", is_available: false, is_double_height: true },
          { col: 3, kind: "boxpod", seat_name: "R4", is_available: false, is_double_height: true }
        ]
      }
    ],
    stats:
    {
      total_seats: 12,
      available_seats: 4,
      booked_seats: 8,
      occupancy_pct: 67,
      breakdown:
      [
        { key: "standard", label: "Standard", total: 1, available: 1, booked: 0 },
        { key: "club", label: "Full Recliner", total: 1, available: 0, booked: 1 },
        { key: "doublerec", label: "Couples Seat", total: 2, available: 0, booked: 2 },
        { key: "boxpod", label: "Coca-Cola Private Box", total: 4, available: 0, booked: 4 },
        { key: "standard_front", label: "Front Section View", total: 2, available: 1, booked: 1 },
        { key: "wheelchair", label: "Wheelchair", total: 1, available: 1, booked: 0 },
        { key: "companion", label: "Companion", total: 1, available: 1, booked: 0 }
      ]
    },
    scraped_at: "2026-12-19T10:15:00.000Z"
  };
  return res;
}

async function Handle_Mock_Api_Route(route)
{
  const req_url = new URL(route.request().url());

  if (req_url.pathname === "/api/imax/month")
  {
    const month = req_url.searchParams.get("month") || "2026-12";
    await route.fulfill(
    {
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
      {
        ok: true,
        data:
        {
          cinema: { id: 96, code: "179", name: "IMAX Sydney", slug: "imax-sydney", url: "https://www.eventcinemas.com.au/cinema/imax-sydney" },
          selected_month: month,
          available_months:
          [
            { month: "2026-12", dates: ["2026-12-20", "2026-12-21"], day_count: 2 },
            { month: "2027-01", dates: ["2027-01-01"], day_count: 1 }
          ],
          month_dates: month === "2026-12" ? ["2026-12-20", "2026-12-21"] : ["2027-01-01"],
          available_dates: ["2026-12-20", "2026-12-21", "2027-01-01"],
          movies:
          [
            { id: 20179, name: "Dune: Part Three", rating: "M", running_time: 150, poster_url: "" }
          ],
          sessions:
          [
            {
              id: 15660554,
              movie_id: 20179,
              movie_name: "Dune: Part Three",
              rating: "M",
              poster_url: "",
              cinema_id: 96,
              cinema_name: "IMAX Sydney",
              date: `${month}-20`,
              start_time: `${month}-20T21:30`,
              screen_type: "IMAX",
              seats_available: 4,
              attributes: ["Filmed For IMAX", "Private Box", "Couples", "Recliner", "NFT"],
              booking_url: "https://www.eventcinemas.com.au/orders/tickets#sessionId=15660554&bookingSource=www|cinemas"
            }
          ],
          scraped_at: "2026-12-19T10:15:00.000Z"
        }
      })
    });
  }
  else if (req_url.pathname === "/api/imax/seating")
  {
    const sid = Number.parseInt(req_url.searchParams.get("sessionId") || "15660554", 10);
    await route.fulfill(
    {
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, data: Build_Mock_Seating(sid) })
    });
  }
  else
  {
    await route.fulfill({ status: 404, body: "Not found" });
  }
}

async function Test_Main({ page })
{
  await page.goto(`${base_url}/app/neck-saver/index.html`);

  const card = page.locator("de-session-seating-card").first();
  await expect(card).toBeVisible();
  await expect(card.getByRole("heading", { name: "Dune: Part Three" })).toBeVisible();

  const img = card.locator("img.seating-preview-img");
  await expect(img).toBeVisible();

  const img_info = await img.evaluate((el) => (
  {
    src_prefix: el.src.slice(0, 22),
    natural_width: el.naturalWidth,
    natural_height: el.naturalHeight
  }));

  expect(img_info.src_prefix).toBe("data:image/png;base64,");
  expect(img_info.natural_width).toBe(2160);
  expect(img_info.natural_height).toBeGreaterThan(600);
  await expect(page.locator("#stat_sessions_elem")).toHaveText("1");
  await expect(page.locator("#stat_avail_elem")).toHaveText("4");
}

async function Test_On_Preview_Seating({ page })
{
  await page.goto(`${base_url}/app/neck-saver/index.html`);

  const card = page.locator("de-session-seating-card").first();
  await expect(card.locator("img.seating-preview-img")).toBeVisible();

  await card.getByRole("button", { name: "Expand" }).click();

  const dialog = page.locator("de-seating-modal dialog");
  await expect(dialog).toBeVisible();
  const modal_img = dialog.locator("img.seating-modal-img");
  await expect(modal_img).toBeVisible();
  const modal_src = await modal_img.getAttribute("src");
  expect(modal_src.startsWith("data:image/png;base64,")).toBe(true);

  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toBeHidden();
}

async function Test_On_Submit_Lookup({ page })
{
  await page.goto(`${base_url}/app/neck-saver/index.html`);
  await expect(page.locator("de-session-seating-card")).toHaveCount(1);

  const input = page.locator("#session_input");
  await input.fill("https://www.eventcinemas.com.au/orders/tickets#sessionId=99887766&bookingSource=www|cinemas");
  await page.getByRole("button", { name: "Generate Session Image" }).click();

  await expect(page.locator("de-session-seating-card")).toHaveCount(2);
  const custom_card = page.locator("de-session-seating-card").first();
  await expect(custom_card.getByText("#99887766")).toBeVisible();
  await expect(custom_card.locator("img.seating-preview-img")).toBeVisible();
}
