# PBudgets (`<p-budgets>`)

Custom Web Component that renders and manages a list of Porottoz budgets, displaying each budget's live countdown timer (`<de-timer-compact>`) and inclusive daily spending allowance gauge (`<de-gauge>`).

## Usage

```html
<link rel="stylesheet" href="./component/p-budgets/style.css">
<script type="module" src="./component/p-budgets/index.js"></script>

<p-budgets id="items"></p-budgets>
```

```javascript
items.value = [
  {
    id: "budget-1",
    title: "Payday",
    date: new Date(2026, 11, 31).getTime(),
    balance: 600,
    reserve: 100
  }
];
```

## Properties

- `value` (`Array<Object>`): Gets or replaces the rendered budget list.
- `length` (`number`): Read-only count of currently rendered budgets.

## Methods

- `Add(budget, with_events = true)`: Adds a new budget card or updates an existing card matching `budget.id` in place.
- `Remove(budget)`: Stops the budget's timer, removes its card, and emits `change`.
- `Find(id)`: Returns the `<li>` element matching `id`, or `null`.
- `Update_Budget_Elem(budget_elem, budget)`: Selectively updates card text and reserve visibility without rebuilding DOM.
- `Update_Budget_Funds(budget_elem, now_date)`: Recalculates the inclusive daily allowance, hourly/minute/second rates, and gauge percentage.
- `static Normalize_Budget(budget)`: Coerces `balance` and `reserve` to finite numbers rounded to cents.
- `static Parse_Budget_Date(budget_date)`: Parses timestamps, `Date` objects, or `YYYY-MM-DD` strings in local time.
- `static Get_Target_End(budget_date)`: Computes local midnight at the end of the target day (inclusive).
- `static Calc_Inclusive_Days(now_date, target_end)`: Returns remaining inclusive calendar days (DST-safe).

## Events

- `change`: Emitted when budgets are added, updated, or removed.
- `acquire`: Emitted when 💰 (`earn_btn`) is clicked (`event.detail` = budget object).
- `purchase`: Emitted when 💸 (`spend_btn`) is clicked (`event.detail` = budget object).
- `edit`: Emitted when ✏️ (`edit_btn`) is clicked (`event.detail` = budget object).
- `remove`: Emitted when 🗑️ (`del_btn`) is clicked (`event.detail` = budget object).
