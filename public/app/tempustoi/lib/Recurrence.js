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

const WEEKDAY_TO_INDEX =
{
  "WEEKDAYS_MONDAY": 0,
  "WEEKDAYS_TUESDAY": 1,
  "WEEKDAYS_WEDNESDAY": 2,
  "WEEKDAYS_THURSDAY": 3,
  "WEEKDAYS_FRIDAY": 4,
  "WEEKDAYS_SATURDAY": 5,
  "WEEKDAYS_SUNDAY": 6
};

const WEEKDAY_LABELS =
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
 * Pure recurrence helper utilities for normalizing weekdays, computing next occurrences,
 * aligning initial start times, and formatting human-readable recurrence descriptions.
 */
class Recurrence
{
  /**
   * Normalizes a weekdays value (array or comma-separated string) into a deduplicated,
   * Monday-to-Sunday ordered array of valid `WEEKDAYS_*` strings.
   *
   * @param {Array<string>|string|null|undefined} weekdays - Raw weekdays value.
   * @returns {Array<string>} Normalized list of `WEEKDAYS_*` identifiers.
   */
  static Normalize_Weekdays(weekdays)
  {
    if (!weekdays) return [];

    const raw_list = Array.isArray(weekdays)
      ? weekdays
      : (typeof weekdays === "string"
        ? weekdays.split(",").map(day => day.trim()).filter(Boolean)
        : []);

    const valid_set = new Set();
    for (const day of raw_list)
    {
      if (Object.prototype.hasOwnProperty.call(WEEKDAY_TO_INDEX, day))
      {
        valid_set.add(day);
      }
    }

    return WEEKDAY_ORDER.filter(day => valid_set.has(day));
  }

  /**
   * Aligns an initial weekly timer timestamp forward to the nearest selected weekday
   * on or after `time_ms` when the start date's weekday is not among `recurrence.weekdays`.
   * Preserves local wall-clock time.
   *
   * @param {number} time_ms - Initial target timestamp in milliseconds.
   * @param {object|null|undefined} recurrence - Recurrence configuration object.
   * @returns {number} Aligned timestamp in milliseconds.
   */
  static Align_Start_Time(time_ms, recurrence)
  {
    if (!time_ms || !recurrence || !recurrence.rate || recurrence.rate <= 0)
    {
      return time_ms;
    }

    if (recurrence.scale !== "SCALE_WEEK")
    {
      return time_ms;
    }

    const weekdays = Recurrence.Normalize_Weekdays(recurrence.weekdays);
    if (weekdays.length === 0)
    {
      return time_ms;
    }

    const date = new Date(time_ms);
    const curr_day = (date.getDay() + 6) % 7;
    const selected_indices = weekdays.map(day => WEEKDAY_TO_INDEX[day]);

    if (selected_indices.includes(curr_day))
    {
      return time_ms;
    }

    const next_day = selected_indices.find(day => day > curr_day);
    const delta_days = next_day !== undefined
      ? (next_day - curr_day)
      : ((7 - curr_day) + selected_indices[0]);

    date.setDate(date.getDate() + delta_days);
    return date.getTime();
  }

  /**
   * Advances a recurring timer timestamp until it is strictly after `now_ms`.
   * Supports daily, weekly (with optional Monday-first weekday selection and week interval),
   * monthly, and yearly scales while preserving local wall-clock time.
   *
   * @param {number} time_ms - Current timer timestamp in milliseconds.
   * @param {object|null|undefined} recurrence - Recurrence configuration object.
   * @param {number} [now_ms=Date.now()] - Reference current timestamp in milliseconds.
   * @returns {number|null} Next future timestamp in milliseconds, or null if non-recurring/invalid.
   */
  static Next_Time(time_ms, recurrence, now_ms = Date.now())
  {
    if (!time_ms || !recurrence || !recurrence.rate || recurrence.rate <= 0)
    {
      return null;
    }

    const rate = recurrence.rate;
    const scale = recurrence.scale;
    const weekdays = scale === "SCALE_WEEK"
      ? Recurrence.Normalize_Weekdays(recurrence.weekdays)
      : [];
    const selected_indices = weekdays.map(day => WEEKDAY_TO_INDEX[day]);

    const next_time = new Date(time_ms);

    while (next_time.getTime() <= now_ms)
    {
      switch (scale)
      {
        case "SCALE_DAY":
          next_time.setDate(next_time.getDate() + rate);
          break;
        case "SCALE_WEEK":
          if (selected_indices.length > 0)
          {
            const curr_day = (next_time.getDay() + 6) % 7;
            const next_day = selected_indices.find(day => day > curr_day);
            const delta_days = next_day !== undefined
              ? (next_day - curr_day)
              : ((7 - curr_day) + (rate - 1) * 7 + selected_indices[0]);
            next_time.setDate(next_time.getDate() + delta_days);
          }
          else
          {
            next_time.setDate(next_time.getDate() + (rate * 7));
          }
          break;
        case "SCALE_MONTH":
          next_time.setMonth(next_time.getMonth() + rate);
          break;
        case "SCALE_YEAR":
          next_time.setFullYear(next_time.getFullYear() + rate);
          break;
        default:
          return null;
      }
    }

    return next_time.getTime();
  }

  /**
   * Formats a recurrence configuration into a human-readable string.
   *
   * @param {object|null|undefined} recurrence - Recurrence configuration object.
   * @returns {string|null} Formatted recurrence text or null if non-recurring.
   */
  static Format(recurrence)
  {
    if (!recurrence || !recurrence.rate || recurrence.rate <= 0)
    {
      return null;
    }

    const rate = recurrence.rate;
    const scale = recurrence.scale;
    let scale_str = "";

    switch (scale)
    {
      case "SCALE_DAY":
        scale_str = rate === 1 ? "day" : "days";
        break;
      case "SCALE_WEEK":
        scale_str = rate === 1 ? "week" : "weeks";
        break;
      case "SCALE_MONTH":
        scale_str = rate === 1 ? "month" : "months";
        break;
      case "SCALE_YEAR":
        scale_str = rate === 1 ? "year" : "years";
        break;
      default:
        return null;
    }

    let text = rate === 1 ? "Every " + scale_str : "Every " + rate + " " + scale_str;

    if (scale === "SCALE_WEEK")
    {
      const weekdays = Recurrence.Normalize_Weekdays(recurrence.weekdays);
      if (weekdays.length > 0)
      {
        const days = weekdays.map(day => WEEKDAY_LABELS[day] || day);
        text += " on " + days.join(", ");
      }
    }

    if (scale === "SCALE_MONTH" && recurrence.month)
    {
      if (recurrence.month === "MONTH_DAY")
      {
        text += " on the same day of the month";
      }
      else if (recurrence.month === "MONTH_WEEK")
      {
        text += " on the same day and week of the month";
      }
    }

    return text;
  }
}

export default Recurrence;
