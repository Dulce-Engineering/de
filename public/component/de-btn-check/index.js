/**
 * @file index.js — `DeBtnCheck` (`<de-btn-check>`) reusable toggleable check-button
 * Web Component that renders an accessible icon button switching between unchecked and
 * checked SVG states.
 *
 * Built from the `de-component-inline` template.
 *
 * @module component/de-btn-check
 */

import Utils from "../../lib/Utils.js";

const DEFAULT_SRC_UNCHECKED = "/images/checkbox-unchecked.svg";
const DEFAULT_SRC_CHECKED = "/images/checkbox-checked.svg";
const DEFAULT_LABEL_UNCHECKED = "Complete";
const DEFAULT_LABEL_CHECKED = "Mark incomplete";

/**
 * `DeBtnCheck` is a reusable toggleable icon check-button Web Component.
 * It wraps a `<button type="button" class="check-btn img">` with an `<img>` icon
 * that toggles between unchecked and checked SVG states, updates `title`, `alt`,
 * `aria-pressed`, and the host `.checked` class, and dispatches a bubbling `change`
 * `CustomEvent` when clicked.
 *
 * @customElement de-btn-check
 * @extends HTMLElement
 * @attribute {boolean} [checked] - When present, initializes/sets the button in the checked state.
 * @attribute {boolean} [disabled] - When present, disables clicking the button.
 * @attribute {string} [label] - Optional static visible text label rendered inside the button before the check icon.
 * @attribute {boolean} [show-label] - When present (and no static `label` is set), displays `label-unchecked` / `label-checked` as a dynamic visible label that switches with checked state.
 * @attribute {boolean} [close-menu] - When present, closes any enclosing compact `<de-toolbar-menu>` popover on click (otherwise the popover stays open).
 * @attribute {string} [event-id] - Optional CustomEvent name also dispatched on toggle (in addition to `change`), carrying `{ checked, value, data }` where `data` inherits an enclosing `<de-toolbar-menu>`'s `event_data`.
 * @attribute {string} [label-unchecked="Complete"] - Tooltip `title`, icon `alt`, and dynamic label (when `show-label` is enabled) while unchecked.
 * @attribute {string} [label-checked="Mark incomplete"] - Tooltip `title`, icon `alt`, and dynamic label (when `show-label` is enabled) while checked.
 * @attribute {string} [src-unchecked="/images/checkbox-unchecked.svg"] - Icon URL when unchecked.
 * @attribute {string} [src-checked="/images/checkbox-checked.svg"] - Icon URL when checked.
 * @property {boolean} checked - Gets or sets the boolean checked state.
 * @property {boolean} value - Alias for `checked` for consistent component data binding.
 * @property {boolean} disabled - Gets or sets the disabled state.
 * @property {string} label - Gets or sets the optional static visible label rendered before the check icon.
 * @property {boolean} show_label - Gets or sets whether state-specific `label-unchecked`/`label-checked` text is visibly rendered.
 * @property {boolean} close_menu - Gets or sets whether clicking closes an enclosing compact `<de-toolbar-menu>` popover.
 * @property {boolean} rendered - Whether `Render()` has completed.
 * @property {HTMLButtonElement} btn_elem - Inner `<button>` element (`cid="btn_elem"`).
 * @property {HTMLSpanElement} label_elem - Optional text label span (`cid="label_elem"`).
 * @property {HTMLImageElement} img_elem - Inner `<img>` icon element (`cid="img_elem"`).
 * @fires CustomEvent#change - Dispatched (bubbling, composed) when toggled via user click; `event.detail` is `{ checked, value }`.
 * @fires CustomEvent#<event-id> - Dispatched (bubbling, composed) when `event-id` is set (and differs from `"change"`); `event.detail` is `{ checked, value, data }`.
 *
 * @example
 * <link rel="stylesheet" href="/component/de-btn-check/style.css">
 * <de-btn-check id="done_btn" label-unchecked="Complete" label-checked="Mark incomplete"></de-btn-check>
 *
 * @example
 * done_btn.addEventListener("change", (e) => {
 *   console.log("Checked:", e.detail.checked);
 * });
 * done_btn.checked = true;
 */
class DeBtnCheck extends HTMLElement
{
  /**
   * Custom element tag name registered via `Utils.Register_Element`.
   *
   * @type {string}
   */
  static tname = "de-btn-check";

  /**
   * Observed HTML attributes reflected onto the component.
   *
   * @type {string[]}
   */
  static observedAttributes =
  [
    "checked",
    "disabled",
    "label",
    "show-label",
    "close-menu",
    "label-unchecked",
    "label-checked",
    "src-unchecked",
    "src-checked"
  ];

  /**
   * Initializes the `DeBtnCheck` instance, binds `On_*` event handlers, and sets default state.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.is_checked = false;
    this.is_disabled = false;
    this.is_show_label = false;
    this.is_close_menu = false;
    this.label_text = "";
    this.has_pending_label = false;
    this.has_pending_value = false;
    this.pending_value = false;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Renders once per element instance; when moved into or out of a compact
   * `<de-toolbar-menu>` popover, refreshes display state without rebuilding DOM.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    if (!this.rendered)
    {
      this.Render();
    }
    else
    {
      this.Update_Display();
    }
  }

  // properties ===============================================================

  /**
   * Sets the checked state (`true` or `false`) and refreshes the button visuals.
   *
   * @param {boolean} v - Desired checked state.
   */
  set checked(v)
  {
    const next = Boolean(v);
    this.is_checked = next;

    if (this.rendered)
    {
      this.Update_Display();
    }
    else
    {
      this.has_pending_value = true;
      this.pending_value = next;
    }
  }

  /**
   * Gets the current boolean checked state.
   *
   * @returns {boolean} `true` when checked, otherwise `false`.
   */
  get checked()
  {
    return this.is_checked;
  }

  /**
   * Alias setter for `checked` supporting standard `.value` binding.
   *
   * @param {boolean} v - Desired checked state.
   */
  set value(v)
  {
    this.checked = v;
  }

  /**
   * Alias getter for `checked` supporting standard `.value` binding.
   *
   * @returns {boolean} `true` when checked, otherwise `false`.
   */
  get value()
  {
    return this.is_checked;
  }

  /**
   * Sets the disabled state and updates the inner button element.
   *
   * @param {boolean} v - Whether the button is disabled.
   */
  set disabled(v)
  {
    this.is_disabled = Boolean(v);
    if (this.rendered)
    {
      this.Update_Display();
    }
  }

  /**
   * Gets the current disabled state.
   *
   * @returns {boolean} `true` when disabled, otherwise `false`.
   */
  get disabled()
  {
    return this.is_disabled;
  }

  /**
   * Sets the optional visible label text rendered before the check icon.
   *
   * @param {string|null|undefined} v - Label text (empty/null hides the label).
   */
  set label(v)
  {
    this.label_text = v ? String(v) : "";
    this.has_pending_label = true;
    if (this.rendered)
    {
      this.Update_Display();
    }
  }

  /**
   * Gets the current visible label text.
   *
   * @returns {string} Current label text, or `""` if none is set.
   */
  get label()
  {
    const res = this.has_pending_label
      ? this.label_text
      : this.Get_Attr("label", "");
    return res;
  }

  /**
   * Sets whether dynamic state-specific labels (`label-unchecked` / `label-checked`)
   * are displayed visibly when no static `label` is configured.
   *
   * @param {boolean} v - Whether to display state labels.
   */
  set show_label(v)
  {
    this.is_show_label = Boolean(v);
    if (this.rendered)
    {
      this.Update_Display();
    }
  }

  /**
   * Gets whether dynamic state-specific visible labels are enabled.
   *
   * @returns {boolean} `true` when dynamic state labels are shown.
   */
  get show_label()
  {
    return this.is_show_label;
  }

  /**
   * Sets whether clicking closes an enclosing compact `<de-toolbar-menu>` popover.
   *
   * @param {boolean} v - Whether to close the parent popover on click.
   */
  set close_menu(v)
  {
    this.is_close_menu = Boolean(v);
  }

  /**
   * Gets whether clicking closes an enclosing compact `<de-toolbar-menu>` popover.
   *
   * @returns {boolean} `true` when parent popover closes on click.
   */
  get close_menu()
  {
    return this.is_close_menu;
  }

  // attributes ===============================================================

  /**
   * Handles changes to observed attributes.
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
      if (name === "checked")
      {
        this.checked = new_value !== null && new_value !== "false";
      }
      else if (name === "disabled")
      {
        this.disabled = new_value !== null && new_value !== "false";
      }
      else if (name === "label")
      {
        this.label = new_value;
      }
      else if (name === "show-label")
      {
        this.show_label = new_value !== null && new_value !== "false";
      }
      else if (name === "close-menu")
      {
        this.close_menu = new_value !== null && new_value !== "false";
      }
      else if (this.rendered)
      {
        this.Update_Display();
      }
    }
  }

  // methods ==================================================================

  /**
   * Reads a string attribute with a default fallback when unset or blank.
   *
   * @param {string} attr_name - Host attribute name.
   * @param {string} fallback - Default value when attribute is absent.
   * @returns {string} Attribute value or fallback.
   */
  Get_Attr(attr_name, fallback)
  {
    let res = fallback;
    if (typeof this.getAttribute === "function")
    {
      const raw = this.getAttribute(attr_name);
      if (raw !== null && raw !== "")
      {
        res = raw;
      }
    }
    return res;
  }

  /**
   * Toggles the checked state and returns the resulting boolean value.
   *
   * @returns {boolean} New checked state after toggling.
   */
  Toggle()
  {
    this.checked = !this.is_checked;
    return this.is_checked;
  }

  /**
   * Synchronizes host classes, optional label visibility, button `title`/`aria-pressed`/`disabled`,
   * and icon `src`/`alt` with the current `checked`, `disabled`, and `label` state.
   *
   * @returns {void}
   */
  Update_Display()
  {
    const checked = this.is_checked;
    const tooltip = checked
      ? this.Get_Attr("label-checked", DEFAULT_LABEL_CHECKED)
      : this.Get_Attr("label-unchecked", DEFAULT_LABEL_UNCHECKED);
    const src = checked
      ? this.Get_Attr("src-checked", DEFAULT_SRC_CHECKED)
      : this.Get_Attr("src-unchecked", DEFAULT_SRC_UNCHECKED);

    const static_label = this.label;
    const in_compact_menu = typeof this.closest === "function"
      && Boolean(this.closest("de-toolbar-menu[compact] dialog[popover]"));
    const visible_label = static_label.length > 0
      ? static_label
      : ((this.is_show_label || in_compact_menu) ? tooltip : "");
    const has_label = visible_label.length > 0;

    if (typeof this.classList?.toggle === "function")
    {
      this.classList.toggle("checked", checked);
      this.classList.toggle("disabled", this.is_disabled);
    }

    if (this.btn_elem)
    {
      this.btn_elem.title = tooltip;
      this.btn_elem.disabled = this.is_disabled;
      this.btn_elem.setAttribute("aria-pressed", String(checked));
      if (typeof this.btn_elem.classList?.toggle === "function")
      {
        this.btn_elem.classList.toggle("has-label", has_label);
        this.btn_elem.classList.toggle("img", !has_label);
      }
    }

    if (this.label_elem)
    {
      this.label_elem.textContent = visible_label;
      this.label_elem.hidden = !has_label;
    }

    if (this.img_elem)
    {
      this.img_elem.src = src;
      this.img_elem.alt = has_label ? "" : tooltip;
    }
  }

  // events ===================================================================

  /**
   * Handles clicks on `btn_elem`, toggling the checked state and dispatching a
   * bubbling `change` event (and an optional `<event-id>` custom event carrying
   * any enclosing `<de-toolbar-menu>`'s `event_data`). Leaves any enclosing
   * compact toolbar popover open by default unless `close-menu` is enabled.
   *
   * @param {MouseEvent} [e] - Click event.
   * @returns {void}
   */
  On_Click_Btn(e)
  {
    e?.stopPropagation?.();
    if (!this.is_disabled)
    {
      this.Toggle();

      const parent_menu = typeof this.closest === "function"
        ? this.closest("de-toolbar-menu")
        : null;
      if (this.is_close_menu && parent_menu && typeof parent_menu.Close === "function")
      {
        parent_menu.Close();
      }

      this.dispatchEvent(new CustomEvent("change", {
        detail: { checked: this.is_checked, value: this.is_checked },
        bubbles: true,
        composed: true
      }));

      const event_id = this.Get_Attr("event-id", "");
      if (event_id && event_id !== "change")
      {
        const data = parent_menu ? parent_menu.event_data : null;
        this.dispatchEvent(new CustomEvent(event_id, {
          detail: { checked: this.is_checked, value: this.is_checked, data },
          bubbles: true,
          composed: true
        }));
      }
    }
  }

  // rendering ================================================================

  /**
   * Returns the component's inline HTML template string.
   *
   * @returns {string} HTML markup for `<de-btn-check>`.
   */
  Layout_HTML()
  {
    const tooltip = this.Get_Attr("label-unchecked", DEFAULT_LABEL_UNCHECKED);
    const src = this.Get_Attr("src-unchecked", DEFAULT_SRC_UNCHECKED);

    const html = `
      <button cid="btn_elem" class="check-btn img" type="button" title="${tooltip}" aria-pressed="false">
        <span cid="label_elem" class="check-btn-label" hidden></span>
        <img cid="img_elem" src="${src}" alt="${tooltip}">
      </button>
    `;
    return html;
  }

  /**
   * Renders the inline template, binds `cid` shortcuts, applies initial attributes and
   * pending checked state, and registers the click listener.
   *
   * @returns {void}
   */
  Render()
  {
    const html = this.Layout_HTML();
    const html_elements = Utils.To_Document(html, this);
    this.replaceChildren(html_elements);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.btn_elem.addEventListener("click", this.On_Click_Btn);

    if (typeof this.hasAttribute === "function")
    {
      if (!this.has_pending_value && this.hasAttribute("checked"))
      {
        this.is_checked = this.getAttribute("checked") !== "false";
      }
      if (this.hasAttribute("disabled"))
      {
        this.is_disabled = this.getAttribute("disabled") !== "false";
      }
      if (this.hasAttribute("show-label"))
      {
        this.is_show_label = this.getAttribute("show-label") !== "false";
      }
      if (this.hasAttribute("close-menu"))
      {
        this.is_close_menu = this.getAttribute("close-menu") !== "false";
      }
    }

    this.rendered = true;
    if (this.has_pending_value)
    {
      this.has_pending_value = false;
      this.is_checked = this.pending_value;
    }

    this.Update_Display();
  }
}

Utils.Register_Element(DeBtnCheck);
export default DeBtnCheck;
