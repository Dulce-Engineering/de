# `<de-input-int>` (`DeInputInt`)

![de-input-int preview](./preview.png)

A reusable, frameworkless Web Component for entering non-negative / positive integer values. It renders a native `<input type="number" min="0" step="1">` alongside quick-add buttons (`+1`, `+2`, `+5`, `+10`, `+20`, `+50`) and a `Reset` button that sets the value to `0`. The `.value` property accepts and returns `null` when empty.

*Interactive preview:* [preview.html](./preview.html)

## Usage

### Import & Stylesheet

```html
<link rel="stylesheet" href="/component/de-input-int/style.css">
```

```javascript
import "/component/de-input-int/index.js";
```

### HTML

```html
<de-input-int id="days_input" placeholder="Days"></de-input-int>
<de-input-int id="mins_input" placeholder="Minutes" value="25" max="59"></de-input-int>
```

### JavaScript

```javascript
// Empty / unset state
days_input.value = null;
console.log(days_input.value); // null

// Quick-add from null (treats null as 0)
days_input.Add(5);
console.log(days_input.value); // 5

// Reset to 0
days_input.Reset();
console.log(days_input.value); // 0

// Listen for user updates
days_input.addEventListener("change", () =>
{
  console.log("Updated integer:", days_input.value);
});
```

## Slots

None.

## Attributes

| Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `value` | `string` | `""` (`null`) | Optional initial non-negative integer value. Empty or invalid values normalize to `null`. |
| `placeholder` | `string` | — | Optional placeholder text forwarded to the inner `<input type="number">`. |
| `max` | `string` | — | Optional non-negative integer upper bound enforced on typing, programmatic assignment, and `+step` increments. |

## Rendered DOM Structure

```html
<de-input-int>
  <input cid="input_elem" class="int-input" type="number" min="0" step="1" inputmode="numeric">
  <div class="int-btns">
    <button cid="add_1_btn" type="button" class="int-add-btn" data-step="1">+1</button>
    <button cid="add_2_btn" type="button" class="int-add-btn" data-step="2">+2</button>
    <button cid="add_5_btn" type="button" class="int-add-btn" data-step="5">+5</button>
    <button cid="add_10_btn" type="button" class="int-add-btn" data-step="10">+10</button>
    <button cid="add_20_btn" type="button" class="int-add-btn" data-step="20">+20</button>
    <button cid="add_50_btn" type="button" class="int-add-btn" data-step="50">+50</button>
    <button cid="reset_btn" type="button" class="int-reset-btn" title="Reset to 0" aria-label="Reset to 0">Reset</button>
  </div>
</de-input-int>
```

## Properties

| Property | Access | Type | Description |
| :--- | :--- | :--- | :--- |
| `value` | Read / Write | `number \| null` | Gets or sets the current non-negative integer (`>= 0`), or `null` when empty/unset. |
| `rendered` | Read | `boolean` | `true` once `Render()` has populated the DOM and wired listeners. |
| `int_value` | Internal | `number \| null` | Backing normalized integer value or `null`. |
| `input_elem` | Read | `HTMLInputElement` | Native `<input type="number">` element (`cid="input_elem"`). |
| `add_1_btn` .. `add_50_btn` | Read | `HTMLButtonElement` | Quick-add buttons (`+1`, `+2`, `+5`, `+10`, `+20`, `+50`). |
| `reset_btn` | Read | `HTMLButtonElement` | Button that resets `value` to `0` (`cid="reset_btn"`). |

## Events

| Event | Type | Description |
| :--- | :--- | :--- |
| `input` | `Event` (`bubbles: true`) | Fires when the user types in `input_elem` or modifies the value via `+step` / `Reset` buttons. |
| `change` | `Event` (`bubbles: true`) | Fires when the user commits an edit in `input_elem` or modifies the value via `+step` / `Reset` buttons. |

* **Enclosing `<form>` reset:** When placed inside a `<form>`, `connectedCallback()` binds the form's `reset` event to `On_Form_Reset()`, restoring `value` to the initial `value` attribute (or `null` if none was set).

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Add(step)` | `step: number` | `number \| null` | Adds a positive integer `step` to the current value (treating `null` as `0`) and clamps to `max` if set. |
| `Reset()` | — | `number` | Sets `value` to `0`. |
| `Clear()` | — | `null` | Clears `value` to `null` (empty input). |
| `Get_Max()` | — | `number \| null` | Returns the normalized `max` attribute value or `null`. |
| `Sync_Input()` | — | `void` | Updates `input_elem.value` to match `int_value` (`""` when `null`). |
| `Sync_Attributes()` | — | `void` | Forwards `placeholder` and `max` host attributes onto `input_elem`. |
| `Layout_HTML()` | — | `string` | Returns the component's inline HTML template string. |
| `Render()` | — | `void` | Renders the template, binds `cid` shortcuts, applies attributes/pending value, and wires listeners. |
| `static Normalize_Value(v, max_value)` | `v: number \| string \| null \| undefined`, `max_value?: number \| null` | `number \| null` | Normalizes a raw value to a non-negative integer (`>= 0`) or `null`, clamping to `max_value` when set. |

## CSS Custom Properties (`style.css`)

| Variable | Fallback | Purpose |
| :--- | :--- | :--- |
| `--int-reset-bg` | `transparent` | Background color of `.int-reset-btn`. |
| `--int-reset-color` | `var(--orange, currentColor)` | Text color of `.int-reset-btn`. |
| `--int-reset-border` | `var(--orange, currentColor)` | Border color of `.int-reset-btn`. |
| `--int-reset-hover-bg` | `var(--orange, currentColor)` | Hover/focus background of `.int-reset-btn`. |
| `--int-reset-hover-color` | `var(--green, #fff)` | Hover/focus text color of `.int-reset-btn`. |
