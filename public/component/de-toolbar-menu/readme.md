# `de-toolbar-menu` (`DeToolbarMenu`, `DeToolbarBtn`)

![de-toolbar-menu preview](./preview.png)

> Interactive preview: [preview.html](./preview.html)

Reusable Web Component pair (`<de-toolbar-menu>` and `<de-toolbar-btn>`) for rendering configurable icon/label action toolbars in either an **inline horizontal layout** or a **compact native HTML Popover dropdown menu** (`<dialog popover>`).

---

## Usage

### 1. Import Component & Styles

```html
<link rel="stylesheet" href="/component/de-toolbar-menu/style.css">
<script type="module" src="/component/de-toolbar-menu/index.js"></script>
```

Or import from JavaScript:

```javascript
import DeToolbarMenu, { DeToolbarBtn } from "/component/de-toolbar-menu/index.js";
```

### 2. Inline Toolbar (Built-in Actions)

Enable built-in actions via `show-<id>` attributes and optionally add text labels/tooltips via `label-<id>`:

```html
<de-toolbar-menu
  id="item_menu"
  show-add
  show-edit label-edit="Edit Item"
  show-copy label-copy="Duplicate"
  show-delete label-delete="Delete Item"
></de-toolbar-menu>
```

### 3. Compact Popover Menu with `<de-toolbar-btn>` and `<de-btn-check>` Items

Add the `compact` attribute to collapse actions behind a menu trigger button and native `<dialog popover>`. Pre-existing child nodes (such as `<de-toolbar-btn>` or `<de-btn-check>` elements) are moved into the popover `<main>` container automatically:

```html
<link rel="stylesheet" href="/component/de-btn-check/style.css">
<link rel="stylesheet" href="/component/de-toolbar-menu/style.css">
<script type="module" src="/component/de-btn-check/index.js"></script>
<script type="module" src="/component/de-toolbar-menu/index.js"></script>

<de-toolbar-menu id="row_menu" compact>
  <de-btn-check cid="sound_btn" event-id="sound" label="Sound Alerts" checked></de-btn-check>
  <de-toolbar-btn event-id="status" btn-label="Update Status" btn-img="/component/de-toolbar-menu/image/note-add.svg"></de-toolbar-btn>
  <de-toolbar-btn event-id="edit" btn-label="Edit Entry" btn-img="/component/de-toolbar-menu/image/edit.svg"></de-toolbar-btn>
  <de-toolbar-btn event-id="delete" btn-label="Delete Entry" btn-img="/component/de-toolbar-menu/image/delete.svg"></de-toolbar-btn>
</de-toolbar-menu>
```

When placed inside `<de-toolbar-menu>`, `<de-btn-check>` items:
- Align their checkbox icon on the **left** to line up cleanly with sibling toolbar buttons.
- **Keep the `compact` popover open** when toggled so users can see the checkbox flip and toggle multiple options in one visit.
- Dispatch both `change` (`{ checked, value }`) and, if `event-id` is set, a bubbling `<event-id>` event carrying `{ checked, value, data: menu.event_data }`.

### 4. Handling Events & `event_data`

Attach `event_data` to carry the associated record payload in `event.detail` when any action is triggered:

```javascript
item_menu.event_data = { id: 42, title: "Quarterly Report" };

item_menu.addEventListener("edit", (e) => {
  console.log("Edit clicked:", e.detail);
});

item_menu.addEventListener("delete", (e) => {
  console.log("Delete clicked:", e.detail);
});
```

---

## Attributes

### `<de-toolbar-menu>`

| Attribute | Type | Default | Description |
|---|---|---|---|
| `compact` | boolean | `false` | Renders a menu icon trigger button and places children + built-in buttons inside a `<dialog popover>`. |
| `img-base` | string | `"/component/de-toolbar-menu/image"` | Base URL path used to resolve built-in SVG icon filenames (trailing slashes trimmed). |
| `show-<id>` | boolean | `false` | Enables the matching built-in action button (see table below). |
| `label-<id>` | string | `""` | Sets both the button's `title` tooltip and visible `<span class="label">` text for the matching action. |

#### Built-in Action IDs

| Action ID | Attribute | Label Attribute | Bundled SVG |
|---|---|---|---|
| `list` | `show-list` | `label-list` | `list.svg` |
| `status` | `show-status` | `label-status` | `note-add.svg` |
| `download` | `show-download` | `label-download` | `download.svg` |
| `upload` | `show-upload` | `label-upload` | `upload.svg` |
| `ai` | `show-ai` | `label-ai` | `robot.svg` |
| `attach` | `show-attach` | `label-attach` | `attach.svg` |
| `gencv` | `show-gencv` | `label-gencv` | `guide.svg` |
| `genletter` | `show-genletter` | `label-genletter` | `mail.svg` |
| `filter` | `show-filter` | `label-filter` | `filter-1.svg` |
| `sort` | `show-sort` | `label-sort` | `sort.svg` |
| `remove` | `show-remove` | `label-remove` | `remove.svg` |
| `view` | `show-view` | `label-view` | `zoom.svg` |
| `edit` | `show-edit` | `label-edit` | `edit.svg` |
| `copy` | `show-copy` | `label-copy` | `copy.svg` |
| `add` | `show-add` | `label-add` | `add.svg` |
| `delete` | `show-delete` | `label-delete` | `delete.svg` |

### `<de-toolbar-btn>`

| Attribute | Type | Default | Description |
|---|---|---|---|
| `event-id` | string | `"action"` | CustomEvent name dispatched on click; also names the inner button shortcut (`<event-id>_btn`). |
| `btn-label` | string | `""` | Visible button label text and `title` tooltip. |
| `btn-img` | string | `""` | Optional icon URL rendered inside the button before the label. |

---

## Properties & DOM Shortcuts

### `DeToolbarMenu`

| Property | Type | Description |
|---|---|---|
| `event_data` | `*` | Arbitrary payload attached to `event.detail` when built-in or child `<de-toolbar-btn>` buttons fire. |
| `singular_title` | `string \| null` | Optional singular entity name appended by `Render_Title(title, "singular")`. |
| `plural_title` | `string \| null` | Optional plural entity name appended by `Render_Title(title, "plural")`. |
| `rendered` | `boolean` | Indicates whether `Render()` has completed. |
| `<id>_btn` | `HTMLButtonElement` | `cid` shortcut for each rendered built-in button (e.g., `menu.edit_btn`, `menu.delete_btn`). |
| `menu_btn` | `HTMLButtonElement` | Compact-mode popover trigger button (`cid="menu_btn"`). |
| `menu_elem` | `HTMLDialogElement` | Compact-mode `<dialog popover>` element (`cid="menu_elem"`). |
| `menu_main_elem` | `HTMLElement` | Compact-mode `<main>` button container (`cid="menu_main_elem"`). |
| `close_btn` | `HTMLButtonElement` | Compact-mode close popover button (`cid="close_btn"`). |

---

## Methods

| Method | Signature | Description |
|---|---|---|
| `Get_Img_Url` | `Get_Img_Url(filename)` | Resolves `${img_base}/${filename}` using `img-base` or `DEFAULT_IMG_BASE`. |
| `Open` | `Open()` | Opens `this.menu_elem` popover when in `compact` mode. |
| `Close` | `Close()` | Hides `this.menu_elem` popover when in `compact` mode. |
| `Render_Title` | `Render_Title(title, title_type)` | Appends `singular_title` or `plural_title` to `title` based on `title_type` (`"singular"` or `"plural"`). |
| `Render_Btn` | `Render_Btn(id, img_src, dst_elem)` | Renders and appends a single built-in button into `dst_elem` if `show-<id>` is set. |
| `On_Click_Btn` | `On_Click_Btn(event_or_name)` | Closes the compact popover and dispatches the action's bubbling `CustomEvent` with `this.event_data`. |
| `Render` | `Render()` | Renders the inline toolbar or compact popover scaffold, built-in buttons, and `cid` shortcuts. |

---

## Events

| Event | Detail | Bubbles / Composed | Trigger |
|---|---|---|---|
| `<action-id>` | `menu.event_data` | Yes / Yes | Fired when any built-in button (e.g. `add`, `edit`, `delete`) is clicked. |
| `<event-id>` | Enclosing `menu.event_data` or `null` | Yes / Yes | Fired when a `<de-toolbar-btn>` is clicked (closes compact popover). |
| `change` / `<event-id>` | `{ checked, value }` / `{ checked, value, data }` | Yes / Yes | Fired when a child `<de-btn-check>` is toggled (keeps compact popover open). |

---

## CSS Custom Properties

| Variable | Default | Description |
|---|---|---|
| `--toolbar-menu-gap` | `6px` | Spacing between inline toolbar buttons. |
| `--toolbar-menu-btn-gap` | `8px` | Spacing between icon and label inside a button. |
| `--toolbar-menu-btn-padding` | `6px 8px` | Button inner padding. |
| `--toolbar-menu-btn-border` | `rgba(255, 255, 255, 0.16)` | Button border color. |
| `--toolbar-menu-btn-border-hover` | `rgba(255, 255, 255, 0.35)` | Button hover border color. |
| `--toolbar-menu-btn-radius` | `6px` | Button border radius. |
| `--toolbar-menu-btn-bg` | `#1e293b` | Button background color. |
| `--toolbar-menu-btn-bg-hover` | `#334155` | Button hover background color. |
| `--toolbar-menu-btn-color` | `#f1f5f9` | Button text color. |
| `--toolbar-menu-font-size` | `0.875rem` | Button font size. |
| `--toolbar-menu-icon-size` | `20px` | Width and height of icon images. |
| `--toolbar-menu-icon-filter` | `none` | Optional CSS filter for recoloring light SVG icons (e.g., `brightness(0)` for light themes). |
| `--toolbar-menu-check-icon-filter` | `brightness(0) invert(0.9)` | CSS filter applied to `<de-btn-check>` SVG icons inside toolbars so dark checkbox icons stay visible on dark toolbar surfaces (set `none` on light themes). |
| `--toolbar-menu-dialog-min-width` | `190px` | Minimum width of compact popover dialog. |
| `--toolbar-menu-dialog-padding` | `10px` | Padding inside compact popover dialog. |
| `--toolbar-menu-dialog-border` | `rgba(255, 255, 255, 0.2)` | Compact popover border color. |
| `--toolbar-menu-dialog-radius` | `10px` | Compact popover corner radius. |
| `--toolbar-menu-dialog-bg` | `#0f172a` | Compact popover background color. |
| `--toolbar-menu-dialog-color` | `#f1f5f9` | Compact popover text color. |
| `--toolbar-menu-dialog-shadow` | `0 12px 32px rgba(0, 0, 0, 0.45)` | Compact popover elevation shadow. |
| `--toolbar-menu-dialog-gap` | `4px` | Vertical gap between actions inside the compact popover. |
| `--toolbar-menu-backdrop` | `rgba(0, 0, 0, 0.35)` | Backdrop color when the popover is open. |
