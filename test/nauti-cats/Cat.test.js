import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Cat } = ctx;

test("Cat.constructor()", Test_Constructor);
test("Cat.Render()", Test_Render);

function Test_Constructor()
{
  const cat = new Cat(ctx);
  assert.strictEqual(cat.ctx, ctx);
  assert.strictEqual(cat.class_name, "Cat");
  assert.strictEqual(cat.mass, 1);
  assert.strictEqual(cat.vx, 0);
  assert.strictEqual(cat.vy, 0);
  assert.strictEqual(cat.r, 8);
  assert.ok(cat.linear_drag > 0);
  assert.ok(cat.quad_drag > 0);
  assert.ok(cat.bounce_restitution > 0 && cat.bounce_restitution <= 1);
}

function Test_Render()
{
  const draw_calls = [];
  const mock_img = { src: "cats.png" };
  const mock_canvas =
  {
    objs_ctx:
    {
      drawImage(...args)
      {
        draw_calls.push(args);
      }
    }
  };

  const cat = new Cat(ctx);
  cat.img = mock_img;
  cat.vx = 5;
  cat.vy = 0;

  cat.Render(mock_canvas, 1000);
  assert.strictEqual(draw_calls.length, 1);
  assert.strictEqual(draw_calls[0][0], mock_img);
  assert.strictEqual(draw_calls[0][5], -16);
  assert.strictEqual(draw_calls[0][6], -22);
}
