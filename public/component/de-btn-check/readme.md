# `<de-btn-check>` (`DeBtnCheck`)

![de-btn-check preview](./preview.png)

A reusable, frameworkless toggleable icon check-button Web Component extracted from TempusToi's task check button. It renders an accessible `<button type="button">` with an SVG checkbox icon that toggles between unchecked and checked states, updates `title`, `alt`, `aria-pressed`, and the `.checked` host class, and dispatches a bubbling `change` `CustomEvent` on user clicks.

*Interactive preview:* [preview.html](./preview.html)

## Usage

### Import & Stylesheet

```html
<link rel="stylesheet" href="/component/de-btn-check/style.css">
```

```javascript
import "/component/de-btn-check/index.js";
```

### HTML

```html
<de-btn-check
  id="done_btn"
  label-unchecked="Complete"
  label-checked="Mark incomplete"
></de-btn-check>

<de-btn-check
  id="sound_btn"
  label="Sound"
  label-unchecked="Enable Sound"
  label-checked="Disable Sound"
></de-btn-check>

<de-btn-check checked></de-btn-check>
<de-btn-check disabled></de-btn-check>
```

### JavaScript

```javascript
done_btn.addEventListener("change", (e) =>
{
  console.log("Checked state:", e.detail.checked);
});

// Programmatic control (.checked and .value are aliases)
done_btn.checked = true;
console.log(done_btn.value); // true

done_btn.Toggle(); // returns false
```

## Slots

None.

## Attributes

| Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `checked` | `boolean` | `false` | When present (unless `"false"`), renders the button in the checked state. |
| `disabled` | `boolean` | `false` | When present (unless `"false"`), disables user clicks. |
| `label` | `string` | `""` | Optional static visible text label rendered inside the button before the check icon (e.g., `"Sound"`). Inside `<de-toolbar-menu>`, the icon aligns to the left of the label. |
| `show-label` | `boolean` | `false` | When present (and no static `label` is set), renders `label-unchecked` / `label-checked` as a dynamic visible label that switches with the checked state (e.g., `"Pause"` ↔ `"Resume"`). Automatically enabled when unpinned inside `<de-toolbar-menu compact>`'s popover, while pinned `<de-btn-check pin>` items stay icon-only by default. |
| `close-menu` | `boolean` | `false` | When present, clicking closes any enclosing compact `<de-toolbar-menu>` popover (otherwise the popover stays open on toggle). |
| `event-id` | `string` | `""` | Optional CustomEvent name also dispatched on click (in addition to `change`), carrying `{ checked, value, data }` where `data` inherits an enclosing `<de-toolbar-menu>`'s `event_data`. |
| `label-unchecked` | `string` | `"Complete"` | Tooltip `title` and icon `alt` used while unchecked. |
| `label-checked` | `string` | `"Mark incomplete"` | Tooltip `title` and icon `alt` used while checked. |
| `src-unchecked` | `string` | `"/images/checkbox-unchecked.svg"` | Icon image URL shown while unchecked. |
| `src-checked` | `string` | `"/images/checkbox-checked.svg"` | Icon image URL shown while checked. |

## Rendered DOM Structure

```html
<de-btn-check>
  <button cid="btn_elem" class="check-btn img" type="button" title="Complete" aria-pressed="false">
    <span cid="label_elem" class="check-btn-label" hidden></span>
    <img cid="img_elem" src="/images/checkbox-unchecked.svg" alt="Complete">
  </button>
</de-btn-check>
```

## Properties

| Property | Access | Type | Description |
| :--- | :--- | :--- | :--- |
| `checked` | Read / Write | `boolean` | Gets or sets the checked state and refreshes the icon/accessibility attributes. |
| `value` | Read / Write | `boolean` | Alias for `checked`. |
| `disabled` | Read / Write | `boolean` | Gets or sets the disabled state. |
| `label` | Read / Write | `string` | Gets or sets the optional static visible label rendered before the check icon. |
| `show_label` | Read / Write | `boolean` | Gets or sets whether dynamic `label-unchecked`/`label-checked` text is visibly rendered. |
| `close_menu` | Read / Write | `boolean` | Gets or sets whether clicking closes an enclosing compact `<de-toolbar-menu>` popover. |
| `rendered` | Read | `boolean` | `true` once `Render()` has completed. |
| `btn_elem` | Read | `HTMLButtonElement` | Inner `<button>` element (`cid="btn_elem"`). |
| `label_elem` | Read | `HTMLSpanElement` | Optional text label span (`cid="label_elem"`). |
| `img_elem` | Read | `HTMLImageElement` | Inner `<img>` icon element (`cid="img_elem"`). |

## Events

| Event | Type | Detail | Description |
| :--- | :--- | :--- | :--- |
| `change` | `CustomEvent` (`bubbles: true, composed: true`) | `{ checked: boolean, value: boolean }` | Dispatched when the user clicks the button to toggle state. |
| `<event-id>` | `CustomEvent` (`bubbles: true, composed: true`) | `{ checked: boolean, value: boolean, data: * }` | Dispatched when `event-id` is set (and differs from `"change"`); `data` is the enclosing `<de-toolbar-menu>`'s `event_data` or `null`. |

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Toggle()` | — | `boolean` | Flips `checked` state, refreshes the display, and returns the new boolean value. |
| `Update_Display()` | — | `void` | Syncs host classes (`.checked`, `.disabled`), `btn_elem` attributes (`title`, `aria-pressed`, `disabled`), and `img_elem` (`src`, `alt`). |
| `Get_Attr(attr_name, fallback)` | `attr_name: string`, `fallback: string` | `string` | Returns the host attribute value or `fallback` when absent/empty. |
| `Layout_HTML()` | — | `string` | Returns the inline HTML template string. |
| `Render()` | — | `void` | Renders the template, binds `cid` shortcuts, applies initial attributes/pending state, and registers the click listener. |

## CSS Custom Properties (`style.css`)

| Variable | Fallback | Purpose |
| :--- | :--- | :--- |
| `--btn-check-bg` | `var(--orange, #E39828)` | Button background fill. |
| `--btn-check-color` | `var(--green, #0B3F30)` | Button foreground color. |
| `--btn-check-icon-size` | `24px` | Width and height of the checkbox icon. |
| `--btn-check-font-size` | `0.9rem` | Font size of the optional visible label when `label` is set. |
