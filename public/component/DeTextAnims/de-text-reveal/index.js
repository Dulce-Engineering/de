import Utils from "../../../lib/Utils.js";

/**
 * DeTextReveal is a web component that reveals text left-to-right using an
 * animated cursor mask sweep whenever connected or updated via the `text` setter.
 *
 * @customElement de-text-reveal
 * @property {HTMLDivElement|null} mask_elem - Overlay mask element animated across the text.
 */
class DeTextReveal extends HTMLElement
{
  static tname = "de-text-reveal";

  /**
   * Initializes the DeTextReveal custom element and binds `On_` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.mask_elem = null;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   */
  connectedCallback()
  {
    this.Render();
  }

  /**
   * Gets the currently displayed text content.
   *
   * @returns {string} Current text content.
   */
  get text()
  {
    const res = this.innerText;

    return res;
  }

  /**
   * Updates the displayed text content and triggers a fresh reveal animation.
   *
   * @param {string} text_str - New text string to reveal.
   */
  set text(text_str)
  {
    this.innerText = text_str;
    this.Render_Mask();
  }

  /**
   * Handles completion of the mask reveal CSS animation by removing the `reveal` class.
   */
  On_Animation_End()
  {
    if (this.mask_elem)
    {
      this.mask_elem.classList.remove("reveal");
    }
  }

  /**
   * Creates and prepends the animated reveal mask element over this element's text.
   */
  Render_Mask()
  {
    if (this.mask_elem && this.mask_elem.parentNode === this)
    {
      this.mask_elem.remove();
    }

    this.mask_elem = document.createElement("div");
    this.mask_elem.classList.add("mask");
    this.mask_elem.classList.add("reveal");
    this.prepend(this.mask_elem);
  }

  /**
   * Attaches the `animationend` listener and triggers the initial reveal mask.
   */
  Render()
  {
    this.addEventListener("animationend", this.On_Animation_End);
    this.Render_Mask();
  }
}

Utils.Register_Element(DeTextReveal);
export default DeTextReveal;
