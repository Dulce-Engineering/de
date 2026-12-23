import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

test("Ctx.constructor()", Test_Constructor);
test("Ctx.Get_Default_State()", Test_Get_Default_State);
test("Ctx.Sanitize_State()", Test_Sanitize_State);
test("Ctx.Load_State()", Test_Load_State);
test("Ctx.Save_State()", Test_Save_State);
test("Ctx.Get_State()", Test_Get_State);
test("Ctx.Get_Volume()", Test_Get_Volume);
test("Ctx.Set_Volume()", Test_Set_Volume);
test("Ctx.Get_Muted()", Test_Get_Muted);
test("Ctx.Set_Muted()", Test_Set_Muted);
test("Ctx.Get_Current_Level()", Test_Get_Current_Level);
test("Ctx.Set_Current_Level()", Test_Set_Current_Level);
test("Ctx.Get_Current_Level_Url()", Test_Get_Current_Level_Url);

function Make_Mock_Storage(initial = {})
{
  const map = new Map(Object.entries(initial));
  const storage =
  {
    getItem(key)
    {
      const res = map.has(key) ? map.get(key) : null;
      return res;
    },
    setItem(key, value)
    {
      map.set(key, String(value));
    },
    removeItem(key)
    {
      map.delete(key);
    },
    keys()
    {
      return Array.from(map.keys());
    }
  };

  return storage;
}

function Test_Constructor()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.storage_key, "nauti-cats");
  assert.strictEqual(typeof ctx.Utils, "function");
  assert.strictEqual(typeof ctx.Music_Player, "function");
  assert.strictEqual(typeof ctx.Physics, "function");
  assert.deepStrictEqual(ctx.state, {
    volume: 0.5,
    muted: false,
    current_level: "level-1"
  });

  // Restores existing state on construction
  const seeded = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ volume: 0.8, muted: true, current_level: "level-3" })
  });
  const restored = new Ctx({ storage: seeded });
  assert.deepStrictEqual(restored.state, {
    volume: 0.8,
    muted: true,
    current_level: "level-3"
  });
}

function Test_Get_Default_State()
{
  const ctx = new Ctx({ storage: Make_Mock_Storage() });
  const def = ctx.Get_Default_State();
  assert.deepStrictEqual(def, {
    volume: 0.5,
    muted: false,
    current_level: "level-1"
  });

  // Returns a fresh copy each time
  def.volume = 0.1;
  assert.strictEqual(ctx.Get_Default_State().volume, 0.5);
}

function Test_Sanitize_State()
{
  const ctx = new Ctx({ storage: Make_Mock_Storage() });

  assert.deepStrictEqual(ctx.Sanitize_State(null), {
    volume: 0.5,
    muted: false,
    current_level: "level-1"
  });

  assert.deepStrictEqual(ctx.Sanitize_State({
    volume: 2.5,
    muted: "yes",
    current_level: "  level-4  ",
    extra_flag: 42
  }), {
    volume: 1,
    muted: false,
    current_level: "level-4",
    extra_flag: 42
  });

  assert.deepStrictEqual(ctx.Sanitize_State({
    volume: -0.5,
    muted: true,
    current_level: "   "
  }), {
    volume: 0,
    muted: true,
    current_level: "level-1"
  });
}

function Test_Load_State()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ volume: 0.25, muted: true, current_level: "level-2" })
  });
  const ctx = new Ctx({ storage });
  assert.deepStrictEqual(ctx.Load_State(), {
    volume: 0.25,
    muted: true,
    current_level: "level-2"
  });

  // Recovers gracefully from malformed JSON
  storage.setItem("nauti-cats", "{bad json");
  assert.deepStrictEqual(ctx.Load_State(), {
    volume: 0.5,
    muted: false,
    current_level: "level-1"
  });
}

function Test_Save_State()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  const saved = ctx.Save_State({ volume: 0.75, current_level: "level-3" });
  assert.deepStrictEqual(saved, {
    volume: 0.75,
    muted: false,
    current_level: "level-3"
  });

  // Writes a single object under the "nauti-cats" key
  assert.deepStrictEqual(storage.keys(), ["nauti-cats"]);
  assert.deepStrictEqual(JSON.parse(storage.getItem("nauti-cats")), {
    volume: 0.75,
    muted: false,
    current_level: "level-3"
  });

  // Partial update preserves existing fields
  ctx.Save_State({ muted: true });
  assert.deepStrictEqual(JSON.parse(storage.getItem("nauti-cats")), {
    volume: 0.75,
    muted: true,
    current_level: "level-3"
  });
}

function Test_Get_State()
{
  const storage = Make_Mock_Storage();
  const ctx_a = new Ctx({ storage });
  const ctx_b = new Ctx({ storage });

  ctx_a.Set_Current_Level("level-5");
  assert.strictEqual(ctx_b.Get_State().current_level, "level-5");
}

function Test_Get_Volume()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ volume: 0.35 })
  });
  const ctx = new Ctx({ storage });
  assert.strictEqual(ctx.Get_Volume(), 0.35);
}

function Test_Set_Volume()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.Set_Volume(0.9), 0.9);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).volume, 0.9);

  assert.strictEqual(ctx.Set_Volume(-1), 0);
  assert.strictEqual(ctx.Set_Volume(5), 1);

  // Ignores non-finite values
  assert.strictEqual(ctx.Set_Volume(NaN), 1);
}

function Test_Get_Muted()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ muted: true })
  });
  const ctx = new Ctx({ storage });
  assert.strictEqual(ctx.Get_Muted(), true);
}

function Test_Set_Muted()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.Set_Muted(true), true);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).muted, true);

  assert.strictEqual(ctx.Set_Muted(false), false);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).muted, false);
}

function Test_Get_Current_Level()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });
  assert.strictEqual(ctx.Get_Current_Level(), "level-1");
}

function Test_Set_Current_Level()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.Set_Current_Level("level-2"), "level-2");
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).current_level, "level-2");

  // Ignores blank/invalid values
  assert.strictEqual(ctx.Set_Current_Level("   "), "level-2");
  assert.strictEqual(ctx.Set_Current_Level(null), "level-2");
}

function Test_Get_Current_Level_Url()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.Get_Current_Level_Url(), "level/level-1.json?v=1");

  ctx.Set_Current_Level("level-4");
  assert.strictEqual(ctx.Get_Current_Level_Url(), "level/level-4.json?v=1");

  ctx.Set_Current_Level("level/custom.json?v=2");
  assert.strictEqual(ctx.Get_Current_Level_Url(), "level/custom.json?v=2");
}
