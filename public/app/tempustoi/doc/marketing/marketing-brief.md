# TempusToi — Marketing & Messaging Brief

| Document Attribute | Specification |
| :---- | :---- |
| **Product** | TempusToi (`https://dulceeng.com.au/app/tempustoi/`) |
| **Category** | Free, Privacy-First Visual Countdown Timer & Task Scheduler PWA |
| **Owner** | Dulce Engineering Pty. Ltd. |
| **Date** | December 30, 2026 |

---

## 1. One-Line Positioning

**TempusToi turns your deadlines, recurring events, and daily tasks into live mechanical countdown dials—so you see exactly how much time is left at a glance, with zero login, zero subscriptions, and 100% offline privacy.**

---

## 2. Target Audiences & Pain Points

### Persona A: The Visual Timeboxer & Deadline Chaser *(Primary)*
* **Who:** Developers, freelancers, students, makers, and busy professionals juggling upcoming deadlines, exams, releases, and deep-work sprints.
* **Pain Point:** Deadlines buried inside flat monthly calendar grids feel abstract until it is suddenly the night before; phone timers lack context and clutter quickly.
* **Why TempusToi Wins:** Replaces flat date rows with live **Days / Hours / Minutes / Seconds** rotary mechanical dials sorted chronologically—with overdue events surfacing automatically and pulsating alarms that cannot be ignored.

### Persona B: The Privacy-First / Account-Fatigued Organizer *(Secondary)*
* **Who:** People tired of creating cloud accounts, paying `$8–$15/mo` for bloated planner apps, enduring cookie banners, or handing personal schedules and notes to third-party servers.
* **Pain Point:** Just wants a fast, reliable countdown and task tool without signing up, syncing to a cloud vendor, or getting locked into a proprietary format.
* **Why TempusToi Wins:** 100% free, zero login, zero cookies, zero third-party trackers, works 100% offline in IndexedDB, and exports cleanly to standard RFC 5545 **`.ics` calendar files** or portable **`.tt` JSON backups** anytime.

### Persona C: The Milestone & Recurring Rhythm Tracker *(Seasonal & Shareable)*
* **Who:** Anyone tracking big upcoming moments (holidays, launches, weddings, birthdays, exams) alongside recurring rhythms (weekly routines, bill due dates, medication, gaming server resets).
* **Pain Point:** Manually resetting countdowns every week or month, or maintaining separate apps for countdowns, tasks, and calendar invites.
* **Why TempusToi Wins:** Combines fixed-date countdowns, relative duration timers (e.g., 25-minute Focus Sprints), full **Daily / Weekly (specific weekdays) / Monthly / Yearly** recurrence auto-rollover, a lightweight **Tasks** list, and 1-click `.ics` import/export (including OS double-click file handling).

---

## 3. Core Messaging Pillars

1. **See Time Moving, Not Buried in a Grid**
   * Four live mechanical complication dials (**Days, Hours, Minutes, Seconds**) plus an analog chronometer and diurnal sun/moon gauge turn abstract dates into unmistakable visual momentum.
2. **Deadlines, Sprints, Recurring Rhythms & Tasks in One Place**
   * Count down to an exact date/time or fire up a relative duration sprint (e.g., 25 min), attach recurring rules with automatic rollover, and keep a clean task checklist right above your timers—sorted automatically by urgency.
3. **Zero Lock-In: Standard `.ics` Calendar Portability**
   * Export every countdown as an RFC 5545 `.ics` file for Google Calendar, Apple Calendar, or Outlook—with persistent UIDs and revision tracking so re-importing updates existing events instead of creating duplicates. Import `.ics` invites or `.tt` backups in one click.
4. **Zero Friction, 100% Private & Offline**
   * No account. No email. No credit card. No cookies or third-party trackers. Everything stays locally in your device's IndexedDB, works offline, and installs as a fast PWA on desktop and mobile.

---

## 4. Scroll-Stopping Hooks (First 3 Seconds)

Use these as Reel opening lines, Carousel Slide 1 headlines, or paid ad primary hooks:

1. *"Why deadlines sneak up on you (even when they're in your calendar)."*
2. *"A flat calendar tells you a date. Rotary dials make you FEEL how much time is left."*
3. *"Stop creating cloud accounts just to set a countdown timer."*
4. *"I built a Victorian steampunk countdown & task app—100% free, zero login, works offline."*
5. *"Most timer apps lock your schedule inside an account. Ours exports clean `.ics` files in one click."*
6. *"One screen for your 25-minute focus sprint, your Friday launch, and your next holiday."*
7. *"Deadlines, recurring alarms, and tasks—stored only on YOUR device."*

---

## 5. Common Objections & Quick Rebuttals

| User Objection | Rebuttal / Copy Angle |
| :--- | :--- |
| *"Is it really free? What's the catch?"* | 100% free, no trials, no paywalls, no ads, no third-party trackers—built by an indie developer and supported optionally via Ko-fi. |
| *"Where do my deadlines and notes go?"* | Nowhere. Everything stays locally in your device's IndexedDB storage; we never see your timers, tasks, or descriptions. |
| *"Can I move events to Google or Apple Calendar?"* | Yes! Tap **Export as ICS** to download a standard RFC 5545 `.ics` file—with built-in UID & revision tracking so re-imports update existing events cleanly without duplicates. |
| *"Do I have to download it from an App Store?"* | Opens immediately in Safari/Chrome in 2 seconds—and installs as a full offline desktop or phone PWA (even acting as a native `.ics` file handler on desktop!). |
| *"What happens if a deadline passes while the app is closed?"* | TempusToi runs an automatic startup alarm sweep, surfaces overdue timers to the top, and automatically rolls recurring events forward to their next cycle. |

---

## 6. Voice & Tone

* **Tone:** Warm, inventive, tactile, and practical—a subtle touch of Victorian clockmaker charm (*"chronometer"*, *"dials"*, *"timekeeper"*) balanced with crisp modern clarity. Never stiff, pompous, or overly archaic.
* **Language:** Plain everyday English (*"see how much time is left"*, *"25-minute focus sprint"*, *"works offline"*, *"export to Google Calendar"*) rather than jargon (*"temporal telemetry"*, *"RFC 5545 serialization"*—save RFC 5545 for LinkedIn engineering posts!).
* **Primary Call to Action (CTA):**
  * **Short:** *"Try free in your browser — link in bio."*
  * **Action-oriented:** *"Tap the link in bio and click 'View Live Demo' to see the dials spin in 2 seconds (no login)."*
  * **Feedback-oriented:** *"Try TempusToi free & tap Feedback inside the app to vote on what we build next."*

---

## 7. Pre-Promotion Landing Check

Before publishing or boosting posts, verify that a cold mobile visitor tapping through from Instagram or LinkedIn:
* Immediately understands what TempusToi does above the fold on the empty-state landing screen (`Visual Countdown Timers & Precision Task Scheduler`).
* Spots both **`Create Your First Timer`** and **`View Live Demo`** within 2 seconds—and tapping **`View Live Demo`** immediately launches animated Focus Sprint, Product Release, and Weekly Review dials.
* Sees a crisp preview card when sharing `https://dulceeng.com.au/app/tempustoi/` in Instagram DMs or LinkedIn comments (`og:image` = `https://dulceeng.com.au/app/tempustoi/screenshot-1.png`).
* Triggers first-party zero-cookie attribution on `/app/dashboard/tempustoi.html` (`page_view`, `demo_timers_loaded`, `timer_created`).
