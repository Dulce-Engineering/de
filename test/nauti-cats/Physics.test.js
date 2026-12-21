import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Physics, Cat, Rock, Wall, Barrel, Boulder } = ctx;

test("Physics.Is_Movable()", Test_Is_Movable);
test("Physics.Is_Circle_Collider()", Test_Is_Circle_Collider);
test("Physics.Is_Box_Collider()", Test_Is_Box_Collider);
test("Physics.Is_Collider()", Test_Is_Collider);
test("Physics.Get_Inv_Mass()", Test_Get_Inv_Mass);
test("Physics.Get_Breakaway_Force()", Test_Get_Breakaway_Force);
test("Physics.Get_Breakaway_Impulse()", Test_Get_Breakaway_Impulse);
test("Physics.Compute_Circle_Box_Contact()", Test_Compute_Circle_Box_Contact);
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

function Test_Is_Circle_Collider()
{
  const cat = new Cat(ctx);
  const rock = new Rock(ctx);
  const wall = new Wall(ctx);

  assert.strictEqual(Physics.Is_Circle_Collider(cat), true);
  assert.strictEqual(Physics.Is_Circle_Collider(rock), true);
  assert.strictEqual(Physics.Is_Circle_Collider(wall), false);
}

function Test_Is_Box_Collider()
{
  const cat = new Cat(ctx);
  const wall = new Wall(ctx);
  const ghost_wall = new Wall(ctx);
  ghost_wall.collidable = false;

  assert.strictEqual(Physics.Is_Box_Collider(wall), true);
  assert.strictEqual(Physics.Is_Box_Collider(ghost_wall), false);
  assert.strictEqual(Physics.Is_Box_Collider(cat), false);
}

function Test_Is_Collider()
{
  const cat = new Cat(ctx);
  const rock = new Rock(ctx);
  const wall = new Wall(ctx);
  const ghost = new Cat(ctx);
  ghost.collidable = false;

  assert.strictEqual(Physics.Is_Collider(cat), true);
  assert.strictEqual(Physics.Is_Collider(rock), true);
  assert.strictEqual(Physics.Is_Collider(wall), true);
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

function Test_Get_Breakaway_Force()
{
  const physics = new Physics(ctx);
  const cat = new Cat(ctx);
  const barrel = new Barrel(ctx);
  const boulder = new Boulder(ctx);
  const rock = new Rock(ctx);

  assert.strictEqual(physics.Get_Breakaway_Force(cat), 0);
  assert.strictEqual(physics.Get_Breakaway_Force(rock), 0);
  assert.ok(Math.abs(physics.Get_Breakaway_Force(barrel) - (barrel.mu_static * barrel.mass)) < 1e-9);
  assert.ok(physics.Get_Breakaway_Force(boulder) > physics.Get_Breakaway_Force(barrel));
}

function Test_Get_Breakaway_Impulse()
{
  const physics = new Physics(ctx);
  const cat = new Cat(ctx);
  const barrel = new Barrel(ctx);
  const boulder = new Boulder(ctx);
  const rock = new Rock(ctx);

  assert.strictEqual(physics.Get_Breakaway_Impulse(cat), 0);
  assert.strictEqual(physics.Get_Breakaway_Impulse(rock), Infinity);
  assert.ok(physics.Get_Breakaway_Impulse(barrel) > 0);
  assert.ok(physics.Get_Breakaway_Impulse(boulder) > physics.Get_Breakaway_Impulse(barrel));

  // Once already moving above sleep speed, static breakaway impulse drops to 0
  boulder.vx = 2;
  assert.strictEqual(physics.Get_Breakaway_Impulse(boulder), 0);
}

function Test_Compute_Circle_Box_Contact()
{
  const physics = new Physics(ctx);
  const wall = new Wall(ctx);
  wall.x = 500;
  wall.y = 500;
  wall.length = 200;
  wall.thickness = 20;
  wall.angle = 0;

  // Separated circle returns null
  assert.strictEqual(physics.Compute_Circle_Box_Contact({ x: 500, y: 450, r: 10 }, wall), null);

  // Circle touching top face of horizontal wall -> normal points up (0, -1)
  const top_c = physics.Compute_Circle_Box_Contact({ x: 500, y: 486, r: 10 }, wall);
  assert.ok(top_c !== null);
  assert.ok(Math.abs(top_c.nx - 0) < 1e-9);
  assert.ok(Math.abs(top_c.ny - (-1)) < 1e-9);
  assert.ok(Math.abs(top_c.overlap - 6) < 1e-9);

  // Circle center strictly inside wall still produces valid push-out normal
  const inside_c = physics.Compute_Circle_Box_Contact({ x: 500, y: 502, r: 10 }, wall);
  assert.ok(inside_c !== null);
  assert.ok(Math.abs(inside_c.ny - 1) < 1e-9);
  assert.ok(Math.abs(inside_c.overlap - 18) < 1e-9);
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

  // Static friction: weak current does not budge Barrel or Boulder
  const barrel_weak = new Barrel(ctx);
  barrel_weak.x = 400;
  barrel_weak.y = 500;
  const boulder_weak = new Boulder(ctx);
  boulder_weak.x = 600;
  boulder_weak.y = 500;
  const weak_canvas = Make_Mock_Canvas([barrel_weak, boulder_weak], 2, 0);

  for (let i = 0; i < 10; i++)
  {
    physics.Step(weak_canvas, i * 16.67);
  }

  assert.strictEqual(barrel_weak.x, 400);
  assert.strictEqual(barrel_weak.vx, 0);
  assert.strictEqual(boulder_weak.x, 600);
  assert.strictEqual(boulder_weak.vx, 0);

  // Moderate current moves Barrel but still leaves Boulder locked
  const barrel_mod = new Barrel(ctx);
  barrel_mod.x = 400;
  barrel_mod.y = 500;
  const boulder_mod = new Boulder(ctx);
  boulder_mod.x = 600;
  boulder_mod.y = 500;
  const mod_canvas = Make_Mock_Canvas([barrel_mod, boulder_mod], 6, 0);

  physics.Step(mod_canvas, 16.67);
  assert.ok(barrel_mod.vx > 0 && barrel_mod.x > 400, "Moderate current should move Barrel");
  assert.strictEqual(boulder_mod.vx, 0, "Moderate current should not budge Boulder");
  assert.strictEqual(boulder_mod.x, 600);

  // Strong current overcomes Boulder static threshold
  const boulder_strong = new Boulder(ctx);
  boulder_strong.x = 600;
  boulder_strong.y = 500;
  const strong_canvas = Make_Mock_Canvas([boulder_strong], 30, 0);

  physics.Step(strong_canvas, 16.67);
  assert.ok(boulder_strong.vx > 0 && boulder_strong.x > 600, "Strong current should budge Boulder");

  // Kinetic friction brings a sliding Boulder cleanly back to 0 in still water
  boulder_strong.vx = 1.5;
  boulder_strong.vy = 0;
  const calm_canvas = Make_Mock_Canvas([boulder_strong], 0, 0);
  for (let i = 0; i < 20; i++)
  {
    physics.Step(calm_canvas, i * 16.67);
  }
  assert.strictEqual(boulder_strong.vx, 0);
  assert.strictEqual(boulder_strong.vy, 0);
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

  // 3. Slow drifting cat bounces off resting Boulder without budging it (position OR velocity)
  const boulder = new Boulder(ctx);
  boulder.x = 500;
  boulder.y = 500;
  const slow_cat = new Cat(ctx);
  slow_cat.x = 500 - (boulder.r + slow_cat.r - 4);
  slow_cat.y = 500;
  slow_cat.vx = 6;
  slow_cat.vy = 0;

  assert.strictEqual(physics.Resolve_Collision(slow_cat, boulder), true);
  assert.strictEqual(boulder.x, 500, "Locked boulder must not shift position on weak tap");
  assert.strictEqual(boulder.vx, 0, "Locked boulder must not gain velocity on weak tap");
  assert.ok(slow_cat.vx < 0, "Slow cat must bounce back off locked boulder");

  // 4. High-speed cannon cat dislodges resting Boulder
  const fast_cat = new Cat(ctx);
  fast_cat.x = 500 - (boulder.r + fast_cat.r - 4);
  fast_cat.y = 500;
  fast_cat.vx = 40;
  fast_cat.vy = 0;

  assert.strictEqual(physics.Resolve_Collision(fast_cat, boulder), true);
  assert.ok(boulder.vx > 0, "High-speed cannon cat must dislodge resting boulder");
  assert.ok(fast_cat.vx < 0, "Cannon cat rebounds off boulder");

  // 5. Moderate cat bumps resting Barrel loose
  const barrel = new Barrel(ctx);
  barrel.x = 400;
  barrel.y = 500;
  const med_cat = new Cat(ctx);
  med_cat.x = 400 - (barrel.r + med_cat.r - 4);
  med_cat.y = 500;
  med_cat.vx = 6;
  med_cat.vy = 0;

  assert.strictEqual(physics.Resolve_Collision(med_cat, barrel), true);
  assert.ok(barrel.vx > 0, "Moderate cat hit must move resting Barrel");

  // 6. Cat rebounds cleanly off a 45-degree rotated Wall (both argument orders)
  const wall = new Wall(ctx);
  wall.x = 500;
  wall.y = 500;
  wall.length = 240;
  wall.thickness = 16;
  wall.angle = Math.PI / 4;
  wall.bounce_restitution = 1;

  // Normal to 45-deg wall pointing up-right is (+1/sqrt2, -1/sqrt2)
  const inv_s2 = Math.SQRT1_2;
  const wall_cat = new Cat(ctx);
  wall_cat.r = 10;
  wall_cat.bounce_restitution = 1;
  // Place cat 14px from wall center along normal (half_t = 8, r = 10 -> 4px overlap)
  wall_cat.x = 500 + 14 * inv_s2;
  wall_cat.y = 500 - 14 * inv_s2;
  // Moving straight downward (0, +10) into the 45-deg wall should reflect straight right (+10, 0)
  wall_cat.vx = 0;
  wall_cat.vy = 10;

  assert.strictEqual(physics.Resolve_Collision(wall_cat, wall), true);
  assert.strictEqual(wall.x, 500);
  assert.strictEqual(wall.y, 500);
  assert.ok(Math.abs(wall_cat.vx - 10) < 1e-6, "45-deg wall must reflect downward motion to the right");
  assert.ok(Math.abs(wall_cat.vy - 0) < 1e-6);

  // Also test reversed argument order (wall first, cat second)
  wall_cat.x = 500 + 14 * inv_s2;
  wall_cat.y = 500 - 14 * inv_s2;
  wall_cat.vx = 0;
  wall_cat.vy = 10;
  assert.strictEqual(physics.Resolve_Collision(wall, wall_cat), true);
  assert.ok(Math.abs(wall_cat.vx - 10) < 1e-6);
  assert.ok(Math.abs(wall_cat.vy - 0) < 1e-6);
}
