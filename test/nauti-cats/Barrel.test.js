import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Barrel, Level_1a, Physics } = ctx;

test("Barrel.constructor()", Test_Constructor);
test("Barrel.Get_Attrs()", Test_Get_Attrs);
test("Barrel.Update()", Test_Update);
test("Barrel.Render()", Test_Render);
test("Level_1a.Init_Objs() includes Barrel", Test_Level_1a_Includes_Barrel);

function Test_Constructor()
{
  const barrel = new Barrel(ctx);
  assert.strictEqual(barrel.ctx, ctx);
  assert.strictEqual(barrel.class_name, "Barrel");
  assert.strictEqual(barrel.r, 22);
  assert.strictEqual(barrel.mass, 3);
  assert.ok(barrel.mu_static > 0);
  assert.ok(barrel.mu_kinetic > 0);
  assert.strictEqual(Physics.Is_Movable(barrel), true);
  assert.strictEqual(Physics.Is_Collider(barrel), true);
}

function Test_Get_Attrs()
{
  const barrel = new Barrel(ctx);
  const attrs = barrel.Get_Attrs();
  const keys = attrs.map(a => a.key);
  assert.ok(keys.includes("class_name"));
  assert.ok(keys.includes("mass"));
  assert.ok(keys.includes("mu_static"));
  assert.strictEqual(attrs.find(a => a.key === "class_name").readonly, true);
}

function Test_Update()
{
  const barrel = new Barrel(ctx);
  const canvas = { delta_sec: 1 / 60 };

  // Resting barrel does not spin
  barrel.angle = 0.5;
  barrel.vx = 0;
  barrel.vy = 0;
  barrel.Update(canvas, 16.67);
  assert.strictEqual(barrel.angle, 0.5);

  // Moving barrel rotates gently in direction of motion
  barrel.vx = 4;
  barrel.vy = 0;
  barrel.Update(canvas, 33.34);
  assert.ok(barrel.angle > 0.5);
}

function Test_Render()
{
  const barrel = new Barrel(ctx);
  const calls = [];
  const mock_ctx =
  {
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    beginPath: () => {},
    arc: () => calls.push("arc"),
    clip: () => calls.push("clip"),
    moveTo: () => {},
    lineTo: () => {},
    fill: () => calls.push("fill"),
    stroke: () => calls.push("stroke"),
    createRadialGradient: () => ({ addColorStop: () => {} })
  };

  barrel.Render({ objs_ctx: mock_ctx }, 16.67);
  assert.strictEqual(calls.filter((c) => c === "save").length, 2);
  assert.strictEqual(calls.filter((c) => c === "restore").length, 2);
  assert.ok(calls.includes("clip"));
  assert.ok(calls.includes("fill"));
  assert.ok(calls.includes("stroke"));
}

function Test_Level_1a_Includes_Barrel()
{
  const level = new Level_1a(ctx);
  assert.deepStrictEqual(level.Init_Objs({ objs_canvas_sw: 1000, objs_canvas_sh: 1000 }), []);

  level.config = { coord_space: "normalized", objs: [{ class_name: "Barrel", x: 0.42, y: 0.74, angle: 0.3 }] };
  const objs = level.Init_Objs({ objs_canvas_sw: 1000, objs_canvas_sh: 1000 });
  const barrels = objs.filter((o) => o instanceof Barrel);

  assert.strictEqual(barrels.length, 1);
  assert.strictEqual(barrels[0].class_name, "Barrel");
}
