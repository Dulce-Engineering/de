import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Physics, Cat, Rock } = ctx;

test("Physics.Is_Movable()", Test_Is_Movable);
test("Physics.Is_Collider()", Test_Is_Collider);
test("Physics.Get_Inv_Mass()", Test_Get_Inv_Mass);
test("Physics.Step_Body()", Test_Step_Body);
test("Physics.Handle_Border_Bounce()", Test_Handle_Border_Bounce);
test("Physics.Resolve_Collision()", Test_Resolve_Collision);

function Make_Mock_Canvas(objs = [], fluid_vx = 0, fluid_vy = 0)
{
  const segments = [];
  const canvas =
  {
    objs,
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000,
    delta_sec: 1 / 60,
    field:
    {
      output_view:
      {
        width: () => 128,
        height: () => 128,
        getXVelocity: () => fluid_vx / 100,
        getYVelocity: () => fluid_vy / 100
      }
    },
    Scale_Pos(pos, src_size, dest_size, as_int)
    {
      let x = pos.x * (dest_size.x / src_size.x);
      let y = pos.y * (dest_size.y / src_size.y);
      if (as_int)
      {
        x = Math.trunc(x);
        y = Math.trunc(y);
      }
      return { x, y };
    },
    Add_Fluid_Segment(x0, y0, x1, y1, vx, vy, density, radius, frames)
    {
      segments.push({ x0, y0, x1, y1, vx, vy, density, radius, frames });
    },
    segments
  };

  return canvas;
}

function Test_Is_Movable()
{
  const cat = new Cat(ctx);
  const rock = new Rock(ctx);

  assert.strictEqual(Physics.Is_Movable(cat), true);
  assert.strictEqual(Physics.Is_Movable(rock), false);
  assert.strictEqual(Physics.Is_Movable({ x: 0, y: 0 }), false);
  assert.strictEqual(Physics.Is_Movable(null), false);
}

function Test_Is_Collider()
{
  const cat = new Cat(ctx);
  const rock = new Rock(ctx);
  const ghost = new Cat(ctx);
  ghost.collidable = false;

  assert.strictEqual(Physics.Is_Collider(cat), true);
  assert.strictEqual(Physics.Is_Collider(rock), true);
  assert.strictEqual(Physics.Is_Collider(ghost), false);
  assert.strictEqual(Physics.Is_Collider({ x: 500, y: 500, r: 75 }), false);
}

function Test_Get_Inv_Mass()
{
  assert.strictEqual(Physics.Get_Inv_Mass({ mass: 1 }), 1);
  assert.strictEqual(Physics.Get_Inv_Mass({ mass: 4 }), 0.25);
  assert.strictEqual(Physics.Get_Inv_Mass({ mass: Infinity }), 0);
  assert.strictEqual(Physics.Get_Inv_Mass({}), 0);
}

function Test_Step_Body()
{
  const physics = new Physics(ctx);

  // Heavy body decelerates more slowly than a light body from the same launch speed
  const light = new Cat(ctx);
  light.x = 500;
  light.y = 900;
  light.vy = -40;
  light.mass = 1;

  const heavy = new Cat(ctx);
  heavy.x = 500;
  heavy.y = 900;
  heavy.vy = -40;
  heavy.mass = 4;

  const light_canvas = Make_Mock_Canvas([light], 0, 0);
  const heavy_canvas = Make_Mock_Canvas([heavy], 0, 0);

  physics.Step(light_canvas, 16.67);
  physics.Step(heavy_canvas, 16.67);

  assert.ok(Math.abs(heavy.vy) > Math.abs(light.vy), "Heavier body must retain more speed under drag");
  assert.strictEqual(light_canvas.segments.length, 1);
  assert.strictEqual(heavy_canvas.segments.length, 1);
  assert.ok(light_canvas.segments[0].vy < 0);

  // Over many frames in a steady current, body converges to drifting with the current
  const drifting = new Cat(ctx);
  drifting.x = 500;
  drifting.y = 500;
  drifting.vx = 30;
  drifting.vy = -30;
  const drift_canvas = Make_Mock_Canvas([drifting], 2, -1);

  for (let i = 0; i < 120; i++)
  {
    physics.Step(drift_canvas, i * 16.67);
  }

  assert.ok(Math.abs(drifting.vx - 2) < 0.05);
  assert.ok(Math.abs(drifting.vy - (-1)) < 0.05);

  const segs_before = drift_canvas.segments.length;
  physics.Step(drift_canvas, 2500);
  assert.strictEqual(drift_canvas.segments.length, segs_before);
}

function Test_Handle_Border_Bounce()
{
  const physics = new Physics(ctx);
  const cat = new Cat(ctx);
  cat.r = 8;
  cat.bounce_restitution = 0.5;

  cat.x = -2;
  cat.y = 500;
  cat.vx = -20;
  cat.vy = 0;
  assert.strictEqual(physics.Handle_Border_Bounce(cat, 1000, 1000), true);
  assert.strictEqual(cat.x, 18);
  assert.strictEqual(cat.vx, 10);

  cat.x = 500;
  cat.y = 0;
  cat.vx = 0;
  cat.vy = -16;
  assert.strictEqual(physics.Handle_Border_Bounce(cat, 1000, 1000), true);
  assert.strictEqual(cat.y, 16);
  assert.strictEqual(cat.vy, 8);

  cat.x = 500;
  cat.y = 500;
  assert.strictEqual(physics.Handle_Border_Bounce(cat, 1000, 1000), false);
}

function Test_Resolve_Collision()
{
  const physics = new Physics(ctx);

  // 1. Movable cat vs static rock (mass = Infinity)
  const rock = new Rock(ctx);
  rock.x = 300;
  rock.y = 600;
  rock.r = 50;

  const cat = new Cat(ctx);
  cat.x = 300;
  cat.y = 640;
  cat.vx = 0;
  cat.vy = -20;
  cat.r = 8;
  cat.bounce_restitution = 0.5;

  assert.strictEqual(physics.Resolve_Collision(rock, cat), true);
  assert.strictEqual(rock.x, 300);
  assert.strictEqual(rock.y, 600);
  assert.strictEqual(cat.y, 658);
  assert.strictEqual(cat.vy, 10);

  // 2. Light movable body (m = 1) colliding with heavier movable body (m = 4)
  const light_body = { x: 100, y: 100, vx: 10, vy: 0, r: 10, mass: 1, bounce_restitution: 1 };
  const heavy_body = { x: 115, y: 100, vx: 0, vy: 0, r: 10, mass: 4, bounce_restitution: 1 };

  const p_before = light_body.mass * light_body.vx + heavy_body.mass * heavy_body.vx;
  assert.strictEqual(physics.Resolve_Collision(light_body, heavy_body), true);
  const p_after = light_body.mass * light_body.vx + heavy_body.mass * heavy_body.vx;

  // Momentum conserved: p_before === p_after (10 === 10)
  assert.ok(Math.abs(p_after - p_before) < 1e-9);
  // Light body rebounds left (vx = -6), heavy body nudges right (vx = +4)
  assert.ok(Math.abs(light_body.vx - (-6)) < 1e-9);
  assert.ok(Math.abs(heavy_body.vx - 4) < 1e-9);
  // Overlap (5px) split 4:1 by inverse mass
  assert.ok(Math.abs(light_body.x - 96) < 1e-9);
  assert.ok(Math.abs(heavy_body.x - 116) < 1e-9);
}
