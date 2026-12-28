/**
 * Unified 2D fluid dynamics and rigid-body physics engine for Nauti-Cats.
 *
 * Combines a MAC-grid Eulerian incompressible fluid solver (adapted from
 * Matthias Müller's Ten Minute Physics #17, MIT License) with general fluid-body
 * integration and rigid-body collision resolution:
 * - Fluid grid (`u`, `v`, `p`, `s`, `m`) with world-to-grid scaling, obstacle
 *   rasterization (circles and oriented rectangles), and queued velocity/dye boosts.
 * - Movable body integration for any object declaring finite positive `mass`
 *   alongside `x`, `y`, `vx`, and `vy` (static/kinetic friction breakaway,
 *   mass-scaled hydrodynamic drag, two-way wake momentum transfer, border bounce).
 * - Pairwise rigid-body collision resolution across circle and oriented box colliders
 *   (including immovable static obstacles with `mass = Infinity`).
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number} density - Fluid density used by pressure projection.
 * @property {number} gravity - Vertical gravitational acceleration for fluid integration.
 * @property {number} over_relaxation - Gauss-Seidel over-relaxation factor (1.0..1.99).
 * @property {number} dt - Fluid simulation timestep.
 * @property {number} vel_scale - Multiplier converting boost impulses into fluid velocity.
 * @property {number} wake_vel_scale - Conversion factor scaling world-space body wake momentum into solver velocity source units.
 * @property {number} max_wake_vel - Maximum velocity source magnitude a single body's wake may inject per step.
 * @property {number} max_source_vel - Maximum per-cell velocity source magnitude in `u_src`/`v_src`.
 * @property {number} max_fluid_vel - Hard cap on staggered fluid grid velocity (`u`, `v`) for numerical stability.
 * @property {number} vel_damping - Per-step fluid velocity damping multiplier (`0..1`) preventing energy buildup.
 * @property {number} iteration_count - Gauss-Seidel projection iterations per step (1..100).
 * @property {number} grid_width - Interior fluid grid width in cells.
 * @property {number} grid_height - Interior fluid grid height in cells.
 * @property {number} num_x - Padded grid width (`grid_width + 2`).
 * @property {number} num_y - Padded grid height / column stride (`grid_height + 2`).
 * @property {number} num_cells - Total padded cell count (`num_x * num_y`).
 * @property {number} h - Grid cell spacing (`1 / max(grid_width, grid_height)`).
 * @property {number} world_width - Play-area width in `objs_canvas` world pixels.
 * @property {number} world_height - Play-area height in `objs_canvas` world pixels.
 * @property {Float32Array|null} u - Staggered horizontal fluid velocity buffer.
 * @property {Float32Array|null} v - Staggered vertical fluid velocity buffer.
 * @property {Float32Array|null} new_u - Scratch horizontal velocity buffer for advection.
 * @property {Float32Array|null} new_v - Scratch vertical velocity buffer for advection.
 * @property {Float32Array|null} p - Fluid pressure buffer.
 * @property {Float32Array|null} s - Fluid cell solid mask (`1.0` fluid, `0.0` solid obstacle/wall).
 * @property {Float32Array|null} m - Scalar fluid dye/density buffer.
 * @property {Float32Array|null} new_m - Scratch dye buffer for advection.
 * @property {Float32Array|null} u_src - Per-step cell-centered horizontal velocity source buffer.
 * @property {Float32Array|null} v_src - Per-step cell-centered vertical velocity source buffer.
 * @property {Float32Array|null} m_src - Per-step cell-centered dye source buffer.
 * @property {Array<Object>} fluid_boosts - Queued world-space fluid velocity and dye impulses.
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
  static U_FIELD = 0;
  static V_FIELD = 1;
  static S_FIELD = 2;

  /**
   * Initializes the unified Physics system (fluid grid + rigid-body defaults).
   *
   * @param {Object} ctx - Game context containing class references.
   * @param {Object} [options] - Optional fluid simulation configuration.
   * @param {number} [options.width=128] - Interior fluid grid width in cells.
   * @param {number} [options.height=128] - Interior fluid grid height in cells.
   * @param {number} [options.world_width=1000] - World play-area width in pixels.
   * @param {number} [options.world_height=1000] - World play-area height in pixels.
   * @param {number} [options.iterations=15] - Gauss-Seidel projection iterations (1..100).
   * @param {number} [options.dt=0.1] - Fluid simulation timestep.
   * @param {number} [options.density=1000] - Fluid density.
   * @param {number} [options.gravity=0] - Vertical fluid gravitational acceleration.
   * @param {number} [options.over_relaxation=1.9] - Over-relaxation factor (1.0..1.99).
   * @param {number} [options.vel_scale=1.0] - Multiplier converting boost impulses into fluid velocity.
   */
  constructor(ctx, options = {})
  {
    this.ctx = ctx;

    // Fluid solver parameters
    this.density = options.density ?? 1000.0;
    this.gravity = options.gravity ?? 0.0;
    this.over_relaxation = options.over_relaxation ?? 1.9;
    this.dt = options.dt ?? 0.1;
    this.vel_scale = options.vel_scale ?? 1.0;
    this.wake_vel_scale = options.wake_vel_scale ?? 0.7;
    this.max_wake_vel = options.max_wake_vel ?? 7.5;
    this.max_source_vel = options.max_source_vel ?? 7.5;
    this.max_fluid_vel = options.max_fluid_vel ?? 0.45;
    this.vel_damping = options.vel_damping ?? 1.0;
    this.iteration_count = 15;

    this.grid_width = 0;
    this.grid_height = 0;
    this.num_x = 0;
    this.num_y = 0;
    this.num_cells = 0;
    this.h = 1.0;

    this.world_width = options.world_width ?? 1000;
    this.world_height = options.world_height ?? 1000;

    this.u = null;
    this.v = null;
    this.new_u = null;
    this.new_v = null;
    this.p = null;
    this.s = null;
    this.m = null;
    this.new_m = null;
    this.u_src = null;
    this.v_src = null;
    this.m_src = null;

    this.fluid_boosts = [];

    // Rigid-body & fluid-body coupling defaults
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

    if (options.iterations !== undefined)
    {
      this.Set_Iterations(options.iterations);
    }

    const init_width = options.width ?? 128;
    const init_height = options.height ?? init_width;
    this.Set_Resolution(init_width, init_height);
  }

  // Static Predicates & Helpers ==================================================================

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

  // Fluid Configuration & Reset ==================================================================

  /**
   * Sets the interior fluid grid dimensions and resets all simulation buffers.
   *
   * @param {number} width - Interior grid width in cells (positive integer).
   * @param {number} [height=width] - Interior grid height in cells (positive integer).
   * @returns {boolean} True if resolution changed, false otherwise.
   */
  Set_Resolution(width, height = width)
  {
    let changed = false;
    const valid =
      Number.isInteger(width) &&
      Number.isInteger(height) &&
      width > 0 &&
      height > 0 &&
      width * height < 1000000;

    if (valid && (width !== this.grid_width || height !== this.grid_height))
    {
      this.grid_width = width;
      this.grid_height = height;
      this.Reset_Fluid();
      changed = true;
    }

    return changed;
  }

  /**
   * Sets the logical world play-area dimensions used to map world coordinates to fluid grid cells.
   *
   * @param {number} width - World width in `objs_canvas` pixels.
   * @param {number} height - World height in `objs_canvas` pixels.
   */
  Set_World_Size(width, height)
  {
    if (Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0)
    {
      this.world_width = width;
      this.world_height = height;
    }
  }

  /**
   * Sets the number of Gauss-Seidel pressure projection iterations (clamped to `1..100`).
   *
   * @param {number} iters - Integer iteration count in `[1, 100]`.
   */
  Set_Iterations(iters)
  {
    if (Number.isInteger(iters) && iters > 0 && iters <= 100)
    {
      this.iteration_count = iters;
    }
  }

  /**
   * Sets the Gauss-Seidel over-relaxation factor (`1.0 <= value < 2.0`).
   *
   * @param {number} value - Over-relaxation factor.
   */
  Set_Over_Relaxation(value)
  {
    if (Number.isFinite(value) && value >= 1.0 && value < 2.0)
    {
      this.over_relaxation = value;
    }
  }

  /**
   * Sets the fluid simulation timestep (positive finite number).
   *
   * @param {number} dt - Timestep duration.
   */
  Set_Time_Step(dt)
  {
    if (Number.isFinite(dt) && dt > 0)
    {
      this.dt = dt;
    }
  }

  /**
   * Sets vertical fluid gravitational acceleration.
   *
   * @param {number} gravity - Vertical acceleration.
   */
  Set_Gravity(gravity)
  {
    if (Number.isFinite(gravity))
    {
      this.gravity = gravity;
    }
  }

  /**
   * Updates fluid wake coupling and velocity clamping limits at runtime.
   * Any omitted field keeps its current value; setting a cap (`max_wake_vel`,
   * `max_source_vel`, or `max_fluid_vel`) to `0` disables that cap.
   *
   * @param {Object} limits - Partial limits configuration.
   * @param {number} [limits.wake_vel_scale] - Multiplier converting body wake momentum to solver source units (`>= 0`).
   * @param {number} [limits.max_wake_vel] - Per-body wake velocity cap (`>= 0`, `0` = uncapped).
   * @param {number} [limits.max_source_vel] - Per-cell source velocity cap (`>= 0`, `0` = uncapped).
   * @param {number} [limits.max_fluid_vel] - Hard fluid grid velocity cap (`>= 0`, `0` = uncapped).
   * @param {number} [limits.vel_damping] - Per-step velocity damping factor in `(0, 1]`.
   */
  Set_Fluid_Limits(limits = {})
  {
    if (limits && typeof limits === "object")
    {
      if (typeof limits.wake_vel_scale === "number" && Number.isFinite(limits.wake_vel_scale) && limits.wake_vel_scale >= 0)
      {
        this.wake_vel_scale = limits.wake_vel_scale;
      }
      if (typeof limits.max_wake_vel === "number" && Number.isFinite(limits.max_wake_vel) && limits.max_wake_vel >= 0)
      {
        this.max_wake_vel = limits.max_wake_vel;
      }
      if (typeof limits.max_source_vel === "number" && Number.isFinite(limits.max_source_vel) && limits.max_source_vel >= 0)
      {
        this.max_source_vel = limits.max_source_vel;
      }
      if (typeof limits.max_fluid_vel === "number" && Number.isFinite(limits.max_fluid_vel) && limits.max_fluid_vel >= 0)
      {
        this.max_fluid_vel = limits.max_fluid_vel;
      }
      if (typeof limits.vel_damping === "number" && Number.isFinite(limits.vel_damping) && limits.vel_damping > 0 && limits.vel_damping <= 1)
      {
        this.vel_damping = limits.vel_damping;
      }
    }
  }

  /**
   * Clears all fluid buffers and queued boosts, initializing a closed-box solid wall mask
   * (`s = 1.0` interior fluid cells, `s = 0.0` 1-cell border).
   */
  Reset_Fluid()
  {
    const new_num_x = this.grid_width + 2;
    const new_num_y = this.grid_height + 2;
    const new_num_cells = new_num_x * new_num_y;

    this.h = 1.0 / Math.max(this.grid_width, this.grid_height);
    this.fluid_boosts = [];

    if (!this.u || this.num_cells !== new_num_cells)
    {
      this.num_x = new_num_x;
      this.num_y = new_num_y;
      this.num_cells = new_num_cells;

      this.u = new Float32Array(this.num_cells);
      this.v = new Float32Array(this.num_cells);
      this.new_u = new Float32Array(this.num_cells);
      this.new_v = new Float32Array(this.num_cells);
      this.p = new Float32Array(this.num_cells);
      this.s = new Float32Array(this.num_cells);
      this.m = new Float32Array(this.num_cells);
      this.new_m = new Float32Array(this.num_cells);
      this.u_src = new Float32Array(this.num_cells);
      this.v_src = new Float32Array(this.num_cells);
      this.m_src = new Float32Array(this.num_cells);
    }
    else
    {
      this.u.fill(0);
      this.v.fill(0);
      this.new_u.fill(0);
      this.new_v.fill(0);
      this.p.fill(0);
      this.s.fill(0);
      this.m.fill(0);
      this.new_m.fill(0);
      this.u_src.fill(0);
      this.v_src.fill(0);
      this.m_src.fill(0);
    }

    this.Clear_Obstacles();
  }

  // Fluid Coordinate Mapping & Sampling ==========================================================

  /**
   * Maps a 2D point from world coordinates (`objs_canvas` pixels) to interior fluid grid coordinates.
   *
   * @param {number} wx - World X coordinate.
   * @param {number} wy - World Y coordinate.
   * @param {boolean} [as_int=false] - When true, truncates output coordinates to integers.
   * @returns {{ x: number, y: number }} Grid coordinate in `[0, grid_width] x [0, grid_height]`.
   */
  World_To_Grid(wx, wy, as_int = false)
  {
    const scale_x = this.world_width > 0 ? this.grid_width / this.world_width : 0;
    const scale_y = this.world_height > 0 ? this.grid_height / this.world_height : 0;
    const res =
    {
      x: wx * scale_x,
      y: wy * scale_y
    };

    if (as_int)
    {
      res.x = Math.trunc(res.x);
      res.y = Math.trunc(res.y);
    }

    return res;
  }

  /**
   * Clamps interior grid coordinates `(x, y)` into `[0, grid_width - 1] x [0, grid_height - 1]`
   * and maps them to the padded column-major buffer index `(i * num_y + j)`.
   *
   * @param {number} x - Interior grid X coordinate.
   * @param {number} y - Interior grid Y coordinate.
   * @returns {number} Padded buffer index, or `-1` if coordinates are non-finite.
   */
  Get_Cell_Index(x, y)
  {
    let res = -1;
    if (Number.isFinite(x) && Number.isFinite(y) && this.grid_width > 0 && this.grid_height > 0)
    {
      let ix = x | 0;
      let iy = y | 0;
      if (ix < 0) ix = 0;
      else if (ix >= this.grid_width) ix = this.grid_width - 1;
      if (iy < 0) iy = 0;
      else if (iy >= this.grid_height) iy = this.grid_height - 1;

      res = (ix + 1) * this.num_y + (iy + 1);
    }

    return res;
  }

  /**
   * Gets fluid dye density at interior grid cell `(x, y)`.
   *
   * @param {number} x - Interior grid X index in `[0, grid_width - 1]`.
   * @param {number} y - Interior grid Y index in `[0, grid_height - 1]`.
   * @returns {number} Dye density value.
   */
  Get_Density(x, y)
  {
    const idx = this.Get_Cell_Index(x, y);
    const res = idx !== -1 ? this.m[idx] : 0;

    return res;
  }

  /**
   * Gets cell-centered horizontal fluid velocity at interior grid cell `(x, y)` by
   * averaging left and right staggered MAC faces.
   *
   * @param {number} x - Interior grid X index in `[0, grid_width - 1]`.
   * @param {number} y - Interior grid Y index in `[0, grid_height - 1]`.
   * @returns {number} Horizontal velocity.
   */
  Get_X_Velocity(x, y)
  {
    const idx = this.Get_Cell_Index(x, y);
    const res = idx !== -1 ? 0.5 * (this.u[idx] + this.u[idx + this.num_y]) : 0;

    return res;
  }

  /**
   * Gets cell-centered vertical fluid velocity at interior grid cell `(x, y)` by
   * averaging top and bottom staggered MAC faces.
   *
   * @param {number} x - Interior grid X index in `[0, grid_width - 1]`.
   * @param {number} y - Interior grid Y index in `[0, grid_height - 1]`.
   * @returns {number} Vertical velocity.
   */
  Get_Y_Velocity(x, y)
  {
    const idx = this.Get_Cell_Index(x, y);
    const res = idx !== -1 ? 0.5 * (this.v[idx] + this.v[idx + 1]) : 0;

    return res;
  }

  /**
   * Samples the fluid velocity at world coordinates `(wx, wy)` scaled to `objs_canvas`
   * pixels per 60 FPS frame (`velocity * 100`).
   *
   * @param {number} wx - World X coordinate.
   * @param {number} wy - World Y coordinate.
   * @returns {{ vx: number, vy: number }} Fluid velocity vector in world pixel units.
   */
  Sample_Velocity(wx, wy)
  {
    const pos = this.World_To_Grid(wx, wy, true);
    const res =
    {
      vx: this.Get_X_Velocity(pos.x, pos.y) * 100,
      vy: this.Get_Y_Velocity(pos.x, pos.y) * 100
    };

    return res;
  }

  // Fluid Obstacles ==============================================================================

  /**
   * Resets all interior cells of the solid obstacle mask (`this.s`) back to open fluid (`1.0`),
   * preserving the 1-cell closed outer boundary walls (`0.0`).
   */
  Clear_Obstacles()
  {
    const n = this.num_y;
    for (let i = 1; i <= this.grid_width; i++)
    {
      const col = i * n;
      for (let j = 1; j <= this.grid_height; j++)
      {
        this.s[col + j] = 1.0;
      }
    }
  }

  /**
   * Marks cells inside a circular region (in interior grid coordinates) as solid obstacles
   * so fluid flows around them.
   *
   * @param {number} cx - Circle center X in `[0, grid_width]`.
   * @param {number} cy - Circle center Y in `[0, grid_height]`.
   * @param {number} radius - Circle radius in grid cells.
   */
  Set_Circle_Obstacle_Grid(cx, cy, radius)
  {
    if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(radius) && radius > 0)
    {
      const n = this.num_y;
      const r2 = radius * radius;

      for (let x = 0; x < this.grid_width; x++)
      {
        const i = x + 1;
        const dx = (x + 0.5) - cx;
        for (let y = 0; y < this.grid_height; y++)
        {
          const j = y + 1;
          const dy = (y + 0.5) - cy;
          if (dx * dx + dy * dy < r2)
          {
            const idx = i * n + j;
            this.s[idx] = 0.0;
            this.m[idx] = 0.0;
            this.u[idx] = 0.0;
            this.u[idx + n] = 0.0;
            this.v[idx] = 0.0;
            this.v[idx + 1] = 0.0;
          }
        }
      }
    }
  }

  /**
   * Marks cells inside an oriented rectangular region (in interior grid coordinates)
   * as solid obstacles so fluid channels along and deflects off thin walls at any angle.
   * Enforces a minimum half-thickness of `0.75` cells so thin diagonal walls remain watertight.
   *
   * @param {number} cx - Rectangle center X in `[0, grid_width]`.
   * @param {number} cy - Rectangle center Y in `[0, grid_height]`.
   * @param {number} length - Rectangle length along its local X axis in grid cells.
   * @param {number} thickness - Rectangle thickness along its local Y axis in grid cells.
   * @param {number} [angle=0] - Orientation angle in radians.
   */
  Set_Rect_Obstacle_Grid(cx, cy, length, thickness, angle = 0)
  {
    const valid =
      Number.isFinite(cx) &&
      Number.isFinite(cy) &&
      Number.isFinite(length) &&
      length > 0 &&
      Number.isFinite(thickness) &&
      thickness > 0 &&
      Number.isFinite(angle);

    if (valid)
    {
      const n = this.num_y;
      const half_l = length * 0.5;
      const half_t = Math.max(thickness * 0.5, 0.75);
      const cos_a = Math.cos(angle);
      const sin_a = Math.sin(angle);

      const bound_x = Math.abs(cos_a) * half_l + Math.abs(sin_a) * half_t;
      const bound_y = Math.abs(sin_a) * half_l + Math.abs(cos_a) * half_t;

      const min_x = Math.max(0, Math.floor(cx - bound_x));
      const max_x = Math.min(this.grid_width - 1, Math.ceil(cx + bound_x));
      const min_y = Math.max(0, Math.floor(cy - bound_y));
      const max_y = Math.min(this.grid_height - 1, Math.ceil(cy + bound_y));

      for (let x = min_x; x <= max_x; x++)
      {
        const i = x + 1;
        const dx = (x + 0.5) - cx;
        for (let y = min_y; y <= max_y; y++)
        {
          const dy = (y + 0.5) - cy;
          const lx = dx * cos_a + dy * sin_a;
          const ly = -dx * sin_a + dy * cos_a;

          if (Math.abs(lx) <= half_l && Math.abs(ly) <= half_t)
          {
            const idx = i * n + (y + 1);
            this.s[idx] = 0.0;
            this.m[idx] = 0.0;
            this.u[idx] = 0.0;
            this.u[idx + n] = 0.0;
            this.v[idx] = 0.0;
            this.v[idx + 1] = 0.0;
          }
        }
      }
    }
  }

  /**
   * Registers a circular solid fluid obstacle given in world (`objs_canvas`) coordinates.
   *
   * @param {number} wx - World center X coordinate.
   * @param {number} wy - World center Y coordinate.
   * @param {number} wr - World obstacle radius.
   */
  Add_Circle_Obstacle(wx, wy, wr)
  {
    if (this.world_width > 0 && this.world_height > 0 && Number.isFinite(wr) && wr > 0)
    {
      const pos = this.World_To_Grid(wx, wy, false);
      const radius = wr * (this.grid_width / this.world_width);
      this.Set_Circle_Obstacle_Grid(pos.x, pos.y, radius);
    }
  }

  /**
   * Registers an oriented rectangular solid fluid obstacle given in world (`objs_canvas`) coordinates.
   *
   * @param {number} wx - World center X coordinate.
   * @param {number} wy - World center Y coordinate.
   * @param {number} w_length - World rectangle length along its local X axis.
   * @param {number} w_thickness - World rectangle thickness along its local Y axis.
   * @param {number} [angle=0] - Orientation angle in radians.
   */
  Add_Rect_Obstacle(wx, wy, w_length, w_thickness, angle = 0)
  {
    if (this.world_width > 0 && this.world_height > 0 && Number.isFinite(w_length) && Number.isFinite(w_thickness))
    {
      const pos = this.World_To_Grid(wx, wy, false);
      const sx = this.grid_width / this.world_width;
      const sy = this.grid_height / this.world_height;
      const cos_a = Math.cos(angle);
      const sin_a = Math.sin(angle);
      const grid_length = w_length * Math.hypot(cos_a * sx, sin_a * sy);
      const grid_thickness = w_thickness * Math.hypot(-sin_a * sx, cos_a * sy);
      const grid_angle = Math.atan2(sin_a * sy, cos_a * sx);

      this.Set_Rect_Obstacle_Grid(pos.x, pos.y, grid_length, grid_thickness, grid_angle);
    }
  }

  /**
   * Clears interior fluid obstacles and re-rasterizes every active object marked with
   * `is_fluid_obstacle = true` in `objs`.
   *
   * @param {Array<Object|null>} objs - Active level game objects array.
   * @param {HTMLElement|null} [canvas=null] - Optional host canvas passed to `obj.Init(canvas)`.
   */
  Rebuild_Obstacles(objs, canvas = null)
  {
    this.Clear_Obstacles();

    if (Array.isArray(objs))
    {
      for (let i = 0; i < objs.length; i++)
      {
        const obj = objs[i];
        if (obj?.is_fluid_obstacle)
        {
          if (canvas && typeof obj.Init === "function")
          {
            obj.Init(canvas);
          }
          else if (Physics.Is_Box_Collider(obj))
          {
            this.Add_Rect_Obstacle(obj.x, obj.y, obj.length, obj.thickness, obj.angle || 0);
          }
          else if (typeof obj.x === "number" && typeof obj.y === "number")
          {
            const radius = typeof obj.obstacle_r === "number" ? obj.obstacle_r : obj.r;
            if (typeof radius === "number" && radius > 0)
            {
              this.Add_Circle_Obstacle(obj.x, obj.y, radius);
            }
          }
        }
      }
    }
  }

  // Fluid Impulses & Source Injection ============================================================

  /**
   * Queues a directional fluid velocity and dye impulse stamped continuously along
   * the segment `(x0, y0) -> (x1, y1)` in world (`objs_canvas`) coordinates.
   *
   * @param {number} x0 - Segment start X coordinate in world pixels.
   * @param {number} y0 - Segment start Y coordinate in world pixels.
   * @param {number} x1 - Segment end X coordinate in world pixels.
   * @param {number} y1 - Segment end Y coordinate in world pixels.
   * @param {number} vx - Horizontal fluid velocity impulse.
   * @param {number} vy - Vertical fluid velocity impulse.
   * @param {number} [density=100] - Dye density injected into the fluid.
   * @param {number} [radius=1] - Brush radius in fluid grid cells.
   * @param {number} [frames=1] - Number of simulation frames to sustain the boost.
   */
  Add_Fluid_Segment(x0, y0, x1, y1, vx, vy, density = 100, radius = 1, frames = 1)
  {
    this.fluid_boosts.push(
    {
      x0,
      y0,
      x1,
      y1,
      vx,
      vy,
      density,
      radius,
      remaining_frames: frames
    });
  }

  /**
   * Queues a directional fluid velocity and dye impulse centered at `(x, y)` in world pixels.
   *
   * @param {number} x - Impulse X coordinate in world pixels.
   * @param {number} y - Impulse Y coordinate in world pixels.
   * @param {number} vx - Horizontal fluid velocity impulse.
   * @param {number} vy - Vertical fluid velocity impulse.
   * @param {number} [density=100] - Dye density injected into the fluid.
   * @param {number} [radius=3] - Nozzle radius in fluid grid cells.
   * @param {number} [frames=6] - Number of simulation frames to sustain the boost.
   */
  Add_Fluid_Boost(x, y, vx, vy, density = 100, radius = 3, frames = 6)
  {
    this.Add_Fluid_Segment(x, y, x, y, vx, vy, density, radius, frames);
  }

  /**
   * Clears per-step source buffers, stamps all active queued fluid boosts into
   * `u_src`, `v_src`, and `m_src`, and retires completed boosts.
   */
  Apply_Fluid_Boosts()
  {
    this.m_src.fill(0);
    this.u_src.fill(0);
    this.v_src.fill(0);

    if (this.fluid_boosts.length > 0 && this.world_width > 0 && this.world_height > 0)
    {
      const next_boosts = [];

      for (let b = 0; b < this.fluid_boosts.length; b++)
      {
        const boost = this.fluid_boosts[b];
        const p0 = this.World_To_Grid(boost.x0, boost.y0, false);
        const p1 = this.World_To_Grid(boost.x1, boost.y1, false);
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
        const r = Math.max(0, Math.round(boost.radius));
        const r2 = r * r;

        for (let s = 0; s <= steps; s++)
        {
          const t = s / steps;
          const cx = Math.trunc(p0.x + dx * t);
          const cy = Math.trunc(p0.y + dy * t);

          for (let ox = -r; ox <= r; ox++)
          {
            for (let oy = -r; oy <= r; oy++)
            {
              if (ox * ox + oy * oy <= r2)
              {
                const idx = this.Get_Cell_Index(cx + ox, cy + oy);
                if (idx !== -1)
                {
                  const max_src = this.max_source_vel;
                  this.u_src[idx] = max_src > 0 ? Physics.Clamp(boost.vx, -max_src, max_src) : boost.vx;
                  this.v_src[idx] = max_src > 0 ? Physics.Clamp(boost.vy, -max_src, max_src) : boost.vy;
                  this.m_src[idx] = boost.density;
                }
              }
            }
          }
        }

        boost.remaining_frames--;
        if (boost.remaining_frames > 0)
        {
          next_boosts.push(boost);
        }
      }

      this.fluid_boosts = next_boosts;
    }
  }

  /**
   * Transfers cell-centered density and velocity impulses from the source buffers
   * into the staggered MAC-grid fields, keeping solid wall faces zero.
   *
   * @param {number} dt - Fluid simulation timestep.
   */
  Apply_Sources(dt)
  {
    const n = this.num_y;
    const half_vel_dt = 0.5 * dt * this.vel_scale;

    for (let i = 1; i <= this.grid_width; i++)
    {
      const col = i * n;
      for (let j = 1; j <= this.grid_height; j++)
      {
        const idx = col + j;
        if (this.s[idx] !== 0.0)
        {
          const dm = this.m_src[idx];
          if (dm !== 0.0)
          {
            this.m[idx] += dt * dm;
          }

          const du = this.u_src[idx];
          if (du !== 0.0)
          {
            const impulse = half_vel_dt * du;
            if (this.s[idx - n] !== 0.0)
            {
              this.u[idx] += impulse;
            }
            if (this.s[idx + n] !== 0.0)
            {
              this.u[idx + n] += impulse;
            }
          }

          const dv = this.v_src[idx];
          if (dv !== 0.0)
          {
            const impulse = half_vel_dt * dv;
            if (this.s[idx - 1] !== 0.0)
            {
              this.v[idx] += impulse;
            }
            if (this.s[idx + 1] !== 0.0)
            {
              this.v[idx + 1] += impulse;
            }
          }
        }
      }
    }
  }

  // MAC-Grid Eulerian Fluid Solver ===============================================================

  /**
   * Applies gravitational acceleration to vertical velocities in open fluid cells.
   *
   * @param {number} dt - Timestep.
   * @param {number} gravity - Vertical acceleration.
   */
  Integrate_Fluid(dt, gravity)
  {
    if (gravity !== 0.0)
    {
      const n = this.num_y;
      for (let i = 1; i < this.num_x; i++)
      {
        for (let j = 1; j < this.num_y - 1; j++)
        {
          if (this.s[i * n + j] !== 0.0 && this.s[i * n + j - 1] !== 0.0)
          {
            this.v[i * n + j] += gravity * dt;
          }
        }
      }
    }
  }

  /**
   * Enforces divergence-free fluid velocity using Gauss-Seidel projection with over-relaxation.
   *
   * @param {number} num_iters - Number of projection iterations.
   * @param {number} dt - Timestep.
   * @param {number} [over_relaxation=this.over_relaxation] - Over-relaxation factor.
   */
  Solve_Incompressibility(num_iters, dt, over_relaxation = this.over_relaxation)
  {
    const n = this.num_y;
    const cp = this.density * this.h / dt;

    for (let iter = 0; iter < num_iters; iter++)
    {
      for (let i = 1; i < this.num_x - 1; i++)
      {
        for (let j = 1; j < this.num_y - 1; j++)
        {
          const idx = i * n + j;
          if (this.s[idx] !== 0.0)
          {
            const sx0 = this.s[(i - 1) * n + j];
            const sx1 = this.s[(i + 1) * n + j];
            const sy0 = this.s[i * n + j - 1];
            const sy1 = this.s[i * n + j + 1];
            const s = sx0 + sx1 + sy0 + sy1;

            if (s !== 0.0)
            {
              const div =
                this.u[(i + 1) * n + j] - this.u[idx] +
                this.v[idx + 1] - this.v[idx];

              let p = -div / s;
              p *= over_relaxation;
              this.p[idx] += cp * p;

              this.u[idx] -= sx0 * p;
              this.u[(i + 1) * n + j] += sx1 * p;
              this.v[idx] -= sy0 * p;
              this.v[idx + 1] += sy1 * p;
            }
          }
        }
      }
    }
  }

  /**
   * Copies interior tangential fluid velocities and dye density to outer boundary cells.
   */
  Extrapolate_Fluid()
  {
    const n = this.num_y;
    const last_x = this.num_x - 1;
    const last_y = this.num_y - 1;

    for (let i = 0; i < this.num_x; i++)
    {
      const col = i * n;
      this.u[col + 0] = this.u[col + 1];
      this.u[col + last_y] = this.u[col + last_y - 1];
      this.m[col + 0] = this.m[col + 1];
      this.m[col + last_y] = this.m[col + last_y - 1];
    }

    for (let j = 0; j < this.num_y; j++)
    {
      this.v[0 * n + j] = this.v[1 * n + j];
      this.v[last_x * n + j] = this.v[(last_x - 1) * n + j];
      this.m[0 * n + j] = this.m[1 * n + j];
      this.m[last_x * n + j] = this.m[(last_x - 1) * n + j];
    }
  }

  /**
   * Bilinearly samples a staggered fluid field (`U_FIELD`, `V_FIELD`, or `S_FIELD`)
   * at normalized solver coordinates `(x, y)`.
   *
   * @param {number} x - Solver X coordinate.
   * @param {number} y - Solver Y coordinate.
   * @param {number} field - Field selector (`Physics.U_FIELD`, `Physics.V_FIELD`, or `Physics.S_FIELD`).
   * @returns {number} Interpolated field value.
   */
  Sample_Field(x, y, field)
  {
    const n = this.num_y;
    const h = this.h;
    const h1 = 1.0 / h;
    const h2 = 0.5 * h;

    const cx = Math.max(Math.min(x, this.num_x * h), h);
    const cy = Math.max(Math.min(y, this.num_y * h), h);

    let dx = 0.0;
    let dy = 0.0;
    let f = this.m;

    if (field === Physics.U_FIELD)
    {
      f = this.u;
      dy = h2;
    }
    else if (field === Physics.V_FIELD)
    {
      f = this.v;
      dx = h2;
    }
    else
    {
      f = this.m;
      dx = h2;
      dy = h2;
    }

    const x0 = Math.min(Math.floor((cx - dx) * h1), this.num_x - 1);
    const tx = ((cx - dx) - x0 * h) * h1;
    const x1 = Math.min(x0 + 1, this.num_x - 1);

    const y0 = Math.min(Math.floor((cy - dy) * h1), this.num_y - 1);
    const ty = ((cy - dy) - y0 * h) * h1;
    const y1 = Math.min(y0 + 1, this.num_y - 1);

    const sx = 1.0 - tx;
    const sy = 1.0 - ty;

    const val =
      sx * sy * f[x0 * n + y0] +
      tx * sy * f[x1 * n + y0] +
      tx * ty * f[x1 * n + y1] +
      sx * ty * f[x0 * n + y1];

    return val;
  }

  /**
   * Computes average horizontal velocity at the `v(i, j)` staggered face.
   *
   * @param {number} i - Padded grid X index.
   * @param {number} j - Padded grid Y index.
   * @returns {number} Averaged horizontal velocity.
   */
  Avg_U(i, j)
  {
    const n = this.num_y;
    const res =
      (
        this.u[i * n + j - 1] + this.u[i * n + j] +
        this.u[(i + 1) * n + j - 1] + this.u[(i + 1) * n + j]
      ) * 0.25;

    return res;
  }

  /**
   * Computes average vertical velocity at the `u(i, j)` staggered face.
   *
   * @param {number} i - Padded grid X index.
   * @param {number} j - Padded grid Y index.
   * @returns {number} Averaged vertical velocity.
   */
  Avg_V(i, j)
  {
    const n = this.num_y;
    const res =
      (
        this.v[(i - 1) * n + j] + this.v[i * n + j] +
        this.v[(i - 1) * n + j + 1] + this.v[i * n + j + 1]
      ) * 0.25;

    return res;
  }

  /**
   * Semi-Lagrangian self-advection of staggered fluid velocity components `(u, v)`.
   *
   * @param {number} dt - Timestep.
   */
  Advect_Vel(dt)
  {
    this.new_u.set(this.u);
    this.new_v.set(this.v);

    const n = this.num_y;
    const h = this.h;
    const h2 = 0.5 * h;

    for (let i = 1; i < this.num_x; i++)
    {
      for (let j = 1; j < this.num_y; j++)
      {
        const idx = i * n + j;

        if (this.s[idx] !== 0.0 && this.s[(i - 1) * n + j] !== 0.0 && j < this.num_y - 1)
        {
          let x = i * h;
          let y = j * h + h2;
          const u = this.u[idx];
          const v = this.Avg_V(i, j);
          x = x - dt * u;
          y = y - dt * v;
          this.new_u[idx] = this.Sample_Field(x, y, Physics.U_FIELD);
        }

        if (this.s[idx] !== 0.0 && this.s[idx - 1] !== 0.0 && i < this.num_x - 1)
        {
          let x = i * h + h2;
          let y = j * h;
          const u = this.Avg_U(i, j);
          const v = this.v[idx];
          x = x - dt * u;
          y = y - dt * v;
          this.new_v[idx] = this.Sample_Field(x, y, Physics.V_FIELD);
        }
      }
    }

    this.u.set(this.new_u);
    this.v.set(this.new_v);
  }

  /**
   * Semi-Lagrangian advection of the scalar fluid dye/density field (`m`).
   *
   * @param {number} dt - Timestep.
   */
  Advect_Smoke(dt)
  {
    this.new_m.set(this.m);

    const n = this.num_y;
    const h = this.h;
    const h2 = 0.5 * h;

    for (let i = 1; i < this.num_x - 1; i++)
    {
      for (let j = 1; j < this.num_y - 1; j++)
      {
        const idx = i * n + j;
        if (this.s[idx] !== 0.0)
        {
          const u = (this.u[idx] + this.u[(i + 1) * n + j]) * 0.5;
          const v = (this.v[idx] + this.v[idx + 1]) * 0.5;
          const x = i * h + h2 - dt * u;
          const y = j * h + h2 - dt * v;

          this.new_m[idx] = this.Sample_Field(x, y, Physics.S_FIELD);
        }
      }
    }

    this.m.set(this.new_m);
  }

  /**
   * Clamps staggered fluid velocities (`u`, `v`) to `[-max_fluid_vel, max_fluid_vel]`,
   * sanitizes non-finite entries, and optionally applies gentle per-step viscous damping.
   *
   * @param {boolean} [apply_damping=false] - When true, scales velocities by `this.vel_damping`.
   */
  Clamp_Fluid_Velocities(apply_damping = false)
  {
    const damping = apply_damping && Number.isFinite(this.vel_damping) && this.vel_damping > 0 && this.vel_damping < 1
      ? this.vel_damping
      : 1.0;
    const max_vel = Number.isFinite(this.max_fluid_vel) && this.max_fluid_vel > 0
      ? this.max_fluid_vel
      : Infinity;

    for (let i = 0; i < this.num_cells; i++)
    {
      let u_val = this.u[i];
      let v_val = this.v[i];

      if (!Number.isFinite(u_val))
      {
        u_val = 0.0;
      }
      if (!Number.isFinite(v_val))
      {
        v_val = 0.0;
      }

      if (damping !== 1.0)
      {
        u_val *= damping;
        v_val *= damping;
      }

      if (max_vel !== Infinity)
      {
        u_val = Physics.Clamp(u_val, -max_vel, max_vel);
        v_val = Physics.Clamp(v_val, -max_vel, max_vel);
      }

      this.u[i] = u_val;
      this.v[i] = v_val;
    }
  }

  /**
   * Advances the Eulerian fluid simulation by one timestep: applies queued boosts,
   * integrates gravity, projects velocity to be divergence-free, extrapolates boundaries,
   * and advects velocity and dye density.
   */
  Step_Fluid()
  {
    this.Apply_Fluid_Boosts();
    this.Apply_Sources(this.dt);
    this.Clamp_Fluid_Velocities(false);
    this.Integrate_Fluid(this.dt, this.gravity);
    this.p.fill(0.0);
    this.Solve_Incompressibility(this.iteration_count, this.dt, this.over_relaxation);
    this.Extrapolate_Fluid();
    this.Advect_Vel(this.dt);
    this.Clamp_Fluid_Velocities(true);
    this.Advect_Smoke(this.dt);
  }

  // Coupled Simulation Step & Rigid-Body Physics =================================================

  /**
   * Advances the coupled fluid simulation and all movable bodies by one frame
   * (fluid step, hydrodynamic drag, wake transfer, border bounce, and pairwise
   * rigid-body collision resolution across `canvas.objs`).
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` or `Fluid_Editor` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Step(canvas, timestamp)
  {
    if (canvas)
    {
      if (typeof canvas.objs_canvas_sw === "number" && canvas.objs_canvas_sw > 0 &&
          typeof canvas.objs_canvas_sh === "number" && canvas.objs_canvas_sh > 0)
      {
        this.Set_World_Size(canvas.objs_canvas_sw, canvas.objs_canvas_sh);
      }

      this.Step_Fluid();

      if (Array.isArray(canvas.objs))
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

        this.Resolve_Collisions(canvas.objs, canvas);
      }
    }
  }

  /**
   * Selects the collision sound effect name based on the materials of two colliding bodies.
   *
   * @param {Object} a - First colliding body.
   * @param {Object} b - Second colliding body.
   * @returns {string} Sound effect name (`"bounce_wood"`, `"bounce_rock"`, or `"bounce_wall"`).
   */
  static Get_Collision_Sfx(a, b)
  {
    const name_a = a?.class_name || "";
    const name_b = b?.class_name || "";
    let res = "bounce_wall";

    if (name_a === "Barrel" || name_b === "Barrel")
    {
      res = "bounce_wood";
    }
    else if (
      name_a === "Rock" || name_b === "Rock" ||
      name_a === "Boulder" || name_b === "Boulder" ||
      name_a === "Jet" || name_b === "Jet"
    )
    {
      res = "bounce_rock";
    }

    return res;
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
    const world_w = typeof canvas?.objs_canvas_sw === "number" && canvas.objs_canvas_sw > 0
      ? canvas.objs_canvas_sw
      : this.world_width;
    const world_h = typeof canvas?.objs_canvas_sh === "number" && canvas.objs_canvas_sh > 0
      ? canvas.objs_canvas_sh
      : this.world_height;

    const fluid_vel = this.Sample_Velocity(obj.x, obj.y);
    const fluid_vx = fluid_vel.vx;
    const fluid_vy = fluid_vel.vy;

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

    const pre_bounce_speed = Math.hypot(obj.vx, obj.vy);
    const bounced = this.Handle_Border_Bounce(obj, world_w, world_h);
    if (bounced && pre_bounce_speed >= 1.5 && obj.class_name !== "Cat")
    {
      const intensity = Physics.Clamp((pre_bounce_speed - 1.2) / 14, 0.18, 1.0);
      canvas?.sfx?.Play?.("bounce_wall", { intensity });
    }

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

      const scale_x = world_w > 0 ? this.grid_width / world_w : 0;
      const scale_y = world_h > 0 ? this.grid_height / world_h : 0;
      const seg_cells = Math.hypot((obj.x - old_x) * scale_x, (obj.y - old_y) * scale_y);
      const cell_spread = Math.max(1, seg_cells);

      let boost_vx = (momentum_vx * coupling * this.wake_vel_scale) / cell_spread;
      let boost_vy = (momentum_vy * coupling * this.wake_vel_scale) / cell_spread;
      const boost_mag = Math.hypot(boost_vx, boost_vy);
      if (this.max_wake_vel > 0 && boost_mag > this.max_wake_vel)
      {
        const clamp_scale = this.max_wake_vel / boost_mag;
        boost_vx *= clamp_scale;
        boost_vy *= clamp_scale;
      }

      const boost_density = Math.min(max_density, momentum_mag * density_scale);

      this.Add_Fluid_Segment(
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
   * Resolves all pairwise collisions among collidable objects in `objs`.
   *
   * @param {Array<Object|null>} objs - Active level game objects array.
   * @param {HTMLElement|null} [canvas=null] - Optional host canvas for collision sound effects.
   * @returns {number} Number of collisions resolved.
   */
  Resolve_Collisions(objs, canvas = null)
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
            if (this.Resolve_Collision(a, b, canvas))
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
   * @param {HTMLElement|null} [canvas=null] - Optional host canvas for collision sound effects.
   * @returns {boolean} True if `a` and `b` overlapped and were resolved.
   */
  Resolve_Collision(a, b, canvas = null)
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

          const impact_speed = -rel_vn;
          if (impact_speed >= 1.2)
          {
            const sfx_name = Physics.Get_Collision_Sfx(a, b);
            const intensity = Physics.Clamp((impact_speed - 1.2) / 14, 0.18, 1.0);
            canvas?.sfx?.Play?.(sfx_name, { intensity });
          }
        }
      }
    }

    return collided;
  }
}

export default Physics;
