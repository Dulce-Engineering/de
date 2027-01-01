import Utils from "../../../../lib/Utils.js";
import "../../../../component/de-btn-check/index.js";
import "../../../../component/de-toolbar-menu/index.js";

/**
 * Data structure representing a Task entity.
 * @typedef {Object} Task
 * @property {number|string} [id] - Unique identifier of the task.
 * @property {string} [title] - Title/label of the task.
 * @property {string|null} [description] - Optional detailed description of the task.
 * @property {number} [created_at] - Timestamp in milliseconds when the task was created.
 * @property {number} [updated_at] - Timestamp in milliseconds when the task was last modified.
 * @property {number|null} [completed_at] - Timestamp in milliseconds when the task was completed, or null if incomplete.
 */

/**
 * DeTask is a Web Component that encapsulates the display and interaction logic
 * of an individual task item in the TempusToi PWA.
 *
 * It renders the task title with a reserved smaller section above it indicating the
 * date and time when the task was completed, alongside action buttons to view, edit,
 * check/uncheck (complete), and delete the task.
 *
 * @customElement de-task
 *
 * @property {HTMLElement} title_elem - Header label container for the completion timestamp and task title.
 * @property {HTMLElement} completed_elem - Reserved smaller element above the title displaying the formatted completion date and time.
 * @property {HTMLElement} title_text_elem - Element displaying the task title text.
 * @property {HTMLElement} menu_elem - `<de-toolbar-menu>` action toolbar containing view, edit, check, and delete controls.
 * @property {HTMLElement} check_btn - `<de-btn-check>` component toggling the task's completed state.
 * @property {Task|null} task - The current task data object.
 *
 * @fires CustomEvent#view - Dispatched when the user clicks the view button.
 * @fires CustomEvent#edit - Dispatched when the user clicks the edit button.
 * @fires CustomEvent#check - Dispatched when the user toggles the check/uncheck button.
 * @fires CustomEvent#delete - Dispatched when the user clicks the delete button.
 */
class DeTask extends HTMLElement
{
  static tname = "de-task";

  /**
   * Initializes the DeTask component instance and binds event handler methods.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.pending_value = null;
    this.task = null;
  }

  /**
   * Lifecycle callback invoked when the element is inserted into the DOM.
   * Triggers template rendering and event registration.
   */
  connectedCallback()
  {
    this.Render();
  }

  // properties ===============================================================

  /**
   * Sets the task data model object and refreshes the component display.
   *
   * @param {Task|null} v - Task data object.
   */
  set value(v)
  {
    this.task = v || null;
    if (this.rendered)
    {
      this.Update();
    }
    else
    {
      this.pending_value = this.task;
    }
  }

  /**
   * Gets the current task data model object.
   *
   * @returns {Task|null} The current task object.
   */
  get value()
  {
    return this.task;
  }

  // methods ==================================================================

  /**
   * Formats a completion timestamp in milliseconds into a localized date and time string.
   *
   * @param {number|null|undefined} completed_at - Completion timestamp in milliseconds.
   * @returns {string} Formatted date/time string, or empty string if not completed.
   */
  static Format_Completed_At(completed_at)
  {
    let res = "";
    if (completed_at)
    {
      const date = new Date(completed_at);
      const date_format =
      {
        weekday: "short",
        day: "numeric",
        month: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      };
      res = `Completed: ${date.toLocaleString(undefined, date_format)}`;
    }

    return res;
  }

  /**
   * Determines whether the current task is marked as completed.
   *
   * @returns {boolean} True if `task.completed_at` is set.
   */
  Is_Completed()
  {
    const res = Boolean(this.task && this.task.completed_at);
    return res;
  }

  /**
   * Sets or clears the task's completion timestamp and refreshes visual state.
   *
   * @param {number|null} completed_at - Completion timestamp in milliseconds, or null to mark incomplete.
   */
  Set_Completed(completed_at)
  {
    if (this.task)
    {
      this.task.completed_at = completed_at || null;
      this.task.updated_at = Date.now();
      if (this.rendered)
      {
        this.Update();
      }
    }
  }

  /**
   * Toggles the task between completed and incomplete states, recording the current
   * timestamp when completing or clearing it when unchecking.
   *
   * @returns {boolean} The new completed state (`true` if now completed, `false` otherwise).
   */
  Toggle_Completed()
  {
    let res = false;
    if (this.task)
    {
      const next_completed_at = this.Is_Completed() ? null : Date.now();
      this.Set_Completed(next_completed_at);
      res = this.Is_Completed();
    }

    return res;
  }

  /**
   * Updates the completion timestamp line (hiding it when empty) and the task title text.
   */
  Render_Title()
  {
    const completed_text = this.task ? DeTask.Format_Completed_At(this.task.completed_at) : "";
    this.completed_elem.textContent = completed_text;
    this.completed_elem.hidden = !completed_text;
    this.title_text_elem.textContent = this.task ? (this.task.title || "") : "";
  }

  /**
   * Synchronizes the `.completed` CSS class and the `<de-btn-check>` checked state
   * with the task's completed state.
   */
  Update_Completed_State()
  {
    const is_completed = this.Is_Completed();
    this.classList.toggle("completed", is_completed);

    if (this.check_btn)
    {
      this.check_btn.checked = is_completed;
    }
  }

  /**
   * Synchronizes all visual elements and toolbar `event_data` with the current task state.
   */
  Update()
  {
    this.Render_Title();
    this.Update_Completed_State();
    if (this.menu_elem)
    {
      this.menu_elem.event_data = this.task;
    }
  }

  // events ===================================================================

  /**
   * Handles click on the View button and dispatches a 'view' event.
   *
   * @param {MouseEvent} [e] - Click event.
   */
  On_Click_View(e)
  {
    e?.stopPropagation?.();
    this.dispatchEvent(new CustomEvent("view", {
      detail: { task: this.task },
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Handles click on the Edit button and dispatches an 'edit' event.
   *
   * @param {MouseEvent} [e] - Click event.
   */
  On_Click_Edit(e)
  {
    e?.stopPropagation?.();
    this.dispatchEvent(new CustomEvent("edit", {
      detail: { task: this.task },
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Handles the `check` event from `<de-btn-check>` inside `<de-toolbar-menu>`,
   * updates completion state, and dispatches a `check` event carrying `{ task }`.
   *
   * @param {CustomEvent} [e] - Check/change event from `<de-btn-check>`.
   */
  On_Click_Check(e)
  {
    e?.stopPropagation?.();
    if (e?.detail && typeof e.detail.checked === "boolean")
    {
      this.Set_Completed(e.detail.checked ? Date.now() : null);
    }
    else
    {
      this.Toggle_Completed();
    }
    this.dispatchEvent(new CustomEvent("check", {
      detail: { task: this.task },
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Handles click on the Delete button and dispatches a 'delete' event.
   *
   * @param {MouseEvent} [e] - Click event.
   */
  On_Click_Delete(e)
  {
    e?.stopPropagation?.();
    this.dispatchEvent(new CustomEvent("delete", {
      detail: { task: this.task },
      bubbles: true,
      composed: true
    }));
  }

  // rendering ================================================================

  /**
   * Returns the component's inline HTML template string.
   *
   * @returns {string} HTML markup for the task header and action controls.
   */
  Layout_HTML()
  {
    const arc_id = "arc_" + crypto.randomUUID();
    const html = `
      <header class="task">
        <span class="type-icon" role="img" aria-label="Task" title="Task"></span>
        <label cid="title_elem">
          <span cid="completed_elem" class="time" hidden></span>
          <div cid="title_text_elem"></div>
        </label>
        <de-toolbar-menu cid="menu_elem" compact img-base="/images">
          <svg slot="header" class="menu-title-svg" viewBox="0 0 320 75" aria-hidden="true">
            <path id="${arc_id}" d="M 10 68 A 260 110 0 0 1 310 68" fill="none" stroke="none"/>
            <text>
              <textPath href="#${arc_id}" startOffset="50%" text-anchor="middle">
                Task Menu
              </textPath>
            </text>
          </svg>
          <de-toolbar-btn event-id="view" btn-label="View Task" btn-img="/app/tempustoi/image/zoom.svg"></de-toolbar-btn>
          <de-toolbar-btn event-id="edit" btn-label="Edit Task" btn-img="/app/tempustoi/image/edit.svg"></de-toolbar-btn>
          <de-btn-check
            cid="check_btn"
            event-id="check"
            label-unchecked="Complete Task"
            label-checked="Reopen Task"
          ></de-btn-check>
          <de-toolbar-btn event-id="delete" btn-label="Delete Task" btn-img="/images/bin.svg"></de-toolbar-btn>
        </de-toolbar-menu>
      </header>
    `;

    return html;
  }

  /**
   * Renders the inline layout template into the component, binds `cid` shortcuts,
   * attaches toolbar event listeners, and applies any pending task value.
   */
  Render()
  {
    const html = this.Layout_HTML();
    const html_elements = Utils.To_Document(html, this);
    Utils.Set_Id_Shortcuts(html_elements, this, "cid");
    this.replaceChildren(html_elements);

    this.menu_elem.addEventListener("view", this.On_Click_View);
    this.menu_elem.addEventListener("edit", this.On_Click_Edit);
    this.menu_elem.addEventListener("check", this.On_Click_Check);
    this.menu_elem.addEventListener("delete", this.On_Click_Delete);

    this.rendered = true;
    if (this.pending_value)
    {
      this.value = this.pending_value;
      this.pending_value = null;
    }
    else
    {
      this.Update();
    }
  }
}

Utils.Register_Element(DeTask);
export default DeTask;
