---
id: 9
title: Extract jopr-attachment-list component
app: JOPR
app_folder: public\app\jopr
type: feature # [feature, bug]
status: done # [todo, in-progress, review, done]
priority: medium # [low, medium, high]
created: 2026-12-08
test_command: node --test test/jopr/component/jopr-attachment-list.js
---

## Description
Extract the inline attachment list inside `#jobs_list` (`index.html` line 159: `<de-input-list cid="attachment_list">`) into a standalone, reusable, event-driven `<jopr-attachment-list>` Web Component at `public/app/jopr/component/jopr-attachment-list/`, built with the inline `Layout_HTML()` template pattern.

## UI Acceptance Criteria
- [x] Create `public/app/jopr/component/jopr-attachment-list/index.js`, `style.css`, and `readme.md` using the inline `Layout_HTML()` template pattern (synchronous `Render()`, no separate `layout.html`).
- [x] Render the `Attachments` header (`<h3>`) and attachment rows displaying formatted filename + KB size alongside Delete, Download, and Open icon buttons matching the existing UI.
- [x] Automatically hide `<jopr-attachment-list>` when its `value` is empty/null and show it when attachments are present (matching `DeJobDetails` and `JOPRContactDetails`).
- [x] Migrate attachment-list styles from `public/app/jopr/style/large.css` and `public/app/jopr/style/small.css` into `public/app/jopr/component/jopr-attachment-list/style.css` (scoped to `jopr-attachment-list`) and remove the superseded rules.
- [x] Replace `<de-input-list cid="attachment_list" class="attachment-list">...</de-input-list>` in `public/app/jopr/index.html` with `<jopr-attachment-list cid="attachment_list"></jopr-attachment-list>` and include its stylesheet and module script.

## App Logic Acceptance Criteria
- [x] Implement `class JOPRAttachmentList extends HTMLElement` (`static tname = "jopr-attachment-list"`) registered via `Utils.Register_Element(JOPRAttachmentList)`.
- [x] Support `value` getter/setter with `pending_value` caching when set before `connectedCallback()`, and `Update_Visibility()` toggling visibility automatically.
- [x] Implement `static Format_Label(attachment)` to format `filename || file?.name || "Unnamed file"` and append ` (X KB)` when `size > 0`.
- [x] Use the event-driven design: dispatch bubbling `CustomEvent`s (`open`, `download`, `delete`) with `detail: { attachment }` when the corresponding row action buttons are clicked.
- [x] Update `Render_Job_Item()` in `public/app/jopr/page/index.js` to assign `item_elem.attachment_list.value = job.attachments` and attach `open`, `download`, and `delete` listeners delegating to `On_Click_Attachment`, `On_Click_Download_Attachment`, and `On_Click_Delete_Attachment`.
- [x] Remove the now-redundant `Render_Attachment_Item()` function from `public/app/jopr/page/index.js`.

## Db Acceptance Criteria
- No database schema or migration changes required.

## Unit Tests
- `JOPRAttachmentList.Format_Label()` (explicit filename, `file.name` fallback, unnamed fallback, KB rounding, zero/missing size omission)
- `JOPRAttachmentList.Layout_HTML()` and `JOPRAttachmentList.Render()` (DOM shortcuts and internal `list_elem` setup)
- `JOPRAttachmentList.value` / `JOPRAttachmentList.Update_Visibility()` (pre-render `pending_value`, hidden when empty/null, visible when non-empty)
- `JOPRAttachmentList.On_Render_Item()` and event dispatching for `open`, `download`, and `delete` actions

## Scope & Target Files
- `public/app/jopr/component/jopr-attachment-list/index.js`
- `public/app/jopr/component/jopr-attachment-list/style.css`
- `public/app/jopr/component/jopr-attachment-list/readme.md`
- `public/app/jopr/index.html`
- `public/app/jopr/page/index.js`
- `public/app/jopr/style/large.css`
- `public/app/jopr/style/small.css`
- `test/jopr/component/jopr-attachment-list.js`

## Log
- 2026-12-08: created task document using the event-driven design (`open`, `download`, `delete` custom events).
- 2026-12-08: implemented `<jopr-attachment-list>` component, migrated CSS from `large.css`/`small.css`, integrated into `index.html` and `page/index.js`, and added unit tests in `test/jopr/component/jopr-attachment-list.js` (13/13 passing).
