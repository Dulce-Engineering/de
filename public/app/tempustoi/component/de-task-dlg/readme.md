# `<de-task-dlg>`

Modal dialog Web Component for creating and editing tasks (`title` and `description`) in the TempusToi PWA.

## Usage

```html
<de-task-dlg id="task_edit_dlg"></de-task-dlg>
```

```javascript
import "../component/de-task-dlg/index.js";

task_edit_dlg.addEventListener("ok", (e) => {
  const task_data = task_edit_dlg.value; // also available as e.detail
});

// Create a new task
task_edit_dlg.Show_Modal(null);

// Edit an existing task
task_edit_dlg.Show_Modal(existing_task);
```

## API

- **`value` (getter / setter)**: Reads and writes `{ title, description }` to/from the form fields. Setting `null` resets the form.
- **`Show_Modal(task)`**: Opens the modal dialog. When `task` is provided (including `null`), updates `value` and sets the header to `"Edit Task"` or `"Create Task"`.
- **`Close()`**: Closes the modal dialog.
- **`ok` event**: Dispatched as a `CustomEvent` when OK is clicked (`event.detail` holds the current `value`).
