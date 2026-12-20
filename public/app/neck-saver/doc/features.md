# Neck Saver — Feature & Capability Catalog

> **Product Summary:** Neck Saver is a fast, installable Progressive Web App (PWA) built to help moviegoers avoid front-row neck strain at Event Cinemas IMAX Sydney. It scrapes monthly viewing sessions live, renders high-resolution PNG seating availability maps for every screening at a glance, and lets users inspect, copy, download, or jump straight to booking with zero account friction.

---

## 1. Live Session Discovery & Filtering

### 1.1 Monthly Schedule Scraping (`/api/imax/month`)
- **Full-Month Visibility:** Scrapes every scheduled screening day and session across an entire month at Event Cinemas IMAX Sydney in a single pass, eliminating the tedious day-by-day clicking required on standard cinema sites.
- **Automatic Active Month Fallback:** Detects the currently available screening months (in `Australia/Sydney` local time) and automatically falls back to the nearest active month if a previously saved month no longer has screenings.
- **URL Deep-Linking:** Supports `?month=YYYY-MM` query parameters to open directly to a specific screening month.

### 1.2 Month Chips, Movie Filters & Day Grouping
- **Dual Month Controls:** Switch months via either the **Screening Month** dropdown or one-click quick-selector chips (`month_chips_bar`) showing each month's total screening day count.
- **Movie Filter (`movie_select`):** Narrow the dashboard to a single film (with live session counts per title) or view **All Movies** side by side.
- **Chronological Day Groups:** Sessions are automatically grouped under formatted day headings (e.g., *Sun 20 Dec 2026*) with per-day session counts and live aggregate seat availability badges (`open / total seats open`).

### 1.3 Direct Session ID & URL Lookup (`lookup_form`)
- **Flexible Input Parsing (`ImaxApi.Parse_Session_Id`):** Paste either a raw numeric session ID (e.g., `15660554`) or a full Event Cinemas ticket URL (`...#sessionId=15660554&...`) to scrape and generate a seating map on demand.
- **Pinned Lookup Section:** Directly looked-up sessions are prepended cleanly under a **Direct Session Lookup** section without disrupting the monthly schedule below.

### 1.4 Progressive Batch Loading & Cache-Busting Refresh
- **Controlled Parallel Queuing:** Fetches seating maps in 4-session parallel batches with real-time progress reporting in the status banner and stale-request cancellation (`load_token`) when switching months rapidly.
- **Live Force Refresh:** Bypass backend caches at any time using **Refresh Live Seats** for the entire month or per-card **Refresh** buttons for a single screening.

---

## 2. High-Resolution PNG Seating Map Renderer (`SeatingImageRenderer`)

### 2.1 Crisp 2× HiDPI Canvas Generation
- **Retina-Grade Output:** Renders seating charts at `1080px` logical width scaled by `2×` (`2160px` native PNG width) using the HTML5 Canvas 2D API directly in the browser.
- **Trapezoidal IMAX Screen Graphic:** Features a shaded perspective screen indicator (`IMAX SCREEN`) and aligned row labels for instant spatial orientation.

### 2.2 Complete IMAX Sydney Seat Taxonomy
Models Event Cinemas IMAX Sydney's real auditorium seating categories with distinct custom vector icons and multi-column package grouping:
- **Standard Seats:** Clean gray tiles when open; crimson red with a white `×` when reserved.
- **Front Section View:** Marked with an eye-with-slash icon so neck-straining front rows are immediately recognizable.
- **Couples Seats (`doublerec`):** Grouped 2-column loveseat cushions.
- **Full Recliners (`club`):** Reclined lounge chair glyphs across premium center rows.
- **Coca-Cola Private Boxes (`boxpod`):** Double-height, 4-column twin-sofa pods along the rear row.
- **Accessible Seating:** Dedicated **Wheelchair** and **Companion** seat icons.

### 2.3 Rich Header Banner, Legend & Snapshot Metadata
- **Session Summary Banner:** Embeds the movie title, classification badge, formatted date/time, cinema name, IMAX attribute pills (*Filmed For IMAX*, *Private Box*, *Couples*, *Recliner*), and a color-coded occupancy card with progress bar.
- **Integrated Visual Legend:** Bottom legend strip explaining every seat type and reservation state directly inside the exported PNG.
- **Timestamped Attribution Footer:** Stamps each image with the session ID and Australian local snapshot date/time so shared screenshots stay self-documenting.

---

## 3. Interactive Inspection, Sharing & Booking Workflow

### 3.1 Session Seating Cards (`<de-session-seating-card>`)
- **At-a-Glance Availability Status:** Displays open vs. total seats and percentage open, color-coded by availability level (*Open*, *Limited*, *Full*).
- **Seat Category Breakdown Pills:** Shows live `available / total` counts per seating tier (*Standard*, *Full Recliner*, *Couples Seat*, *Coca-Cola Private Box*, *Front Section View*, *Wheelchair*, *Companion*) and highlights sold-out tiers.
- **Resilient Error Handling:** Displays per-card loading spinners and inline **Retry** controls if an individual session scrape fails.

### 3.2 Full-Resolution Lightbox Preview (`<de-seating-modal>`)
- **Native `<dialog>` Modal:** Clicking any seating map image or **Expand** opens a full-resolution lightbox with session metadata, backdrop-click dismissal, **Download PNG**, and **Open on Event Cinemas ↗** actions.

### 3.3 Export, Clipboard & Direct Booking
- **Single & Batch PNG Downloads:** Save individual seating maps with clean, descriptive filenames (`neck-saver-<movie>-<datetime>-<sessionId>.png`) or export every loaded map in the current view via **Download All PNGs**.
- **One-Click Clipboard Copy:** Copies the rendered PNG directly to the system clipboard (`navigator.clipboard.write` with `ClipboardItem`) for instant pasting into group chats, with automatic file-download fallback on unsupported browsers.
- **Direct Ticket Handoff:** Every card and modal links straight to the exact Event Cinemas ticket checkout URL for that session ID.

---

## 4. User Interface & Craftsmanship

### 4.1 IMAX-Inspired Visual Identity
- **Midnight Navy & IMAX Cobalt Palette:** High-contrast hero gradient (`#090d16` to `#004e92`) paired with IMAX blue (`#0072ce`), Event Cinemas crimson (`#d71920`), and crisp light card surfaces (`#f1f5f9` / `#ffffff`) for effortless readability of dense seat grids.
- **Custom Brand Iconography:** Dedicated scalable vector and maskable PNG icons (`icon.svg`, `192×192`, `512×512`).

### 4.2 Live Hero KPI Dashboard
- **Aggregate Header Counters:** Real-time summary pills in the hero header tracking total **Sessions**, **Seats Open**, and **Total Seats** across the currently filtered view.

### 4.3 Responsive Multi-Column & Mobile Experience
- **Adaptive Grid Layouts:** Displays side-by-side seating cards on wide screens and smoothly transitions to single-column cards and stacked controls on mobile viewports.
- **Install & Support Controls:** Surfaces a native **Install App** button (`beforeinstallprompt`) alongside a responsive **Ko-fi** support badge directly in the hero header.

---

## 5. Architecture, Caching & Platform Benefits

| Attribute | Benefit |
| :--- | :--- |
| **Smart Backend Caching (`ImaxScraper`)** | Short-TTL in-memory caching on Firebase Cloud Functions / Express (`/api/imax/month`, `/sessions`, `/seating`, `/day`) keeps scrapes fast while preventing excessive upstream traffic (30s for live seating, 2m for schedules, 1h for cinema metadata). |
| **Offline-Resilient PWA (`sw.js`)** | Precaches the entire app shell and uses a network-first strategy with cached API fallback (`neck-saver-api-v1`) so users can still review recently loaded seating maps offline. |
| **Local Preference Persistence (`NeckSaverCtx`)** | Remembers the user's last selected month and movie filter in `localStorage` with zero account setup or login required. |
| **Zero-Bloat Web Standards** | Built with Vanilla JavaScript ES Modules, native Custom Elements (`<de-session-seating-card>`, `<de-seating-modal>`), HTML5 `<dialog>`, and Canvas 2D—no frontend frameworks or heavy bundlers. |
| **Installable Cross-Platform App** | Full Web App Manifest with wide (`1280×900`) and narrow (`540×960`) screenshots for rich install prompts across desktop and mobile browsers. |

---

## 6. Target Audience & Marketing Angles

1. **IMAX Enthusiasts & Cinephiles:** Instantly spot whether prime center-middle rows (or Full Recliners) are still open across an entire month before committing to a screening time—no more craning your neck from Row A.
2. **Group Outing Organizers:** Copy or download crisp, self-contained PNG seating charts in one click to drop straight into WhatsApp, Discord, or Slack so friends can pick seats together.
3. **Opening-Weekend & 70mm Ticket Hunters:** Scan all upcoming screenings for blockbuster releases simultaneously to find the one session that still has great seats left.
4. **Accessibility & Premium Tier Planners:** Dedicated seat-category breakdown pills and distinct map icons make checking Wheelchair, Companion, Couples Seat, and Coca-Cola Private Box availability effortless.
