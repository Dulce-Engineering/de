# Porottoz — Instagram Content Roadmap & Deployment Tracker

> **Master Marketing Hub:** [marketing-tracker.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/marketing-tracker.md)

| Document Attribute | Specification |
| :---- | :---- |
| **Product** | Porottoz (`https://dulceeng.com.au/app/porottoz/`) |
| **Mascot** | Carina ([mascot-guide.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/mascot-guide.md)) |
| **Strategy & Brand Docs** | [marketing-brief.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/marketing-brief.md) · [brand-guide.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/brand-guide.md) · [instagram-campaign.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram-campaign.md) |
| **Status Legend** | `Planned` → `Brief Ready` → `Assets In Progress` → `In Review` → `Ready to Post` → `Scheduled` → `Published` → `Boosted` |
| **Last Updated** | December 30, 2026 |

---

## 1. Pre-Launch Setup Checklist (Personal Account Launch)

Complete these items before publishing **Post 01**:

- [x] **Profile Avatar:** Keep personal avatar *(saved [profile-avatar.jpg](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/assets/profile-avatar.jpg) for future dedicated account if needed)*
- [x] **Instagram Bio Link:** Add a bio link titled `Porottoz — Free Daily Budget App` pointing to `https://dulceeng.com.au/app/porottoz/?utm_source=instagram&utm_medium=bio&utm_campaign=launch` *(Instagram supports up to 5 bio links — no need to rewrite your personal bio)*
- [x] **Instagram Insights *(optional)*:** Active (`View insights` visible on live post)
- [x] **Live Deploy Check:** Deploy latest `public/app/porottoz` and `dashboard` Cloud Function so Instagram visitors hit the updated landing CTA, first-party analytics, and `<de-feedback>`
- [x] **Analytics Check:** Confirm `/app/dashboard/porottoz.html` logs `page_view`, `demo_budget_created`, and UTM attribution on mobile (first-party Firestore analytics — GA4 removed)
- [x] **Feedback Check:** Confirm `<de-feedback app="porottoz">` submissions appear in `/app/dashboard/`
- [ ] **DM Link Preview Check:** Send `https://dulceeng.com.au/app/porottoz/` in a test DM and confirm `og:image` renders cleanly

---

## 2. Master Post Roadmap & Deployment Status

Posts are listed in **build and publish order** across a focused 2-week launch sprint:

| Order | Post ID | Title / Angle | Format | Carina Outfit | Target Publish | Build Status | Deploy Status | Post Spec |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `POST-01` | Why You Run Out of Money 4 Days Before Payday | `3:4` / `4:5` Carousel (5 slides) | Blush Skirt Suit | **Week 1 — Day 1** *(Launch)* | `Published` | `Deployed (2026-12-30)` | [post-01-payday-carousel.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/post-01-payday-carousel.md) |
| **2** | `POST-02` | Launch Day Poll, Quick Demo & Link Sticker | `9:16` Stories (3 frames) | Casual Mint Collar | **Week 1 — Day 1** *(+1 hr after Post 01)* | `Published` | `Deployed (2026-12-30)` | [post-02-launch-stories.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/post-02-launch-stories.md) |
| **3** | `POST-03` | How Much Can You *Actually* Spend Today? (15s Demo) | `9:16` Reel (15 sec) | Casual Mint Collar | **Week 1 — Day 3** | `Planned` | `Not Deployed` | `post-03-demo-reel.md` *(TBD)* |
| **4** | `POST-04` | Typical Budget Apps vs. Porottoz (Privacy Comparison) | `4:5` Carousel (4 slides) | Slate-Blue Trouser Suit | **Week 1 — Day 5** | `Planned` | `Not Deployed` | `post-04-privacy-comparison.md` *(TBD)* |
| **5** | `POST-05` | Skip Spending Today → Spend More Tomorrow | `4:5` Mini Carousel (3 slides) | Casual Mint Collar | **Week 2 — Day 8** | `Planned` | `Not Deployed` | `post-05-skip-today.md` *(TBD)* |
| **6** | `POST-06` | Holiday & Weekend Trip Daily Budget Hack | `4:5` Carousel (4 slides) | Casual Mint Collar | **Week 2 — Day 10** | `Planned` | `Not Deployed` | `post-06-trip-budget.md` *(TBD)* |
| **7** | `POST-07` | You Asked, We're Listening (Feedback & Boost Winner) | `9:16` Stories + Reel | Blush Skirt Suit | **Week 2 — Day 13** | `Planned` | `Not Deployed` | `post-07-community-recap.md` *(TBD)* |

---

## 3. Master Build & Deployment Checklist

Track overall campaign progress at a glance:

### Phase 1 — Launch Kickoff (Week 1, Day 1)
- [x] **POST-01** — [Why You Run Out of Money 4 Days Before Payday](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/post-01-payday-carousel.md)
  - [x] Creative brief & 5-slide copy finalized
  - [x] Generate 5 carousel slides (`doc/marketing/instagram/assets/post-01/slide-01.jpg` … `slide-05.jpg`)
  - [x] Visual QA & user sign-off
  - [x] Published on Instagram Feed (Date: `2026-12-30`)
- [x] **POST-02** — [Launch Day Interactive Stories](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/post-02-launch-stories.md) (3 frames + Poll + Link Sticker)
  - [x] Write detailed brief (`post-02-launch-stories.md`)
  - [x] Create 3 Story frames (`doc/marketing/instagram/assets/post-02/story-01.jpg` … `story-03.jpg`)
  - [x] Visual QA & user sign-off
  - [x] Published on Instagram Stories & pinned to Highlight (Date: `2026-12-30`)

### Phase 2 — Reach & Differentiation (Week 1, Days 3–5)
- [ ] **POST-03** — 15-Second Product Demo Reel
  - [ ] Write detailed brief (`post-03-demo-reel.md`)
  - [ ] Record clean mobile screen capture (`1080 × 1920`) + generate Carina hook/CTA frames
  - [ ] Assemble 15s vertical video + captions
  - [ ] Published on Instagram Reels (Date: `____-__-__`)
- [ ] **POST-04** — Privacy & Simplicity Comparison Carousel
  - [ ] Write detailed brief (`post-04-privacy-comparison.md`)
  - [ ] Generate 4 comparison slides featuring Business Suit Carina
  - [ ] Published on Instagram Feed (Date: `____-__-__`)

### Phase 3 — Engagement, Seasonal Use Case & Paid Boost Test (Week 2, Days 8–13)
- [ ] **POST-05** — *"Skip Today → Spend More Tomorrow"* Mini Carousel
  - [ ] Write detailed brief (`post-05-skip-today.md`)
  - [ ] Generate 3 slides + publish (Date: `____-__-__`)
- [ ] **POST-06** — Holiday / Weekend Trip Budget Carousel
  - [ ] Write detailed brief (`post-06-trip-budget.md`)
  - [ ] Generate 4 slides + publish (Date: `____-__-__`)
- [ ] **Paid Boost Decision (Day 10):** Pick top organic performer from Week 1 (`POST-01`, `POST-03`, or `POST-04`) and optionally run a small `$5–$10/day` 5-day test
- [ ] **POST-07** — Community Feedback Recap Stories/Reel
  - [ ] Review `/app/dashboard/` feedback inbox & top feature votes
  - [ ] Write brief, generate visuals, and publish (Date: `____-__-__`)

---

## 4. Deployment & Results Log

Fill in 48–72 hours after each post goes live to see what actually drives trials:

| Post ID | Published Date | IG Reach | Saves / Shares | Profile Visits / Clicks | GA4 `budget_created` | Feedback Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `POST-01` | 2026-12-30 | — | — | — | — | — |
| `POST-02` | 2026-12-30 | — | — | — | — | — |
| `POST-03` | — | — | — | — | — | — |
| `POST-04` | — | — | — | — | — | — |
| `POST-05` | — | — | — | — | — | — |
| `POST-06` | — | — | — | — | — | — |
| `POST-07` | — | — | — | — | — | — |

### Where to Pull These Numbers
* **IG Reach / Saves / Shares / Profile Visits:** Open the post → **View Insights** (requires free Instagram *Professional* account). For Stories, check *Professional Dashboard → Insights → Content you shared* for **Link Sticker Taps**.
* **Porottoz Visits, Budgets & Conversion %:** Open `/app/dashboard/porottoz.html`, unlock with your admin key, and read the **Campaign & Post Attribution** table directly (filtered by `instagram` / `post-01`, `post-02`, etc.) — first-party, real-time, and ad-blocker proof.
* **Feedback Notes:** Open `/app/dashboard/` and filter by **`porottoz`**.
