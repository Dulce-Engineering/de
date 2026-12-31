# `<de-input-repeat>` (`DeInputRepeat`)

A frameworkless Web Component for configuring event and timer recurrence rules—supporting repeat intervals (`rate`), time scales (`days`, `weeks`, `months`, `years`), weekly weekday multi-selection, and monthly recurrence mode metadata.

## Usage

### Import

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

// Load an existing recurrence rule
repeat_input.date = Date.now();
repeat_input.value =
{
  rate: 1,
  scale: "SCALE_WEEK",
  weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_FRIDAY"],
  month: null
};

// Read the current recurrence rule
const rule = repeat_input.value;
// -> { rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_FRIDAY"], month: null }

// Reset to non-recurring defaults (rate: 0, scale: "SCALE_DAY")
repeat_input.value = null;
```

## Slots

| Slot | Description |
| :--- | :--- |
| `header` | Optional inline content prepended inside the primary `"Repeat every"` `<label>` (commonly used for an info tooltip trigger and popover). |

## Attributes

None. All configuration is managed through JavaScript properties (`.value`, `.date`) and slotted content.

## Value Schema (`RepeatValue`)

Reading `.value` returns an object with the following shape:

| Field | Type | Description |
| :--- | :--- | :--- |
| `rate` | `number` | Non-negative integer interval (`0` indicates no recurrence / one-time). |
| `scale` | `"SCALE_DAY" \| "SCALE_WEEK" \| "SCALE_MONTH" \| "SCALE_YEAR"` | Recurrence time unit. |
| `weekdays` | `string[] \| null` | Array of selected `WEEKDAYS_*` values (ordered Monday–Sunday) when `scale === "SCALE_WEEK"` and at least one day is checked; otherwise `null`. |
| `month` | `"MONTH_DAY" \| "MONTH_WEEK" \| null` | Selected monthly mode when `scale === "SCALE_MONTH"`; otherwise `null`. |

### Valid `WEEKDAYS_*` Values

`WEEKDAYS_MONDAY`, `WEEKDAYS_TUESDAY`, `WEEKDAYS_WEDNESDAY`, `WEEKDAYS_THURSDAY`, `WEEKDAYS_FRIDAY`, `WEEKDAYS_SATURDAY`, `WEEKDAYS_SUNDAY`

*(When assigning `.value`, `occurrence.weekdays` may be either an array of `WEEKDAYS_*` strings or a comma-separated string.)*

## Rendered DOM Structure

```html
<de-input-repeat>
  <div>
    <label><!-- slot="header" -->Repeat every</label>
    <input cid="repeat_every" type="number" min="0" value="0">
    <select cid="repeat_scale">
      <option value="SCALE_DAY">days</option>
      <option value="SCALE_WEEK">weeks</option>
      <option value="SCALE_MONTH">months</option>
      <option value="SCALE_YEAR">years</option>
    </select>
  </div>

  <div cid="repeat_weekdays" hidden>
    <label>Repeat on</label>
    <div class="weekdays">
      <label class="day"><input cid="monday" value="WEEKDAYS_MONDAY" type="checkbox"> Monday</label>
      <label class="day"><input cid="tuesday" value="WEEKDAYS_TUESDAY" type="checkbox"> Tuesday</label>
      <label class="day"><input cid="wednesday" value="WEEKDAYS_WEDNESDAY" type="checkbox"> Wednesday</label>
      <label class="day"><input cid="thursday" value="WEEKDAYS_THURSDAY" type="checkbox"> Thursday</label>
      <label class="day"><input cid="friday" value="WEEKDAYS_FRIDAY" type="checkbox"> Friday</label>
      <label class="day"><input cid="saturday" value="WEEKDAYS_SATURDAY" type="checkbox"> Saturday</label>
      <label class="day"><input cid="sunday" value="WEEKDAYS_SUNDAY" type="checkbox"> Sunday</label>
    </div>
  </div>

  <select cid="repeat_month" hidden>
    <option value="MONTH_DAY">Monthly on day <span cid="month_day"></span></option>
    <option value="MONTH_WEEK">Monthly on the <span cid="position"></span> <span cid="day_name"></span></option>
  </select>
</de-input-repeat>
```

## Properties

### Public Properties

| Property | Access | Type | Description |
| :--- | :--- | :--- | :--- |
| `value` | Read / Write | `RepeatValue \| null` | Gets the current recurrence configuration object, or populates/resets internal controls when set. |
| `date` | Write-only | `number \| string \| Date \| null` | Sets the anchor start date (`"YYYY-MM-DD"`, epoch ms, or `Date`), updates monthly labels, and auto-selects the matching weekday if `SCALE_WEEK` is active and untouched. |

### Internal State & `cid` DOM Shortcuts

| Property | Type | Description |
| :--- | :--- | :--- |
| `start_date` | `number \| string \| Date \| null` | Backing anchor start date timestamp/value. |
| `weekdays_touched` | `boolean` | Set to `true` after user checkbox edits or loading explicit weekdays via `.value`, preventing `set date` from overwriting selections. |
| `repeat_every` | `HTMLInputElement` | Numeric repeat interval input (`cid="repeat_every"`). |
| `repeat_scale` | `HTMLSelectElement` | Recurrence unit dropdown (`cid="repeat_scale"`). |
| `repeat_weekdays` | `HTMLDivElement` | Wrapper for the weekly weekday picker (`cid="repeat_weekdays"`). |
| `monday` .. `sunday` | `HTMLInputElement` | Individual weekday `<input type="checkbox">` controls. |
| `repeat_month` | `HTMLSelectElement` | Monthly recurrence mode selector (`cid="repeat_month"`). |
| `month_day`, `position`, `day_name` | `HTMLSpanElement` | Dynamic label spans inside `repeat_month` options. |

## Events

* **Dispatched events:** `DeInputRepeat` does not dispatch custom events directly. Native `input` and `change` events from its internal `<input>` and `<select>` controls bubble normally through the light DOM.
* **Listened form events:** When placed inside a `<form>`, `connectedCallback()` binds the form's `reset` event to `On_Reset()`, clearing weekday selections, hiding sub-controls, and resetting `start_date` to `Date.now()`.

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Clear_Weekdays()` | — | `void` | Unchecks all seven weekday checkboxes (`monday`–`sunday`). |
| `Has_Selected_Weekday()` | — | `boolean` | Returns `true` if at least one weekday checkbox is checked. |
| `Select_Default_Weekday()` | — | `void` | Clears weekday checkboxes and checks the weekday matching `start_date` (or today if unset). |
| `On_Repeat_Scale_Change()` | — | `void` | Toggles `repeat_weekdays.hidden` for `SCALE_WEEK` and selects a default weekday when entering weekly mode with none checked. |
| `On_Weekday_Change()` | — | `void` | Marks `weekdays_touched = true` when any weekday checkbox changes. |
| `On_Reset()` | — | `void` | Resets internal weekday state, hides sub-controls, resets `start_date`, and refreshes monthly labels on parent `<form>` reset. |
| `Update_Month()` | — | `void` | Computes day-of-month, ordinal week (`first`–`fifth`), and weekday name from `start_date` and writes them to `month_day`, `position`, and `day_name`. |
| `Render()` | — | `void` | Renders the inline template, projects the `header` slot via `Utils.toDocument()`, binds `cid` shortcuts, and registers control listeners. |
| `connectedCallback()` | — | `void` | Lifecycle hook that calls `Render()` and attaches the enclosing form's `reset` listener. |

## Styling Hooks & Known Notes

* **CSS Hooks:** Target `de-input-repeat`, `input[cid="repeat_every"]`, `select[cid="repeat_scale"]`, `[cid="repeat_weekdays"]`, `.weekdays`, and `.day` from your page or component stylesheet (there is no bundled `style.css` in `de-input-repeat/`).
* **Monthly selector note:** `repeat_month` is currently rendered with the `hidden` attribute and is not yet toggled visible by `On_Repeat_Scale_Change()` when `SCALE_MONTH` is chosen (also note that HTML `<option>` elements do not preserve child `<span>` tags across all parsers, so monthly option labels should be updated via `option.textContent` when surfacing the monthly selector in UI improvements).
