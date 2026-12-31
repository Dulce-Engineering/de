import DE from "/component/DeDial/dedial.js?v=5";
import "/component/de-input-period/index.js?v=6";
import "/component/de-input-repeat/index.js?v=6";
import Recurrence from "../../lib/Recurrence.js?v=5";
import Utils from "/lib/Utils.js?v=5";

let instance_counter = 0;

/**
 * DeEventDlg is a Web Component that encapsulates the Create/Edit Timer modal dialog
 * in the TempusToi PWA.
 *
 * It provides `Show_Modal(timer)` to open the modal dialog and a `value` getter/setter
 * to read and write timer form data (`title`, `description`, `time`, `recurrence`).
 *
 * @customElement de-event-dlg
 * @property {Object|null} timer - The original timer object being edited, or null when creating.
 * @property {Object} value - Gets or sets the timer form data (`{ title, description, time, recurrence }`).
 * @property {HTMLDialogElement} dlg - Underlying `<dialog>` element.
 * @property {HTMLFormElement} form_elem - Underlying `<form>` element.
 * @property {HTMLElement} header_elem - Dialog header element.
 * @property {HTMLInputElement} title_input - Timer title input element.
 * @property {HTMLTextAreaElement} description_input - Timer notes textarea element.
 * @property {HTMLInputElement} date_input - Target date input element.
 * @property {HTMLInputElement} time_input - Target time input element.
 * @property {HTMLElement} millis_input - `<de-input-period>` countdown period input element.
 * @property {HTMLElement} repeat_input - `<de-input-repeat>` recurrence input element.
 * @property {HTMLButtonElement} ok_btn - Submit/OK button.
 * @property {HTMLButtonElement} clr_btn - Reset button.
 * @property {HTMLButtonElement} cancel_btn - Cancel button.
 * @fires CustomEvent#ok - Dispatched when the user clicks OK; `event.detail` contains the form value.
 */
class DeEventDlg extends HTMLElement
{
  static tname = "de-event-dlg";

  /**
   * Initializes the DeEventDlg component instance and binds event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.timer = null;
    this.has_pending_value = false;
    this.pending_value = null;
    this.id_prefix = `de_event_dlg_${++instance_counter}`;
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
   * Populates the dialog form inputs from a timer object, or resets the form when null/falsy.
   *
   * @param {Object|null|undefined} timer - Timer data object to populate, or null to reset.
   */
  set value(timer)
  {
    this.timer = timer || null;
    if (this.rendered)
    {
      this.form_elem.reset();
      this.repeat_input.value = null;

      if (this.timer)
      {
        this.title_input.value = this.timer.title || "";
        this.description_input.value = this.timer.description || "";

        if (this.timer.time)
        {
          const d = new Date(this.timer.time);
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, "0");
          const day = String(d.getDate()).padStart(2, "0");
          this.date_input.value = `${year}-${month}-${day}`;

          const hours = String(d.getHours()).padStart(2, "0");
          const mins = String(d.getMinutes()).padStart(2, "0");
          this.time_input.value = `${hours}:${mins}`;

          this.repeat_input.date = this.timer.time;
        }

        this.repeat_input.value = this.timer.recurrence || null;
      }
    }
    else
    {
      this.has_pending_value = true;
      this.pending_value = this.timer;
    }
  }

  /**
   * Reads the current form inputs and returns a normalized timer data object.
   *
   * @returns {{ title: string, description: string|null, time: number, recurrence: Object|null }}
   */
  get value()
  {
    let time = DE.Utils.Time_Strs_To_Millis(
      this.date_input.value,
      this.time_input.value,
      this.millis_input.value
    );
    if (!time)
    {
      time = Date.now();
    }

    const recurrence = this.repeat_input.value;
    time = Recurrence.Align_Start_Time(time, recurrence);

    const res =
    {
      title: this.title_input.value,
      description: this.description_input.value || null,
      time,
      recurrence
    };

    return res;
  }

  // methods ==================================================================

  /**
   * Opens the modal dialog. When `timer` is passed (including `null`), updates `this.value`
   * before opening and sets the header title to "Edit Timer" or "Create Timer".
   *
   * @param {Object|null} [timer] - Optional timer to edit, or null to create a new timer.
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
   */
  Close()
  {
    this.dlg.close();
  }

  // events ===================================================================

  /**
   * Keeps the repeat input's anchor date synchronized when the date field changes.
   */
  On_Date_Change()
  {
    this.repeat_input.date = this.date_input.value;
  }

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
   * @returns {string} HTML markup for the timer dialog.
   */
  Layout_HTML()
  {
    const p = this.id_prefix;

    return `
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
                  Notes are optional.
                </div>
                Notes
              </label>
              <textarea cid="description_input" rows="1"></textarea>
            </div>
            <!-- date & time -->
            <div class="field-row">
              <!-- date -->
              <div class="field">
                <label>
                  <button class="info" popovertarget="${p}_date_info" type="button">i</button>
                  <div popover id="${p}_date_info">
                    <button class="img close" popovertarget="${p}_date_info" popovertargetaction="hide" type="button">
                      <img src="/images/close.svg" alt="Close">
                    </button>
                    Dates are optional. If not provided, will default to today's date.
                  </div>
                  Date
                </label>
                <input cid="date_input" type="date">
              </div>
              <!-- time -->
              <div class="field">
                <label>
                  <button class="info" popovertarget="${p}_time_info" type="button">i</button>
                  <div popover id="${p}_time_info">
                    <button class="img close" popovertarget="${p}_time_info" popovertargetaction="hide" type="button">
                      <img src="/images/close.svg" alt="Close">
                    </button>
                    Times are optional. If not provided, will default to the start of the day.
                  </div>
                  Time
                </label>
                <input cid="time_input" type="time">
              </div>
            </div>
            <!-- period -->
            <div class="field">
              <label>
                <button class="info" popovertarget="${p}_period_info" type="button">i</button>
                <div popover id="${p}_period_info">
                  <button class="img close" popovertarget="${p}_period_info" popovertargetaction="hide" type="button">
                    <img src="/images/close.svg" alt="Close">
                  </button>
                  Periods are optional. If provided, they will override any date or time setting.
                  A period indicates that the timer should count down a specific amount of time, rather than TO a set date or time.
                </div>
                Period
              </label>
              <de-input-period cid="millis_input"></de-input-period>
            </div>
            <!-- repeat -->
            <div class="field">
              <label>
                <button class="info" popovertarget="${p}_repeat_info" type="button">i</button>
                <div popover id="${p}_repeat_info">
                  <button class="img close" popovertarget="${p}_repeat_info" popovertargetaction="hide" type="button">
                    <img src="/images/close.svg" alt="Close">
                  </button>
                  Set how often this timer repeats (leave at 0 for a one-time timer).
                  When repeating weekly, select one or more days of the week under "Repeat on".
                </div>
                Repeat
              </label>
              <de-input-repeat cid="repeat_input"></de-input-repeat>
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

    this.date_input.addEventListener("change", this.On_Date_Change);
    this.ok_btn.addEventListener("click", this.On_Click_Ok);

    this.rendered = true;
    if (this.has_pending_value)
    {
      this.has_pending_value = false;
      this.value = this.pending_value;
    }
  }
}

Utils.Register_Element(DeEventDlg);
export default DeEventDlg;
