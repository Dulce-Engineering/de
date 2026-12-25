import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Level_Loader, Level, Level_1, Level_1a, Water, Home, Rock, Wall, Jet, Barrel, Boulder, Cannon, Clock, Score, Cat } = ctx;

test("Level_Loader.Resolve_Coord()", Test_Resolve_Coord);
test("Level_Loader.Create_Obj()", Test_Create_Obj);
test("Level_Loader.Build_Objs()", Test_Build_Objs);
test("Level_Loader.Create_Level()", Test_Create_Level);
test("Level_Loader.Load_Url()", Test_Load_Url);
test("Level_Loader.Load_File()", Test_Load_File);

function Make_Mock_Canvas()
{
  const canvas =
  {
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000,
    cat_img: { tag: "cat_img" }
  };

  return canvas;
}

function Test_Resolve_Coord()
{
  assert.strictEqual(Level_Loader.Resolve_Coord(0.5, 1000, "normalized"), 500);
  assert.strictEqual(Level_Loader.Resolve_Coord(0.25, 800), 200);
  assert.strictEqual(Level_Loader.Resolve_Coord(320, 1000, "pixels"), 320);
}

function Test_Create_Obj()
{
  const canvas = Make_Mock_Canvas();

  // Standard object instantiated directly by exact JS class name
  const rock = Level_Loader.Create_Obj(
    ctx,
    canvas,
    { class_name: "Rock", x: 0.28, y: 0.66, r: 52, angle: 0.4 },
    3,
    "normalized"
  );
  assert.ok(rock instanceof Rock);
  assert.strictEqual(rock.id, 3);
  assert.strictEqual(rock.class_name, "Rock");
  assert.strictEqual(rock.x, 280);
  assert.strictEqual(rock.y, 660);
  assert.strictEqual(rock.r, 52);
  assert.strictEqual(rock.angle, 0.4);

  // Wall configured via normalized endpoints
  const wall = Level_Loader.Create_Obj(
    ctx,
    canvas,
    { class_name: "Wall", x1: 0.2, y1: 0.4, x2: 0.6, y2: 0.4 },
    4,
    "normalized"
  );
  assert.ok(wall instanceof Wall);
  assert.strictEqual(wall.x, 400);
  assert.strictEqual(wall.y, 400);
  assert.strictEqual(wall.length, 400);
  assert.strictEqual(wall.angle, 0);

  // Image string resolves from canvas property when provided
  const cat = Level_Loader.Create_Obj(
    ctx,
    canvas,
    { class_name: "Cat", x: 0.5, y: 0.5, img: "cat_img" },
    1,
    "normalized"
  );
  assert.ok(cat instanceof Cat);
  assert.strictEqual(cat.img, canvas.cat_img);

  // Home configures its own variant_idx directly without relying on canvas.home_img
  const home = Level_Loader.Create_Obj(
    ctx,
    canvas,
    { class_name: "Home", x: 0.5, y: 0.5, variant_idx: 1 },
    2,
    "normalized"
  );
  assert.ok(home instanceof Home);
  assert.strictEqual(home.variant_idx, 1);
  assert.strictEqual(home.Get_Img_Url(), "image/portal-face-left.png");

  // Rejects unknown or missing class_name
  assert.throws(() => Level_Loader.Create_Obj(ctx, canvas, { class_name: "Not_A_Class" }, 0), /Unknown game object class_name/);
  assert.throws(() => Level_Loader.Create_Obj(ctx, canvas, {}, 0), /class_name/);
}

function Test_Build_Objs()
{
  const loader = new Level_Loader(ctx);
  const canvas = Make_Mock_Canvas();
  const objs = loader.Build_Objs(canvas, [
    { class_name: "Water" },
    { class_name: "Barrel", x: 0.4, y: 0.5 },
    { class_name: "Boulder", x: 0.6, y: 0.5 }
  ]);

  assert.strictEqual(objs.length, 3);
  assert.ok(objs[0] instanceof Water);
  assert.ok(objs[1] instanceof Barrel);
  assert.ok(objs[2] instanceof Boulder);
  assert.strictEqual(objs[1].x, 400);
  assert.strictEqual(objs[2].x, 600);

  assert.deepStrictEqual(loader.Build_Objs(canvas, null), []);
}

function Test_Create_Level()
{
  const loader = new Level_Loader(ctx);
  const canvas = Make_Mock_Canvas();

  // 1. Real level-1a.json paired with Level_1a class (must not carry Level_1-only cat_count)
  const cfg_1a = JSON.parse(fs.readFileSync("public/app/nauti-cats/db/level/bk/level-1a.json", "utf8"));
  assert.strictEqual("cat_count" in cfg_1a, false);
  const level_1a = loader.Create_Level(cfg_1a);
  assert.ok(level_1a instanceof Level_1a);
  assert.strictEqual(level_1a.id, "level-1a");
  assert.strictEqual(level_1a.name, "Harbor Sandbox");
  assert.strictEqual("cat_count" in level_1a, false);

  const objs_1a = level_1a.Init_Objs(canvas);
  assert.strictEqual(objs_1a.filter(o => o instanceof Water).length, 1);
  assert.strictEqual(objs_1a.filter(o => o instanceof Home).length, 1);
  assert.strictEqual(objs_1a.filter(o => o instanceof Rock).length, 2);
  assert.strictEqual(objs_1a.filter(o => o instanceof Wall).length, 2);
  assert.strictEqual(objs_1a.filter(o => o instanceof Jet).length, 2);
  assert.strictEqual(objs_1a.filter(o => o instanceof Barrel).length, 1);
  assert.strictEqual(objs_1a.filter(o => o instanceof Boulder).length, 1);
  assert.strictEqual(objs_1a.filter(o => o instanceof Cannon).length, 1);
  assert.strictEqual(objs_1a.filter(o => o instanceof Clock).length, 1);
  assert.strictEqual(objs_1a.filter(o => o instanceof Score).length, 1);

  // 2. Real level-1.json paired with Level_1 class (preserves custom Spawn_Cats behavior)
  const cfg_1 = JSON.parse(fs.readFileSync("public/app/nauti-cats/db/level/bk/level-1.json", "utf8"));
  const level_1 = loader.Create_Level(cfg_1);
  assert.ok(level_1 instanceof Level_1);
  const objs_1 = level_1.Init_Objs(canvas);
  assert.strictEqual(objs_1.filter(o => o instanceof Cat).length, 100);
  assert.strictEqual(objs_1.filter(o => o instanceof Home).length, 1);
  assert.ok(objs_1[0] instanceof Water);

  // 3. Generic Level class for pure-data configs (ignores level-specific fields like cat_count)
  const generic = loader.Create_Level({
    id: "custom",
    name: "Pure Data",
    class_name: "Level",
    cat_count: 42,
    objs: [{ class_name: "Water" }, { class_name: "Jet", x: 0.5, y: 0.5, angle: 0, strength: 10 }]
  });
  assert.ok(generic instanceof Level);
  assert.strictEqual("cat_count" in generic, false);
  const generic_objs = generic.Init_Objs(canvas);
  assert.strictEqual(generic_objs.length, 2);
  assert.ok(generic_objs[1] instanceof Jet);

  // 4. Rejects unknown or missing level class_name
  assert.throws(() => loader.Create_Level({ class_name: "Unknown_Level" }), /Unknown level class_name/);
  assert.throws(() => loader.Create_Level({}), /class_name/);
}

async function Test_Load_Url()
{
  const loader = new Level_Loader(ctx);
  const original_fetch = globalThis.fetch;

  try
  {
    globalThis.fetch = async (url) =>
    {
      let res = { ok: false, status: 404, json: async () => ({}) };
      if (url === "db/level/bk/level-1a.json")
      {
        const data = JSON.parse(fs.readFileSync("public/app/nauti-cats/db/level/bk/level-1a.json", "utf8"));
        res = { ok: true, status: 200, json: async () => data };
      }
      return res;
    };

    const level = await loader.Load_Url("db/level/bk/level-1a.json");
    assert.ok(level instanceof Level_1a);
    assert.strictEqual(level.id, "level-1a");

    await assert.rejects(() => loader.Load_Url("db/level/missing.json"), /HTTP 404/);
  }
  finally
  {
    globalThis.fetch = original_fetch;
  }
}

async function Test_Load_File()
{
  const loader = new Level_Loader(ctx);
  const json_text = fs.readFileSync("public/app/nauti-cats/db/level/bk/level-1a.json", "utf8");
  const blob = new Blob([json_text], { type: "application/json" });

  const level = await loader.Load_File(blob);
  assert.ok(level instanceof Level_1a);
  assert.strictEqual(level.id, "level-1a");

  // Generic Level JSON file creates a Level instance
  const custom_blob = new Blob([JSON.stringify({
    id: "level-99",
    name: "Level 99",
    class_name: "Level",
    objs: [{ class_name: "Water" }, { class_name: "Rock", x: 0.5, y: 0.5 }]
  })], { type: "application/json" });

  const custom_level = await loader.Load_File(custom_blob);
  assert.ok(custom_level instanceof Level);
  assert.strictEqual(custom_level.id, "level-99");
  assert.strictEqual(custom_level.name, "Level 99");

  await assert.rejects(() => loader.Load_File(null), /File or Blob/);
}
