/**
 * General 2D fluid-body physics engine for Nauti-Cats.
 *
 * Automatically integrates any game object that declares finite positive `mass`
 * alongside `x`, `y`, `vx`, and `vy` (applying mass-scaled hydrodynamic drag,
 * two-way momentum transfer into the fluid simulation, and border bounce), and
 * resolves pairwise rigid-body collisions across all collidable objects
 * (including immovable static obstacles with `mass = Infinity`).
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number} default_linear_drag - Fallback linear drag coefficient per frame.
 * @property {number} default_quad_drag - Fallback quadratic drag coefficient per frame.
 * @property {number} default_restitution - Fallback bounce restitution (0..1).
 * @property {number} default_fluid_coupling - Fallback multiplier converting lost momentum into fluid velocity impulse.
 * @property {number} default_wake_density_scale - Fallback multiplier converting lost momentum into wake dye density.
 * @property {number} default_max_wake_density - Fallback cap on wake dye density per cell.
 * @property {number} default_wake_radius - Fallback wake brush radius in fluid grid cells.
 * @property {number} default_wake_threshold - Fallback minimum lost momentum required to stamp wake dye/velocity.
 */
class Physics
{
  /**
   * Initializes the Physics system with default tuning parameters.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.default_linear_drag = 0.08;
    this.default_quad_drag = 0.0018;
    this.default_restitution = 0.65;
    this.default_fluid_coupling = 6;
    this.default_wake_density_scale = 20;
    this.default_max_wake_density = 120;
    this.default_wake_radius = 1;
    this.default_wake_threshold = 0.15;
  }

  /**
   * Determines whether an object is a movable floating body managed by `Physics`.
   *
   * @param {Object|null} obj - Game object to test.
   * @returns {boolean} True if `obj` has finite positive `mass` and numeric `x`, `y`, `vx`, `vy`.
   */
  static Is_Movable(obj)
  {
    const res = Boolean(
      obj &&
      typeof obj.mass === "number" &&
      Number.isFinite(obj.mass) &&
      obj.mass > 0 &&
      typeof obj.x === "number" &&
      typeof obj.y === "number" &&
      typeof obj.vx === "number" &&
      typeof obj.vy === "number"
    );

    return res;
  }

  /**
   * Determines whether an object participates in rigid-body circle collisions.
   * Objects with `mass = Infinity` act as immovable static colliders; objects with
   * finite positive `mass` act as dynamic colliders. Set `collidable = false` to opt out.
   *
   * @param {Object|null} obj - Game object to test.
   * @returns {boolean} True if `obj` participates in pairwise collisions.
   */
  static Is_Collider(obj)
  {
    const res = Boolean(
      obj &&
      obj.collidable !== false &&
      typeof obj.mass === "number" &&
      obj.mass > 0 &&
      typeof obj.x === "number" &&
      typeof obj.y === "number" &&
      typeof obj.r === "number" &&
      obj.r > 0
    );

    return res;
  }

  /**
   * Returns the inverse mass (`1 / mass`) of a body, or `0` for static (`Infinity`) bodies.
   *
   * @param {Object} obj - Physics body.
   * @returns {number} Inverse mass (`>= 0`).
   */
  static Get_Inv_Mass(obj)
  {
    let res = 0;
    if (typeof obj?.mass === "number" && Number.isFinite(obj.mass) && obj.mass > 0)
    {
      res = 1 / obj.mass;
    }

    return res;
  }

  /**
   * Clamps a numeric value to the inclusive range `[min, max]`.
   *
   * @param {number} value - Value to clamp.
   * @param {number} min - Lower bound.
   * @param {number} max - Upper bound.
   * @returns {number} Clamped value.
   */
  static Clamp(value, min, max)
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

  /**
   * Advances all movable bodies by one frame (fluid drag, wake transfer, border bounce)
   * and resolves pairwise rigid-body collisions across `canvas.objs`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Step(canvas, timestamp)
  {
    if (canvas && Array.isArray(canvas.objs))
    {
      const dt_frames = typeof canvas.delta_sec === "number" && canvas.delta_sec > 0
        ? Math.min(3, canvas.delta_sec * 60)
        : 1;

      for (let i = 0; i < canvas.objs.length; i++)
      {
        const obj = canvas.objs[i];
        if (Physics.Is_Movable(obj))
        {
          this.Step_Body(obj, canvas, dt_frames);
        }
      }

      this.Resolve_Collisions(canvas.objs);
    }
  }

  /**
   * Integrates a single movable floating body against the fluid velocity field,
   * transfers its dissipated momentum into the fluid along its trajectory segment,
   * and bounces it off the game borders.
   *
   * @param {Object} obj - Movable game object with finite `mass`, `x`, `y`, `vx`, `vy`.
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {number} dt_frames - Frame step normalized to 60 FPS (`1` = 1/60s).
   */
  Step_Body(obj, canvas, dt_frames)
  {
    const field = canvas.field?.output_view;
    let fluid_vx = 0;
    let fluid_vy = 0;

    if (field)
    {
      const src_size = { x: canvas.objs_canvas_sw, y: canvas.objs_canvas_sh };
      const dest_size = { x: field.width(), y: field.height() };
      const field_pos = canvas.Scale_Pos(obj, src_size, dest_size, true);

      fluid_vx = field.getXVelocity(field_pos.x, field_pos.y) * 100;
      fluid_vy = field.getYVelocity(field_pos.x, field_pos.y) * 100;
    }

    const linear_drag = typeof obj.linear_drag === "number" ? obj.linear_drag : this.default_linear_drag;
    const quad_drag = typeof obj.quad_drag === "number" ? obj.quad_drag : this.default_quad_drag;

    const rel_vx = obj.vx - fluid_vx;
    const rel_vy = obj.vy - fluid_vy;
    const rel_speed = Math.hypot(rel_vx, rel_vy);

    const drag_factor = Math.min(1, ((linear_drag + quad_drag * rel_speed) / obj.mass) * dt_frames);
    const lost_vx = drag_factor * rel_vx;
    const lost_vy = drag_factor * rel_vy;

    obj.vx -= lost_vx;
    obj.vy -= lost_vy;

    const old_x = obj.x;
    const old_y = obj.y;

    obj.x += obj.vx * dt_frames;
    obj.y += obj.vy * dt_frames;

    this.Handle_Border_Bounce(obj, canvas.objs_canvas_sw, canvas.objs_canvas_sh);

    const momentum_vx = lost_vx * obj.mass;
    const momentum_vy = lost_vy * obj.mass;
    const momentum_mag = Math.hypot(momentum_vx, momentum_vy);
    const wake_threshold = typeof obj.wake_threshold === "number" ? obj.wake_threshold : this.default_wake_threshold;

    if (momentum_mag > wake_threshold)
    {
      const coupling = typeof obj.fluid_coupling === "number" ? obj.fluid_coupling : this.default_fluid_coupling;
      const density_scale = typeof obj.wake_density_scale === "number" ? obj.wake_density_scale : this.default_wake_density_scale;
      const max_density = typeof obj.max_wake_density === "number" ? obj.max_wake_density : this.default_max_wake_density;
      const wake_radius = typeof obj.wake_radius === "number" ? obj.wake_radius : this.default_wake_radius;

      const boost_vx = momentum_vx * coupling;
      const boost_vy = momentum_vy * coupling;
      const boost_density = Math.min(max_density, momentum_mag * density_scale);

      canvas.Add_Fluid_Segment?.(
        old_x,
        old_y,
        obj.x,
        obj.y,
        boost_vx,
        boost_vy,
        boost_density,
        wake_radius,
        1
      );
    }
  }

  /**
   * Reflects a movable body's position and velocity when it hits the play-area borders.
   *
   * @param {Object} obj - Movable game object.
   * @param {number} width - Play area width in `objs_canvas` pixels.
   * @param {number} height - Play area height in `objs_canvas` pixels.
   * @returns {boolean} True if a bounce occurred on either axis.
   */
  Handle_Border_Bounce(obj, width, height)
  {
    let bounced = false;
    const r = typeof obj.r === "number" && obj.r > 0 ? obj.r : 0;
    const restitution = typeof obj.bounce_restitution === "number" ? obj.bounce_restitution : this.default_restitution;
    const min_x = r;
    const max_x = Math.max(min_x, width - r);
    const min_y = r;
    const max_y = Math.max(min_y, height - r);

    if (obj.x < min_x)
    {
      obj.x = Physics.Clamp(min_x + (min_x - obj.x), min_x, max_x);
      obj.vx = Math.abs(obj.vx) * restitution;
      bounced = true;
    }
    else if (obj.x > max_x)
    {
      obj.x = Physics.Clamp(max_x - (obj.x - max_x), min_x, max_x);
      obj.vx = -Math.abs(obj.vx) * restitution;
      bounced = true;
    }

    if (obj.y < min_y)
    {
      obj.y = Physics.Clamp(min_y + (min_y - obj.y), min_y, max_y);
      obj.vy = Math.abs(obj.vy) * restitution;
      bounced = true;
    }
    else if (obj.y > max_y)
    {
      obj.y = Physics.Clamp(max_y - (obj.y - max_y), min_y, max_y);
      obj.vy = -Math.abs(obj.vy) * restitution;
      bounced = true;
    }

    return bounced;
  }

  /**
   * Resolves all pairwise circle collisions among collidable objects in `objs`.
   *
   * @param {Array<Object|null>} objs - Active level game objects array.
   * @returns {number} Number of collisions resolved.
   */
  Resolve_Collisions(objs)
  {
    let count = 0;

    for (let i = 0; i < objs.length; i++)
    {
      const a = objs[i];
      if (Physics.Is_Collider(a))
      {
        for (let j = i + 1; j < objs.length; j++)
        {
          const b = objs[j];
          if (Physics.Is_Collider(b))
          {
            if (this.Resolve_Collision(a, b))
            {
              count++;
            }
          }
        }
      }
    }

    return count;
  }

  /**
   * Resolves a single circle-circle collision between bodies `a` and `b` using
   * inverse-mass positional separation and impulse reflection.
   *
   * @param {Object} a - First collidable body.
   * @param {Object} b - Second collidable body.
   * @returns {boolean} True if `a` and `b` overlapped and were resolved.
   */
  Resolve_Collision(a, b)
  {
    let collided = false;
    const inv_mass_a = Physics.Get_Inv_Mass(a);
    const inv_mass_b = Physics.Get_Inv_Mass(b);
    const inv_mass_sum = inv_mass_a + inv_mass_b;

    if (inv_mass_sum > 0)
    {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min_dist = a.r + b.r;
      const dist = Math.hypot(dx, dy);

      if (dist < min_dist)
      {
        collided = true;
        const nx = dist > 0 ? dx / dist : 0;
        const ny = dist > 0 ? dy / dist : 1;
        const overlap = min_dist - dist;

        if (inv_mass_a > 0)
        {
          const share_a = inv_mass_a / inv_mass_sum;
          a.x -= nx * overlap * share_a;
          a.y -= ny * overlap * share_a;
        }
        if (inv_mass_b > 0)
        {
          const share_b = inv_mass_b / inv_mass_sum;
          b.x += nx * overlap * share_b;
          b.y += ny * overlap * share_b;
        }

        const avx = typeof a.vx === "number" ? a.vx : 0;
        const avy = typeof a.vy === "number" ? a.vy : 0;
        const bvx = typeof b.vx === "number" ? b.vx : 0;
        const bvy = typeof b.vy === "number" ? b.vy : 0;
        const rel_vn = (bvx - avx) * nx + (bvy - avy) * ny;

        if (rel_vn < 0)
        {
          const rest_a = typeof a.bounce_restitution === "number" ? a.bounce_restitution : this.default_restitution;
          const rest_b = typeof b.bounce_restitution === "number" ? b.bounce_restitution : this.default_restitution;
          const restitution = Math.min(rest_a, rest_b);
          const impulse = (-(1 + restitution) * rel_vn) / inv_mass_sum;

          if (inv_mass_a > 0)
          {
            a.vx -= impulse * inv_mass_a * nx;
            a.vy -= impulse * inv_mass_a * ny;
          }
          if (inv_mass_b > 0)
          {
            b.vx += impulse * inv_mass_b * nx;
            b.vy += impulse * inv_mass_b * ny;
          }
        }
      }
    }

    return collided;
  }
}

export default Physics;
