/**
 * @file index.js — Main page controller for the Porottoz budgeting PWA.
 *
 * Handles service worker registration, localStorage persistence, and CRUD
 * dialog flows for budgets, purchases, and income adjustments.
 *
 * @module app/porottoz/page/index
 */

import "/component/DeDial/dedial.js";
import "/component/DeIntersection/index.js";
import "/component/DeDialogForm/index.js";
import "/component/DeDialogConfirm/index.js";
import "/component/de-feedback/index.js";
import "../component/p-budgets/index.js";

const STORAGE_KEY = "porottoz-budgets";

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
 * Entry point: registers service worker, hydrates saved budgets, and wires page events.
 *
 * @returns {void}
 */
function Main()
{
  Init_Service_Worker();

  add_btn.addEventListener("click", On_Click_Add_Btn);
  hero_add_btn.addEventListener("click", On_Click_Add_Btn);
  hero_demo_btn.addEventListener("click", On_Click_Demo_Btn);

  items.value = Load_Budgets();
  items.addEventListener("change", On_Change_Items);
  items.addEventListener("edit", On_Click_Edit_Btn);
  items.addEventListener("acquire", On_Click_Acquire_Btn);
  items.addEventListener("purchase", On_Click_Purchase_Btn);
  items.addEventListener("remove", On_Click_Delete_Btn);
  feedback_elem.addEventListener("submitted", On_Feedback_Submitted);

  Update_UI_State();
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
 * @returns {void}
 */
function On_Click_Demo_Btn()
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

  items.Add(demo_budget);
  Track_Event("demo_budget_created", { app: "porottoz" });
}

/**
 * Fires an anonymous Google Analytics event without sending any personal financial values.
 *
 * @param {string} event_name - GA4 event identifier.
 * @param {Object} [params] - Non-sensitive event metadata.
 * @returns {void}
 */
function Track_Event(event_name, params = {})
{
  if (typeof window.gtag === "function")
  {
    window.gtag("event", event_name, params);
  }
}

/**
 * Records an anonymous GA4 event when a user submits feedback.
 *
 * @param {CustomEvent} event - `submitted` event from `<de-feedback>`.
 * @returns {void}
 */
function On_Feedback_Submitted(event)
{
  Track_Event("feedback_submitted", { app: "porottoz", feedback_type: event.detail?.type || "comment" });
}

/**
 * Safely parses stored budget records from `localStorage`.
 *
 * @returns {Array<Object>} Array of stored budget objects, or an empty array on failure.
 */
function Load_Budgets()
{
  let res = [];

  try
  {
    const json_str = localStorage.getItem(STORAGE_KEY);
    if (json_str)
    {
      const parsed = JSON.parse(json_str);
      if (Array.isArray(parsed))
      {
        res = parsed;
      }
    }
  }
  catch (err)
  {
    console.error("Failed to parse saved Porottoz budgets:", err);
    res = [];
  }

  return res;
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
    items.Remove(budget);
    Track_Event("budget_deleted", { app: "porottoz" });
  }
}

/**
 * Persists the current budget list to `localStorage` whenever items change.
 *
 * @returns {void}
 */
function On_Change_Items()
{
  const json_str = JSON.stringify(items.value);
  localStorage.setItem(STORAGE_KEY, json_str);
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
    items.Add(budget);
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
    items.Add(budget);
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
    items.Add(new_budget);
    Track_Event("budget_created", { app: "porottoz", has_reserve: new_budget.reserve > 0 });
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
    new_budget.balance = Round_Cents(new_budget.balance);
    new_budget.reserve = Round_Cents(new_budget.reserve);
    items.Add(new_budget);
  }
}
