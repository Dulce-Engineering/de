import Utils from "../../lib/Utils.js";

/**
 * DeDialogConfirm is a custom HTML element that displays an asynchronous modal
 * confirmation dialog with OK and Cancel buttons returning a `Promise<boolean>`.
 *
 * @customElement de-dialog-confirm
 * @class DeDialogConfirm
 * @extends HTMLElement
 * @slot header - Optional dialog header content.
 * @slot body - Optional dialog body/message content.
 * @slot footer - Optional extra footer content rendered before the action buttons.
 * @slot label-ok - Optional slot placeholder inside the OK button (overwritten by `label-ok` attribute or default `"OK"`).
 * @slot label-cancel - Optional slot placeholder inside the Cancel button (overwritten by `label-cancel` attribute or default `"Cancel"`).
 * @attribute {string} [label-ok="OK"] - Custom text label for the OK button.
 * @attribute {string} [label-cancel="Cancel"] - Custom text label for the Cancel button.
 * @property {HTMLDialogElement} dlg - Native `<dialog>` element (`cid="dlg"`).
 * @property {HTMLElement} main_elem - Dialog `<main>` body container (`cid="main_elem"`).
 * @property {HTMLButtonElement} ok_btn - Confirmation OK button (`cid="ok_btn"`).
 * @property {HTMLButtonElement} cancel_btn - Cancellation button (`cid="cancel_btn"`).
 * @property {Function|undefined} resolve - Active promise resolver set by `Confirm()`.
 * @property {Function|undefined} reject - Active promise rejecter set by `Confirm()`.
 * @example
 * <de-dialog-confirm id="confirm_dlg" label-ok="Delete" label-cancel="Keep">
 *   <h2 slot="header">Confirm Action</h2>
 *   <p slot="body">Are you sure you want to proceed?</p>
 * </de-dialog-confirm>
 */
class DeDialogConfirm extends HTMLElement
{
  /**
   * Custom element tag name registered with `customElements`.
   *
   * @type {string}
   */
  static tname = "de-dialog-confirm";

  /**
   * Creates a new DeDialogConfirm instance and binds all `On_` event handlers to `this`.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
  }

  /**
   * Lifecycle callback invoked when the element is inserted into the DOM.
   * Renders the dialog markup and attaches button event listeners.
   */
  connectedCallback()
  {
    this.Render();
  }
  
  /**
   * Checks whether `inputString` contains at least one printable character
   * (printable ASCII or common emoji/Unicode ranges).
   *
   * @param {string} inputString - String to inspect.
   * @returns {boolean} True if a printable character is found, false otherwise.
   */
  Has_Text(inputString) 
  {
    if (typeof inputString !== 'string') {
      return false;
    }
  
    if (inputString.length === 0) {
      return false;
    }
  
    for (let i = 0; i < inputString.length; i++) {
      const charCode = inputString.charCodeAt(i);
  
      // Check for printable ASCII characters (32-126)
      if (charCode >= 32 && charCode <= 126) {
        return true;
      }
  
      // Check for common emoji ranges (this is not exhaustive but covers a lot)
      if (
        (charCode >= 0x1F300 && charCode <= 0x1F64F) || // Misc Symbols and Pictographs
        (charCode >= 0x1F680 && charCode <= 0x1F6FF) || // Transport and Map Symbols
        (charCode >= 0x1F900 && charCode <= 0x1F9FF) || // Supplemental Symbols and Pictographs
        (charCode >= 0x2600 && charCode <= 0x27BF) || // Dingbats
        (charCode >= 0x1F600 && charCode <= 0x1F64F) //Emoticons
      ) {
        return true;
      }
  
      // check for other unicode printable characters.
      if(charCode > 255){
        // This is a very rough approach, and will not cover all printable unicode.
        // it is intended to catch a large amount of non-ascii printable characters.
        // a more robust method would require a large lookup table.
        if (!isControlCharacter(charCode)){
            return true;
        }
      }
    }
  
    return false;
  }

  /**
   * Opens the confirmation modal dialog and returns a Promise that resolves to
   * `true` when the user clicks OK or `false` when the user clicks Cancel.
   * If `msg` is provided, sets `this.main_elem.innerText` before opening.
   *
   * @param {string} [msg] - Optional confirmation message text to display.
   * @returns {Promise<boolean>} Resolves to `true` on OK or `false` on Cancel.
   */
  Confirm(msg)
  {
    if (msg)
    {
      this.main_elem.innerText = msg;
    }

    this.dlg.showModal();

    const promise = new Promise((resolve, reject) =>
    {
      this.resolve = resolve;
      this.reject = reject;
    });

    return promise;
  }

  /**
   * Handles clicks on the Cancel button by closing the dialog and resolving
   * the active `Confirm()` promise with `false`.
   */
  On_Click_Cancel_Btn()
  {
    this.dlg.close();
    this.resolve(false);
  }

  /**
   * Handles clicks on the OK button by closing the dialog and resolving
   * the active `Confirm()` promise with `true`.
   */
  On_Click_OK_Btn()
  {
    this.dlg.close();
    this.resolve(true);
  }

  /**
   * Renders the `<dialog>` Light DOM template, projects named slots, binds `cid`
   * shortcuts, applies `label-ok` / `label-cancel` attributes (defaulting to `"OK"`
   * and `"Cancel"`), and attaches click listeners.
   */
  Render()
  {
    const html = `
      <dialog cid="dlg">
        <header>
          <slot name="header"></slot>
        </header>
        <main cid="main_elem">
          <slot name="body"></slot>
        </main>
        <footer>
          <slot name="footer"></slot>
          <button cid="ok_btn">
            <slot name="label-ok"></slot>
          </button>
          <button cid="cancel_btn">
            <slot name="label-cancel"></slot>
          </button>
        </footer>
      </dialog>
    `;
    const elems = Utils.toDocument(html, this);
    this.replaceChildren(elems);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    if (this.hasAttribute("label-ok"))
    {
      this.ok_btn.textContent = this.getAttribute("label-ok");
    }
    else
    {
      this.ok_btn.textContent = "OK";
    }

    if (this.hasAttribute("label-cancel"))
    {
      this.cancel_btn.textContent = this.getAttribute("label-cancel");
    }
    else
    {
      this.cancel_btn.textContent = "Cancel";
    }
  
    this.ok_btn.addEventListener("click", this.On_Click_OK_Btn);
    this.cancel_btn.addEventListener("click", this.On_Click_Cancel_Btn);
  }
}

Utils.Register_Element(DeDialogConfirm);
export default DeDialogConfirm;