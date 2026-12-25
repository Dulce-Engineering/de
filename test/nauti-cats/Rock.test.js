import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Rock, Level_1a } = ctx;

test("Rock.constructor()", Test_Constructor);
test("Rock.Init()", Test_Init);
test("Rock.Render()", Test_Render);
test("Level_1a.Init_Objs() includes Rocks", Test_Level_1a_Rocks);

function Test_Constructor()
{
  const rock = new Rock(ctx);
  assert.strictEqual(rock.ctx, ctx);
  assert.strictEqual(rock.id, null);
  assert.strictEqual(rock.class_name, "Rock");
  assert.strictEqual(rock.x, 0);
  assert.strictEqual(rock.y, 0);
  assert.strictEqual(rock.angle, 0);
  assert.strictEqual(rock.r, 48);
  assert.strictEqual(rock.mass, Infinity);
  assert.strictEqual(rock.obstacle_r, null);
}

function Test_Init()
{
  const rock = new Rock(ctx);
  rock.x = 250;
  rock.y = 500;
  rock.r = 50;

  let obstacle_call = null;
  const mock_canvas =
  {
    physics:
    {
      Add_Circle_Obstacle(wx, wy, wr)
      {
        obstacle_call = { wx, wy, wr };
      }
    }
  };

  rock.Init(mock_canvas);
  assert.ok(obstacle_call);
  assert.strictEqual(obstacle_call.wx, 250);
  assert.strictEqual(obstacle_call.wy, 500);
  assert.strictEqual(obstacle_call.wr, 50);
}

function Test_Render()
{
  const calls = [];
  const mock_ctx =
  {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    save() { calls.push("save"); },
    restore() { calls.push("restore"); },
    beginPath() { calls.push("beginPath"); },
    closePath() { calls.push("closePath"); },
    moveTo(x, y) { calls.push(["moveTo", x, y]); },
    lineTo(x, y) { calls.push(["lineTo", x, y]); },
    arc(x, y, r, sa, ea) { calls.push(["arc", x, y, r]); },
    ellipse() { calls.push("ellipse"); },
    createRadialGradient() { return { addColorStop() {} }; },
    fill() { calls.push("fill"); },
    stroke() { calls.push("stroke"); }
  };

  const rock = new Rock(ctx);
  rock.x = 280;
  rock.y = 660;
  rock.r = 52;

  rock.Render({ objs_ctx: mock_ctx }, 1000);

  assert.strictEqual(calls[0], "save");
  assert.strictEqual(calls[calls.length - 1], "restore");
  // Water-foam halo centered at local origin (0, 0)
  const arc_call = calls.find(c => Array.isArray(c) && c[0] === "arc");
  assert.strictEqual(arc_call[1], 0);
  assert.strictEqual(arc_call[2], 0);
}

function Test_Level_1a_Rocks()
{
  const level = new Level_1a(ctx);
  const mock_canvas =
  {
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000
  };

  assert.deepStrictEqual(level.Init_Objs(mock_canvas), []);

  level.config = {
    coord_space: "normalized",
    objs: [
      { class_name: "Rock", x: 0.28, y: 0.66, r: 52, angle: 0.4 },
      { class_name: "Rock", x: 0.73, y: 0.58, r: 44, angle: 2.1 }
    ]
  };
  const objs = level.Init_Objs(mock_canvas);
  const rocks = objs.filter(o => o.class_name === "Rock");

  assert.strictEqual(rocks.length, 2);
  assert.ok(rocks[0] instanceof Rock);
  assert.ok(rocks[1] instanceof Rock);
}
