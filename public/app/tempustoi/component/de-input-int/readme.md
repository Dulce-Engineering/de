# DeInputInt

![de-input-int preview](./preview.png)

`de-input-int` (`DeInputInt`) is a narrow, vertically stacked positive-integer input component styled for TempusToi. It displays the current positive integer value (or `—` when `null`) above rounded orange increment buttons (`+1`, `+2`, `+5`, `+10`, `+20`, `+50`) and a `Clear` button, sized as thinly as possible so multiple controls can sit side by side.

## Usage

### HTML

```html
<link rel="stylesheet" href="./component/de-input-int/style.css">
<script type="module" src="./component/de-input-int/index.js"></script>

<de-input-int id="days_input"></de-input-int>
<de-input-int id="hours_input" value="12"></de-input-int>
```

### JavaScript

```javascript
import "./component/de-input-int/index.js";

const input = document.getElementById("days_input");
input.value = 5;
console.log(input.value); // 5

input.addEventListener("change", () => {
  console.log("Updated value:", input.value);
});
```

## Slots

None.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `value` | `string` | Optional initial positive integer value. Non-positive or non-integer values normalize to `null`. |

## Fields

| Property | Type | Description |
|---|---|---|
| `value` | `number \| null` | Gets or sets the current positive integer value (`null` when unset). |
| `value_elem` | `HTMLElement` | Display element showing the current value or `—`. |
| `inc_1_btn` .. `inc_50_btn` | `HTMLButtonElement` | Increment buttons for `+1`, `+2`, `+5`, `+10`, `+20`, and `+50`. |
| `clear_btn` | `HTMLButtonElement` | Button that resets `value` to `null`. |

## Events

| Event | Type | Description |
|---|---|---|
| `change` | `Event` (bubbles) | Fired whenever the user increments the value or clears a non-null value. |

## Methods

| Method | Parameters | Returns | Description |
|---|---|---|---|
| `Increment(step)` | `step: number` | `void` | Adds a positive integer `step` to the current value (treating `null` as `0`). |
| `Clear()` | — | `void` | Resets `value` to `null`. |
| `Layout_HTML()` | — | `string` | Returns the component's inline HTML template string. |
| `Render()` | — | `void` | Renders the template, binds `cid` shortcuts, and registers button listeners. |
| `Update_Display()` | — | `void` | Refreshes `value_elem` to display the current value or `—`. |
| `static Normalize_Value(v)` | `v: number \| string \| null \| undefined` | `number \| null` | Normalizes a value into a positive integer or `null`. |
