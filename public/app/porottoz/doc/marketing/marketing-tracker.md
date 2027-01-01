# Porottoz — Master Marketing Tracker & Action Queue

> **How to use this document:** This is the single source of truth for all Porottoz marketing across every channel. Anytime you want to continue marketing Porottoz, ask: *"Review `marketing-tracker.md` and tell me what needs to be done next."*

| Attribute | Value |
| :---- | :---- |
| **Product** | Porottoz (`https://dulceeng.com.au/app/porottoz/`) |
| **Owner** | Dulce Engineering Pty. Ltd. (Personal Founder Launch) |
| **Live Analytics Dashboard** | `https://dulceeng.com.au/app/dashboard/porottoz.html` *(first-party, zero-cookie)* |
| **Live Feedback Inbox** | `https://dulceeng.com.au/app/dashboard/` |
| **Google Drive Launch Folder** | [Projects / Porottoz](https://drive.google.com/drive/folders/18aEjvkX4K3NZR_sGFmo01Ec7wveskxSD) · [Day 1 Launch Kit Doc](https://docs.google.com/document/d/1RjkNKyIPczVWgXNNbk26QmnyWxJoy7EmIeCOz__zjgs/edit?usp=drivesdk) |
| **Last Reviewed** | **2027-01-01** |

---

## 1. AI Review Protocol (Run on Every Check-In)

When asked to review this document and determine next steps:
1. Check **Section 2 (Active & Upcoming Tasks)** for the highest-priority unchecked items due now or next.
2. Check if any published post is past **48–72 hours** without metrics logged — prompt to check `/app/dashboard/porottoz.html`, `/app/dashboard/` feedback, and Instagram/LinkedIn insights.
3. Recommend the **top 1–3 concrete actions** to execute in the current session, then update this tracker & the channel schedule once done.

---

## 2. Active & Upcoming Marketing Queue *(In Priority Order)*

### Immediate — Finish Week 1 Launch (Now / Dec 30–31)
- [x] **IG / `POST-02` — Publish Launch Day Interactive Stories** *(Published & pinned to Highlight — 2026-12-30)*
  - Spec: [instagram/post-02-launch-stories.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/post-02-launch-stories.md)
- [ ] **Verify DM Link Preview (`og:image`):** Send `https://dulceeng.com.au/app/porottoz/` in a test DM and confirm the preview card renders cleanly.

### Next Up — LinkedIn Launch + Instagram Day 3 (Jan 1–2)
- [ ] **LinkedIn / `LI-POST-01` — Build & Publish 5-Page PDF Carousel** *(Brief Ready)*
  - Generate LinkedIn-adapted Slide 5 (`"Link in comments"`), bundle 5-page PDF, sync to Drive, publish on personal LinkedIn profile (Tue–Thu morning) with tracked First Comment link.
  - Spec: [linkedin/li-post-01-payday-pdf.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/linkedin/li-post-01-payday-pdf.md)
- [ ] **Metrics Check #1 (48 hrs after `POST-01` — Jan 1):**
  - Log `POST-01` & `POST-02` Reach, Saves, Shares, `/app/dashboard/porottoz.html` visits/conversions, and `/app/dashboard/` feedback into [instagram/schedule.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/schedule.md).
- [ ] **IG / `POST-03` — 15-Second Product Demo Reel** *(Target: Day 3)*
  - Write `instagram/post-03-demo-reel.md`, capture clean mobile screen recording of Porottoz (`Try a Sample Budget` → log a `$12.50` purchase), generate Carina hook & CTA frames, assemble & publish.

### Week 1 Wrap & Week 2 Expansion (Jan 3–12)
- [ ] **IG / `POST-04` — Privacy & Simplicity Comparison Carousel** *(Target: Day 5 — Slate-Blue Suit Carina)*
  - Contrast `$15/mo` bank-linked apps vs. Porottoz (`100% Free • Zero Login • Zero Cookies • Zero Trackers`).
- [ ] **LinkedIn / `LI-POST-02` — "Why I Ripped Out GA4" Build-in-Public Post** *(Target: Week 2)*
  - Screenshot `/app/dashboard/porottoz.html` (`<de-gauge>` + `<de-line-chart>`) showing real Week-1 data; highlight pure Vanilla JS & Web Components craftsmanship.
- [ ] **IG / `POST-05` — "Skip Today → Spend More Tomorrow" Mini Carousel** *(Target: Day 8)*
- [ ] **IG / `POST-06` — Holiday & Weekend Trip Daily Budget Hack** *(Target: Day 10)*
- [ ] **Paid Boost Review (Day 10):** Evaluate top organic Week-1 performer (`POST-01`, `POST-03`, or `POST-04`) and decide whether to test a small `$5–$10/day` 5-day boost.
- [ ] **IG / `POST-07` — Community Feedback & Feature Vote Recap** *(Target: Day 13 — Blush Skirt Suit Carina)*
- [ ] **LinkedIn / `LI-POST-03` — Contractor / Holiday Cashflow Privacy Comparison** *(Target: Week 3)*

### App Store & Web Directory Listings *(Free / $0 — Excludes Android & Apple Store)*
- [ ] **Prepare Store & Directory Submission Kit + PWABuilder Audit:**
  - [x] Assemble reusable submission kit & AlternativeTo walkthrough ([directory-submission-kit.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/directory-submission-kit.md)) and add `categories` to `manifest.json`.
  - [ ] Run live audit of `https://dulceeng.com.au/app/porottoz/` on [pwabuilder.com](https://www.pwabuilder.com) after next deploy.
- [ ] **Microsoft Store (Windows PWA — $0):** Generate `.msixbundle` via PWABuilder and publish through Microsoft Partner Center (Firebase Hosting updates roll out automatically).
- [ ] **Evergreen "Alternative To" Directories (Free SEO):**
  - Submit to **AlternativeTo** (`alternativeto.net`) positioned as a free, zero-login, local-first web alternative to YNAB, PocketGuard, and Mint.
  - Submit to **SaaSHub** (`saashub.com`) and **Alternative.me** (`alternative.me`).
- [ ] **Indie Directories (Free Launch Queues):** Submit to **Uneed** (`uneed.best`), **Microlaunch**, and **BetaList**.

### Backlog / Future Growth Channels
- [ ] **Product Hunt / Indie Hackers / Hacker News ("Show HN") Launch:** Once Week 1–2 feedback is incorporated and top requested feature from `/app/dashboard/` is shipped.
- [ ] **Reddit Organic Shares** (`r/AusFinance`, `r/budgetfood`, `r/SideProject`, `r/webdev` — obeying each sub's self-promo rules).

---

## 3. Recurring Weekly Marketing Routine

Run once per week to keep momentum without burning out:
- [ ] Open `/app/dashboard/porottoz.html` — check 7d/14d **Page Views** and **Campaign & Post Attribution** (`instagram` vs `linkedin` vs `direct`).
- [ ] Open `/app/dashboard/` — triage new `porottoz` feedback (`new` → `reviewed` / `planned` / `done`) and turn popular requests into future content (*"You asked for X — so I built it"*).
- [ ] Update published post results tables in [instagram/schedule.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/schedule.md) and [linkedin/schedule.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/linkedin/schedule.md).
- [ ] Pick & produce the next scheduled post from Section 2.

---

## 4. Marketing Asset & Document Hub

| Category | Document / Folder | Purpose |
| :--- | :--- | :--- |
| **Core Strategy** | [marketing-brief.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/marketing-brief.md) | Positioning, personas, messaging pillars, scroll-stopping hooks, objection rebuttals |
| **Visual Identity** | [brand-guide.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/brand-guide.md) | Locked colours, typography (`Sniglet` / `Playwrite NG Modern`), Instagram safe zones |
| **Mascot Bible** | [mascot-guide.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/mascot-guide.md) | Carina likeness specs, 3 character sheets (`doc/marketing/assets/`), canonical AI prompts |
| **SEO & Landing** | [seo.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/seo.md) | SEO audit, schema (`WebApplication` + `FAQPage`), Web Vitals optimizations |
| **Instagram Plan** | [instagram-campaign.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram-campaign.md) | High-level IG concepts, caption templates, rotating hashtag sets |
| **Instagram Tracker** | [instagram/schedule.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/schedule.md) | Ordered IG posts (`POST-01`–`POST-07`), build/deploy status, results log |
| **LinkedIn Tracker** | [linkedin/schedule.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/linkedin/schedule.md) | Ordered LinkedIn posts (`LI-POST-01`–`LI-POST-03`), posting rules, results log |
| **Directory Kit** | [directory-submission-kit.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/directory-submission-kit.md) | Copy-paste submission kit, step-by-step AlternativeTo guide, and directory status tracker |
| **Product Backlog** | [../features.md](file:///c:/projects/company/public/app/porottoz/doc/features.md) | Planned Porottoz features (JSON backup/restore, transaction history, etc.) |

---

## 5. Completed Marketing Milestones

| Date | Channel / Area | Milestone Completed |
| :--- | :--- | :--- |
| **2026-12-29** | **Landing & SEO** | Overhauled Porottoz landing UX & SEO: single `<h1>`, `WebApplication` + `FAQPage` schema, compressed images (3.1 MB → 360 KB), first-visit welcome CTA + 1-tap sample budget, conditional subtitle/Ko-fi visibility, `robots.txt` & `sitemap.xml`. |
| **2026-12-29** | **Feedback Loop** | Built & wired `<de-feedback app="porottoz">` + `/app/dashboard/` Feedback Inbox (secured via `DASHBOARD_ADMIN_KEY`). |
| **2026-12-29** | **Brand & Mascot** | Created Marketing Brief, Brand Guide, IG Campaign Plan, and Carina Mascot Bible with 4 archived photos + 3 master character sheets (Casual Mint Collar, Slate-Blue Suit, Blush Skirt Suit). |
| **2026-12-29** | **Instagram (`POST-01`)** | Built & approved all 5 portrait Carousel slides (`doc/marketing/instagram/assets/post-01/slide-01.jpg`–`slide-05.jpg`). |
| **2026-12-30** | **Instagram (`POST-02`)** | Built & approved Carina `1:1` Profile Avatar + all 3 `9:16` Launch Story frames (`story-01.jpg`–`story-03.jpg`). |
| **2026-12-30** | **Analytics** | Removed Google Analytics (GA4) completely; built zero-cookie first-party Firestore analytics capturing all 10 Porottoz events + UTM attribution on `/app/dashboard/porottoz.html` (`<de-gauge>`, `<de-line-chart>`, Campaign Attribution Table). |
| **2026-12-30** | **Hosting & Drive** | Excluded `**/doc/**` from Firebase Hosting; deployed Porottoz + Dashboard live; uploaded Day 1 Launch Kit Google Doc + assets to Google Drive (`Projects / Porottoz`). |
| **2026-12-30** | **Instagram (`POST-01`)** | **Published `POST-01` live on personal Instagram profile** with tracked bio link & Instagram Insights active. |
| **2026-12-30** | **Instagram (`POST-02`)** | **Published `POST-02` (3 Interactive Stories + Poll & Link Sticker)** and pinned to `Porottoz` Highlight on personal Instagram profile. |
| **2026-12-30** | **Organization** | Consolidated all marketing docs into `doc/marketing/`, created `doc/marketing/linkedin/` + `LI-POST-01` brief, and established this master tracker. |
