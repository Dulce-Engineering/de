# `<de-event-dlg>`

![de-event-dlg preview](./preview.png)

Modal dialog Web Component for creating and editing dated/recurring events in the TempusToi PWA.

## Usage

```html
<de-event-dlg id="timer_edit_dlg"></de-event-dlg>
```

```javascript
import "../component/de-event-dlg/index.js";

timer_edit_dlg.addEventListener("ok", (e) => {
  const timer_data = timer_edit_dlg.value; // also available as e.detail
});

// Create a new timer
timer_edit_dlg.Show_Modal(null);

// Edit an existing timer
timer_edit_dlg.Show_Modal(existing_timer);
```

## API

- **`value` (getter / setter)**: Reads and writes `{ title, description, time, recurrence }` to/from the form fields. Setting `null` resets the form.
- **`Show_Modal(timer)`**: Opens the modal dialog. When `timer` is provided (including `null`), updates `value` and sets the header to `"Edit Event"` or `"Create Event"`.
- **`Close()`**: Closes the modal dialog.
- **`ok` event**: Dispatched as a `CustomEvent` when OK is clicked (`event.detail` holds the current `value`).
