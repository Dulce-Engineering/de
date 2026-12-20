import Utils from "../../../../lib/Utils.js";

const INCREMENT_STEPS = [1, 2, 5, 10, 20, 50];

/**
 * DeInputInt is a compact vertical positive-integer input Web Component for TempusToi.
 * It displays the current positive integer value (or null/empty state) above a thin
 * vertical stack of increment buttons (+1, +2, +5, +10, +20, +50) and a Clear button.
 *
 * @customElement de-input-int
 * @attribute {string} [value] - Initial positive integer value.
 * @property {number|null} value - Current positive integer value, or null when unset.
 * @property {HTMLElement} value_elem - Element displaying the current value.
 * @property {HTMLButtonElement} clear_btn - Button that clears the value to null.
 * @fires Event#change - Dispatched (bubbling) when the user increments or clears the value.
 */
class DeInputInt extends HTMLElement
{
  static tname = "de-input-int";

  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.int_value = null;
  }

  connectedCallback()
  {
    this.Render();
  }

  // properties ===============================================================

  /**
   * Sets the current value to a positive integer, or null for empty/invalid values.
   *
   * @param {number|string|null|undefined} v - New value.
   */
  set value(v)
  {
    this.int_value = DeInputInt.Normalize_Value(v);

    if (this.rendered)
    {
      this.Update_Display();
    }
  }

  /**
   * Gets the current positive integer value, or null if unset.
   *
   * @returns {number|null} Current positive integer or null.
   */
  get value()
  {
    return this.int_value;
  }

  // attributes ===============================================================

  static observedAttributes =
  [
    "value"
  ];

  attributeChangedCallback(name, old_value, new_value)
  {
    if (name === "value" && old_value !== new_value)
    {
      this.value = new_value;
    }
  }

  // methods ==================================================================

  /**
   * Normalizes an input into a positive integer or null.
   *
   * @param {number|string|null|undefined} v - Raw value to normalize.
   * @returns {number|null} Positive integer or null.
   */
  static Normalize_Value(v)
  {
    if (v === null || v === undefined || v === "")
    {
      return null;
    }

    const num = typeof v === "number" ? v : Number(String(v).trim());
    if (!Number.isInteger(num) || num <= 0)
    {
      return null;
    }

    return num;
  }

  /**
   * Increments the current value (treating null as 0) by the specified positive integer step.
   *
   * @param {number} step - Positive integer amount to add.
   */
  Increment(step)
  {
    const delta = DeInputInt.Normalize_Value(step);
    if (delta === null) return;

    const base = this.int_value ?? 0;
    this.value = base + delta;
  }

  /**
   * Clears the current value to null.
   */
  Clear()
  {
    this.value = null;
  }

  // events ===================================================================

  /**
   * Handles clicks on any increment button (+1, +2, +5, +10, +20, +50).
   *
   * @param {MouseEvent} event - Button click event.
   */
  On_Click_Inc(event)
  {
    const step = parseInt(event.currentTarget.dataset.step, 10);
    this.Increment(step);
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }

  /**
   * Handles clicks on the Clear button.
   */
  On_Click_Clear()
  {
    if (this.int_value !== null)
    {
      this.Clear();
      this.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  // rendering ================================================================

  /**
   * Returns the component's HTML template string.
   *
   * @returns {string} HTML markup for the component.
   */
  Layout_HTML()
  {
    const step_buttons = INCREMENT_STEPS
      .map((step) => `<button cid="inc_${step}_btn" type="button" class="inc-btn" data-step="${step}">+${step}</button>`)
      .join("\n        ");

    return `
      <div cid="value_elem" class="value empty" aria-live="polite"></div>
      <div class="btns">
        ${step_buttons}
        <button cid="clear_btn" type="button" class="clear-btn" title="Clear value" aria-label="Clear value">Clear</button>
      </div>
    `;
  }

  /**
   * Updates the value display element to reflect `this.int_value`.
   */
  Update_Display()
  {
    if (!this.value_elem) return;

    if (this.int_value === null)
    {
      this.value_elem.textContent = "—";
      this.value_elem.classList.add("empty");
    }
    else
    {
      this.value_elem.textContent = String(this.int_value);
      this.value_elem.classList.remove("empty");
    }
  }

  /**
   * Renders the component DOM, binds `cid` shortcuts, and registers button handlers.
   */
  Render()
  {
    const html = this.Layout_HTML();
    const html_elements = Utils.To_Document(html, this);
    this.replaceChildren(html_elements);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    for (const step of INCREMENT_STEPS)
    {
      const btn_elem = this[`inc_${step}_btn`];
      if (btn_elem)
      {
        btn_elem.addEventListener("click", this.On_Click_Inc);
      }
    }
    this.clear_btn.addEventListener("click", this.On_Click_Clear);

    this.rendered = true;
    this.Update_Display();
  }
}

Utils.Register_Element(DeInputInt);
export default DeInputInt;
