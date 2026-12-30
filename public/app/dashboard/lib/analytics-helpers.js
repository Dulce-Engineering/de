/**
 * @file analytics-helpers.js — Pure client-side helpers for first-party UTM attribution
 * extraction, conversion rate formatting, gauge scaling, and attribution table rollups.
 *
 * Shared between Porottoz (attribution capture), the Porottoz Analytics Dashboard page,
 * and unit tests (`test/dashboard/analytics-view.js`).
 *
 * @module app/dashboard/lib/analytics-helpers
 */

const ATTR_STORAGE_KEY = "de-analytics-attribution";
const GAUGE_MILESTONES = [50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];

/**
 * Normalizes an attribution segment string into a clean lowercase token.
 *
 * @param {string|null|undefined} value - Raw UTM or referrer string.
 * @param {string} [fallback="none"] - Default value when input is empty.
 * @returns {string} Cleaned lowercase token.
 */
export function Clean_Segment(value, fallback = "none")
{
  let res = fallback;

  if (typeof value === "string")
  {
    const cleaned = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 64);

    if (cleaned.length > 0)
    {
      res = cleaned;
    }
  }

  return res;
}

/**
 * Extracts a simplified hostname source from a referrer URL string (e.g. `"www.google.com"` -> `"google_com"`).
 *
 * @param {string|null|undefined} referrer_str - `document.referrer` value.
 * @returns {string} Sanitized referrer host, or empty string if absent/invalid.
 */
export function Parse_Referrer_Source(referrer_str)
{
  let res = "";

  if (typeof referrer_str === "string" && referrer_str.trim())
  {
    try
    {
      const parsed = new URL(referrer_str.trim());
      const host = parsed.hostname.replace(/^www\./i, "");
      res = Clean_Segment(host, "");
    }
    catch (err)
    {
      res = "";
    }
  }

  return res;
}

/**
 * Extracts UTM attribution parameters from a query string, falling back to stored
 * `sessionStorage` attribution or referrer / `"direct"`. Persists active attribution
 * in `sessionStorage` (zero cookies, zero PII) so subsequent events in the same tab
 * credit the originating post or campaign.
 *
 * @param {string} [search_str=""] - URL search query string (e.g. `window.location.search`).
 * @param {string} [referrer_str=""] - Referrer URL string (e.g. `document.referrer`).
 * @param {Storage|null} [storage_obj=null] - Optional `sessionStorage`-compatible store.
 * @returns {{source: string, medium: string, campaign: string, content: string}} Normalized attribution object.
 */
export function Extract_Attribution(search_str = "", referrer_str = "", storage_obj = null)
{
  const params = new URLSearchParams(search_str || "");
  const has_utm =
    params.has("utm_source") ||
    params.has("utm_medium") ||
    params.has("utm_campaign") ||
    params.has("utm_content");

  let attr = null;

  if (has_utm)
  {
    attr =
    {
      source: Clean_Segment(params.get("utm_source"), "direct"),
      medium: Clean_Segment(params.get("utm_medium"), "none"),
      campaign: Clean_Segment(params.get("utm_campaign"), "none"),
      content: Clean_Segment(params.get("utm_content"), "none")
    };
  }
  else if (storage_obj)
  {
    try
    {
      const saved_str = storage_obj.getItem(ATTR_STORAGE_KEY);
      if (saved_str)
      {
        const parsed = JSON.parse(saved_str);
        if (parsed && typeof parsed === "object" && parsed.source)
        {
          attr =
          {
            source: Clean_Segment(parsed.source, "direct"),
            medium: Clean_Segment(parsed.medium, "none"),
            campaign: Clean_Segment(parsed.campaign, "none"),
            content: Clean_Segment(parsed.content, "none")
          };
        }
      }
    }
    catch (err)
    {
      attr = null;
    }
  }

  if (!attr)
  {
    const ref_source = Parse_Referrer_Source(referrer_str);
    attr =
    {
      source: ref_source || "direct",
      medium: ref_source ? "referral" : "none",
      campaign: "none",
      content: "none"
    };
  }

  if (storage_obj)
  {
    try
    {
      storage_obj.setItem(ATTR_STORAGE_KEY, JSON.stringify(attr));
    }
    catch (err)
    {
      // Ignore storage quota / privacy mode errors.
    }
  }

  return attr;
}

/**
 * Calculates conversion rate percentage (`budgets / page_views * 100`) rounded to
 * 1 decimal place, safely returning `0` when `page_views <= 0`.
 *
 * @param {number} budgets_count - Combined real + sample budgets created.
 * @param {number} page_views - Total page views for the same slice.
 * @returns {number} Conversion percentage rounded to 1 decimal place.
 */
export function Calc_Conversion_Rate(budgets_count, page_views)
{
  let res = 0;
  const views = Number(page_views);
  const budgets = Number(budgets_count);

  if (Number.isFinite(views) && views > 0 && Number.isFinite(budgets) && budgets > 0)
  {
    res = Math.round((budgets / views) * 1000) / 10;
  }

  return res;
}

/**
 * Chooses a clean upper milestone ceiling and 0–100 fill percentage for the `<de-gauge>`
 * page views display so both low early-launch counts and large totals scale gracefully.
 *
 * @param {number} total_views - Total page views in the selected timeframe.
 * @returns {{max_value: number, pct: number}} Milestone ceiling and 0–100 gauge percentage.
 */
export function Calc_Gauge_Scale(total_views)
{
  const views = Math.max(0, Number(total_views) || 0);
  let max_value = GAUGE_MILESTONES[GAUGE_MILESTONES.length - 1];

  for (const milestone of GAUGE_MILESTONES)
  {
    if (views <= milestone)
    {
      max_value = milestone;
      break;
    }
  }

  if (views > max_value)
  {
    max_value = Math.ceil(views / 50000) * 50000;
  }

  const pct = views > 0 ? Math.min(100, Math.max(1, Math.round((views / max_value) * 100))) : 0;
  const res = { max_value, pct };
  return res;
}

/**
 * Formats and sorts raw backend attribution objects for display in the Campaign & Post
 * Attribution table.
 *
 * @param {Array<Object>} attribution_list - Attribution array returned by `Analytics.Select_Summary`.
 * @returns {Array<Object>} Display-ready table row objects sorted by `page_view` descending.
 */
export function Build_Attribution_Rows(attribution_list)
{
  let rows = [];

  if (Array.isArray(attribution_list))
  {
    rows = attribution_list.map(item =>
    {
      const page_view = Number(item?.page_view) || 0;
      const demo_budget_created = Number(item?.demo_budget_created) || 0;
      const budget_created = Number(item?.budget_created) || 0;
      const spend_income = (Number(item?.purchase_logged) || 0) + (Number(item?.income_logged) || 0);
      const feedback_submitted = Number(item?.feedback_submitted) || 0;
      const conv_rate = Calc_Conversion_Rate(budget_created + demo_budget_created, page_view);

      const row =
      {
        source: item?.source || "direct",
        medium: item?.medium || "none",
        campaign: item?.campaign || "none",
        content: item?.content || "none",
        page_view,
        demo_budget_created,
        budget_created,
        spend_income,
        feedback_submitted,
        conv_rate
      };
      return row;
    });

    rows.sort((a, b) =>
    {
      let cmp = b.page_view - a.page_view;
      if (cmp === 0)
      {
        cmp = (b.budget_created + b.demo_budget_created) - (a.budget_created + a.demo_budget_created);
      }
      return cmp;
    });
  }

  return rows;
}

/**
 * Maps a single raw backend attribution item into a TempusToi display row.
 *
 * @param {Object} item - Raw attribution object from `Analytics.Select_Summary`.
 * @returns {Object} Formatted TempusToi table row object.
 */
function Map_Tempustoi_Attribution_Row(item)
{
  const page_view = Number(item?.page_view) || 0;
  const demo_timers_loaded = Number(item?.demo_timers_loaded) || 0;
  const timer_created = Number(item?.timer_created) || 0;
  const task_created = Number(item?.task_created) || 0;
  const ics_activity = (Number(item?.ics_exported) || 0) + (Number(item?.file_imported) || 0);
  const feedback_submitted = Number(item?.feedback_submitted) || 0;
  const activations = demo_timers_loaded + timer_created + task_created;
  const conv_rate = Calc_Conversion_Rate(activations, page_view);

  const row =
  {
    source: item?.source || "direct",
    medium: item?.medium || "none",
    campaign: item?.campaign || "none",
    content: item?.content || "none",
    page_view,
    demo_timers_loaded,
    timer_created,
    task_created,
    ics_activity,
    feedback_submitted,
    conv_rate
  };
  return row;
}

/**
 * Comparator sorting TempusToi attribution rows by page views descending, then activations descending.
 *
 * @param {Object} a - First row.
 * @param {Object} b - Second row.
 * @returns {number} Sort order difference.
 */
function Compare_Tempustoi_Rows(a, b)
{
  let cmp = b.page_view - a.page_view;
  if (cmp === 0)
  {
    const b_act = b.demo_timers_loaded + b.timer_created + b.task_created;
    const a_act = a.demo_timers_loaded + a.timer_created + a.task_created;
    cmp = b_act - a_act;
  }
  return cmp;
}

/**
 * Formats and sorts raw backend attribution objects for the TempusToi Campaign & Post
 * Attribution table.
 *
 * @param {Array<Object>} attribution_list - Attribution array returned by `Analytics.Select_Summary`.
 * @returns {Array<Object>} Display-ready TempusToi table row objects sorted by `page_view` descending.
 */
export function Build_Tempustoi_Attribution_Rows(attribution_list)
{
  let rows = [];

  if (Array.isArray(attribution_list))
  {
    rows = attribution_list.map(Map_Tempustoi_Attribution_Row);
    rows.sort(Compare_Tempustoi_Rows);
  }

  return rows;
}
