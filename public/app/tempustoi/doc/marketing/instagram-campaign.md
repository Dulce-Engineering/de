# TempusToi — Instagram Promotion & Content Plan

| Document Attribute | Specification |
| :---- | :---- |
| **Product** | TempusToi (`https://dulceeng.com.au/app/tempustoi/`) |
| **Channel** | Instagram (4:5 Carousels, Interactive Stories, 9:16 Reels) |
| **Primary Goal** | Drive real mobile trials (`demo_timers_loaded`, `timer_created`, `task_created` on `/app/dashboard/tempustoi.html`) & gather user feedback (`<de-feedback>`) |
| **Live Schedule & Tracker** | [instagram/schedule.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/instagram/schedule.md) · [Master Tracker](file:///c:/projects/company/public/app/tempustoi/doc/marketing/marketing-tracker.md) |
| **Date** | December 30, 2026 |

---

## 1. Goals, Links & Attribution Tracking

Never measure Instagram promotion by likes alone. Use UTM-tagged links paired with the zero-cookie first-party analytics wired in [lib/index.js](file:///c:/projects/company/public/app/tempustoi/lib/index.js) and visualized on **`/app/dashboard/tempustoi.html`**:

| Placement | Tracked URL |
| :--- | :--- |
| **Instagram Bio Link** | `https://dulceeng.com.au/app/tempustoi/?utm_source=instagram&utm_medium=bio&utm_campaign=launch` |
| **Feed Post 01 Bio / Share** | `https://dulceeng.com.au/app/tempustoi/?utm_source=instagram&utm_medium=bio&utm_campaign=launch&utm_content=post-01` |
| **Stories Link Sticker** | `https://dulceeng.com.au/app/tempustoi/?utm_source=instagram&utm_medium=story&utm_campaign=launch&utm_content=post-02` |
| **Reels / Boosted Ad CTA** | `https://dulceeng.com.au/app/tempustoi/?utm_source=instagram&utm_medium=reel&utm_campaign=visual-dials&utm_content=post-03` |

### Key Performance Indicators (KPIs)
* **Top of Funnel:** Link clicks, profile visits, saves/shares, and 3-second Reel hold rate.
* **Activation (`/app/dashboard/tempustoi.html`):** `demo_timers_loaded`, `timer_created`, `task_created`, and activation conversion rate (`(demo_timers_loaded + timer_created + task_created) / page_view`).
* **Depth / Retention:** `ics_exported`, `file_imported`, `task_completed`, and `pwa_installed`.
* **Product Signal (`/app/dashboard/`):** `feedback_submitted` entries collected via `<de-feedback app="tempustoi">`.

---

## 2. Four Ready-to-Produce Creative Concepts

### Concept 1: 5-Slide Educational Carousel *(Best for Launch Saves & Shares — `POST-01`)*
* **Format:** `1080 × 1350` (`4:5` portrait) in TempusToi's `#0B3F30` emerald enamel + `#E39828` double brass frame + Steampunk Carina.
* **Slides:**
  1. **Slide 1 (Hook):** *"Why deadlines sneak up on you (even when they're in your calendar)"* + `alarm-shock` Steampunk Carina + ember-red countdown dial + `Swipe →`.
  2. **Slide 2 (The Problem):** *"Flat calendars hide urgency."* A date in a grid doesn't tell your brain whether you have 3 weeks or 30 hours left.
  3. **Slide 3 (The Visual Shift):** *"Watch time move with mechanical dials."* Four live rotary dials (Days · Hours · Minutes · Seconds) sorted chronologically so the closest deadline always leads.
  4. **Slide 4 (More Than a Timer):** *"Deadlines, focus sprints, recurring alarms & tasks—all offline."* Plus 1-click `.ics` export to Google or Apple Calendar.
  5. **Slide 5 (CTA):** *"Meet TempusToi"* + 3 benefit pills (`100% Free` · `Zero login or trackers` · `Works offline + .ics export`) + waving Steampunk Carina + *"Link in bio"*.

### Concept 2: Interactive Stories Sequence *(Day-1 Traffic & Link Sticker — `POST-02`)*
* **Story 1 (Poll Sticker):** *"Quick check: how often does a deadline sneak up on you—even when it's in your calendar?"* → `[Way too often]` / `[Never, I'm a robot]`
* **Story 2 (Visual Demo Frame):** Frosted dark-enamel TempusToi showcase showing `Focus Sprint (25m)` + `Product Launch (3d 04h)` with spinning rotary dials & `timebox` Steampunk Carina.
* **Story 3 (Direct Link Sticker CTA):** *"Watch the dials spin in 2 seconds — zero login!"* + native Instagram Link Sticker (`Try TempusToi Free ⏱️`).

### Concept 3: 15-Second Product Demo Reel *(Best for Discovery & Paid Boost — `POST-03`)*
* **Format:** `1080 × 1920` vertical Reel (fast crisp cuts, ticking mechanical clockwork + upbeat acoustic track).
* **Storyboard:**
  * **0–3s (Hook):** Text overlay: *"Tired of flat calendars hiding your deadlines?"* over Steampunk Carina + TempusToi's live arched header & analog clock / sun-moon dial.
  * **3–7s (Instant Demo):** Tap **`View Live Demo`** → 3 live rotary countdown cards spring to life (`Focus Sprint`, `Weekly Planning`, `Product Release`) with Days/Hours/Minutes/Seconds spinning smoothly.
  * **7–11s (Add & Customize):** Tap **`+`** to create a custom countdown (or relative `45 min` timer) with Weekly Mon/Fri recurrence, plus a quick Task card above the timers.
  * **11–13s (Portability):** Tap Menu → **`Export as ICS`** (`Works with Google & Apple Calendar`).
  * **13–15s (CTA):** End card with waving Steampunk Carina: *"100% Free • Zero Login • Works Offline"* + `dulceeng.com.au/app/tempustoi` + *"Link in bio"*.

### Concept 4: Privacy & Portability Comparison Carousel *(High-Share Differentiation — `POST-04`)*
* **Angle:** Contrast bloated cloud planner/timer apps vs. TempusToi (featuring Chronometer Inventor Carina).
* **Left Column ("Typical Planner Apps"):** `$10/mo subscription` • `Requires cloud account` • `Tracks your schedule & clicks` • `Locks your events inside their app`.
* **Right Column ("TempusToi"):** `100% Free` • `Zero login, zero cookies` • `Stored only on YOUR device` • `1-click .ics export & backup`.

---

## 3. Asset & Screen-Recording Shot List

Capture these clean assets once (reusable across Reels, Stories, LinkedIn, and future ads):

* [ ] **Steampunk Carina Master Reference Sheet (`carina-steampunk-sheet.jpg`):** Victorian Timekeeper waistcoat + goggles + pocket watch, anchored to Porottoz's `carina-mascot-sheet.jpg`.
* [ ] **Chronometer Inventor Carina Sheet (`carina-inventor-sheet.jpg`):** Victorian coat + brass lapel pin + `.ics` scroll for LinkedIn & comparison posts.
* [ ] **Clean Mobile Recording 1 (Live Demo Tap):** Portrait `1080 × 1920` recording of empty state → tap `View Live Demo` → rotary dials, analog clock, and sun-moon gauge ticking live.
* [ ] **Clean Mobile Recording 2 (Create Timer + Recurrence + Task):** Tapping `+` to create a countdown with Weekly Mon/Fri recurrence, plus adding and checking off a Task.
* [ ] **Clean Mobile Recording 3 (Export `.ics` & Alarm):** Showing Menu → `Export as ICS` and an overdue timer pulsing with the `Silence!` button.
* [ ] **OG / Share Preview Check:** Confirm `https://dulceeng.com.au/app/tempustoi/` renders `screenshot-1.png` crisply when shared in an Instagram DM.

---

## 4. Ready-to-Use Caption Templates & Hashtags

### Caption A (Launch Carousel — Personal Maker Voice)
> Ever put a deadline in your calendar… and still get blindsided when it's suddenly tomorrow? ⏱️
>
> Flat calendar grids are great for dates, terrible for feeling how much time is actually left. So I built **TempusToi** — a free, Victorian steampunk countdown timer & task PWA (and yes, Carina the cat got a brass waistcoat and pocket watch to join this app too 🐾⚙️).
>
> What it does in 2 seconds:
> 1️⃣ Live rotary mechanical dials for **Days, Hours, Minutes & Seconds**
> 2️⃣ Exact date deadlines, **relative focus sprints** (like 25 min), **recurring alarms**, and a **Tasks** list
> 3️⃣ One-click **`.ics` export & import** for Google/Apple Calendar — zero lock-in
>
> ✅ 100% Free — no ads, no cookies, no third-party trackers
> ✅ Zero login — everything stays privately on your device
> ✅ Works 100% offline as an installable web app
>
> Tap the **link in my bio** and hit **"View Live Demo"** to see the dials spin right away — and tap **Feedback** inside the app to tell me what to build next!

### Caption B (Privacy & `.ics` Portability Comparison)
> Hot take: you shouldn't need a cloud account or a $10/month subscription just to track your deadlines and focus timers.
>
> Meet **TempusToi** — a free, local-first visual countdown & task app styled like an 1895 Victorian chronometer. All your timers live privately on your device, work offline, and export to standard `.ics` calendar files whenever you want.
>
> Try the live demo in 2 seconds via the link in bio!

### Rotating Hashtag Sets *(pick 5–8 per post, avoid spammy 30-tag blocks)*
* **Core:** `#countdowntimer #timemanagement #productivityapp #deadlines #timeblocking`
* **Indie / Privacy / Aesthetic:** `#indiedev #privacyfirst #steampunk #freeapp #webdev`
* **Focus / Milestones:** `#focusTimer #pomodoro #studygram #goaltracker #worksmarter`

---

## 5. Lightweight 2-Week Launch & Testing Plan

* **Pre-Launch (Day 0):**
  * Add a bio link titled `TempusToi — Free Countdown Timers` pointing to `https://dulceeng.com.au/app/tempustoi/?utm_source=instagram&utm_medium=bio&utm_campaign=launch` (alongside Porottoz in Instagram's multi-link bio!).
  * Deploy updated `public/app/tempustoi` + `dashboard` Cloud Function and verify `/app/dashboard/tempustoi.html` logs `page_view` and `demo_timers_loaded` with UTM attribution.
* **Week 1 (Organic Validation):**
  * **Day 1:** Publish **`POST-01` (5-Slide Launch Carousel)** + **`POST-02` (3-Frame Interactive Stories with Link Sticker)**.
  * **Day 3:** Publish **`POST-03` (15-Second Live Dials Demo Reel)**.
  * **Day 5:** Publish **`POST-04` (Privacy & `.ics` Portability Comparison Carousel)**.
  * Review `/app/dashboard/tempustoi.html` (`utm_content` attribution) + `/app/dashboard/` feedback inbox.
* **Week 2 (Engagement & Optional Small Paid Test):**
  * **Day 8:** Publish **`POST-05` (25-Min Focus Sprint + Tasks Mini Carousel)**.
  * **Day 10:** Publish **`POST-06` (Recurring Rhythms Carousel)** + evaluate top organic Week-1 performer for an optional `$5–$10/day` 5-day boost.
  * **Day 13:** Publish **`POST-07` (Community Feedback Recap)** turning real `/app/dashboard/` requests into social proof.
