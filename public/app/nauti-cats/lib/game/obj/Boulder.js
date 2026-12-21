/**
 * Represents a heavy movable sea boulder game object in Nauti-Cats.
 * Declares high `mass` and strong static/kinetic friction (`mu_static`, `mu_kinetic`)
 * so `Physics` keeps it completely stationary against gentle currents and drifting cats,
 * requiring a powerful current or direct high-speed cannon impact to dislodge it.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Boulder"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} vx - Current horizontal velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} vy - Current vertical velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} angle - Current visual rotation angle in radians (applied by `Fluid_Canvas.Process_Objs`).
 * @property {number} r - Collision and rendered boulder radius in `objs_canvas` pixels.
 * @property {number} mass - High inertial mass governing breakaway threshold, drag, and collisions.
 * @property {number} mu_static - High static friction coefficient resisting weak currents and light taps.
 * @property {number} mu_kinetic - Heavy kinetic friction coefficient bringing the boulder quickly back to rest.
 * @property {number} linear_drag - Linear hydrodynamic drag coefficient per frame.
 * @property {number} quad_drag - Quadratic hydrodynamic drag coefficient per frame.
 * @property {number} bounce_restitution - Velocity retention factor (0..1) on border and body rebounds.
 * @property {number} fluid_coupling - Multiplier converting lost momentum into fluid velocity impulse.
 * @property {number} wake_density_scale - Multiplier converting lost momentum into wake dye density.
 * @property {number} max_wake_density - Maximum wake dye density stamped per cell.
 * @property {number} wake_radius - Wake brush radius in fluid grid cells.
 * @property {number} wake_threshold - Minimum lost momentum per frame required to disturb the fluid.
 */
class Boulder
{
  /**
   * Initializes a Boulder with the given game context and default heavy-body properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Boulder";
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.r = 38;
    this.mass = 14;
    this.mu_static = 0.32;
    this.mu_kinetic = 0.16;
    this.linear_drag = 0.12;
    this.quad_drag = 0.003;
    this.bounce_restitution = 0.45;
    this.fluid_coupling = 8;
    this.wake_density_scale = 25;
    this.max_wake_density = 140;
    this.wake_radius = 3;
    this.wake_threshold = 0.25;
  }

  /**
   * Reports this boulder's inspectable attributes, values, and descriptions for editor display.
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
      { key: "r", value: this.r, type: "number", description: "Collision and rendered boulder radius in canvas pixels." },
      { key: "mass", value: this.mass, type: "number", description: "High inertial mass requiring strong currents or direct hits to budge." },
      { key: "mu_static", value: this.mu_static, type: "number", description: "High static friction coefficient (breakaway force equals mu_static * mass)." },
      { key: "mu_kinetic", value: this.mu_kinetic, type: "number", description: "Heavy kinetic friction deceleration stopping the boulder once dislodged." },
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
   * Applies subtle visual rolling rotation when the boulder is dislodged and sliding.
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
      this.angle += spin_dir * speed * 0.008 * dt_frames;
    }
  }

  /**
   * Renders a heavy rounded sandstone sea boulder centered at local origin `(0, 0)`
   * (translation and rotation are applied by `Fluid_Canvas.Process_Objs`).
   * Styled in warm weathered stone tones to distinguish movable boulders from fixed slate rocks.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const r = this.r;
    const offsets = [0.98, 1.02, 0.96, 1.01, 0.97, 1.02, 0.95, 1.00, 0.97, 1.01, 0.96, 1.00];
    const count = offsets.length;

    ctx.save();

    // Subtle sediment/waterline halo
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(235, 240, 232, 0.34)";
    ctx.fill();

    // Rounded heavy boulder silhouette
    ctx.beginPath();
    for (let i = 0; i < count; i++)
    {
      const theta = (i / count) * Math.PI * 2;
      const rad = r * offsets[i];
      const px = Math.cos(theta) * rad;
      const py = Math.sin(theta) * rad;
      if (i === 0)
      {
        ctx.moveTo(px, py);
      }
      else
      {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.12, 0, 0, r * 1.05);
    grad.addColorStop(0, "#c8b99e");
    grad.addColorStop(0.55, "#8c7d65");
    grad.addColorStop(1, "#4e4437");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#332c23";
    ctx.stroke();

    // Rounded upper dome highlight
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.22, r * 0.42, r * 0.28, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(242, 234, 218, 0.28)";
    ctx.fill();

    // Weathered stone fissure lines (also makes heavy rolling visible)
    ctx.strokeStyle = "rgba(48, 40, 30, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, r * 0.18);
    ctx.lineTo(r * 0.05, r * 0.08);
    ctx.lineTo(r * 0.38, r * 0.26);
    ctx.moveTo(r * 0.05, r * 0.08);
    ctx.lineTo(r * 0.22, -r * 0.25);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Renders a dashed selection highlight ring around the boulder at local origin `(0, 0)`.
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

export default Boulder;
