import Utils from "../../lib/Utils.js";

/**
 * DeDialogForm is a custom HTML element that renders a modal `<dialog>` containing
 * a `<form method="dialog">` with automatic two-way object-to-input binding by `name`
 * attribute via `Utils.From_Obj_To_Elements` and `Utils.From_Elements_To_Obj`.
 * Supports both event-driven (`Show_Modal`) and Promise-based (`Show_Async`) usage.
 *
 * @customElement de-dialog-form
 * @class DeDialogForm
 * @extends HTMLElement
 * @slot header - Optional dialog header content.
 * @slot fields - Form field elements containing inputs with `name` attributes.
 * @slot footer - Optional extra footer content rendered before the action buttons.
 * @attribute {string} [label-ok="OK"] - Custom text label for the OK button.
 * @attribute {string} [label-cancel="Cancel"] - Custom text label for the Cancel button.
 * @attribute {string} [label-clr="Clear"] - Custom text label for the Clear button.
 * @attribute {boolean} [hide-clr] - When present, hides the Clear (`type="reset"`) button.
 * @attribute {boolean} [hide-cancel] - When present, hides the Cancel button.
 * @property {Object|null} value - Gets or sets the form data object bound to named elements inside `main_elem`.
 * @property {Object|null} obj - Backing object reference passed to `set value(obj)`.
 * @property {HTMLDialogElement} dlg - Native `<dialog>` element (`cid="dlg"`).
 * @property {HTMLElement} main_elem - Form `<main>` container holding projected field elements (`cid="main_elem"`).
 * @property {HTMLButtonElement} ok_btn - Submit/OK button (`cid="ok_btn"`).
 * @property {HTMLButtonElement} clr_btn - Reset/Clear button (`cid="clr_btn"`).
 * @property {HTMLButtonElement} cancel_btn - Cancel button (`cid="cancel_btn"`).
 * @property {Function|null} resolve - Active promise resolver when opened via `Show_Async()`.
 * @property {Function|null} reject - Active promise rejecter when opened via `Show_Async()`.
 * @fires Event#ok - Dispatched when OK is clicked while opened in non-async mode (`this.resolve` is falsy).
 * @example
 * <de-dialog-form label-ok="Submit" label-cancel="Close">
 *   <div slot="header">Form Title</div>
 *   <div slot="fields">
 *     <input name="name" type="text" placeholder="Name">
 *     <input name="email" type="email" placeholder="Email">
 *   </div>
 * </de-dialog-form>
 */
class DeDialogForm extends HTMLElement
{
  /**
   * Custom element tag name registered with `customElements`.
   *
   * @type {string}
   */
  static tname = "de-dialog-form";

  /**
   * Creates a new DeDialogForm instance and binds all `On_` event handlers to `this`.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
  }

  /**
   * Lifecycle callback invoked when the element is inserted into the DOM.
   * Renders the dialog and form markup and attaches button event listeners.
   */
  connectedCallback()
  {
    this.Render();
  }

  // properties ====================================================================

  /**
   * Populates all named form controls inside `this.main_elem` from `obj`
   * using `Utils.From_Obj_To_Elements()`.
   *
   * @param {Object|null|undefined} obj - Source data object whose keys match input `name` attributes.
   */
  set value(obj)
  {
    this.obj = obj;
    Utils.From_Obj_To_Elements(this.obj, this.main_elem);
  }

  /**
   * Collects current values from all named form controls inside `this.main_elem`
   * into `this.obj` using `Utils.From_Elements_To_Obj()`.
   *
   * @returns {Object} Updated form data object.
   */
  get value()
  {
    const obj = Utils.From_Elements_To_Obj(this.obj, this.main_elem);
    return obj;
  }

  // events ========================================================================

  /**
   * Handles keydown events by triggering a click on the OK button when Enter (`keyCode === 13`) is pressed.
   *
   * @param {KeyboardEvent} event - Keyboard event object.
   */
  On_KeyDown(event)
  {
    if (event.keyCode == 13)
    {
      event.preventDefault();
      this.ok_btn.click();
    }
  }

  /**
   * Handles clicks on the Cancel button by resolving any active `Show_Async()` promise with `null`.
   */
  On_Click_Cancel_Btn()
  {
    if (this.resolve)
    {
      this.resolve(null);
    }
  }

  /**
   * Handles clicks on the OK button. Resolves the active `Show_Async()` promise with
   * `this.value` if present; otherwise dispatches an `"ok"` `Event`.
   */
  On_Click_OK_Btn()
  {
    if (this.resolve)
    {
      this.resolve(this.value);
    }
    else
    {
      const event = new Event("ok");
      this.dispatchEvent(event);
    }
  }

  // public methods ================================================================

  /**
   * Closes the modal dialog and removes the `"hydrated"` CSS class.
   */
  Close()
  {
    this.dlg.close();
    this.classList.remove("hydrated");
  }

  /**
   * Opens the modal dialog in event-driven mode (clears any prior promise resolvers),
   * adds the `"hydrated"` class, and populates fields from `value`.
   *
   * @param {Object|null} [value] - Optional initial form data object.
   */
  Show_Modal(value)
  {
    this.classList.add("hydrated");
    this.resolve = null;
    this.reject = null;
    this.value = value;
    this.dlg.showModal();
  }

  /**
   * Opens the modal dialog asynchronously, populating fields from `value` and returning
   * a Promise that resolves with the updated form object on OK or `null` on Cancel.
   *
   * @param {Object|null} [value] - Optional initial form data object.
   * @returns {Promise<Object|null>} Resolves to the form data object on OK or `null` on Cancel.
   */
  Show_Async(value)
  {
    this.classList.add("hydrated");
    this.value = value;

    const promise = new Promise((resolve, reject) =>
    {
      this.resolve = resolve;
      this.reject = reject;
    });
    this.dlg.showModal();

    return promise;
  }

  // rendering =====================================================================

  /**
   * Returns the inner `<form method="dialog">` HTML markup with `header`, `fields`,
   * and `footer` slots and OK / Clear / Cancel buttons.
   *
   * @returns {string} HTML string for the form inside `<dialog>`.
   */
  HTML_Form()
  {
    const html = `
      <form method="dialog">
        <header>
          <slot name="header"></slot>
        </header>
        <main cid="main_elem">
          <slot name="fields"></slot>
        </main>
        <footer>
          <slot name="footer"></slot>
          <button cid="ok_btn" type="submit"><span class="text">OK</span></button>
          <button cid="clr_btn" type="reset"><span class="text">Clear</span></button>
          <button cid="cancel_btn" type="submit"><span class="text">Cancel</span></button>
        </footer>
      </form>
    `;
    return html;
  }

  /**
   * Renders the `<dialog>` Light DOM template, projects named slots, binds `cid` shortcuts,
   * applies `label-ok`, `label-cancel`, `label-clr`, `hide-clr`, and `hide-cancel` attributes,
   * and wires OK and Cancel button click listeners.
   */
  Render()
  {
    const html = `
      <dialog cid="dlg">
        ${this.HTML_Form()}
      </dialog>
    `;
    //const elems = Utils.To_Document(html, this);
    const elems = Utils.toDocument(html, this);
    this.replaceChildren(elems);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    if (this.hasAttribute("label-ok"))
    {
      this.ok_btn.textContent = this.getAttribute("label-ok");
    }
    if (this.hasAttribute("label-cancel"))
    {
      this.cancel_btn.textContent = this.getAttribute("label-cancel");
    }
    if (this.hasAttribute("label-clr"))
    {
      this.clr_btn.textContent = this.getAttribute("label-clr");
    }
    if (this.hasAttribute("hide-clr"))
    {
      this.clr_btn.hidden = true;
    }
    if (this.hasAttribute("hide-cancel"))
    {
      this.cancel_btn.hidden = true;
    }

    //this.addEventListener("keydown", this.On_KeyDown);
    this.ok_btn.addEventListener("click", this.On_Click_OK_Btn);
    this.cancel_btn.addEventListener("click", this.On_Click_Cancel_Btn);
  }
}

Utils.Register_Element(DeDialogForm);
export default DeDialogForm;