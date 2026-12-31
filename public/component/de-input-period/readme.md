# `<de-input-period>` (`DeInputPeriod`)

![de-input-period preview](./preview.png)

A frameworkless Web Component for entering relative countdown/duration periods. Modeled after native `date`/`time` pickers and `<de-input-repeat>`, it renders a compact read-only summary input (e.g. `"No period"`, `"25 minutes"`, `"1 hour, 30 minutes"`) alongside an edit icon button. Clicking the button (or the summary input) opens a modal `<dialog>` containing four `<de-input-int>` controls for **Days**, **Hours**, **Minutes**, and **Seconds**, with each control's quick-add (`+1`..`+50`) and `Reset` buttons stacked vertically below its numeric field.

*Interactive preview:* [preview.html](./preview.html)

## Usage

### Import & Stylesheets

```html
<link rel="stylesheet" href="/component/de-input-int/style.css">
<link rel="stylesheet" href="/component/de-input-period/style.css">
```

```javascript
import "/component/de-input-period/index.js";
```

*(Importing `de-input-period/index.js` automatically imports and registers `<de-input-int>`.)*

### HTML

```html
<div class="field">
  <label>Period</label>
  <de-input-period id="period_input"></de-input-period>
</div>
```

### JavaScript

```javascript
// Set from milliseconds (number or numeric string)
period_input.value = 5400000;
// Summary input displays: "1 hour, 30 minutes"

// Or set from a parts object
period_input.value = { days: 0, hours: 0, minutes: 25, seconds: 0 };
// Summary input displays: "25 minutes"

// Read total milliseconds as a string ("" when zero)
console.log(period_input.value); // "1500000"
console.log(period_input.parts); // { days: 0, hours: 0, minutes: 25, seconds: 0 }

// Listen for confirmed edits from the dialog
period_input.addEventListener("change", () =>
{
  console.log("Updated millis:", period_input.value);
});

// Clear to zero (displays "No period", returns "")
period_input.value = null;
```

## Slots

None. Place any field `<label>` or help popover outside `<de-input-period>` in the host form (consistent with native `<input>` controls and `<de-input-repeat>`).

## Attributes

| Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `value` | `string` | `""` | Optional initial duration in total milliseconds. |

## Display Summary Formatting (`Format_Display`)

| Parts | Read-Only Input Display |
| :--- | :--- |
| All `0` / empty | `No period` |
| `{ minutes: 25 }` | `25 minutes` |
| `{ hours: 1, minutes: 30 }` | `1 hour, 30 minutes` |
| `{ days: 1, seconds: 1 }` | `1 day, 1 second` |
| `{ days: 2, hours: 4, minutes: 15, seconds: 10 }` | `2 days, 4 hours, 15 minutes, 10 seconds` |

## Rendered DOM Structure

```html
<de-input-period>
  <div class="period-summary">
    <input cid="display_input" class="period-display" type="text" readonly value="No period">
    <button cid="open_btn" class="period-open-btn" type="button" title="Edit period">
      <svg viewBox="0 0 24 24" aria-hidden="true">...</svg>
    </button>
  </div>

  <dialog cid="dlg" class="period-dlg">
    <div class="period-dlg-panel">
      <header>Period</header>
      <main>
        <div class="period-fields">
          <div class="period-unit">
            <label>Days</label>
            <de-input-int cid="days_elem" placeholder="0"></de-input-int>
          </div>
          <div class="period-unit">
            <label>Hours</label>
            <de-input-int cid="hours_elem" placeholder="0"></de-input-int>
          </div>
          <div class="period-unit">
            <label>Minutes</label>
            <de-input-int cid="mins_elem" placeholder="0"></de-input-int>
          </div>
          <div class="period-unit">
            <label>Seconds</label>
            <de-input-int cid="secs_elem" placeholder="0"></de-input-int>
          </div>
        </div>
      </main>
      <footer>
        <button cid="ok_btn" type="button">OK</button>
        <button cid="reset_btn" type="button">Reset</button>
        <button cid="cancel_btn" type="button">Cancel</button>
      </footer>
    </div>
  </dialog>
</de-input-period>
```

> **Nested Dialog Safety:** Like `<de-input-repeat>`, the inner `<dialog>` uses `<div class="period-dlg-panel">` and `type="button"` controls (no nested `<form>`) and stops `cancel` event propagation on `Escape` so dismissing the period picker never submits or closes a parent modal dialog (such as `<de-event-dlg>`).

## Properties

| Property | Access | Type | Description |
| :--- | :--- | :--- | :--- |
| `value` | Read / Write | `string` (read) / `number \| string \| PeriodParts \| null` (write) | Returns total committed milliseconds as a string (`""` when zero). Accepts milliseconds, `{ days, hours, minutes, seconds }`, or `null`/`""`. |
| `parts` | Read-only | `PeriodParts` | Returns a copy of `{ days, hours, minutes, seconds }`. |
| `rendered` | Read | `boolean` | `true` once `Render()` has completed. |
| `display_input` | Read | `HTMLInputElement` | Read-only summary input (`cid="display_input"`). |
| `open_btn` | Read | `HTMLButtonElement` | Edit trigger button (`cid="open_btn"`). |
| `dlg` | Read | `HTMLDialogElement` | Modal period picker dialog (`cid="dlg"`). |
| `days_elem`, `hours_elem`, `mins_elem`, `secs_elem` | Read | `DeInputInt` | The four `<de-input-int>` controls inside the dialog. |
| `ok_btn`, `reset_btn`, `cancel_btn` | Read | `HTMLButtonElement` | Dialog action buttons. |

## Events

| Event | Type | Description |
| :--- | :--- | :--- |
| `input` | `Event` (`bubbles: true`) | Dispatched when the user confirms a period update via **OK**. |
| `change` | `Event` (`bubbles: true`) | Dispatched when the user confirms a period update via **OK**. |

* **Enclosing `<form>` reset:** When placed inside a `<form>`, `connectedCallback()` binds the form's `reset` event to `On_Reset()`, clearing the committed period and restoring `"No period"`.

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Open_Dialog()` | — | `void` | Syncs the four `<de-input-int>` controls from `current_parts`, opens `dlg` as a modal, and focuses the Days input. |
| `Close_Dialog()` | — | `void` | Closes `dlg` if open. |
| `Read_Controls()` | — | `PeriodParts` | Reads normalized `{ days, hours, minutes, seconds }` from the four `<de-input-int>` controls. |
| `Sync_Controls_From_Parts(parts)` | `parts: PeriodParts` | `void` | Populates the four `<de-input-int>` controls (setting `null` for zero units). |
| `Update_Display()` | — | `void` | Refreshes `display_input.value` and `display_input.title` via `Format_Display()`. |
| `Layout_HTML()` | — | `string` | Returns the component's inline HTML template string. |
| `Render()` | — | `void` | Renders the template, binds `cid` shortcuts, applies pending value, and wires listeners. |
| `static Default_Parts()` | — | `PeriodParts` | Returns `{ days: 0, hours: 0, minutes: 0, seconds: 0 }`. |
| `static Normalize_Unit(raw)` | `raw: number \| string \| null \| undefined` | `number` | Normalizes a single unit into a non-negative integer. |
| `static Parts_To_Millis(parts)` | `parts: Partial<PeriodParts>` | `number` | Converts duration parts to total milliseconds. |
| `static Decompose_Millis(raw_millis)` | `raw_millis: number \| string \| null` | `PeriodParts` | Breaks total milliseconds into `{ days, hours, minutes, seconds }`. |
| `static Normalize_Parts(val)` | `val: number \| string \| Partial<PeriodParts> \| null` | `PeriodParts` | Normalizes milliseconds or a parts object into `PeriodParts`. |
| `static Format_Display(parts)` | `parts: Partial<PeriodParts> \| null` | `string` | Formats duration parts into a human-readable summary string. |

## CSS Custom Properties (`style.css`)

| Variable | Fallback | Purpose |
| :--- | :--- | :--- |
| `--period-border-color` | `var(--red, #ccc)` | Underline border color of `.period-summary`. |
| `--period-focus-color` | `var(--white, currentColor)` | Focused underline border color of `.period-summary`. |
| `--period-icon-color` | `var(--white, currentColor)` | Color of the hourglass SVG icon inside `.period-open-btn`. |
| `--period-accent-color` | `var(--orange, currentColor)` | Hover/focus highlight color of `.period-open-btn`. |
