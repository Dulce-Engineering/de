import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Home, Cat } = ctx;

test("Home.constructor()", Test_Constructor);
test("Home.Get_Attrs()", Test_Get_Attrs);
test("Home.Set_Attr()", Test_Set_Attr);
test("Home.Get_Img_Url()", Test_Get_Img_Url);
test("Home.Load_Img()", Test_Load_Img);
test("Home.Init()", Test_Init);
test("Home.Update()", Test_Update);
test("Home.Render()", Test_Render);
test("Home.Render_Selection_Highlight()", Test_Render_Selection_Highlight);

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

    Trigger_Load(w = 152)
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

function Test_Constructor()
{
  const home = new Home(ctx);
  assert.strictEqual(home.class_name, "Home");
  assert.strictEqual(home.x, 0);
  assert.strictEqual(home.y, 0);
  assert.strictEqual(home.r, 75);
  assert.strictEqual(home.obstacle_r, 50);
  assert.strictEqual(home.is_fluid_obstacle, true);
  assert.deepStrictEqual(home.img_urls, Home.DEFAULT_IMG_URLS);
  assert.notStrictEqual(home.img_urls, Home.DEFAULT_IMG_URLS);
  assert.strictEqual(home.variant_idx, 0);
  assert.strictEqual(home.img, null);
}

function Test_Get_Attrs()
{
  const home = new Home(ctx);
  home.id = 2;
  home.x = 120;
  home.y = 140;
  home.variant_idx = 2;

  const attrs = home.Get_Attrs();
  const keys = attrs.map(a => a.key);
  assert.deepStrictEqual(keys, ["id", "class_name", "x", "y", "r", "obstacle_r", "variant_idx"]);

  const variant_attr = attrs.find(a => a.key === "variant_idx");
  assert.strictEqual(variant_attr.value, 2);
  assert.strictEqual(variant_attr.type, "number");
  assert.strictEqual(variant_attr.min, 0);
  assert.strictEqual(variant_attr.max, 2);
  assert.strictEqual(variant_attr.step, 1);
}

function Test_Set_Attr()
{
  const home = new Home(ctx);
  home.Set_Attr("variant_idx", 1);
  assert.strictEqual(home.variant_idx, 1);

  // Clamps out-of-range and truncates fractional indices
  home.Set_Attr("variant_idx", 99);
  assert.strictEqual(home.variant_idx, 2);
  home.Set_Attr("variant_idx", -4);
  assert.strictEqual(home.variant_idx, 0);
  home.Set_Attr("variant_idx", 1.9);
  assert.strictEqual(home.variant_idx, 1);

  // Regular attributes pass through
  home.Set_Attr("r", 90);
  assert.strictEqual(home.r, 90);
}

function Test_Get_Img_Url()
{
  const home = new Home(ctx);
  assert.strictEqual(home.Get_Img_Url(), "image/portal-face-front.png");

  home.variant_idx = 1;
  assert.strictEqual(home.Get_Img_Url(), "image/portal-face-left.png");

  home.variant_idx = 2;
  assert.strictEqual(home.Get_Img_Url(), "image/portal-face-right.png");

  // Clamps out-of-bounds indices safely
  home.variant_idx = 10;
  assert.strictEqual(home.Get_Img_Url(), "image/portal-face-right.png");
  home.variant_idx = -3;
  assert.strictEqual(home.Get_Img_Url(), "image/portal-face-front.png");
}

function Test_Load_Img()
{
  const prev_image = globalThis.Image;
  const { Fake_Image, created } = Make_Fake_Image_Class();
  Home.img_cache.clear();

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

    const home = new Home(ctx);
    const img1 = home.Load_Img(canvas);
    assert.strictEqual(created.length, 1);
    assert.strictEqual(img1.src, "image/portal-face-front.png");
    assert.strictEqual(home.img, img1);

    // Second instance with same variant reuses cached image
    const home2 = new Home(ctx);
    const img2 = home2.Load_Img(canvas);
    assert.strictEqual(img2, img1);
    assert.strictEqual(created.length, 1);

    // Async load triggers paused canvas redraw
    img1.Trigger_Load(152);
    assert.ok(redraw_calls >= 1);

    // Changing variant_idx switches to the corresponding cached Image
    home.variant_idx = 2;
    const img3 = home.Load_Img(canvas);
    assert.strictEqual(created.length, 2);
    assert.strictEqual(img3.src, "image/portal-face-right.png");
    assert.strictEqual(home.img, img3);
  }
  finally
  {
    Home.img_cache.clear();
    globalThis.Image = prev_image;
  }
}

function Test_Init()
{
  const prev_image = globalThis.Image;
  const { Fake_Image } = Make_Fake_Image_Class();
  Home.img_cache.clear();

  try
  {
    globalThis.Image = Fake_Image;
    const obstacles = [];
    const canvas =
    {
      physics:
      {
        Add_Circle_Obstacle(x, y, r)
        {
          obstacles.push({ x, y, r });
        }
      }
    };

    const home = new Home(ctx);
    home.x = 200;
    home.y = 300;
    home.obstacle_r = 55;
    home.variant_idx = 1;
    home.Init(canvas);

    assert.ok(home.img instanceof Fake_Image);
    assert.strictEqual(home.img.src, "image/portal-face-left.png");
    assert.deepStrictEqual(obstacles, [{ x: 200, y: 300, r: 55 }]);
  }
  finally
  {
    Home.img_cache.clear();
    globalThis.Image = prev_image;
  }
}

function Test_Update()
{
  const home = new Home(ctx);
  home.x = 100;
  home.y = 100;
  home.r = 75;

  const near_cat = new Cat(ctx);
  near_cat.x = 120;
  near_cat.y = 110;
  near_cat.r = 20;

  const far_cat = new Cat(ctx);
  far_cat.x = 500;
  far_cat.y = 500;
  far_cat.r = 20;

  const played = [];
  const canvas =
  {
    objs: [near_cat, far_cat],
    score: 0,
    sfx:
    {
      Play(name, opts)
      {
        played.push({ name, opts });
      }
    }
  };

  home.Update(canvas, 0);
  assert.strictEqual(canvas.objs[0], null);
  assert.strictEqual(canvas.objs[1], far_cat);
  assert.strictEqual(canvas.score, 1);
  assert.deepStrictEqual(played, [{ name: "cat_rescue", opts: { streak: 0 } }]);
}

function Test_Render()
{
  const prev_image = globalThis.Image;
  const { Fake_Image } = Make_Fake_Image_Class();
  Home.img_cache.clear();

  try
  {
    globalThis.Image = Fake_Image;
    const draws = [];
    const canvas =
    {
      running: false,
      objs: [],
      objs_ctx:
      {
        drawImage(img, x, y)
        {
          draws.push({ img, x, y });
        }
      }
    };

    const home = new Home(ctx);
    // Unloaded image does not call drawImage
    home.Render(canvas, 0);
    assert.strictEqual(draws.length, 0);

    // Once loaded, draws centered at (-70, -94)
    home.img.Trigger_Load(152);
    home.Render(canvas, 0);
    assert.strictEqual(draws.length, 1);
    assert.strictEqual(draws[0].img, home.img);
    assert.strictEqual(draws[0].x, -70);
    assert.strictEqual(draws[0].y, -94);
  }
  finally
  {
    Home.img_cache.clear();
    globalThis.Image = prev_image;
  }
}

function Test_Render_Selection_Highlight()
{
  let arc_args = null;
  const canvas =
  {
    highlight_colour: "#ff0000",
    objs_ctx:
    {
      save() {},
      restore() {},
      setLineDash() {},
      beginPath() {},
      arc(...args) { arc_args = args; },
      stroke() {}
    }
  };

  const home = new Home(ctx);
  home.r = 75;
  home.Render_Selection_Highlight(canvas, 0);
  assert.ok(Array.isArray(arc_args));
  assert.strictEqual(arc_args[0], 0);
  assert.strictEqual(arc_args[1], 0);
  assert.strictEqual(arc_args[2], 85);
}
