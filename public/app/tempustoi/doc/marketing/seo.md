# TempusToi — SEO, Discoverability & Growth Strategy

| Document Attribute | Specification |
| :---- | :---- |
| **Product** | TempusToi (`https://dulceeng.com.au/app/tempustoi/`) |
| **Owner** | Dulce Engineering Pty. Ltd. |
| **Last Audited** | December 30, 2026 |

This document is the authoritative SEO, metadata, social-preview, and organic discoverability reference for **TempusToi** (superseding the earlier draft in [../seo.md](file:///c:/projects/company/public/app/tempustoi/doc/seo.md)).

---

## 1. Canonical URL & Domain Consistency

TempusToi is served canonically at **`https://dulceeng.com.au/app/tempustoi/`** (with `/tempustoi` and `/tempustoi/*` 301-redirecting via `firebase.json` and indexed in [sitemap.xml](file:///c:/projects/company/public/sitemap.xml)).

* **Fixed legacy issues (2026-12-30):**
  * Standardized `dulceengineering.com.au` and `/tempustoi` references to `https://dulceeng.com.au/app/tempustoi/`.
  * Fixed `og:image` to point directly to `https://dulceeng.com.au/app/tempustoi/screenshot-1.png` (eliminating a 301 redirect hop for Instagram DM / LinkedIn / Slack link scrapers).
  * Removed duplicate legacy `@type: "Website"` JSON-LD block in favor of unified `WebApplication` + `FAQPage` schemas.
  * Removed Google Analytics (`gtag.js`) completely and replaced it with zero-cookie first-party analytics (`/api/dashboard` → `/app/dashboard/tempustoi.html`), aligning the live site 100% with our *"Zero cookies, zero third-party trackers"* positioning.

---

## 2. Metadata & Social Card Specification (`index.html`)

* **`<title>`:** `TempusToi — Free Privacy-First Visual Countdown Timers & Task Scheduler`
* **Canonical:** `<link rel="canonical" href="https://dulceeng.com.au/app/tempustoi/">`
* **Open Graph:** `og:site_name`, `og:type="website"`, `og:url`, `og:title`, `og:description`, `og:image` (`https://dulceeng.com.au/app/tempustoi/screenshot-1.png`), `og:image:alt`.
* **Twitter / X Card:** `summary_large_image` pointing to `screenshot-1.png` with concise keyword-rich copy.
* **Mobile Browser & PWA Theming:** `theme-color` `#0B3F30`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title="TempusToi"`.

---

## 3. Structured Data (Schema.org JSON-LD)

1. **`WebApplication` Schema:**
   * `applicationCategory: "ProductivityApplication"`, free offer (`price: "0"`), cross-platform OS list, and full `featureList` covering rotary countdown dials, relative period timers, tasks, recurring alarms, RFC 5545 `.ics` import/export, offline PWA, and zero-login local-first privacy.
2. **`FAQPage` Schema:**
   * Targets high-intent queries:
     * *How does TempusToi help me track deadlines and countdowns?*
     * *Is my schedule and task data kept private?*
     * *Can I export my timers to Google Calendar or Apple Calendar?*
     * *Can I use TempusToi offline without installing from an app store?*

---

## 4. Semantic Heading Hierarchy & Empty-State Landing UX

* **Accessible `<h1>`:** Visually hidden `<h1 class="visually-hidden">TempusToi — Visual Countdown Timers &amp; Deadline Management</h1>` sits cleanly inside `<header>` while the arched SVG wordmark carries `aria-hidden="true"`.
* **Empty-State Landing Guide (`#landing_elem`):** Automatically shown when zero timers/tasks exist and hidden once the user creates or loads data—giving search crawlers rich topical copy and cold social visitors an immediate **Create Your First Timer** + **View Live Demo** funnel.
* **Zero-Friction Live Demo (`landing_demo_btn`):** Seeds 3 relatable timers (*Focus Sprint — 25 min*, *Product Release Milestone — 3d 4h*, *Weekly Planning & Review — Mon/Fri*) in 1 tap so visitors immediately experience spinning rotary dials.

---

## 5. PWA Manifest & Sitemap

* **`manifest.json`:** Declares `categories: ["productivity", "utilities"]`, quick-action `shortcuts` (`Add New Timer`, `Export Calendar (.ics)`), `file_handlers` for `.ics` files, and portrait + widescreen `screenshots`.
* **`public/sitemap.xml`:** Lists `https://dulceeng.com.au/app/tempustoi/` with updated `lastmod` (`2026-12-30`), `changefreq: weekly`, and `priority: 0.9`.

---

## 6. SEO & Landing Implementation Checklist

- [x] Keyword-optimized `<title>` in [index.html](file:///c:/projects/company/public/app/tempustoi/index.html)
- [x] `<link rel="canonical">` + full Open Graph + Twitter/X Card tags pointing to `https://dulceeng.com.au/app/tempustoi/` and `screenshot-1.png`
- [x] Mobile OS & PWA theming meta tags (`theme-color: #0B3F30`, Apple web-app tags)
- [x] Unified `WebApplication` + `FAQPage` JSON-LD schemas (duplicate `Website` block removed)
- [x] Visually hidden semantic `<h1>` + rich empty-state landing guide with 1-tap `View Live Demo`
- [x] Remove Google Analytics (`gtag.js`) and wire zero-cookie first-party analytics (`/app/dashboard/tempustoi.html`)
- [x] Update [sitemap.xml](file:///c:/projects/company/public/sitemap.xml) `lastmod` and priority for `/app/tempustoi/`
- [ ] Optional future growth enhancement: Add a native Web Share API (`navigator.share`) button to `#menu_panel` and a post-export Google Calendar import shortcut link
- [ ] Verify DM Link Preview (`og:image`) in Instagram & LinkedIn after live deploy
