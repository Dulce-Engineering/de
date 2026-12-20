# JOPRAttachmentList

`<jopr-attachment-list>` (`JOPRAttachmentList`) is an event-driven Web Component for displaying a list of file attachments in JOPR with Open, Download, and Delete actions. It automatically hides itself when empty.

## Usage

### HTML

```html
<link rel="stylesheet" href="./component/jopr-attachment-list/style.css?v=2">
<script src="./component/jopr-attachment-list/index.js?v=2" type="module"></script>

<jopr-attachment-list cid="attachment_list"></jopr-attachment-list>
```

### JavaScript

```javascript
attachment_list.addEventListener("open", (e) => On_Click_Attachment(ctx, e.detail.attachment));
attachment_list.addEventListener("download", (e) => On_Click_Download_Attachment(ctx, e.detail.attachment));
attachment_list.addEventListener("delete", (e) => On_Click_Delete_Attachment(ctx, e.detail.attachment));
attachment_list.value = job.attachments;
```

## Slots

None (uses an inline `Layout_HTML()` template wrapping `<de-input-list>`).

## Attributes

None.

## Fields

| Property | Type | Description |
|---|---|---|
| `value` | `AttachmentItem[]` | Gets or sets the array of attachment records. Automatically shows/hides the component. |
| `list_elem` | `HTMLElement` | Internal `<de-input-list>` element bound via `cid`. |

## Events

| Event | Type | Detail | Description |
|---|---|---|---|
| `open` | `CustomEvent` (bubbles) | `{ attachment }` | Fired when the Open button is clicked for an attachment row. |
| `download` | `CustomEvent` (bubbles) | `{ attachment }` | Fired when the Download button is clicked for an attachment row. |
| `delete` | `CustomEvent` (bubbles) | `{ attachment }` | Fired when the Delete button is clicked for an attachment row. |

## Methods

| Method | Parameters | Returns | Description |
|---|---|---|---|
| `static Format_Label(attachment)` | `attachment: AttachmentItem` | `string` | Formats filename and rounded KB size label. |
| `Add(attachment)` | `attachment: AttachmentItem` | `void` | Appends an attachment to the list and updates visibility. |
| `Remove(attachment_id)` | `attachment_id: number \| string` | `void` | Removes an attachment by ID and updates visibility. |
| `Update_Visibility(attachments)` | `attachments: AttachmentItem[]` | `void` | Hides the element when empty and shows it otherwise. |
| `Layout_HTML()` | — | `string` | Returns the component's inline HTML template. |
| `Render()` | — | `void` | Renders the template, binds `cid` shortcuts, and registers listeners. |
