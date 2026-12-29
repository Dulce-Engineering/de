# Porottoz — Planned Features & Roadmap

| Document Attribute | Specification |
| :---- | :---- |
| **App** | Porottoz (`public/app/porottoz`) |
| **Status** | Backlog |
| **Date** | December 29, 2026 |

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