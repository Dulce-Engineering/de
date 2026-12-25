import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Boulder, Barrel, Level_1a, Physics } = ctx;

test("Boulder.constructor()", Test_Constructor);
test("Boulder.Get_Attrs()", Test_Get_Attrs);
test("Boulder.Update()", Test_Update);
test("Boulder.Render()", Test_Render);
test("Level_1a.Init_Objs() includes Boulder", Test_Level_1a_Includes_Boulder);

function Test_Constructor()
{
  const boulder = new Boulder(ctx);
  const barrel = new Barrel(ctx);

  assert.strictEqual(boulder.ctx, ctx);
  assert.strictEqual(boulder.class_name, "Boulder");
  assert.strictEqual(boulder.r, 38);
  assert.ok(boulder.mass > barrel.mass, "Boulder must be heavier than Barrel");
  assert.ok(boulder.mu_static > barrel.mu_static, "Boulder must have higher static friction than Barrel");
  assert.ok(boulder.mu_kinetic > barrel.mu_kinetic, "Boulder must have higher kinetic friction than Barrel");
  assert.strictEqual(Physics.Is_Movable(boulder), true);
  assert.strictEqual(Physics.Is_Collider(boulder), true);
}

function Test_Get_Attrs()
{
  const boulder = new Boulder(ctx);
  const attrs = boulder.Get_Attrs();
  const keys = attrs.map(a => a.key);
  assert.ok(keys.includes("mass"));
  assert.ok(keys.includes("mu_static"));
  assert.ok(keys.includes("mu_kinetic"));
}

function Test_Update()
{
  const boulder = new Boulder(ctx);
  const canvas = { delta_sec: 1 / 60 };

  // Resting boulder does not rotate
  boulder.angle = 1.0;
  boulder.vx = 0;
  boulder.vy = 0;
  boulder.Update(canvas, 16.67);
  assert.strictEqual(boulder.angle, 1.0);

  // Dislodged boulder tumbles slowly
  boulder.vx = -3;
  boulder.vy = 0;
  boulder.Update(canvas, 33.34);
  assert.ok(boulder.angle < 1.0);
}

function Test_Render()
{
  const boulder = new Boulder(ctx);
  const calls = [];
  const mock_ctx =
  {
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    beginPath: () => {},
    closePath: () => {},
    arc: () => calls.push("arc"),
    ellipse: () => calls.push("ellipse"),
    moveTo: () => {},
    lineTo: () => {},
    fill: () => calls.push("fill"),
    stroke: () => calls.push("stroke"),
    createRadialGradient: () => ({ addColorStop: () => {} })
  };

  boulder.Render({ objs_ctx: mock_ctx }, 16.67);
  assert.strictEqual(calls.filter((c) => c === "save").length, 1);
  assert.strictEqual(calls.filter((c) => c === "restore").length, 1);
  assert.ok(calls.includes("ellipse"));
  assert.ok(calls.includes("fill"));
  assert.ok(calls.includes("stroke"));
}

function Test_Level_1a_Includes_Boulder()
{
  const level = new Level_1a(ctx);
  assert.deepStrictEqual(level.Init_Objs({ objs_canvas_sw: 1000, objs_canvas_sh: 1000 }), []);

  level.config = { coord_space: "normalized", objs: [{ class_name: "Boulder", x: 0.58, y: 0.72, angle: 1.1 }] };
  const objs = level.Init_Objs({ objs_canvas_sw: 1000, objs_canvas_sh: 1000 });
  const boulders = objs.filter((o) => o instanceof Boulder);

  assert.strictEqual(boulders.length, 1);
  assert.strictEqual(boulders[0].class_name, "Boulder");
}
