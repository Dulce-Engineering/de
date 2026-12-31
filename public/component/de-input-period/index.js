/**
 * @file index.js — `DeInputPeriod` (`<de-input-period>`) Web Component for entering
 * relative time durations (days, hours, minutes, seconds) via a read-only summary input
 * paired with an edit button that opens a modal dialog containing four `<de-input-int>`
 * controls with vertical quick-add buttons.
 *
 * @module component/de-input-period
 */

import Utils from "../../lib/Utils.js";
import "../de-input-int/index.js";

/**
 * Duration parts representing a relative period.
 *
 * @typedef {Object} PeriodParts
 * @property {number} days - Non-negative integer day count.
 * @property {number} hours - Non-negative integer hour count.
 * @property {number} minutes - Non-negative integer minute count.
 * @property {number} seconds - Non-negative integer second count.
 */

/**
 * Default display string shown in the read-only summary input when no period is set.
 *
 * @type {string}
 */
const DEFAULT_DISPLAY_TEXT = "No period";

/**
 * `DeInputPeriod` is a custom Web Component for entering countdown/duration periods.
 *
 * It renders a compact read-only summary input displaying the active duration
 * (e.g. `"25 minutes"`, `"1 hour, 30 minutes"`, or `"No period"`) beside an edit button.
 * Clicking the button (or read-only input) opens a modal `<dialog>` with four
 * `<de-input-int>` components for Days, Hours, Minutes, and Seconds, with quick-add
 * buttons stacked vertically below each numeric field.
 *
 * @customElement de-input-period
 * @extends HTMLElement
 * @attribute {string} [value] - Optional initial period in total milliseconds.
 * @property {string} value - Gets total period in milliseconds as a string (`""` when zero), or sets from milliseconds / `{ days, hours, minutes, seconds }` / `null`.
 * @property {PeriodParts} parts - Read-only copy of the current committed `{ days, hours, minutes, seconds }` breakdown.
 * @property {boolean} rendered - Whether `Render()` has completed.
 * @property {PeriodParts} current_parts - Internal committed duration parts.
 * @property {HTMLInputElement} display_input - Read-only summary input (`cid="display_input"`).
 * @property {HTMLButtonElement} open_btn - Trigger button that opens the period dialog (`cid="open_btn"`).
 * @property {HTMLDialogElement} dlg - Modal `<dialog>` housing the four `<de-input-int>` fields (`cid="dlg"`).
 * @property {HTMLElement} days_elem - `<de-input-int>` for Days (`cid="days_elem"`).
 * @property {HTMLElement} hours_elem - `<de-input-int>` for Hours (`cid="hours_elem"`).
 * @property {HTMLElement} mins_elem - `<de-input-int>` for Minutes (`cid="mins_elem"`).
 * @property {HTMLElement} secs_elem - `<de-input-int>` for Seconds (`cid="secs_elem"`).
 * @property {HTMLButtonElement} ok_btn - Dialog confirm button (`cid="ok_btn"`).
 * @property {HTMLButtonElement} reset_btn - Dialog reset button (`cid="reset_btn"`).
 * @property {HTMLButtonElement} cancel_btn - Dialog cancel button (`cid="cancel_btn"`).
 * @fires Event#input - Dispatched (bubbling) when the user confirms a period update via OK.
 * @fires Event#change - Dispatched (bubbling) when the user confirms a period update via OK.
 *
 * @example
 * <link rel="stylesheet" href="/component/de-input-int/style.css">
 * <link rel="stylesheet" href="/component/de-input-period/style.css">
 * <de-input-period id="period_input"></de-input-period>
 *
 * @example
 * period_input.value = 1500000; // 25 minutes -> displays "25 minutes"
 * console.log(period_input.value); // "1500000"
 */
class DeInputPeriod extends HTMLElement
{
  /**
   * Custom element tag name registered via `Utils.Register_Element`.
   *
   * @type {string}
   */
  static tname = "de-input-period";

  /**
   * Observed HTML attributes reflected onto the component.
   *
   * @type {string[]}
   */
  static observedAttributes =
  [
    "value"
  ];

  /**
   * Returns a fresh zeroed `PeriodParts` object.
   *
   * @returns {PeriodParts} Zeroed duration parts.
   */
  static Default_Parts()
  {
    const res =
    {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0
    };
    return res;
  }

  /**
   * Sanitizes a single duration unit into a non-negative integer (`>= 0`).
   *
   * @param {number|string|null|undefined} raw - Raw numeric input.
   * @returns {number} Non-negative integer value.
   */
  static Normalize_Unit(raw)
  {
    let res = 0;

    if (raw !== null && raw !== undefined && raw !== "")
    {
      const num = typeof raw === "number" ? raw : Number(String(raw).trim());
      if (Number.isInteger(num) && num > 0)
      {
        res = num;
      }
    }

    return res;
  }

  /**
   * Converts `PeriodParts` into total milliseconds.
   *
   * @param {Partial<PeriodParts>|null|undefined} parts - Duration components.
   * @returns {number} Total duration in milliseconds (`>= 0`).
   */
  static Parts_To_Millis(parts)
  {
    let millis = 0;

    if (parts && typeof parts === "object")
    {
      const days = DeInputPeriod.Normalize_Unit(parts.days);
      const hours = DeInputPeriod.Normalize_Unit(parts.hours);
      const minutes = DeInputPeriod.Normalize_Unit(parts.minutes);
      const seconds = DeInputPeriod.Normalize_Unit(parts.seconds);

      millis =
        days * Utils.MILLIS_DAY +
        hours * Utils.MILLIS_HOUR +
        minutes * Utils.MILLIS_MINUTE +
        seconds * Utils.MILLIS_SECOND;
    }

    return millis;
  }

  /**
   * Decomposes a millisecond duration into `{ days, hours, minutes, seconds }`.
   *
   * @param {number|string|null|undefined} raw_millis - Total milliseconds.
   * @returns {PeriodParts} Normalized duration parts.
   */
  static Decompose_Millis(raw_millis)
  {
    const res = DeInputPeriod.Default_Parts();

    if (raw_millis !== null && raw_millis !== undefined && raw_millis !== "")
    {
      const total = typeof raw_millis === "number" ? raw_millis : Number(String(raw_millis).trim());
      if (Number.isFinite(total) && total > 0)
      {
        let remaining = Math.floor(total);
        res.days = Math.floor(remaining / Utils.MILLIS_DAY);
        remaining %= Utils.MILLIS_DAY;
        res.hours = Math.floor(remaining / Utils.MILLIS_HOUR);
        remaining %= Utils.MILLIS_HOUR;
        res.minutes = Math.floor(remaining / Utils.MILLIS_MINUTE);
        remaining %= Utils.MILLIS_MINUTE;
        res.seconds = Math.floor(remaining / Utils.MILLIS_SECOND);
      }
    }

    return res;
  }

  /**
   * Normalizes an arbitrary value (milliseconds number/string, `{ days, hours, minutes, seconds }`,
   * or `null`/`""`) into a clean `PeriodParts` object.
   *
   * @param {number|string|Partial<PeriodParts>|null|undefined} val - Input value.
   * @returns {PeriodParts} Normalized duration parts.
   */
  static Normalize_Parts(val)
  {
    let res = DeInputPeriod.Default_Parts();

    if (val && typeof val === "object")
    {
      res =
      {
        days: DeInputPeriod.Normalize_Unit(val.days),
        hours: DeInputPeriod.Normalize_Unit(val.hours),
        minutes: DeInputPeriod.Normalize_Unit(val.minutes),
        seconds: DeInputPeriod.Normalize_Unit(val.seconds)
      };
    }
    else if (val !== null && val !== undefined && val !== "")
    {
      res = DeInputPeriod.Decompose_Millis(val);
    }

    return res;
  }

  /**
   * Formats `PeriodParts` into a human-readable summary string for the read-only input.
   *
   * @param {Partial<PeriodParts>|null|undefined} parts - Duration parts to format.
   * @returns {string} Summary text (e.g. `"No period"`, `"25 minutes"`, `"1 hour, 30 minutes"`).
   */
  static Format_Display(parts)
  {
    let res = DEFAULT_DISPLAY_TEXT;
    const norm = DeInputPeriod.Normalize_Parts(parts);
    const segments = [];

    if (norm.days > 0)
    {
      segments.push(norm.days === 1 ? "1 day" : `${norm.days} days`);
    }
    if (norm.hours > 0)
    {
      segments.push(norm.hours === 1 ? "1 hour" : `${norm.hours} hours`);
    }
    if (norm.minutes > 0)
    {
      segments.push(norm.minutes === 1 ? "1 minute" : `${norm.minutes} minutes`);
    }
    if (norm.seconds > 0)
    {
      segments.push(norm.seconds === 1 ? "1 second" : `${norm.seconds} seconds`);
    }

    if (segments.length > 0)
    {
      res = segments.join(", ");
    }

    return res;
  }

  /**
   * Initializes the `DeInputPeriod` instance, binds `On_*` event handlers, and sets default state.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.current_parts = DeInputPeriod.Default_Parts();
    this.has_pending_value = false;
    this.pending_value = null;
  }

  /**
   * Lifecycle callback invoked when the element is inserted into the DOM.
   * Renders the summary input and modal dialog, and attaches a `reset` listener to any enclosing `<form>`.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();

    if (this.display_input?.form)
    {
      this.display_input.form.addEventListener("reset", this.On_Reset);
    }
  }

  // properties ===============================================================

  /**
   * Gets the committed period as a millisecond string (`""` when zero / unset)
   * for direct compatibility with `DE.Utils.Time_Strs_To_Millis()`.
   *
   * @returns {string} Millisecond duration string or `""` when zero.
   */
  get value()
  {
    const millis = DeInputPeriod.Parts_To_Millis(this.current_parts);
    const str = millis === 0 ? "" : millis.toString();
    return str;
  }

  /**
   * Sets the committed period from milliseconds (number/string), a `PeriodParts` object,
   * or `null`/`""` to clear to zero.
   *
   * @param {number|string|Partial<PeriodParts>|null|undefined} v - New period value.
   */
  set value(v)
  {
    if (this.rendered)
    {
      this.current_parts = DeInputPeriod.Normalize_Parts(v);
      this.Sync_Controls_From_Parts(this.current_parts);
      this.Update_Display();
    }
    else
    {
      this.has_pending_value = true;
      this.pending_value = v;
      this.current_parts = DeInputPeriod.Normalize_Parts(v);
    }
  }

  /**
   * Returns a shallow copy of the current committed `{ days, hours, minutes, seconds }` parts.
   *
   * @returns {PeriodParts} Copy of committed duration parts.
   */
  get parts()
  {
    const res =
    {
      days: this.current_parts.days,
      hours: this.current_parts.hours,
      minutes: this.current_parts.minutes,
      seconds: this.current_parts.seconds
    };
    return res;
  }

  // attributes ===============================================================

  /**
   * Reflects changes to the observed `value` attribute.
   *
   * @param {string} name - Attribute name.
   * @param {string|null} old_value - Previous attribute value.
   * @param {string|null} new_value - New attribute value.
   * @returns {void}
   */
  attributeChangedCallback(name, old_value, new_value)
  {
    if (name === "value" && old_value !== new_value)
    {
      this.value = new_value;
    }
  }

  // methods ==================================================================

  /**
   * Opens the modal period picker dialog synced with the current committed parts.
   *
   * @returns {void}
   */
  Open_Dialog()
  {
    if (this.rendered && this.dlg)
    {
      this.Sync_Controls_From_Parts(this.current_parts);

      if (typeof this.dlg.showModal === "function")
      {
        if (!this.dlg.open)
        {
          this.dlg.showModal();
        }
      }
      else
      {
        this.dlg.setAttribute("open", "");
      }

      if (this.days_elem?.input_elem && typeof this.days_elem.input_elem.focus === "function")
      {
        this.days_elem.input_elem.focus();
      }
    }
  }

  /**
   * Closes the modal period picker dialog if open.
   *
   * @returns {void}
   */
  Close_Dialog()
  {
    if (this.rendered && this.dlg)
    {
      if (typeof this.dlg.close === "function")
      {
        if (this.dlg.open)
        {
          this.dlg.close();
        }
      }
      else
      {
        this.dlg.removeAttribute("open");
      }
    }
  }

  /**
   * Reads the draft values currently entered in the four `<de-input-int>` dialog fields.
   *
   * @returns {PeriodParts} Normalized draft duration parts.
   */
  Read_Controls()
  {
    const res =
    {
      days: DeInputPeriod.Normalize_Unit(this.days_elem?.value),
      hours: DeInputPeriod.Normalize_Unit(this.hours_elem?.value),
      minutes: DeInputPeriod.Normalize_Unit(this.mins_elem?.value),
      seconds: DeInputPeriod.Normalize_Unit(this.secs_elem?.value)
    };
    return res;
  }

  /**
   * Synchronizes the four `<de-input-int>` controls to reflect `parts` (using `null` for zero
   * fields so empty placeholders remain clean).
   *
   * @param {PeriodParts} parts - Duration parts to display in the dialog controls.
   * @returns {void}
   */
  Sync_Controls_From_Parts(parts)
  {
    const norm = DeInputPeriod.Normalize_Parts(parts);

    if (this.days_elem) this.days_elem.value = norm.days > 0 ? norm.days : null;
    if (this.hours_elem) this.hours_elem.value = norm.hours > 0 ? norm.hours : null;
    if (this.mins_elem) this.mins_elem.value = norm.minutes > 0 ? norm.minutes : null;
    if (this.secs_elem) this.secs_elem.value = norm.seconds > 0 ? norm.seconds : null;
  }

  /**
   * Updates the read-only summary input's visible text and tooltip from `this.current_parts`.
   *
   * @returns {void}
   */
  Update_Display()
  {
    if (this.display_input)
    {
      const summary = DeInputPeriod.Format_Display(this.current_parts);
      this.display_input.value = summary;
      this.display_input.title = summary;
    }
  }

  // events ===================================================================

  /**
   * Opens the period dialog when the edit button or read-only summary input is clicked.
   *
   * @returns {void}
   */
  On_Click_Open()
  {
    this.Open_Dialog();
  }

  /**
   * Commits the draft `<de-input-int>` values when OK is clicked, updates the summary input,
   * closes the dialog, and dispatches bubbling `input` and `change` events.
   *
   * @returns {void}
   */
  On_Click_Ok()
  {
    this.current_parts = this.Read_Controls();
    this.Update_Display();
    this.Close_Dialog();
    this.dispatchEvent(new Event("input", { bubbles: true }));
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }

  /**
   * Clears all four `<de-input-int>` dialog fields to `null` without closing the dialog.
   *
   * @returns {void}
   */
  On_Click_Reset()
  {
    this.Sync_Controls_From_Parts(DeInputPeriod.Default_Parts());
  }

  /**
   * Discards draft edits by restoring dialog controls to `current_parts` and closes the dialog.
   *
   * @returns {void}
   */
  On_Click_Cancel()
  {
    this.Sync_Controls_From_Parts(this.current_parts);
    this.Close_Dialog();
  }

  /**
   * Handles native `<dialog>` `cancel` events (e.g., pressing Escape) so dismissing the period
   * picker discards draft edits without propagating to an enclosing modal dialog.
   *
   * @param {Event} event - Native dialog cancel event.
   * @returns {void}
   */
  On_Dialog_Cancel(event)
  {
    if (event)
    {
      event.preventDefault();
      event.stopPropagation();
    }
    this.On_Click_Cancel();
  }

  /**
   * Handles enclosing `<form>` `reset` events by clearing the committed period, resetting
   * dialog inputs, and restoring `"No period"` in the summary display.
   *
   * @returns {void}
   */
  On_Reset()
  {
    this.current_parts = DeInputPeriod.Default_Parts();
    this.Sync_Controls_From_Parts(this.current_parts);
    this.Update_Display();
  }

  // rendering ================================================================

  /**
   * Returns the component's inline HTML template string containing the read-only summary
   * input, edit trigger button, and modal `<dialog>` with four `<de-input-int>` fields.
   *
   * @returns {string} HTML markup for `<de-input-period>`.
   */
  Layout_HTML()
  {
    const html = `
      <div class="period-summary">
        <input
          cid="display_input"
          class="period-display"
          type="text"
          readonly
          value="${DEFAULT_DISPLAY_TEXT}"
          aria-label="Countdown period"
        >
        <button
          cid="open_btn"
          class="period-open-btn"
          type="button"
          title="Edit period"
          aria-label="Edit period"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M5 2h14"></path>
            <path d="M5 22h14"></path>
            <path d="M7 2v5l5 5 5-5V2"></path>
            <path d="M7 22v-5l5-5 5 5v5"></path>
          </svg>
        </button>
      </div>

      <dialog cid="dlg" class="period-dlg">
        <div class="period-dlg-panel">
          <header>Period</header>
          <main>
            <div class="period-fields">
              <div class="period-unit">
                <label>Days</label>
                <de-input-int cid="days_elem" placeholder="0"></de-input-int>
              </div>
              <div class="period-unit">
                <label>Hours</label>
                <de-input-int cid="hours_elem" placeholder="0"></de-input-int>
              </div>
              <div class="period-unit">
                <label>Minutes</label>
                <de-input-int cid="mins_elem" placeholder="0"></de-input-int>
              </div>
              <div class="period-unit">
                <label>Seconds</label>
                <de-input-int cid="secs_elem" placeholder="0"></de-input-int>
              </div>
            </div>
          </main>
          <footer>
            <button cid="ok_btn" type="button">OK</button>
            <button cid="reset_btn" type="button">Reset</button>
            <button cid="cancel_btn" type="button">Cancel</button>
          </footer>
        </div>
      </dialog>
    `;
    return html;
  }

  /**
   * Renders the inline template, binds `cid` shortcuts, applies any pending value,
   * and registers dialog/button event listeners.
   *
   * @returns {void}
   */
  Render()
  {
    const html = this.Layout_HTML();
    const html_elements = Utils.To_Document(html, this);
    this.replaceChildren(html_elements);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.display_input.addEventListener("click", this.On_Click_Open);
    this.open_btn.addEventListener("click", this.On_Click_Open);
    this.ok_btn.addEventListener("click", this.On_Click_Ok);
    this.reset_btn.addEventListener("click", this.On_Click_Reset);
    this.cancel_btn.addEventListener("click", this.On_Click_Cancel);
    this.dlg.addEventListener("cancel", this.On_Dialog_Cancel);

    this.rendered = true;

    if (this.has_pending_value)
    {
      this.has_pending_value = false;
      this.value = this.pending_value;
    }
    else
    {
      this.Sync_Controls_From_Parts(this.current_parts);
      this.Update_Display();
    }
  }
}

Utils.Register_Element(DeInputPeriod);
export default DeInputPeriod;
