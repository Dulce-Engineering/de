/**
 * @file index.js — `DeTimerDlg` (`<de-timer-dlg>`) modal dialog Web Component for
 * creating and editing standalone duration timers (`title`, `description`, `time`)
 * in the TempusToi PWA.
 *
 * @module app/tempustoi/component/de-timer-dlg
 */

import "../../../../component/de-input-period/index.js";
import Utils from "../../../../lib/Utils.js";

let instance_counter = 0;

/**
 * Normalized timer data object read from and written to `DeTimerDlg.prototype.value`.
 *
 * @typedef {Object} TimerDialogValue
 * @property {string} title - Timer title.
 * @property {string|null} description - Optional timer description.
 * @property {number} time - Target occurrence epoch timestamp in milliseconds (`int`).
 */

/**
 * `DeTimerDlg` is a Web Component that encapsulates the Create/Edit Timer modal dialog
 * in the TempusToi PWA.
 *
 * It provides `Show_Modal(timer)` to open the modal dialog and a `value` getter/setter
 * to read and write timer form data (`title`, `description`, `time` in milliseconds via
 * `<de-input-period>`).
 *
 * @customElement de-timer-dlg
 * @extends HTMLElement
 * @property {Object|null} timer - The original timer object being edited, or `null` when creating.
 * @property {TimerDialogValue} value - Gets or sets the timer form data (`{ title, description, time }`).
 * @property {HTMLDialogElement} dlg - Underlying `<dialog>` element (`cid="dlg"`).
 * @property {HTMLFormElement} form_elem - Underlying `<form>` element (`cid="form_elem"`).
 * @property {HTMLElement} header_elem - Dialog header element (`cid="header_elem"`).
 * @property {HTMLInputElement} title_input - Timer title input (`cid="title_input"`).
 * @property {HTMLTextAreaElement} description_input - Timer description textarea (`cid="description_input"`).
 * @property {HTMLElement} duration_input - `<de-input-period>` duration input (`cid="duration_input"`).
 * @property {HTMLButtonElement} ok_btn - Submit/OK button (`cid="ok_btn"`).
 * @property {HTMLButtonElement} clr_btn - Reset button (`cid="clr_btn"`).
 * @property {HTMLButtonElement} cancel_btn - Cancel button (`cid="cancel_btn"`).
 * @fires CustomEvent#ok - Dispatched when the user clicks OK; `event.detail` contains the form value.
 */
class DeTimerDlg extends HTMLElement
{
  static tname = "de-timer-dlg";

  /**
   * Initializes the `DeTimerDlg` component instance and binds `On_*` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.timer = null;
    this.has_pending_value = false;
    this.pending_value = null;
    this.id_prefix = `de_timer_dlg_${++instance_counter}`;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
  }

  // properties ===============================================================

  /**
   * Populates the dialog form inputs from a timer object, or resets the form when `null`/falsy.
   * When editing an existing timer, computes the remaining duration (`Math.max(0, timer.time - Date.now())`)
   * to display in `<de-input-period>`.
   *
   * @param {Object|null|undefined} timer - Timer data object to populate, or `null` to reset.
   */
  set value(timer)
  {
    this.timer = timer || null;
    if (this.rendered)
    {
      this.form_elem.reset();
      this.duration_input.value = null;

      if (this.timer)
      {
        this.title_input.value = this.timer.title || "";
        this.description_input.value = this.timer.description || "";
        const remaining = this.timer.time ? Math.max(0, this.timer.time - Date.now()) : 0;
        this.duration_input.value = remaining > 0 ? remaining : null;
      }
    }
    else
    {
      this.has_pending_value = true;
      this.pending_value = this.timer;
    }
  }

  /**
   * Reads the current form inputs and returns a normalized timer data object
   * with `time` as the target occurrence epoch timestamp in milliseconds (`Date.now() + duration`).
   *
   * @returns {TimerDialogValue} Current timer form values.
   */
  get value()
  {
    const parsed_duration = parseInt(this.duration_input?.value, 10);
    const duration_ms = Number.isFinite(parsed_duration) && parsed_duration > 0 ? parsed_duration : 0;
    const time = Date.now() + duration_ms;

    const res =
    {
      title: this.title_input.value,
      description: this.description_input.value || null,
      time
    };

    return res;
  }

  // methods ==================================================================

  /**
   * Opens the modal dialog. When `timer` is passed (including `null`), updates `this.value`
   * before opening and sets the header title to `"Edit Timer"` or `"Create Timer"`.
   *
   * @param {Object|null} [timer] - Optional timer to edit, or `null` to create a new timer.
   * @returns {void}
   */
  Show_Modal(timer)
  {
    if (arguments.length > 0)
    {
      this.value = timer;
    }

    if (this.header_elem)
    {
      this.header_elem.innerText = this.timer ? "Edit Timer" : "Create Timer";
    }

    this.dlg.showModal();
  }

  /**
   * Closes the modal dialog.
   *
   * @returns {void}
   */
  Close()
  {
    this.dlg.close();
  }

  // events ===================================================================

  /**
   * Dispatches an `ok` CustomEvent with the current form value when OK is clicked.
   *
   * @returns {void}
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
   * @returns {string} HTML markup for the timer dialog.
   */
  Layout_HTML()
  {
    const p = this.id_prefix;

    const html = `
      <dialog cid="dlg">
        <form cid="form_elem" method="dialog">
          <header cid="header_elem">Create Timer</header>

          <main>
            <!-- title -->
            <div class="field">
              <label>
                <button class="info" popovertarget="${p}_title_info" type="button">i</button>
                <div popover id="${p}_title_info">
                  <button class="img close" popovertarget="${p}_title_info" popovertargetaction="hide" type="button">
                    <img src="/images/close.svg" alt="Close">
                  </button>
                  Titles are optional.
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
            <!-- duration -->
            <div class="field">
              <label>
                <button class="info" popovertarget="${p}_duration_info" type="button">i</button>
                <div popover id="${p}_duration_info">
                  <button class="img close" popovertarget="${p}_duration_info" popovertargetaction="hide" type="button">
                    <img src="/images/close.svg" alt="Close">
                  </button>
                  Set the countdown duration for this timer (Days, Hours, Minutes, Seconds).
                </div>
                Duration
              </label>
              <de-input-period cid="duration_input"></de-input-period>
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
   *
   * @returns {void}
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

Utils.Register_Element(DeTimerDlg);
export default DeTimerDlg;
