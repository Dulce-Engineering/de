# de-task

![de-task preview](./preview.png)

> Interactive preview: [preview.html](./preview.html)

`de-task` is a Web Component (`DeTask`) that encapsulates the display and interaction logic for an individual task item in the TempusToi PWA.

It renders the task title with a reserved smaller section above it to display the formatted date and time when the task was completed, alongside a `<de-toolbar-menu>` action bar containing `<de-toolbar-btn>` controls (view, edit, delete) and a `<de-btn-check>` completion toggle.

---

## Usage

### HTML

```html
<link rel="stylesheet" href="/component/de-btn-check/style.css">
<link rel="stylesheet" href="/component/de-toolbar-menu/style.css">
<link rel="stylesheet" href="./component/de-task/style.css">
<script type="module" src="./component/de-task/index.js"></script>

<!-- Task Container -->
<de-task id="task_1"></de-task>
```

### JavaScript

```javascript
import DeTask from "./component/de-task/index.js";

const taskElem = document.querySelector("#task_1");

// Assign a task data object
taskElem.value = {
  id: "task-1",
  title: "Prepare sprint release notes",
  description: "Summarize completed features and update the changelog.",
  created_at: Date.now(),
  updated_at: Date.now(),
  completed_at: null
};

// Listen for custom component events
taskElem.addEventListener("view", (e) => {
  console.log("View task:", e.detail.task);
});

taskElem.addEventListener("edit", (e) => {
  console.log("Edit task:", e.detail.task);
});

taskElem.addEventListener("check", (e) => {
  console.log("Toggled task completion:", e.detail.task);
});

taskElem.addEventListener("delete", (e) => {
  console.log("Delete task:", e.detail.task);
});
```

---

## Properties & DOM Shortcuts

| Property | Type | Description |
|---|---|---|
| `value` | `Task \| null` | Gets or sets the task data object. Setting it refreshes the title, completion timestamp, and checked state. |
| `task` | `Task \| null` | Reference to the current task data object. |
| `title_elem` | `HTMLElement` | Shortcut reference (`cid="title_elem"`) to the header `<label>` container. |
| `completed_elem` | `HTMLElement` | Shortcut reference (`cid="completed_elem"`) to the reserved smaller section above the title showing the formatted completion date and time. |
| `title_text_elem` | `HTMLElement` | Shortcut reference (`cid="title_text_elem"`) to the element displaying the task title string. |
| `menu_elem` | `DeToolbarMenu` | Shortcut reference (`cid="menu_elem"`) to the `<de-toolbar-menu>` action bar holding view, edit, check, and delete controls. |
| `check_btn` | `DeBtnCheck` | Shortcut reference (`cid="check_btn"`) to the `<de-btn-check>` completion toggle component inside `menu_elem`. |

### `Task` Data Model

```typescript
interface Task {
  id?: number | string;
  title?: string;
  description?: string | null;
  created_at?: number;   // Creation timestamp in milliseconds
  updated_at?: number;   // Last update timestamp in milliseconds
  completed_at?: number | null; // Completion timestamp in milliseconds, or null when incomplete
}
```

---

## Events

| Event | Type | Detail | Description |
|---|---|---|---|
| `view` | `CustomEvent` | `{ task: Task }` | Dispatched when the user clicks the view/zoom button. |
| `edit` | `CustomEvent` | `{ task: Task }` | Dispatched when the user clicks the edit button. |
| `check` | `CustomEvent` | `{ task: Task }` | Dispatched after the user clicks the check/uncheck button and `task.completed_at` is toggled. |
| `delete` | `CustomEvent` | `{ task: Task }` | Dispatched when the user clicks the delete button. |

---

## Methods

| Method | Parameters | Returns | Description |
|---|---|---|---|
| `Layout_HTML()` | None | `string` | Returns the inline HTML template string for the task header and button bar. |
| `Render()` | None | `void` | Synchronously renders `Layout_HTML()`, establishes `cid` shortcuts, attaches event listeners, and applies any pending task value. Invoked automatically in `connectedCallback()`. |
| `Update()` | None | `void` | Updates the title, completion timestamp, and checked button/visual state. |
| `Render_Title()` | None | `void` | Updates `completed_elem` and `title_text_elem` from `this.task`. |
| `Update_Completed_State()` | None | `void` | Toggles `.completed` on the host element and syncs `check_btn.checked`. |
| `Is_Completed()` | None | `boolean` | Returns `true` when `this.task.completed_at` is set. |
| `Set_Completed(completed_at)` | `completed_at: number \| null` | `void` | Sets or clears `this.task.completed_at` and updates the component display. |
| `Toggle_Completed()` | None | `boolean` | Toggles completion state (`Date.now()` vs. `null`) and returns the resulting completion state. |
| `DeTask.Format_Completed_At(completed_at)` | `completed_at: number \| null` | `string` | Static helper that formats a completion timestamp into a localized date and time string. |

---

## Styling

Component styling is defined in [`style.css`](./style.css) and integrates with TempusToi CSS custom properties:
- `var(--orange)`: Accent color for buttons, dashed top borders, and text.
- `var(--green)`: Button icon/text contrast tone.
- `de-task.completed`: Strikes through and dims `[cid="title_text_elem"]` when completed.
