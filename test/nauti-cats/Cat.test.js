import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";
import Cat from "../../public/app/nauti-cats/lib/game/obj/Cat.js";

const ctx = new Ctx();

test("Cat.constructor()", Test_Constructor);
test("Cat.Update()", Test_Update);
test("Cat.Handle_Border_Bounce()", Test_Handle_Border_Bounce);
test("Cat.Limit_To_Range()", Test_Limit_To_Range);

function Make_Mock_Canvas(fluid_vx = 0, fluid_vy = 0)
{
  const segments = [];
  const canvas =
  {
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

function Test_Constructor()
{
  const cat = new Cat(ctx);
  assert.strictEqual(cat.ctx, ctx);
  assert.strictEqual(cat.class_name, "cat");
  assert.strictEqual(cat.vx, 0);
  assert.strictEqual(cat.vy, 0);
  assert.ok(cat.linear_drag > 0);
  assert.ok(cat.quad_drag > 0);
  assert.ok(cat.bounce_restitution > 0 && cat.bounce_restitution <= 1);
}

function Test_Update()
{
  // High-speed ballistic cat decelerates and transfers lost momentum into a fluid segment
  const canvas = Make_Mock_Canvas(0, 0);
  const cat = new Cat(ctx);
  cat.x = 500;
  cat.y = 900;
  cat.vx = 0;
  cat.vy = -50;

  cat.Update(canvas, 16.67);

  assert.ok(cat.vy > -50 && cat.vy < 0, `Expected drag to slow upward velocity, got ${cat.vy}`);
  assert.ok(cat.y < 900, "Expected cat to advance upward");
  assert.strictEqual(canvas.segments.length, 1, "Expected wake segment impulse on high-speed drag");
  assert.strictEqual(canvas.segments[0].y0, 900);
  assert.strictEqual(canvas.segments[0].y1, cat.y);
  assert.ok(canvas.segments[0].vy < 0, "Transferred momentum should push fluid in direction of travel");
  assert.ok(canvas.segments[0].density > 0, "Expected positive wake dye density");

  // Over many frames in a steady current, cat converges to drifting with the current
  const drift_canvas = Make_Mock_Canvas(2, -1);
  const drifting_cat = new Cat(ctx);
  drifting_cat.x = 500;
  drifting_cat.y = 500;
  drifting_cat.vx = 30;
  drifting_cat.vy = -30;

  for (let i = 0; i < 120; i++)
  {
    drifting_cat.Update(drift_canvas, i * 16.67);
  }

  assert.ok(Math.abs(drifting_cat.vx - 2) < 0.05, `Expected vx to settle near fluid vx (2), got ${drifting_cat.vx}`);
  assert.ok(Math.abs(drifting_cat.vy - (-1)) < 0.05, `Expected vy to settle near fluid vy (-1), got ${drifting_cat.vy}`);

  // Once settled into drift, lost speed is below wake_threshold so no further wake segments are stamped
  const seg_count_before = drift_canvas.segments.length;
  drifting_cat.Update(drift_canvas, 2000);
  assert.strictEqual(drift_canvas.segments.length, seg_count_before);
}

function Test_Handle_Border_Bounce()
{
  const cat = new Cat(ctx);
  cat.r = 8;
  cat.bounce_restitution = 0.5;

  // Left wall bounce
  cat.x = -2;
  cat.y = 500;
  cat.vx = -20;
  cat.vy = 0;
  assert.strictEqual(cat.Handle_Border_Bounce(1000, 1000), true);
  assert.strictEqual(cat.x, 18);
  assert.strictEqual(cat.vx, 10);

  // Top wall bounce
  cat.x = 500;
  cat.y = 0;
  cat.vx = 0;
  cat.vy = -16;
  assert.strictEqual(cat.Handle_Border_Bounce(1000, 1000), true);
  assert.strictEqual(cat.y, 16);
  assert.strictEqual(cat.vy, 8);

  // Inside bounds -> no bounce
  cat.x = 500;
  cat.y = 500;
  assert.strictEqual(cat.Handle_Border_Bounce(1000, 1000), false);
}

function Test_Limit_To_Range()
{
  assert.strictEqual(Cat.Limit_To_Range(-5, 0, 100), 0);
  assert.strictEqual(Cat.Limit_To_Range(150, 0, 100), 100);
  assert.strictEqual(Cat.Limit_To_Range(42, 0, 100), 42);
}
