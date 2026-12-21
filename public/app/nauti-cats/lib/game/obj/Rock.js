/**
 * Represents a static solid rock obstacle in Nauti-Cats.
 * Registers solid boundary cells in the fluid simulation so currents deflect and
 * form eddies around it, and rebounds colliding cats off its perimeter.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Utils`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Object type tag (`"rock"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} angle - Static orientation angle in radians (applied by `Fluid_Canvas.Process_Objs`).
 * @property {number} r - Collision and rendered rock radius in `objs_canvas` pixels.
 * @property {number} obstacle_r - Solid circular obstacle radius registered with the fluid solver (defaults to `r`).
 * @property {number} bounce_restitution - Velocity retention factor (0..1) when a cat rebounds off this rock.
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
    this.class_name = "rock";
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.r = 48;
    this.obstacle_r = null;
    this.bounce_restitution = 0.7;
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
   * Detects collisions with floating cats, pushing them outside the rock perimeter
   * and reflecting any inward velocity component.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    const objs = canvas.objs;

    for (let i = 0; i < objs.length; i++)
    {
      const obj = objs[i];
      if (obj?.class_name === "cat")
      {
        const is_hit = this.ctx.Utils.Is_Circle_Circle_Collision(this.x, this.y, this.r, obj.x, obj.y, obj.r);
        if (is_hit)
        {
          const dx = obj.x - this.x;
          const dy = obj.y - this.y;
          const dist = Math.hypot(dx, dy);
          const nx = dist > 0 ? dx / dist : 0;
          const ny = dist > 0 ? dy / dist : -1;
          const min_dist = this.r + obj.r;

          obj.x = this.x + nx * min_dist;
          obj.y = this.y + ny * min_dist;

          const vn = obj.vx * nx + obj.vy * ny;
          if (vn < 0)
          {
            const restitution = typeof obj.bounce_restitution === "number"
              ? obj.bounce_restitution
              : this.bounce_restitution;
            obj.vx -= (1 + restitution) * vn * nx;
            obj.vy -= (1 + restitution) * vn * ny;
          }
        }
      }
    }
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
}

export default Rock;
