import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";
import Water from "../../public/app/nauti-cats/lib/game/obj/Water.js";
import Level_1 from "../../public/app/nauti-cats/lib/game/level/Level_1.js";

const ctx = new Ctx();

test("Water.constructor()", Test_Constructor);
test("Water.To_Colour()", Test_To_Colour);
test("Water.Init()", Test_Init);
test("Water.Render()", Test_Render);
test("Level_1.Init_Objs() includes Water", Test_Level_1_Water);

function Test_Constructor()
{
  const water = new Water(ctx);
  assert.strictEqual(water.ctx, ctx);
  assert.strictEqual(water.id, null);
  assert.strictEqual(water.class_name, "water");
  assert.strictEqual(water.buffer, null);
  assert.strictEqual(water.buffer_data, null);
  assert.strictEqual(water.clamp_data, false);
}

function Test_To_Colour()
{
  const water = new Water(ctx);

  const c0 = water.To_Colour(0);
  assert.deepStrictEqual(c0, { r: 173, g: 205, b: 212 });

  const c50 = water.To_Colour(50);
  assert.deepStrictEqual(c50, { r: 10, g: 56, b: 89 });

  const c300 = water.To_Colour(300);
  assert.deepStrictEqual(c300, { r: 173, g: 205, b: 212 });
}

function Test_Init()
{
  const water = new Water(ctx);
  water.buffer = { width: 4, height: 4 };
  water.buffer_data = { data: new Uint8ClampedArray(64) };
  water.clamp_data = true;

  water.Init({});
  assert.strictEqual(water.buffer, null);
  assert.strictEqual(water.buffer_data, null);
  assert.strictEqual(water.clamp_data, false);
}

function Test_Render()
{
  const water = new Water(ctx);
  const img_data = { data: new Uint8ClampedArray(2 * 2 * 4) };
  for (let i = 3; i < img_data.data.length; i += 4)
  {
    img_data.data[i] = 255;
  }
  water.buffer = { width: 2, height: 2 };
  water.buffer_data = img_data;

  let put_args = null;
  const mock_canvas =
  {
    field:
    {
      output_view:
      {
        width: () => 2,
        height: () => 2,
        getDensity: (x, y) => (x === 0 && y === 0 ? 0 : (50 * 5) / 255)
      }
    },
    canvas_ctx:
    {
      putImageData(data, dx, dy)
      {
        put_args = { data, dx, dy };
      }
    }
  };

  water.Render(mock_canvas, 1000);

  assert.ok(put_args);
  assert.strictEqual(put_args.dx, 0);
  assert.strictEqual(put_args.dy, 0);
  // Pixel (0, 0) -> density 0 -> (173, 205, 212, 255)
  assert.deepStrictEqual([...img_data.data.slice(0, 4)], [173, 205, 212, 255]);
  // Pixel (1, 0) -> scaled density 50 -> (10, 56, 89, 255)
  assert.deepStrictEqual([...img_data.data.slice(4, 8)], [10, 56, 89, 255]);
}

function Test_Level_1_Water()
{
  const level = new Level_1(ctx);
  const mock_canvas =
  {
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000,
    cat_img: {},
    home_img: {}
  };

  const objs = level.Init_Objs(mock_canvas);
  const water = objs.find(o => o.class_name === "water");

  assert.ok(water instanceof Water);
  assert.strictEqual(objs[0], water);
}
