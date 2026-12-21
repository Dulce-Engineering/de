import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Rock, Cat, Level_1a } = ctx;

test("Rock.constructor()", Test_Constructor);
test("Rock.Init()", Test_Init);
test("Rock.Update()", Test_Update);
test("Rock.Render()", Test_Render);
test("Level_1a.Init_Objs() includes Rocks", Test_Level_1a_Rocks);

function Test_Constructor()
{
  const rock = new Rock(ctx);
  assert.strictEqual(rock.ctx, ctx);
  assert.strictEqual(rock.id, null);
  assert.strictEqual(rock.class_name, "rock");
  assert.strictEqual(rock.x, 0);
  assert.strictEqual(rock.y, 0);
  assert.strictEqual(rock.angle, 0);
  assert.strictEqual(rock.r, 48);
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
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000,
    field:
    {
      width: 128,
      height: 128,
      setCircleObstacle(cx, cy, radius)
      {
        obstacle_call = { cx, cy, radius };
      }
    },
    Scale_Pos(pos, src_size, dest_size)
    {
      return {
        x: pos.x * (dest_size.x / src_size.x),
        y: pos.y * (dest_size.y / src_size.y)
      };
    }
  };

  rock.Init(mock_canvas);
  assert.ok(obstacle_call);
  assert.strictEqual(obstacle_call.cx, 32);
  assert.strictEqual(obstacle_call.cy, 64);
  assert.strictEqual(obstacle_call.radius, 6.4);
}

function Test_Update()
{
  const rock = new Rock(ctx);
  rock.x = 300;
  rock.y = 600;
  rock.r = 50;

  const cat = new Cat(ctx);
  cat.x = 300;
  cat.y = 640; // overlapping bottom of rock (dist 40 < 50 + 8)
  cat.vx = 0;
  cat.vy = -20; // moving upward into rock
  cat.r = 8;
  cat.bounce_restitution = 0.5;

  rock.Update({ objs: [rock, cat] }, 1000);

  // Cat pushed out to perimeter (y = 600 + 58 = 658) and velocity reflected downward (+10)
  assert.strictEqual(cat.x, 300);
  assert.strictEqual(cat.y, 658);
  assert.strictEqual(cat.vx, 0);
  assert.strictEqual(cat.vy, 10);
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
    objs_canvas_sh: 1000,
    cat_img: {},
    home_img: {}
  };

  const objs = level.Init_Objs(mock_canvas);
  const rocks = objs.filter(o => o.class_name === "rock");

  assert.strictEqual(rocks.length, 2);
  assert.ok(rocks[0] instanceof Rock);
  assert.ok(rocks[1] instanceof Rock);
}
