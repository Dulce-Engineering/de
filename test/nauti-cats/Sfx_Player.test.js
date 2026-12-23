import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const { Sfx_Player } = Ctx;

test("Sfx_Player.constructor()", Test_Constructor);
test("Sfx_Player.Get_Volume()", Test_Get_Volume);
test("Sfx_Player.Set_Volume()", Test_Set_Volume);
test("Sfx_Player.Is_Muted()", Test_Is_Muted);
test("Sfx_Player.Set_Muted()", Test_Set_Muted);
test("Sfx_Player.Unlock()", Test_Unlock);
test("Sfx_Player.Can_Play_Now()", Test_Can_Play_Now);
test("Sfx_Player.Play()", Test_Play);
test("Sfx_Player.Get_Recipe()", Test_Get_Recipe);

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
    }
  };

  return storage;
}

function Make_Mock_Audio_Context(log = [])
{
  const make_param = () => ({
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {}
  });

  const ac =
  {
    state: "suspended",
    sampleRate: 48000,
    currentTime: 1.0,
    destination: { kind: "destination" },
    resume()
    {
      this.state = "running";
      log.push("resume");
      return Promise.resolve();
    },
    createOscillator()
    {
      log.push("osc");
      return {
        type: "sine",
        frequency: make_param(),
        connect() {},
        start() {},
        stop() {}
      };
    },
    createGain()
    {
      return {
        gain: make_param(),
        connect() {}
      };
    },
    createBuffer(channels, length)
    {
      const data = new Float32Array(length);
      return {
        getChannelData()
        {
          return data;
        }
      };
    },
    createBufferSource()
    {
      log.push("noise");
      return {
        buffer: null,
        connect() {},
        start() {},
        stop() {}
      };
    },
    createBiquadFilter()
    {
      return {
        type: "bandpass",
        Q: make_param(),
        frequency: make_param(),
        connect() {}
      };
    }
  };

  return ac;
}

function Test_Constructor()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ sfx_volume: 0.75, muted: true, current_level: "level-2" })
  });
  const ctx = new Ctx({ storage });
  const sfx = new Sfx_Player(ctx);

  assert.strictEqual(sfx.ctx, ctx);
  assert.strictEqual(sfx.audio_ctx, null);
  assert.strictEqual(sfx.Get_Volume(), 0.75);
  assert.strictEqual(sfx.Is_Muted(), true);

  // Standalone without ctx
  const standalone = new Sfx_Player({ volume: 0.35 });
  assert.strictEqual(standalone.ctx, null);
  assert.strictEqual(standalone.Get_Volume(), 0.35);
  assert.strictEqual(standalone.Is_Muted(), false);
}

function Test_Get_Volume()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ sfx_volume: 0.4 })
  });
  const ctx = new Ctx({ storage });
  const sfx = new Sfx_Player(ctx);

  assert.strictEqual(sfx.Get_Volume(), 0.4);
  ctx.Set_Sfx_Volume(0.85);
  assert.strictEqual(sfx.Get_Volume(), 0.85);
}

function Test_Set_Volume()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });
  const sfx = new Sfx_Player(ctx);

  assert.strictEqual(sfx.Set_Volume(0.65), 0.65);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).sfx_volume, 0.65);

  assert.strictEqual(sfx.Set_Volume(-2), 0);
  assert.strictEqual(sfx.Set_Volume(4), 1);
}

function Test_Is_Muted()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });
  const sfx = new Sfx_Player(ctx);

  assert.strictEqual(sfx.Is_Muted(), false);
  ctx.Set_Muted(true);
  assert.strictEqual(sfx.Is_Muted(), true);
}

function Test_Set_Muted()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });
  const sfx = new Sfx_Player(ctx);

  assert.strictEqual(sfx.Set_Muted(true), true);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).muted, true);

  assert.strictEqual(sfx.Set_Muted(false), false);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).muted, false);
}

function Test_Unlock()
{
  const log = [];
  const ac = Make_Mock_Audio_Context(log);
  const sfx = new Sfx_Player({ create_audio_ctx: () => ac });

  const unlocked = sfx.Unlock();
  assert.strictEqual(unlocked, ac);
  assert.strictEqual(ac.state, "running");
  assert.ok(log.includes("resume"));
}

function Test_Can_Play_Now()
{
  let clock_ms = 1000;
  const sfx = new Sfx_Player({ now: () => clock_ms });

  assert.strictEqual(sfx.Can_Play_Now("bounce_wood"), true);
  clock_ms += 20;
  assert.strictEqual(sfx.Can_Play_Now("bounce_wood"), false);
  clock_ms += 40;
  assert.strictEqual(sfx.Can_Play_Now("bounce_wood"), true);
}

function Test_Play()
{
  const storage = Make_Mock_Storage();
  const ctx = new Ctx({ storage });
  const log = [];
  let clock_ms = 1000;
  const sfx = new Sfx_Player(ctx, {
    create_audio_ctx: () => Make_Mock_Audio_Context(log),
    now: () => clock_ms
  });

  // Plays all registered sound recipes cleanly
  const names = [
    "cannon_fire",
    "cat_rescue",
    "bounce_wood",
    "bounce_rock",
    "bounce_wall",
    "clock_tick",
    "level_win",
    "level_fail",
    "ui_click",
    "dialog_next"
  ];
  for (const name of names)
  {
    clock_ms += 500;
    assert.strictEqual(sfx.Play(name, { intensity: 0.7, streak: 2, urgent: true }), true);
  }
  assert.ok(log.includes("osc"));
  assert.ok(log.includes("noise"));

  // Unknown name returns false
  assert.strictEqual(sfx.Play("does_not_exist"), false);

  // Cooldown blocks rapid duplicate trigger
  assert.strictEqual(sfx.Play("dialog_next"), false);
  clock_ms += 500;
  assert.strictEqual(sfx.Play("bounce_rock"), true);
  assert.strictEqual(sfx.Play("bounce_rock"), false);

  // Muted blocks playback via Ctx
  clock_ms += 500;
  ctx.Set_Muted(true);
  assert.strictEqual(sfx.Play("cannon_fire"), false);

  // Zero volume blocks playback
  ctx.Set_Muted(false);
  ctx.Set_Sfx_Volume(0);
  clock_ms += 500;
  assert.strictEqual(sfx.Play("cannon_fire"), false);
}

function Test_Get_Recipe()
{
  const sfx = new Sfx_Player();
  assert.strictEqual(typeof sfx.Get_Recipe("cannon_fire"), "function");
  assert.strictEqual(typeof sfx.Get_Recipe("cat_rescue"), "function");
  assert.strictEqual(typeof sfx.Get_Recipe("level_win"), "function");
  assert.strictEqual(typeof sfx.Get_Recipe("dialog_next"), "function");
  assert.strictEqual(sfx.Get_Recipe("unknown_sound"), null);
}
