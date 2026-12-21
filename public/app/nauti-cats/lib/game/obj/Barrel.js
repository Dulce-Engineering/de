/**
 * Represents a light movable wooden barrel game object in Nauti-Cats.
 * Declares moderate `mass` and low static/kinetic friction (`mu_static`, `mu_kinetic`)
 * so `Physics` keeps it steady in gentle ripples while allowing moderate currents or
 * bumping cats to push it across the water.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Barrel"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} vx - Current horizontal velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} vy - Current vertical velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} angle - Current visual rotation angle in radians (applied by `Fluid_Canvas.Process_Objs`).
 * @property {number} r - Collision and rendered barrel radius in `objs_canvas` pixels.
 * @property {number} mass - Inertial mass governing fluid drag, breakaway threshold, and collisions.
 * @property {number} mu_static - Static friction coefficient requiring a moderate push/current to start moving.
 * @property {number} mu_kinetic - Kinetic friction coefficient bringing the barrel cleanly to rest.
 * @property {number} linear_drag - Linear hydrodynamic drag coefficient per frame.
 * @property {number} quad_drag - Quadratic hydrodynamic drag coefficient per frame.
 * @property {number} bounce_restitution - Velocity retention factor (0..1) on border and body rebounds.
 * @property {number} fluid_coupling - Multiplier converting lost momentum into fluid velocity impulse.
 * @property {number} wake_density_scale - Multiplier converting lost momentum into wake dye density.
 * @property {number} max_wake_density - Maximum wake dye density stamped per cell.
 * @property {number} wake_radius - Wake brush radius in fluid grid cells.
 * @property {number} wake_threshold - Minimum lost momentum per frame required to disturb the fluid.
 */
class Barrel
{
  /**
   * Initializes a Barrel with the given game context and default light-body properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Barrel";
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.r = 22;
    this.mass = 3;
    this.mu_static = 0.12;
    this.mu_kinetic = 0.05;
    this.linear_drag = 0.10;
    this.quad_drag = 0.0022;
    this.bounce_restitution = 0.65;
    this.fluid_coupling = 5;
    this.wake_density_scale = 18;
    this.max_wake_density = 110;
    this.wake_radius = 2;
    this.wake_threshold = 0.2;
  }

  /**
   * Reports this barrel's inspectable attributes, values, and descriptions for editor display.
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
      { key: "vx", value: this.vx, type: "number", description: "Horizontal velocity in canvas pixels per 60 FPS frame." },
      { key: "vy", value: this.vy, type: "number", description: "Vertical velocity in canvas pixels per 60 FPS frame." },
      { key: "angle", value: this.angle, type: "number", description: "Visual rotation angle in radians." },
      { key: "r", value: this.r, type: "number", description: "Collision and rendered barrel radius in canvas pixels." },
      { key: "mass", value: this.mass, type: "number", description: "Inertial mass governing fluid drag response, breakaway force, and collisions." },
      { key: "mu_static", value: this.mu_static, type: "number", description: "Static friction coefficient (breakaway force equals mu_static * mass)." },
      { key: "mu_kinetic", value: this.mu_kinetic, type: "number", description: "Kinetic friction deceleration bringing the barrel cleanly to rest." },
      { key: "linear_drag", value: this.linear_drag, type: "number", description: "Linear hydrodynamic drag coefficient against water currents." },
      { key: "quad_drag", value: this.quad_drag, type: "number", description: "Quadratic hydrodynamic drag coefficient at higher relative speeds." },
      { key: "bounce_restitution", value: this.bounce_restitution, type: "number", description: "Velocity retention factor (0 to 1) on border and obstacle rebounds." },
      { key: "fluid_coupling", value: this.fluid_coupling, type: "number", description: "Multiplier converting dissipated momentum into wake velocity in the fluid." },
      { key: "wake_density_scale", value: this.wake_density_scale, type: "number", description: "Multiplier converting dissipated momentum into visible wake dye." },
      { key: "max_wake_density", value: this.max_wake_density, type: "number", description: "Upper cap on wake dye density stamped per fluid cell." },
      { key: "wake_radius", value: this.wake_radius, type: "number", description: "Brush radius in fluid grid cells for stamped wakes." },
      { key: "wake_threshold", value: this.wake_threshold, type: "number", description: "Minimum lost momentum per frame required to disturb the fluid." }
    ];

    return attrs;
  }

  /**
   * Updates visual barrel rotation gently as it moves through the water.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 0.05)
    {
      const dt_frames = typeof canvas?.delta_sec === "number" && canvas.delta_sec > 0
        ? Math.min(3, canvas.delta_sec * 60)
        : 1;
      const spin_dir = this.vx >= 0 ? 1 : -1;
      this.angle += spin_dir * speed * 0.015 * dt_frames;
    }
  }

  /**
   * Renders a top-down wooden nautical barrel with iron hoop, wood staves, and cork bung
   * centered at local origin `(0, 0)` (translation and rotation are applied by `Fluid_Canvas.Process_Objs`).
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const r = this.r;

    ctx.save();

    // Subtle waterline foam ring
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(232, 245, 250, 0.35)";
    ctx.fill();

    // Main oak lid body
    const wood_grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    wood_grad.addColorStop(0, "#d49b57");
    wood_grad.addColorStop(0.6, "#9c622b");
    wood_grad.addColorStop(1, "#623714");

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = wood_grad;
    ctx.fill();

    // Clipped wood plank seam lines
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    ctx.clip();

    ctx.strokeStyle = "rgba(58, 29, 8, 0.55)";
    ctx.lineWidth = 1.5;
    const plank_offsets = [-r * 0.45, 0, r * 0.45];
    for (let i = 0; i < plank_offsets.length; i++)
    {
      const y = plank_offsets[i];
      ctx.beginPath();
      ctx.moveTo(-r, y);
      ctx.lineTo(r, y);
      ctx.stroke();
    }
    ctx.restore();

    // Iron barrel hoop rim
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#2d3748";
    ctx.stroke();

    // Outer dark outline
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#1a202c";
    ctx.stroke();

    // Off-center cork bung plug (makes rotation visible)
    ctx.beginPath();
    ctx.arc(r * 0.38, -r * 0.22, r * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = "#4a2508";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#e2c08d";
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Renders a dashed selection highlight ring around the barrel at local origin `(0, 0)`.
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

export default Barrel;
