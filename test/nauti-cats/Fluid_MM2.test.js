import { test } from 'node:test';
import assert from 'node:assert';
import Fluid_MM2 from '../../public/app/nauti-cats/lib/Fluid_MM2.js';

test('Fluid_MM2.constructor()', Test_Constructor);
test('Fluid_MM2.setResolution()', Test_Set_Resolution);
test('Fluid_MM2.setIterations()', Test_Set_Iterations);
test('Fluid_MM2.reset()', Test_Reset);
test('Fluid_MM2.setCircleObstacle()', Test_Set_Circle_Obstacle);
test('Fluid_MM2.setRectObstacle()', Test_Set_Rect_Obstacle);
test('Fluid_MM2.Apply_Sources()', Test_Apply_Sources);
test('Fluid_MM2.solveIncompressibility()', Test_Solve_Incompressibility);
test('Fluid_MM2.update()', Test_Update);

function Test_Constructor()
{
  const field = new Fluid_MM2();
  assert.strictEqual(field.width, 64);
  assert.strictEqual(field.height, 64);
  assert.strictEqual(field.numX, 66);
  assert.strictEqual(field.numY, 66);
  assert.strictEqual(field.iterations(), 15);
  assert.strictEqual(field.dt, 0.1);
  assert.strictEqual(field.gravity, 0);
  assert.strictEqual(field.overRelaxation, 1.9);
  assert.ok(field.u instanceof Float32Array);
  assert.ok(field.v instanceof Float32Array);
  assert.ok(field.m instanceof Float32Array);
  assert.ok(field.s instanceof Float32Array);

  const custom = new Fluid_MM2({ width: 16, height: 12, iterations: 20, dt: 0.05, gravity: -9.81, overRelaxation: 1.5 });
  assert.strictEqual(custom.width, 16);
  assert.strictEqual(custom.height, 12);
  assert.strictEqual(custom.iterations(), 20);
  assert.strictEqual(custom.dt, 0.05);
  assert.strictEqual(custom.gravity, -9.81);
  assert.strictEqual(custom.overRelaxation, 1.5);
}

function Test_Set_Resolution()
{
  const field = new Fluid_MM2();

  assert.strictEqual(field.setResolution(64, 64), false);

  assert.strictEqual(field.setResolution(16, 32), true);
  assert.strictEqual(field.height, 16);
  assert.strictEqual(field.width, 32);
  assert.strictEqual(field.numX, 34);
  assert.strictEqual(field.numY, 18);
  assert.strictEqual(field.h, 1.0 / 32);

  // Reject invalid dimensions
  assert.strictEqual(field.setResolution(-10, -10), false);
  assert.strictEqual(field.setResolution(0, 16), false);
  assert.strictEqual(field.setResolution(12.5, 16), false);
  assert.strictEqual(field.setResolution(2000, 2000), false);
  assert.strictEqual(field.height, 16);
  assert.strictEqual(field.width, 32);
}

function Test_Set_Iterations()
{
  const field = new Fluid_MM2();
  field.setIterations(30);
  assert.strictEqual(field.iterations(), 30);

  field.setIterations(0);
  assert.strictEqual(field.iterations(), 30);

  field.setIterations(101);
  assert.strictEqual(field.iterations(), 30);

  field.setIterations(4.5);
  assert.strictEqual(field.iterations(), 30);
}

function Test_Reset()
{
  const field = new Fluid_MM2({ width: 6, height: 4 });
  const original_m = field.m;
  field.m.fill(5);
  field.u.fill(2);
  field.v.fill(-2);

  field.reset();

  // Reuses typed arrays and zeroes m, u, v
  assert.strictEqual(field.m, original_m);
  for (let i = 0; i < field.numCells; i++)
  {
    assert.strictEqual(field.m[i], 0);
    assert.strictEqual(field.u[i], 0);
    assert.strictEqual(field.v[i], 0);
  }

  // Closed-box solid mask: border cells 0.0, interior cells 1.0
  const n = field.numY;
  for (let i = 0; i < field.numX; i++)
  {
    for (let j = 0; j < field.numY; j++)
    {
      const is_border = (i === 0 || i === field.numX - 1 || j === 0 || j === field.numY - 1);
      assert.strictEqual(field.s[i * n + j], is_border ? 0.0 : 1.0);
    }
  }
}

function Test_Set_Circle_Obstacle()
{
  const field = new Fluid_MM2({ width: 20, height: 20, iterations: 20 });
  const n = field.numY;

  // Invalid inputs must be ignored
  field.setCircleObstacle(10, 10, 0);
  field.setCircleObstacle(10, 10, -3);
  field.setCircleObstacle(NaN, 10, 3);
  assert.strictEqual(field.s[11 * n + 11], 1.0);

  // Stamp circular obstacle at center (10, 10) with radius 3
  field.setCircleObstacle(10, 10, 3);
  assert.strictEqual(field.s[11 * n + 11], 0.0);
  assert.strictEqual(field.s[2 * n + 2], 1.0);

  // Push horizontal flow directly toward the obstacle and verify deflection around it
  let last_view = null;
  field.setUICallback((view) => Inject_Horizontal_Jet(view));
  field.setDisplayFunction((view) => { last_view = view; });

  for (let step = 0; step < 5; step++)
  {
    field.update();
  }

  // Interior of obstacle stays stationary
  assert.strictEqual(last_view.getXVelocity(10, 10), 0);
  assert.strictEqual(last_view.getYVelocity(10, 10), 0);
  assert.strictEqual(last_view.getDensity(10, 10), 0);

  // Fluid just upstream of the obstacle deflects upward above center and downward below it
  const vy_above = last_view.getYVelocity(6, 8);
  const vy_below = last_view.getYVelocity(6, 11);
  assert.ok(vy_above < 0);
  assert.ok(vy_below > 0);
}

function Inject_Horizontal_Jet(view)
{
  for (let y = 8; y <= 11; y++)
  {
    view.setVelocity(4, y, 8, 0);
    view.setDensity(4, y, 50);
  }
}

function Test_Set_Rect_Obstacle()
{
  const field = new Fluid_MM2({ width: 20, height: 20, iterations: 25 });
  const n = field.numY;

  // Invalid inputs must be ignored
  field.setRectObstacle(10, 10, 0, 2, 0);
  field.setRectObstacle(10, 10, 10, -1, 0);
  field.setRectObstacle(NaN, 10, 10, 2, 0);
  assert.strictEqual(field.s[11 * n + 11], 1.0);

  // Full vertical wall dividing the tank at x = 10 blocks horizontal flow across it
  field.setRectObstacle(10, 10, 20, 2, Math.PI / 2);
  assert.strictEqual(field.s[11 * n + 11], 0.0);
  assert.strictEqual(field.s[4 * n + 11], 1.0);
  assert.strictEqual(field.s[16 * n + 11], 1.0);

  let last_view = null;
  field.setUICallback((view) => Inject_Horizontal_Jet(view));
  field.setDisplayFunction((view) => { last_view = view; });

  for (let step = 0; step < 6; step++)
  {
    field.update();
  }

  // Right side of the solid wall must remain completely calm (watertight barrier)
  assert.strictEqual(last_view.getXVelocity(15, 10), 0);
  assert.strictEqual(last_view.getYVelocity(15, 10), 0);
  assert.strictEqual(last_view.getDensity(15, 10), 0);

  // Diagonal 45-degree thin wall must stamp continuous solid cells with no leak
  const diag = new Fluid_MM2({ width: 20, height: 20, iterations: 25 });
  diag.setRectObstacle(10, 10, 28, 1, Math.PI / 4);
  for (let k = 2; k < 18; k++)
  {
    assert.strictEqual(diag.s[(k + 1) * diag.numY + (k + 1)], 0.0);
  }
}

function Test_Apply_Sources()
{
  const field = new Fluid_MM2({ width: 8, height: 8, dt: 0.1, vel_scale: 1.0 });

  // Inject velocity & density on an interior cell and a wall-adjacent cell
  field.input_view.setDensity(4, 4, 50);
  field.input_view.setVelocity(4, 4, 10, -6);
  field.input_view.setVelocity(0, 0, 10, 10);

  field.Apply_Sources(0.1);

  assert.ok(Math.abs(field.output_view.getDensity(4, 4) - 5.0) < 1e-5);
  assert.ok(Math.abs(field.output_view.getXVelocity(4, 4) - 0.5) < 1e-5);
  assert.ok(Math.abs(field.output_view.getYVelocity(4, 4) - (-0.3)) < 1e-5);

  // Solid wall faces at i = 1 and j = 1 must stay 0.0
  const n = field.numY;
  assert.strictEqual(field.u[1 * n + 1], 0);
  assert.strictEqual(field.v[1 * n + 1], 0);
}

function Test_Solve_Incompressibility()
{
  const field = new Fluid_MM2({ width: 12, height: 12, iterations: 40 });
  const n = field.numY;

  // Inject divergent horizontal velocity inside the domain
  field.u[6 * n + 6] = 4.0;

  const div_before = Compute_Max_MAC_Divergence(field);
  field.solveIncompressibility(40, field.dt, 1.9);
  const div_after = Compute_Max_MAC_Divergence(field);

  assert.ok(div_before > 0);
  assert.ok(div_after < div_before * 0.05);
}

function Compute_Max_MAC_Divergence(field)
{
  const n = field.numY;
  let max_div = 0;
  for (let i = 1; i <= field.width; i++)
  {
    for (let j = 1; j <= field.height; j++)
    {
      const d = Math.abs(
        field.u[(i + 1) * n + j] - field.u[i * n + j] +
        field.v[i * n + j + 1] - field.v[i * n + j]
      );
      if (d > max_div) max_div = d;
    }
  }
  return max_div;
}

function Test_Update()
{
  const field = new Fluid_MM2({ width: 16, height: 16 });

  // Must not throw without callbacks
  field.update();

  let rendered_view = null;
  let injected_once = false;

  function On_UI(view)
  {
    if (!injected_once)
    {
      view.setDensity(8, 8, 50);
      view.setVelocity(8, 8, 10, 4);
      // Out-of-bounds & invalid coordinates must clamp safely without NaN
      view.setDensity(-5, -5, 10);
      view.setDensity(999, 999, 10);
      view.setDensity(NaN, 5, 10);
      view.setVelocity(16, 16, 2, 2);
      injected_once = true;
    }
  }

  function On_Display(view)
  {
    // Verify view is mutable (Fluid_Canvas attaches field.canvas = this)
    view.canvas = {};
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
  assert.strictEqual(rendered_view.getDensity(NaN, 0), 0);
  assert.strictEqual(rendered_view.getXVelocity(NaN, 0), 0);
  assert.strictEqual(rendered_view.getYVelocity(0, Infinity), 0);

  let total_density = 0;
  let max_speed = 0;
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
      const speed = Math.hypot(vx, vy);
      if (speed > max_speed) max_speed = speed;
    }
  }
  assert.ok(total_density > 0);
  assert.ok(max_speed > 0);
}
