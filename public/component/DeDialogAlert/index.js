import Utils from "../../lib/Utils.js";

/**
 * DeDialogAlert is a custom HTML element that displays a modal alert dialog box
 * with optional header and body slots and an OK button.
 *
 * @customElement de-dialog-alert
 * @class DeDialogAlert
 * @extends HTMLElement
 * @slot header - Optional dialog header content.
 * @slot body - Optional dialog body/message content.
 * @attribute {string} [label-ok="OK"] - Custom label text for the OK button.
 * @property {HTMLDialogElement} dlg - Native `<dialog>` element (`cid="dlg"`).
 * @property {HTMLElement} main_elem - Dialog `<main>` body container (`cid="main_elem"`).
 * @property {HTMLButtonElement} ok_btn - OK action button (`cid="ok_btn"`).
 * @example
 * <de-dialog-alert label-ok="Accept">
 *   <h2 slot="header">Alert Title</h2>
 *   <p slot="body">Alert message content</p>
 * </de-dialog-alert>
 */
class DeDialogAlert extends HTMLElement
{
  /**
   * Custom element tag name registered with `customElements`.
   *
   * @type {string}
   */
  static tname = "de-dialog-alert";

  /**
   * Creates a new DeDialogAlert instance and binds all `On_` event handlers to `this`.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
  }

  /**
   * Lifecycle callback invoked when the element is inserted into the DOM.
   * Renders the dialog template and attaches event listeners.
   */
  connectedCallback()
  {
    this.Render();
  }

  // methods ======================================================================

  /**
   * Shows the alert dialog using its slotted body content.
   * Convenience alias for `Alert()` with no message argument.
   */
  Show()
  {
    this.Alert();
  }

  /**
   * Displays the modal alert dialog. If `msg` is provided, replaces the dialog's
   * `<main>` inner text with `msg` before opening; otherwise displays existing slot content.
   *
   * @param {string} [msg] - Optional message text to display in the dialog body.
   */
  Alert(msg)
  {
    if (msg)
    {
      this.main_elem.innerText = msg;
    }
    this.dlg.showModal();
  }

  // events =======================================================================

  /**
   * Handles clicks on the OK button by closing the modal dialog.
   */
  On_Click_OK_Btn()
  {
    this.dlg.close();
  }

  // rendering ====================================================================

  /**
   * Renders the `<dialog>` Light DOM template, projects `header` and `body` slots,
   * binds `cid` element shortcuts, applies the `label-ok` attribute if set, and
   * wires the OK button click handler.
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
          <button cid="ok_btn">OK</button>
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
  
    this.ok_btn.addEventListener("click", this.On_Click_OK_Btn);
  }
}

Utils.Register_Element(DeDialogAlert);
export default DeDialogAlert;