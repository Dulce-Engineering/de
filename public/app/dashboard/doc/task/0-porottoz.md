---
id: 0
title: Porottoz initial dashboard analytics page
app: Dashboard
app_folder: public\app\dashboard
type: feature # [feature, bug]
status: done # [todo, in-progress, review, done]
priority: medium # [low, medium, high]
created: 2026-12-30
test_command: node --test test/dashboard/analytics.js test/dashboard/analytics-view.js
---

## Description
Create a single analytics page in the Dulce Engineering Dashboard (`public/app/dashboard/porottoz.html`) to display first-party analytics collected for the Porottoz PWA, replacing Google Analytics (GA4) completely with zero third-party dependencies, zero cookies, and zero PII. Start lean on the UI with **one gauge, one chart, and one attribution table**, while capturing the full set of Porottoz product events and UTM attribution data in Firestore so future charts/gauges already have historical data.

---

## UI Acceptance Criteria
- [x] Navigation link between the Feedback Inbox (`index.html`) and Porottoz Analytics (`porottoz.html`) using the existing parent-website UI/UX and Admin Key unlock flow (`X-Dashboard-Key` / `sessionStorage`)
- [x] Timeframe selector widget (`7 Days` · `14 Days` *(default)* · `30 Days` · `All Time`)
- [x] **1 Gauge:** Total **Page Views** (`page_view`) for the selected date range using the existing `<de-dial>` Web Component (`public/component/DeDial/dedial.js` -> `<de-gauge>`) (no additional gauges)
- [x] **1 Chart:** Daily **Page Views per day** across the selected date range using the existing `<de-line-chart>` Web Component (`public/component/DeLineChart/index.js` + `styles.css`, configured with `chart-type="bar"`, `name-x="date"`, `name-y="page_view"`, `date-format="day"`, `timespan-millis="86400000"`, `show-ticks`, `show-grid`) with continuous zero-filled dates (no additional charts)
- [x] **1 Table:** **Campaign & Post Attribution Table** grouped by `Source` (`utm_source`), `Medium` (`utm_medium`), `Campaign` (`utm_campaign`), and `Post / Content` (`utm_content`), showing `Visits (page_view)`, `Sample Budgets`, `Real Budgets`, `Spend / Income Logged`, `Feedback`, and `Conv. %` (feeding Section 4 of `public/app/porottoz/doc/marketing/instagram/schedule.md`)
- [x] Clean loading, empty, error, and locked (`RPC_ERROR_NO_AUTH`) states matching `public/app/dashboard/style/index.css`

---

## App Logic Acceptance Criteria
- [x] **Remove GA4 from Porottoz:** Remove the `googletagmanager.com` / `gtag.js` script tags from `public/app/porottoz/index.html` and replace `window.gtag(...)` calls in `public/app/porottoz/page/index.js`
- [x] **First-Party Attribution Capture (Porottoz):**
  - [x] On arrival, read `utm_source`, `utm_medium`, `utm_campaign`, and `utm_content` from `window.location.search`
  - [x] Fall back to sanitized `document.referrer` hostname (or `"direct"`) for `source`, and `"none"` for omitted optional UTM fields
  - [x] Store attribution in `sessionStorage` for the active browser tab so subsequent actions (`budget_created`, `purchase_logged`, etc.) credit the originating Instagram post — zero cookies, zero user IDs, zero dollar amounts
- [x] **Capture All Porottoz Events via `Analytics.Track` (fire-and-forget, offline-safe):**
  - [x] `page_view` — fired once on page load (`Main()`)
  - [x] `demo_budget_created` — taps **Try a Sample Budget**
  - [x] `budget_created` — saves a new budget via `➕` *(also records `has_reserve` boolean flag)*
  - [x] `budget_edited` — saves changes to an existing budget (`On_Click_Edit_Btn`)
  - [x] `budget_deleted` — confirms deleting a budget (`On_Click_Delete_Btn`)
  - [x] `purchase_logged` — logs a purchase via `💸` (`amount > 0`)
  - [x] `income_logged` — logs income via `💰` (`amount > 0`)
  - [x] `feedback_submitted` — submits `<de-feedback>` *(also records `feedback_type`)*
  - [x] `pwa_installed` — browser `appinstalled` event
  - [x] `kofi_clicked` — taps `#kofi_btn` support link
- [x] **Analytics Page Controller (`public/app/dashboard/page/porottoz.js`):**
  - [x] Load the `Analytics` RPC_Buddy client via `Utils.Import_API(config.get())` and attach `X-Dashboard-Key` header from `sessionStorage`
  - [x] Query `Analytics.Select_Summary("porottoz", days)` on load and whenever the timeframe changes
  - [x] Fill missing dates with `0` page views so the daily series passed into `<de-line-chart>.items` stays continuous for `7`, `14`, and `30` day ranges
  - [x] Calculate per-campaign conversion rate (`(budget_created + demo_budget_created) / page_view`, guarded against divide-by-zero) and sort attribution rows by `page_view` descending
  - [x] Prompt with Admin Unlock card on `RPC_ERROR_NO_AUTH`

---

## Db Acceptance Criteria
- [x] Create `functions/app/dashboard/Analytics.js` using `Db_Firestore` (`functions/lib/db-buddy/Db_Firestore.js`) for persistence isolation
- [x] Persist privacy-first aggregate daily counter documents in Firestore collection `analytics_daily`, keyed by `<app>_<YYYY-MM-DD>` (e.g. `porottoz_2026-12-30`), containing:
  - [x] `id`, `app`, `date` (`YYYY-MM-DD`), `updated_at`
  - [x] `events`: map of aggregate event counts (`page_view`, `demo_budget_created`, `budget_created`, `budget_created_with_reserve`, `budget_edited`, `budget_deleted`, `purchase_logged`, `income_logged`, `feedback_submitted`, `pwa_installed`, `kofi_clicked`)
  - [x] `attribution`: map keyed by sanitized `source|medium|campaign|content`, storing `{ source, medium, campaign, content, events: { ... } }` so every event listed above is also broken down by campaign/post
  - [x] Store **zero PII**: never persist IP addresses, user IDs, cookies, raw user agents, budget titles, or financial amounts
- [x] Validate and sanitize incoming payloads in `Analytics.Track`:
  - [x] Enforce explicit event name allowlist (the 10 events above)
  - [x] Sanitize and length-bound `app`, `source`, `medium`, `campaign`, `content`, and optional `feedback_type`
  - [x] Apply lightweight in-memory per-IP rate limiting (sliding window) to prevent counter spam
- [x] Register `Analytics` on `RPC_Buddy` in `functions/app/dashboard/Dashboard_Server.js`:
  - [x] `Analytics.Track` — public (no `on_auth_fn`), injects `[db, Dashboard_Server.Get_Request_Meta]`
  - [x] `Analytics.Select_Summary` — admin-only (`on_auth_fn: Dashboard_Server.Is_Admin`), injects `[db]`
- [x] Confirm `firestore.rules` blocks direct public client reads/writes on `analytics_daily` (backend Admin SDK only)

---

## Unit Tests
Following project standards (`AGENTS.md`: one test file per class/module, one `Test_<Method>` function per method):
- [x] `test/dashboard/analytics.js` — Backend `Analytics` model tests (`node --test test/dashboard/analytics.js`):
  - [x] `Analytics.Sanitize_Key()` — normalizes lowercase, trims whitespace, strips unsafe Firestore key chars (`.`, `/`, `$`, etc.), enforces max length & fallback
  - [x] `Analytics.Build_Attribution_Key()` — builds deterministic sanitized composite key from `{ source, medium, campaign, content }`
  - [x] `Analytics.Track()` — creates new daily document, increments existing event & attribution counters accurately, records `budget_created_with_reserve` when `has_reserve: true`, rejects unknown event names, enforces rate limit, stores zero PII
  - [x] `Analytics.Select_Summary()` — filters by `app` and timeframe (`7`, `14`, `30`, `all`), fills missing zero-count dates in chronological order, aggregates totals and attribution rows sorted by `page_view` descending
- [x] `test/dashboard/analytics-view.js` — Frontend aggregation & formatting helpers:
  - [x] `Calc_Conversion_Rate()` — computes rounded percentage and returns `0` cleanly when `page_view === 0`
  - [x] `Calc_Gauge_Scale()` — selects clean milestone ceiling and 0–100 gauge percentage
  - [x] `Extract_Attribution()` — parses UTM params from query string, falls back to referrer hostname or `"direct"`, persists/reads `sessionStorage`
  - [x] `Build_Attribution_Rows()` — formats spend/income totals, conversion rate, and sorts by visits descending

---

## Scope & Target Files
- `functions/app/dashboard/Analytics.js` *(new)*
- `functions/app/dashboard/Dashboard_Server.js` *(register `Analytics` RPC methods)*
- `firestore.rules` *(verify default-deny covers `analytics_daily`)*
- `public/app/porottoz/index.html` *(remove GA4 `gtag.js` script)*
- `public/app/porottoz/page/index.js` *(wire `Analytics.Track` + UTM attribution capture + `page_view`, `budget_edited`, `pwa_installed`, `kofi_clicked`)*
- `public/app/porottoz/service-worker.js` *(bump `porottoz-v7`, precache `analytics-helpers.js`, bypass `/api/` caching)*
- `public/component/DeDial/dedial.js` *(reused by `porottoz.html`)*
- `public/component/DeLineChart/index.js` & `public/component/DeLineChart/styles.css` *(reused by `porottoz.html`)*
- `public/app/dashboard/lib/analytics-helpers.js` *(new shared UTM & calculation helpers)*
- `public/app/dashboard/index.html` *(add nav link to Porottoz Analytics)*
- `public/app/dashboard/porottoz.html` *(new single analytics page)*
- `public/app/dashboard/page/porottoz.js` *(new analytics page controller)*
- `public/app/dashboard/style/index.css` *(styles for timeframe bar, `<de-dial>` gauge card, `<de-line-chart>` layout, attribution table)*
- `test/dashboard/analytics.js` *(new unit test suite)*
- `test/dashboard/analytics-view.js` *(new unit test suite)*

---

## Log
- **2026-12-30:** Task document created (`id: 0` — Porottoz initial dashboard analytics page).
- **2026-12-30:** Completed UI, App Logic, DB, Unit Test, and Scope sections: scoped initial UI strictly to 1 gauge (page views), 1 chart (page views per day), and 1 attribution table while capturing all 10 first-party Porottoz events (`page_view`, `demo_budget_created`, `budget_created`, `budget_edited`, `budget_deleted`, `purchase_logged`, `income_logged`, `feedback_submitted`, `pwa_installed`, `kofi_clicked`) + UTM attribution in Firestore (`analytics_daily`) and removing GA4.
- **2026-12-30:** Locked gauge and chart components to existing Web Components `<de-dial>` (`public/component/DeDial/dedial.js`) and `<de-line-chart>` (`public/component/DeLineChart/index.js` + `styles.css`, daily bar mode with `name-x="date"`, `name-y="page_view"`, `date-format="day"`, `timespan-millis="86400000"`, `show-ticks`, `show-grid`).
- **2026-12-30:** Implemented full Task 0 end-to-end (backend `Analytics.js` + `Dashboard_Server.js`, GA4 removed from Porottoz, all 10 first-party events & UTM attribution wired, `porottoz.html` + `page/porottoz.js` + styles built, 18/18 unit tests passing across dashboard and Porottoz). Status set to `review`.
- **2026-12-30:** Verified working by user; marked `status: done`.
