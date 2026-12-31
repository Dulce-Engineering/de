# `<de-timer-dlg>` (`DeTimerDlg`)

![de-timer-dlg preview](./preview.png)

Modal dialog Web Component for creating and editing standalone duration timers (`title`, `description`, and `time` in milliseconds via `<de-input-period>`) in the TempusToi PWA.

*Interactive preview:* [preview.html](./preview.html)

## Usage

### Import & Stylesheets

```html
<link rel="stylesheet" href="/component/de-input-int/style.css">
<link rel="stylesheet" href="/component/de-input-period/style.css">
<link rel="stylesheet" href="./component/de-timer-dlg/style.css">
```

```html
<de-timer-dlg id="timer_dlg"></de-timer-dlg>
```

```javascript
import "../component/de-timer-dlg/index.js";

timer_dlg.addEventListener("ok", (e) =>
{
  const timer_data = timer_dlg.value; // { title, description, time (int millis) }
});

// Create a new timer
timer_dlg.Show_Modal(null);

// Edit an existing timer
timer_dlg.Show_Modal({ id: "t1", title: "Focus Sprint", description: "Deep work", time: Date.now() + 1500000 });
```

## Slots

None.

## Attributes

None.

## Properties

| Property | Access | Type | Description |
| :--- | :--- | :--- | :--- |
| `value` | Read / Write | `{ title: string, description: string \| null, time: number }` | Reads and writes timer form fields (`time` is the target occurrence epoch timestamp in milliseconds, computed as `Date.now() + duration`). Setting `null` resets the form. |
| `timer` | Read | `Object \| null` | Original timer record being edited, or `null` when creating a new timer. |
| `dlg` | Read | `HTMLDialogElement` | Underlying `<dialog>` element (`cid="dlg"`). |
| `form_elem` | Read | `HTMLFormElement` | Underlying `<form method="dialog">` (`cid="form_elem"`). |
| `header_elem` | Read | `HTMLElement` | Dialog header element (`cid="header_elem"`). |
| `title_input` | Read | `HTMLInputElement` | Timer title input (`cid="title_input"`). |
| `description_input` | Read | `HTMLTextAreaElement` | Timer description textarea (`cid="description_input"`). |
| `duration_input` | Read | `DeInputPeriod` | `<de-input-period>` duration input (`cid="duration_input"`). |
| `ok_btn`, `clr_btn`, `cancel_btn` | Read | `HTMLButtonElement` | Dialog submit/reset/cancel buttons. |

## Events

| Event | Detail | Description |
| :--- | :--- | :--- |
| `ok` | `{ title, description, time }` | Dispatched as a `CustomEvent` when **OK** is clicked. |

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Show_Modal(timer)` | `timer?: Object \| null` | `void` | Updates `value` when an argument is passed, sets header to `"Edit Timer"` or `"Create Timer"`, and opens the modal dialog. |
| `Close()` | — | `void` | Closes the modal dialog. |
| `Layout_HTML()` | — | `string` | Returns the component's inline HTML template string. |
| `Render()` | — | `void` | Renders the template, binds `cid` shortcuts, and registers listeners. |
