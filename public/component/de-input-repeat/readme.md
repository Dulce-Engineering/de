# `<de-input-repeat>` (`DeInputRepeat`)

A frameworkless Web Component for configuring event and timer recurrence rules. Modeled after native `<input type="date">` and `<input type="time">` controls, it renders a compact read-only summary input paired with a repeat icon button. Clicking the button (or the read-only summary input) opens a modal `<dialog>` where the user configures the repeat interval (`rate`), time scale (`days`, `weeks`, `months`, `years`), and weekly weekday checkboxes.

## Usage

### Import & Stylesheet

```html
<link rel="stylesheet" href="/component/de-input-repeat/style.css">
```

```javascript
import "/component/de-input-repeat/index.js";
```

### HTML

```html
<form id="event_form">
  <input id="date_input" type="date">

  <de-input-repeat id="repeat_input">
    <button slot="header" class="info" popovertarget="repeat_info" type="button">i</button>
    <div slot="header" popover id="repeat_info">
      Set how often this event repeats (leave at 0 for a one-time event).
    </div>
  </de-input-repeat>
</form>
```

### JavaScript

```javascript
// Keep anchor date in sync for default weekday & monthly labels
date_input.addEventListener("change", () =>
{
  repeat_input.date = date_input.value;
});

// Listen for confirmed recurrence updates from the dialog
repeat_input.addEventListener("change", () =>
{
  console.log("Updated rule:", repeat_input.value);
});

// Load an existing recurrence rule
repeat_input.date = "2026-12-31";
repeat_input.value =
{
  rate: 1,
  scale: "SCALE_WEEK",
  weekdays: ["WEEKDAYS_THURSDAY"],
  month: null
};
// Summary input displays: "Repeats every week on Thursday"

// Read the current committed recurrence rule
const rule = repeat_input.value;
// -> { rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_THURSDAY"], month: null }

// Reset to non-recurring defaults (displays "Does not repeat")
repeat_input.value = null;
```

## Slots

| Slot | Description |
| :--- | :--- |
| `header` | Optional inline content prepended inside the field's `"Repeat"` `<label>` (commonly used for an info tooltip trigger and popover). |

## Attributes

None. All configuration is managed through JavaScript properties (`.value`, `.date`), CSS custom properties, and slotted content.

## Value Schema (`RepeatValue`)

Reading `.value` returns a copy of the committed recurrence configuration:

| Field | Type | Description |
| :--- | :--- | :--- |
| `rate` | `number` | Non-negative integer interval (`0` indicates no recurrence / one-time). |
| `scale` | `"SCALE_DAY" \| "SCALE_WEEK" \| "SCALE_MONTH" \| "SCALE_YEAR"` | Recurrence time unit. |
| `weekdays` | `string[] \| null` | Monday-to-Sunday ordered array of selected `WEEKDAYS_*` values when `scale === "SCALE_WEEK"` and at least one day is checked; otherwise `null`. |
| `month` | `"MONTH_DAY" \| "MONTH_WEEK" \| null` | Selected monthly mode when `scale === "SCALE_MONTH"`; otherwise `null`. |

### Valid `WEEKDAYS_*` Values

`WEEKDAYS_MONDAY`, `WEEKDAYS_TUESDAY`, `WEEKDAYS_WEDNESDAY`, `WEEKDAYS_THURSDAY`, `WEEKDAYS_FRIDAY`, `WEEKDAYS_SATURDAY`, `WEEKDAYS_SUNDAY`

*(When assigning `.value`, `occurrence.weekdays` may be either an array of `WEEKDAYS_*` strings or a comma-separated string.)*

### Display Summary Formatting (`Format_Display`)

| State | Read-Only Input Display |
| :--- | :--- |
| `rate === 0` (or `null`) | `Does not repeat` |
| `rate: 1, scale: "SCALE_DAY"` | `Repeats every day` |
| `rate: 3, scale: "SCALE_DAY"` | `Repeats every 3 days` |
| `rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_THURSDAY"]` | `Repeats every week on Thursday` |
| `rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_FRIDAY"]` | `Repeats every week on Monday and Friday` |
| `rate: 2, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_WEDNESDAY", "WEEKDAYS_FRIDAY"]` | `Repeats every 2 weeks on Mon, Wed, Fri` |
| `rate: 1, scale: "SCALE_WEEK"` (all 7 days) | `Repeats every week on every day` |
| `rate: 1, scale: "SCALE_MONTH"` | `Repeats every month` |
| `rate: 1, scale: "SCALE_YEAR"` | `Repeats every year` |

## Rendered DOM Structure

```html
<de-input-repeat>
  <label><!-- slot="header" -->Repeat</label>
  <div class="repeat-summary">
    <input cid="display_input" class="repeat-display" type="text" readonly value="Does not repeat">
    <button cid="open_btn" class="repeat-open-btn" type="button" title="Configure repeat schedule">
      <svg viewBox="0 0 24 24" aria-hidden="true">...</svg>
    </button>
  </div>

  <dialog cid="dlg" class="repeat-dlg">
    <div class="repeat-dlg-panel">
      <header>Repeat</header>
      <main>
        <div class="repeat-interval">
          <label>Repeat every</label>
          <div class="repeat-interval-controls">
            <input cid="repeat_every" type="number" min="0" value="0">
            <select cid="repeat_scale">
              <option value="SCALE_DAY">days</option>
              <option value="SCALE_WEEK">weeks</option>
              <option value="SCALE_MONTH">months</option>
              <option value="SCALE_YEAR">years</option>
            </select>
          </div>
        </div>

        <div cid="repeat_weekdays" hidden>
          <label>Repeat on</label>
          <div class="weekdays">
            <!-- Monday .. Sunday checkboxes -->
          </div>
        </div>

        <select cid="repeat_month" hidden>
          <option value="MONTH_DAY">Monthly on day <span cid="month_day"></span></option>
          <option value="MONTH_WEEK">Monthly on the <span cid="position"></span> <span cid="day_name"></span></option>
        </select>
      </main>
      <footer>
        <button cid="ok_btn" type="button">OK</button>
        <button cid="reset_btn" type="button">Reset</button>
        <button cid="cancel_btn" type="button">Cancel</button>
      </footer>
    </div>
  </dialog>
</de-input-repeat>
```

> **Nested Dialog Safety:** Because `<de-input-repeat>` is frequently placed inside an enclosing `<dialog><form method="dialog">` (such as `<de-event-dlg>`), its inner `<dialog>` intentionally uses `<div class="repeat-dlg-panel">` and `type="button"` controls rather than a nested `<form>`, and stops `cancel` propagation on `Escape` so dismissing the repeat picker never submits or closes the parent dialog.

## Properties

### Public Properties

| Property | Access | Type | Description |
| :--- | :--- | :--- | :--- |
| `value` | Read / Write | `RepeatValue \| null` | Gets a copy of the committed recurrence configuration, or populates/resets controls and refreshes `display_input`. Unsaved draft edits inside an open/cancelled dialog do not affect `value`. |
| `date` | Write-only | `number \| string \| Date \| null` | Sets the anchor start date (`"YYYY-MM-DD"`, epoch ms, or `Date`), updates monthly labels, and auto-selects the matching weekday if `SCALE_WEEK` is active and untouched. |

### Internal State & `cid` DOM Shortcuts

| Property | Type | Description |
| :--- | :--- | :--- |
| `current_value` | `RepeatValue` | Committed recurrence configuration displayed in `display_input`. |
| `rendered` | `boolean` | `true` once `Render()` has populated the DOM and wired listeners. |
| `start_date` | `number \| string \| Date \| null` | Backing anchor start date timestamp/value. |
| `weekdays_touched` | `boolean` | Tracks explicit weekday selection so `set date` does not overwrite chosen days. |
| `display_input` | `HTMLInputElement` | Read-only summary text input (`cid="display_input"`). |
| `open_btn` | `HTMLButtonElement` | Repeat icon button that opens the dialog (`cid="open_btn"`). |
| `dlg` | `HTMLDialogElement` | Modal recurrence picker dialog (`cid="dlg"`). |
| `repeat_every` | `HTMLInputElement` | Numeric repeat interval input (`cid="repeat_every"`). |
| `repeat_scale` | `HTMLSelectElement` | Recurrence unit dropdown (`cid="repeat_scale"`). |
| `repeat_weekdays` | `HTMLDivElement` | Wrapper for the weekly weekday picker (`cid="repeat_weekdays"`). |
| `monday` .. `sunday` | `HTMLInputElement` | Individual weekday `<input type="checkbox">` controls. |
| `repeat_month` | `HTMLSelectElement` | Monthly recurrence mode selector (`cid="repeat_month"`). |
| `month_day`, `position`, `day_name` | `HTMLSpanElement` | Dynamic label spans inside `repeat_month` options. |
| `ok_btn`, `reset_btn`, `cancel_btn` | `HTMLButtonElement` | Dialog action buttons (`cid="ok_btn"`, `cid="reset_btn"`, `cid="cancel_btn"`). |

## Events

| Event | Type | Description |
| :--- | :--- | :--- |
| `change` | `Event` (`bubbles: true`) | Dispatched when the user clicks **OK** inside the repeat dialog to commit the selected recurrence rule. |

* **Enclosing `<form>` reset:** When placed inside a `<form>`, `connectedCallback()` binds the form's `reset` event to `On_Reset()`, restoring `current_value` to non-recurring defaults and resetting `display_input` to `"Does not repeat"`.

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Open_Dialog()` | — | `void` | Syncs dialog controls from `current_value`, refreshes monthly labels, opens `dlg` as a modal dialog, and focuses `repeat_every`. |
| `Close_Dialog()` | — | `void` | Closes `dlg` if open. |
| `Clear_Weekdays()` | — | `void` | Unchecks all seven weekday checkboxes (`monday`–`sunday`). |
| `Has_Selected_Weekday()` | — | `boolean` | Returns `true` if at least one weekday checkbox is checked. |
| `Select_Default_Weekday()` | — | `void` | Clears weekday checkboxes and checks the weekday matching `start_date` (or today if unset). |
| `Read_Controls()` | — | `RepeatValue` | Reads and normalizes the current draft values from the dialog inputs. |
| `Sync_Controls_From_Value(rule)` | `rule: RepeatValue` | `void` | Populates the dialog controls from `rule` and updates scale visibility. |
| `Update_Scale_Visibility()` | — | `void` | Toggles `repeat_weekdays.hidden` for `SCALE_WEEK` and selects a default weekday when entering weekly mode with none checked. |
| `Update_Display()` | — | `void` | Updates `display_input.value` and `display_input.title` using `Format_Display(current_value)`. |
| `Update_Month()` | — | `void` | Computes day-of-month, ordinal week (`first`–`fifth`), and weekday name from `start_date` and writes them to `month_day`, `position`, and `day_name`. |
| `Layout_HTML()` | — | `string` | Returns the component's inline HTML template string. |
| `Render()` | — | `void` | Renders the template, projects the `header` slot, binds `cid` shortcuts, syncs initial state, and wires listeners. |
| `On_Click_Open()` | — | `void` | Opens the recurrence dialog when `open_btn` or `display_input` is clicked. |
| `On_Click_Ok()` | — | `void` | Commits draft control values into `current_value`, refreshes `display_input`, closes `dlg`, and dispatches `change`. |
| `On_Click_Reset()` | — | `void` | Clears dialog controls to non-recurring defaults without closing `dlg`. |
| `On_Click_Cancel()` | — | `void` | Discards unsaved draft edits by syncing controls back to `current_value` and closes `dlg`. |
| `On_Dialog_Cancel(event)` | `event: Event` | `void` | Prevents default/propagation on `Escape` and invokes `On_Click_Cancel()`. |
| `On_Repeat_Scale_Change(event)` | `event?: Event` | `void` | Promotes `repeat_every` from `0` to `1` on interactive scale changes and calls `Update_Scale_Visibility()`. |
| `On_Weekday_Change(event)` | `event?: Event` | `void` | Marks `weekdays_touched = true` and promotes `repeat_every` from `0` to `1` when checking a day at rate `0`. |
| `On_Reset()` | — | `void` | Resets committed state, hides sub-controls, resets `start_date`, and restores `"Does not repeat"` on parent form reset. |
| `static Default_Value()` | — | `RepeatValue` | Returns a fresh `{ rate: 0, scale: "SCALE_DAY", weekdays: null, month: null }` object. |
| `static Normalize_Value(occurrence)` | `occurrence?: Partial<RepeatValue> \| null` | `RepeatValue` | Sanitizes and normalizes a raw recurrence payload. |
| `static Format_Display(rule)` | `rule?: Partial<RepeatValue> \| null` | `string` | Converts a recurrence rule into a human-readable display string. |

## CSS Custom Properties (`style.css`)

| Variable | Fallback | Purpose |
| :--- | :--- | :--- |
| `--repeat-border-color` | `var(--red, #ccc)` | Underline border color of `.repeat-summary`. |
| `--repeat-focus-color` | `var(--white, currentColor)` | Focused underline border color of `.repeat-summary`. |
| `--repeat-icon-color` | `var(--white, currentColor)` | Color of the inline repeat SVG icon inside `.repeat-open-btn`. |
| `--repeat-accent-color` | `var(--orange, currentColor)` | Hover/focus highlight color of `.repeat-open-btn`. |
