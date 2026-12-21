/**
 * Represents a fixed, thin rectangular breakwater wall obstacle in Nauti-Cats
 * with variable length, thickness, center position, and orientation angle.
 * Registers solid boundary cells in the fluid simulation so currents channel
 * along and deflect off it, and declares `mass = Infinity` alongside `length`
 * and `thickness` so `Physics` automatically rebounds colliding bodies off any
 * face or corner.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Wall"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} length - Wall length in `objs_canvas` pixels along its local X axis.
 * @property {number} thickness - Wall thickness in `objs_canvas` pixels along its local Y axis.
 * @property {number} angle - Wall orientation angle in radians (applied by `Fluid_Canvas.Process_Objs`).
 * @property {number} mass - Immovable infinite mass (`Infinity`) for static rigid-body collisions.
 * @property {number} bounce_restitution - Velocity retention factor (0..1) for collisions against this wall.
 */
class Wall
{
  /**
   * Initializes a Wall obstacle with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Wall";
    this.x = 0;
    this.y = 0;
    this.length = 200;
    this.thickness = 16;
    this.angle = 0;
    this.mass = Infinity;
    this.is_fluid_obstacle = true;
    this.bounce_restitution = 0.7;
  }

  /**
   * Reports this wall's inspectable attributes, values, and descriptions for editor display.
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
      { key: "length", value: this.length, type: "number", description: "Wall length along its local horizontal axis in canvas pixels." },
      { key: "thickness", value: this.thickness, type: "number", description: "Wall thickness across its local vertical axis in canvas pixels." },
      { key: "angle", value: this.angle, type: "number", description: "Wall orientation angle in radians." },
      { key: "mass", value: this.mass, type: "number", readonly: true, description: "Immovable infinite mass for static rigid-body collisions." },
      { key: "bounce_restitution", value: this.bounce_restitution, type: "number", description: "Velocity retention factor (0 to 1) when moving bodies rebound off this wall." }
    ];

    return attrs;
  }

  /**
   * Configures this wall's center `(x, y)`, `length`, and `angle` from two
   * endpoint coordinates in `objs_canvas` space, making it convenient to chain
   * segments into channels and enclosures.
   *
   * @param {number} x1 - Start endpoint X coordinate.
   * @param {number} y1 - Start endpoint Y coordinate.
   * @param {number} x2 - End endpoint X coordinate.
   * @param {number} y2 - End endpoint Y coordinate.
   * @returns {Wall} This wall instance for optional chaining.
   */
  Set_Endpoints(x1, y1, x2, y2)
  {
    const dx = x2 - x1;
    const dy = y2 - y1;
    this.x = (x1 + x2) * 0.5;
    this.y = (y1 + y2) * 0.5;
    this.length = Math.hypot(dx, dy);
    this.angle = Math.atan2(dy, dx);

    return this;
  }

  /**
   * Registers this wall as an oriented solid rectangular obstacle in the fluid simulation.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   */
  Init(canvas)
  {
    const src_size = { x: canvas.objs_canvas_sw, y: canvas.objs_canvas_sh };
    const dst_size = { x: canvas.field.width, y: canvas.field.height };
    const pos = canvas.Scale_Pos(this, src_size, dst_size, false);
    const scale_x = dst_size.x / src_size.x;
    const scale_y = dst_size.y / src_size.y;
    const cos_a = Math.cos(this.angle);
    const sin_a = Math.sin(this.angle);

    const grid_length = Math.hypot(cos_a * this.length * scale_x, sin_a * this.length * scale_y);
    const grid_thickness = Math.hypot(-sin_a * this.thickness * scale_x, cos_a * this.thickness * scale_y);
    const grid_angle = Math.atan2(sin_a * scale_y, cos_a * scale_x);

    canvas.field.setRectObstacle?.(pos.x, pos.y, grid_length, grid_thickness, grid_angle);
  }

  /**
   * Renders a thin nautical masonry breakwater wall centered at local origin `(0, 0)`
   * (translation and rotation are applied by `Fluid_Canvas.Process_Objs`).
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const half_l = this.length * 0.5;
    const half_t = this.thickness * 0.5;
    const corner_r = Math.min(4, half_t * 0.45);

    ctx.save();

    // Subtle waterline foam border along the wall perimeter
    ctx.beginPath();
    ctx.roundRect(-half_l - 3, -half_t - 3, this.length + 6, this.thickness + 6, corner_r + 2);
    ctx.fillStyle = "rgba(236, 245, 248, 0.36)";
    ctx.fill();

    // Main stone breakwater body
    const wall_grad = ctx.createLinearGradient(0, -half_t, 0, half_t);
    wall_grad.addColorStop(0, "#9ba8b0");
    wall_grad.addColorStop(0.45, "#65747d");
    wall_grad.addColorStop(1, "#39454d");

    ctx.beginPath();
    ctx.roundRect(-half_l, -half_t, this.length, this.thickness, corner_r);
    ctx.fillStyle = wall_grad;
    ctx.fill();

    // Top bevel highlight stripe
    ctx.fillStyle = "rgba(232, 240, 244, 0.28)";
    ctx.fillRect(-half_l + corner_r, -half_t + 1.5, Math.max(0, this.length - corner_r * 2), Math.max(2, this.thickness * 0.24));

    // Masonry block seam lines spaced evenly along the wall length
    const block_span = Math.max(24, this.thickness * 1.8);
    const block_count = Math.max(1, Math.round(this.length / block_span));
    const step = this.length / block_count;

    ctx.strokeStyle = "rgba(30, 38, 44, 0.48)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i < block_count; i++)
    {
      const bx = -half_l + i * step;
      ctx.beginPath();
      ctx.moveTo(bx, -half_t + 1);
      ctx.lineTo(bx, half_t - 1);
      ctx.stroke();
    }

    // Crisp dark masonry border
    ctx.beginPath();
    ctx.roundRect(-half_l, -half_t, this.length, this.thickness, corner_r);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1f2930";
    ctx.stroke();

    // End-cap iron anchor bolts so wall joints read cleanly in channels/enclosures
    if (this.length >= this.thickness * 2)
    {
      const cap_offset = half_l - Math.min(8, half_t * 0.75);
      const bolt_r = Math.max(1.5, Math.min(3, half_t * 0.22));
      ctx.fillStyle = "#243038";
      ctx.beginPath();
      ctx.arc(-cap_offset, 0, bolt_r, 0, Math.PI * 2);
      ctx.arc(cap_offset, 0, bolt_r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Renders a dashed rectangular selection highlight around the wall in local space.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Editor` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render_Selection_Highlight(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const pad = 6;

    ctx.save();
    ctx.strokeStyle = canvas.highlight_colour;
    ctx.lineWidth = 8;
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(
      -this.length * 0.5 - pad,
      -this.thickness * 0.5 - pad,
      this.length + pad * 2,
      this.thickness + pad * 2
    );
    ctx.restore();
  }
}

export default Wall;
