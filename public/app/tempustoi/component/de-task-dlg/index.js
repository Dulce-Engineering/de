import Utils from "/lib/Utils.js?v=5";

let instance_counter = 0;

/**
 * DeTaskDlg is a Web Component that encapsulates the Create/Edit Task modal dialog
 * in the TempusToi PWA.
 *
 * It provides `Show_Modal(task)` to open the modal dialog and a `value` getter/setter
 * to read and write task form data (`title`, `description`).
 *
 * @customElement de-task-dlg
 * @property {Object|null} task - The original task object being edited, or null when creating.
 * @property {{ title: string, description: string|null }} value - Gets or sets the task form data.
 * @property {HTMLDialogElement} dlg - Underlying `<dialog>` element.
 * @property {HTMLFormElement} form_elem - Underlying `<form>` element.
 * @property {HTMLElement} header_elem - Dialog header element.
 * @property {HTMLInputElement} title_input - Task title input element.
 * @property {HTMLTextAreaElement} description_input - Task description textarea element.
 * @property {HTMLButtonElement} ok_btn - Submit/OK button.
 * @property {HTMLButtonElement} clr_btn - Reset button.
 * @property {HTMLButtonElement} cancel_btn - Cancel button.
 * @fires CustomEvent#ok - Dispatched when the user clicks OK; `event.detail` contains the form value.
 */
class DeTaskDlg extends HTMLElement
{
  static tname = "de-task-dlg";

  /**
   * Initializes the DeTaskDlg component instance and binds event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.task = null;
    this.has_pending_value = false;
    this.pending_value = null;
    this.id_prefix = `de_task_dlg_${++instance_counter}`;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   */
  connectedCallback()
  {
    this.Render();
  }

  // properties ===============================================================

  /**
   * Populates the dialog form inputs from a task object, or resets the form when null/falsy.
   *
   * @param {Object|null|undefined} task - Task data object to populate, or null to reset.
   */
  set value(task)
  {
    this.task = task || null;
    if (this.rendered)
    {
      this.form_elem.reset();

      if (this.task)
      {
        this.title_input.value = this.task.title || "";
        this.description_input.value = this.task.description || "";
      }
    }
    else
    {
      this.has_pending_value = true;
      this.pending_value = this.task;
    }
  }

  /**
   * Reads the current form inputs and returns a normalized task data object.
   *
   * @returns {{ title: string, description: string|null }}
   */
  get value()
  {
    const res =
    {
      title: this.title_input.value,
      description: this.description_input.value || null
    };

    return res;
  }

  // methods ==================================================================

  /**
   * Opens the modal dialog. When `task` is passed (including `null`), updates `this.value`
   * before opening and sets the header title to "Edit Task" or "Create Task".
   *
   * @param {Object|null} [task] - Optional task to edit, or null to create a new task.
   */
  Show_Modal(task)
  {
    if (arguments.length > 0)
    {
      this.value = task;
    }

    if (this.header_elem)
    {
      this.header_elem.innerText = this.task ? "Edit Task" : "Create Task";
    }

    this.dlg.showModal();
  }

  /**
   * Closes the modal dialog.
   */
  Close()
  {
    this.dlg.close();
  }

  // events ===================================================================

  /**
   * Dispatches an `ok` CustomEvent with the current form value when OK is clicked.
   */
  On_Click_Ok()
  {
    const event = new CustomEvent("ok", { detail: this.value });
    this.dispatchEvent(event);
  }

  // rendering ================================================================

  /**
   * Returns the component's inline HTML template string.
   *
   * @returns {string} HTML markup for the task dialog.
   */
  Layout_HTML()
  {
    const p = this.id_prefix;

    const html = `
      <dialog cid="dlg">
        <form cid="form_elem" method="dialog">
          <header cid="header_elem">Create Task</header>

          <main>
            <!-- title -->
            <div class="field">
              <label>
                <button class="info" popovertarget="${p}_title_info" type="button">i</button>
                <div popover id="${p}_title_info">
                  <button class="img close" popovertarget="${p}_title_info" popovertargetaction="hide" type="button">
                    <img src="/images/close.svg" alt="Close">
                  </button>
                  Enter a short title for this task.
                </div>
                Title
              </label>
              <input cid="title_input" type="text">
            </div>
            <!-- description -->
            <div class="field">
              <label>
                <button class="info" popovertarget="${p}_desc_info" type="button">i</button>
                <div popover id="${p}_desc_info">
                  <button class="img close" popovertarget="${p}_desc_info" popovertargetaction="hide" type="button">
                    <img src="/images/close.svg" alt="Close">
                  </button>
                  Description is optional.
                </div>
                Description
              </label>
              <textarea cid="description_input" rows="1"></textarea>
            </div>
          </main>

          <footer>
            <button cid="ok_btn" type="submit">OK</button>
            <button cid="clr_btn" type="reset">Reset</button>
            <button cid="cancel_btn" type="submit">Cancel</button>
          </footer>
        </form>
      </dialog>
    `;

    return html;
  }

  /**
   * Renders the dialog template into the component and binds internal event listeners.
   */
  Render()
  {
    const html = this.Layout_HTML();
    const html_elements = Utils.To_Document(html, this);
    Utils.Set_Id_Shortcuts(html_elements, this, "cid");
    this.replaceChildren(html_elements);

    this.ok_btn.addEventListener("click", this.On_Click_Ok);

    this.rendered = true;
    if (this.has_pending_value)
    {
      this.has_pending_value = false;
      this.value = this.pending_value;
    }
  }
}

Utils.Register_Element(DeTaskDlg);
export default DeTaskDlg;
