# TempusToi — Product & Engineering Roadmap

| Document Attribute | Specification |
| :--- | :--- |
| **Product** | TempusToi (`public/app/tempustoi/`) |
| **Current Schema** | IndexedDB `tempustoi` v2 (`event`, `task` stores in [schema.js](../db/schema.js)) |
| **Related Docs** | [features.md](./features.md) · [design-brief.md](./design-brief.md) · [competitors.md](./competitors.md) · [proximity-highlight.md](./proximity-highlight.md) |
| **Last Updated** | December 30, 2026 |

---

## 1. Vision & Guiding Principles

**TempusToi** starts as a local-first, zero-login chronometric deadline tracker and is evolving gradually into a **lightweight, Jira-capable personal & human-AI task manager**—without losing its speed, privacy, offline PWA reliability, or Victorian instrument aesthetic.

### Core Principles
1. **Progressive Complexity:** Casual countdown and checklist users should never be slowed down by project-management chrome. Advanced fields, file sync, WebMCP, and cloud adapters remain opt-in and progressively disclosed.
2. **Local-First & Portable:** IndexedDB remains the default zero-friction store, with clean JSON / `.ics` portability and optional local-folder or cloud sync.
3. **Pure Web Standards:** Vanilla JS (ES Modules), native Custom Elements (`de-*`), HTML5 Dialog/Popover APIs, and CSS Custom Properties—no frontend frameworks.
4. **Backwards-Compatible Migrations:** Every schema expansion increments `DB_SCHEMA.version` in [schema.js](../db/schema.js) with non-destructive upgrades in `On_Upgrade_Needed`.
5. **Agent-Ready by Design:** Structured task states, local file sync, and WebMCP tool hooks allow AI agents and humans to share the same backlog cleanly with explicit review handoffs.

---

## 2. Roadmap Overview

| Phase | Focus Area | Primary Outcome |
| :---: | :--- | :--- |
| **Phase 1** | **Jira-Lite Tasks & Expanded Events** | Status workflows, priorities, tags, comments, subtasks, day grouping, standalone timers, and import previews |
| **Phase 2** | **File Attachments & Local Workspace Sync** | Attach & preview files on tasks/events; two-way sync with a local repo folder via the File System Access API |
| **Phase 3** | **WebMCP & Human-in-the-Loop Workflows** | Client-side MCP tool registration (`navigator.modelContext`) and structured human/agent approval handoffs |
| **Phase 4** | **Cloud Persistence & External Integrations** | Optional Firestore / BYO-storage sync, Google Calendar integration, and mobile PWA share/notification flows |

---

## 3. Detailed Phased Plan

### Phase 1 — Jira-Lite Tasks & Expanded Events

#### 1.1 Expanded Task Model (`DB_SCHEMA` v3)
Extend the existing `task` object store (`id`, `title`, `description`, `created_at`, `updated_at`, `completed_at`) with backwards-compatible defaults:
- **Workflow Statuses:** Replace binary check-only state with an explicit status lifecycle (`todo`, `in_progress`, `waiting_review`, `needs_revision`, `done`, `archived`), keeping `completed_at` synced when entering/leaving `done`.
- **Issue Metadata:**
  - Short human-readable key (e.g., `TT-01` or project-prefixed `PRZ-01`).
  - `priority` (`low`, `medium`, `high`, `urgent`).
  - `project` / `epic` grouping and freeform `tags[]` / labels.
  - `owner` / `assignee` (e.g., `human`, `agent`, or custom name).
- **Subtasks & Checklists:** Embedded checklist items (`{ id, text, done }`) with progress indicator on `<de-task>`.
- **Comments & Activity Notes:** Timestamped comment thread (`comments[]`) inside `#task_view_dlg` for capturing decisions, review notes, or agent handoff feedback.
- **Task ↔ Deadline Linking:** Optional `due_at` or linked `event_id` so time-sensitive tasks can display a countdown dial or trigger an alarm.

#### 1.2 Expanded Events & Timers
- **Standalone Timers:** Dedicated quick-start duration timers / stopwatches (distinct from dated calendar events) for focus blocks and ad-hoc timeboxing.
- **Richer Event Fields:** Support `project`, `tags[]`, `priority`/accent colour, `location`/URL, checklists, and linked `task_ids[]` on events.
- **Group Events by Day:** Group the countdown timeline into clear chronological day headers (Overdue, Today, Tomorrow, This Week, Upcoming).
- **Import Preview Dialog:** Before saving imported `.ics` or `.json`/`.tt` files, present a review modal showing new, updated, and conflicting events/tasks with selective checkboxes.

#### 1.3 Filtering, Search & Views
- **Filter & Search Bar:** Instant text search plus filters for `status`, `priority`, `project`, `tag`, `owner`, and overdue items.
- **View Switcher:** Toggle between **List View** (grouped by status or day) and **Board View** (Kanban columns by status with quick status transitions and drag-and-drop).
- **Quick Inline Actions:** Advance status, change priority, or add a quick note directly from `<de-task>` without opening the full edit dialog.

---

### Phase 2 — File Attachments & Local Workspace Sync

#### 2.1 File Attachments on Tasks & Events
- **Two Attachment Modes:**
  - **Embedded Local Blobs (IndexedDB):** Store small files (screenshots, notes, snippets) in a dedicated `attachment` IndexedDB store so everything works offline on desktop and mobile.
  - **Workspace-Linked Paths:** Reference relative paths inside a connected local directory (e.g., `assets/post-01/slide-01.jpg`, `post-01.md`) without duplicating large binaries in IndexedDB.
- **Rich Previews in Detail Modals:**
  - Image thumbnail strip & lightbox preview inside `#task_view_dlg` / `#timer_view_dlg`.
  - Rendered Markdown preview for attached `.md` briefs/specs, plus one-click copy buttons for captions, links, or snippets.
  - Drag-and-drop or file-picker attachment upload.

#### 2.2 Local Folder Access & Two-Way Sync (File System Access API)
- **Connect Local Workspace (`showDirectoryPicker`):** Allow desktop Chromium users to link a local project folder (e.g., a Git repo folder) and persist the `FileSystemDirectoryHandle` in IndexedDB for one-click reconnection after reload.
- **Structured JSON Sync (`tasks.json` / `tempustoi.json`):**
  - Read and write a clean, diff-friendly JSON file directly in the connected folder so changes are immediately visible to Git and external CLI/IDE tools (including AI coding agents).
  - Detect external disk changes (via `lastModified` / content hash) and prompt or auto-reload safely without clobbering unsaved edits.
- **Graceful Fallback:** On browsers without File System Access API (Firefox, Safari, mobile), fall back cleanly to IndexedDB + manual JSON export/import (`Utils.Save_File`).

---

### Phase 3 — WebMCP & Agent-Native Workflows

#### 3.1 WebMCP Integration (`navigator.modelContext` / `document.modelContext`)
Progressively expose TempusToi's task and event operations as structured client-side MCP tools whenever the browser supports WebMCP:
- **Task Tools:**
  - `list_tasks` (filter by `status`, `project`, `tag`, `owner`, `query`)
  - `get_task` (full task record, comments, attachment metadata)
  - `create_task` / `update_task` / `transition_task_status` / `delete_task`
  - `add_task_comment`
- **Event & Timer Tools:**
  - `list_events` / `create_event` / `update_event` / `delete_event`
- **Declarative Tool Annotations:** Annotate core `<form>` dialogs with WebMCP attributes (`toolname`, `tooldescription`) where helpful.
- **Live Reactive Sync:** Tool calls execute directly against TempusToi's storage layer (IndexedDB + linked workspace file if active) and immediately re-render the live UI.

#### 3.2 Human-in-the-Loop Agent Workflows
- **"Your Turn" Queue:** Dedicated filter/badge surfacing tasks assigned to `human` or in `waiting_review` (e.g., content drafts ready for approval, manual publishing, or post-launch metrics entry).
- **Revision Loop:** Marking a task `needs_revision` with a comment automatically flips ownership back to `agent` for the next automated pass.
- **Extensible Custom Metadata (`meta`):** Allow tasks to carry optional structured JSON fields (e.g., UTM URLs, channel, publish timestamp, performance metrics) rendered cleanly in a collapsible details drawer.

---

### Phase 4 — Cloud Persistence & External Integrations

#### 4.1 Pluggable Storage & Cloud Persistence (BYOS)
Refactor persistence behind a clean storage provider interface so users can choose where data lives:
- **Local IndexedDB** *(default, zero setup)*
- **Local Workspace Folder** *(Phase 2 — File System Access API)*
- **Cloud Sync (Firebase Firestore):** Optional sync adapter using `Db_Firestore` + `RPC_Buddy` for cross-device / mobile access (e.g., checking off tasks or logging published posts from a phone).
- **Bring-Your-Own-Storage (BYOS):** Optional sync targets such as a user-owned Google Drive file, WebDAV endpoint, or GitHub repository.

#### 4.2 Google Calendar & External Ecosystem
- **Google Calendar Integration:** Two-way sync of TempusToi events (building on existing RFC 5545 `ICS.js`, persistent `calendar_id` UIDs, and `sequence` revision tracking).
- **PWA OS Integration:**
  - Web Share Target API so links, text, or images shared from mobile apps can create a new TempusToi task directly.
  - Optional browser/PWA notifications for upcoming deadlines and tasks awaiting review.

---

## 4. UI/UX Backlog
- [ ] consolidate event/task/timer menus
- [ ] consolidate header menu
- [ ] separate tasks page
- [ ] separate timers page
- [ ] separate events page
- [ ] convert index page into dashboard
- [ ] add left edge indicator

---

## 5. Features for Review
- [ ] Group events by day with collapsible chronological headers
- [ ] Support keyboard shortcuts for quick task creation, search focus, and dialog dismissal
- [ ] Display attachment thumbnails, Markdown note rendering, and comment history inside `#task_view_dlg`
- [ ] Add subtle visual indicator for workspace sync status (Local Only / Folder Connected / External Update Available)
- [ ] Add list / Kanban board view switcher and compact filter bar styled in the Victorian brass/enamel palette ([design-brief.md](./design-brief.md))
- [ ] Show an import preview & conflict dialog before saving loaded `.ics` / `.json` events and tasks

---

## 6. Known Bugs & Technical Debt
- *(None currently tracked — log issues here as they arise.)*

---

## 7. Completed Milestones (Done)
- [x] create separate dialogs for events, timers, and tasks
- [x] Upgrade de-input-repeat component to open a separate dialog
- [x] Upgrade de-input-period component to open a separate dialog
- [x] Render event details `\n` as HTML `<br>` elements
- [x] Add initial tasks support (`DB_SCHEMA` v2 `task` store, `<de-task>`, `<de-task-dlg>`, `#task_view_dlg`)
- [x] Export events as RFC 5545 `.ics`
- [x] Edit events in-place with revision (`sequence`) tracking
- [x] Fix expired/overdue event sorting
- [x] Add close buttons to contextual info popovers
- [x] Weekly weekday recurrence selection & `.ics` `RRULE` import/export
