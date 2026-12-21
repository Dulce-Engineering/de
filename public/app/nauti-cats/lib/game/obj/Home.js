/**
 * Represents the island home object that acts as a fluid obstacle and rescues colliding cats.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Utils`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Home"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} r - Cat rescue collision radius in `objs_canvas` pixels.
 * @property {number} obstacle_r - Solid circular obstacle radius registered with the fluid solver.
 * @property {HTMLImageElement|null} img - Island sprite image used for rendering.
 */
class Home
{
  /**
   * Initializes a Home island with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Home";
    this.x = 0;
    this.y = 0;
    this.r = 75;
    this.obstacle_r = 50;
    this.is_fluid_obstacle = true;
    this.img = null;
  }

  /**
   * Reports this home island's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." },
      { key: "x", value: this.x, type: "number", description: "Horizontal center position in canvas pixels." },
      { key: "y", value: this.y, type: "number", description: "Vertical center position in canvas pixels." },
      { key: "r", value: this.r, type: "number", description: "Cat rescue collision radius in canvas pixels." },
      { key: "obstacle_r", value: this.obstacle_r, type: "number", description: "Solid circular obstacle radius registered with the fluid solver." }
    ];

    return attrs;
  }

  /**
   * Registers this island as a solid circular obstacle in the fluid simulation.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   */
  Init(canvas)
  {
    if (!this.img && canvas?.home_img)
    {
      this.img = canvas.home_img;
    }

    const src_size = { x: canvas.objs_canvas_sw, y: canvas.objs_canvas_sh };
    const dst_size = { x: canvas.field.width, y: canvas.field.height };
    const pos = canvas.Scale_Pos(this, src_size, dst_size, false);
    const radius = this.obstacle_r * (dst_size.x / src_size.x);

    canvas.field.setCircleObstacle?.(pos.x, pos.y, radius);
  }

  /**
   * Checks for collisions with floating cats, removing rescued cats and incrementing the score.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    const objs = canvas.objs;

    for (let i = 0; i < objs.length; i++)
    {
      const obj = objs[i];
      if (obj?.class_name === "Cat")
      {
        const is_home = this.ctx.Utils.Is_Circle_Circle_Collision(this.x, this.y, this.r, obj.x, obj.y, obj.r);
        if (is_home)
        {
          objs[i] = null;
          canvas.score++;
        }
      }
    }
  }

  /**
   * Renders the island home image centered around local origin `(0, 0)`.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    ctx.drawImage(this.img, -70, -94);
  }

  /**
   * Renders a dashed selection highlight ring around the island rescue perimeter at local origin `(0, 0)`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Editor` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render_Selection_Highlight(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;

    ctx.save();
    ctx.strokeStyle = canvas.highlight_colour;
    ctx.lineWidth = 8;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, this.r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export default Home;
