/**
 * Represents a floating cat game object driven by the `Physics` system.
 * Declares `mass`, velocity, radius, and hydrodynamic drag parameters so `Physics.Step`
 * automatically handles fluid drag, two-way momentum transfer, border bounce, and collisions.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Utils`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Cat"`).
 * @property {number} x - Horizontal position in `objs_canvas` coordinates.
 * @property {number} y - Vertical position in `objs_canvas` coordinates.
 * @property {number} vx - Current horizontal velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} vy - Current vertical velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} r - Collision and border radius in `objs_canvas` pixels.
 * @property {number} mass - Inertial mass governing fluid drag response, wake momentum, and collisions.
 * @property {number} linear_drag - Linear hydrodynamic drag coefficient per frame.
 * @property {number} quad_drag - Quadratic hydrodynamic drag coefficient per frame.
 * @property {number} bounce_restitution - Velocity retention factor (0..1) on border and obstacle rebounds.
 * @property {number} fluid_coupling - Multiplier converting lost momentum into fluid velocity impulse.
 * @property {number} wake_density_scale - Multiplier converting lost momentum into wake dye density.
 * @property {number} max_wake_density - Maximum wake dye density stamped per cell.
 * @property {number} wake_radius - Wake brush radius in fluid grid cells.
 * @property {number} wake_threshold - Minimum lost momentum per frame required to disturb the fluid.
 * @property {HTMLImageElement|null} img - Directional sprite sheet image used for rendering.
 */
class Cat
{
  /**
   * Initializes a Cat with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Cat";
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.r = 8;
    this.mass = 1;
    this.linear_drag = 0.08;
    this.quad_drag = 0.0018;
    this.bounce_restitution = 0.65;
    this.fluid_coupling = 6;
    this.wake_density_scale = 20;
    this.max_wake_density = 120;
    this.wake_radius = 1;
    this.wake_threshold = 0.15;
    this.img = null;
  }

  /**
   * Reports this cat's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." },
      { key: "x", value: this.x, type: "number", description: "Horizontal position in canvas pixels." },
      { key: "y", value: this.y, type: "number", description: "Vertical position in canvas pixels." },
      { key: "vx", value: this.vx, type: "number", description: "Horizontal velocity in canvas pixels per 60 FPS frame." },
      { key: "vy", value: this.vy, type: "number", description: "Vertical velocity in canvas pixels per 60 FPS frame." },
      { key: "r", value: this.r, type: "number", description: "Collision and border radius in canvas pixels." },
      { key: "mass", value: this.mass, type: "number", description: "Inertial mass governing fluid drag response, wake momentum, and collisions." },
      { key: "linear_drag", value: this.linear_drag, type: "number", description: "Linear hydrodynamic drag coefficient per frame." },
      { key: "quad_drag", value: this.quad_drag, type: "number", description: "Quadratic hydrodynamic drag coefficient at high launch speeds." },
      { key: "bounce_restitution", value: this.bounce_restitution, type: "number", description: "Velocity retention factor (0 to 1) on border and obstacle rebounds." },
      { key: "fluid_coupling", value: this.fluid_coupling, type: "number", description: "Multiplier converting lost momentum into fluid velocity impulse." },
      { key: "wake_density_scale", value: this.wake_density_scale, type: "number", description: "Multiplier converting lost momentum into visible wake dye." },
      { key: "max_wake_density", value: this.max_wake_density, type: "number", description: "Maximum wake dye density stamped per fluid cell." },
      { key: "wake_radius", value: this.wake_radius, type: "number", description: "Wake brush radius in fluid grid cells." },
      { key: "wake_threshold", value: this.wake_threshold, type: "number", description: "Minimum lost momentum per frame required to disturb the fluid." }
    ];

    return attrs;
  }

  /**
   * Binds the default cat sprite sheet from `canvas.cat_img` if no custom image is set.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   */
  Init(canvas)
  {
    if (!this.img && canvas?.cat_img)
    {
      this.img = canvas.cat_img;
    }
  }

  /**
   * Renders the cat sprite at local origin `(0, 0)` oriented along its current velocity vector.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const dir = this.ctx.Utils.Calc_Direction(this.vx, -this.vy);
    const frame_dy = dir * 32 + 1;
    ctx.drawImage(this.img, 0, frame_dy, 32, 32, -16, -22, 64, 64);
  }

  /**
   * Renders a dashed selection highlight ring around the cat at local origin `(0, 0)`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Editor` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render_Selection_Highlight(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const rad = Math.max(this.r + 12, 26);

    ctx.save();
    ctx.strokeStyle = canvas.highlight_colour;
    ctx.lineWidth = 8;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export default Cat;
