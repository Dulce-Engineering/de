---
id: 0
title: Porottoz initial dashboard analytics page
app: Dashboard
app_folder: public\app\dashboard
type: feature # [feature, bug]
status: todo # [todo, in-progress, review, done]
priority: medium # [low, medium, high]
created: 2026-12-30
test_command: node --test test/dashboard/analytics.js
---

## Description
Create a single analytics page in the Dulce Engineering Dashboard (`public/app/dashboard/porottoz.html`) to display first-party analytics collected for the Porottoz PWA, replacing Google Analytics (GA4) completely with zero third-party dependencies, zero cookies, and zero PII. Start lean on the UI with **one gauge, one chart, and one attribution table**, while capturing the full set of Porottoz product events and UTM attribution data in Firestore so future charts/gauges already have historical data.

---

## UI Acceptance Criteria
- [ ] Navigation link between the Feedback Inbox (`index.html`) and Porottoz Analytics (`porottoz.html`) using the existing parent-website UI/UX and Admin Key unlock flow (`X-Dashboard-Key` / `sessionStorage`)
- [ ] Timeframe selector widget (`7 Days` · `14 Days` *(default)* · `30 Days` · `All Time`)
- [ ] **1 Gauge:** Total **Page Views** (`page_view`) for the selected date range (using `<de-dial>`)
- [ ] **1 Chart:** Daily **Page Views per day** across the selected date range as a lightweight Vanilla SVG chart (use existing de-line-chart compoent) with hover/tooltip values and continuous zero-filled dates (no additional charts)
- [ ] **1 Table:** **Campaign & Post Attribution Table** grouped by `Source` (`utm_source`), `Medium` (`utm_medium`), `Campaign` (`utm_campaign`), and `Post / Content` (`utm_content`), showing `Visits (page_view)`, `Sample Budgets`, `Real Budgets`, `Spend / Income Logged`, `Feedback`, and `Conv. %` (feeding Section 4 of `public/app/porottoz/doc/instagram/schedule.md`)
- [ ] Clean loading, empty, error, and locked (`RPC_ERROR_NO_AUTH`) states matching `public/app/dashboard/style/index.css`

---

## App Logic Acceptance Criteria
- [ ] **Remove GA4 from Porottoz:** Remove the `googletagmanager.com` / `gtag.js` script tags from `public/app/porottoz/index.html` and replace `window.gtag(...)` calls in `public/app/porottoz/page/index.js`
- [ ] **First-Party Attribution Capture (Porottoz):**
  - [ ] On arrival, read `utm_source`, `utm_medium`, `utm_campaign`, and `utm_content` from `window.location.search`
  - [ ] Fall back to sanitized `document.referrer` hostname (or `"direct"`) for `source`, and `"none"` for omitted optional UTM fields
  - [ ] Store attribution in `sessionStorage` for the active browser tab so subsequent actions (`budget_created`, `purchase_logged`, etc.) credit the originating Instagram post — zero cookies, zero user IDs, zero dollar amounts
- [ ] **Capture All Porottoz Events via `Analytics.Track` (fire-and-forget, offline-safe):**
  - [ ] `page_view` — fired once on page load (`Main()`)
  - [ ] `demo_budget_created` — taps **Try a Sample Budget**
  - [ ] `budget_created` — saves a new budget via `➕` *(also records `has_reserve` boolean flag)*
  - [ ] `budget_edited` — saves changes to an existing budget (`On_Click_Edit_Btn`)
  - [ ] `budget_deleted` — confirms deleting a budget (`On_Click_Delete_Btn`)
  - [ ] `purchase_logged` — logs a purchase via `💸` (`amount > 0`)
  - [ ] `income_logged` — logs income via `💰` (`amount > 0`)
  - [ ] `feedback_submitted` — submits `<de-feedback>` *(also records `feedback_type`)*
  - [ ] `pwa_installed` — browser `appinstalled` event
  - [ ] `kofi_clicked` — taps `#kofi_btn` support link
- [ ] **Analytics Page Controller (`public/app/dashboard/page/porottoz.js`):**
  - [ ] Load the `Analytics` RPC_Buddy client via `Utils.Import_API(config.get())` and attach `X-Dashboard-Key` header from `sessionStorage`
  - [ ] Query `Analytics.Select_Summary("porottoz", days)` on load and whenever the timeframe changes
  - [ ] Fill missing dates with `0` page views so the daily chart stays continuous for `7`, `14`, and `30` day ranges
  - [ ] Calculate per-campaign conversion rate (`(budget_created + demo_budget_created) / page_view`, guarded against divide-by-zero) and sort attribution rows by `page_view` descending
  - [ ] Prompt with Admin Unlock card on `RPC_ERROR_NO_AUTH`

---

## Db Acceptance Criteria
- [ ] Create `functions/app/dashboard/Analytics.js` using `Db_Firestore` (`functions/lib/db-buddy/Db_Firestore.js`) for persistence isolation
- [ ] Persist privacy-first aggregate daily counter documents in Firestore collection `analytics_daily`, keyed by `<app>_<YYYY-MM-DD>` (e.g. `porottoz_2026-12-30`), containing:
  - [ ] `id`, `app`, `date` (`YYYY-MM-DD`), `updated_at`
  - [ ] `events`: map of aggregate event counts (`page_view`, `demo_budget_created`, `budget_created`, `budget_created_with_reserve`, `budget_edited`, `budget_deleted`, `purchase_logged`, `income_logged`, `feedback_submitted`, `pwa_installed`, `kofi_clicked`)
  - [ ] `attribution`: map keyed by sanitized `source|medium|campaign|content`, storing `{ source, medium, campaign, content, events: { ... } }` so every event listed above is also broken down by campaign/post
  - [ ] Store **zero PII**: never persist IP addresses, user IDs, cookies, raw user agents, budget titles, or financial amounts
- [ ] Validate and sanitize incoming payloads in `Analytics.Track`:
  - [ ] Enforce explicit event name allowlist (the 10 events above)
  - [ ] Sanitize and length-bound `app`, `source`, `medium`, `campaign`, `content`, and optional `feedback_type`
  - [ ] Apply lightweight in-memory per-IP rate limiting (sliding window) to prevent counter spam
- [ ] Register `Analytics` on `RPC_Buddy` in `functions/app/dashboard/Dashboard_Server.js`:
  - [ ] `Analytics.Track` — public (no `on_auth_fn`), injects `[db, Dashboard_Server.Get_Request_Meta]`
  - [ ] `Analytics.Select_Summary` — admin-only (`on_auth_fn: Dashboard_Server.Is_Admin`), injects `[db]`
- [ ] Confirm `firestore.rules` blocks direct public client reads/writes on `analytics_daily` (backend Admin SDK only)

---

## Unit Tests
Following project standards (`AGENTS.md`: one test file per class/module, one `Test_<Method>` function per method):
- [ ] `test/dashboard/analytics.js` — Backend `Analytics` model tests (`node --test test/dashboard/analytics.js`):
  - [ ] `Analytics.Sanitize_Key()` — normalizes lowercase, trims whitespace, strips unsafe Firestore key chars (`.`, `/`, `$`, etc.), enforces max length & fallback
  - [ ] `Analytics.Build_Attribution_Key()` — builds deterministic sanitized composite key from `{ source, medium, campaign, content }`
  - [ ] `Analytics.Track()` — creates new daily document, increments existing event & attribution counters accurately, records `budget_created_with_reserve` when `has_reserve: true`, rejects unknown event names, enforces rate limit, stores zero PII
  - [ ] `Analytics.Select_Summary()` — filters by `app` and timeframe (`7`, `14`, `30`, `all`), fills missing zero-count dates in chronological order, aggregates totals and attribution rows sorted by `page_view` descending
- [ ] `test/dashboard/analytics-view.js` — Frontend aggregation & formatting helpers:
  - [ ] `Calc_Conversion_Rate()` — computes rounded percentage and returns `0` cleanly when `page_view === 0`
  - [ ] `Extract_Attribution()` — parses UTM params from query string, falls back to referrer hostname or `"direct"`, persists/reads `sessionStorage`

---

## Scope & Target Files
- `functions/app/dashboard/Analytics.js` *(new)*
- `functions/app/dashboard/Dashboard_Server.js` *(register `Analytics` RPC methods)*
- `firestore.rules` *(verify default-deny covers `analytics_daily`)*
- `public/app/porottoz/index.html` *(remove GA4 `gtag.js` script)*
- `public/app/porottoz/page/index.js` *(wire `Analytics.Track` + UTM attribution capture + `page_view`, `budget_edited`, `pwa_installed`, `kofi_clicked`)*
- `public/app/dashboard/index.html` *(add nav link to Porottoz Analytics)*
- `public/app/dashboard/porottoz.html` *(new single analytics page)*
- `public/app/dashboard/page/porottoz.js` *(new analytics page controller)*
- `public/app/dashboard/style/index.css` *(styles for timeframe bar, gauge card, daily SVG chart, attribution table)*
- `test/dashboard/analytics.js` *(new unit test suite)*
- `test/dashboard/analytics-view.js` *(new unit test suite)*

---

## Log
- **2026-12-30:** Task document created (`id: 0` — Porottoz initial dashboard analytics page).
- **2026-12-30:** Completed UI, App Logic, DB, Unit Test, and Scope sections: scoped initial UI strictly to 1 gauge (page views), 1 chart (page views per day), and 1 attribution table while capturing all 10 first-party Porottoz events (`page_view`, `demo_budget_created`, `budget_created`, `budget_edited`, `budget_deleted`, `purchase_logged`, `income_logged`, `feedback_submitted`, `pwa_installed`, `kofi_clicked`) + UTM attribution in Firestore (`analytics_daily`) and removing GA4.
