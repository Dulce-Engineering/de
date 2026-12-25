import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Cat } = ctx;

test("Cat.Calc_Dir_16()", Test_Calc_Dir_16);
test("Cat.constructor()", Test_Constructor);
test("Cat.Get_Attrs()", Test_Get_Attrs);
test("Cat.Set_Attr()", Test_Set_Attr);
test("Cat.Get_Img_Url()", Test_Get_Img_Url);
test("Cat.Load_Img()", Test_Load_Img);
test("Cat.Init()", Test_Init);
test("Cat.Render()", Test_Render);

function Make_Fake_Image_Class()
{
  const created = [];

  class Fake_Image
  {
    constructor()
    {
      this.src = "";
      this.complete = false;
      this.naturalWidth = 0;
      this.listeners = new Map();
      created.push(this);
    }

    addEventListener(type, fn)
    {
      if (!this.listeners.has(type))
      {
        this.listeners.set(type, []);
      }
      this.listeners.get(type).push(fn);
    }

    Trigger_Load(w = 96)
    {
      this.complete = true;
      this.naturalWidth = w;
      const fns = this.listeners.get("load") || [];
      this.listeners.set("load", []);
      for (let i = 0; i < fns.length; i++)
      {
        fns[i]();
      }
    }
  }

  return { Fake_Image, created };
}

function Test_Calc_Dir_16()
{
  // Cardinal and intercardinal headings in canvas coords (+x East, +y South)
  assert.strictEqual(Cat.Calc_Dir_16(0, 10), 0);       // S
  assert.strictEqual(Cat.Calc_Dir_16(-10, 10), 2);     // SW
  assert.strictEqual(Cat.Calc_Dir_16(-10, 0), 4);      // W
  assert.strictEqual(Cat.Calc_Dir_16(-10, -10), 6);    // NW
  assert.strictEqual(Cat.Calc_Dir_16(0, -10), 8);      // N
  assert.strictEqual(Cat.Calc_Dir_16(10, -10), 10);    // NE
  assert.strictEqual(Cat.Calc_Dir_16(10, 0), 12);      // E
  assert.strictEqual(Cat.Calc_Dir_16(10, 10), 14);     // SE

  // 22.5-degree intermediate headings
  const s = Math.sin(Math.PI / 8);
  const c = Math.cos(Math.PI / 8);
  assert.strictEqual(Cat.Calc_Dir_16(-s, c), 1);       // SSW
  assert.strictEqual(Cat.Calc_Dir_16(-c, s), 3);       // WSW
  assert.strictEqual(Cat.Calc_Dir_16(-c, -s), 5);      // WNW
  assert.strictEqual(Cat.Calc_Dir_16(-s, -c), 7);      // NNW
  assert.strictEqual(Cat.Calc_Dir_16(s, -c), 9);       // NNE
  assert.strictEqual(Cat.Calc_Dir_16(c, -s), 11);      // ENE
  assert.strictEqual(Cat.Calc_Dir_16(c, s), 13);       // ESE
  assert.strictEqual(Cat.Calc_Dir_16(s, c), 15);       // SSE
}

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
  assert.deepStrictEqual(cat.img_urls, Cat.DEFAULT_IMG_URLS);
  assert.notStrictEqual(cat.img_urls, Cat.DEFAULT_IMG_URLS);
  assert.strictEqual(cat.variant_idx, 0);
  assert.strictEqual(cat.img, null);
  assert.strictEqual(cat.last_dir, 0);
}

function Test_Get_Attrs()
{
  const cat = new Cat(ctx);
  const attrs = cat.Get_Attrs();
  const variant_attr = attrs.find(a => a.key === "variant_idx");
  assert.ok(variant_attr);
  assert.strictEqual(variant_attr.type, "number");
  assert.strictEqual(variant_attr.min, 0);
  assert.strictEqual(variant_attr.max, 0);
  assert.strictEqual(variant_attr.step, 1);
}

function Test_Set_Attr()
{
  const cat = new Cat(ctx);
  cat.img_urls = ["image/cat-a.webp", "image/cat-b.webp"];
  cat.Set_Attr("variant_idx", 1);
  assert.strictEqual(cat.variant_idx, 1);

  cat.Set_Attr("variant_idx", 99);
  assert.strictEqual(cat.variant_idx, 1);
  cat.Set_Attr("variant_idx", -2);
  assert.strictEqual(cat.variant_idx, 0);

  cat.Set_Attr("r", 12);
  assert.strictEqual(cat.r, 12);
}

function Test_Get_Img_Url()
{
  const cat = new Cat(ctx);
  assert.strictEqual(cat.Get_Img_Url(), "image/cat-ginger-boat.webp");

  cat.img_urls = ["image/cat-a.webp", "image/cat-b.webp"];
  cat.variant_idx = 1;
  assert.strictEqual(cat.Get_Img_Url(), "image/cat-b.webp");
  cat.variant_idx = 10;
  assert.strictEqual(cat.Get_Img_Url(), "image/cat-b.webp");
}

function Test_Load_Img()
{
  const prev_image = globalThis.Image;
  const { Fake_Image, created } = Make_Fake_Image_Class();
  Cat.img_cache.clear();

  try
  {
    globalThis.Image = Fake_Image;

    let redraw_calls = 0;
    const canvas =
    {
      running: false,
      objs: [],
      Render_Objs()
      {
        redraw_calls++;
      }
    };

    const cat1 = new Cat(ctx);
    const img1 = cat1.Load_Img(canvas);
    assert.strictEqual(created.length, 1);
    assert.strictEqual(img1.src, "image/cat-ginger-boat.webp");

    // Second cat shares cached image
    const cat2 = new Cat(ctx);
    const img2 = cat2.Load_Img(canvas);
    assert.strictEqual(img2, img1);
    assert.strictEqual(created.length, 1);

    img1.Trigger_Load(96);
    assert.ok(redraw_calls >= 1);
  }
  finally
  {
    Cat.img_cache.clear();
    globalThis.Image = prev_image;
  }
}

function Test_Init()
{
  const prev_image = globalThis.Image;
  const { Fake_Image } = Make_Fake_Image_Class();
  Cat.img_cache.clear();

  try
  {
    globalThis.Image = Fake_Image;
    const cat = new Cat(ctx);
    cat.Init({});
    assert.ok(cat.img instanceof Fake_Image);
    assert.strictEqual(cat.img.src, "image/cat-ginger-boat.webp");
  }
  finally
  {
    Cat.img_cache.clear();
    globalThis.Image = prev_image;
  }
}

function Test_Render()
{
  const ops = [];
  const mock_img = { src: "image/cat-ginger-boat.webp" };
  const mock_canvas =
  {
    objs_ctx:
    {
      save() { ops.push(["save"]); },
      scale(sx, sy) { ops.push(["scale", sx, sy]); },
      restore() { ops.push(["restore"]); },
      drawImage(...args) { ops.push(["drawImage", ...args]); }
    }
  };

  const cat = new Cat(ctx);
  cat.img = mock_img;

  // 1. Unmirrored West heading (dir = 4 -> row 4, sy = 384, no scale)
  cat.vx = -5;
  cat.vy = 0;
  cat.Render(mock_canvas, 1000);
  assert.strictEqual(ops.length, 1);
  assert.strictEqual(ops[0][0], "drawImage");
  assert.strictEqual(ops[0][1], mock_img);
  assert.strictEqual(ops[0][2], 0);
  assert.strictEqual(ops[0][3], 4 * Cat.CELL_SIZE);
  assert.strictEqual(ops[0][4], Cat.CELL_SIZE);
  assert.strictEqual(ops[0][5], Cat.CELL_SIZE);
  assert.strictEqual(ops[0][6], -32);
  assert.strictEqual(ops[0][7], -32);
  assert.strictEqual(ops[0][8], 64);
  assert.strictEqual(ops[0][9], 64);

  // 2. Mirrored East heading (dir = 12 -> mirror row 16 - 12 = 4, wrapped in save/scale(-1,1)/restore)
  ops.length = 0;
  cat.vx = 5;
  cat.vy = 0;
  cat.Render(mock_canvas, 1016);
  assert.deepStrictEqual(ops[0], ["save"]);
  assert.deepStrictEqual(ops[1], ["scale", -1, 1]);
  assert.strictEqual(ops[2][0], "drawImage");
  assert.strictEqual(ops[2][3], 4 * Cat.CELL_SIZE);
  assert.deepStrictEqual(ops[3], ["restore"]);

  // 3. Stationary cat retains last_dir (12 -> mirrored row 4)
  ops.length = 0;
  cat.vx = 0;
  cat.vy = 0;
  cat.Render(mock_canvas, 1032);
  assert.strictEqual(cat.last_dir, 12);
  assert.deepStrictEqual(ops[1], ["scale", -1, 1]);
  assert.strictEqual(ops[2][3], 4 * Cat.CELL_SIZE);
}
