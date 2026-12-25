import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Jet, Level_1a, Physics } = ctx;

test("Jet.constructor()", Test_Constructor);
test("Jet.Get_Attrs()", Test_Get_Attrs);
test("Jet.Get_Nozzle_Pos()", Test_Get_Nozzle_Pos);
test("Jet.Init()", Test_Init);
test("Jet.Update()", Test_Update);
test("Jet.Render()", Test_Render);
test("Level_1a.Init_Objs() includes Jets", Test_Level_1a_Includes_Jets);

function Test_Constructor()
{
  const jet = new Jet(ctx);
  assert.strictEqual(jet.ctx, ctx);
  assert.strictEqual(jet.class_name, "Jet");
  assert.strictEqual(jet.angle, 0);
  assert.strictEqual(jet.strength, 12);
  assert.strictEqual(jet.active, true);
  assert.strictEqual(jet.mass, Infinity);
  assert.strictEqual(Physics.Is_Movable(jet), false);
  assert.strictEqual(Physics.Is_Collider(jet), true);
}

function Test_Get_Attrs()
{
  const jet = new Jet(ctx);
  const attrs = jet.Get_Attrs();
  const keys = attrs.map(a => a.key);
  assert.ok(keys.includes("angle"));
  assert.ok(keys.includes("strength"));
  assert.ok(keys.includes("active"));
  assert.strictEqual(attrs.find(a => a.key === "active").type, "boolean");
}

function Test_Get_Nozzle_Pos()
{
  const jet = new Jet(ctx);
  jet.x = 200;
  jet.y = 300;
  jet.nozzle_offset = 40;
  jet.angle = Math.PI / 2;

  const pos = jet.Get_Nozzle_Pos();
  assert.ok(Math.abs(pos.x - 200) < 1e-9);
  assert.ok(Math.abs(pos.y - 340) < 1e-9);
}

function Test_Init()
{
  const jet = new Jet(ctx);
  jet.x = 250;
  jet.y = 500;
  jet.r = 20;

  const calls = [];
  const canvas =
  {
    physics:
    {
      Add_Circle_Obstacle(wx, wy, wr)
      {
        calls.push({ wx, wy, wr });
      }
    }
  };

  jet.Init(canvas);
  assert.strictEqual(calls.length, 1);
  assert.strictEqual(calls[0].wx, 250);
  assert.strictEqual(calls[0].wy, 500);
  assert.strictEqual(calls[0].wr, 20);
}

function Test_Update()
{
  const jet = new Jet(ctx);
  jet.x = 100;
  jet.y = 200;
  jet.angle = 0;
  jet.strength = 18;
  jet.density = 15;
  jet.nozzle_offset = 30;
  jet.nozzle_radius = 2;

  const boosts = [];
  const canvas =
  {
    physics:
    {
      Add_Fluid_Boost(x, y, vx, vy, density, radius, frames)
      {
        boosts.push({ x, y, vx, vy, density, radius, frames });
      }
    }
  };

  // Active jet injects fluid boost along angle
  jet.Update(canvas, 16.67);
  assert.strictEqual(boosts.length, 1);
  assert.ok(Math.abs(boosts[0].x - 130) < 1e-9);
  assert.ok(Math.abs(boosts[0].y - 200) < 1e-9);
  assert.ok(Math.abs(boosts[0].vx - 18) < 1e-9);
  assert.ok(Math.abs(boosts[0].vy - 0) < 1e-9);
  assert.strictEqual(boosts[0].density, 15);
  assert.strictEqual(boosts[0].radius, 2);
  assert.strictEqual(boosts[0].frames, 1);

  // Inactive jet or zero strength injects nothing
  jet.active = false;
  jet.Update(canvas, 33.34);
  assert.strictEqual(boosts.length, 1);

  jet.active = true;
  jet.strength = 0;
  jet.Update(canvas, 50);
  assert.strictEqual(boosts.length, 1);
}

function Test_Render()
{
  const jet = new Jet(ctx);
  const calls = [];
  const mock_ctx =
  {
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    beginPath: () => {},
    closePath: () => {},
    arc: () => calls.push("arc"),
    moveTo: () => {},
    lineTo: () => {},
    fillRect: () => calls.push("fillRect"),
    fill: () => calls.push("fill"),
    stroke: () => calls.push("stroke"),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} })
  };

  jet.Render({ objs_ctx: mock_ctx }, 250);
  assert.strictEqual(calls.filter((c) => c === "save").length, 1);
  assert.strictEqual(calls.filter((c) => c === "restore").length, 1);
  assert.ok(calls.includes("fillRect"));
  assert.ok(calls.filter((c) => c === "stroke").length >= 6);
}

function Test_Level_1a_Includes_Jets()
{
  const level = new Level_1a(ctx);
  assert.deepStrictEqual(level.Init_Objs({ objs_canvas_sw: 1000, objs_canvas_sh: 1000 }), []);

  level.config = {
    coord_space: "normalized",
    objs: [
      { class_name: "Jet", x: 0.12, y: 0.48, angle: -0.35, strength: 0.1 },
      { class_name: "Jet", x: 0.86, y: 0.28, angle: 2.55, strength: 0.1 }
    ]
  };
  const objs = level.Init_Objs({ objs_canvas_sw: 1000, objs_canvas_sh: 1000 });
  const jets = objs.filter((o) => o instanceof Jet);

  assert.strictEqual(jets.length, 2);
  assert.ok(jets[0].strength > 0);
  assert.ok(jets[1].strength > 0);
}
