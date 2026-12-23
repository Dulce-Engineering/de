import Utils from "../../../lib/Utils.js";

/**
 * DeTextSnake is a web component that renders text running and animating along
 * a configurable SVG curve path using `<textPath>` and SMIL `<animate>`.
 *
 * @customElement de-text-snake
 * @attribute {string} [start-offset="100%"] - Starting offset along the SVG path.
 * @attribute {string} [end-offset="0%"] - Ending offset along the SVG path.
 * @attribute {string} [anim-duration="10s"] - Animation duration (e.g. `"5s"`, `"10s"`).
 * @attribute {string} [anim-path] - SVG path `d` attribute string defining the curve.
 */
class DeTextSnake extends HTMLElement
{
  static tname = "de-text-snake";
  static DEFAULT_PATH = "M10,90 Q90,90 90,45 Q90,10 50,10 Q10,10 10,40 Q10,70 45,70 Q70,70 75,50";

  /**
   * Initializes the DeTextSnake custom element and binds `On_` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   */
  connectedCallback()
  {
    this.Render();
  }

  /**
   * Renders the SVG curve path and animated `<textPath>` containing this element's text.
   */
  Render()
  {
    const text = this.innerText.trim() || "No text provided!";
    const start_offset = Utils.Get_Attr_Def(this, "start-offset", "100%");
    const end_offset = Utils.Get_Attr_Def(this, "end-offset", "0%");
    const anim_duration = Utils.Get_Attr_Def(this, "anim-duration", "10s");
    const path = Utils.Get_Attr_Def(this, "anim-path", DeTextSnake.DEFAULT_PATH);
    const path_id = "path_" + crypto.randomUUID();

    const html = `
      <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path
          id="${path_id}"
          fill="none"
          stroke="red"
          d="${path}"
        />
        <text>
          <textPath href="#${path_id}">
            ${text}
            <animate
              attributeName="startOffset"
              values="${start_offset};${end_offset}"
              dur="${anim_duration}"
              fill="freeze"
            />
          </textPath>
        </text>
      </svg>
    `;

    this.innerHTML = html;
  }
}

Utils.Register_Element(DeTextSnake);
export default DeTextSnake;
