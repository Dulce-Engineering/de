import { test } from 'node:test';
import assert from 'node:assert';
import FluidField from '../../public/app/nauti-cats/FluidField.js';

test('FluidField.constructor()', Test_Constructor);
test('FluidField.setResolution()', Test_Set_Resolution);
test('FluidField.setIterations()', Test_Set_Iterations);
test('FluidField.Set_Bnd()', Test_Set_Bnd);
test('FluidField.Lin_Solve()', Test_Lin_Solve);
test('FluidField.Lin_Solve2()', Test_Lin_Solve2);
test('FluidField.Diffuse()', Test_Diffuse);
test('FluidField.Diffuse2()', Test_Diffuse2);
test('FluidField.Project()', Test_Project);
test('FluidField.reset()', Test_Reset);
test('FluidField.update()', Test_Update);

function Test_Constructor()
{
  const field = new FluidField();
  assert.strictEqual(field.width, 64);
  assert.strictEqual(field.height, 64);
  assert.strictEqual(field.row_size, 66);
  assert.strictEqual(field.size, 66 * 66);
  assert.strictEqual(field.iterations(), 10);
  assert.strictEqual(field.dt, 0.1);
  assert.strictEqual(field.visc, 0);
  assert.strictEqual(field.diff, 0);
  assert.ok(field.dens instanceof Float32Array);
  assert.ok(field.u instanceof Float32Array);
  assert.ok(field.v instanceof Float32Array);

  const custom = new FluidField({ width: 16, height: 12, iterations: 20, dt: 0.05, visc: 0.001, diff: 0.002 });
  assert.strictEqual(custom.width, 16);
  assert.strictEqual(custom.height, 12);
  assert.strictEqual(custom.iterations(), 20);
  assert.strictEqual(custom.dt, 0.05);
  assert.strictEqual(custom.visc, 0.001);
  assert.strictEqual(custom.diff, 0.002);
}

function Test_Set_Resolution()
{
  const field = new FluidField();

  // Same dimensions -> false
  assert.strictEqual(field.setResolution(64, 64), false);

  // Valid non-square change -> true
  assert.strictEqual(field.setResolution(16, 32), true);
  assert.strictEqual(field.height, 16);
  assert.strictEqual(field.width, 32);
  assert.strictEqual(field.row_size, 34);
  assert.strictEqual(field.size, 34 * 18);

  // Reject negative, zero, non-integer, and oversized dimensions
  assert.strictEqual(field.setResolution(-10, -10), false);
  assert.strictEqual(field.setResolution(0, 16), false);
  assert.strictEqual(field.setResolution(16, 0), false);
  assert.strictEqual(field.setResolution(12.5, 16), false);
  assert.strictEqual(field.setResolution(2000, 2000), false);
  assert.strictEqual(field.height, 16);
  assert.strictEqual(field.width, 32);
}

function Test_Set_Iterations()
{
  const field = new FluidField();
  field.setIterations(25);
  assert.strictEqual(field.iterations(), 25);

  field.setIterations(0);
  assert.strictEqual(field.iterations(), 25);

  field.setIterations(101);
  assert.strictEqual(field.iterations(), 25);

  field.setIterations(5.5);
  assert.strictEqual(field.iterations(), 25);
}

function Test_Set_Bnd()
{
  // Test b === 1 on square grid (previously broken: loop condition used i <= height)
  const sq = new FluidField({ width: 4, height: 4 });
  const x = new Float32Array(sq.size);
  const rs = sq.row_size;
  for (let j = 1; j <= sq.height; j++)
  {
    x[1 + j * rs] = j * 2;
    x[sq.width + j * rs] = j * 3;
  }
  sq.Set_Bnd(1, x);

  for (let j = 1; j <= sq.height; j++)
  {
    assert.strictEqual(x[j * rs], -x[1 + j * rs]);
    assert.strictEqual(x[(sq.width + 1) + j * rs], -x[sq.width + j * rs]);
  }

  // Test b === 1 on tall rectangular grid (height > width)
  const tall = new FluidField({ width: 3, height: 6 });
  const tx = new Float32Array(tall.size);
  const trs = tall.row_size;
  for (let j = 1; j <= tall.height; j++)
  {
    tx[1 + j * trs] = j;
    tx[tall.width + j * trs] = j + 10;
  }
  tall.Set_Bnd(1, tx);
  for (let j = 1; j <= tall.height; j++)
  {
    assert.strictEqual(tx[j * trs], -j);
    assert.strictEqual(tx[(tall.width + 1) + j * trs], -(j + 10));
  }

  // Test b === 2 negates top and bottom boundaries
  const vy = new Float32Array(sq.size);
  for (let i = 1; i <= sq.width; i++)
  {
    vy[i + rs] = i;
    vy[i + sq.height * rs] = i + 5;
  }
  sq.Set_Bnd(2, vy);
  for (let i = 1; i <= sq.width; i++)
  {
    assert.strictEqual(vy[i], -i);
    assert.strictEqual(vy[i + (sq.height + 1) * rs], -(i + 5));
  }

  // Test b === 0 copies all boundaries and averages corners
  const sc = new Float32Array(sq.size);
  sc[1 + rs] = 10;
  sq.Set_Bnd(0, sc);
  assert.strictEqual(sc[1], 10);
  assert.strictEqual(sc[rs], 10);
  assert.strictEqual(sc[0], 10);
}

function Test_Lin_Solve()
{
  const field = new FluidField({ width: 5, height: 5, iterations: 50 });
  const rs = field.row_size;
  const x = new Float32Array(field.size);
  const x0 = new Float32Array(field.size);

  // Identity solve (a = 0, c = 1)
  x0[3 + 3 * rs] = 42;
  field.Lin_Solve(0, x, x0, 0, 1);
  assert.strictEqual(x[3 + 3 * rs], 42);

  // Diffusion solve (a = 1, c = 5) from center impulse must spread to all 4 neighbors
  x.fill(0);
  field.Lin_Solve(0, x, x0, 1, 5);
  const center = x[3 + 3 * rs];
  const left = x[2 + 3 * rs];
  const right = x[4 + 3 * rs];
  const up = x[3 + 2 * rs];
  const down = x[3 + 4 * rs];

  assert.ok(center > 0 && center < 42);
  assert.ok(left > 0 && right > 0 && up > 0 && down > 0);
  assert.ok(Math.abs(left - right) < 1e-4);
  assert.ok(Math.abs(up - down) < 1e-4);
}

function Test_Lin_Solve2()
{
  const field = new FluidField({ width: 7, height: 7, iterations: 30 });
  const rs = field.row_size;
  const x = new Float32Array(field.size);
  const x0 = new Float32Array(field.size);
  const y = new Float32Array(field.size);
  const y0 = new Float32Array(field.size);

  // Center impulse at (4, 4) — verify symmetric stencil for both x and y
  const center_idx = 4 + 4 * rs;
  x0[center_idx] = 100;
  y0[center_idx] = 100;

  field.Lin_Solve2(x, x0, y, y0, 1, 5);

  // Previously broken in x: left/right and up/down were asymmetric due to wrong offsets
  assert.ok(Math.abs(x[center_idx - 1] - x[center_idx + 1]) < 1e-3);
  assert.ok(Math.abs(x[center_idx - rs] - x[center_idx + rs]) < 1e-3);
  assert.ok(Math.abs(y[center_idx - 1] - y[center_idx + 1]) < 1e-3);
  assert.ok(Math.abs(y[center_idx - rs] - y[center_idx + rs]) < 1e-3);

  // Both x and y center values should converge to nearly the same positive value
  assert.ok(x[center_idx] > 0 && x[center_idx] < 100);
  assert.ok(Math.abs(x[center_idx] - y[center_idx]) < 1e-2);
}

function Test_Diffuse()
{
  const rs_field = new FluidField({ width: 5, height: 5, diff: 0 });
  const rs = rs_field.row_size;
  const src = new Float32Array(rs_field.size);
  const dst = new Float32Array(rs_field.size);
  src[3 + 3 * rs] = 10;

  // diff === 0 copies directly without spreading
  rs_field.Diffuse(0, dst, src, 0.1);
  assert.strictEqual(dst[3 + 3 * rs], 10);
  assert.strictEqual(dst[2 + 3 * rs], 0);

  // diff > 0 spreads density into neighbors
  rs_field.setDiffusion(0.05);
  dst.fill(0);
  rs_field.Diffuse(0, dst, src, 0.1);
  assert.ok(dst[3 + 3 * rs] < 10);
  assert.ok(dst[2 + 3 * rs] > 0);
  assert.ok(dst[4 + 3 * rs] > 0);
}

function Test_Diffuse2()
{
  const field = new FluidField({ width: 5, height: 5, visc: 0.05 });
  const rs = field.row_size;
  const u0 = new Float32Array(field.size);
  const v0 = new Float32Array(field.size);
  const u = new Float32Array(field.size);
  const v = new Float32Array(field.size);

  u0[3 + 3 * rs] = 10;
  v0[3 + 3 * rs] = 10;
  field.Diffuse2(u, u0, v, v0, 0.1);

  assert.ok(u[3 + 3 * rs] < 10 && u[2 + 3 * rs] > 0 && u[4 + 3 * rs] > 0);
  assert.ok(v[3 + 3 * rs] < 10 && v[3 + 2 * rs] > 0 && v[3 + 4 * rs] > 0);
}

function Test_Project()
{
  // Verify divergence reduction on a smooth divergent velocity field on a rectangular grid
  const field = new FluidField({ width: 16, height: 8, iterations: 60 });
  const rs = field.row_size;
  const u = new Float32Array(field.size);
  const v = new Float32Array(field.size);
  const p = new Float32Array(field.size);
  const div = new Float32Array(field.size);

  for (let j = 1; j <= field.height; j++)
  {
    const row = j * rs;
    const ny = j / (field.height + 1);
    for (let i = 1; i <= field.width; i++)
    {
      const nx = i / (field.width + 1);
      u[row + i] = Math.sin(Math.PI * nx);
      v[row + i] = Math.sin(Math.PI * ny);
    }
  }
  field.Set_Bnd(1, u);
  field.Set_Bnd(2, v);

  const div_before = Compute_Max_Divergence(field, u, v);
  field.Project(u, v, p, div);
  const div_after = Compute_Max_Divergence(field, u, v);

  assert.ok(div_before > 0);
  assert.ok(div_after < div_before * 0.35);
}

function Compute_Max_Divergence(field, u, v)
{
  const rs = field.row_size;
  let max_div = 0;
  for (let j = 1; j <= field.height; j++)
  {
    const row = j * rs;
    for (let i = 1; i <= field.width; i++)
    {
      const idx = row + i;
      const d = Math.abs((u[idx + 1] - u[idx - 1]) + (v[idx + rs] - v[idx - rs]));
      if (d > max_div) max_div = d;
    }
  }
  return max_div;
}

function Test_Reset()
{
  const field = new FluidField({ width: 8, height: 8 });
  const original_dens = field.dens;
  field.dens.fill(5);
  field.u.fill(2);
  field.v.fill(-2);

  field.reset();

  // Reuses typed array when size is unchanged and clears all entries
  assert.strictEqual(field.dens, original_dens);
  for (let i = 0; i < field.size; i++)
  {
    assert.strictEqual(field.dens[i], 0);
    assert.strictEqual(field.u[i], 0);
    assert.strictEqual(field.v[i], 0);
  }
}

function Test_Update()
{
  const field = new FluidField({ width: 16, height: 16 });

  // Calling update without displayFunc or uiCallback must not throw
  field.update();

  let rendered_view = null;
  let injected_once = false;

  function On_UI(view)
  {
    if (!injected_once)
    {
      view.setDensity(8, 8, 50);
      view.setVelocity(8, 8, 4, 2);
      // Out-of-bounds & invalid coordinates must clamp safely and never produce NaN
      view.setDensity(-5, -5, 10);
      view.setDensity(999, 999, 10);
      view.setDensity(NaN, 5, 10);
      view.setVelocity(16, 16, 1, 1);
      injected_once = true;
    }
  }

  function On_Display(view)
  {
    rendered_view = view;
  }

  field.setUICallback(On_UI);
  field.setDisplayFunction(On_Display);

  for (let step = 0; step < 5; step++)
  {
    field.update();
  }

  assert.ok(rendered_view !== null);
  assert.strictEqual(rendered_view.width(), 16);
  assert.strictEqual(rendered_view.height(), 16);

  // Clamped reads and NaN read must return finite numbers
  assert.ok(Number.isFinite(rendered_view.getDensity(-1, -1)));
  assert.ok(Number.isFinite(rendered_view.getDensity(16, 16)));
  assert.strictEqual(rendered_view.getDensity(NaN, 0), 0);
  assert.strictEqual(rendered_view.getXVelocity(NaN, 0), 0);
  assert.strictEqual(rendered_view.getYVelocity(0, Infinity), 0);

  // Verify total density is positive and no NaN crept into any buffer
  let total_density = 0;
  for (let y = 0; y < 16; y++)
  {
    for (let x = 0; x < 16; x++)
    {
      const d = rendered_view.getDensity(x, y);
      const vx = rendered_view.getXVelocity(x, y);
      const vy = rendered_view.getYVelocity(x, y);
      assert.ok(Number.isFinite(d));
      assert.ok(Number.isFinite(vx));
      assert.ok(Number.isFinite(vy));
      total_density += d;
    }
  }
  assert.ok(total_density > 0);
}
