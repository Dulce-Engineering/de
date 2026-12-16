// Based on http://www.dgp.toronto.edu/people/stam/reality/Research/pdf/GDC03.pdf
/**
 * Copyright (c) 2009 Oliver Hunt <http://nerget.com>
 *
 * Permission is hereby granted, free of charge, to any person
 * obtaining a copy of this software and associated documentation
 * files (the "Software"), to deal in the Software without
 * restriction, including without limitation the rights to use,
 * copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the
 * Software is furnished to do so, subject to the following
 * conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
 * HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
 * WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
 * OTHER DEALINGS IN THE SOFTWARE.
 */

/**
 * Lightweight view over a set of padded fluid buffers, exposed to UI input
 * and display callbacks with bounds-safe coordinate accessors.
 */
class FluidFieldView
{
  /**
   * @param {Float32Array} dens - Padded density buffer.
   * @param {Float32Array} u - Padded horizontal velocity buffer.
   * @param {Float32Array} v - Padded vertical velocity buffer.
   * @param {number} width - Interior grid width.
   * @param {number} height - Interior grid height.
   * @param {number} row_size - Stride per row (width + 2).
   */
  constructor(dens, u, v, width, height, row_size)
  {
    this.Set_Buffers(dens, u, v, width, height, row_size);
  }

  /**
   * Rebinds this view to updated buffers and grid dimensions.
   *
   * @param {Float32Array} dens - Padded density buffer.
   * @param {Float32Array} u - Padded horizontal velocity buffer.
   * @param {Float32Array} v - Padded vertical velocity buffer.
   * @param {number} width - Interior grid width.
   * @param {number} height - Interior grid height.
   * @param {number} row_size - Stride per row (width + 2).
   */
  Set_Buffers(dens, u, v, width, height, row_size)
  {
    this.dens = dens;
    this.u = u;
    this.v = v;
    this.grid_width = width;
    this.grid_height = height;
    this.row_size = row_size;
  }

  /**
   * Clamps interior (x, y) coordinates into [0, width - 1] x [0, height - 1]
   * and maps them to the padded buffer index. Returns -1 for non-finite inputs.
   *
   * @param {number} x - Interior X coordinate.
   * @param {number} y - Interior Y coordinate.
   * @returns {number} Padded buffer index, or -1 if coordinates are invalid.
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

    return (ix + 1) + (iy + 1) * this.row_size;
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
      this.dens[idx] = d;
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
    return idx !== -1 ? this.dens[idx] : 0;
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
   * Gets horizontal velocity component at cell (x, y).
   *
   * @param {number} x - Cell X index in [0, width - 1].
   * @param {number} y - Cell Y index in [0, height - 1].
   * @returns {number} Horizontal velocity.
   */
  getXVelocity(x, y)
  {
    const idx = this.Get_Index(x, y);
    return idx !== -1 ? this.u[idx] : 0;
  }

  /**
   * Gets vertical velocity component at cell (x, y).
   *
   * @param {number} x - Cell X index in [0, width - 1].
   * @param {number} y - Cell Y index in [0, height - 1].
   * @returns {number} Vertical velocity.
   */
  getYVelocity(x, y)
  {
    const idx = this.Get_Index(x, y);
    return idx !== -1 ? this.v[idx] : 0;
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
 * 2D Eulerian grid fluid simulator based on Jos Stam's Stable Fluids (GDC 2003).
 *
 * Uses padded Float32Array buffers of dimensions (width + 2) x (height + 2)
 * where indices [1..width] x [1..height] represent the interior cells.
 */
class FluidField
{
  /**
   * Creates a new FluidField simulation instance.
   *
   * @param {Object} [options] - Optional simulation configuration.
   * @param {number} [options.width=64] - Interior grid width.
   * @param {number} [options.height=64] - Interior grid height.
   * @param {number} [options.iterations=10] - Gauss-Seidel solver iterations (1..100).
   * @param {number} [options.dt=0.1] - Simulation timestep.
   * @param {number} [options.visc=0] - Kinematic viscosity coefficient.
   * @param {number} [options.diff=0] - Density diffusion coefficient.
   */
  constructor(options = {})
  {
    this.iteration_count = 10;
    this.visc = 0;
    this.diff = 0;
    this.dt = 0.1;

    this.dens = null;
    this.dens_prev = null;
    this.u = null;
    this.u_prev = null;
    this.v = null;
    this.v_prev = null;

    this.width = 0;
    this.height = 0;
    this.row_size = 0;
    this.size = 0;

    this.display_fn = null;
    this.ui_callback = null;

    this.input_view = null;
    this.output_view = null;

    if (options.iterations !== undefined)
    {
      this.setIterations(options.iterations);
    }
    if (options.dt !== undefined)
    {
      this.setTimeStep(options.dt);
    }
    if (options.visc !== undefined)
    {
      this.setViscosity(options.visc);
    }
    if (options.diff !== undefined)
    {
      this.setDiffusion(options.diff);
    }

    const init_height = options.height ?? 64;
    const init_width = options.width ?? 64;
    this.setResolution(init_height, init_width);
  }

  // Public API ===================================================================================

  /**
   * Advances the fluid simulation by one timestep and invokes the display callback.
   */
  update()
  {
    this.Query_UI(this.dens_prev, this.u_prev, this.v_prev);
    this.Vel_Step(this.u, this.v, this.u_prev, this.v_prev, this.dt);
    this.Dens_Step(this.dens, this.dens_prev, this.u, this.v, this.dt);
    if (typeof this.display_fn === "function")
    {
      this.display_fn(this.output_view);
    }
  }

  /**
   * Clears all density and velocity buffers (allocating typed arrays if needed).
   */
  reset()
  {
    const new_row_size = this.width + 2;
    const new_size = (this.width + 2) * (this.height + 2);

    if (!this.dens || this.size !== new_size)
    {
      this.row_size = new_row_size;
      this.size = new_size;
      this.dens = new Float32Array(this.size);
      this.dens_prev = new Float32Array(this.size);
      this.u = new Float32Array(this.size);
      this.u_prev = new Float32Array(this.size);
      this.v = new Float32Array(this.size);
      this.v_prev = new Float32Array(this.size);
    }
    else
    {
      this.dens.fill(0);
      this.dens_prev.fill(0);
      this.u.fill(0);
      this.u_prev.fill(0);
      this.v.fill(0);
      this.v_prev.fill(0);
    }

    if (!this.input_view)
    {
      this.input_view = new FluidFieldView(
        this.dens_prev, this.u_prev, this.v_prev,
        this.width, this.height, this.row_size
      );
    }
    else
    {
      this.input_view.Set_Buffers(
        this.dens_prev, this.u_prev, this.v_prev,
        this.width, this.height, this.row_size
      );
    }

    if (!this.output_view)
    {
      this.output_view = new FluidFieldView(
        this.dens, this.u, this.v,
        this.width, this.height, this.row_size
      );
    }
    else
    {
      this.output_view.Set_Buffers(
        this.dens, this.u, this.v,
        this.width, this.height, this.row_size
      );
    }
  }

  /**
   * Sets the interior grid resolution and resets the simulation buffers.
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
   * Registers the callback invoked after each simulation step to render the field.
   *
   * @param {Function|null} func - Callback receiving a FluidFieldView.
   */
  setDisplayFunction(func)
  {
    this.display_fn = func;
  }

  /**
   * Registers the callback invoked at the start of each step to inject forces/density.
   *
   * @param {Function|null} callback - Callback receiving a FluidFieldView for the source buffers.
   */
  setUICallback(callback)
  {
    this.ui_callback = callback;
  }

  /**
   * Returns the number of Gauss-Seidel solver iterations per linear solve.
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
   * Sets the velocity viscosity coefficient (non-negative finite number).
   *
   * @param {number} visc - Viscosity coefficient.
   */
  setViscosity(visc)
  {
    if (Number.isFinite(visc) && visc >= 0)
    {
      this.visc = visc;
    }
  }

  /**
   * Sets the density diffusion coefficient (non-negative finite number).
   *
   * @param {number} diff - Diffusion coefficient.
   */
  setDiffusion(diff)
  {
    if (Number.isFinite(diff) && diff >= 0)
    {
      this.diff = diff;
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

  // Solver Internals =============================================================================

  /**
   * Accumulates source buffer s scaled by dt into target buffer x.
   *
   * @param {Float32Array} x - Target buffer.
   * @param {Float32Array} s - Source buffer.
   * @param {number} dt - Timestep.
   */
  Add_Fields(x, s, dt)
  {
    for (let i = 0; i < this.size; i++)
    {
      x[i] += dt * s[i];
    }
  }

  /**
   * Applies solid-wall boundary conditions to padded field buffer x.
   * b === 1 negates horizontal walls (u velocity);
   * b === 2 negates vertical walls (v velocity);
   * b === 0 copies neighboring values (scalar fields such as density/pressure).
   *
   * @param {number} b - Boundary mode (0, 1, or 2).
   * @param {Float32Array} x - Padded field buffer.
   */
  Set_Bnd(b, x)
  {
    const width = this.width;
    const height = this.height;
    const row_size = this.row_size;
    const max_edge = (height + 1) * row_size;

    if (b === 1)
    {
      for (let i = 1; i <= width; i++)
      {
        x[i] = x[i + row_size];
        x[i + max_edge] = x[i + height * row_size];
      }

      for (let j = 1; j <= height; j++)
      {
        x[j * row_size] = -x[1 + j * row_size];
        x[(width + 1) + j * row_size] = -x[width + j * row_size];
      }
    }
    else if (b === 2)
    {
      for (let i = 1; i <= width; i++)
      {
        x[i] = -x[i + row_size];
        x[i + max_edge] = -x[i + height * row_size];
      }

      for (let j = 1; j <= height; j++)
      {
        x[j * row_size] = x[1 + j * row_size];
        x[(width + 1) + j * row_size] = x[width + j * row_size];
      }
    }
    else
    {
      for (let i = 1; i <= width; i++)
      {
        x[i] = x[i + row_size];
        x[i + max_edge] = x[i + height * row_size];
      }

      for (let j = 1; j <= height; j++)
      {
        x[j * row_size] = x[1 + j * row_size];
        x[(width + 1) + j * row_size] = x[width + j * row_size];
      }
    }

    x[0] = 0.5 * (x[1] + x[row_size]);
    x[max_edge] = 0.5 * (x[1 + max_edge] + x[height * row_size]);
    x[width + 1] = 0.5 * (x[width] + x[(width + 1) + row_size]);
    x[(width + 1) + max_edge] = 0.5 * (x[width + max_edge] + x[(width + 1) + height * row_size]);
  }

  /**
   * Solves the linear system (c * x - a * Lap(x) = x0) via Gauss-Seidel relaxation.
   *
   * @param {number} b - Boundary mode.
   * @param {Float32Array} x - Solution buffer.
   * @param {Float32Array} x0 - Right-hand side buffer.
   * @param {number} a - Neighbor weight.
   * @param {number} c - Diagonal weight.
   */
  Lin_Solve(b, x, x0, a, c)
  {
    const width = this.width;
    const height = this.height;
    const row_size = this.row_size;

    if (a === 0 && c === 1)
    {
      for (let j = 1; j <= height; j++)
      {
        const row = j * row_size;
        for (let i = 1; i <= width; i++)
        {
          x[row + i] = x0[row + i];
        }
      }
      this.Set_Bnd(b, x);
      return;
    }

    const inv_c = 1 / c;
    for (let k = 0; k < this.iteration_count; k++)
    {
      for (let j = 1; j <= height; j++)
      {
        const row = j * row_size;
        for (let i = 1; i <= width; i++)
        {
          const idx = row + i;
          x[idx] = (
            x0[idx] + a * (x[idx - 1] + x[idx + 1] + x[idx - row_size] + x[idx + row_size])
          ) * inv_c;
        }
      }
      this.Set_Bnd(b, x);
    }
  }

  /**
   * Solves coupled velocity diffusion systems for (x, y) via Gauss-Seidel relaxation.
   *
   * @param {Float32Array} x - Horizontal velocity solution buffer.
   * @param {Float32Array} x0 - Horizontal velocity source buffer.
   * @param {Float32Array} y - Vertical velocity solution buffer.
   * @param {Float32Array} y0 - Vertical velocity source buffer.
   * @param {number} a - Neighbor weight.
   * @param {number} c - Diagonal weight.
   */
  Lin_Solve2(x, x0, y, y0, a, c)
  {
    const width = this.width;
    const height = this.height;
    const row_size = this.row_size;

    if (a === 0 && c === 1)
    {
      for (let j = 1; j <= height; j++)
      {
        const row = j * row_size;
        for (let i = 1; i <= width; i++)
        {
          const idx = row + i;
          x[idx] = x0[idx];
          y[idx] = y0[idx];
        }
      }
      this.Set_Bnd(1, x);
      this.Set_Bnd(2, y);
      return;
    }

    const inv_c = 1 / c;
    for (let k = 0; k < this.iteration_count; k++)
    {
      for (let j = 1; j <= height; j++)
      {
        const row = j * row_size;
        for (let i = 1; i <= width; i++)
        {
          const idx = row + i;
          x[idx] = (
            x0[idx] + a * (x[idx - 1] + x[idx + 1] + x[idx - row_size] + x[idx + row_size])
          ) * inv_c;
          y[idx] = (
            y0[idx] + a * (y[idx - 1] + y[idx + 1] + y[idx - row_size] + y[idx + row_size])
          ) * inv_c;
        }
      }
      this.Set_Bnd(1, x);
      this.Set_Bnd(2, y);
    }
  }

  /**
   * Implicitly diffuses scalar field x0 into x using this.diff.
   *
   * @param {number} b - Boundary mode.
   * @param {Float32Array} x - Output buffer.
   * @param {Float32Array} x0 - Input buffer.
   * @param {number} dt - Timestep.
   */
  Diffuse(b, x, x0, dt)
  {
    const a = dt * this.diff * this.width * this.height;
    this.Lin_Solve(b, x, x0, a, 1 + 4 * a);
  }

  /**
   * Implicitly diffuses velocity fields (x0, y0) into (x, y) using this.visc.
   *
   * @param {Float32Array} x - Output horizontal velocity buffer.
   * @param {Float32Array} x0 - Input horizontal velocity buffer.
   * @param {Float32Array} y - Output vertical velocity buffer.
   * @param {Float32Array} y0 - Input vertical velocity buffer.
   * @param {number} dt - Timestep.
   */
  Diffuse2(x, x0, y, y0, dt)
  {
    const a = dt * this.visc * this.width * this.height;
    this.Lin_Solve2(x, x0, y, y0, a, 1 + 4 * a);
  }

  /**
   * Semi-Lagrangian advection: backtraces each cell along (u, v) and
   * bilinearly interpolates from d0 into d.
   *
   * @param {number} b - Boundary mode.
   * @param {Float32Array} d - Destination buffer.
   * @param {Float32Array} d0 - Source buffer.
   * @param {Float32Array} u - Horizontal velocity buffer.
   * @param {Float32Array} v - Vertical velocity buffer.
   * @param {number} dt - Timestep.
   */
  Advect(b, d, d0, u, v, dt)
  {
    const width = this.width;
    const height = this.height;
    const row_size = this.row_size;
    const w_dt0 = dt * width;
    const h_dt0 = dt * height;
    const w_p5 = width + 0.5;
    const h_p5 = height + 0.5;

    for (let j = 1; j <= height; j++)
    {
      const row = j * row_size;
      for (let i = 1; i <= width; i++)
      {
        const pos = row + i;
        let x = i - w_dt0 * u[pos];
        let y = j - h_dt0 * v[pos];

        if (x < 0.5) x = 0.5;
        else if (x > w_p5) x = w_p5;
        const i0 = x | 0;
        const i1 = i0 + 1;

        if (y < 0.5) y = 0.5;
        else if (y > h_p5) y = h_p5;
        const j0 = y | 0;
        const j1 = j0 + 1;

        const s1 = x - i0;
        const s0 = 1 - s1;
        const t1 = y - j0;
        const t0 = 1 - t1;

        const row1 = j0 * row_size;
        const row2 = j1 * row_size;
        d[pos] =
          s0 * (t0 * d0[i0 + row1] + t1 * d0[i0 + row2]) +
          s1 * (t0 * d0[i1 + row1] + t1 * d0[i1 + row2]);
      }
    }

    this.Set_Bnd(b, d);
  }

  /**
   * Enforces incompressibility (mass conservation) by subtracting the pressure
   * gradient from the velocity field (u, v).
   *
   * @param {Float32Array} u - Horizontal velocity buffer.
   * @param {Float32Array} v - Vertical velocity buffer.
   * @param {Float32Array} p - Pressure scratch buffer.
   * @param {Float32Array} div - Divergence scratch buffer.
   */
  Project(u, v, p, div)
  {
    const width = this.width;
    const height = this.height;
    const row_size = this.row_size;
    const scale = Math.sqrt(width * height);
    const h = -0.5 / scale;

    for (let j = 1; j <= height; j++)
    {
      const row = j * row_size;
      for (let i = 1; i <= width; i++)
      {
        const idx = row + i;
        div[idx] = h * (u[idx + 1] - u[idx - 1] + v[idx + row_size] - v[idx - row_size]);
        p[idx] = 0;
      }
    }
    this.Set_Bnd(0, div);
    this.Set_Bnd(0, p);

    this.Lin_Solve(0, p, div, 1, 4);

    const grad_scale = 0.5 * scale;
    for (let j = 1; j <= height; j++)
    {
      const row = j * row_size;
      for (let i = 1; i <= width; i++)
      {
        const idx = row + i;
        u[idx] -= grad_scale * (p[idx + 1] - p[idx - 1]);
        v[idx] -= grad_scale * (p[idx + row_size] - p[idx - row_size]);
      }
    }
    this.Set_Bnd(1, u);
    this.Set_Bnd(2, v);
  }

  /**
   * Advances scalar density by adding sources, diffusing, and advecting.
   *
   * @param {Float32Array} x - Density buffer.
   * @param {Float32Array} x0 - Source/scratch density buffer.
   * @param {Float32Array} u - Horizontal velocity buffer.
   * @param {Float32Array} v - Vertical velocity buffer.
   * @param {number} dt - Timestep.
   */
  Dens_Step(x, x0, u, v, dt)
  {
    this.Add_Fields(x, x0, dt);
    this.Diffuse(0, x0, x, dt);
    this.Advect(0, x, x0, u, v, dt);
  }

  /**
   * Advances velocity by adding forces, diffusing, projecting, advecting,
   * and re-projecting to preserve incompressibility.
   *
   * @param {Float32Array} u - Horizontal velocity buffer.
   * @param {Float32Array} v - Vertical velocity buffer.
   * @param {Float32Array} u0 - Horizontal force/scratch buffer.
   * @param {Float32Array} v0 - Vertical force/scratch buffer.
   * @param {number} dt - Timestep.
   */
  Vel_Step(u, v, u0, v0, dt)
  {
    this.Add_Fields(u, u0, dt);
    this.Add_Fields(v, v0, dt);

    let temp = u0; u0 = u; u = temp;
    temp = v0; v0 = v; v = temp;

    this.Diffuse2(u, u0, v, v0, dt);
    this.Project(u, v, u0, v0);

    temp = u0; u0 = u; u = temp;
    temp = v0; v0 = v; v = temp;

    this.Advect(1, u, u0, u0, v0, dt);
    this.Advect(2, v, v0, u0, v0, dt);
    this.Project(u, v, u0, v0);
  }

  /**
   * Clears source buffers and invokes the UI callback to inject frame inputs.
   *
   * @param {Float32Array} d - Density source buffer.
   * @param {Float32Array} u - Horizontal force buffer.
   * @param {Float32Array} v - Vertical force buffer.
   */
  Query_UI(d, u, v)
  {
    d.fill(0);
    u.fill(0);
    v.fill(0);
    if (typeof this.ui_callback === "function")
    {
      this.ui_callback(this.input_view);
    }
  }
}

export default FluidField;
export { FluidFieldView };
