# TempusToi — Competitor UI & Architecture Analysis

| Document Attribute | Specification |
| :--- | :--- |
| **Product** | TempusToi (`public/app/tempustoi/`) |
| **Scope** | Simple web & mobile productivity apps that combine **Events**, **Timers/Countdowns**, and **Tasks** |
| **Screenshots Folder** | [`doc/images/competitors/`](./images/competitors/) *(captured from official product pages)* |
| **Related Docs** | [roadmap.md](./roadmap.md) · [features.md](./features.md) · [design-brief.md](./design-brief.md) |
| **Last Updated** | December 31, 2026 |

---

## 1. Quick Comparison Matrix

| App | Platforms | Pricing | Primary UI Pattern | Events | Timers / Countdowns | Tasks | Privacy / Local-First |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Structured** | iOS, macOS, Watch, Android, Web | Free / Pro (~$10–$30/yr or ~$100 lifetime) | Vertical day timeline + separate Inbox | All-day bubbles at top + timed spine blocks | Live progress fill inside active block + Watch remaining pill | Unscheduled in Inbox; scheduled items get right-side checkboxes | Cloud sync (iCloud / account) |
| **Tiimo** | iOS, Android, Watch, Web | Subscription (free trial) | Hero circular countdown + visual schedule | Time-of-day groups (`ANYTIME`, `MORNING`, `DAY`) & weekly grid | Full-screen focus ring on mobile; floating live countdown pill on desktop | Separate To-Do lists + checklist subtasks under active timer | Cloud account |
| **TickTick** | Web, Win, Mac, Linux, iOS, Android | Free / Premium (~$50/yr) | Multi-view 3-column workspace (Lists, Calendar, Focus) | Multi-day calendar grid + dedicated Countdown widget | Standalone Pomodoro ring / flip-clock linked to tasks | Rich lists, subtasks, priorities, tags, Kanban, Eisenhower Matrix | Cloud account |
| **Llama Life** | Web, iOS, Android | Subscription ($6/mo or $39/yr; 7-day trial) | Single active timer hero + sequential queue | Auto-calculated start→end times per task (no heavy calendar grid) | Large digital or analog pie countdown for the active task only | Ordered color/emoji rows with duration badges & preset templates | Cloud account |
| **Things 3** | macOS, iOS, iPadOS, Watch | One-time per platform (~$10–$50 each) | Compact calendar header + flat task list | Quiet tinted read-only Calendar block pinned at top of *Today* / *Upcoming* | None built-in *(relies on deadlines & reminder times)* | Clean checkboxes, headings, tags, projects, *This Evening* split | Apple Cloud sync |
| **TempusToi** *(Target)* | Web / Offline PWA (all OS) | **Free ($0)** | Chronometric instrument dashboard + mode switcher | Mechanical 4-dial `<de-timer>` countdowns & day-grouped timeline | Standalone timers + live overdue/upcoming countdown dials | Jira-lite statuses, priorities, tags, subtasks, attachments, WebMCP | **100% Local-First** (IndexedDB + optional local folder / BYOS) |

---

## 2. Competitor Deep Dives & UI Captures

### 2.1 Structured (`https://structured.app`)

**Core Concept:** Merges calendar events, routines, and time-blocked tasks into one continuous vertical day spine while keeping unscheduled tasks out of sight in an **Inbox**.

![Structured mobile vertical daily timeline](./images/competitors/structured-mobile-timeline.png)

* **How It Renders All Three:**
  * **Events:** All-day events (`Water Plants`, `Anniversary`, `Dad`) sit horizontally in a compact icon strip above the timeline. Timed events live directly on the vertical spine with start–end timestamps (`8:15–9:15 (60 min)`).
  * **Timers:** Rather than adding a separate timer row, the **active block itself fills with colour** as time elapses (`9:30–10:00 Go for a Walk`), and on Apple Watch shows an inline `19m remaining` live bar.
  * **Tasks:** Scheduled tasks share the vertical spine with colour-matched completion circles on the right edge. Unscheduled tasks live in a dedicated **Inbox** tab on mobile or a left-hand sidebar on desktop/web so they never crowd today's timeline.

![Structured desktop web planner showing Inbox alongside Timeline](./images/competitors/structured-desktop-inbox-timeline.png)

![Structured Apple Watch active countdown pill](./images/competitors/structured-watch-timer.png)

* **Design Takeaways for TempusToi:**
  * Separating **unscheduled backlog tasks** (Inbox) from **time-anchored items** (Timeline) keeps the main screen calm.
  * Putting all-day/floating items in a compact horizontal strip prevents them from pushing timed items below the fold.
  * Using live elapsed-time fill directly on an active card is an elegant way to show progress without spawning duplicate UI widgets.

---

### 2.2 Tiimo (`https://www.tiimoapp.com`)

**Core Concept:** A neurodiversity-friendly visual planner designed to fight time blindness by pairing clean time-of-day groupings with a single high-contrast circular focus countdown.

![Tiimo 5-phone mobile UI showing To-Do list, daily schedule, and Focus Timer](./images/competitors/tiimo-mobile-overview.png)

* **How It Renders All Three:**
  * **Events:** Mobile groups the day into soft collapsible bands (`ANYTIME`, `MORNING`, `DAY`) under a horizontal week strip; desktop displays a colour-coded weekly time-block grid.
  * **Timers:** On mobile, the active timer takes **full hero focus** with a circular progress ring (`05:00`), "Starts in 01:29 hours" lead-in context, ambient audio toggle (`Lo-fi beats`), and actionable subtasks directly beneath the ring. On desktop, the active timer docks as a **floating live countdown pill** (`Morning routine · 29:51 left`) over the calendar grid.
  * **Tasks:** Freeform to-do lists (`Japan Trip`) live in their own view, while active checklist steps (`Separate colors`, `Start washer`) appear inline inside the focused timer card and show compact progress counters (`1/3`, `3/3`) on desktop blocks.

![Tiimo desktop weekly calendar with floating live countdown pill](./images/competitors/tiimo-desktop-week.png)

* **Design Takeaways for TempusToi:**
  * **One hero complication at a time** (mobile focus mode) + a **persistent floating countdown pill** (desktop) keeps time visible everywhere without cluttering every list item with dials.
  * Grouping items into `Overdue / Now / Anytime / Morning / Day` buckets makes mixed schedules far easier to scan than a flat list.
  * Showing subtasks *inside* the active timer card bridges the gap between "what am I counting down" and "what step do I do right now."

---

### 2.3 TickTick (`https://ticktick.com`)

**Core Concept:** A full-featured power-user workspace combining traditional list/Kanban task management, multi-view calendars, Pomodoro focus timers, and milestone countdowns under separate primary navigation modes.

![TickTick 3-column desktop task workspace](./images/competitors/ticktick-desktop-tasks.png)

* **How It Renders All Three:**
  * **Tasks:** Classic 3-column desktop layout—left navigation rail (Inbox, Today, Next 7 Days, Projects, Calendar, Focus), center scannable task rows with checkboxes and inline time labels (`2:00 PM`, `Today`), and right-hand detail inspector with rich notes, subtasks, and scheduling controls.
  * **Events:** Dedicated Calendar tab offering Day, Multi-Day/Week, Month, and Agenda views where tasks and imported external calendar events sit side-by-side as colour-coded blocks.
  * **Timers & Countdowns:** Separate Focus / Productivity module containing a circular Pomodoro timer (`09:41`) and a dedicated **Countdown** card (`36 Days` + highlighted calendar date) alongside an Eisenhower Priority Matrix.

![TickTick multi-day time-blocked calendar grid](./images/competitors/ticktick-calendar-grid.png)

![TickTick Productivity Tools: Pomodoro ring, Eisenhower Matrix, and Countdown card](./images/competitors/ticktick-tools-timers.png)

* **Design Takeaways for TempusToi:**
  * Once tasks gain Jira-lite metadata (priorities, tags, subtasks, comments, attachments), a **dedicated detail pane or rich inspection modal** + **left/top mode navigation** (`Now`, `Events`, `Tasks`, `Timers`) prevents overload.
  * Separating **day-countdown milestones** (TempusToi's `<de-event>`) from **short execution timers** (Pomodoro / duration timers) matches how users mentally distinguish deadlines from work sessions.

---

### 2.4 Llama Life (`https://llamalife.co`)

**Core Concept:** Strips away traditional calendar grids entirely and treats **every task as a timeboxed timer** in a single sequential execution queue.

![Llama Life 3-phone UI showing timeboxed task queue, pie timer, and digital countdown](./images/competitors/llamalife-mobile-timer.png)

* **How It Renders All Three:**
  * **Timers:** One dominant timer at the top—toggleable between a **circular pie countdown** and a **large digital countdown (`24:49`)** with `-5 / Pause / +5` quick adjustments.
  * **Tasks:** Stacked colour-coded cards directly underneath the timer, each showing an emoji, title, and duration badge (`40:00`, `30:00`), with inline `Delete / Reset / Complete` actions and reusable Preset Lists (templates).
  * **Events / Time Awareness:** Instead of a calendar view, the header computes **total `List time` (`1h 35m`)** and **projected `End time` (`7:12pm`)**, and each queued row displays its auto-cascading `start → end` time window (`03:14 pm → 03:39 pm`).

![Llama Life 3 desktop windows showing digital timer, analog pie timer, and preset templates](./images/competitors/llamalife-desktop-windows.png)

* **Design Takeaways for TempusToi:**
  * Offering a **narrow companion window layout** (or compact focus view) lets a timer sit beside other work windows cleanly.
  * Quick `+5m / -5m` adjustment buttons and **projected end-time math** make standalone timers immediately practical for real work sessions.
  * Pairing a task row with a single **Play / Start Timer** button turns any task into an active countdown in one click.

---

### 2.5 Things 3 (`https://culturedcode.com/things/`)

**Core Concept:** Benchmark minimalist task manager demonstrating the cleanest possible visual separation between **fixed calendar events** and **actionable tasks** inside a single daily view.

![Things 3 Mac Today and This Evening view showing Calendar Events pinned above Tasks](./images/competitors/things3-today-mac.png)

* **How It Renders All Three:**
  * **Events:** Fixed calendar events sit inside a quiet, softly tinted box at the very top of the **Today** view (`Marc's birthday`, `07:00`, `08:30`, `11:00`, `15:30`) with timestamps and zero checkboxes—clearly communicating "immutable schedule context."
  * **Tasks:** Directly underneath, actionable tasks have crisp left-edge checkboxes, muted project sub-labels, red deadline flags (`today`), inline note/checklist glyphs, and an optional **`This Evening`** divider to defer tasks without losing sight of them.
  * **Multi-Day View (`Upcoming`):** Groups both calendar events and scheduled tasks under bold chronological day headers (`21 Thursday`, `22 Friday`, `23 Saturday`), visually distinguishing events (timestamp left) from tasks (checkbox left).
  * **Timers:** Things 3 intentionally omits live countdown timers—highlighting one of TempusToi's strongest differentiators.

![Things 3 Mac Upcoming multi-day agenda combining events and scheduled tasks](./images/competitors/things3-upcoming-mac.png)

* **Design Takeaways for TempusToi:**
  * **Left-edge visual grammar** (timestamp/dial vs. checkbox/status pill) lets users tell events and tasks apart in milliseconds even inside a unified day list.
  * **Day-grouped chronological headers** (from `Upcoming`) map directly to TempusToi's planned "Group events by day" feature in [roadmap.md](./roadmap.md).
  * Tiny metadata glyphs (notes icon, checklist icon, attachment icon, red `today` deadline flag) convey rich Jira-lite state without bloating card height.

---

## 3. Synthesised UI Patterns & Recommendations for TempusToi

Across all five apps, the cleanest interfaces follow **five repeatable rules** that translate naturally into TempusToi's Victorian mechanical-instrument design system ([design-brief.md](./design-brief.md)):

| Pattern | Seen In | Concrete Application in TempusToi |
| :--- | :--- | :--- |
| **1. Distinct Left-Edge Type Cues** | Things 3, Structured, TickTick | **Tasks:** Status pill / checkbox (`Todo`, `In Progress`, `Review`, `Done`). **Events:** Dateplate / target timestamp + brass dial badge. **Timers:** Play/Pause lever + duration counter. |
| **2. Tiered Complication Density** *(Avoid "Wall of Clocks")* | Tiimo, Llama Life, Structured | Render full 4-dial `<de-timer>` instruments for **running standalone timers**, **overdue/alarming events**, and the **next imminent deadline**; collapse distant events into compact day-grouped rows that expand into full dials on click. |
| **3. Mode Switcher + Unified `Now` View** | TickTick, Tiimo, Structured | Add a compact brass tab bar in `<nav>`: **`Now`** (pinned active timer + today's events + `Your Turn` tasks), **`Events`** (day-grouped countdowns), **`Tasks`** (Jira-lite list/board + filters), and **`Timers`** (standalone focus timers). |
| **4. Persistent Mini-Timer Strip** | Tiimo Desktop, TickTick | When a standalone timer is running and the user switches to the `Tasks` or `Events` tab, keep a slim brass countdown strip pinned at the top showing elapsed/remaining time, task link, and `Pause / +5m` controls. |
| **5. Task ↔ Timer & Event Cross-Linking** | Llama Life, TickTick, Structured | Let any `<de-task>` spawn a linked duration timer with one click (**Start Timer**) or attach an optional deadline (`due_at` / `event_id`) so the same item appears in both the task board and the countdown timeline without duplication. |

### TempusToi's Unique Positioning Against These Competitors
None of the five competitors combine all four of TempusToi's target strengths:
1. **100% Free & Local-First PWA** (zero account creation, zero subscription, offline-ready IndexedDB).
2. **Tactile Chronometric Countdown Dials** (far stronger deadline visibility than Things 3 or TickTick's text dates).
3. **Direct Local File & Attachment Sync** (File System Access API `tasks.json` + local asset previews—ideal for developer/creator workflows).
4. **Agent-Native Interoperability (WebMCP)** (structured client-side tools + human-in-the-loop `waiting_review` / `needs_revision` handoffs).
