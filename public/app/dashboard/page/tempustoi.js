/**
 * @file tempustoi.js — Page controller for the TempusToi first-party analytics dashboard.
 *
 * Connects to the `Analytics` RPC_Buddy class on `/api/dashboard`, handles Admin Key
 * unlock via `sessionStorage`, and renders the timeframe selector, `<de-gauge>` total
 * page views dial, `<de-line-chart>` daily page views chart, and campaign attribution table.
 *
 * @module app/dashboard/page/tempustoi
 */

import Utils from "../../../lib/Utils.js";
import config from "../lib/config.js";
import { Build_Tempustoi_Attribution_Rows, Calc_Gauge_Scale } from "../lib/analytics-helpers.js";

const APP_SLUG = "tempustoi";
const AUTH_STORAGE_KEY = "de-dashboard-admin-key";

let analytics_api = null;
let selected_days = 14;

window.addEventListener("DOMContentLoaded", Init_Analytics_Page);

/**
 * Initializes event handlers, configures `<de-line-chart>` formatting, and loads
 * TempusToi analytics for the default 14-day timeframe.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Init_Analytics_Page()
{
  refresh_btn.addEventListener("click", On_Click_Refresh);
  lock_btn.addEventListener("click", On_Click_Lock);
  auth_form.addEventListener("submit", On_Submit_Auth);
  timeframe_bar_elem.addEventListener("click", On_Click_Timeframe);

  views_chart_elem.y_format_fn = Format_Integer_Tick;

  await Load_Analytics();
}

/**
 * Formats Y-axis tick values as clean whole numbers.
 *
 * @param {number} val - Raw numeric tick value.
 * @returns {string} Rounded integer string.
 */
function Format_Integer_Tick(val)
{
  const res = String(Math.round(Number(val) || 0));
  return res;
}

/**
 * Lazy-imports the `Analytics` RPC_Buddy client class using the active environment config.
 *
 * @async
 * @returns {Promise<Function|null>} Loaded `Analytics` proxy class.
 */
async function Get_API()
{
  let res = analytics_api;

  if (!res)
  {
    const apis = await Utils.Import_API(config.get());
    if (apis?.Analytics)
    {
      analytics_api = apis.Analytics;
      res = analytics_api;
    }
  }

  return res;
}

/**
 * Applies the current session admin key (if present) to the `Analytics` RPC client headers.
 *
 * @param {Function} api - Loaded `Analytics` RPC_Buddy client class.
 * @returns {void}
 */
function Apply_Auth_Headers(api)
{
  const key = sessionStorage.getItem(AUTH_STORAGE_KEY) || "";
  api.headers = key ? { "X-Dashboard-Key": key } : {};
}

/**
 * Handles timeframe button clicks (`7`, `14`, `30`, or `"all"`).
 *
 * @async
 * @param {MouseEvent} event - Delegated click event on `#timeframe_bar_elem`.
 * @returns {Promise<void>}
 */
async function On_Click_Timeframe(event)
{
  const btn = event.target.closest("[data-days]");
  if (btn)
  {
    const raw_days = btn.dataset.days;
    const next_days = raw_days === "all" ? "all" : Number(raw_days);

    if (next_days !== selected_days)
    {
      selected_days = next_days;
      Update_Timeframe_Buttons();
      await Load_Analytics();
    }
  }
}

/**
 * Updates active styling and `aria-pressed` state on timeframe selector buttons.
 *
 * @returns {void}
 */
function Update_Timeframe_Buttons()
{
  const btns = timeframe_bar_elem.querySelectorAll("[data-days]");
  for (const btn of btns)
  {
    const is_active = String(selected_days) === btn.dataset.days;
    btn.classList.toggle("active", is_active);
    btn.setAttribute("aria-pressed", String(is_active));
  }
}

/**
 * Reloads TempusToi analytics for the currently selected timeframe.
 *
 * @async
 * @returns {Promise<void>}
 */
async function On_Click_Refresh()
{
  await Load_Analytics();
}

/**
 * Handles the Admin Key unlock form submission.
 *
 * @async
 * @param {SubmitEvent} event - Form submit event.
 * @returns {Promise<void>}
 */
async function On_Submit_Auth(event)
{
  event.preventDefault();
  const key = admin_key_input.value.trim();

  if (key)
  {
    sessionStorage.setItem(AUTH_STORAGE_KEY, key);
    admin_key_input.value = "";
    auth_error_elem.classList.add("hidden");
    await Load_Analytics(true);
  }
}

/**
 * Clears the stored admin key and locks the analytics view.
 *
 * @returns {void}
 */
function On_Click_Lock()
{
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
  if (analytics_api)
  {
    analytics_api.headers = {};
  }
  Show_Auth_Card("");
}

/**
 * Displays the admin key sign-in card and hides analytics panels.
 *
 * @param {string} error_msg - Optional error text shown below the form.
 * @returns {void}
 */
function Show_Auth_Card(error_msg)
{
  analytics_body_elem.classList.add("hidden");
  lock_btn.classList.add("hidden");
  auth_card_elem.classList.remove("hidden");

  if (error_msg)
  {
    auth_error_elem.textContent = error_msg;
    auth_error_elem.classList.remove("hidden");
  }
  else
  {
    auth_error_elem.textContent = "";
    auth_error_elem.classList.add("hidden");
  }
}

/**
 * Reveals the analytics body once authorization succeeds.
 *
 * @returns {void}
 */
function Show_Analytics_Body()
{
  auth_card_elem.classList.add("hidden");
  analytics_body_elem.classList.remove("hidden");

  const has_key = Boolean(sessionStorage.getItem(AUTH_STORAGE_KEY));
  lock_btn.classList.toggle("hidden", !has_key);
}

/**
 * Fetches aggregated TempusToi analytics from `Analytics.Select_Summary` and renders
 * the gauge, daily bar chart, and campaign attribution table.
 *
 * @async
 * @param {boolean} [from_unlock=false] - True when invoked right after submitting the Admin Key form.
 * @returns {Promise<void>}
 */
async function Load_Analytics(from_unlock = false)
{
  Show_Banner("info", "Loading TempusToi analytics…");

  try
  {
    const api = await Get_API();
    if (!api)
    {
      Show_Analytics_Body();
      Show_Banner("error", "Could not load the Analytics RPC client. Check that the `dashboard` function is running.");
    }
    else
    {
      Apply_Auth_Headers(api);
      const summary = await api.Select_Summary(APP_SLUG, selected_days);

      if (api.last_rpc?.error?.code === "RPC_ERROR_NO_AUTH")
      {
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
        Show_Auth_Card(from_unlock ? "Invalid admin key. Please try again." : "");
      }
      else if (!summary)
      {
        Show_Analytics_Body();
        Show_Banner("error", "No analytics response received from /api/dashboard.");
      }
      else
      {
        Show_Analytics_Body();
        Hide_Banner();
        Render_Summary(summary);
      }
    }
  }
  catch (err)
  {
    console.error("TempustoiAnalytics.Load_Analytics():", err);
    Show_Analytics_Body();
    Show_Banner("error", "Unable to reach /api/dashboard. Start the Firebase Functions emulator or deploy the `dashboard` function.");
  }
}

/**
 * Renders the header date range label, `<de-gauge>` page views dial, `<de-line-chart>`
 * daily bar chart, and Campaign & Post Attribution table.
 *
 * @param {Object} summary - Summary payload returned by `Analytics.Select_Summary`.
 * @returns {void}
 */
function Render_Summary(summary)
{
  const total_views = Number(summary.total_page_views) || 0;
  const range_text = summary.start_date && summary.end_date
    ? `${summary.start_date} to ${summary.end_date} (UTC)`
    : "Selected timeframe";
  const timeframe_label = selected_days === "all"
    ? "All time"
    : `Last ${selected_days} days`;

  date_range_label_elem.textContent = `${timeframe_label} · ${range_text}`;
  chart_range_elem.textContent = timeframe_label;

  Render_Gauge(total_views, timeframe_label);
  Render_Chart(summary.daily || []);
  Render_Attribution_Table(summary.attribution || []);
}

/**
 * Updates the `<de-gauge>` dial value, milestone scale label, and total readout.
 *
 * @param {number} total_views - Total page views in the selected timeframe.
 * @param {string} timeframe_label - Human-readable timeframe caption.
 * @returns {void}
 */
function Render_Gauge(total_views, timeframe_label)
{
  const scale = Calc_Gauge_Scale(total_views);
  views_gauge_elem.value = scale.pct;
  views_total_elem.textContent = total_views.toLocaleString();
  views_sublabel_elem.textContent = `Page Views · ${timeframe_label}`;
  gauge_scale_elem.textContent = `Scale: 0–${scale.max_value.toLocaleString()}`;
}

/**
 * Converts a daily analytics row into a `<de-line-chart>` data point.
 *
 * @param {{date: string, page_view: number}} day - Daily aggregate item.
 * @returns {{date: string, page_view: number}} Normalized chart point.
 */
function Map_Chart_Point(day)
{
  const point =
  {
    date: day.date,
    page_view: Number(day.page_view) || 0
  };
  return point;
}

/**
 * Feeds the continuous daily page-view series into `<de-line-chart>`.
 *
 * @param {Array<{date: string, page_view: number}>} daily_rows - Ordered daily points.
 * @returns {void}
 */
function Render_Chart(daily_rows)
{
  const chart_data = daily_rows.map(Map_Chart_Point);

  customElements.whenDefined("de-line-chart")
    .then(() =>
    {
      views_chart_elem.items = chart_data;
    });
}

/**
 * Renders the Campaign & Post Attribution table rows.
 *
 * @param {Array<Object>} attribution_list - Raw attribution buckets from `Analytics.Select_Summary`.
 * @returns {void}
 */
function Render_Attribution_Table(attribution_list)
{
  const rows = Build_Tempustoi_Attribution_Rows(attribution_list);
  const count_label = rows.length === 1 ? "1 source" : `${rows.length} sources`;
  attr_count_elem.textContent = count_label;

  if (rows.length === 0)
  {
    attribution_tbody_elem.innerHTML = `
      <tr>
        <td colspan="11" class="table-empty">No TempusToi visits recorded for this timeframe yet.</td>
      </tr>
    `;
  }
  else
  {
    attribution_tbody_elem.innerHTML = rows.map(Build_Attribution_Row_HTML).join("");
  }
}

/**
 * Builds escaped HTML markup for a single TempusToi attribution table row.
 *
 * @param {Object} row - Formatted TempusToi attribution row object.
 * @returns {string} HTML `<tr>` markup.
 */
function Build_Attribution_Row_HTML(row)
{
  const html = `
    <tr>
      <td><span class="fb-pill fb-pill-app">${Escape_HTML(row.source)}</span></td>
      <td>${Escape_HTML(row.medium)}</td>
      <td>${Escape_HTML(row.campaign)}</td>
      <td><code>${Escape_HTML(row.content)}</code></td>
      <td class="num"><strong>${row.page_view.toLocaleString()}</strong></td>
      <td class="num">${row.demo_timers_loaded.toLocaleString()}</td>
      <td class="num">${row.timer_created.toLocaleString()}</td>
      <td class="num">${row.task_created.toLocaleString()}</td>
      <td class="num">${row.ics_activity.toLocaleString()}</td>
      <td class="num">${row.feedback_submitted.toLocaleString()}</td>
      <td class="num"><strong>${row.conv_rate.toFixed(1)}%</strong></td>
    </tr>
  `;
  return html;
}

/**
 * Escapes HTML special characters to prevent XSS when rendering campaign labels.
 *
 * @param {string} str - Raw string.
 * @returns {string} HTML-escaped string.
 */
function Escape_HTML(str)
{
  const res = String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  return res;
}

/**
 * Displays an info or error status banner above the analytics cards.
 *
 * @param {"info"|"error"} kind - Banner style modifier.
 * @param {string} msg - Message text.
 * @returns {void}
 */
function Show_Banner(kind, msg)
{
  status_banner_elem.className = `feedback-banner ${kind}`;
  status_banner_elem.textContent = msg;
}

/**
 * Hides the status banner.
 *
 * @returns {void}
 */
function Hide_Banner()
{
  status_banner_elem.className = "feedback-banner hidden";
}
