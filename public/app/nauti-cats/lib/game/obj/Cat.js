/**
 * Represents a floating cat game object with ballistic inertia, hydrodynamic drag,
 * two-way fluid momentum transfer, and border bounce physics.
 *
 * When launched at high speed, drag decelerates the cat toward the local fluid velocity
 * while transferring its lost momentum into the fluid along its trajectory segment until
 * it settles into drifting with the currents.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Utils`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Object type tag (`"cat"`).
 * @property {number} x - Horizontal position in `objs_canvas` coordinates.
 * @property {number} y - Vertical position in `objs_canvas` coordinates.
 * @property {number} vx - Current horizontal velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} vy - Current vertical velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} r - Collision and border radius in `objs_canvas` pixels.
 * @property {number} linear_drag - Linear hydrodynamic drag coefficient per frame.
 * @property {number} quad_drag - Quadratic hydrodynamic drag coefficient per frame (strong braking at high speed).
 * @property {number} bounce_restitution - Velocity retention factor (0..1) when rebounding off game borders.
 * @property {number} fluid_coupling - Multiplier converting lost cat velocity into fluid velocity impulse.
 * @property {number} wake_density_scale - Multiplier converting lost cat speed into injected wake dye density.
 * @property {number} max_wake_density - Maximum wake dye density stamped per cell.
 * @property {number} wake_radius - Wake brush radius in fluid grid cells.
 * @property {number} wake_threshold - Minimum lost speed per frame required to disturb the fluid.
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
    this.class_name = "cat";
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.r = 8;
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
   * Samples the fluid velocity at this cat's position, applies hydrodynamic drag toward
   * the fluid flow, advances position with border bounce, and transfers dissipated
   * kinetic energy into the fluid along the traversed segment.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    const field = canvas.field.output_view;
    const src_size = { x: canvas.objs_canvas_sw, y: canvas.objs_canvas_sh };
    const dest_size = { x: field.width(), y: field.height() };
    const field_pos = canvas.Scale_Pos(this, src_size, dest_size, true);

    const fluid_vx = field.getXVelocity(field_pos.x, field_pos.y) * 100;
    const fluid_vy = field.getYVelocity(field_pos.x, field_pos.y) * 100;

    const dt_frames = typeof canvas.delta_sec === "number" && canvas.delta_sec > 0
      ? Math.min(3, canvas.delta_sec * 60)
      : 1;

    const rel_vx = this.vx - fluid_vx;
    const rel_vy = this.vy - fluid_vy;
    const rel_speed = Math.hypot(rel_vx, rel_vy);

    const drag_factor = Math.min(1, (this.linear_drag + this.quad_drag * rel_speed) * dt_frames);
    const lost_vx = drag_factor * rel_vx;
    const lost_vy = drag_factor * rel_vy;

    this.vx -= lost_vx;
    this.vy -= lost_vy;

    const old_x = this.x;
    const old_y = this.y;

    this.x += this.vx * dt_frames;
    this.y += this.vy * dt_frames;

    this.Handle_Border_Bounce(canvas.objs_canvas_sw, canvas.objs_canvas_sh);

    const lost_speed = Math.hypot(lost_vx, lost_vy);
    if (lost_speed > this.wake_threshold)
    {
      const boost_vx = lost_vx * this.fluid_coupling;
      const boost_vy = lost_vy * this.fluid_coupling;
      const boost_density = Math.min(this.max_wake_density, lost_speed * this.wake_density_scale);

      canvas.Add_Fluid_Segment?.(
        old_x,
        old_y,
        this.x,
        this.y,
        boost_vx,
        boost_vy,
        boost_density,
        this.wake_radius,
        1
      );
    }
  }

  /**
   * Reflects position and velocity with restitution when the cat strikes a game border.
   *
   * @param {number} width - Play area width in `objs_canvas` pixels.
   * @param {number} height - Play area height in `objs_canvas` pixels.
   * @returns {boolean} True if a bounce occurred on either axis.
   */
  Handle_Border_Bounce(width, height)
  {
    let bounced = false;
    const min_x = this.r;
    const max_x = Math.max(min_x, width - this.r);
    const min_y = this.r;
    const max_y = Math.max(min_y, height - this.r);

    if (this.x < min_x)
    {
      this.x = Cat.Limit_To_Range(min_x + (min_x - this.x), min_x, max_x);
      this.vx = Math.abs(this.vx) * this.bounce_restitution;
      bounced = true;
    }
    else if (this.x > max_x)
    {
      this.x = Cat.Limit_To_Range(max_x - (this.x - max_x), min_x, max_x);
      this.vx = -Math.abs(this.vx) * this.bounce_restitution;
      bounced = true;
    }

    if (this.y < min_y)
    {
      this.y = Cat.Limit_To_Range(min_y + (min_y - this.y), min_y, max_y);
      this.vy = Math.abs(this.vy) * this.bounce_restitution;
      bounced = true;
    }
    else if (this.y > max_y)
    {
      this.y = Cat.Limit_To_Range(max_y - (this.y - max_y), min_y, max_y);
      this.vy = -Math.abs(this.vy) * this.bounce_restitution;
      bounced = true;
    }

    return bounced;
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
   * Clamps a numeric value to the inclusive range [min, max].
   *
   * @param {number} value - Value to clamp.
   * @param {number} min - Lower bound.
   * @param {number} max - Upper bound.
   * @returns {number}
   */
  static Limit_To_Range(value, min, max)
  {
    let res = value;
    if (value < min)
    {
      res = min;
    }
    else if (value > max)
    {
      res = max;
    }

    return res;
  }
}

export default Cat;
