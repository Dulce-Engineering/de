# TempusToi — Instagram Content Roadmap & Deployment Tracker

> **Master Marketing Hub:** [marketing-tracker.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/marketing-tracker.md)

| Document Attribute | Specification |
| :---- | :---- |
| **Product** | TempusToi (`https://dulceeng.com.au/app/tempustoi/`) |
| **Mascot** | Carina — Victorian Steampunk Edition ([mascot-guide.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/mascot-guide.md)) |
| **Strategy & Brand Docs** | [marketing-brief.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/marketing-brief.md) · [brand-guide.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/brand-guide.md) · [instagram-campaign.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram-campaign.md) |
| **Status Legend** | `Planned` → `Brief Ready` → `Assets In Progress` → `In Review` → `Ready to Post` → `Scheduled` → `Published` → `Boosted` |
| **Last Updated** | December 30, 2026 |

---

## 1. Pre-Launch Setup Checklist (Personal Account Launch)

Complete these items before publishing **Post 01**:

- [x] **Steampunk Carina Master Sheet:** Generated [carina-steampunk-sheet.jpg](file:///c:/projects/company/public/app/tempustoi/doc/marketing/assets/carina-steampunk-sheet.jpg) & [carina-inventor-sheet.jpg](file:///c:/projects/company/public/app/tempustoi/doc/marketing/assets/carina-inventor-sheet.jpg) *(plus `1:1` [profile-avatar.jpg](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/assets/profile-avatar.jpg))* — pending final user sign-off
- [ ] **Instagram Bio Link:** Add a bio link titled `TempusToi — Free Countdown Timers` pointing to `https://dulceeng.com.au/app/tempustoi/?utm_source=instagram&utm_medium=bio&utm_campaign=launch` *(Instagram supports up to 5 bio links — sits cleanly alongside Porottoz)*
- [ ] **Live Deploy Check:** Deploy updated `public/app/tempustoi`, `public/app/dashboard`, and `dashboard` Cloud Function so visitors hit cleaned SEO/OG tags, zero-GA4 first-party analytics, and `<de-feedback app="tempustoi">`
- [ ] **Analytics Check:** Confirm `/app/dashboard/tempustoi.html` logs `page_view`, `demo_timers_loaded`, `timer_created`, and UTM attribution on mobile
- [ ] **Feedback Check:** Confirm `<de-feedback app="tempustoi">` submissions appear in `/app/dashboard/` filtered by `tempustoi`
- [ ] **DM Link Preview Check:** Send `https://dulceeng.com.au/app/tempustoi/` in a test DM and confirm `og:image` (`screenshot-1.png`) renders cleanly

---

## 2. Master Post Roadmap & Deployment Status

Posts are listed in **build and publish order** across a focused 2-week launch sprint:

| Order | Post ID | Title / Angle | Format | Carina Outfit | Target Publish | Build Status | Deploy Status | Post Spec |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `POST-01` | Why Deadlines Sneak Up on You (Even When They're in Your Calendar) | `3:4` / `4:5` Carousel (5 slides) | Victorian Timekeeper | **Week 1 — Day 1** *(Launch)* | `In Review` | `Not Deployed` | [post-01-deadline-carousel.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/post-01-deadline-carousel.md) |
| **2** | `POST-02` | Launch Day Poll, Live Dials Demo & Link Sticker | `9:16` Stories (3 frames) | Victorian Timekeeper | **Week 1 — Day 1** *(+1 hr after Post 01)* | `Assets In Progress` *(2/3 ready)* | `Not Deployed` | [post-02-launch-stories.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/post-02-launch-stories.md) |
| **3** | `POST-03` | Watch Time Move — 15s Mechanical Dial Demo | `9:16` Reel (15 sec) | Victorian Timekeeper | **Week 1 — Day 3** | `Planned` | `Not Deployed` | `post-03-demo-reel.md` *(TBD)* |
| **4** | `POST-04` | Cloud Calendar Apps vs. TempusToi (Privacy & `.ics` Portability) | `4:5` Carousel (4 slides) | Chronometer Inventor | **Week 1 — Day 5** | `Planned` | `Not Deployed` | `post-04-privacy-ics-comparison.md` *(TBD)* |
| **5** | `POST-05` | 25-Minute Focus Sprint + Built-In Tasks (Zero-Login Timeboxing) | `4:5` Mini Carousel (3 slides) | Victorian Timekeeper | **Week 2 — Day 8** | `Planned` | `Not Deployed` | `post-05-focus-sprint.md` *(TBD)* |
| **6** | `POST-06` | Recurring Rhythms Without the Clutter (Weekly Habits, Bills & Milestones) | `4:5` Carousel (4 slides) | Victorian Timekeeper | **Week 2 — Day 10** | `Planned` | `Not Deployed` | `post-06-recurring-rhythms.md` *(TBD)* |
| **7** | `POST-07` | You Asked, We're Listening (Community Feedback & Boost Winner) | `9:16` Stories + Reel | Chronometer Inventor | **Week 2 — Day 13** | `Planned` | `Not Deployed` | `post-07-community-recap.md` *(TBD)* |

---

## 3. Master Build & Deployment Checklist

### Phase 0 — Character Sheet Foundation
- [x] Generate **Victorian Timekeeper Carina** ([carina-steampunk-sheet.jpg](file:///c:/projects/company/public/app/tempustoi/doc/marketing/assets/carina-steampunk-sheet.jpg)) & **Chronometer Inventor Carina** ([carina-inventor-sheet.jpg](file:///c:/projects/company/public/app/tempustoi/doc/marketing/assets/carina-inventor-sheet.jpg))
- [x] Generate `1:1` Steampunk Carina profile avatar ([profile-avatar.jpg](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/assets/profile-avatar.jpg))

### Phase 1 — Launch Kickoff (Week 1, Day 1)
- [ ] **POST-01** — [Why Deadlines Sneak Up on You](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/post-01-deadline-carousel.md)
  - [x] Creative brief & 5-slide copy finalized
  - [x] Generate 5 carousel slides (`doc/marketing/instagram/assets/post-01/slide-01.jpg` … `slide-05.jpg`)
  - [ ] Visual QA & user sign-off
  - [ ] Published on Instagram Feed (Date: `____-__-__`)
- [ ] **POST-02** — [Launch Day Interactive Stories](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/post-02-launch-stories.md) (3 frames + Poll + Link Sticker)
  - [x] Creative brief & 3-frame copy finalized
  - [ ] Generate 3 Story frames (`story-01.jpg` & `story-02.jpg` done; `story-03.jpg` queued after image quota reset)
  - [ ] Visual QA & user sign-off
  - [ ] Published on Instagram Stories + pinned to `TempusToi` Highlight (Date: `____-__-__`)

### Phase 2 — Reach & Differentiation (Week 1, Days 3–5)
- [ ] **POST-03** — 15-Second Live Dials Product Demo Reel
  - [ ] Write detailed brief (`post-03-demo-reel.md`)
  - [ ] Record clean mobile screen capture (`1080 × 1920`) + generate Steampunk Carina hook/CTA frames
  - [ ] Assemble 15s vertical video + captions & publish (Date: `____-__-__`)
- [ ] **POST-04** — Privacy & `.ics` Portability Comparison Carousel
  - [ ] Generate Chronometer Inventor Carina sheet (`doc/marketing/assets/carina-inventor-sheet.jpg`)
  - [ ] Write detailed brief (`post-04-privacy-ics-comparison.md`) + generate 4 slides
  - [ ] Published on Instagram Feed (Date: `____-__-__`)

### Phase 3 — Engagement, Workflows & Paid Boost Review (Week 2, Days 8–13)
- [ ] **POST-05** — *25-Minute Focus Sprint + Tasks* Mini Carousel (Date: `____-__-__`)
- [ ] **POST-06** — *Recurring Rhythms Without the Clutter* Carousel (Date: `____-__-__`)
- [ ] **Paid Boost Decision (Day 10):** Pick top organic Week-1 performer (`POST-01`, `POST-03`, or `POST-04`) and decide whether to test a small `$5–$10/day` 5-day boost
- [ ] **POST-07** — Community Feedback Recap Stories/Reel (Date: `____-__-__`)

---

## 4. Deployment & Results Log

Fill in 48–72 hours after each post goes live to see what actually drives trials:

| Post ID | Published Date | IG Reach | Saves / Shares | Profile Visits / Clicks | Dashboard Visits | Demos / Timers / Tasks | Feedback Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `POST-01` | — | — | — | — | — | — | — |
| `POST-02` | — | — | — | — | — | — | — |
| `POST-03` | — | — | — | — | — | — | — |
| `POST-04` | — | — | — | — | — | — | — |
| `POST-05` | — | — | — | — | — | — | — |
| `POST-06` | — | — | — | — | — | — | — |
| `POST-07` | — | — | — | — | — | — | — |

### Where to Pull These Numbers
* **IG Reach / Saves / Shares / Profile Visits:** Open the post → **View Insights**. For Stories, check *Professional Dashboard → Insights → Content you shared* for **Link Sticker Taps**.
* **TempusToi Visits, Demos, Timers, Tasks & Conversion %:** Open `/app/dashboard/tempustoi.html`, unlock with your admin key, and read the **Campaign & Post Attribution** table directly (filtered by `instagram` / `post-01`, `post-02`, etc.) — first-party, real-time, zero-cookie, and ad-blocker proof.
* **Feedback Notes:** Open `/app/dashboard/` and filter by **`tempustoi`**.
