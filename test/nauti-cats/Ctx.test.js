import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

test("Ctx.constructor()", Test_Constructor);
test("Ctx.Get_Default_State()", Test_Get_Default_State);
test("Ctx.Sanitize_State()", Test_Sanitize_State);
test("Ctx.Load_State()", Test_Load_State);
test("Ctx.Save_State()", Test_Save_State);
test("Ctx.Get_State()", Test_Get_State);
test("Ctx.Get_Music_Volume()", Test_Get_Music_Volume);
test("Ctx.Set_Music_Volume()", Test_Set_Music_Volume);
test("Ctx.Get_Sfx_Volume()", Test_Get_Sfx_Volume);
test("Ctx.Set_Sfx_Volume()", Test_Set_Sfx_Volume);
test("Ctx.Get_Muted()", Test_Get_Muted);
test("Ctx.Set_Muted()", Test_Set_Muted);
test("Ctx.Get_Current_Level()", Test_Get_Current_Level);
test("Ctx.Set_Current_Level()", Test_Set_Current_Level);
test("Ctx.Reset_Current_Level()", Test_Reset_Current_Level);
test("Ctx.Get_Current_Level_Url()", Test_Get_Current_Level_Url);
test("Ctx.Get_Played_Cutscenes()", Test_Get_Played_Cutscenes);
test("Ctx.Has_Played_Cutscene()", Test_Has_Played_Cutscene);
test("Ctx.Mark_Cutscene_Played()", Test_Mark_Cutscene_Played);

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
  assert.strictEqual(typeof ctx.Sfx_Player, "function");
  assert.strictEqual(typeof ctx.Physics, "function");
  assert.deepStrictEqual(ctx.state, {
    music_volume: 0.4,
    sfx_volume: 0.7,
    muted: false,
    current_level: "level-1",
    played_cutscenes: []
  });

  // Restores existing state on construction
  const seeded = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ music_volume: 0.25, sfx_volume: 0.85, muted: true, current_level: "level-3", played_cutscenes: ["story/level-1-intro.json"] })
  });
  const restored = new Ctx({ storage: seeded });
  assert.deepStrictEqual(restored.state, {
    music_volume: 0.25,
    sfx_volume: 0.85,
    muted: true,
    current_level: "level-3",
    played_cutscenes: ["story/level-1-intro.json"]
  });
}

function Test_Get_Default_State()
{
  const ctx = new Ctx({ storage: Make_Mock_Storage() });
  const def = ctx.Get_Default_State();
  assert.deepStrictEqual(def, {
    music_volume: 0.4,
    sfx_volume: 0.7,
    muted: false,
    current_level: "level-1",
    played_cutscenes: []
  });

  // Returns a fresh copy each time
  def.music_volume = 0.1;
  assert.strictEqual(ctx.Get_Default_State().music_volume, 0.4);
}

function Test_Sanitize_State()
{
  const ctx = new Ctx({ storage: Make_Mock_Storage() });

  assert.deepStrictEqual(ctx.Sanitize_State(null), {
    music_volume: 0.4,
    sfx_volume: 0.7,
    muted: false,
    current_level: "level-1",
    played_cutscenes: []
  });

  // Migrates legacy single "volume" field to both music_volume and sfx_volume
  assert.deepStrictEqual(ctx.Sanitize_State({
    volume: 0.6,
    muted: false,
    current_level: "level-2"
  }), {
    music_volume: 0.6,
    sfx_volume: 0.6,
    muted: false,
    current_level: "level-2",
    played_cutscenes: []
  });

  assert.deepStrictEqual(ctx.Sanitize_State({
    music_volume: 2.5,
    sfx_volume: -0.5,
    muted: "yes",
    current_level: "  level-4  ",
    played_cutscenes: [" story/a.json ", "story/a.json", "", 123],
    extra_flag: 42
  }), {
    music_volume: 1,
    sfx_volume: 0,
    muted: false,
    current_level: "level-4",
    played_cutscenes: ["story/a.json"],
    extra_flag: 42
  });
}

function Test_Load_State()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ music_volume: 0.25, sfx_volume: 0.9, muted: true, current_level: "level-2" })
  });
  const ctx = new Ctx({ storage });
  assert.deepStrictEqual(ctx.Load_State(), {
    music_volume: 0.25,
    sfx_volume: 0.9,
    muted: true,
    current_level: "level-2",
    played_cutscenes: []
  });

  // Recovers gracefully from malformed JSON
  storage.setItem("nauti-cats", "{bad json");
  assert.deepStrictEqual(ctx.Load_State(), {
    music_volume: 0.4,
    sfx_volume: 0.7,
    muted: false,
    current_level: "level-1",
    played_cutscenes: []
  });
}

function Test_Save_State()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  const saved = ctx.Save_State({ music_volume: 0.3, sfx_volume: 0.85, current_level: "level-3" });
  assert.deepStrictEqual(saved, {
    music_volume: 0.3,
    sfx_volume: 0.85,
    muted: false,
    current_level: "level-3",
    played_cutscenes: []
  });

  // Writes a single object under the "nauti-cats" key
  assert.deepStrictEqual(storage.keys(), ["nauti-cats"]);
  assert.deepStrictEqual(JSON.parse(storage.getItem("nauti-cats")), {
    music_volume: 0.3,
    sfx_volume: 0.85,
    muted: false,
    current_level: "level-3",
    played_cutscenes: []
  });

  // Partial update preserves existing fields
  ctx.Save_State({ muted: true });
  assert.deepStrictEqual(JSON.parse(storage.getItem("nauti-cats")), {
    music_volume: 0.3,
    sfx_volume: 0.85,
    muted: true,
    current_level: "level-3",
    played_cutscenes: []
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

function Test_Get_Music_Volume()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ music_volume: 0.35 })
  });
  const ctx = new Ctx({ storage });
  assert.strictEqual(ctx.Get_Music_Volume(), 0.35);
}

function Test_Set_Music_Volume()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.Set_Music_Volume(0.9), 0.9);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).music_volume, 0.9);

  assert.strictEqual(ctx.Set_Music_Volume(-1), 0);
  assert.strictEqual(ctx.Set_Music_Volume(5), 1);

  // Ignores non-finite values
  assert.strictEqual(ctx.Set_Music_Volume(NaN), 1);
}

function Test_Get_Sfx_Volume()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ sfx_volume: 0.55 })
  });
  const ctx = new Ctx({ storage });
  assert.strictEqual(ctx.Get_Sfx_Volume(), 0.55);
}

function Test_Set_Sfx_Volume()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.Set_Sfx_Volume(0.8), 0.8);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).sfx_volume, 0.8);

  assert.strictEqual(ctx.Set_Sfx_Volume(-1), 0);
  assert.strictEqual(ctx.Set_Sfx_Volume(3), 1);

  // Ignores non-finite values
  assert.strictEqual(ctx.Set_Sfx_Volume(NaN), 1);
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

function Test_Reset_Current_Level()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({
      music_volume: 0.6,
      sfx_volume: 0.9,
      muted: true,
      current_level: "level-4",
      played_cutscenes: ["db/story/level-1-intro.json"]
    })
  });
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.Reset_Current_Level(), "level-1");
  const saved = JSON.parse(storage.getItem("nauti-cats"));
  assert.strictEqual(saved.current_level, "level-1");
  assert.strictEqual(saved.music_volume, 0.6);
  assert.strictEqual(saved.sfx_volume, 0.9);
  assert.strictEqual(saved.muted, true);
  assert.deepStrictEqual(saved.played_cutscenes, ["db/story/level-1-intro.json"]);
}

function Test_Get_Current_Level_Url()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.strictEqual(ctx.Get_Current_Level_Url(), "db/level/level-1.json?v=1");

  ctx.Set_Current_Level("level-4");
  assert.strictEqual(ctx.Get_Current_Level_Url(), "db/level/level-4.json?v=1");

  ctx.Set_Current_Level("db/level/custom.json?v=2");
  assert.strictEqual(ctx.Get_Current_Level_Url(), "db/level/custom.json?v=2");
}

function Test_Get_Played_Cutscenes()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ played_cutscenes: ["story/level-1-intro.json"] })
  });
  const ctx = new Ctx({ storage });
  const list = ctx.Get_Played_Cutscenes();
  assert.deepStrictEqual(list, ["story/level-1-intro.json"]);

  // Returns a fresh copy
  list.push("story/mutated.json");
  assert.deepStrictEqual(ctx.Get_Played_Cutscenes(), ["story/level-1-intro.json"]);
}

function Test_Has_Played_Cutscene()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ played_cutscenes: ["story/level-1-intro.json"] })
  });
  const ctx = new Ctx({ storage });
  assert.strictEqual(ctx.Has_Played_Cutscene("story/level-1-intro.json"), true);
  assert.strictEqual(ctx.Has_Played_Cutscene("story/level-2-intro.json"), false);
  assert.strictEqual(ctx.Has_Played_Cutscene(""), false);
}

function Test_Mark_Cutscene_Played()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });

  assert.deepStrictEqual(ctx.Mark_Cutscene_Played("story/level-1-intro.json"), ["story/level-1-intro.json"]);
  assert.deepStrictEqual(JSON.parse(storage.getItem("nauti-cats")).played_cutscenes, ["story/level-1-intro.json"]);

  // Deduplicates repeats and ignores blanks
  assert.deepStrictEqual(ctx.Mark_Cutscene_Played("story/level-1-intro.json"), ["story/level-1-intro.json"]);
  assert.deepStrictEqual(ctx.Mark_Cutscene_Played("   "), ["story/level-1-intro.json"]);
  assert.deepStrictEqual(ctx.Mark_Cutscene_Played("story/level-2-intro.json"), [
    "story/level-1-intro.json",
    "story/level-2-intro.json"
  ]);
}
