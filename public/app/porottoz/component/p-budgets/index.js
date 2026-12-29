import Utils from "../../../../lib/Utils.js";

/**
 * PBudgets renders and manages the list of active Porottoz budgets, including
 * live countdown timers and inclusive daily spending allowance gauges.
 *
 * @customElement p-budgets
 * @property {Array<Object>} value - Current array of budget objects rendered in the list.
 * @property {number} length - Number of rendered budget items.
 */
class PBudgets extends HTMLElement
{
  static tname = "p-budgets";

  /**
   * Initializes the component and binds `On_` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.is_bound = false;
  }

  /**
   * Attaches delegated click listeners when the element connects to the DOM.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    if (!this.is_bound)
    {
      this.addEventListener("click", this.On_Click_List);
      this.is_bound = true;
    }
    this.Render();
  }

  /**
   * Replaces all rendered budgets with the provided list.
   *
   * @param {Array<Object>|null|undefined} budgets - Budget records to render.
   */
  set value(budgets)
  {
    const existing_elems = this.querySelectorAll("li");
    for (const old_elem of existing_elems)
    {
      if (old_elem.On_Remove_Elem)
      {
        old_elem.On_Remove_Elem();
      }
    }

    this.replaceChildren();
    if (Array.isArray(budgets))
    {
      for (const budget of budgets)
      {
        this.Add(budget, false);
      }
    }
  }

  /**
   * Collects the current array of budget data objects from the rendered list items.
   *
   * @returns {Array<Object>} Current budget objects.
   */
  get value()
  {
    const budgets = [];

    const budget_elems = this.querySelectorAll("li");
    for (const budget_elem of budget_elems)
    {
      budgets.push(budget_elem.budget);
    }

    return budgets;
  }

  /**
   * Returns the count of budgets currently displayed.
   *
   * @returns {number} Number of rendered budget cards.
   */
  get length()
  {
    const res = this.querySelectorAll("li").length;
    return res;
  }

  /**
   * Adds a new budget item or updates an existing item with the same `id` in place.
   *
   * @param {Object} budget - Budget object (`{ id, title, date, balance, reserve }`).
   * @param {boolean} [with_events=true] - Whether to emit a `change` event.
   * @returns {void}
   */
  Add(budget, with_events = true)
  {
    const clean_budget = PBudgets.Normalize_Budget(budget);
    const old_elem = this.Find(clean_budget.id);
    let target_elem = null;

    if (old_elem)
    {
      this.Update_Budget_Elem(old_elem, clean_budget);
      target_elem = old_elem;
    }
    else
    {
      const budget_elem = this.Render_Budget(clean_budget);
      this.appendChild(budget_elem);
      target_elem = budget_elem;
    }

    this.Update_Budget_Funds(target_elem);
    customElements.whenDefined("de-timer-compact")
      .then(() =>
      {
        if (target_elem.isConnected)
        {
          target_elem.timer_elem.time = PBudgets.Get_Target_End(clean_budget.date);
          target_elem.timer_elem.start();
        }
      });

    if (with_events)
    {
      this.dispatchEvent(new Event("change"));
    }
  }

  /**
   * Selectively updates the text and visibility properties of an existing budget card
   * without recreating its DOM subtree or countdown timer.
   *
   * @param {HTMLLIElement} budget_elem - Existing rendered budget list item.
   * @param {Object} budget - Normalized budget object.
   * @returns {void}
   */
  Update_Budget_Elem(budget_elem, budget)
  {
    const balance = Number(budget.balance) || 0;
    const reserve = Number(budget.reserve) || 0;
    const avail = Math.round((balance - reserve) * 100) / 100;
    const display_date = PBudgets.Parse_Budget_Date(budget.date);

    budget_elem.budget = budget;
    budget_elem.title_elem.textContent = budget.title || "";
    budget_elem.date_text.textContent = display_date.toLocaleDateString();
    budget_elem.bal_text.textContent = balance.toFixed(2);

    const has_reserve = reserve > 0;
    budget_elem.res_title.hidden = !has_reserve;
    budget_elem.avail_title.hidden = !has_reserve;
    budget_elem.res_text.hidden = !has_reserve;
    budget_elem.avail_text.hidden = !has_reserve;

    if (has_reserve)
    {
      budget_elem.res_text.textContent = reserve.toFixed(2);
      budget_elem.avail_text.textContent = avail.toFixed(2);
    }
    else
    {
      budget_elem.res_text.textContent = "";
      budget_elem.avail_text.textContent = "";
    }
  }

  /**
   * Removes a budget item matching `budget.id`, stops its timer, and emits `change`.
   *
   * @param {Object} budget - Budget object containing `id`.
   * @returns {void}
   */
  Remove(budget)
  {
    const budget_elem = this.Find(budget?.id);
    if (budget_elem)
    {
      budget_elem.On_Remove_Elem();
      this.removeChild(budget_elem);
      this.dispatchEvent(new Event("change"));
    }
  }

  /**
   * Finds the rendered `<li>` element matching the given budget `id`.
   *
   * @param {string} id - Unique budget identifier.
   * @returns {HTMLLIElement|null} Matching list element, or `null` if not found.
   */
  Find(id)
  {
    let res = null;

    if (id)
    {
      const budget_elems = this.querySelectorAll("li");
      for (const budget_elem of budget_elems)
      {
        const budget = budget_elem.budget;
        if (budget.id == id)
        {
          res = budget_elem;
        }
      }
    }

    return res;
  }

  /**
   * Handles delegated action button clicks inside any rendered budget card.
   *
   * @param {MouseEvent} event - Click event bubbled from card action buttons.
   * @returns {void}
   */
  On_Click_List(event)
  {
    const btn_elem = event.target.closest("button[cid]");
    const budget_elem = btn_elem ? btn_elem.closest("li") : null;

    if (btn_elem && budget_elem?.budget)
    {
      const action_cid = btn_elem.getAttribute("cid");
      if (action_cid === "earn_btn")
      {
        this.On_Click_Earn_Btn(budget_elem);
      }
      else if (action_cid === "spend_btn")
      {
        this.On_Click_Spend_Btn(budget_elem);
      }
      else if (action_cid === "edit_btn")
      {
        this.On_Click_Edit_Btn(budget_elem);
      }
      else if (action_cid === "del_btn")
      {
        this.On_Click_Delete_Btn(budget_elem);
      }
    }
  }

  /**
   * Updates the allowance gauge when a budget's countdown timer emits `tick`.
   *
   * @param {Event} event - Tick event fired by `<de-timer-compact>`.
   * @returns {void}
   */
  On_Tick_Timer(event)
  {
    const budget_elem = event.currentTarget?.closest("li");
    if (budget_elem)
    {
      this.Update_Budget_Funds(budget_elem);
    }
  }

  /**
   * Dispatches an `edit` event for the selected budget card.
   *
   * @param {HTMLLIElement} budget_elem - Target budget list item.
   * @returns {void}
   */
  On_Click_Edit_Btn(budget_elem)
  {
    this.dispatchEvent(new CustomEvent("edit", { detail: budget_elem.budget }));
  }

  /**
   * Dispatches a `remove` event for the selected budget card.
   *
   * @param {HTMLLIElement} budget_elem - Target budget list item.
   * @returns {void}
   */
  On_Click_Delete_Btn(budget_elem)
  {
    this.dispatchEvent(new CustomEvent("remove", { detail: budget_elem.budget }));
  }

  /**
   * Dispatches a `purchase` event for the selected budget card.
   *
   * @param {HTMLLIElement} budget_elem - Target budget list item.
   * @returns {void}
   */
  On_Click_Spend_Btn(budget_elem)
  {
    this.dispatchEvent(new CustomEvent("purchase", { detail: budget_elem.budget }));
  }

  /**
   * Dispatches an `acquire` event for the selected budget card.
   *
   * @param {HTMLLIElement} budget_elem - Target budget list item.
   * @returns {void}
   */
  On_Click_Earn_Btn(budget_elem)
  {
    this.dispatchEvent(new CustomEvent("acquire", { detail: budget_elem.budget }));
  }

  /**
   * Normalizes a budget object's numeric fields so balance and reserve are always finite numbers.
   *
   * @param {Object} budget - Raw budget record.
   * @returns {Object} Normalized budget object.
   */
  static Normalize_Budget(budget)
  {
    const raw_balance = Number(budget?.balance);
    const raw_reserve = Number(budget?.reserve);
    const balance = Number.isFinite(raw_balance) ? Math.round(raw_balance * 100) / 100 : 0;
    const reserve = Number.isFinite(raw_reserve) ? Math.round(raw_reserve * 100) / 100 : 0;

    const res =
    {
      ...budget,
      title: budget?.title || "",
      balance,
      reserve
    };

    return res;
  }

  /**
   * Parses a stored budget date (timestamp, Date, or `YYYY-MM-DD` string) into a local `Date`.
   *
   * @param {number|string|Date|null|undefined} budget_date - Stored target date value.
   * @returns {Date} Local Date representing the target calendar day.
   */
  static Parse_Budget_Date(budget_date)
  {
    let res = new Date();

    if (budget_date != null)
    {
      if (typeof budget_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(budget_date))
      {
        res = Utils.toDateOnly(budget_date);
      }
      else
      {
        const parsed = new Date(budget_date);
        if (!Number.isNaN(parsed.getTime()))
        {
          res = parsed;
        }
      }
    }

    return res;
  }

  /**
   * Computes the inclusive end-of-day local midnight (`00:00` of the day after the target date)
   * so the entire last day is included in both the countdown timer and daily allowance.
   *
   * @param {number|string|Date|null|undefined} budget_date - Stored target date value.
   * @returns {Date} Local Date at the exact end of the target day.
   */
  static Get_Target_End(budget_date)
  {
    const base_date = PBudgets.Parse_Budget_Date(budget_date);
    const res = new Date(base_date.getFullYear(), base_date.getMonth(), base_date.getDate() + 1);
    return res;
  }

  /**
   * Calculates the number of remaining calendar days from `now_date` through the target day
   * inclusively, immune to Daylight Saving Time 23h/25h transitions.
   *
   * @param {Date} now_date - Current local date/time.
   * @param {Date} target_end - Inclusive end-of-day local midnight from {@link PBudgets.Get_Target_End}.
   * @returns {number} Remaining inclusive days (`>= 1` while on or before the target day, `<= 0` after).
   */
  static Calc_Inclusive_Days(now_date, target_end)
  {
    const start_utc = Date.UTC(now_date.getFullYear(), now_date.getMonth(), now_date.getDate());
    const end_utc = Date.UTC(target_end.getFullYear(), target_end.getMonth(), target_end.getDate());
    const res = Math.round((end_utc - start_utc) / Utils.MILLIS_DAY);
    return res;
  }

  /**
   * Recalculates and updates the daily allowance gauge and per-unit rate labels for a budget item,
   * inclusive of the target end day.
   *
   * @param {HTMLLIElement} budget_elem - Rendered budget list item.
   * @param {Date} [now_date] - Optional date override for deterministic testing.
   * @returns {void}
   */
  Update_Budget_Funds(budget_elem, now_date = new Date())
  {
    const budget = budget_elem.budget;
    const balance = Number(budget.balance) || 0;
    const reserve = Number(budget.reserve) || 0;
    const avail = Math.round((balance - reserve) * 100) / 100;

    const target_end = PBudgets.Get_Target_End(budget.date);
    const millis = target_end.getTime() - now_date.getTime();
    const days = PBudgets.Calc_Inclusive_Days(now_date, target_end);

    if (millis > 0 && days > 0 && avail > 0)
    {
      const hours = Math.max(1, Math.ceil(millis / Utils.MILLIS_HOUR));
      const minutes = Math.max(1, Math.ceil(millis / Utils.MILLIS_MINUTE));
      const seconds = Math.max(1, Math.ceil(millis / Utils.MILLIS_SECOND));

      const avail_per_day = avail / days;
      const gauge_pct = Math.min(100, Math.max(0, (avail_per_day / avail) * 100));

      budget_elem.funds_elem.value = gauge_pct;
      budget_elem.allowance_text.textContent = avail_per_day.toFixed(2);
      budget_elem.hr_text.textContent = this.Render_Avail(avail / hours, "hr");
      budget_elem.min_text.textContent = this.Render_Avail(avail / minutes, "min");
      budget_elem.sec_text.textContent = this.Render_Avail(avail / seconds, "sec");
    }
    else if (avail > 0)
    {
      budget_elem.funds_elem.value = 100;
      budget_elem.allowance_text.textContent = avail.toFixed(2);
      budget_elem.hr_text.textContent = "";
      budget_elem.min_text.textContent = "";
      budget_elem.sec_text.textContent = "";
    }
    else
    {
      budget_elem.funds_elem.value = 0;
      budget_elem.allowance_text.textContent = "0.00";
      budget_elem.hr_text.textContent = "";
      budget_elem.min_text.textContent = "";
      budget_elem.sec_text.textContent = "";
    }
  }

  /**
   * Formats a per-time-unit allowance string, suppressing `"0.00"` values.
   *
   * @param {number} avail_per_time - Allowance per unit of time.
   * @param {string} time_str - Unit label (`"hr"`, `"min"`, `"sec"`).
   * @returns {string} Formatted rate string or empty string.
   */
  Render_Avail(avail_per_time, time_str)
  {
    let value_str = avail_per_time.toFixed(2);
    if (value_str != "0.00")
    {
      value_str += "/" + time_str;
    }
    else
    {
      value_str = "";
    }

    return value_str;
  }

  /**
   * Builds and wires the DOM list item for a single budget record.
   *
   * @param {Object} budget - Normalized budget object.
   * @returns {HTMLLIElement} Constructed budget card `<li>` element.
   */
  Render_Budget(budget)
  {
    const html = `
      <li cid="item_elem">
        <nav>
          <h2 cid="title_elem" class="budget-title">Title</h2>
          <div class="buttons">
            <button cid="earn_btn" title="Add Money" aria-label="Add Money">💰</button>
            <button cid="spend_btn" title="Buy Something" aria-label="Buy Something">💸</button>
            <button cid="edit_btn" title="Edit Budget" aria-label="Edit Budget">✏️</button>
            <button cid="del_btn" title="Delete Budget" aria-label="Delete Budget">🗑️</button>
          </div>
        </nav>

        <div class="details">
          <div class="funds-gauge">
            <de-gauge 
              cid="funds_elem" 
              base-type="small" 
              value="0"
              max-value="100"
              show-shadow
            ></de-gauge>
            <div class="funds-label">
              <h2>Daily<br>Allowance</h2>
              <span cid="allowance_text"></span>
              <span cid="hr_text"></span>
              <span cid="min_text"></span>
              <span cid="sec_text"></span>
            </div>
          </div>

          <div class="sub-details">
            <de-timer-compact 
              cid="timer_elem" 
              split-days 
              sublabel-text="Time Left"
            ></de-timer-compact>

            <div class="avail-funds">
              <h3>Target Date</h3>
              <span cid="date_text"></span> 

              <h3>Balance</h3>
              <span cid="bal_text"></span> 

              <h3 cid="res_title" hidden>Reserve</h3>
              <span cid="res_text" hidden></span> 

              <h3 cid="avail_title" hidden>Funds Available</h3>
              <span cid="avail_text" hidden></span> 
            </div>
          </div>
        </div>
      </li>
    `;
    const budget_elem = Utils.toDocument(html).children[0];
    Utils.Set_Id_Shortcuts(budget_elem, budget_elem, "cid");
    this.Update_Budget_Elem(budget_elem, budget);

    budget_elem.timer_elem.addEventListener("tick", this.On_Tick_Timer);
    budget_elem.On_Remove_Elem = () =>
    {
      budget_elem.timer_elem.removeEventListener("tick", this.On_Tick_Timer);
      budget_elem.timer_elem.stop();
    };

    return budget_elem;
  }

  /**
   * Placeholder lifecycle render hook.
   *
   * @returns {void}
   */
  Render()
  {
  }
}

Utils.Register_Element(PBudgets);
export default PBudgets;
