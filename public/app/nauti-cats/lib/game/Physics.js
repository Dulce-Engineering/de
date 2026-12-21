/**
 * General 2D fluid-body physics engine for Nauti-Cats.
 *
 * Automatically integrates any game object that declares finite positive `mass`
 * alongside `x`, `y`, `vx`, and `vy` (applying static/kinetic friction breakaway
 * thresholds, mass-scaled hydrodynamic drag, two-way momentum transfer into the
 * fluid simulation, and border bounce), and resolves pairwise rigid-body
 * collisions across all collidable objects (including immovable static obstacles
 * with `mass = Infinity`).
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number} default_linear_drag - Fallback linear drag coefficient per frame.
 * @property {number} default_quad_drag - Fallback quadratic drag coefficient per frame.
 * @property {number} default_restitution - Fallback bounce restitution (0..1).
 * @property {number} default_mu_static - Fallback static friction coefficient (`0` = pure floater).
 * @property {number} default_mu_kinetic - Fallback kinetic friction coefficient while sliding.
 * @property {number} default_sleep_speed - Fallback speed threshold below which a body with static friction is at rest.
 * @property {number} default_impact_scale - Multiplier converting static force (`mu_static * mass`) into collision breakaway impulse.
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
    this.default_mu_static = 0;
    this.default_mu_kinetic = 0;
    this.default_sleep_speed = 0.05;
    this.default_impact_scale = 5;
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
   * Determines whether an object is a circular rigid-body collider.
   *
   * @param {Object|null} obj - Game object to test.
   * @returns {boolean} True if `obj` has positive `mass`, position, and positive radius `r`.
   */
  static Is_Circle_Collider(obj)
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
   * Determines whether an object is an oriented rectangular rigid-body collider
   * (such as a `Wall` with `length`, `thickness`, and optional `angle`).
   *
   * @param {Object|null} obj - Game object to test.
   * @returns {boolean} True if `obj` has positive `mass`, position, and positive `length` and `thickness`.
   */
  static Is_Box_Collider(obj)
  {
    const res = Boolean(
      obj &&
      obj.collidable !== false &&
      typeof obj.mass === "number" &&
      obj.mass > 0 &&
      typeof obj.x === "number" &&
      typeof obj.y === "number" &&
      typeof obj.length === "number" &&
      obj.length > 0 &&
      typeof obj.thickness === "number" &&
      obj.thickness > 0
    );

    return res;
  }

  /**
   * Determines whether an object participates in rigid-body collisions (either circle
   * or oriented box). Objects with `mass = Infinity` act as immovable static colliders;
   * objects with finite positive `mass` act as dynamic colliders. Set `collidable = false` to opt out.
   *
   * @param {Object|null} obj - Game object to test.
   * @returns {boolean} True if `obj` participates in pairwise collisions.
   */
  static Is_Collider(obj)
  {
    const res = Physics.Is_Circle_Collider(obj) || Physics.Is_Box_Collider(obj);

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
   * Computes the static fluid breakaway force threshold (`mu_static * mass`) for a body.
   * Returns `0` for freely floating bodies with no static friction.
   *
   * @param {Object} obj - Physics body.
   * @returns {number} Minimum fluid drag force required to start moving from rest.
   */
  Get_Breakaway_Force(obj)
  {
    let res = 0;
    const mu_static = typeof obj?.mu_static === "number" && obj.mu_static > 0
      ? obj.mu_static
      : this.default_mu_static;

    if (mu_static > 0 && typeof obj?.mass === "number" && Number.isFinite(obj.mass) && obj.mass > 0)
    {
      res = mu_static * obj.mass;
    }

    return res;
  }

  /**
   * Computes the collision impulse threshold required to dislodge a body from rest.
   * Returns `Infinity` for static (`Infinity` mass) bodies, `0` if the body has no static
   * friction or is already moving above `sleep_speed`, and `mu_static * mass * impact_scale`
   * when locked at rest.
   *
   * @param {Object} obj - Physics body.
   * @returns {number} Collision breakaway impulse threshold.
   */
  Get_Breakaway_Impulse(obj)
  {
    let res = 0;
    const inv_mass = Physics.Get_Inv_Mass(obj);

    if (inv_mass === 0)
    {
      res = Infinity;
    }
    else
    {
      const breakaway_force = this.Get_Breakaway_Force(obj);
      if (breakaway_force > 0)
      {
        const sleep_speed = typeof obj.sleep_speed === "number" ? obj.sleep_speed : this.default_sleep_speed;
        const vx = typeof obj.vx === "number" ? obj.vx : 0;
        const vy = typeof obj.vy === "number" ? obj.vy : 0;
        const speed = Math.hypot(vx, vy);

        if (speed <= sleep_speed)
        {
          const impact_scale = typeof obj.impact_scale === "number" ? obj.impact_scale : this.default_impact_scale;
          res = breakaway_force * impact_scale;
        }
      }
    }

    return res;
  }

  /**
   * Integrates a single movable floating body against the fluid velocity field,
   * enforces static/kinetic friction breakaway thresholds, transfers dissipated
   * momentum into the fluid along its trajectory segment, and bounces it off
   * the game borders.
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
    const mu_kinetic = typeof obj.mu_kinetic === "number" && obj.mu_kinetic > 0
      ? obj.mu_kinetic
      : this.default_mu_kinetic;
    const sleep_speed = typeof obj.sleep_speed === "number" ? obj.sleep_speed : this.default_sleep_speed;
    const static_force = this.Get_Breakaway_Force(obj);

    const speed = Math.hypot(obj.vx, obj.vy);
    const rel_vx = obj.vx - fluid_vx;
    const rel_vy = obj.vy - fluid_vy;
    const rel_speed = Math.hypot(rel_vx, rel_vy);

    const drag_coeff = linear_drag + quad_drag * rel_speed;
    const drag_factor = Math.min(1, (drag_coeff / obj.mass) * dt_frames);
    const fluid_force_mag = drag_coeff * rel_speed;

    let lost_vx = 0;
    let lost_vy = 0;

    if (static_force > 0 && speed <= sleep_speed)
    {
      if (fluid_force_mag <= static_force)
      {
        obj.vx = 0;
        obj.vy = 0;
      }
      else
      {
        const excess_ratio = (fluid_force_mag - static_force) / fluid_force_mag;
        lost_vx = drag_factor * excess_ratio * rel_vx;
        lost_vy = drag_factor * excess_ratio * rel_vy;
        obj.vx -= lost_vx;
        obj.vy -= lost_vy;
      }
    }
    else
    {
      lost_vx = drag_factor * rel_vx;
      lost_vy = drag_factor * rel_vy;
      obj.vx -= lost_vx;
      obj.vy -= lost_vy;

      if (mu_kinetic > 0)
      {
        const new_speed = Math.hypot(obj.vx, obj.vy);
        const friction_dv = mu_kinetic * dt_frames;

        if (new_speed <= friction_dv)
        {
          obj.vx = 0;
          obj.vy = 0;
        }
        else
        {
          const scale = (new_speed - friction_dv) / new_speed;
          obj.vx *= scale;
          obj.vy *= scale;
        }
      }

      if (static_force > 0 && Math.hypot(obj.vx, obj.vy) <= sleep_speed && fluid_force_mag <= static_force)
      {
        obj.vx = 0;
        obj.vy = 0;
      }
    }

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
   * Computes overlap contact geometry between a circular body and an oriented
   * rectangular body (OBB). The returned normal `(nx, ny)` points from `box`
   * toward `circle`.
   *
   * @param {Object} circle - Circular collider with `x`, `y`, `r`.
   * @param {Object} box - Oriented rectangular collider with `x`, `y`, `length`, `thickness`, and optional `angle`.
   * @returns {{ nx: number, ny: number, overlap: number }|null} Contact manifold, or `null` if separated.
   */
  Compute_Circle_Box_Contact(circle, box)
  {
    let contact = null;
    const angle = typeof box.angle === "number" ? box.angle : 0;
    const cos_a = Math.cos(angle);
    const sin_a = Math.sin(angle);
    const half_l = box.length * 0.5;
    const half_t = box.thickness * 0.5;

    const dx = circle.x - box.x;
    const dy = circle.y - box.y;
    const lx = dx * cos_a + dy * sin_a;
    const ly = -dx * sin_a + dy * cos_a;

    const cx = Physics.Clamp(lx, -half_l, half_l);
    const cy = Physics.Clamp(ly, -half_t, half_t);

    const dlx = lx - cx;
    const dly = ly - cy;
    const dist_sq = dlx * dlx + dly * dly;

    if (dist_sq > 0)
    {
      if (dist_sq < circle.r * circle.r)
      {
        const dist = Math.sqrt(dist_sq);
        const lnx = dlx / dist;
        const lny = dly / dist;
        contact =
        {
          nx: lnx * cos_a - lny * sin_a,
          ny: lnx * sin_a + lny * cos_a,
          overlap: circle.r - dist
        };
      }
    }
    else
    {
      const pen_x = half_l - Math.abs(lx);
      const pen_y = half_t - Math.abs(ly);
      let lnx = 0;
      let lny = 0;
      let overlap = 0;

      if (pen_y <= pen_x)
      {
        lny = ly >= 0 ? 1 : -1;
        overlap = pen_y + circle.r;
      }
      else
      {
        lnx = lx >= 0 ? 1 : -1;
        overlap = pen_x + circle.r;
      }

      contact =
      {
        nx: lnx * cos_a - lny * sin_a,
        ny: lnx * sin_a + lny * cos_a,
        overlap
      };
    }

    return contact;
  }

  /**
   * Computes overlap contact geometry between two collidable bodies `a` and `b`
   * (supporting circle-circle and circle-box pairs). The returned normal `(nx, ny)`
   * always points from `a` toward `b`.
   *
   * @param {Object} a - First collidable body.
   * @param {Object} b - Second collidable body.
   * @returns {{ nx: number, ny: number, overlap: number }|null} Contact manifold, or `null` if separated.
   */
  Compute_Contact(a, b)
  {
    let contact = null;
    const a_circle = Physics.Is_Circle_Collider(a);
    const b_circle = Physics.Is_Circle_Collider(b);

    if (a_circle && b_circle)
    {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min_dist = a.r + b.r;
      const dist = Math.hypot(dx, dy);

      if (dist < min_dist)
      {
        contact =
        {
          nx: dist > 0 ? dx / dist : 0,
          ny: dist > 0 ? dy / dist : 1,
          overlap: min_dist - dist
        };
      }
    }
    else if (a_circle && Physics.Is_Box_Collider(b))
    {
      const c = this.Compute_Circle_Box_Contact(a, b);
      if (c)
      {
        contact = { nx: -c.nx, ny: -c.ny, overlap: c.overlap };
      }
    }
    else if (Physics.Is_Box_Collider(a) && b_circle)
    {
      contact = this.Compute_Circle_Box_Contact(b, a);
    }

    return contact;
  }

  /**
   * Resolves a single collision between bodies `a` and `b` (circle-circle or
   * circle-box) using inverse-mass positional separation, static breakaway impulse
   * checks, and elastic impulse reflection. Bodies locked by static friction act as
   * immovable until the collision impulse exceeds their breakaway threshold.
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
      const contact = this.Compute_Contact(a, b);

      if (contact)
      {
        collided = true;
        const { nx, ny, overlap } = contact;

        const avx = typeof a.vx === "number" ? a.vx : 0;
        const avy = typeof a.vy === "number" ? a.vy : 0;
        const bvx = typeof b.vx === "number" ? b.vx : 0;
        const bvy = typeof b.vy === "number" ? b.vy : 0;
        const rel_vn = (bvx - avx) * nx + (bvy - avy) * ny;

        const rest_a = typeof a.bounce_restitution === "number" ? a.bounce_restitution : this.default_restitution;
        const rest_b = typeof b.bounce_restitution === "number" ? b.bounce_restitution : this.default_restitution;
        const restitution = Math.min(rest_a, rest_b);
        const raw_impulse = rel_vn < 0 ? (-(1 + restitution) * rel_vn) / inv_mass_sum : 0;

        const break_a = this.Get_Breakaway_Impulse(a);
        const break_b = this.Get_Breakaway_Impulse(b);

        let eff_inv_a = inv_mass_a;
        let eff_inv_b = inv_mass_b;

        if (eff_inv_a > 0 && break_a > 0 && raw_impulse <= break_a)
        {
          eff_inv_a = 0;
        }
        if (eff_inv_b > 0 && break_b > 0 && raw_impulse <= break_b)
        {
          eff_inv_b = 0;
        }

        const eff_inv_sum = eff_inv_a + eff_inv_b;
        const sep_inv_a = eff_inv_sum > 0 ? eff_inv_a : inv_mass_a;
        const sep_inv_b = eff_inv_sum > 0 ? eff_inv_b : inv_mass_b;
        const sep_sum = sep_inv_a + sep_inv_b;

        if (sep_inv_a > 0)
        {
          const share_a = sep_inv_a / sep_sum;
          a.x -= nx * overlap * share_a;
          a.y -= ny * overlap * share_a;
        }
        if (sep_inv_b > 0)
        {
          const share_b = sep_inv_b / sep_sum;
          b.x += nx * overlap * share_b;
          b.y += ny * overlap * share_b;
        }

        if (rel_vn < 0 && eff_inv_sum > 0)
        {
          const impulse = (-(1 + restitution) * rel_vn) / eff_inv_sum;

          if (eff_inv_a > 0)
          {
            const j_a = break_a > 0 ? Math.max(0, impulse - break_a) : impulse;
            a.vx -= j_a * eff_inv_a * nx;
            a.vy -= j_a * eff_inv_a * ny;
          }
          if (eff_inv_b > 0)
          {
            const j_b = break_b > 0 ? Math.max(0, impulse - break_b) : impulse;
            b.vx += j_b * eff_inv_b * nx;
            b.vy += j_b * eff_inv_b * ny;
          }
        }
      }
    }

    return collided;
  }
}

export default Physics;
