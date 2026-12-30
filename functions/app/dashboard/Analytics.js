/**
 * @file Analytics.js — First-party privacy-safe analytics domain model and RPC_Buddy methods
 * for the Dulce Engineering Dashboard backend.
 *
 * Stores aggregate daily counters in Firestore (`analytics_daily`) via `Db_Firestore`
 * (`functions/lib/db-buddy/Db_Firestore.js`). Never stores cookies, IP addresses, user IDs,
 * or financial values.
 *
 * @module functions/app/dashboard/Analytics
 */

const ALLOWED_EVENTS =
[
  "page_view",
  "demo_budget_created",
  "budget_created",
  "budget_edited",
  "budget_deleted",
  "purchase_logged",
  "income_logged",
  "demo_timers_loaded",
  "timer_created",
  "timer_edited",
  "timer_deleted",
  "task_created",
  "task_completed",
  "ics_exported",
  "file_imported",
  "feedback_submitted",
  "pwa_installed",
  "kofi_clicked"
];

const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_EVENTS_PER_WINDOW = 120;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const ip_event_log = new Map();

/**
 * Analytics handles anonymous first-party event tracking and daily summary queries
 * across Dulce Engineering PWAs.
 *
 * @class Analytics
 */
class Analytics
{
  static table_name = "analytics_daily";
  static allowed_events = ALLOWED_EVENTS;

  /**
   * Normalizes and sanitizes a key/segment string so it is safe for Firestore map keys
   * and bounded in length.
   *
   * @param {string|null|undefined} value - Raw input value.
   * @param {string} [fallback="none"] - Default returned when input is blank after sanitization.
   * @param {number} [max_len=64] - Maximum length of the returned segment.
   * @returns {string} Sanitized lowercase key segment.
   */
  static Sanitize_Key(value, fallback = "none", max_len = 64)
  {
    let res = fallback;

    if (typeof value === "string")
    {
      const cleaned = value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_-]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, max_len);

      if (cleaned.length > 0)
      {
        res = cleaned;
      }
    }

    return res;
  }

  /**
   * Builds a deterministic, Firestore-safe composite attribution key from UTM segments.
   *
   * @param {Object} [attr] - Raw attribution fields (`{ source, medium, campaign, content }`).
   * @returns {{key: string, source: string, medium: string, campaign: string, content: string}}
   *   Sanitized attribution segments and composite key.
   */
  static Build_Attribution_Key(attr)
  {
    const source = Analytics.Sanitize_Key(attr?.source, "direct", 64);
    const medium = Analytics.Sanitize_Key(attr?.medium, "none", 64);
    const campaign = Analytics.Sanitize_Key(attr?.campaign, "none", 64);
    const content = Analytics.Sanitize_Key(attr?.content, "none", 64);
    const key = `${source}|${medium}|${campaign}|${content}`;

    const res = { key, source, medium, campaign, content };
    return res;
  }

  /**
   * Formats a millisecond timestamp as a UTC `YYYY-MM-DD` date string.
   *
   * @param {number} [ts_ms=Date.now()] - Epoch timestamp in milliseconds.
   * @returns {string} UTC date string in `YYYY-MM-DD` format.
   */
  static Format_Date_UTC(ts_ms = Date.now())
  {
    const date_obj = new Date(ts_ms);
    const res = date_obj.toISOString().slice(0, 10);
    return res;
  }

  /**
   * Creates an empty zero-initialized event counter map covering all tracked events.
   *
   * @returns {Object<string, number>} Zeroed event counters.
   */
  static New_Event_Counts()
  {
    const counts = { budget_created_with_reserve: 0 };
    for (const ev of ALLOWED_EVENTS)
    {
      counts[ev] = 0;
    }
    return counts;
  }

  /**
   * Checks whether an IP address has exceeded the sliding-window event rate limit.
   * IP addresses are kept strictly in transient memory and never persisted.
   *
   * @param {string} ip_addr - Request client IP address.
   * @param {number} [now_ms=Date.now()] - Current epoch timestamp in milliseconds.
   * @returns {boolean} `true` when rate-limited, otherwise `false`.
   */
  static Is_Rate_Limited(ip_addr, now_ms = Date.now())
  {
    let is_limited = false;

    if (ip_addr)
    {
      const prev = ip_event_log.get(ip_addr) || [];
      const recent = prev.filter(ts => (now_ms - ts) < RATE_WINDOW_MS);
      if (recent.length >= MAX_EVENTS_PER_WINDOW)
      {
        is_limited = true;
      }
      else
      {
        recent.push(now_ms);
        ip_event_log.set(ip_addr, recent);
      }
    }

    return is_limited;
  }

  /**
   * Resets the in-memory rate-limit map (for unit tests).
   *
   * @returns {void}
   */
  static Reset_Rate_Limit()
  {
    ip_event_log.clear();
  }

  /**
   * Validates and records an anonymous first-party analytics event into the app's
   * daily aggregate document (`<app>_<YYYY-MM-DD>`).
   *
   * @async
   * @param {Object} db - `Db_Firestore` instance injected by `RPC_Buddy`.
   * @param {Object} req_meta - Request metadata (`{ ip, user_agent }`) injected by `RPC_Buddy`.
   * @param {Object} data - Event payload (`{ app, event, source, medium, campaign, content, has_reserve, feedback_type, now_ms }`).
   * @returns {Promise<{ok: boolean, id?: string, error?: string}>} Tracking outcome envelope.
   */
  static async Track(db, req_meta, data)
  {
    let res = { ok: false, error: "Invalid analytics event payload." };
    const now_ms = Number.isFinite(data?.now_ms) ? data.now_ms : Date.now();
    const raw_event = typeof data?.event === "string" ? data.event.trim().toLowerCase() : "";

    if (Analytics.Is_Rate_Limited(req_meta?.ip, now_ms))
    {
      res = { ok: false, error: "Rate limit exceeded." };
    }
    else if (!ALLOWED_EVENTS.includes(raw_event))
    {
      res = { ok: false, error: "Unsupported analytics event." };
    }
    else
    {
      const app = Analytics.Sanitize_Key(data?.app, "unknown", 64);
      const date_str = Analytics.Format_Date_UTC(now_ms);
      const doc_id = `${app}_${date_str}`;
      const attr = Analytics.Build_Attribution_Key(data);

      let doc = await db.Select_Row_By_Id(doc_id, Analytics.table_name);
      if (!doc)
      {
        doc =
        {
          id: doc_id,
          app,
          date: date_str,
          updated_at: now_ms,
          events: Analytics.New_Event_Counts(),
          feedback_types: {},
          attribution: {}
        };
      }

      if (!doc.events || typeof doc.events !== "object")
      {
        doc.events = Analytics.New_Event_Counts();
      }
      if (!doc.attribution || typeof doc.attribution !== "object")
      {
        doc.attribution = {};
      }
      if (!doc.feedback_types || typeof doc.feedback_types !== "object")
      {
        doc.feedback_types = {};
      }

      doc.events[raw_event] = (Number(doc.events[raw_event]) || 0) + 1;

      if (raw_event === "budget_created" && data?.has_reserve === true)
      {
        doc.events.budget_created_with_reserve = (Number(doc.events.budget_created_with_reserve) || 0) + 1;
      }

      if (raw_event === "feedback_submitted" && typeof data?.feedback_type === "string")
      {
        const fb_type = Analytics.Sanitize_Key(data.feedback_type, "comment", 32);
        doc.feedback_types[fb_type] = (Number(doc.feedback_types[fb_type]) || 0) + 1;
      }

      if (!doc.attribution[attr.key])
      {
        doc.attribution[attr.key] =
        {
          source: attr.source,
          medium: attr.medium,
          campaign: attr.campaign,
          content: attr.content,
          events: Analytics.New_Event_Counts()
        };
      }
      const bucket = doc.attribution[attr.key];
      if (!bucket.events || typeof bucket.events !== "object")
      {
        bucket.events = Analytics.New_Event_Counts();
      }
      bucket.events[raw_event] = (Number(bucket.events[raw_event]) || 0) + 1;
      if (raw_event === "budget_created" && data?.has_reserve === true)
      {
        bucket.events.budget_created_with_reserve = (Number(bucket.events.budget_created_with_reserve) || 0) + 1;
      }

      doc.updated_at = now_ms;

      const saved_id = await db.Update_Row(doc_id, doc, Analytics.table_name, false);
      if (saved_id)
      {
        res = { ok: true, id: saved_id };
      }
      else
      {
        res = { ok: false, error: "Unable to persist analytics counter." };
      }
    }

    return res;
  }

  /**
   * Builds a continuous chronological list of UTC `YYYY-MM-DD` date strings from
   * `start_date` through `end_date` inclusive.
   *
   * @param {string} start_date - Inclusive start date (`YYYY-MM-DD`).
   * @param {string} end_date - Inclusive end date (`YYYY-MM-DD`).
   * @returns {Array<string>} Ordered list of date strings.
   */
  static Build_Date_Range(start_date, end_date)
  {
    const dates = [];
    const start_ms = Date.parse(`${start_date}T00:00:00Z`);
    const end_ms = Date.parse(`${end_date}T00:00:00Z`);

    if (Number.isFinite(start_ms) && Number.isFinite(end_ms) && start_ms <= end_ms)
    {
      for (let curr_ms = start_ms; curr_ms <= end_ms; curr_ms += MS_PER_DAY)
      {
        dates.push(Analytics.Format_Date_UTC(curr_ms));
      }
    }

    return dates;
  }

  /**
   * Queries and aggregates daily analytics for a specific app across the requested
   * timeframe (`7`, `14`, `30`, or `"all"`), filling zero-visit days cleanly for charting.
   *
   * @async
   * @param {Object} db - `Db_Firestore` instance injected by `RPC_Buddy`.
   * @param {string} [app="porottoz"] - Application slug to aggregate.
   * @param {number|string} [days=14] - Rolling day count (`7`, `14`, `30`) or `"all"`.
   * @param {number} [now_ms=Date.now()] - Reference timestamp in milliseconds.
   * @returns {Promise<Object>} Aggregated summary (`{ app, days, start_date, end_date, total_page_views, events, daily, attribution }`).
   */
  static async Select_Summary(db, app = "porottoz", days = 14, now_ms = Date.now())
  {
    const clean_app = Analytics.Sanitize_Key(app, "porottoz", 64);
    const is_all = days === "all" || days === null || days === undefined || Number(days) <= 0;
    const day_count = is_all ? 0 : Math.min(365, Math.max(1, Math.floor(Number(days))));

    let rows = await db.Select(Analytics.table_name, [{ field: "app", op: "==", value: clean_app }]);
    if (!Array.isArray(rows))
    {
      rows = [];
    }

    const end_date = Analytics.Format_Date_UTC(now_ms);
    let start_date = end_date;

    if (!is_all)
    {
      const start_ms = Date.parse(`${end_date}T00:00:00Z`) - ((day_count - 1) * MS_PER_DAY);
      start_date = Analytics.Format_Date_UTC(start_ms);
    }
    else if (rows.length > 0)
    {
      const valid_dates = rows
        .map(r => r.date)
        .filter(d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort();
      if (valid_dates.length > 0 && valid_dates[0] < end_date)
      {
        start_date = valid_dates[0];
      }
    }

    const filtered_rows = rows.filter(r =>
      typeof r.date === "string" && r.date >= start_date && r.date <= end_date
    );

    const row_by_date = new Map();
    for (const row of filtered_rows)
    {
      row_by_date.set(row.date, row);
    }

    const total_events = Analytics.New_Event_Counts();
    const attr_map = new Map();
    const date_list = Analytics.Build_Date_Range(start_date, end_date);
    const daily = [];

    for (const date_str of date_list)
    {
      const row = row_by_date.get(date_str);
      const day_events = Analytics.New_Event_Counts();

      if (row?.events && typeof row.events === "object")
      {
        for (const ev_key of Object.keys(day_events))
        {
          const val = Number(row.events[ev_key]) || 0;
          day_events[ev_key] = val;
          total_events[ev_key] += val;
        }
      }

      if (row?.attribution && typeof row.attribution === "object")
      {
        for (const [attr_key, bucket] of Object.entries(row.attribution))
        {
          if (!attr_map.has(attr_key))
          {
            attr_map.set(attr_key, {
              key: attr_key,
              source: bucket?.source || "direct",
              medium: bucket?.medium || "none",
              campaign: bucket?.campaign || "none",
              content: bucket?.content || "none",
              events: Analytics.New_Event_Counts()
            });
          }

          const agg = attr_map.get(attr_key);
          if (bucket?.events && typeof bucket.events === "object")
          {
            for (const ev_key of Object.keys(agg.events))
            {
              agg.events[ev_key] += Number(bucket.events[ev_key]) || 0;
            }
          }
        }
      }

      daily.push({
        date: date_str,
        page_view: day_events.page_view,
        events: day_events
      });
    }

    const attribution = Array.from(attr_map.values()).map(item =>
    {
      const merged =
      {
        key: item.key,
        source: item.source,
        medium: item.medium,
        campaign: item.campaign,
        content: item.content,
        page_view: item.events.page_view,
        demo_budget_created: item.events.demo_budget_created,
        budget_created: item.events.budget_created,
        budget_created_with_reserve: item.events.budget_created_with_reserve,
        budget_edited: item.events.budget_edited,
        budget_deleted: item.events.budget_deleted,
        purchase_logged: item.events.purchase_logged,
        income_logged: item.events.income_logged,
        demo_timers_loaded: item.events.demo_timers_loaded,
        timer_created: item.events.timer_created,
        timer_edited: item.events.timer_edited,
        timer_deleted: item.events.timer_deleted,
        task_created: item.events.task_created,
        task_completed: item.events.task_completed,
        ics_exported: item.events.ics_exported,
        file_imported: item.events.file_imported,
        feedback_submitted: item.events.feedback_submitted,
        pwa_installed: item.events.pwa_installed,
        kofi_clicked: item.events.kofi_clicked,
        events: item.events
      };
      return merged;
    });

    attribution.sort((a, b) =>
    {
      let cmp = b.page_view - a.page_view;
      if (cmp === 0)
      {
        const b_act = b.budget_created + b.demo_budget_created + b.timer_created + b.demo_timers_loaded + b.task_created;
        const a_act = a.budget_created + a.demo_budget_created + a.timer_created + a.demo_timers_loaded + a.task_created;
        cmp = b_act - a_act;
      }
      if (cmp === 0)
      {
        cmp = a.key.localeCompare(b.key);
      }
      return cmp;
    });

    const summary =
    {
      app: clean_app,
      days: is_all ? "all" : day_count,
      start_date,
      end_date,
      total_page_views: total_events.page_view,
      events: total_events,
      daily,
      attribution
    };

    return summary;
  }
}

export default Analytics;
