/**
 * @file index.js — `DeInputRepeat` (`<de-input-repeat>`) Web Component for configuring
 * event and timer recurrence rules (repeat interval, time scale, weekly weekdays, and
 * monthly recurrence mode).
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
 * `DeInputRepeat` is a custom Web Component for configuring event and timer recurrence rules
 * (repeat interval, time scale, weekly weekday checkboxes, and monthly mode).
 *
 * @customElement de-input-repeat
 * @extends HTMLElement
 * @slot header - Optional content prepended inside the primary `"Repeat every"` `<label>` (such as an info button and popover).
 * @property {number|string|Date|null} date - Write-only anchor start date used for default weekly day selection and monthly label text.
 * @property {RepeatValue} value - Gets or sets the current recurrence configuration.
 * @property {number|string|Date|null} start_date - Stored anchor start date timestamp or value.
 * @property {boolean} weekdays_touched - Whether weekday checkboxes have been manually changed or loaded via `value`.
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
 *
 * @example
 * <de-input-repeat id="repeat_input">
 *   <button slot="header" type="button">i</button>
 * </de-input-repeat>
 *
 * @example
 * repeat_input.date = "2026-12-30";
 * repeat_input.value = {
 *   rate: 1,
 *   scale: "SCALE_WEEK",
 *   weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_FRIDAY"],
 *   month: null
 * };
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
   * Initializes the `DeInputRepeat` instance, binds `On_*` event handlers, and sets default state.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.start_date = null;
    this.weekdays_touched = false;
  }

  /**
   * Lifecycle callback invoked when the element is inserted into the DOM.
   * Renders internal controls and attaches a `reset` listener to any enclosing `<form>`.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();

    if (this.repeat_every.form)
    {
      this.repeat_every.form.addEventListener("reset", this.On_Reset);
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

    if (this.repeat_scale && this.repeat_scale.value == "SCALE_WEEK" && !this.weekdays_touched)
    {
      this.Select_Default_Weekday();
    }
  }

  /**
   * Reads the current recurrence rule from the component's form controls.
   *
   * @returns {RepeatValue} Normalized recurrence configuration object.
   */
  get value()
  {
    let weekdays = null;
    if (this.repeat_scale.value == "SCALE_WEEK")
    {
      weekdays = [];
      if (this.monday.checked) weekdays.push(this.monday.value);
      if (this.tuesday.checked) weekdays.push(this.tuesday.value);
      if (this.wednesday.checked) weekdays.push(this.wednesday.value);
      if (this.thursday.checked) weekdays.push(this.thursday.value);
      if (this.friday.checked) weekdays.push(this.friday.value);
      if (this.saturday.checked) weekdays.push(this.saturday.value);
      if (this.sunday.checked) weekdays.push(this.sunday.value);
      weekdays = weekdays.length > 0 ? weekdays : null;
    }

    const month = this.repeat_scale.value == "SCALE_MONTH" ? this.repeat_month.value : null;

    const res =
    {
      rate: parseInt(this.repeat_every.value, 10) || 0,
      scale: this.repeat_scale.value,
      weekdays,
      month,
    };
    return res;
  }

  /**
   * Populates the component's controls from a recurrence configuration object, or resets
   * to a non-recurring default (`rate: 0`, `scale: "SCALE_DAY"`) when falsy.
   *
   * Supports `occurrence.weekdays` as either an array of `WEEKDAYS_*` strings or a
   * comma-separated string.
   *
   * @param {Partial<RepeatValue>|null|undefined} occurrence - Recurrence rule to load, or `null` to reset.
   */
  set value(occurrence)
  {
    this.Clear_Weekdays();
    this.weekdays_touched = false;

    if (occurrence)
    {
      this.repeat_every.value = occurrence.rate ?? 0;
      this.repeat_scale.value = occurrence.scale || "SCALE_DAY";

      const weekdays = Array.isArray(occurrence.weekdays)
        ? occurrence.weekdays
        : (typeof occurrence.weekdays === "string"
          ? occurrence.weekdays.split(",").map(d => d.trim()).filter(Boolean)
          : []);

      if (weekdays.length > 0)
      {
        for (const day_val of weekdays)
        {
          const key = WEEKDAY_VALUE_TO_KEY[day_val];
          if (key && this[key])
          {
            this[key].checked = true;
          }
        }
        this.weekdays_touched = true;
      }

      if (occurrence.month)
      {
        this.repeat_month.value = occurrence.month;
      }
    }
    else
    {
      this.repeat_every.value = 0;
      this.repeat_scale.value = "SCALE_DAY";
    }

    this.On_Repeat_Scale_Change();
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
    return DAY_KEYS.some(key => this[key]?.checked);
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

  // events =======================================================================================

  /**
   * Handles changes on the `repeat_scale` `<select>`.
   * Shows or hides `repeat_weekdays` for `"SCALE_WEEK"` and selects a default weekday
   * if weekly mode is entered with no days checked.
   *
   * @returns {void}
   */
  On_Repeat_Scale_Change()
  {
    const is_weekly = this.repeat_scale.value == "SCALE_WEEK";
    this.repeat_weekdays.hidden = !is_weekly;

    if (is_weekly && !this.Has_Selected_Weekday())
    {
      this.Select_Default_Weekday();
    }
  }

  /**
   * Marks weekday selection as user-modified so subsequent `date` updates do not
   * overwrite the user's chosen days.
   *
   * @returns {void}
   */
  On_Weekday_Change()
  {
    this.weekdays_touched = true;
  }

  /**
   * Handles enclosing `<form>` `reset` events by clearing weekday selections, hiding
   * scale-specific sub-controls, resetting `start_date` to now, and refreshing monthly labels.
   *
   * @returns {void}
   */
  On_Reset()
  {
    this.weekdays_touched = false;
    this.Clear_Weekdays();
    this.repeat_weekdays.hidden = true;
    this.repeat_month.hidden = true;
    this.start_date = Date.now();
    this.Update_Month();
  }

  // rendering ====================================================================================

  /**
   * Updates the dynamic monthly option label spans (`month_day`, `position`, `day_name`)
   * based on `this.start_date` (e.g., day `30`, ordinal `"fifth"`, weekday `"Wednesday"`).
   *
   * @returns {void}
   */
  Update_Month()
  {
    let day = "", position = "", day_name = "";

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
   * Renders the component template, projects any slotted `header` content via `Utils.toDocument`,
   * binds `cid` element shortcuts, and attaches `change` listeners to scale and weekday controls.
   *
   * @returns {void}
   */
  Render()
  {
    const html = `
      <div>
        <label><slot name="header"></slot>Repeat every</label>
        <input cid="repeat_every" type="number" min="0" value="0">
        <select cid="repeat_scale">
          <option value="SCALE_DAY">days</option>
          <option value="SCALE_WEEK">weeks</option>
          <option value="SCALE_MONTH">months</option>
          <option value="SCALE_YEAR">years</option>
        </select>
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
    `;
    const elems = Utils.toDocument(html, this);
    this.replaceChildren(elems);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.repeat_scale.addEventListener("change", this.On_Repeat_Scale_Change);
    for (const key of DAY_KEYS)
    {
      this[key].addEventListener("change", this.On_Weekday_Change);
    }
  }
}

Utils.Register_Element(DeInputRepeat);
export default DeInputRepeat;
