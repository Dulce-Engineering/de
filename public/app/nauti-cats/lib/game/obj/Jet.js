/**
 * Represents a stationary directional fluid jet emitter in Nauti-Cats.
 * Continuously injects velocity and dye density into the fluid simulation along its
 * configured `angle` and `strength` (point 4 of `doc/game-objects-v1.md`), while
 * acting as a small solid circular housing so bodies bounce cleanly off its body.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Jet"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} angle - Discharge direction in radians (applied by `Fluid_Canvas.Process_Objs`).
 * @property {number} strength - Velocity impulse magnitude injected per frame along `angle`.
 * @property {number} density - Dye density injected per frame to visualize the jet stream (`0` for invisible flow).
 * @property {number} r - Solid housing radius in `objs_canvas` pixels.
 * @property {number} mass - Immovable infinite mass (`Infinity`) for static rigid-body collisions.
 * @property {number} bounce_restitution - Velocity retention factor (0..1) for collisions against the housing.
 * @property {number} nozzle_offset - Distance ahead of `(x, y)` along `angle` where fluid impulse is injected.
 * @property {number} nozzle_radius - Fluid injection brush radius in fluid grid cells.
 * @property {boolean} active - Whether the jet is currently emitting fluid force.
 */
class Jet
{
  /**
   * Initializes a Jet emitter with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Jet";
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.strength = 12;
    this.density = 12;
    this.r = 18;
    this.mass = Infinity;
    this.bounce_restitution = 0.6;
    this.nozzle_offset = 34;
    this.nozzle_radius = 2;
    this.is_fluid_obstacle = true;
    this.active = true;
  }

  /**
   * Reports this jet's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." },
      { key: "x", value: this.x, type: "number", description: "Horizontal center position of the jet housing in canvas pixels." },
      { key: "y", value: this.y, type: "number", description: "Vertical center position of the jet housing in canvas pixels." },
      { key: "angle", value: this.angle, type: "number", description: "Fluid discharge direction in radians (0 points right)." },
      { key: "strength", value: this.strength, type: "number", description: "Fluid velocity impulse magnitude injected per frame along angle." },
      { key: "density", value: this.density, type: "number", description: "Dye density injected per frame to visualize the jet stream (0 for invisible flow)." },
      { key: "r", value: this.r, type: "number", description: "Solid turbine housing collision and render radius in canvas pixels." },
      { key: "nozzle_offset", value: this.nozzle_offset, type: "number", description: "Distance ahead of the housing center where fluid velocity is injected." },
      { key: "nozzle_radius", value: this.nozzle_radius, type: "number", description: "Radius of the fluid injection brush in fluid grid cells." },
      { key: "active", value: this.active, type: "boolean", description: "Controls whether the jet is currently emitting fluid flow." },
      { key: "bounce_restitution", value: this.bounce_restitution, type: "number", description: "Velocity retention factor (0 to 1) for bodies bouncing off the jet housing." }
    ];

    return attrs;
  }

  /**
   * Computes the world coordinates just outside the jet nozzle tip where fluid
   * velocity and dye density are injected.
   *
   * @returns {{ x: number, y: number }} Nozzle injection coordinates in `objs_canvas` space.
   */
  Get_Nozzle_Pos()
  {
    const res =
    {
      x: this.x + Math.cos(this.angle) * this.nozzle_offset,
      y: this.y + Math.sin(this.angle) * this.nozzle_offset
    };

    return res;
  }

  /**
   * Registers the jet housing as a small circular solid obstacle in the fluid simulation
   * so backwash deflects cleanly around the emitter body.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   */
  Init(canvas)
  {
    const src_size = { x: canvas.objs_canvas_sw, y: canvas.objs_canvas_sh };
    const dst_size = { x: canvas.field.width, y: canvas.field.height };
    const pos = canvas.Scale_Pos(this, src_size, dst_size, false);
    const radius = this.r * (dst_size.x / src_size.x);

    canvas.field.setCircleObstacle?.(pos.x, pos.y, radius);
  }

  /**
   * Injects a per-frame directional fluid impulse into `Fluid_Canvas` at the jet nozzle
   * whenever the jet is active and has positive `strength`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    if (this.active && this.strength > 0 && canvas?.Add_Fluid_Boost)
    {
      const nozzle = this.Get_Nozzle_Pos();
      const vx = Math.cos(this.angle) * this.strength;
      const vy = Math.sin(this.angle) * this.strength;

      canvas.Add_Fluid_Boost(
        nozzle.x,
        nozzle.y,
        vx,
        vy,
        this.density,
        this.nozzle_radius,
        1
      );
    }
  }

  /**
   * Renders a directional brass-and-steel water-jet nozzle with animated flow chevrons
   * centered at local origin `(0, 0)` pointing along `+X` (translation and rotation are
   * applied by `Fluid_Canvas.Process_Objs`).
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const r = this.r;
    const nozzle_len = r * 1.35;

    ctx.save();

    // Subtle waterline ripple around emitter housing
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(210, 242, 250, 0.34)";
    ctx.fill();

    // Tapered discharge nozzle pointing along +X
    const nozzle_grad = ctx.createLinearGradient(0, -r * 0.65, 0, r * 0.65);
    nozzle_grad.addColorStop(0, "#718096");
    nozzle_grad.addColorStop(0.45, "#4a5568");
    nozzle_grad.addColorStop(1, "#1a202c");

    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.lineTo(nozzle_len, -r * 0.44);
    ctx.lineTo(nozzle_len, r * 0.44);
    ctx.lineTo(0, r * 0.72);
    ctx.closePath();
    ctx.fillStyle = nozzle_grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#111827";
    ctx.stroke();

    // Brass nozzle collar ring
    ctx.fillStyle = "#d69e2e";
    ctx.fillRect(nozzle_len - 5, -r * 0.52, 5, r * 1.04);

    // Circular turbine housing body
    const body_grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    body_grad.addColorStop(0, "#4fd1c5");
    body_grad.addColorStop(0.55, "#2c7a7b");
    body_grad.addColorStop(1, "#1d4044");

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = this.active ? body_grad : "#4a5568";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#d69e2e";
    ctx.stroke();

    // Inner turbine hub + directional indicator arrow
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = this.active ? "#b2f5ea" : "#718096";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#1d4044";
    ctx.stroke();

    // Animated flow chevrons projecting out of the nozzle proportional to strength
    if (this.active && this.strength > 0)
    {
      const t = typeof timestamp === "number" ? timestamp : 0;
      const speed_scale = Math.min(2.5, Math.max(0.5, this.strength / 12));
      const phase = ((t * 0.0025 * speed_scale) % 1 + 1) % 1;
      const chevron_count = 3;
      const stream_len = r * (1.2 + speed_scale * 0.9);

      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 0; i < chevron_count; i++)
      {
        const frac = (i + phase) / chevron_count;
        const cx = nozzle_len + 5 + frac * stream_len;
        const alpha = (1 - frac) * 0.75;
        const span = r * (0.28 + frac * 0.28);

        ctx.strokeStyle = `rgba(235, 252, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(cx - 5, -span);
        ctx.lineTo(cx + 3, 0);
        ctx.lineTo(cx - 5, span);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Renders a dashed selection highlight enclosing the jet housing and nozzle in local space.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Editor` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render_Selection_Highlight(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const pad = 8;
    const nozzle_len = this.r * 1.35;
    const left = -this.r - pad;
    const top = -this.r - pad;
    const width = this.r + nozzle_len + pad * 2;
    const height = (this.r + pad) * 2;

    ctx.save();
    ctx.strokeStyle = canvas.highlight_colour;
    ctx.lineWidth = 8;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, this.r + pad);
    ctx.stroke();
    ctx.restore();
  }
}

export default Jet;
