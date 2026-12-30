/**
 * @file index.js — Page controller for the Dulce Engineering Feedback Dashboard.
 *
 * Connects to the dedicated `dashboard` Cloud Function via `RPC_Buddy` (`Feedback`),
 * renders summary KPIs, supports filtering/searching, status triage updates,
 * and deletion of feedback entries.
 *
 * @module app/dashboard/page/index
 */

import Utils from "../../../lib/Utils.js";
import config from "../lib/config.js";

const STATUS_OPTIONS = ["new", "reviewed", "planned", "done", "archived"];
const AUTH_STORAGE_KEY = "de-dashboard-admin-key";
let all_items = [];
let feedback_api = null;

window.addEventListener("DOMContentLoaded", Init_Dashboard);

/**
 * Initializes the dashboard: attaches event handlers, loads the RPC client,
 * and fetches all stored feedback records.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Init_Dashboard()
{
  refresh_btn.addEventListener("click", On_Click_Refresh);
  lock_btn.addEventListener("click", On_Click_Lock);
  auth_form.addEventListener("submit", On_Submit_Auth);
  filter_app.addEventListener("change", Render_List);
  filter_type.addEventListener("change", Render_List);
  filter_status.addEventListener("change", Render_List);
  filter_search.addEventListener("input", Render_List);
  feedback_list_elem.addEventListener("change", On_Change_Status);
  feedback_list_elem.addEventListener("click", On_Click_List);
  test_feedback_elem.addEventListener("submitted", On_Click_Refresh);

  const api_cfg = config.get();
  test_feedback_elem.setAttribute("api-client-url", api_cfg.api_client_url);
  test_feedback_elem.setAttribute("api-server-host", api_cfg.api_server_host);

  await Load_Feedback();
}

/**
 * Applies the current session admin key (if any) to the loaded `Feedback` RPC client headers.
 *
 * @param {Function} api - Loaded `Feedback` RPC_Buddy client class.
 * @returns {void}
 */
function Apply_Auth_Headers(api)
{
  const key = sessionStorage.getItem(AUTH_STORAGE_KEY) || "";
  api.headers = key ? { "X-Dashboard-Key": key } : {};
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
    await Load_Feedback(true);
  }
}

/**
 * Clears the stored session admin key and locks the dashboard UI.
 *
 * @returns {void}
 */
function On_Click_Lock()
{
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
  all_items = [];
  if (feedback_api)
  {
    feedback_api.headers = {};
  }
  Show_Auth_Card("");
}

/**
 * Displays the admin key prompt and hides inbox data until authenticated.
 *
 * @param {string} error_msg - Optional validation message shown below the form.
 * @returns {void}
 */
function Show_Auth_Card(error_msg)
{
  dashboard_body_elem.classList.add("hidden");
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
 * Reveals the dashboard inbox once authentication succeeds.
 *
 * @returns {void}
 */
function Show_Dashboard_Body()
{
  auth_card_elem.classList.add("hidden");
  dashboard_body_elem.classList.remove("hidden");

  const has_key = Boolean(sessionStorage.getItem(AUTH_STORAGE_KEY));
  lock_btn.classList.toggle("hidden", !has_key);
}

/**
 * Lazy-imports the `Feedback` RPC_Buddy client class using the active environment config.
 *
 * @async
 * @returns {Promise<Function|null>} Loaded `Feedback` proxy class.
 */
async function Get_API()
{
  let res = feedback_api;

  if (!res)
  {
    const apis = await Utils.Import_API(config.get());
    if (apis?.Feedback)
    {
      feedback_api = apis.Feedback;
      res = feedback_api;
    }
  }

  return res;
}

/**
 * Loads all feedback items from `Feedback.Select_All()`, refreshes app filter options,
 * KPI stats, and the filtered list.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Load_Feedback(from_unlock = false)
{
  Show_Banner("info", "Loading user feedback…");

  try
  {
    const api = await Get_API();
    if (!api)
    {
      Show_Dashboard_Body();
      Show_Banner("error", "Could not load the dashboard RPC client. Check that the `dashboard` function is running.");
    }
    else
    {
      Apply_Auth_Headers(api);
      const rows = await api.Select_All();

      if (api.last_rpc?.error?.code === "RPC_ERROR_NO_AUTH")
      {
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
        Show_Auth_Card(from_unlock ? "Invalid admin key. Please try again." : "");
      }
      else
      {
        Show_Dashboard_Body();
        all_items = Array.isArray(rows) ? rows : [];
        Hide_Banner();
        Update_App_Filter_Options();
        Update_Stats();
        Render_List();
      }
    }
  }
  catch (err)
  {
    console.error("Dashboard.Load_Feedback():", err);
    Show_Dashboard_Body();
    Show_Banner("error", "Unable to reach /api/dashboard. Start the Firebase Functions emulator or deploy the `dashboard` function.");
  }
}

/**
 * Reloads feedback from the backend when the Refresh button or test submission triggers.
 *
 * @async
 * @returns {Promise<void>}
 */
async function On_Click_Refresh()
{
  await Load_Feedback();
}

/**
 * Populates the App `<select>` filter dynamically from unique `app` slugs in `all_items`.
 *
 * @returns {void}
 */
function Update_App_Filter_Options()
{
  const curr_val = filter_app.value || "all";
  const app_set = new Set();
  for (const item of all_items)
  {
    if (item.app)
    {
      app_set.add(item.app);
    }
  }

  const sorted_apps = Array.from(app_set).sort();
  let opts_html = `<option value="all">All Apps</option>`;
  for (const app_slug of sorted_apps)
  {
    opts_html += `<option value="${Escape_HTML(app_slug)}">${Escape_HTML(app_slug)}</option>`;
  }

  filter_app.innerHTML = opts_html;
  filter_app.value = app_set.has(curr_val) ? curr_val : "all";
}

/**
 * Updates the 4 top-level summary KPI counters.
 *
 * @returns {void}
 */
function Update_Stats()
{
  stat_total_elem.textContent = String(all_items.length);
  stat_new_elem.textContent = String(all_items.filter(i => i.status === "new").length);
  stat_feature_elem.textContent = String(all_items.filter(i => i.type === "feature").length);
  stat_bug_elem.textContent = String(all_items.filter(i => i.type === "bug").length);
}

/**
 * Filters `all_items` against current toolbar selections and renders feedback cards.
 *
 * @returns {void}
 */
function Render_List()
{
  const app_val = filter_app.value;
  const type_val = filter_type.value;
  const status_val = filter_status.value;
  const search_val = filter_search.value.trim().toLowerCase();

  const filtered = all_items.filter(item =>
  {
    let keep = true;
    if (app_val !== "all" && item.app !== app_val)
    {
      keep = false;
    }
    if (keep && type_val !== "all" && item.type !== type_val)
    {
      keep = false;
    }
    if (keep && status_val !== "all" && item.status !== status_val)
    {
      keep = false;
    }
    if (keep && search_val)
    {
      const hay = `${item.message || ""} ${item.name || ""} ${item.email || ""} ${item.app || ""}`.toLowerCase();
      if (!hay.includes(search_val))
      {
        keep = false;
      }
    }
    return keep;
  });

  if (filtered.length === 0)
  {
    feedback_list_elem.innerHTML = `
      <div class="empty-state">
        <p style="margin:0;">No feedback entries match the current filters.</p>
      </div>
    `;
  }
  else
  {
    feedback_list_elem.innerHTML = filtered.map(Build_Card_HTML).join("");
  }
}

/**
 * Builds escaped HTML markup for a single feedback card.
 *
 * @param {Object} item - Feedback record from Firestore.
 * @returns {string} HTML card markup.
 */
function Build_Card_HTML(item)
{
  const id_safe = Escape_HTML(item.id || "");
  const app_safe = Escape_HTML(item.app || "unknown");
  const ver_safe = item.version ? ` v${Escape_HTML(item.version)}` : "";
  const type_safe = Escape_HTML(item.type || "comment");
  const msg_safe = Escape_HTML(item.message || "");
  const date_str = item.created_at ? new Date(item.created_at).toLocaleString() : "";

  const name_html = item.name
    ? `<span>From: <strong>${Escape_HTML(item.name)}</strong></span>`
    : "";

  const email_html = item.email
    ? `<span>Reply: <a href="mailto:${Escape_HTML(item.email)}">${Escape_HTML(item.email)}</a></span>`
    : (!item.name ? `<span>Anonymous</span>` : "");

  const url_html = item.page_url
    ? `<span>Page: <a href="${Escape_HTML(item.page_url)}" target="_blank" rel="noopener noreferrer">${Escape_HTML(item.page_url)}</a></span>`
    : "";

  const status_opts = STATUS_OPTIONS.map(st =>
  {
    const selected = item.status === st ? " selected" : "";
    const label = st.charAt(0).toUpperCase() + st.slice(1);
    return `<option value="${st}"${selected}>${label}</option>`;
  }).join("");

  const html = `
    <article class="feedback-card" data-id="${id_safe}" data-type="${type_safe}">
      <div class="feedback-card-head">
        <div class="feedback-badges">
          <span class="fb-pill fb-pill-app">${app_safe}${ver_safe}</span>
          <span class="fb-pill fb-pill-${type_safe}">${type_safe}</span>
        </div>
        <span class="feedback-date">${Escape_HTML(date_str)}</span>
      </div>

      <p class="feedback-message">${msg_safe}</p>

      <div class="feedback-card-foot">
        <div class="feedback-meta">
          ${name_html}
          ${email_html}
          ${url_html}
        </div>
        <div class="feedback-actions">
          <label class="sr-only" for="status_${id_safe}">Status</label>
          <select id="status_${id_safe}" class="status-select" data-action="status" data-id="${id_safe}">
            ${status_opts}
          </select>
          <button class="dash-btn dash-btn-danger" type="button" data-action="delete" data-id="${id_safe}">Delete</button>
        </div>
      </div>
    </article>
  `;

  return html;
}

/**
 * Handles status dropdown changes inside feedback cards and persists via `Feedback.Update_Status`.
 *
 * @async
 * @param {Event} event - Delegated change event.
 * @returns {Promise<void>}
 */
async function On_Change_Status(event)
{
  const select_elem = event.target.closest("[data-action='status']");
  if (select_elem)
  {
    const id = select_elem.dataset.id;
    const new_status = select_elem.value;
    select_elem.disabled = true;

    const api = await Get_API();
    const res = api ? await api.Update_Status(id, new_status) : null;
    if (res?.ok)
    {
      const target = all_items.find(i => i.id === id);
      if (target)
      {
        target.status = new_status;
      }
      Update_Stats();
    }
    else
    {
      Show_Banner("error", res?.error || "Failed to update feedback status.");
    }

    select_elem.disabled = false;
  }
}

/**
 * Handles Delete button clicks inside feedback cards via `Feedback.Delete`.
 *
 * @async
 * @param {MouseEvent} event - Delegated click event.
 * @returns {Promise<void>}
 */
async function On_Click_List(event)
{
  const del_btn = event.target.closest("[data-action='delete']");
  if (del_btn)
  {
    const id = del_btn.dataset.id;
    const confirmed = window.confirm("Delete this feedback entry permanently?");
    if (confirmed)
    {
      del_btn.disabled = true;
      const api = await Get_API();
      const deleted = api ? await api.Delete(id) : false;
      if (deleted)
      {
        all_items = all_items.filter(i => i.id !== id);
        Update_App_Filter_Options();
        Update_Stats();
        Render_List();
      }
      else
      {
        del_btn.disabled = false;
        Show_Banner("error", "Failed to delete feedback item.");
      }
    }
  }
}

/**
 * Escapes HTML special characters to prevent XSS when rendering user-submitted feedback.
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
 * Shows an info or error banner above the feedback list.
 *
 * @param {"info"|"error"} kind - Banner class.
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
