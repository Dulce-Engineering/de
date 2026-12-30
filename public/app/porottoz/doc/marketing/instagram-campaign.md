# Porottoz — Instagram Promotion & Content Plan

| Document Attribute | Specification |
| :---- | :---- |
| **Product** | Porottoz (`https://dulceeng.com.au/app/porottoz/`) |
| **Channel** | Instagram (Reels, 4:5 Carousels, Interactive Stories) |
| **Primary Goal** | Drive real mobile trials (`budget_created` in GA4) & gather user feedback (`<de-feedback>`) |
| **Live Schedule & Tracker** | [doc/marketing/instagram/schedule.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/instagram/schedule.md) · [Master Tracker](file:///c:/projects/company/public/app/porottoz/doc/marketing/marketing-tracker.md) |
| **Date** | December 29, 2026 |

---

## 1. Goals, Links & Attribution Tracking

Never measure Instagram promotion by likes alone. Use UTM-tagged links paired with the anonymous GA4 events already wired in [page/index.js](file:///c:/projects/company/public/app/porottoz/page/index.js):

| Placement | Tracked URL |
| :--- | :--- |
| **Instagram Bio Link** | `https://dulceeng.com.au/app/porottoz/?utm_source=instagram&utm_medium=bio&utm_campaign=launch` |
| **Reels / Boosted Ad CTA** | `https://dulceeng.com.au/app/porottoz/?utm_source=instagram&utm_medium=reel&utm_campaign=daily-allowance` |
| **Stories Link Sticker** | `https://dulceeng.com.au/app/porottoz/?utm_source=instagram&utm_medium=story&utm_campaign=launch` |

### Key Performance Indicators (KPIs)
* **Top of Funnel:** Link clicks / profile visits / 3-second Reel hold rate.
* **Activation (GA4):** `budget_created` count and `budget_created / sessions` conversion rate.
* **Retention / Engagement (GA4):** `purchase_logged` and `income_logged` events.
* **Product Signal (`app/dashboard`):** `feedback_submitted` entries collected via `<de-feedback app="porottoz">` and reviewed at `/app/dashboard/`.

---

## 2. Four Ready-to-Produce Creative Concepts

### Concept 1: 15-Second Product Demo Reel *(Best for Paid Boost & Discovery)*
* **Format:** `1080 × 1920` vertical Reel (fast cuts, upbeat acoustic/playful audio).
* **Storyboard:**
  * **0–3s (Hook):** Text overlay: *"How much can you ACTUALLY spend today?"* over a live screen recording of Porottoz's spinning header and `➕` tap.
  * **3–7s (Setup):** Enter Title: `Next Payday`, Target Date: `+10 days`, Balance: `$600`, Reserve: `$150` (caption: *"Lock away bills in Reserve"*).
  * **7–11s (Payoff):** Budget card appears—big green dial lands on **`$45.00 / day`** with live countdown timer ticking.
  * **11–13s (Live Update):** Tap `💸`, enter `$12.50` coffee/lunch → daily allowance recalculates instantly.
  * **13–15s (CTA):** End card: *"100% Free • Zero Login • Works Offline"* + `dulceeng.com.au/app/porottoz` + *"Link in bio"*.

### Concept 2: 5-Slide Educational Carousel *(Best for Saves & Shares)*
* **Format:** `1080 × 1350` (4:5 portrait) using the pastel radial gradient + frosted white cards.
* **Slides:**
  1. **Slide 1 (Hook):** *"Why you run out of money 4 days before payday"* + circular gauge visual + `Swipe →`.
  2. **Slide 2 (The Problem):** *"Your bank balance lies."* It mixes rent/bills with spending cash and ignores how many days are left.
  3. **Slide 3 (The Formula):** `(Balance − Bills Reserve) ÷ Days Left (incl. last day) = Today's Safe Spend`.
  4. **Slide 4 (The Reward):** *"Skip spending today → watch tomorrow's allowance grow automatically."* Zoomed screenshot of the Porottoz dial.
  5. **Slide 5 (CTA):** *"Try Porottoz free in your browser — no login, no bank password, works offline."* + Link in bio + *"Tap 💬 inside to suggest features!"*

### Concept 3: Privacy & Simplicity Comparison Post *(Carousel or 10s Reel)*
* **Angle:** Contrast bloated subscription budget apps vs. Porottoz.
* **Left Column ("Typical Budget Apps"):** `$15/month subscription` • `Hand over bank login` • `42 spending categories` • `Requires account`.
* **Right Column ("Porottoz"):** `100% Free` • `Zero login & offline` • `Just 1 daily spending number` • `Takes 10 seconds`.

### Concept 4: Interactive Stories Sequence *(Feedback & Early Adopter Magnet)*
* **Story 1 (Poll Sticker):** *"Quick check: do you know how much you can safely spend today before payday?"* → `[Yes, exact $]` / `[Honestly, no idea]`
* **Story 2 (Demo Clip):** 8-second clip of Porottoz calculating `$45/day` from `$600` balance + `$150` bills reserve.
* **Story 3 (Question / Poll + Link Sticker):** *"Building this free zero-login budget app — which feature should I add next?"* → Poll: `[Backup Export]` / `[Purchase History]` / `[Auto Payday Reset]` + Link Sticker: **Try Porottoz Free**.

---

## 3. Asset & Screen-Recording Shot List

Capture these clean assets once (reusable across all posts and future ads):

* [ ] **Clean Mobile Recording 1 (Create Budget):** Portrait `1080×1920` screen recording creating *"Next Payday"* (`$600` balance, `$150` reserve, 10 days out).
* [ ] **Clean Mobile Recording 2 (Log Purchase & Income):** Tapping `💸` (`$12.50`) and `💰` (`$50`) showing instant recalculation.
* [ ] **Clean Mobile Recording 3 (Multi-Budget View):** Scrolling two budgets side-by-side (*"Next Payday"* + *"Weekend Trip"*).
* [ ] **High-Res Transparent Exports:** `P🪙r🪙tt🪙z` wordmark PNG, clean circular gauge crop, and countdown dial crop.
* [ ] **Updated OG / Share Image Check:** Verify `screenshot-landscape.png` displays the latest `v1.1` UI cleanly when shared via Instagram DM.

---

## 4. Ready-to-Use Caption Templates & Hashtags

### Caption A (Demo Reel)
> Most budgeting apps ask for your bank login, a credit card, and 20 spending categories.
>
> **Porottoz** gives you just ONE number: how much you can safely spend today until your next payday (after locking away your bills in Reserve).
>
> And the best part? If you don't spend today, your daily allowance grows tomorrow.
>
> ✅ 100% Free
> ✅ Zero login or bank linking
> ✅ Works offline right from your browser
>
> Try it in 10 seconds via the link in bio — and tap 💬 inside the app to tell me what feature to build next!

### Caption B (Privacy Comparison)
> Hot take: a budgeting app shouldn't cost $15/month or ask for your banking password.
>
> Meet **Porottoz** — a free, local-first daily spending allowance calculator. Enter your balance, set aside bills in Reserve, pick your target date, and instantly see your daily budget.
>
> Everything stays privately on your device. Try it free via the link in bio!

### Rotating Hashtag Sets *(pick 5–8 per post, avoid spammy 30-tag blocks)*
* **Core:** `#budgetingapp #dailybudget #paydaybudget #personalfinance #moneyhabits`
* **Indie / Privacy:** `#indiedev #privacyfirst #freeapp #budgetingtips #moneymanagement`
* **Seasonal / Trip:** `#travelbudget #holidaybudget #savingmoney #budgetplanner`

---

## 5. Lightweight 2-Week Launch & Testing Plan

* **Pre-Launch (Day 0):**
  * Update Instagram bio with one-line positioning + UTM bio link.
  * Verify `/app/dashboard/` is receiving test `<de-feedback>` entries and GA4 Realtime shows `budget_created`.
* **Week 1 (Organic Validation):**
  * Day 1: Publish **Concept 1 (15s Demo Reel)** + Stories sequence (**Concept 4**).
  * Day 3: Publish **Concept 2 (5-Slide Carousel)**.
  * Day 5: Publish **Concept 3 (Privacy Comparison)**.
  * Review GA4 (`budget_created` by `utm_medium`) + `/app/dashboard/` feedback inbox.
* **Week 2 (Small Paid Test — Optional):**
  * Put a small test budget (e.g., `$5–$10/day` for 5 days) behind whichever Week 1 post drove the highest **profile visits / link clicks / saves**.
  * Target broad mobile users (`18–40`, Australia / English-speaking) interested in personal finance, budgeting, or saving money.
  * Turn winning feedback from `/app/dashboard/` into your next Reel (*"You asked for [Feature] — so I built it!"*).
