import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Wall, Level_1a, Physics } = ctx;

test("Wall.constructor()", Test_Constructor);
test("Wall.Get_Attrs()", Test_Get_Attrs);
test("Wall.Set_Endpoints()", Test_Set_Endpoints);
test("Wall.Init()", Test_Init);
test("Wall.Render()", Test_Render);
test("Level_1a.Init_Objs() includes Walls", Test_Level_1a_Includes_Walls);

function Test_Constructor()
{
  const wall = new Wall(ctx);
  assert.strictEqual(wall.ctx, ctx);
  assert.strictEqual(wall.class_name, "Wall");
  assert.strictEqual(wall.length, 200);
  assert.strictEqual(wall.thickness, 16);
  assert.strictEqual(wall.angle, 0);
  assert.strictEqual(wall.mass, Infinity);
  assert.strictEqual(Physics.Is_Movable(wall), false);
  assert.strictEqual(Physics.Is_Box_Collider(wall), true);
  assert.strictEqual(Physics.Is_Collider(wall), true);
}

function Test_Get_Attrs()
{
  const wall = new Wall(ctx);
  const attrs = wall.Get_Attrs();
  const keys = attrs.map(a => a.key);
  assert.ok(keys.includes("length"));
  assert.ok(keys.includes("thickness"));
  assert.ok(keys.includes("angle"));
  assert.strictEqual(attrs.find(a => a.key === "mass").readonly, true);
}

function Test_Set_Endpoints()
{
  const wall = new Wall(ctx);
  const ret = wall.Set_Endpoints(100, 200, 400, 600);

  assert.strictEqual(ret, wall);
  assert.strictEqual(wall.x, 250);
  assert.strictEqual(wall.y, 400);
  assert.strictEqual(wall.length, 500);
  assert.ok(Math.abs(wall.angle - Math.atan2(400, 300)) < 1e-9);
}

function Test_Init()
{
  const wall = new Wall(ctx);
  wall.x = 500;
  wall.y = 400;
  wall.length = 250;
  wall.thickness = 16;
  wall.angle = Math.PI / 4;

  const calls = [];
  const canvas =
  {
    physics:
    {
      Add_Rect_Obstacle(wx, wy, length, thickness, angle)
      {
        calls.push({ wx, wy, length, thickness, angle });
      }
    }
  };

  wall.Init(canvas);
  assert.strictEqual(calls.length, 1);
  assert.strictEqual(calls[0].wx, 500);
  assert.strictEqual(calls[0].wy, 400);
  assert.strictEqual(calls[0].length, 250);
  assert.strictEqual(calls[0].thickness, 16);
  assert.ok(Math.abs(calls[0].angle - Math.PI / 4) < 1e-9);
}

function Test_Render()
{
  const wall = new Wall(ctx);
  wall.length = 180;
  wall.thickness = 14;

  const calls = [];
  const mock_ctx =
  {
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    beginPath: () => {},
    roundRect: () => calls.push("roundRect"),
    fillRect: () => calls.push("fillRect"),
    moveTo: () => {},
    lineTo: () => {},
    arc: () => calls.push("arc"),
    fill: () => calls.push("fill"),
    stroke: () => calls.push("stroke"),
    createLinearGradient: () => ({ addColorStop: () => {} })
  };

  wall.Render({ objs_ctx: mock_ctx }, 16.67);
  assert.strictEqual(calls.filter((c) => c === "save").length, 1);
  assert.strictEqual(calls.filter((c) => c === "restore").length, 1);
  assert.strictEqual(calls.filter((c) => c === "roundRect").length, 3);
  assert.ok(calls.includes("fillRect"));
  assert.ok(calls.includes("arc"));
}

function Test_Level_1a_Includes_Walls()
{
  const level = new Level_1a(ctx);
  assert.deepStrictEqual(level.Init_Objs({ objs_canvas_sw: 1000, objs_canvas_sh: 1000 }), []);

  level.config = {
    coord_space: "normalized",
    objs: [
      { class_name: "Wall", x1: 0.22, y1: 0.4, x2: 0.42, y2: 0.2 },
      { class_name: "Wall", x1: 0.78, y1: 0.38, x2: 0.58, y2: 0.2 }
    ]
  };
  const objs = level.Init_Objs({ objs_canvas_sw: 1000, objs_canvas_sh: 1000 });
  const walls = objs.filter((o) => o instanceof Wall);

  assert.strictEqual(walls.length, 2);
  assert.ok(walls[0].length > 0);
  assert.ok(walls[1].length > 0);
}
