/**
 * @file index.js — `DeInputRepeat` (`<de-input-repeat>`) Web Component for configuring
 * event and timer recurrence rules via a read-only summary input paired with a trigger
 * button that opens a modal recurrence picker dialog.
 *
 * @module component/de-input-repeat
 */

import Utils from "../../lib/Utils.js";

/**
 * Valid recurrence time scale identifiers.
 *
 * @typedef {"SCALE_DAY"|"SCALE_WEEK"|"SCALE_MONTH"|"SCALE_YEAR"} RepeatScale
 */

/**
 * Valid weekly recurrence weekday identifiers.
 *
 * @typedef {"WEEKDAYS_MONDAY"|"WEEKDAYS_TUESDAY"|"WEEKDAYS_WEDNESDAY"|"WEEKDAYS_THURSDAY"|"WEEKDAYS_FRIDAY"|"WEEKDAYS_SATURDAY"|"WEEKDAYS_SUNDAY"} RepeatWeekday
 */

/**
 * Valid monthly recurrence mode identifiers.
 *
 * @typedef {"MONTH_DAY"|"MONTH_WEEK"} RepeatMonthMode
 */

/**
 * Recurrence rule payload read from and written to `DeInputRepeat.prototype.value`.
 *
 * @typedef {Object} RepeatValue
 * @property {number} rate - Repeat interval count (`0` means non-recurring / one-time).
 * @property {RepeatScale} scale - Time unit scale (`SCALE_DAY`, `SCALE_WEEK`, `SCALE_MONTH`, or `SCALE_YEAR`).
 * @property {RepeatWeekday[]|null} weekdays - Selected weekdays when `scale` is `"SCALE_WEEK"`, or `null` otherwise (or if none checked).
 * @property {RepeatMonthMode|null} month - Selected monthly mode (`"MONTH_DAY"` or `"MONTH_WEEK"`) when `scale` is `"SCALE_MONTH"`, or `null` otherwise.
 */

/**
 * Weekday shortcut property keys ordered by `Date.prototype.getDay()` index (`0 = sunday` .. `6 = saturday`).
 *
 * @type {string[]}
 */
const DAY_KEYS =
[
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday"
];

/**
 * Canonical Monday-to-Sunday order for weekday serialization and display formatting.
 *
 * @type {RepeatWeekday[]}
 */
const WEEKDAY_ORDER =
[
  "WEEKDAYS_MONDAY",
  "WEEKDAYS_TUESDAY",
  "WEEKDAYS_WEDNESDAY",
  "WEEKDAYS_THURSDAY",
  "WEEKDAYS_FRIDAY",
  "WEEKDAYS_SATURDAY",
  "WEEKDAYS_SUNDAY"
];

/**
 * Lookup map from serialized `WEEKDAYS_*` value strings to internal checkbox `cid` shortcut property names.
 *
 * @type {Object<RepeatWeekday, string>}
 */
const WEEKDAY_VALUE_TO_KEY =
{
  "WEEKDAYS_MONDAY": "monday",
  "WEEKDAYS_TUESDAY": "tuesday",
  "WEEKDAYS_WEDNESDAY": "wednesday",
  "WEEKDAYS_THURSDAY": "thursday",
  "WEEKDAYS_FRIDAY": "friday",
  "WEEKDAYS_SATURDAY": "saturday",
  "WEEKDAYS_SUNDAY": "sunday"
};

/**
 * Full English weekday names keyed by `WEEKDAYS_*` value.
 *
 * @type {Object<RepeatWeekday, string>}
 */
const WEEKDAY_FULL_LABELS =
{
  "WEEKDAYS_MONDAY": "Monday",
  "WEEKDAYS_TUESDAY": "Tuesday",
  "WEEKDAYS_WEDNESDAY": "Wednesday",
  "WEEKDAYS_THURSDAY": "Thursday",
  "WEEKDAYS_FRIDAY": "Friday",
  "WEEKDAYS_SATURDAY": "Saturday",
  "WEEKDAYS_SUNDAY": "Sunday"
};

/**
 * Short English weekday abbreviations keyed by `WEEKDAYS_*` value.
 *
 * @type {Object<RepeatWeekday, string>}
 */
const WEEKDAY_SHORT_LABELS =
{
  "WEEKDAYS_MONDAY": "Mon",
  "WEEKDAYS_TUESDAY": "Tue",
  "WEEKDAYS_WEDNESDAY": "Wed",
  "WEEKDAYS_THURSDAY": "Thu",
  "WEEKDAYS_FRIDAY": "Fri",
  "WEEKDAYS_SATURDAY": "Sat",
  "WEEKDAYS_SUNDAY": "Sun"
};

/**
 * Valid scale values recognized by `DeInputRepeat.Normalize_Value()`.
 *
 * @type {RepeatScale[]}
 */
const VALID_SCALES =
[
  "SCALE_DAY",
  "SCALE_WEEK",
  "SCALE_MONTH",
  "SCALE_YEAR"
];

/**
 * Valid monthly recurrence modes recognized by `DeInputRepeat.Normalize_Value()`.
 *
 * @type {RepeatMonthMode[]}
 */
const VALID_MONTH_MODES =
[
  "MONTH_DAY",
  "MONTH_WEEK"
];

/**
 * Default display string shown in the read-only summary input when recurrence is disabled.
 *
 * @type {string}
 */
const DEFAULT_DISPLAY_TEXT = "Does not repeat";

/**
 * `DeInputRepeat` is a custom Web Component for configuring event and timer recurrence rules.
 *
 * Modeled after native `date` and `time` inputs, it renders a compact read-only text input
 * displaying a human-readable summary of the active recurrence rule (e.g.
 * `"Repeats every week on Thursday"` or `"Does not repeat"`) beside a trigger button.
 * Clicking the button (or read-only input) opens a modal `<dialog>` containing the repeat
 * interval, time scale, weekly weekday checkboxes, and monthly mode controls.
 *
 * @customElement de-input-repeat
 * @extends HTMLElement
 * @slot header - Optional content prepended inside the field's `"Repeat"` `<label>` (such as an info button and popover).
 * @property {number|string|Date|null} date - Write-only anchor start date used for default weekly day selection and monthly label text.
 * @property {RepeatValue} value - Gets or sets the current committed recurrence configuration.
 * @property {RepeatValue} current_value - Committed recurrence configuration backed by the read-only summary input.
 * @property {boolean} rendered - Whether `Render()` has completed.
 * @property {number|string|Date|null} start_date - Stored anchor start date timestamp or value.
 * @property {boolean} weekdays_touched - Whether weekday checkboxes have been manually changed or loaded via `value`.
 * @property {HTMLInputElement} display_input - Read-only summary text input (`cid="display_input"`).
 * @property {HTMLButtonElement} open_btn - Trigger button that opens the recurrence dialog (`cid="open_btn"`).
 * @property {HTMLDialogElement} dlg - Modal `<dialog>` housing the recurrence picker controls (`cid="dlg"`).
 * @property {HTMLInputElement} repeat_every - Numeric repeat interval input (`cid="repeat_every"`).
 * @property {HTMLSelectElement} repeat_scale - Time scale dropdown (`cid="repeat_scale"`).
 * @property {HTMLDivElement} repeat_weekdays - Weekly weekday checkbox container (`cid="repeat_weekdays"`).
 * @property {HTMLInputElement} monday - Monday checkbox (`cid="monday"`).
 * @property {HTMLInputElement} tuesday - Tuesday checkbox (`cid="tuesday"`).
 * @property {HTMLInputElement} wednesday - Wednesday checkbox (`cid="wednesday"`).
 * @property {HTMLInputElement} thursday - Thursday checkbox (`cid="thursday"`).
 * @property {HTMLInputElement} friday - Friday checkbox (`cid="friday"`).
 * @property {HTMLInputElement} saturday - Saturday checkbox (`cid="saturday"`).
 * @property {HTMLInputElement} sunday - Sunday checkbox (`cid="sunday"`).
 * @property {HTMLSelectElement} repeat_month - Monthly recurrence mode dropdown (`cid="repeat_month"`).
 * @property {HTMLSpanElement} month_day - Day-of-month label span (`cid="month_day"`).
 * @property {HTMLSpanElement} position - Ordinal week-of-month label span (`cid="position"`).
 * @property {HTMLSpanElement} day_name - Weekday name label span (`cid="day_name"`).
 * @property {HTMLButtonElement} ok_btn - Dialog confirm button (`cid="ok_btn"`).
 * @property {HTMLButtonElement} reset_btn - Dialog reset/clear button (`cid="reset_btn"`).
 * @property {HTMLButtonElement} cancel_btn - Dialog cancel button (`cid="cancel_btn"`).
 * @fires Event#change - Dispatched (bubbling) when the user confirms a recurrence update via OK.
 *
 * @example
 * <link rel="stylesheet" href="/component/de-input-repeat/style.css">
 * <de-input-repeat id="repeat_input">
 *   <button slot="header" type="button">i</button>
 * </de-input-repeat>
 *
 * @example
 * repeat_input.date = "2026-12-31";
 * repeat_input.value = {
 *   rate: 1,
 *   scale: "SCALE_WEEK",
 *   weekdays: ["WEEKDAYS_THURSDAY"],
 *   month: null
 * };
 * // display_input.value -> "Repeats every week on Thursday"
 */
class DeInputRepeat extends HTMLElement
{
  /**
   * Custom element tag name registered via `Utils.Register_Element`.
   *
   * @type {string}
   */
  static tname = "de-input-repeat";

  /**
   * Returns a fresh non-recurring default `RepeatValue` object.
   *
   * @returns {RepeatValue} Default non-recurring configuration.
   */
  static Default_Value()
  {
    const res =
    {
      rate: 0,
      scale: "SCALE_DAY",
      weekdays: null,
      month: null
    };
    return res;
  }

  /**
   * Normalizes a raw recurrence object (or null/undefined) into a clean `RepeatValue`.
   * Accepts `weekdays` as either an array of `WEEKDAYS_*` identifiers or a comma-separated string.
   *
   * @param {Partial<RepeatValue>|null|undefined} occurrence - Raw recurrence payload.
   * @returns {RepeatValue} Normalized recurrence configuration.
   */
  static Normalize_Value(occurrence)
  {
    const res = DeInputRepeat.Default_Value();

    if (occurrence && typeof occurrence === "object")
    {
      const parsed_rate = parseInt(occurrence.rate, 10);
      res.rate = Number.isFinite(parsed_rate) && parsed_rate > 0 ? parsed_rate : 0;
      res.scale = VALID_SCALES.includes(occurrence.scale) ? occurrence.scale : "SCALE_DAY";

      if (res.scale === "SCALE_WEEK")
      {
        const raw_days = Array.isArray(occurrence.weekdays)
          ? occurrence.weekdays
          : (typeof occurrence.weekdays === "string"
            ? occurrence.weekdays.split(",")
            : []);
        const valid_set = new Set();
        for (const day_item of raw_days)
        {
          const trimmed = typeof day_item === "string" ? day_item.trim() : "";
          if (WEEKDAY_VALUE_TO_KEY[trimmed])
          {
            valid_set.add(trimmed);
          }
        }
        const ordered = WEEKDAY_ORDER.filter(day_val => valid_set.has(day_val));
        res.weekdays = ordered.length > 0 ? ordered : null;
      }

      if (res.scale === "SCALE_MONTH")
      {
        res.month = VALID_MONTH_MODES.includes(occurrence.month) ? occurrence.month : "MONTH_DAY";
      }
    }

    return res;
  }

  /**
   * Formats a recurrence rule into a natural, human-readable summary string suitable
   * for display inside the read-only summary input.
   *
   * @param {Partial<RepeatValue>|null|undefined} rule - Recurrence rule to format.
   * @returns {string} Human-readable summary (e.g. `"Does not repeat"`, `"Repeats every week on Thursday"`).
   */
  static Format_Display(rule)
  {
    let res = DEFAULT_DISPLAY_TEXT;
    const normalized = DeInputRepeat.Normalize_Value(rule);

    if (normalized.rate > 0)
    {
      const rate = normalized.rate;
      let unit_str = "";

      if (normalized.scale === "SCALE_DAY")
      {
        unit_str = rate === 1 ? "day" : `${rate} days`;
      }
      else if (normalized.scale === "SCALE_WEEK")
      {
        unit_str = rate === 1 ? "week" : `${rate} weeks`;
      }
      else if (normalized.scale === "SCALE_MONTH")
      {
        unit_str = rate === 1 ? "month" : `${rate} months`;
      }
      else if (normalized.scale === "SCALE_YEAR")
      {
        unit_str = rate === 1 ? "year" : `${rate} years`;
      }

      if (unit_str)
      {
        res = `Repeats every ${unit_str}`;

        if (normalized.scale === "SCALE_WEEK" && normalized.weekdays && normalized.weekdays.length > 0)
        {
          const days = normalized.weekdays;
          if (days.length === 7)
          {
            res += " on every day";
          }
          else if (days.length === 1)
          {
            res += ` on ${WEEKDAY_FULL_LABELS[days[0]]}`;
          }
          else if (days.length === 2)
          {
            res += ` on ${WEEKDAY_FULL_LABELS[days[0]]} and ${WEEKDAY_FULL_LABELS[days[1]]}`;
          }
          else
          {
            const short_names = days.map(day_val => WEEKDAY_SHORT_LABELS[day_val]);
            res += ` on ${short_names.join(", ")}`;
          }
        }
      }
    }

    return res;
  }

  /**
   * Initializes the `DeInputRepeat` instance, binds `On_*` event handlers, and sets default state.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.rendered = false;
    this.start_date = null;
    this.weekdays_touched = false;
    this.current_value = DeInputRepeat.Default_Value();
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

  // properties ===================================================================================

  /**
   * Sets the anchor start date used to refresh monthly option labels and—when weekly recurrence
   * is active and untouched—auto-select the anchor date's weekday.
   *
   * Accepts an ISO date string (`"YYYY-MM-DD"`), millisecond timestamp, `Date`, or falsy value
   * (which falls back to `Date.now()`).
   *
   * @param {number|string|Date|null|undefined} value - Anchor start date.
   */
  set date(value)
  {
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim()))
    {
      this.start_date = Utils.toDateOnly(value.trim()).getTime();
    }
    else
    {
      this.start_date = value || Date.now();
    }

    this.Update_Month();

    if (this.rendered && this.current_value.scale === "SCALE_WEEK" && !this.weekdays_touched)
    {
      this.Select_Default_Weekday();
      this.current_value = this.Read_Controls();
      this.Update_Display();
    }
  }

  /**
   * Reads the current committed recurrence rule.
   *
   * @returns {RepeatValue} Copy of the committed recurrence configuration object.
   */
  get value()
  {
    const res =
    {
      rate: this.current_value.rate,
      scale: this.current_value.scale,
      weekdays: this.current_value.weekdays ? [...this.current_value.weekdays] : null,
      month: this.current_value.month
    };
    return res;
  }

  /**
   * Sets the committed recurrence rule, syncs dialog controls, and refreshes the read-only summary input.
   * Passing `null` or a falsy value resets to non-recurring defaults (`rate: 0`, `scale: "SCALE_DAY"`).
   *
   * @param {Partial<RepeatValue>|null|undefined} occurrence - Recurrence rule to load, or `null` to reset.
   */
  set value(occurrence)
  {
    const normalized = DeInputRepeat.Normalize_Value(occurrence);
    this.weekdays_touched = Boolean(normalized.weekdays && normalized.weekdays.length > 0);
    this.current_value = normalized;

    if (this.rendered)
    {
      this.Sync_Controls_From_Value(this.current_value);
      if (this.current_value.scale === "SCALE_WEEK" && !this.weekdays_touched)
      {
        this.current_value = this.Read_Controls();
      }
      this.Update_Display();
    }
  }

  // public methods ===============================================================================

  /**
   * Opens the modal recurrence picker dialog populated with the current committed value.
   *
   * @returns {void}
   */
  Open_Dialog()
  {
    if (this.rendered && this.dlg)
    {
      this.Sync_Controls_From_Value(this.current_value);
      this.Update_Month();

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

      if (this.repeat_every && typeof this.repeat_every.focus === "function")
      {
        this.repeat_every.focus();
      }
    }
  }

  /**
   * Closes the modal recurrence picker dialog if currently open.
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

  // helpers ======================================================================================

  /**
   * Unchecks all seven weekday checkboxes (`monday` through `sunday`).
   *
   * @returns {void}
   */
  Clear_Weekdays()
  {
    for (const key of DAY_KEYS)
    {
      if (this[key])
      {
        this[key].checked = false;
      }
    }
  }

  /**
   * Checks whether at least one weekday checkbox is currently selected.
   *
   * @returns {boolean} `true` if any weekday checkbox is checked, otherwise `false`.
   */
  Has_Selected_Weekday()
  {
    let has_any = false;
    for (const key of DAY_KEYS)
    {
      if (this[key]?.checked)
      {
        has_any = true;
        break;
      }
    }
    return has_any;
  }

  /**
   * Clears all weekday checkboxes and selects the single weekday matching `this.start_date`
   * (or today's date when `start_date` is unset).
   *
   * @returns {void}
   */
  Select_Default_Weekday()
  {
    this.Clear_Weekdays();
    const anchor = this.start_date ? new Date(this.start_date) : new Date();
    const day_key = DAY_KEYS[anchor.getDay()];
    if (day_key && this[day_key])
    {
      this[day_key].checked = true;
    }
  }

  /**
   * Reads the current draft recurrence values directly from the dialog's form controls.
   *
   * @returns {RepeatValue} Normalized recurrence object representing current control states.
   */
  Read_Controls()
  {
    let weekdays = null;
    if (this.repeat_scale.value === "SCALE_WEEK")
    {
      const picked = [];
      for (const day_val of WEEKDAY_ORDER)
      {
        const key = WEEKDAY_VALUE_TO_KEY[day_val];
        if (this[key]?.checked)
        {
          picked.push(day_val);
        }
      }
      weekdays = picked.length > 0 ? picked : null;
    }

    const month = this.repeat_scale.value === "SCALE_MONTH" ? this.repeat_month.value : null;
    const raw_rate = parseInt(this.repeat_every.value, 10);
    const rate = Number.isFinite(raw_rate) && raw_rate > 0 ? raw_rate : 0;

    const res =
    {
      rate,
      scale: this.repeat_scale.value,
      weekdays,
      month
    };
    return res;
  }

  /**
   * Synchronizes the internal dialog inputs (`repeat_every`, `repeat_scale`, weekday checkboxes,
   * and `repeat_month`) to match the provided recurrence rule.
   *
   * @param {RepeatValue} rule - Recurrence rule to reflect in the dialog controls.
   * @returns {void}
   */
  Sync_Controls_From_Value(rule)
  {
    const normalized = DeInputRepeat.Normalize_Value(rule);
    this.Clear_Weekdays();

    this.repeat_every.value = normalized.rate;
    this.repeat_scale.value = normalized.scale;

    if (normalized.weekdays && normalized.weekdays.length > 0)
    {
      for (const day_val of normalized.weekdays)
      {
        const key = WEEKDAY_VALUE_TO_KEY[day_val];
        if (key && this[key])
        {
          this[key].checked = true;
        }
      }
    }

    if (normalized.month && this.repeat_month)
    {
      this.repeat_month.value = normalized.month;
    }

    this.Update_Scale_Visibility();
  }

  /**
   * Shows or hides scale-specific sub-controls (`repeat_weekdays`) and auto-selects
   * a default weekday when weekly mode is active with no checkboxes checked.
   *
   * @returns {void}
   */
  Update_Scale_Visibility()
  {
    const is_weekly = this.repeat_scale.value === "SCALE_WEEK";
    this.repeat_weekdays.hidden = !is_weekly;

    if (is_weekly && !this.Has_Selected_Weekday())
    {
      this.Select_Default_Weekday();
    }
  }

  /**
   * Updates the read-only summary input's visible string and tooltip from `this.current_value`.
   *
   * @returns {void}
   */
  Update_Display()
  {
    if (this.display_input)
    {
      const summary = DeInputRepeat.Format_Display(this.current_value);
      this.display_input.value = summary;
      this.display_input.title = summary;
    }
  }

  // events =======================================================================================

  /**
   * Handles clicks on the trigger button or read-only summary input by opening the recurrence dialog.
   *
   * @returns {void}
   */
  On_Click_Open()
  {
    this.Open_Dialog();
  }

  /**
   * Handles clicks on the dialog's OK button by committing the edited controls, updating the
   * summary display, closing the dialog, and dispatching a bubbling `change` event.
   *
   * @returns {void}
   */
  On_Click_Ok()
  {
    this.current_value = this.Read_Controls();
    this.weekdays_touched = Boolean(this.current_value.weekdays && this.current_value.weekdays.length > 0);
    this.Update_Display();
    this.Close_Dialog();
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }

  /**
   * Handles clicks on the dialog's Reset button by clearing dialog controls to non-recurring
   * defaults without closing the dialog.
   *
   * @returns {void}
   */
  On_Click_Reset()
  {
    this.weekdays_touched = false;
    this.Sync_Controls_From_Value(DeInputRepeat.Default_Value());
  }

  /**
   * Handles clicks on the dialog's Cancel button by restoring controls to the last committed
   * value and closing the dialog without dispatching `change`.
   *
   * @returns {void}
   */
  On_Click_Cancel()
  {
    this.Sync_Controls_From_Value(this.current_value);
    this.Close_Dialog();
  }

  /**
   * Handles native `<dialog>` `cancel` events (e.g., pressing Escape) so canceling the repeat
   * dialog discards draft edits and does not propagate to an enclosing modal dialog.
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
   * Handles interactive changes on the `repeat_scale` `<select>`.
   * When the user switches scales while `repeat_every` is `0`, automatically promotes the
   * interval to `1` so the chosen recurrence takes effect intuitively.
   *
   * @param {Event} [event] - Change event from `repeat_scale`.
   * @returns {void}
   */
  On_Repeat_Scale_Change(event)
  {
    const rate = parseInt(this.repeat_every.value, 10) || 0;
    if (event && rate === 0)
    {
      this.repeat_every.value = 1;
    }

    this.Update_Scale_Visibility();
  }

  /**
   * Marks weekday selection as user-modified and promotes `repeat_every` from `0` to `1`
   * if the user checks a weekday while the interval is zero.
   *
   * @param {Event} [event] - Change event from a weekday checkbox.
   * @returns {void}
   */
  On_Weekday_Change(event)
  {
    this.weekdays_touched = true;
    const rate = parseInt(this.repeat_every.value, 10) || 0;
    if (event?.target?.checked && rate === 0)
    {
      this.repeat_every.value = 1;
    }
  }

  /**
   * Handles enclosing `<form>` `reset` events by resetting the committed value, clearing
   * weekday selections, hiding sub-controls, resetting `start_date`, and restoring the
   * `"Does not repeat"` summary text.
   *
   * @returns {void}
   */
  On_Reset()
  {
    this.weekdays_touched = false;
    this.current_value = DeInputRepeat.Default_Value();
    this.Clear_Weekdays();
    this.repeat_weekdays.hidden = true;
    this.repeat_month.hidden = true;
    this.start_date = Date.now();
    this.Update_Month();
    this.Update_Display();
  }

  // rendering ====================================================================================

  /**
   * Updates the dynamic monthly option label spans (`month_day`, `position`, `day_name`)
   * based on `this.start_date` (e.g., day `31`, ordinal `"fifth"`, weekday `"Thursday"`).
   *
   * @returns {void}
   */
  Update_Month()
  {
    let day = "";
    let position = "";
    let day_name = "";

    if (this.start_date)
    {
      const date = new Date(this.start_date);
      day = date.getDate();

      const pos_str =
      [
        "first",
        "second",
        "third",
        "fourth",
        "fifth",
      ];
      const week = Math.trunc((day - 1) / 7);
      position = pos_str[week];

      const day_name_str =
      [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ];
      day_name = day_name_str[date.getDay()];
    }

    if (this.month_day) this.month_day.innerText = day;
    if (this.position) this.position.innerText = position;
    if (this.day_name) this.day_name.innerText = day_name;
  }

  /**
   * Returns the component's inline HTML template string containing the read-only summary
   * field, trigger button, and modal recurrence picker `<dialog>`.
   *
   * @returns {string} HTML markup for `<de-input-repeat>`.
   */
  Layout_HTML()
  {
    const html = `
      <label><slot name="header"></slot>Repeat</label>
      <div class="repeat-summary">
        <input
          cid="display_input"
          class="repeat-display"
          type="text"
          readonly
          value="${DEFAULT_DISPLAY_TEXT}"
          aria-label="Repeat schedule"
        >
        <button
          cid="open_btn"
          class="repeat-open-btn"
          type="button"
          title="Configure repeat schedule"
          aria-label="Configure repeat schedule"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M17 2l4 4-4 4"></path>
            <path d="M3 11v-1a4 4 0 0 1 4-4h14"></path>
            <path d="M7 22l-4-4 4-4"></path>
            <path d="M21 13v1a4 4 0 0 1-4 4H3"></path>
          </svg>
        </button>
      </div>

      <dialog cid="dlg" class="repeat-dlg">
        <div class="repeat-dlg-panel">
          <header>Repeat</header>
          <main>
            <div class="repeat-interval">
              <label>Repeat every</label>
              <div class="repeat-interval-controls">
                <input cid="repeat_every" type="number" min="0" value="0">
                <select cid="repeat_scale">
                  <option value="SCALE_DAY">days</option>
                  <option value="SCALE_WEEK">weeks</option>
                  <option value="SCALE_MONTH">months</option>
                  <option value="SCALE_YEAR">years</option>
                </select>
              </div>
            </div>

            <div cid="repeat_weekdays" hidden>
              <label>Repeat on</label>
              <div class="weekdays">
                <label class="day">
                  <input cid="monday" value="WEEKDAYS_MONDAY" type="checkbox">
                  Monday
                </label>
                <label class="day">
                  <input cid="tuesday" value="WEEKDAYS_TUESDAY" type="checkbox">
                  Tuesday
                </label>
                <label class="day">
                  <input cid="wednesday" value="WEEKDAYS_WEDNESDAY" type="checkbox">
                  Wednesday
                </label>
                <label class="day">
                  <input cid="thursday" value="WEEKDAYS_THURSDAY" type="checkbox">
                  Thursday
                </label>
                <label class="day">
                  <input cid="friday" value="WEEKDAYS_FRIDAY" type="checkbox">
                  Friday
                </label>
                <label class="day">
                  <input cid="saturday" value="WEEKDAYS_SATURDAY" type="checkbox">
                  Saturday
                </label>
                <label class="day">
                  <input cid="sunday" value="WEEKDAYS_SUNDAY" type="checkbox">
                  Sunday
                </label>
              </div>
            </div>

            <select cid="repeat_month" hidden>
              <option value="MONTH_DAY">
                Monthly on day <span cid="month_day"></span>
              </option>
              <option value="MONTH_WEEK">
                Monthly on the
                <span cid="position"></span>
                <span cid="day_name"></span>
              </option>
            </select>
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
   * Renders the component template, projects any slotted `header` content via `Utils.toDocument`,
   * binds `cid` element shortcuts, syncs initial state, and attaches event listeners.
   *
   * @returns {void}
   */
  Render()
  {
    const html = this.Layout_HTML();
    const elems = Utils.toDocument(html, this);
    this.replaceChildren(elems);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.display_input.addEventListener("click", this.On_Click_Open);
    this.open_btn.addEventListener("click", this.On_Click_Open);
    this.ok_btn.addEventListener("click", this.On_Click_Ok);
    this.reset_btn.addEventListener("click", this.On_Click_Reset);
    this.cancel_btn.addEventListener("click", this.On_Click_Cancel);
    this.dlg.addEventListener("cancel", this.On_Dialog_Cancel);
    this.repeat_scale.addEventListener("change", this.On_Repeat_Scale_Change);
    for (const key of DAY_KEYS)
    {
      this[key].addEventListener("change", this.On_Weekday_Change);
    }

    this.rendered = true;
    this.Sync_Controls_From_Value(this.current_value);
    this.Update_Month();
    this.Update_Display();
  }
}

Utils.Register_Element(DeInputRepeat);
export default DeInputRepeat;
