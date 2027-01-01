/**
 * @file index.js — Main page controller for the Porottoz budgeting PWA.
 *
 * Handles service worker registration, IndexedDB persistence (`lib/ctx.js`),
 * first-party anonymous analytics, and CRUD dialog flows for budgets,
 * purchases, and income adjustments.
 *
 * @module app/porottoz/page/index
 */

import Utils from "/lib/Utils.js";
import { Extract_Attribution } from "/app/dashboard/lib/analytics-helpers.js";
import "/component/DeDial/dedial.js";
import "/component/DeIntersection/index.js";
import "/component/DeDialogForm/index.js";
import "/component/DeDialogConfirm/index.js";
import "/component/de-feedback/index.js";
import "../component/p-budgets/index.js";
import ctx from "../lib/ctx.js";

const ANALYTICS_CFG =
{
  api_client_url: "/api/dashboard/rpc-client",
  api_server_host: "/api/dashboard"
};

let analytics_api = null;
let analytics_api_promise = null;
let session_attribution = null;

window.addEventListener("DOMContentLoaded", Main);

/**
 * Registers the PWA service worker when supported by the browser.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Init_Service_Worker()
{
  if ("serviceWorker" in navigator)
  {
    try
    {
      await navigator.serviceWorker.register("./service-worker.js");
    }
    catch (err)
    {
      console.error("Failed to register Porottoz service worker:", err);
    }
  }
}

/**
 * Entry point: registers service worker, opens IndexedDB (migrating any legacy
 * `localStorage` budgets), hydrates saved budgets, and wires page events.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Main()
{
  Init_Service_Worker();
  session_attribution = Extract_Attribution(
    window.location.search,
    document.referrer,
    window.sessionStorage
  );

  add_btn.addEventListener("click", On_Click_Add_Btn);
  hero_add_btn.addEventListener("click", On_Click_Add_Btn);
  hero_demo_btn.addEventListener("click", On_Click_Demo_Btn);
  kofi_btn.addEventListener("click", On_Click_Kofi_Btn);
  window.addEventListener("appinstalled", On_App_Installed);

  try
  {
    await ctx.Init();
    items.value = await ctx.Load_Budgets();
  }
  catch (err)
  {
    console.error("Failed to initialize Porottoz IndexedDB:", err);
    items.value = [];
  }

  items.addEventListener("change", On_Change_Items);
  items.addEventListener("edit", On_Click_Edit_Btn);
  items.addEventListener("acquire", On_Click_Acquire_Btn);
  items.addEventListener("purchase", On_Click_Purchase_Btn);
  items.addEventListener("remove", On_Click_Delete_Btn);
  feedback_elem.addEventListener("submitted", On_Feedback_Submitted);

  Update_UI_State();
  Track_Event("page_view");
}

/**
 * Toggles the first-visit hero CTA and Ko-fi support button based on whether
 * the user currently has any saved budgets.
 *
 * @returns {void}
 */
function Update_UI_State()
{
  const has_budgets = items.length > 0;
  hero_subtitle.classList.toggle("hidden", has_budgets);
  welcome_cta.classList.toggle("hidden", has_budgets);
  kofi_btn.classList.toggle("hidden", !has_budgets);
}

/**
 * Creates a realistic 10-day inclusive sample budget so first-time visitors can
 * immediately see the animated allowance gauge and countdown timer in action.
 *
 * @async
 * @returns {Promise<void>}
 */
async function On_Click_Demo_Btn()
{
  const today = new Date();
  const target_date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 9);

  const demo_budget =
  {
    id: crypto.randomUUID(),
    title: "Next Payday (Sample)",
    date: target_date.getTime(),
    balance: 600,
    reserve: 150
  };

  const saved_budget = await ctx.Save_Budget(demo_budget) || demo_budget;
  items.Add(saved_budget);
  Track_Event("demo_budget_created", { app: "porottoz" });
}

/**
 * Lazy-loads the `Analytics` RPC_Buddy client from `/api/dashboard` once per session.
 * Silently returns `null` when offline or unreachable.
 *
 * @async
 * @returns {Promise<Function|null>} Loaded `Analytics` client class, or `null`.
 */
async function Get_Analytics_API()
{
  let res = analytics_api;

  if (!res)
  {
    if (!analytics_api_promise)
    {
      analytics_api_promise = Utils.Import_API(ANALYTICS_CFG)
        .then(apis => apis?.Analytics || null)
        .catch(() => null);
    }

    res = await analytics_api_promise;
    if (res)
    {
      analytics_api = res;
    }
    else
    {
      analytics_api_promise = null;
    }
  }

  return res;
}

/**
 * Fires a first-party anonymous analytics event to `/api/dashboard` without sending
 * any cookies, PII, or financial values. Failures are swallowed silently so offline
 * usage is never disrupted.
 *
 * @param {string} event_name - Allowed analytics event identifier.
 * @param {Object} [params] - Optional non-sensitive event flags (`has_reserve`, `feedback_type`).
 * @returns {void}
 */
function Track_Event(event_name, params = {})
{
  const attr = session_attribution || Extract_Attribution(
    window.location.search,
    document.referrer,
    window.sessionStorage
  );

  const payload =
  {
    app: "porottoz",
    event: event_name,
    source: attr.source,
    medium: attr.medium,
    campaign: attr.campaign,
    content: attr.content,
    ...params
  };

  Send_Analytics_Event(payload);
}

/**
 * Dispatches an analytics payload asynchronously, ignoring network/offline errors.
 *
 * @async
 * @param {Object} payload - Sanitized analytics payload.
 * @returns {Promise<void>}
 */
async function Send_Analytics_Event(payload)
{
  try
  {
    const api = await Get_Analytics_API();
    if (api)
    {
      await api.Track(payload);
    }
  }
  catch (err)
  {
    // Analytics is strictly best-effort and must never interrupt offline usage.
  }
}

/**
 * Records an anonymous first-party event when the PWA is installed to the Home Screen.
 *
 * @returns {void}
 */
function On_App_Installed()
{
  Track_Event("pwa_installed");
}

/**
 * Records an anonymous first-party event when the Ko-fi support button is clicked.
 *
 * @returns {void}
 */
function On_Click_Kofi_Btn()
{
  Track_Event("kofi_clicked");
}

/**
 * Records an anonymous first-party event when a user submits feedback.
 *
 * @param {CustomEvent} event - `submitted` event from `<de-feedback>`.
 * @returns {void}
 */
function On_Feedback_Submitted(event)
{
  Track_Event("feedback_submitted", { feedback_type: event.detail?.type || "comment" });
}

/**
 * Coerces a numeric input to a finite number rounded to 2 decimal places (cents).
 *
 * @param {number|string|null|undefined} value - Raw numeric input.
 * @returns {number} Rounded finite number, or `0` if invalid.
 */
function Round_Cents(value)
{
  const num = Number(value);
  const res = Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
  return res;
}

/**
 * Prompts for confirmation and removes the selected budget.
 *
 * @async
 * @param {CustomEvent} event - `remove` event carrying the budget in `event.detail`.
 * @returns {Promise<void>}
 */
async function On_Click_Delete_Btn(event)
{
  const msg = "Are you sure you want to delete this budget?";
  const yes = await confirm_dlg.Confirm(msg);
  if (yes)
  {
    const budget = event.detail;
    await ctx.Delete_Budget(budget.id);
    items.Remove(budget);
    Track_Event("budget_deleted", { app: "porottoz" });
  }
}

/**
 * Updates page UI visibility whenever the rendered budget list changes.
 *
 * @returns {void}
 */
function On_Change_Items()
{
  Update_UI_State();
}

/**
 * Opens the transaction dialog to deduct a purchase amount from the selected budget.
 *
 * @async
 * @param {CustomEvent} event - `purchase` event carrying the budget in `event.detail`.
 * @returns {Promise<void>}
 */
async function On_Click_Purchase_Btn(event)
{
  const def = { datetime: Date.now() };
  purchase_title.innerText = "Purchase Details";
  const transaction = await purchase_form.Show_Async(def);
  const amount = Round_Cents(transaction?.amount);
  if (transaction && amount > 0)
  {
    const budget = event.detail;
    budget.balance = Round_Cents(Round_Cents(budget.balance) - amount);
    const saved_budget = await ctx.Save_Budget(budget) || budget;
    items.Add(saved_budget);
    Track_Event("purchase_logged", { app: "porottoz" });
  }
}

/**
 * Opens the transaction dialog to add an income amount to the selected budget.
 *
 * @async
 * @param {CustomEvent} event - `acquire` event carrying the budget in `event.detail`.
 * @returns {Promise<void>}
 */
async function On_Click_Acquire_Btn(event)
{
  const def = { datetime: Date.now() };
  purchase_title.innerText = "Income Details";
  const transaction = await purchase_form.Show_Async(def);
  const amount = Round_Cents(transaction?.amount);
  if (transaction && amount > 0)
  {
    const budget = event.detail;
    budget.balance = Round_Cents(Round_Cents(budget.balance) + amount);
    const saved_budget = await ctx.Save_Budget(budget) || budget;
    items.Add(saved_budget);
    Track_Event("income_logged", { app: "porottoz" });
  }
}

/**
 * Opens the budget form dialog to create a new budget.
 *
 * @async
 * @returns {Promise<void>}
 */
async function On_Click_Add_Btn()
{
  const new_budget = await budget_form.Show_Async();
  if (new_budget)
  {
    new_budget.id = crypto.randomUUID();
    new_budget.balance = Round_Cents(new_budget.balance);
    new_budget.reserve = Round_Cents(new_budget.reserve);
    const saved_budget = await ctx.Save_Budget(new_budget) || new_budget;
    items.Add(saved_budget);
    Track_Event("budget_created", { app: "porottoz", has_reserve: saved_budget.reserve > 0 });
  }
}

/**
 * Opens the budget form dialog to edit an existing budget.
 *
 * @async
 * @param {CustomEvent} event - `edit` event carrying the budget in `event.detail`.
 * @returns {Promise<void>}
 */
async function On_Click_Edit_Btn(event)
{
  const budget = event.detail;
  const new_budget = await budget_form.Show_Async(budget);
  if (new_budget)
  {
    new_budget.id = new_budget.id || budget.id;
    if (!Number.isFinite(new_budget.created_at) && Number.isFinite(budget.created_at))
    {
      new_budget.created_at = budget.created_at;
    }
    new_budget.balance = Round_Cents(new_budget.balance);
    new_budget.reserve = Round_Cents(new_budget.reserve);
    const saved_budget = await ctx.Save_Budget(new_budget) || new_budget;
    items.Add(saved_budget);
    Track_Event("budget_edited");
  }
}
