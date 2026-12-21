/**
 * Represents a static solid rock obstacle in Nauti-Cats.
 * Registers solid boundary cells in the fluid simulation so currents deflect and
 * form eddies around it, and declares `mass = Infinity` so `Physics` automatically
 * rebounds any colliding movable bodies off its perimeter.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Rock"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} angle - Static orientation angle in radians (applied by `Fluid_Canvas.Process_Objs`).
 * @property {number} r - Collision and rendered rock radius in `objs_canvas` pixels.
 * @property {number} mass - Immovable infinite mass (`Infinity`) for static rigid-body collisions.
 * @property {number|null} obstacle_r - Solid circular obstacle radius registered with the fluid solver (defaults to `r`).
 * @property {number} bounce_restitution - Velocity retention factor (0..1) for collisions against this rock.
 */
class Rock
{
  /**
   * Initializes a Rock obstacle with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Rock";
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.r = 48;
    this.mass = Infinity;
    this.obstacle_r = null;
    this.is_fluid_obstacle = true;
    this.bounce_restitution = 0.7;
  }

  /**
   * Reports this rock's inspectable attributes, values, and descriptions for editor display.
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
      { key: "r", value: this.r, type: "number", description: "Collision and rendered rock radius in canvas pixels." },
      { key: "angle", value: this.angle, type: "number", description: "Static orientation angle in radians." },
      { key: "obstacle_r", value: this.obstacle_r, type: "number", description: "Optional override for the solid circular fluid obstacle radius (defaults to r when null)." },
      { key: "mass", value: this.mass, type: "number", readonly: true, description: "Immovable infinite mass for static rigid-body collisions." },
      { key: "bounce_restitution", value: this.bounce_restitution, type: "number", description: "Velocity retention factor (0 to 1) when moving bodies rebound off this rock." }
    ];

    return attrs;
  }

  /**
   * Registers this rock as a solid circular obstacle in the fluid simulation.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   */
  Init(canvas)
  {
    const src_size = { x: canvas.objs_canvas_sw, y: canvas.objs_canvas_sh };
    const dst_size = { x: canvas.field.width, y: canvas.field.height };
    const pos = canvas.Scale_Pos(this, src_size, dst_size, false);
    const base_r = typeof this.obstacle_r === "number" ? this.obstacle_r : this.r;
    const radius = base_r * (dst_size.x / src_size.x);

    canvas.field.setCircleObstacle?.(pos.x, pos.y, radius);
  }

  /**
   * Renders a faceted sea rock with a subtle water-foam ring centered at local origin `(0, 0)`
   * (translation and rotation are applied by `Fluid_Canvas.Process_Objs`).
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const r = this.r;
    const offsets = [0.96, 1.04, 0.90, 1.02, 0.94, 1.05, 0.88, 0.99, 0.92, 1.03];
    const count = offsets.length;

    ctx.save();

    // Subtle water-foam halo around rock waterline
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(236, 245, 248, 0.38)";
    ctx.fill();

    // Main faceted rock silhouette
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

    const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r * 1.08);
    grad.addColorStop(0, "#9aa5a9");
    grad.addColorStop(0.55, "#67757a");
    grad.addColorStop(1, "#3b474c");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#263034";
    ctx.stroke();

    // Upper highlight ridge facet
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.2);
    ctx.lineTo(-r * 0.1, -r * 0.52);
    ctx.lineTo(r * 0.35, -r * 0.25);
    ctx.lineTo(r * 0.08, r * 0.05);
    ctx.lineTo(-r * 0.32, r * 0.12);
    ctx.closePath();
    ctx.fillStyle = "rgba(218, 227, 230, 0.32)";
    ctx.fill();

    // Small mossy patch for nautical character
    ctx.beginPath();
    ctx.ellipse(-r * 0.16, -r * 0.22, r * 0.24, r * 0.14, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(116, 152, 82, 0.55)";
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders a dashed selection highlight ring around the rock at local origin `(0, 0)`.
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

export default Rock;
