import Utils from "../../lib/Utils.js";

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
 * DeInputRepeat is a custom web component for configuring timer recurrence rules
 * (repeat interval, time scale, and weekly weekdays).
 *
 * @customElement de-input-repeat
 * @property {number|string|Date|null} date - Anchor start date used for default weekday and monthly labels.
 * @property {{ rate: number, scale: string, weekdays: string[]|null, month: string|null }} value - Current recurrence configuration.
 */
class DeInputRepeat extends HTMLElement
{
  static tname = "de-input-repeat";

  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.start_date = null;
    this.weekdays_touched = false;
  }

  connectedCallback()
  {
    this.Render();

    if (this.repeat_every.form)
    {
      this.repeat_every.form.addEventListener("reset", this.On_Reset);
    }
  }

  // properties ===================================================================================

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

  Has_Selected_Weekday()
  {
    return DAY_KEYS.some(key => this[key]?.checked);
  }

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
  
  On_Repeat_Scale_Change()
  {
    const is_weekly = this.repeat_scale.value == "SCALE_WEEK";
    this.repeat_weekdays.hidden = !is_weekly;

    if (is_weekly && !this.Has_Selected_Weekday())
    {
      this.Select_Default_Weekday();
    }
  }

  On_Weekday_Change()
  {
    this.weekdays_touched = true;
  }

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
