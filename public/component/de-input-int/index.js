/**
 * @file index.js — `DeInputInt` (`<de-input-int>`) reusable Web Component for entering
 * non-negative / positive integers via a native `<input type="number">` paired with quick
 * increment buttons (`+1`, `+2`, `+5`, `+10`, `+20`, `+50`) and a reset-to-`0` button.
 *
 * Accepts and returns `null` when empty/unset. Built from the `de-component-inline` template.
 *
 * @module component/de-input-int
 */

import Utils from "../../lib/Utils.js";

/**
 * Increment step values rendered as quick-add buttons.
 *
 * @type {number[]}
 */
const INCREMENT_STEPS = [1, 2, 5, 10, 20, 50];

/**
 * Keys blocked during `keydown` on the integer `<input>` to prevent negative signs,
 * decimals, and scientific notation.
 *
 * @type {string[]}
 */
const BLOCKED_KEYS = ["-", "+", ".", "e", "E"];

/**
 * `DeInputInt` is a custom Web Component for entering non-negative/positive integer values.
 * It renders a regular `<input type="number" min="0" step="1">` alongside quick-add buttons
 * (`+1`, `+2`, `+5`, `+10`, `+20`, `+50`) and a `Reset` button that sets the value to `0`.
 * The `.value` property accepts and returns `null` when empty.
 *
 * @customElement de-input-int
 * @extends HTMLElement
 * @attribute {string} [value] - Optional initial non-negative integer value (empty or invalid resolves to `null`).
 * @attribute {string} [placeholder] - Optional placeholder text forwarded to the inner `<input>`.
 * @attribute {string} [max] - Optional maximum non-negative integer value enforced on input and increments.
 * @property {number|null} value - Gets or sets the current non-negative integer value, or `null` when empty.
 * @property {boolean} rendered - Whether `Render()` has completed.
 * @property {number|null} int_value - Internal normalized integer value or `null`.
 * @property {HTMLInputElement} input_elem - Underlying `<input type="number">` element (`cid="input_elem"`).
 * @property {HTMLButtonElement} add_1_btn - `+1` increment button (`cid="add_1_btn"`).
 * @property {HTMLButtonElement} add_2_btn - `+2` increment button (`cid="add_2_btn"`).
 * @property {HTMLButtonElement} add_5_btn - `+5` increment button (`cid="add_5_btn"`).
 * @property {HTMLButtonElement} add_10_btn - `+10` increment button (`cid="add_10_btn"`).
 * @property {HTMLButtonElement} add_20_btn - `+20` increment button (`cid="add_20_btn"`).
 * @property {HTMLButtonElement} add_50_btn - `+50` increment button (`cid="add_50_btn"`).
 * @property {HTMLButtonElement} reset_btn - Reset-to-`0` button (`cid="reset_btn"`).
 * @fires Event#input - Dispatched (bubbling) when the value changes via buttons or typing.
 * @fires Event#change - Dispatched (bubbling) when the value changes via buttons or confirmed input.
 *
 * @example
 * <link rel="stylesheet" href="/component/de-input-int/style.css">
 * <de-input-int id="days_input" placeholder="Days"></de-input-int>
 *
 * @example
 * days_input.value = null; // empty
 * days_input.Add(5);       // 5
 * days_input.Reset();      // 0
 */
class DeInputInt extends HTMLElement
{
  /**
   * Custom element tag name registered via `Utils.Register_Element`.
   *
   * @type {string}
   */
  static tname = "de-input-int";

  /**
   * Observed HTML attributes reflected onto the component.
   *
   * @type {string[]}
   */
  static observedAttributes =
  [
    "value",
    "placeholder",
    "max"
  ];

  /**
   * Normalizes a raw input value into a non-negative integer (`>= 0`) or `null`.
   * Optionally clamps the normalized integer to `max_value` when provided.
   *
   * @param {number|string|null|undefined} v - Raw value to normalize.
   * @param {number|null} [max_value=null] - Optional non-negative integer upper bound.
   * @returns {number|null} Normalized non-negative integer, or `null` when empty/invalid.
   */
  static Normalize_Value(v, max_value = null)
  {
    let res = null;

    if (v !== null && v !== undefined)
    {
      const str = typeof v === "string" ? v.trim() : String(v);
      if (str !== "")
      {
        const num = typeof v === "number" ? v : Number(str);
        if (Number.isInteger(num) && num >= 0)
        {
          res = (Number.isInteger(max_value) && max_value >= 0)
            ? Math.min(num, max_value)
            : num;
        }
      }
    }

    return res;
  }

  /**
   * Builds the HTML markup for a single increment button.
   *
   * @param {number} step - Positive integer increment step.
   * @returns {string} Button HTML string.
   */
  static Step_Button_HTML(step)
  {
    const html = `<button cid="add_${step}_btn" type="button" class="int-add-btn" data-step="${step}">+${step}</button>`;
    return html;
  }

  /**
   * Initializes the `DeInputInt` instance, binds `On_*` event handlers, and sets default state.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.int_value = null;
    this.has_pending_value = false;
    this.pending_value = null;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Renders internal controls and attaches a `reset` listener to any enclosing `<form>`.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();

    if (this.input_elem?.form)
    {
      this.input_elem.form.addEventListener("reset", this.On_Form_Reset);
    }
  }

  // properties ===============================================================

  /**
   * Sets the current value to a non-negative integer (`>= 0`), or `null` when empty/invalid.
   *
   * @param {number|string|null|undefined} v - New integer value or `null`.
   */
  set value(v)
  {
    if (this.rendered)
    {
      this.int_value = DeInputInt.Normalize_Value(v, this.Get_Max());
      this.Sync_Input();
    }
    else
    {
      this.has_pending_value = true;
      this.pending_value = v;
      this.int_value = DeInputInt.Normalize_Value(v, this.Get_Max());
    }
  }

  /**
   * Gets the current non-negative integer value, or `null` when empty/unset.
   *
   * @returns {number|null} Current integer value or `null`.
   */
  get value()
  {
    let res = this.int_value;

    if (this.rendered && this.input_elem)
    {
      res = DeInputInt.Normalize_Value(this.input_elem.value, this.Get_Max());
      this.int_value = res;
    }

    return res;
  }

  // attributes ===============================================================

  /**
   * Handles changes to observed attributes (`value`, `placeholder`, `max`).
   *
   * @param {string} name - Attribute name.
   * @param {string|null} old_value - Previous attribute value.
   * @param {string|null} new_value - New attribute value.
   * @returns {void}
   */
  attributeChangedCallback(name, old_value, new_value)
  {
    if (old_value !== new_value)
    {
      if (name === "value")
      {
        this.value = new_value;
      }
      else if (name === "placeholder" && this.rendered)
      {
        this.Sync_Attributes();
      }
      else if (name === "max" && this.rendered)
      {
        this.Sync_Attributes();
        this.int_value = DeInputInt.Normalize_Value(this.int_value, this.Get_Max());
        this.Sync_Input();
      }
    }
  }

  // methods ==================================================================

  /**
   * Parses the optional `max` attribute into a non-negative integer or `null`.
   *
   * @returns {number|null} Maximum allowed integer or `null` if unconstrained.
   */
  Get_Max()
  {
    const raw = typeof this.getAttribute === "function" ? this.getAttribute("max") : null;
    const res = DeInputInt.Normalize_Value(raw, null);
    return res;
  }

  /**
   * Adds a positive integer `step` to the current value (treating `null` as `0`).
   *
   * @param {number} step - Positive integer amount to add.
   * @returns {number|null} Updated integer value.
   */
  Add(step)
  {
    const delta = DeInputInt.Normalize_Value(step, null);
    if (delta !== null && delta > 0)
    {
      const base = this.value ?? 0;
      this.value = base + delta;
    }

    return this.int_value;
  }

  /**
   * Resets the current value to `0`.
   *
   * @returns {number} Always returns `0`.
   */
  Reset()
  {
    this.value = 0;
    return this.int_value;
  }

  /**
   * Clears the current value to `null` (empty input).
   *
   * @returns {null} Always returns `null`.
   */
  Clear()
  {
    this.value = null;
    return this.int_value;
  }

  /**
   * Synchronizes `this.input_elem.value` with `this.int_value` (`""` for `null`).
   *
   * @returns {void}
   */
  Sync_Input()
  {
    if (this.input_elem)
    {
      this.input_elem.value = this.int_value === null ? "" : String(this.int_value);
    }
  }

  /**
   * Forwards `placeholder` and `max` host attributes onto `this.input_elem`.
   *
   * @returns {void}
   */
  Sync_Attributes()
  {
    if (this.input_elem && typeof this.getAttribute === "function")
    {
      const placeholder = this.getAttribute("placeholder");
      if (placeholder !== null)
      {
        this.input_elem.placeholder = placeholder;
      }
      else
      {
        this.input_elem.removeAttribute("placeholder");
      }

      const max_val = this.Get_Max();
      if (max_val !== null)
      {
        this.input_elem.max = String(max_val);
      }
      else
      {
        this.input_elem.removeAttribute("max");
      }
    }
  }

  /**
   * Dispatches bubbling `input` and `change` events when programmatic button interactions
   * modify the value.
   *
   * @returns {void}
   */
  Emit_Value_Events()
  {
    this.dispatchEvent(new Event("input", { bubbles: true }));
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // events ===================================================================

  /**
   * Blocks non-integer keys (`-`, `+`, `.`, `e`, `E`) inside the number input.
   *
   * @param {KeyboardEvent} event - Keydown event on `input_elem`.
   * @returns {void}
   */
  On_Keydown_Input(event)
  {
    if (event && BLOCKED_KEYS.includes(event.key))
    {
      event.preventDefault();
    }
  }

  /**
   * Synchronizes `this.int_value` as the user types in `input_elem`.
   *
   * @returns {void}
   */
  On_Input()
  {
    this.int_value = DeInputInt.Normalize_Value(this.input_elem.value, this.Get_Max());
  }

  /**
   * Normalizes and clamps `input_elem` when the user commits an edit.
   *
   * @returns {void}
   */
  On_Change()
  {
    this.int_value = DeInputInt.Normalize_Value(this.input_elem.value, this.Get_Max());
    this.Sync_Input();
  }

  /**
   * Handles clicks on any quick-add button (`+1`, `+2`, `+5`, `+10`, `+20`, `+50`).
   *
   * @param {MouseEvent} event - Button click event.
   * @returns {void}
   */
  On_Click_Add(event)
  {
    const prev = this.value;
    const step = parseInt(event.currentTarget.dataset.step, 10);
    this.Add(step);

    if (this.int_value !== prev)
    {
      this.Emit_Value_Events();
    }
  }

  /**
   * Handles clicks on the Reset button, setting the value to `0`.
   *
   * @returns {void}
   */
  On_Click_Reset()
  {
    const prev = this.value;
    this.Reset();

    if (this.int_value !== prev)
    {
      this.Emit_Value_Events();
    }
  }

  /**
   * Synchronizes internal value when an enclosing `<form>` is reset.
   *
   * @returns {void}
   */
  On_Form_Reset()
  {
    const attr_val = typeof this.getAttribute === "function" ? this.getAttribute("value") : null;
    this.int_value = DeInputInt.Normalize_Value(attr_val, this.Get_Max());
    this.Sync_Input();
  }

  // rendering ================================================================

  /**
   * Returns the component's inline HTML template string.
   *
   * @returns {string} HTML markup for `<de-input-int>`.
   */
  Layout_HTML()
  {
    const step_buttons = INCREMENT_STEPS.map(DeInputInt.Step_Button_HTML).join("\n        ");

    const html = `
      <input
        cid="input_elem"
        class="int-input"
        type="number"
        min="0"
        step="1"
        inputmode="numeric"
      >
      <div class="int-btns">
        ${step_buttons}
        <button cid="reset_btn" type="button" class="int-reset-btn" title="Reset to 0" aria-label="Reset to 0">Reset</button>
      </div>
    `;
    return html;
  }

  /**
   * Renders the inline template, binds `cid` shortcuts, applies attributes and pending
   * values, and attaches input and button listeners.
   *
   * @returns {void}
   */
  Render()
  {
    const html = this.Layout_HTML();
    const html_elements = Utils.To_Document(html, this);
    this.replaceChildren(html_elements);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.input_elem.addEventListener("keydown", this.On_Keydown_Input);
    this.input_elem.addEventListener("input", this.On_Input);
    this.input_elem.addEventListener("change", this.On_Change);

    for (const step of INCREMENT_STEPS)
    {
      const btn_elem = this[`add_${step}_btn`];
      if (btn_elem)
      {
        btn_elem.addEventListener("click", this.On_Click_Add);
      }
    }
    this.reset_btn.addEventListener("click", this.On_Click_Reset);

    this.rendered = true;
    this.Sync_Attributes();

    if (this.has_pending_value)
    {
      this.has_pending_value = false;
      this.value = this.pending_value;
    }
    else
    {
      this.Sync_Input();
    }
  }
}

Utils.Register_Element(DeInputInt);
export default DeInputInt;
