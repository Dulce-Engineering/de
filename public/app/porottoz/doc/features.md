# Porottoz — Planned Features & Roadmap

| Document Attribute | Specification |
| :---- | :---- |
| **App** | Porottoz (`public/app/porottoz`) |
| **Status** | Backlog |
| **Date** | January 1, 2027 |

---

## 1. JSON Export & Import Backup
* **Priority:** High
* **Why:** Porottoz is 100% local-first (`localStorage`) with zero login. Users need an effortless way to back up their budgets before clearing browser storage or moving to a new phone.
* **Planned Scope:**
  * **Export button:** Downloads a timestamped JSON snapshot (e.g., `porottoz-backup-YYYY-MM-DD.json`) containing schema version + all budgets (and future transaction logs).
  * **Import button:** Opens a file picker, validates JSON schema and numeric fields (`Normalize_Budget`), and offers **Replace** or **Merge by ID** confirmation via `<de-dialog-confirm>`.
  * **Zero external dependencies:** Pure `Blob` + `URL.createObjectURL` download and `FileReader` import.

---

## 2. Per-Budget Transaction History Log
* **Priority:** High
* **Why:** Users currently adjust balances via Purchase (💸) and Income (💰), but have no record of past entries or way to undo an accidental entry.
* **Planned Scope:**
  * Store a `transactions` array on each budget record: `{ id, type: "purchase" | "income", amount, datetime, note }`.
  * Re-enable the existing `datetime` field (and add an optional short `note` field) in `purchase_form`.
  * Add a collapsible ledger / modal view per budget card showing chronological entries, net spent vs. earned summary, and **Undo / Delete Transaction** (automatically recalculating `budget.balance`).

---

## 3. Additional Future Ideas (Nice-to-Have)
* **Recurring Payday Rollover:** Optional weekly / fortnightly / monthly cycle setting so expired budgets can roll forward to the next payday in one tap (optionally carrying over unspent balance).
* **Currency & Locale Formatting:** Let users pick their display currency symbol (`$`, `€`, `£`, `¥`) and format amounts with `Intl.NumberFormat`.
* **Hide Guide Toggle:** Revisit `Update_Nav()` to collapse the onboarding guide articles once the user has active budgets, with a `?` Help toggle in the header.
* transaction categories
* import/export to spreadsheet
* bank api updates

---

## 4. For Review
Candidate features to evaluate and prioritize for upcoming releases:

### High-Impact / Low-Effort Wins
* **Live "What-If" Impact Preview (`💸` Purchase Dialog):** Show a live preview line while typing a purchase amount (e.g., *"Drops daily allowance from `$45.00/day` → `$35.00/day`"*) before confirming, acting as an instant impulse-spend check.
* **1-Tap Quick-Spend Chips:** Add 3–4 quick preset buttons inside `💸` (`$5`, `$10`, `$20`, or recent amounts) so logging everyday spending takes a single tap on mobile.
* **Privacy Blur Toggle (`👁️`):** One tap in the header masks all dollar figures (`$•••`) for discreet checking in public or when demoing the app.

### Core Budgeting Upgrades
* **Named Reserve Checklist (Auto-Summed Bills):** Optional list of named bills under Reserve (e.g. `Rent $350`, `Power $80`) that auto-sums into `Reserve $` and can be ticked off once paid.
* **"Left for Today" Readout:** Once Per-Budget Transaction History is added, show *"Spent today / Left today"* alongside the rolling daily allowance.
* **Pace Delta Indicator (`Ahead` / `On Track` / `Tight`):** Compare current daily allowance against the starting daily allowance (e.g. `+$4.20/day ahead of pace`) to reinforce *"Skip today → spend more tomorrow."*

### Retention, Delight & Multi-Budget Polish
* **Archive Completed Budgets & End-of-Cycle Summary:** Archive finished payday/trip budgets instead of permanently deleting them, with a summary card celebrating leftover savings.
* **No-Spend Day Streak & Carina Micro-Reactions:** Track consecutive under-budget or zero-spend days with optional cute Carina celebration badges (also shareable on Instagram Stories).
* **Pin / Reorder Budgets:** Keep a primary *"Next Payday"* budget pinned above secondary holiday or event budgets.
* **Dark Mode / Soft Night Theme:** Dark-pastel palette for comfortable nighttime logging.
* **Native "Add to Home Screen" Install Prompt:** Subtle `beforeinstallprompt` button (paired with the existing `pwa_installed` first-party analytics event) for 1-tap offline PWA installation.
