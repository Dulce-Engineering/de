import test from "node:test";
import assert from "node:assert/strict";
import Cannon from "../../public/app/nauti-cats/lib/game/obj/Cannon.js";
import Level_1 from "../../public/app/nauti-cats/lib/game/level/Level_1.js";

test("Cannon.constructor()", Test_Constructor);
test("Cannon.Init()", Test_Init);
test("Cannon.Angle_At()", Test_Angle_At);
test("Cannon.Update()", Test_Update);
test("Level_1.Init_Objs()", Test_Level_1_Init_Objs);

function Assert_Close(actual, expected, eps = 1e-9)
{
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `Expected ${actual} to be within ${eps} of ${expected}`
  );
}

function Test_Constructor()
{
  const cannon = new Cannon();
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
  const cannon = new Cannon();
  cannon.start_time = 5000;
  cannon.Init({});
  assert.strictEqual(cannon.start_time, null);
  Assert_Close(cannon.angle, cannon.base_angle - cannon.swing_amplitude);
}

function Test_Angle_At()
{
  const cannon = new Cannon();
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

function Test_Update()
{
  const cannon = new Cannon();
  cannon.start_time = 1000;

  cannon.Update({}, 1000);
  Assert_Close(cannon.angle, cannon.base_angle - cannon.swing_amplitude);

  cannon.Update({}, 1000 + cannon.swing_period / 4);
  Assert_Close(cannon.angle, cannon.base_angle);

  cannon.Update({}, 1000 + cannon.swing_period / 2);
  Assert_Close(cannon.angle, cannon.base_angle + cannon.swing_amplitude);
}

function Test_Level_1_Init_Objs()
{
  const level = new Level_1();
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
