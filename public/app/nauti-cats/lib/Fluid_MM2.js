/**
 * Copyright 2022 Matthias Müller - Ten Minute Physics,
 * www.youtube.com/c/TenMinutePhysics
 * www.matthiasMueller.info/tenMinutePhysics
 *
 * MIT License
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

const U_FIELD = 0;
const V_FIELD = 1;
const S_FIELD = 2;

/**
 * Bounds-safe view over Fluid_MM2 buffers exposing the same cell-centered
 * coordinate contract as Fluid_OH's FluidFieldView.
 *
 * In input mode (staggered = false), reads/writes cell-centered source buffers.
 * In output mode (staggered = true), reads cell-centered velocity by averaging
 * opposing staggered MAC-grid faces.
 */
class Fluid_MM2_View
{
  /**
   * @param {Float32Array} m - Column-major density/smoke buffer.
   * @param {Float32Array} u - Column-major horizontal velocity buffer.
   * @param {Float32Array} v - Column-major vertical velocity buffer.
   * @param {number} width - Interior grid width.
   * @param {number} height - Interior grid height.
   * @param {number} num_y - Column stride (height + 2).
   * @param {boolean} staggered - True when reading staggered MAC-grid velocities.
   */
  constructor(m, u, v, width, height, num_y, staggered)
  {
    this.Set_Buffers(m, u, v, width, height, num_y, staggered);
  }

  /**
   * Rebinds this view to updated buffers and grid dimensions.
   *
   * @param {Float32Array} m - Column-major density/smoke buffer.
   * @param {Float32Array} u - Column-major horizontal velocity buffer.
   * @param {Float32Array} v - Column-major vertical velocity buffer.
   * @param {number} width - Interior grid width.
   * @param {number} height - Interior grid height.
   * @param {number} num_y - Column stride (height + 2).
   * @param {boolean} staggered - True when reading staggered MAC-grid velocities.
   */
  Set_Buffers(m, u, v, width, height, num_y, staggered)
  {
    this.m = m;
    this.u = u;
    this.v = v;
    this.grid_width = width;
    this.grid_height = height;
    this.num_y = num_y;
    this.staggered = staggered;
  }

  /**
   * Clamps interior (x, y) coordinates into [0, width - 1] x [0, height - 1]
   * and maps them to the padded column-major index (i * num_y + j).
   *
   * @param {number} x - Interior X coordinate.
   * @param {number} y - Interior Y coordinate.
   * @returns {number} Padded buffer index, or -1 if coordinates are non-finite.
   */
  Get_Index(x, y)
  {
    if (!Number.isFinite(x) || !Number.isFinite(y))
    {
      return -1;
    }
    let ix = x | 0;
    let iy = y | 0;
    if (ix < 0) ix = 0;
    else if (ix >= this.grid_width) ix = this.grid_width - 1;
    if (iy < 0) iy = 0;
    else if (iy >= this.grid_height) iy = this.grid_height - 1;

    return (ix + 1) * this.num_y + (iy + 1);
  }

  /**
   * Sets density at cell (x, y).
   *
   * @param {number} x - Cell X index in [0, width - 1].
   * @param {number} y - Cell Y index in [0, height - 1].
   * @param {number} d - Density value.
   */
  setDensity(x, y, d)
  {
    const idx = this.Get_Index(x, y);
    if (idx !== -1)
    {
      this.m[idx] = d;
    }
  }

  /**
   * Gets density at cell (x, y).
   *
   * @param {number} x - Cell X index in [0, width - 1].
   * @param {number} y - Cell Y index in [0, height - 1].
   * @returns {number} Density value.
   */
  getDensity(x, y)
  {
    const idx = this.Get_Index(x, y);
    return idx !== -1 ? this.m[idx] : 0;
  }

  /**
   * Sets velocity vector (xv, yv) at cell (x, y).
   *
   * @param {number} x - Cell X index in [0, width - 1].
   * @param {number} y - Cell Y index in [0, height - 1].
   * @param {number} xv - Horizontal velocity component.
   * @param {number} yv - Vertical velocity component.
   */
  setVelocity(x, y, xv, yv)
  {
    const idx = this.Get_Index(x, y);
    if (idx !== -1)
    {
      this.u[idx] = xv;
      this.v[idx] = yv;
    }
  }

  /**
   * Gets horizontal velocity at cell (x, y).
   * Averages left and right MAC faces when in staggered output mode.
   *
   * @param {number} x - Cell X index in [0, width - 1].
   * @param {number} y - Cell Y index in [0, height - 1].
   * @returns {number} Horizontal velocity.
   */
  getXVelocity(x, y)
  {
    const idx = this.Get_Index(x, y);
    if (idx === -1)
    {
      return 0;
    }
    if (this.staggered)
    {
      return 0.5 * (this.u[idx] + this.u[idx + this.num_y]);
    }
    return this.u[idx];
  }

  /**
   * Gets vertical velocity at cell (x, y).
   * Averages top and bottom MAC faces when in staggered output mode.
   *
   * @param {number} x - Cell X index in [0, width - 1].
   * @param {number} y - Cell Y index in [0, height - 1].
   * @returns {number} Vertical velocity.
   */
  getYVelocity(x, y)
  {
    const idx = this.Get_Index(x, y);
    if (idx === -1)
    {
      return 0;
    }
    if (this.staggered)
    {
      return 0.5 * (this.v[idx] + this.v[idx + 1]);
    }
    return this.v[idx];
  }

  /**
   * Returns interior grid width.
   *
   * @returns {number}
   */
  width()
  {
    return this.grid_width;
  }

  /**
   * Returns interior grid height.
   *
   * @returns {number}
   */
  height()
  {
    return this.grid_height;
  }
}

/**
 * 2D MAC-grid Eulerian incompressible fluid simulator based on Matthias Müller's
 * Ten Minute Physics #17, exposing the same drop-in usage contract as Fluid_OH.
 */
class Fluid_MM2
{
  static U_FIELD = U_FIELD;
  static V_FIELD = V_FIELD;
  static S_FIELD = S_FIELD;

  /**
   * Creates a new Fluid_MM2 simulation instance.
   *
   * @param {Object} [options] - Optional simulation configuration.
   * @param {number} [options.width=64] - Interior grid width.
   * @param {number} [options.height=64] - Interior grid height.
   * @param {number} [options.iterations=15] - Gauss-Seidel projection iterations (1..100).
   * @param {number} [options.dt=0.1] - Simulation timestep.
   * @param {number} [options.density=1000] - Fluid density.
   * @param {number} [options.gravity=0] - Vertical gravitational acceleration.
   * @param {number} [options.overRelaxation=1.9] - Over-relaxation factor (1.0..1.99).
   * @param {number} [options.vel_scale=1.0] - Multiplier converting input drag deltas into fluid velocity.
   */
  constructor(options = {})
  {
    this.density = options.density ?? 1000.0;
    this.gravity = options.gravity ?? 0.0;
    this.overRelaxation = options.overRelaxation ?? 1.9;
    this.dt = options.dt ?? 0.1;
    this.vel_scale = options.vel_scale ?? 1.0;
    this.iteration_count = 15;

    this.width = 0;
    this.height = 0;
    this.numX = 0;
    this.numY = 0;
    this.numCells = 0;
    this.h = 1.0;

    this.u = null;
    this.v = null;
    this.newU = null;
    this.newV = null;
    this.p = null;
    this.s = null;
    this.m = null;
    this.newM = null;

    this.u_src = null;
    this.v_src = null;
    this.m_src = null;

    this.display_fn = null;
    this.ui_callback = null;

    this.input_view = null;
    this.output_view = null;

    if (options.iterations !== undefined)
    {
      this.setIterations(options.iterations);
    }

    const init_height = options.height ?? 64;
    const init_width = options.width ?? 64;
    this.setResolution(init_height, init_width);
  }

  // Public API (Fluid_OH Drop-In Contract) =======================================================

  /**
   * Advances the fluid simulation by one timestep and invokes the display callback.
   */
  update()
  {
    this.Query_UI();
    this.Apply_Sources(this.dt);
    this.simulate(this.dt, this.gravity, this.iteration_count, this.overRelaxation);

    if (typeof this.display_fn === "function")
    {
      this.display_fn(this.output_view);
    }
  }

  /**
   * Clears all fluid buffers and initializes a closed-box solid wall mask.
   */
  reset()
  {
    const new_num_x = this.width + 2;
    const new_num_y = this.height + 2;
    const new_num_cells = new_num_x * new_num_y;

    this.h = 1.0 / Math.max(this.width, this.height);

    if (!this.u || this.numCells !== new_num_cells)
    {
      this.numX = new_num_x;
      this.numY = new_num_y;
      this.numCells = new_num_cells;

      this.u = new Float32Array(this.numCells);
      this.v = new Float32Array(this.numCells);
      this.newU = new Float32Array(this.numCells);
      this.newV = new Float32Array(this.numCells);
      this.p = new Float32Array(this.numCells);
      this.s = new Float32Array(this.numCells);
      this.m = new Float32Array(this.numCells);
      this.newM = new Float32Array(this.numCells);

      this.u_src = new Float32Array(this.numCells);
      this.v_src = new Float32Array(this.numCells);
      this.m_src = new Float32Array(this.numCells);
    }
    else
    {
      this.u.fill(0);
      this.v.fill(0);
      this.newU.fill(0);
      this.newV.fill(0);
      this.p.fill(0);
      this.s.fill(0);
      this.m.fill(0);
      this.newM.fill(0);
      this.u_src.fill(0);
      this.v_src.fill(0);
      this.m_src.fill(0);
    }

    // Closed box: interior cells = 1.0 (fluid), 1-cell border = 0.0 (solid walls)
    const n = this.numY;
    for (let i = 1; i <= this.width; i++)
    {
      const col = i * n;
      for (let j = 1; j <= this.height; j++)
      {
        this.s[col + j] = 1.0;
      }
    }

    if (!this.input_view)
    {
      this.input_view = new Fluid_MM2_View(
        this.m_src, this.u_src, this.v_src,
        this.width, this.height, this.numY, false
      );
    }
    else
    {
      this.input_view.Set_Buffers(
        this.m_src, this.u_src, this.v_src,
        this.width, this.height, this.numY, false
      );
    }

    if (!this.output_view)
    {
      this.output_view = new Fluid_MM2_View(
        this.m, this.u, this.v,
        this.width, this.height, this.numY, true
      );
    }
    else
    {
      this.output_view.Set_Buffers(
        this.m, this.u, this.v,
        this.width, this.height, this.numY, true
      );
    }
  }

  /**
   * Sets the interior grid resolution and resets simulation buffers.
   *
   * @param {number} h_res - Grid height (positive integer).
   * @param {number} w_res - Grid width (positive integer).
   * @returns {boolean} True if resolution changed, false otherwise.
   */
  setResolution(h_res, w_res)
  {
    if (!Number.isInteger(h_res) || !Number.isInteger(w_res))
    {
      return false;
    }
    if (h_res <= 0 || w_res <= 0)
    {
      return false;
    }

    const res = w_res * h_res;
    if (res < 1000000 && (w_res !== this.width || h_res !== this.height))
    {
      this.width = w_res;
      this.height = h_res;
      this.reset();
      return true;
    }
    return false;
  }

  /**
   * Registers the callback invoked after each step to render the fluid field.
   *
   * @param {Function|null} func - Callback receiving a Fluid_MM2_View.
   */
  setDisplayFunction(func)
  {
    this.display_fn = func;
  }

  /**
   * Registers the callback invoked before each step to inject forces and density.
   *
   * @param {Function|null} callback - Callback receiving a Fluid_MM2_View for source buffers.
   */
  setUICallback(callback)
  {
    this.ui_callback = callback;
  }

  /**
   * Returns the number of Gauss-Seidel solver iterations per step.
   *
   * @returns {number}
   */
  iterations()
  {
    return this.iteration_count;
  }

  /**
   * Sets the number of Gauss-Seidel solver iterations (clamped to 1..100).
   *
   * @param {number} iters - Iteration count in (0, 100].
   */
  setIterations(iters)
  {
    if (Number.isInteger(iters) && iters > 0 && iters <= 100)
    {
      this.iteration_count = iters;
    }
  }

  /**
   * Sets the Gauss-Seidel over-relaxation factor (1.0..1.99).
   *
   * @param {number} value - Over-relaxation factor.
   */
  setOverRelaxation(value)
  {
    if (Number.isFinite(value) && value >= 1.0 && value < 2.0)
    {
      this.overRelaxation = value;
    }
  }

  /**
   * Sets the simulation timestep (positive finite number).
   *
   * @param {number} dt - Timestep duration.
   */
  setTimeStep(dt)
  {
    if (Number.isFinite(dt) && dt > 0)
    {
      this.dt = dt;
    }
  }

  /**
   * Sets vertical gravitational acceleration.
   *
   * @param {number} gravity - Vertical acceleration.
   */
  setGravity(gravity)
  {
    if (Number.isFinite(gravity))
    {
      this.gravity = gravity;
    }
  }

  /**
   * Marks cells inside a circular region (in interior grid coordinates) as solid
   * obstacles so fluid flows around them.
   *
   * @param {number} cx - Circle center X in [0, width].
   * @param {number} cy - Circle center Y in [0, height].
   * @param {number} radius - Circle radius in grid cells.
   */
  setCircleObstacle(cx, cy, radius)
  {
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(radius) || radius <= 0)
    {
      return;
    }

    const n = this.numY;
    const r2 = radius * radius;

    for (let x = 0; x < this.width; x++)
    {
      const i = x + 1;
      const dx = (x + 0.5) - cx;
      for (let y = 0; y < this.height; y++)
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

  /**
   * Marks cells inside an oriented rectangular region (in interior grid coordinates)
   * as solid obstacles so fluid channels along and deflects off thin walls at any angle.
   * Enforces a minimum half-thickness of `0.75` cells so thin diagonal walls remain watertight.
   *
   * @param {number} cx - Rectangle center X in [0, width].
   * @param {number} cy - Rectangle center Y in [0, height].
   * @param {number} length - Rectangle length along its local X axis in grid cells.
   * @param {number} thickness - Rectangle thickness along its local Y axis in grid cells.
   * @param {number} [angle=0] - Orientation angle in radians.
   */
  setRectObstacle(cx, cy, length, thickness, angle = 0)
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
      const n = this.numY;
      const half_l = length * 0.5;
      const half_t = Math.max(thickness * 0.5, 0.75);
      const cos_a = Math.cos(angle);
      const sin_a = Math.sin(angle);

      const bound_x = Math.abs(cos_a) * half_l + Math.abs(sin_a) * half_t;
      const bound_y = Math.abs(sin_a) * half_l + Math.abs(cos_a) * half_t;

      const min_x = Math.max(0, Math.floor(cx - bound_x));
      const max_x = Math.min(this.width - 1, Math.ceil(cx + bound_x));
      const min_y = Math.max(0, Math.floor(cy - bound_y));
      const max_y = Math.min(this.height - 1, Math.ceil(cy + bound_y));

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

  // Input Handling ===============================================================================

  /**
   * Clears per-frame source buffers and invokes the UI callback.
   */
  Query_UI()
  {
    this.m_src.fill(0);
    this.u_src.fill(0);
    this.v_src.fill(0);
    if (typeof this.ui_callback === "function")
    {
      this.ui_callback(this.input_view);
    }
  }

  /**
   * Transfers cell-centered density and velocity impulses from the UI source
   * buffers into the staggered MAC-grid fields, keeping solid wall faces zero.
   *
   * @param {number} dt - Timestep.
   */
  Apply_Sources(dt)
  {
    const n = this.numY;
    const half_vel_dt = 0.5 * dt * this.vel_scale;

    for (let i = 1; i <= this.width; i++)
    {
      const col = i * n;
      for (let j = 1; j <= this.height; j++)
      {
        const idx = col + j;
        if (this.s[idx] === 0.0)
        {
          continue;
        }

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

  // MAC-Grid Eulerian Solver =====================================================================

  /**
   * Applies gravitational acceleration to vertical velocities in fluid cells.
   *
   * @param {number} dt - Timestep.
   * @param {number} gravity - Vertical acceleration.
   */
  integrate(dt, gravity)
  {
    if (gravity === 0.0)
    {
      return;
    }

    const n = this.numY;
    for (let i = 1; i < this.numX; i++)
    {
      for (let j = 1; j < this.numY - 1; j++)
      {
        if (this.s[i * n + j] !== 0.0 && this.s[i * n + j - 1] !== 0.0)
        {
          this.v[i * n + j] += gravity * dt;
        }
      }
    }
  }

  /**
   * Enforces divergence-free velocity using Gauss-Seidel projection with over-relaxation.
   *
   * @param {number} numIters - Number of projection iterations.
   * @param {number} dt - Timestep.
   * @param {number} [overRelaxation=this.overRelaxation] - Over-relaxation factor.
   */
  solveIncompressibility(numIters, dt, overRelaxation = this.overRelaxation)
  {
    const n = this.numY;
    const cp = this.density * this.h / dt;

    for (let iter = 0; iter < numIters; iter++)
    {
      for (let i = 1; i < this.numX - 1; i++)
      {
        for (let j = 1; j < this.numY - 1; j++)
        {
          if (this.s[i * n + j] === 0.0)
          {
            continue;
          }

          const sx0 = this.s[(i - 1) * n + j];
          const sx1 = this.s[(i + 1) * n + j];
          const sy0 = this.s[i * n + j - 1];
          const sy1 = this.s[i * n + j + 1];
          const s = sx0 + sx1 + sy0 + sy1;
          if (s === 0.0)
          {
            continue;
          }

          const div =
            this.u[(i + 1) * n + j] - this.u[i * n + j] +
            this.v[i * n + j + 1] - this.v[i * n + j];

          let p = -div / s;
          p *= overRelaxation;
          this.p[i * n + j] += cp * p;

          this.u[i * n + j] -= sx0 * p;
          this.u[(i + 1) * n + j] += sx1 * p;
          this.v[i * n + j] -= sy0 * p;
          this.v[i * n + j + 1] += sy1 * p;
        }
      }
    }
  }

  /**
   * Copies interior tangential velocities and density to outer boundary cells.
   */
  extrapolate()
  {
    const n = this.numY;
    const last_x = this.numX - 1;
    const last_y = this.numY - 1;

    for (let i = 0; i < this.numX; i++)
    {
      const col = i * n;
      this.u[col + 0] = this.u[col + 1];
      this.u[col + last_y] = this.u[col + last_y - 1];
      this.m[col + 0] = this.m[col + 1];
      this.m[col + last_y] = this.m[col + last_y - 1];
    }
    for (let j = 0; j < this.numY; j++)
    {
      this.v[0 * n + j] = this.v[1 * n + j];
      this.v[last_x * n + j] = this.v[(last_x - 1) * n + j];
      this.m[0 * n + j] = this.m[1 * n + j];
      this.m[last_x * n + j] = this.m[(last_x - 1) * n + j];
    }
  }

  /**
   * Bilinearly samples a staggered field (U_FIELD, V_FIELD, or S_FIELD) at world coordinates (x, y).
   *
   * @param {number} x - World X coordinate.
   * @param {number} y - World Y coordinate.
   * @param {number} field - Field selector (U_FIELD, V_FIELD, or S_FIELD).
   * @returns {number} Interpolated field value.
   */
  sampleField(x, y, field)
  {
    const n = this.numY;
    const h = this.h;
    const h1 = 1.0 / h;
    const h2 = 0.5 * h;

    x = Math.max(Math.min(x, this.numX * h), h);
    y = Math.max(Math.min(y, this.numY * h), h);

    let dx = 0.0;
    let dy = 0.0;
    let f;

    switch (field)
    {
      case U_FIELD: f = this.u; dy = h2; break;
      case V_FIELD: f = this.v; dx = h2; break;
      case S_FIELD: f = this.m; dx = h2; dy = h2; break;
    }

    const x0 = Math.min(Math.floor((x - dx) * h1), this.numX - 1);
    const tx = ((x - dx) - x0 * h) * h1;
    const x1 = Math.min(x0 + 1, this.numX - 1);

    const y0 = Math.min(Math.floor((y - dy) * h1), this.numY - 1);
    const ty = ((y - dy) - y0 * h) * h1;
    const y1 = Math.min(y0 + 1, this.numY - 1);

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
   * Computes average horizontal velocity at the v(i, j) staggered face.
   *
   * @param {number} i - Cell X index.
   * @param {number} j - Cell Y index.
   * @returns {number}
   */
  avgU(i, j)
  {
    const n = this.numY;
    return (
      this.u[i * n + j - 1] + this.u[i * n + j] +
      this.u[(i + 1) * n + j - 1] + this.u[(i + 1) * n + j]
    ) * 0.25;
  }

  /**
   * Computes average vertical velocity at the u(i, j) staggered face.
   *
   * @param {number} i - Cell X index.
   * @param {number} j - Cell Y index.
   * @returns {number}
   */
  avgV(i, j)
  {
    const n = this.numY;
    return (
      this.v[(i - 1) * n + j] + this.v[i * n + j] +
      this.v[(i - 1) * n + j + 1] + this.v[i * n + j + 1]
    ) * 0.25;
  }

  /**
   * Semi-Lagrangian self-advection of velocity components (u, v).
   *
   * @param {number} dt - Timestep.
   */
  advectVel(dt)
  {
    this.newU.set(this.u);
    this.newV.set(this.v);

    const n = this.numY;
    const h = this.h;
    const h2 = 0.5 * h;

    for (let i = 1; i < this.numX; i++)
    {
      for (let j = 1; j < this.numY; j++)
      {
        // u component
        if (this.s[i * n + j] !== 0.0 && this.s[(i - 1) * n + j] !== 0.0 && j < this.numY - 1)
        {
          let x = i * h;
          let y = j * h + h2;
          let u = this.u[i * n + j];
          const v = this.avgV(i, j);
          x = x - dt * u;
          y = y - dt * v;
          u = this.sampleField(x, y, U_FIELD);
          this.newU[i * n + j] = u;
        }
        // v component
        if (this.s[i * n + j] !== 0.0 && this.s[i * n + j - 1] !== 0.0 && i < this.numX - 1)
        {
          let x = i * h + h2;
          let y = j * h;
          const u = this.avgU(i, j);
          let v = this.v[i * n + j];
          x = x - dt * u;
          y = y - dt * v;
          v = this.sampleField(x, y, V_FIELD);
          this.newV[i * n + j] = v;
        }
      }
    }

    this.u.set(this.newU);
    this.v.set(this.newV);
  }

  /**
   * Semi-Lagrangian advection of the smoke/scalar field (m).
   *
   * @param {number} dt - Timestep.
   */
  advectSmoke(dt)
  {
    this.newM.set(this.m);

    const n = this.numY;
    const h = this.h;
    const h2 = 0.5 * h;

    for (let i = 1; i < this.numX - 1; i++)
    {
      for (let j = 1; j < this.numY - 1; j++)
      {
        if (this.s[i * n + j] !== 0.0)
        {
          const u = (this.u[i * n + j] + this.u[(i + 1) * n + j]) * 0.5;
          const v = (this.v[i * n + j] + this.v[i * n + j + 1]) * 0.5;
          const x = i * h + h2 - dt * u;
          const y = j * h + h2 - dt * v;

          this.newM[i * n + j] = this.sampleField(x, y, S_FIELD);
        }
      }
    }
    this.m.set(this.newM);
  }

  /**
   * Advances the fluid simulation by one timestep.
   *
   * @param {number} dt - Timestep.
   * @param {number} gravity - Vertical gravitational acceleration.
   * @param {number} numIters - Pressure solver iterations.
   * @param {number} [overRelaxation=this.overRelaxation] - Over-relaxation factor.
   */
  simulate(dt, gravity, numIters, overRelaxation = this.overRelaxation)
  {
    this.integrate(dt, gravity);

    this.p.fill(0.0);
    this.solveIncompressibility(numIters, dt, overRelaxation);

    this.extrapolate();
    this.advectVel(dt);
    this.advectSmoke(dt);
  }
}

export default Fluid_MM2;
export { Fluid_MM2_View, U_FIELD, V_FIELD, S_FIELD };
