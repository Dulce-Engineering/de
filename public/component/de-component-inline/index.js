import Utils from "../../../../lib/Utils.js";

/**
 * DeComponent is a template Web Component using an inline `Layout_HTML()` template method.
 *
 * @customElement de-component
 * @attribute {string} [attribute-name] - Example observed attribute.
 * @property {HTMLElement} some_elem - Example child element bound via `cid`.
 */
class DeComponent extends HTMLElement
{
  static tname = "de-component";

  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
  }

  connectedCallback()
  {
    this.Render();
  }

  // properties ===============================================================

  set value(v)
  {
    if (this.rendered)
    {

    }
    else
    {
      this.pending_value = v;
    }
  }

  get value()
  {
  }

  // attributes ===============================================================

  static observedAttributes =
  [
    "attribute-name"
  ];
  attributeChangedCallback(name, old_value, new_value)
  {
  }

  // methods ==================================================================

  // events ===================================================================

  On_Click_Btn()
  {
  }

  // rendering ================================================================

  /**
   * Returns the component's HTML template string.
   *
   * @returns {string} HTML markup for the component.
   */
  Layout_HTML()
  {
    return `
      <div cid="some_elem">some html goes here</div>
    `;
  }

  Render()
  {
    const html = this.Layout_HTML();
    const html_elements = Utils.To_Document(html, this);
    this.replaceChildren(html_elements);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.some_elem.addEventListener("click", this.On_Click_Btn);

    this.rendered = true;
    if (this.pending_value)
    {
      this.value = this.pending_value;
    }
  }
}

Utils.Register_Element(DeComponent);
export default DeComponent;
