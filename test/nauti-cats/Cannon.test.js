import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";
import Cat from "../../public/app/nauti-cats/lib/game/obj/Cat.js";
import Cannon from "../../public/app/nauti-cats/lib/game/obj/Cannon.js";
import Level_1a from "../../public/app/nauti-cats/lib/game/level/Level_1a.js";

const ctx = new Ctx();

test("Cannon.constructor()", Test_Constructor);
test("Cannon.Init()", Test_Init);
test("Cannon.Angle_At()", Test_Angle_At);
test("Cannon.Get_Tip_Pos()", Test_Get_Tip_Pos);
test("Cannon.Fire()", Test_Fire);
test("Cannon.Update()", Test_Update);
test("Level_1a.Init_Objs()", Test_Level_1a_Init_Objs);

function Assert_Close(actual, expected, eps = 1e-9)
{
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `Expected ${actual} to be within ${eps} of ${expected}`
  );
}

function Test_Constructor()
{
  const cannon = new Cannon(ctx);
  assert.strictEqual(cannon.ctx, ctx);
  assert.strictEqual(cannon.id, null);
  assert.strictEqual(cannon.class_name, "cannon");
  assert.strictEqual(cannon.x, 0);
  assert.strictEqual(cannon.y, 0);
  Assert_Close(cannon.base_angle, -Math.PI / 2);
  assert.ok(cannon.swing_amplitude > 0);
  assert.ok(cannon.swing_period > 0);
  assert.strictEqual(cannon.start_time, null);
}

function Test_Init()
{
  const cannon = new Cannon(ctx);
  cannon.start_time = 5000;
  cannon.Init({});
  assert.strictEqual(cannon.start_time, null);
  Assert_Close(cannon.angle, cannon.base_angle - cannon.swing_amplitude);
}

function Test_Angle_At()
{
  const cannon = new Cannon(ctx);
  const T = cannon.swing_period;

  // Starts aimed to the left at t = 0
  Assert_Close(cannon.Angle_At(0), cannon.base_angle - cannon.swing_amplitude);
  // Passes straight upward (center) at T / 4
  Assert_Close(cannon.Angle_At(T / 4), cannon.base_angle);
  // Reaches right extreme at T / 2
  Assert_Close(cannon.Angle_At(T / 2), cannon.base_angle + cannon.swing_amplitude);
  // Returns through center at 3T / 4
  Assert_Close(cannon.Angle_At((3 * T) / 4), cannon.base_angle);
  // Loops back to left extreme at full period T and subsequent cycles
  Assert_Close(cannon.Angle_At(T), cannon.base_angle - cannon.swing_amplitude);
  Assert_Close(cannon.Angle_At(5 * T + T / 2), cannon.base_angle + cannon.swing_amplitude);
}

function Test_Get_Tip_Pos()
{
  const cannon = new Cannon(ctx);
  cannon.x = 500;
  cannon.y = 1000;
  cannon.barrel_length = 80;
  cannon.angle = -Math.PI / 2;

  const tip = cannon.Get_Tip_Pos();
  Assert_Close(tip.x, 500);
  Assert_Close(tip.y, 920);
}

function Test_Fire()
{
  const cannon = new Cannon(ctx);
  cannon.x = 500;
  cannon.y = 1000;
  cannon.barrel_length = 74;
  cannon.angle = -Math.PI / 2;

  const boosts = [];
  const mock_img = { src: "cats.png" };
  const mock_canvas =
  {
    objs: [cannon],
    cat_img: mock_img,
    Add_Fluid_Boost(x, y, vx, vy, density, radius, frames)
    {
      boosts.push({ x, y, vx, vy, density, radius, frames });
    }
  };

  const cat = cannon.Fire(mock_canvas);
  assert.ok(cat instanceof Cat);
  Assert_Close(cat.x, 500);
  Assert_Close(cat.y, 926);
  Assert_Close(cat.vx, 0);
  Assert_Close(cat.vy, -cannon.launch_speed);
  assert.strictEqual(cat.img, mock_img);
  assert.strictEqual(mock_canvas.objs[0], cat);
  assert.strictEqual(mock_canvas.objs[1], cannon);
  assert.strictEqual(boosts.length, 0);
}

function Test_Update()
{
  const cannon = new Cannon(ctx);
  cannon.start_time = 1000;

  cannon.Update({}, 1000);
  Assert_Close(cannon.angle, cannon.base_angle - cannon.swing_amplitude);

  cannon.Update({}, 1000 + cannon.swing_period / 4);
  Assert_Close(cannon.angle, cannon.base_angle);

  cannon.Update({}, 1000 + cannon.swing_period / 2);
  Assert_Close(cannon.angle, cannon.base_angle + cannon.swing_amplitude);
}

function Test_Level_1a_Init_Objs()
{
  const level = new Level_1a(ctx);
  const mock_canvas =
  {
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000,
    cat_img: {},
    home_img: {}
  };

  const objs = level.Init_Objs(mock_canvas);
  const cannon = objs.find(o => o.class_name === "cannon");

  assert.ok(cannon instanceof Cannon);
  assert.strictEqual(cannon.x, 500);
  assert.strictEqual(cannon.y, 1000);
  Assert_Close(cannon.base_angle, -Math.PI / 2);
}
