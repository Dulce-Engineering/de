# TempusToi — Master Marketing Tracker & Action Queue

> **How to use this document:** This is the single source of truth for all TempusToi marketing across every channel. Anytime you want to continue marketing TempusToi, ask: *"Review `public/app/tempustoi/doc/marketing/marketing-tracker.md` and tell me what needs to be done next."*

| Attribute | Value |
| :---- | :---- |
| **Product** | TempusToi (`https://dulceeng.com.au/app/tempustoi/`) |
| **Owner** | Dulce Engineering Pty. Ltd. (Personal Founder Launch) |
| **Mascot** | Carina — Victorian Steampunk Edition *(shared Dulce Engineering mascot)* |
| **Live Analytics Dashboard** | `https://dulceeng.com.au/app/dashboard/tempustoi.html` *(first-party, zero-cookie)* |
| **Live Feedback Inbox** | `https://dulceeng.com.au/app/dashboard/` *(filter by `tempustoi`)* |
| **Google Drive Launch Folder** | `Projects / TempusToi` *(create & sync when Day-1 visuals are approved)* |
| **Last Reviewed** | **2027-01-01** |

---

## 1. AI Review Protocol (Run on Every Check-In)

When asked to review this document and determine next steps:
1. Check **Section 2 (Active & Upcoming Tasks)** for the highest-priority unchecked items due now or next.
2. Check if any published post is past **48–72 hours** without metrics logged — prompt to check `/app/dashboard/tempustoi.html`, `/app/dashboard/` feedback, and Instagram/LinkedIn insights.
3. Recommend the **top 1–3 concrete actions** to execute in the current session, then update this tracker & the channel schedule once done.

---

## 2. Active & Upcoming Marketing Queue *(In Priority Order)*

### Immediate — Pre-Launch Sign-Off, Final Story Frame & Live Deploy
- [ ] **Deploy Updated TempusToi + Dashboard Live:** Push updated `public/app/tempustoi` (cleaned SEO/OG tags + zero-GA4 first-party analytics), `public/app/dashboard` (`tempustoi.html`), `public/sitemap.xml`, and `dashboard` Cloud Function (`Analytics.js`).
- [ ] **Verify Live Analytics & DM Preview:**
  - Open `https://dulceeng.com.au/app/tempustoi/?utm_source=test&utm_medium=check&utm_campaign=qa` → tap `View Live Demo` → confirm events appear on `/app/dashboard/tempustoi.html`.
  - Send `https://dulceeng.com.au/app/tempustoi/` in a test DM and confirm `screenshot-1.png` preview card renders cleanly.
- [x] **Generate Final Story Frame (`story-03.jpg`):** Generated & QA-verified [story-03.jpg](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/assets/post-02/story-03.jpg) (Direct Link Sticker CTA) to complete `POST-02` (3/3 frames ready — 2027-01-01).

### Next Up — Week 1 Launch Kit (Instagram + LinkedIn)
- [ ] **IG / `POST-01` — Review & Publish 5-Slide Launch Carousel** *(5/5 slides built — In Review)*
  - Review `slide-01.jpg`–`slide-05.jpg`, add TempusToi bio link to personal Instagram profile, publish live.
  - Spec: [instagram/post-01-deadline-carousel.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/post-01-deadline-carousel.md)
- [ ] **IG / `POST-02` — Review & Publish 3-Frame Launch Stories** *(3/3 frames built — In Review)*
  - Review `story-01.jpg`–`story-03.jpg`, upload with Poll Sticker + tracked Link Sticker, pin to `TempusToi` Highlight.
  - Spec: [instagram/post-02-launch-stories.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/post-02-launch-stories.md)
- [ ] **LinkedIn / `LI-POST-01` — Review & Publish 5-Page PDF Carousel** *(PDF Ready — In Review)*
  - Upload [tempustoi-countdown-carousel.pdf](file:///c:/projects/company/public/app/tempustoi/doc/marketing/linkedin/assets/li-post-01/tempustoi-countdown-carousel.pdf) + copy to Google Drive (`Projects / TempusToi`), publish on personal LinkedIn profile (Tue–Thu morning) with tracked First Comment link.
  - Spec: [linkedin/li-post-01-countdown-pdf.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/linkedin/li-post-01-countdown-pdf.md)
- [ ] **Metrics Check #1 (48–72 hrs after `POST-01`):**
  - Log `POST-01` & `POST-02` Reach, Saves, Shares, `/app/dashboard/tempustoi.html` visits/activations, and `/app/dashboard/` feedback into [instagram/schedule.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/schedule.md).

### Week 1 Wrap & Week 2 Expansion
- [ ] **IG / `POST-03` — 15-Second Live Dials Product Demo Reel** *(Target: Day 3)*
  - Write `instagram/post-03-demo-reel.md`, capture clean mobile screen recording (`View Live Demo` → spinning dials → `.ics` export), add Steampunk Carina hook/CTA frames, publish.
- [ ] **IG / `POST-04` — Cloud Calendar Apps vs. TempusToi Comparison Carousel** *(Target: Day 5 — Chronometer Inventor Carina)*
  - Generate `carina-inventor-sheet.jpg` and 4 comparison slides contrasting `$10/mo` cloud trackers vs. TempusToi (`100% Free • Zero Login • Local-First • .ics Export`).
- [ ] **LinkedIn / `LI-POST-02` — "RFC 5545 `.ics` Revision Sync & OS File Handling in Pure Vanilla JS"** *(Target: Week 2)*
- [ ] **IG / `POST-05` — 25-Minute Focus Sprint + Built-In Tasks Mini Carousel** *(Target: Day 8)*
- [ ] **IG / `POST-06` — Recurring Rhythms Without the Clutter Carousel** *(Target: Day 10)*
- [ ] **Paid Boost Review (Day 10):** Evaluate top organic Week-1 performer (`POST-01`, `POST-03`, or `POST-04`) and decide whether to test a small `$5–$10/day` 5-day boost.
- [ ] **IG / `POST-07` — Community Feedback Recap** *(Target: Day 13)*
- [ ] **LinkedIn / `LI-POST-03` — "One Cat, Two PWAs: Shared Zero-Cookie Analytics & Mascot Branding"** *(Target: Week 3)*

### App Store & Web Directory Listings *(Free / $0 — Excludes Android & Apple Store)*
- [ ] **Prepare Store & Directory Submission Kit + PWABuilder Audit:**
  - Audit `public/app/tempustoi/manifest.json` on [pwabuilder.com](https://www.pwabuilder.com) (192/512/maskable icons, `screenshots`, `categories`, `description`).
  - Assemble reusable submission kit: 50-char tagline, 1-sentence & 1-paragraph descriptions, 512×512 icon, 3–5 clean screenshots, and zero-data privacy summary.
- [ ] **Microsoft Store (Windows PWA — $0):** Generate `.msixbundle` via PWABuilder and publish through Microsoft Partner Center (Firebase Hosting updates roll out automatically).
- [ ] **Evergreen "Alternative To" Directories (Free SEO):**
  - Submit to **AlternativeTo** (`alternativeto.net`) positioned as a free, zero-login, local-first web alternative to Structured, Tiimo, TickTick, and Things 3.
  - Submit to **SaaSHub** (`saashub.com`) and **Alternative.me** (`alternative.me`).
- [ ] **Indie Directories (Free Launch Queues):** Submit to **Uneed** (`uneed.best`), **Microlaunch**, and **BetaList**.

### Backlog / Future Growth Channels
- [ ] **Product Hunt / Indie Hackers / Hacker News ("Show HN") Launch:** Once Week 1–2 feedback from `/app/dashboard/` is incorporated.
- [ ] **Reddit Organic Shares** (`r/productivity`, `r/steampunk`, `r/SideProject`, `r/webdev`, `r/selfhosted` — obeying each sub's self-promo rules).
- [ ] **Native Web Share API Button:** Add a quick `Share TempusToi` action inside `#menu_panel` and a post-export Google Calendar import link.

---

## 3. Recurring Weekly Marketing Routine

Run once per week to keep momentum without burning out:
- [ ] Open `/app/dashboard/tempustoi.html` — check 7d/14d **Page Views** and **Campaign & Post Attribution** (`instagram` vs `linkedin` vs `direct`).
- [ ] Open `/app/dashboard/` — triage new `tempustoi` feedback (`new` → `reviewed` / `planned` / `done`) and turn popular requests into future content (*"You asked for X — so I built it"*).
- [ ] Update published post results tables in [instagram/schedule.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/schedule.md) and [linkedin/schedule.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/linkedin/schedule.md).
- [ ] Pick & produce the next scheduled post from Section 2.

---

## 4. Marketing Asset & Document Hub

| Category | Document / Folder | Purpose |
| :--- | :--- | :--- |
| **Core Strategy** | [marketing-brief.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/marketing-brief.md) | Positioning, personas, messaging pillars, scroll-stopping hooks, objection rebuttals |
| **Visual Identity** | [brand-guide.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/brand-guide.md) | Locked Steampunk colours (`#0B3F30` / `#E39828` / `#EA572A` / `#EBD5B8`), typography (`Rye` / `Roboto Slab`), safe zones |
| **Mascot Bible** | [mascot-guide.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/mascot-guide.md) | Steampunk Carina continuity specs, Timekeeper & Inventor wardrobes, canonical AI prompts |
| **SEO & Landing** | [seo.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/seo.md) | SEO audit, canonical URL, `WebApplication` + `FAQPage` schema, OG/Twitter tags |
| **Instagram Plan** | [instagram-campaign.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram-campaign.md) | High-level IG concepts, UTM links, caption templates, rotating hashtag sets |
| **Instagram Tracker** | [instagram/schedule.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/schedule.md) | Ordered IG posts (`POST-01`–`POST-07`), build/deploy status, results log |
| **LinkedIn Tracker** | [linkedin/schedule.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/linkedin/schedule.md) | Ordered LinkedIn posts (`LI-POST-01`–`LI-POST-03`), posting rules, results log |
| **Product Docs** | [../features.md](file:///c:/projects/company/public/app/tempustoi/doc/features.md) · [../design-brief.md](file:///c:/projects/company/public/app/tempustoi/doc/design-brief.md) · [../roadmap.md](file:///c:/projects/company/public/app/tempustoi/doc/roadmap.md) | Live feature catalog, 1895 design specification, and future engineering roadmap |

---

## 5. Completed Marketing Milestones

| Date | Channel / Area | Milestone Completed |
| :--- | :--- | :--- |
| **2026-12-30** | **Strategy & Brand** | Created full TempusToi marketing hub under `doc/marketing/`: Marketing Brief, Victorian Steampunk Brand Guide, Steampunk Carina Mascot Bible (unifying Dulce Engineering's mascot with Porottoz), Instagram Campaign Plan, LinkedIn Plan, Day-1 briefs (`POST-01`, `POST-02`, `LI-POST-01`), and this Master Tracker. |
| **2026-12-30** | **SEO & Landing** | Audited and cleaned up `public/app/tempustoi/index.html`: keyword-optimized `<title>`, canonical URL (`https://dulceeng.com.au/app/tempustoi/`), fixed `og:image` (`screenshot-1.png`), Twitter Card & mobile PWA meta tags, unified `WebApplication` + `FAQPage` JSON-LD (removed duplicate `Website` block), and updated `public/sitemap.xml`. |
| **2026-12-30** | **Analytics** | Removed Google Analytics (GA4) from TempusToi completely; wired zero-cookie first-party Firestore analytics capturing all TempusToi activation & retention events + UTM attribution on `/app/dashboard/tempustoi.html`. |
| **2026-12-30** | **Mascot & Day-1 Visuals** | Generated Steampunk Carina reference sheets (`carina-steampunk-sheet.jpg`, `carina-inventor-sheet.jpg`), `1:1` profile avatar (`profile-avatar.jpg`), all 5 `POST-01` Instagram carousel slides (`slide-01.jpg`–`slide-05.jpg`), LinkedIn `LI-POST-01` Slide 5 + 5-page PDF (`tempustoi-countdown-carousel.pdf`), and `POST-02` Story Frames 1–2 (`story-01.jpg`, `story-02.jpg`). |
| **2027-01-01** | **Instagram (`POST-02`)** | Generated & verified final Story Frame 3 ([story-03.jpg](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/assets/post-02/story-03.jpg)) — all 3 `POST-02` launch Story frames are now ready for sign-off and publishing. |
