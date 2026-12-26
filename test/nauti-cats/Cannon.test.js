import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Cat, Cannon, Level_1a } = ctx;

test("Cannon.constructor()", Test_Constructor);
test("Cannon.Get_Attrs()", Test_Get_Attrs);
test("Cannon.Set_Attr()", Test_Set_Attr);
test("Cannon.Get_Img_Url()", Test_Get_Img_Url);
test("Cannon.Load_Img()", Test_Load_Img);
test("Cannon.Init()", Test_Init);
test("Cannon.Angle_At()", Test_Angle_At);
test("Cannon.Get_Tip_Pos()", Test_Get_Tip_Pos);
test("Cannon.Fire()", Test_Fire);
test("Cannon.Update()", Test_Update);
test("Cannon.Render()", Test_Render);
test("Level_1a.Init_Objs()", Test_Level_1a_Init_Objs);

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
      this.listeners = [];
      created.push(this);
    }

    addEventListener(type, fn)
    {
      if (type === "load")
      {
        this.listeners.push(fn);
      }
    }

    Trigger_Load(width = 256)
    {
      this.complete = true;
      this.naturalWidth = width;
      for (const fn of this.listeners)
      {
        fn();
      }
      this.listeners = [];
    }
  }

  return { Fake_Image, created };
}

function Assert_Close(actual, expected, eps = 1e-9)
{
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `Expected ${actual} to be within ${eps} of ${expected}`
  );
}

function Test_Constructor()
{
  const cannon = new Cannon(ctx);
  assert.strictEqual(cannon.ctx, ctx);
  assert.strictEqual(cannon.id, null);
  assert.strictEqual(cannon.class_name, "Cannon");
  assert.strictEqual(cannon.x, 0);
  assert.strictEqual(cannon.y, 0);
  Assert_Close(cannon.base_angle, -Math.PI / 2);
  assert.ok(cannon.swing_amplitude > 0);
  assert.ok(cannon.swing_period > 0);
  assert.strictEqual(cannon.elapsed_ms, 0);
  assert.strictEqual(cannon.last_timestamp, null);
  assert.strictEqual(cannon.cat_count, 30);
  assert.strictEqual(cannon.cats_left, 30);
  assert.ok(cannon.jet_strength > 0);
  assert.ok(cannon.jet_density > 0);
  assert.strictEqual(cannon.img_url, "image/boat-cannon.webp");
  assert.strictEqual(cannon.img, null);
}

function Test_Get_Attrs()
{
  const cannon = new Cannon(ctx);
  cannon.cat_count = 12;
  cannon.cats_left = 7;

  const attrs = cannon.Get_Attrs();
  const cat_count_attr = attrs.find(a => a.key === "cat_count");
  const cats_left_attr = attrs.find(a => a.key === "cats_left");
  assert.ok(cat_count_attr);
  assert.strictEqual(cat_count_attr.value, 12);
  assert.strictEqual(cat_count_attr.type, "number");
  assert.strictEqual(cat_count_attr.min, 0);
  assert.strictEqual(cat_count_attr.step, 1);
  assert.strictEqual(Boolean(cat_count_attr.readonly), false);

  assert.ok(cats_left_attr);
  assert.strictEqual(cats_left_attr.value, 7);
  assert.strictEqual(cats_left_attr.readonly, true);
}

function Test_Set_Attr()
{
  const cannon = new Cannon(ctx);
  cannon.Set_Attr("cat_count", 15);
  assert.strictEqual(cannon.cat_count, 15);
  assert.strictEqual(cannon.cats_left, 15);

  cannon.Set_Attr("cat_count", -5);
  assert.strictEqual(cannon.cat_count, 0);
  assert.strictEqual(cannon.cats_left, 0);

  cannon.Set_Attr("cat_count", 8.9);
  assert.strictEqual(cannon.cat_count, 8);
  assert.strictEqual(cannon.cats_left, 8);

  cannon.Set_Attr("launch_speed", 22);
  assert.strictEqual(cannon.launch_speed, 22);
}

function Test_Get_Img_Url()
{
  const cannon = new Cannon(ctx);
  assert.strictEqual(cannon.Get_Img_Url(), "image/boat-cannon.webp");

  cannon.img_url = "  image/custom-cannon.webp  ";
  assert.strictEqual(cannon.Get_Img_Url(), "image/custom-cannon.webp");

  cannon.img_url = "";
  assert.strictEqual(cannon.Get_Img_Url(), "image/boat-cannon.webp");
}

function Test_Load_Img()
{
  const prev_image = globalThis.Image;
  const { Fake_Image, created } = Make_Fake_Image_Class();
  Cannon.img_cache.clear();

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

    const cannon1 = new Cannon(ctx);
    const img1 = cannon1.Load_Img(canvas);
    assert.strictEqual(created.length, 1);
    assert.strictEqual(img1.src, "image/boat-cannon.webp");

    // Second cannon shares cached sprite image
    const cannon2 = new Cannon(ctx);
    const img2 = cannon2.Load_Img(canvas);
    assert.strictEqual(img2, img1);
    assert.strictEqual(created.length, 1);

    img1.Trigger_Load(256);
    assert.ok(redraw_calls >= 1);
  }
  finally
  {
    Cannon.img_cache.clear();
    globalThis.Image = prev_image;
  }
}

function Test_Init()
{
  const cannon = new Cannon(ctx);
  cannon.cat_count = 10;
  cannon.cats_left = 2;
  cannon.elapsed_ms = 5000;
  cannon.last_timestamp = 9000;
  cannon.Init({});
  assert.strictEqual(cannon.elapsed_ms, 0);
  assert.strictEqual(cannon.last_timestamp, null);
  assert.strictEqual(cannon.cats_left, 10);
  Assert_Close(cannon.angle, cannon.base_angle - cannon.swing_amplitude);
}

function Test_Angle_At()
{
  const cannon = new Cannon(ctx);
  const T = cannon.swing_period;

  // Starts aimed to the left at t = 0
  Assert_Close(cannon.Angle_At(0), cannon.base_angle - cannon.swing_amplitude);
  // Passes straight upward (center) at T / 4
  Assert_Close(cannon.Angle_At(T / 4), cannon.base_angle);
  // Reaches right extreme at T / 2
  Assert_Close(cannon.Angle_At(T / 2), cannon.base_angle + cannon.swing_amplitude);
  // Returns through center at 3T / 4
  Assert_Close(cannon.Angle_At((3 * T) / 4), cannon.base_angle);
  // Loops back to left extreme at full period T and subsequent cycles
  Assert_Close(cannon.Angle_At(T), cannon.base_angle - cannon.swing_amplitude);
  Assert_Close(cannon.Angle_At(5 * T + T / 2), cannon.base_angle + cannon.swing_amplitude);
}

function Test_Get_Tip_Pos()
{
  const cannon = new Cannon(ctx);
  cannon.x = 500;
  cannon.y = 1000;
  cannon.barrel_length = 80;
  cannon.angle = -Math.PI / 2;

  const tip = cannon.Get_Tip_Pos();
  Assert_Close(tip.x, 500);
  Assert_Close(tip.y, 920);
}

function Test_Fire()
{
  const cannon = new Cannon(ctx);
  cannon.x = 500;
  cannon.y = 1000;
  cannon.barrel_length = 74;
  cannon.angle = -Math.PI / 2;
  cannon.cat_count = 2;
  cannon.Init({});
  cannon.angle = -Math.PI / 2;

  const boosts = [];
  const mock_canvas =
  {
    objs: [cannon],
    physics:
    {
      Add_Fluid_Boost(x, y, vx, vy, density, radius, frames)
      {
        boosts.push({ x, y, vx, vy, density, radius, frames });
      }
    }
  };

  // First fire launches a cat and decrements cats_left
  const cat1 = cannon.Fire(mock_canvas);
  assert.ok(cat1 instanceof Cat);
  Assert_Close(cat1.x, 500);
  Assert_Close(cat1.y, 926);
  Assert_Close(cat1.vx, 0);
  Assert_Close(cat1.vy, -cannon.launch_speed);
  assert.strictEqual(cat1.Get_Img_Url(), "image/cat-ginger-boat.webp");
  assert.strictEqual(cannon.cats_left, 1);
  assert.strictEqual(mock_canvas.objs[0], cat1);
  assert.strictEqual(mock_canvas.objs[1], cannon);
  assert.strictEqual(boosts.length, 0);

  // Second fire launches the final cat
  const cat2 = cannon.Fire(mock_canvas);
  assert.ok(cat2 instanceof Cat);
  assert.strictEqual(cannon.cats_left, 0);
  assert.strictEqual(boosts.length, 0);

  // Third fire with 0 cats left spawns no cat and projects a directional fluid current
  const empty_fire = cannon.Fire(mock_canvas);
  assert.strictEqual(empty_fire, null);
  assert.strictEqual(cannon.cats_left, 0);
  assert.strictEqual(mock_canvas.objs.filter(o => o instanceof Cat).length, 2);
  assert.strictEqual(boosts.length, 1);
  Assert_Close(boosts[0].x, 500);
  Assert_Close(boosts[0].y, 926);
  Assert_Close(boosts[0].vx, 0);
  Assert_Close(boosts[0].vy, -cannon.jet_strength);
  assert.strictEqual(boosts[0].density, cannon.jet_density);
  assert.strictEqual(boosts[0].radius, cannon.jet_radius);
  assert.strictEqual(boosts[0].frames, cannon.jet_frames);
}

function Test_Update()
{
  // Fallback mode without canvas.delta_sec
  const fallback_cannon = new Cannon(ctx);
  fallback_cannon.Update({}, 1000);
  Assert_Close(fallback_cannon.angle, fallback_cannon.base_angle - fallback_cannon.swing_amplitude);

  fallback_cannon.Update({}, 1000 + fallback_cannon.swing_period / 4);
  Assert_Close(fallback_cannon.angle, fallback_cannon.base_angle);

  fallback_cannon.Update({}, 1000 + fallback_cannon.swing_period / 2);
  Assert_Close(fallback_cannon.angle, fallback_cannon.base_angle + fallback_cannon.swing_amplitude);

  // Active delta_sec mode with a long pause where timestamp jumps forward
  const cannon = new Cannon(ctx);
  const T = cannon.swing_period;

  cannon.Update({ delta_sec: 0 }, 1000);
  Assert_Close(cannon.angle, cannon.base_angle - cannon.swing_amplitude);

  cannon.Update({ delta_sec: (T / 4) / 1000 }, 1000 + T / 4);
  Assert_Close(cannon.angle, cannon.base_angle);

  // Simulate pausing for 4.5 seconds; first resumed frame supplies delta_sec = 0
  cannon.Update({ delta_sec: 0 }, 1000 + T / 4 + 4500);
  Assert_Close(cannon.angle, cannon.base_angle);

  // Next active frame continues smoothly from the paused angle
  cannon.Update({ delta_sec: (T / 4) / 1000 }, 1000 + T / 2 + 4500);
  Assert_Close(cannon.angle, cannon.base_angle + cannon.swing_amplitude);
}

function Test_Render()
{
  const draw_calls = [];
  const text_calls = [];
  let fallback_calls = 0;

  const mock_ctx =
  {
    createLinearGradient()
    {
      fallback_calls++;
      return { addColorStop() {} };
    },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
    stroke() {},
    fillRect() {},
    roundRect() {},
    arc() {},
    save() {},
    rotate() {},
    restore() {},
    strokeText() {},
    fillText(label, x, y)
    {
      text_calls.push({ label, x, y });
    },
    drawImage(img, dx, dy, dw, dh)
    {
      draw_calls.push({ img, dx, dy, dw, dh });
    }
  };

  // Renders loaded top-down sprite centered on turret pivot with muzzle aligned to barrel_length
  const cannon = new Cannon(ctx);
  cannon.barrel_length = 74;
  cannon.cats_left = 12;
  const fake_img = { complete: true, naturalWidth: 256, naturalHeight: 256 };
  cannon.img = fake_img;

  cannon.Render({ objs_ctx: mock_ctx }, 0);
  assert.strictEqual(draw_calls.length, 1);
  assert.strictEqual(draw_calls[0].img, fake_img);
  Assert_Close(draw_calls[0].dw, 74 / Cannon.MUZZLE_RATIO);
  Assert_Close(draw_calls[0].dh, 74 / Cannon.MUZZLE_RATIO);
  Assert_Close(draw_calls[0].dx, -draw_calls[0].dw / 2);
  Assert_Close(draw_calls[0].dy, -draw_calls[0].dh / 2);
  assert.strictEqual(fallback_calls, 0);
  assert.strictEqual(text_calls.length, 1);
  assert.strictEqual(text_calls[0].label, "12");

  // Falls back cleanly to vector cannon when sprite is not yet loaded
  const loading_cannon = new Cannon(ctx);
  loading_cannon.img = { complete: false, naturalWidth: 0 };
  loading_cannon.Render({ objs_ctx: mock_ctx }, 0);
  assert.strictEqual(draw_calls.length, 1);
  assert.strictEqual(fallback_calls, 1);
}

function Test_Level_1a_Init_Objs()
{
  const level = new Level_1a(ctx);
  const mock_canvas =
  {
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000
  };

  assert.deepStrictEqual(level.Init_Objs(mock_canvas), []);

  level.config = { coord_space: "normalized", objs: [{ class_name: "Cannon", x: 0.5, y: 1 }] };
  const objs = level.Init_Objs(mock_canvas);
  const cannon = objs.find(o => o.class_name === "Cannon");

  assert.ok(cannon instanceof Cannon);
  assert.strictEqual(cannon.x, 500);
  assert.strictEqual(cannon.y, 1000);
  Assert_Close(cannon.base_angle, -Math.PI / 2);
}
