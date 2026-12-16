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
 * 2D MAC-grid Eulerian incompressible fluid simulator (Ten Minute Physics #17).
 *
 * Stores staggered velocities (u, v), pressure (p), solid mask (s: 0 = solid, 1 = fluid),
 * and smoke/scalar field (m) on a padded (numX + 2) x (numY + 2) grid.
 */
class Fluid_MM
{
  static U_FIELD = U_FIELD;
  static V_FIELD = V_FIELD;
  static S_FIELD = S_FIELD;

  /**
   * @param {number} density - Fluid density (kg/m^3).
   * @param {number} numX - Number of interior grid cells along X.
   * @param {number} numY - Number of interior grid cells along Y.
   * @param {number} h - Grid spacing (cell size).
   * @param {number} [overRelaxation=1.9] - Gauss-Seidel over-relaxation factor (1.0..1.99).
   */
  constructor(density, numX, numY, h, overRelaxation = 1.9)
  {
    this.density = density;
    this.numX = numX + 2;
    this.numY = numY + 2;
    this.numCells = this.numX * this.numY;
    this.h = h;
    this.overRelaxation = overRelaxation;

    this.u = new Float32Array(this.numCells);
    this.v = new Float32Array(this.numCells);
    this.newU = new Float32Array(this.numCells);
    this.newV = new Float32Array(this.numCells);
    this.p = new Float32Array(this.numCells);
    this.s = new Float32Array(this.numCells);
    this.m = new Float32Array(this.numCells);
    this.newM = new Float32Array(this.numCells);
    this.m.fill(1.0);
  }

  /**
   * Applies gravitational acceleration to vertical velocities in fluid cells.
   *
   * @param {number} dt - Timestep.
   * @param {number} gravity - Vertical acceleration.
   */
  integrate(dt, gravity)
  {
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
   * Copies interior velocities to outer boundary cells.
   */
  extrapolate()
  {
    const n = this.numY;
    for (let i = 0; i < this.numX; i++)
    {
      this.u[i * n + 0] = this.u[i * n + 1];
      this.u[i * n + this.numY - 1] = this.u[i * n + this.numY - 2];
    }
    for (let j = 0; j < this.numY; j++)
    {
      this.v[0 * n + j] = this.v[1 * n + j];
      this.v[(this.numX - 1) * n + j] = this.v[(this.numX - 2) * n + j];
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
    const u = (
      this.u[i * n + j - 1] + this.u[i * n + j] +
      this.u[(i + 1) * n + j - 1] + this.u[(i + 1) * n + j]
    ) * 0.25;
    return u;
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
    const v = (
      this.v[(i - 1) * n + j] + this.v[i * n + j] +
      this.v[(i - 1) * n + j + 1] + this.v[i * n + j + 1]
    ) * 0.25;
    return v;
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

export default Fluid_MM;
export { U_FIELD, V_FIELD, S_FIELD };
