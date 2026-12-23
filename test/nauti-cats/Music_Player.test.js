import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Music_Player } = ctx;

test("Music_Player.constructor()", Test_Constructor);
test("Music_Player.Load()", Test_Load);
test("Music_Player.Play()", Test_Play);
test("Music_Player.Pause()", Test_Pause);
test("Music_Player.Stop()", Test_Stop);
test("Music_Player.Set_Volume()", Test_Set_Volume);
test("Music_Player.Set_Muted()", Test_Set_Muted);
test("Music_Player.Toggle_Muted()", Test_Toggle_Muted);

function Make_Mock_Audio_Factory(log = [])
{
  return function Create_Mock_Audio(src)
  {
    const audio =
    {
      src,
      loop: false,
      preload: "",
      volume: 1,
      muted: false,
      paused: true,
      currentTime: 0,
      play()
      {
        this.paused = false;
        log.push(["play", src]);
        return Promise.resolve();
      },
      pause()
      {
        this.paused = true;
        log.push(["pause", src]);
      }
    };
    log.push(["create", src]);

    return audio;
  };
}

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

function Test_Constructor()
{
  const storage = Make_Mock_Storage({
    "nauti-cats": JSON.stringify({ music_volume: 0.7, muted: true, current_level: "level-2" })
  });
  const persisted_ctx = new Ctx({ storage });
  const player = new Music_Player(persisted_ctx, { create_audio: Make_Mock_Audio_Factory() });
  assert.strictEqual(player.ctx, persisted_ctx);
  assert.strictEqual(player.audio, null);
  assert.strictEqual(player.curr_src, "");
  assert.strictEqual(player.volume, 0.7);
  assert.strictEqual(player.muted, true);
  assert.strictEqual(player.playing, false);

  // Also works when constructed with options only
  const standalone = new Music_Player({ volume: 0.3, create_audio: Make_Mock_Audio_Factory() });
  assert.strictEqual(standalone.ctx, null);
  assert.strictEqual(standalone.volume, 0.3);
  assert.strictEqual(standalone.muted, false);
}

function Test_Load()
{
  const log = [];
  const player = new Music_Player({ volume: 0.4, create_audio: Make_Mock_Audio_Factory(log) });

  // Loading a new track creates audio with loop/volume/muted
  assert.strictEqual(player.Load("audio/harbor.mp3"), true);
  assert.strictEqual(player.curr_src, "audio/harbor.mp3");
  assert.strictEqual(player.audio.loop, true);
  assert.strictEqual(player.audio.volume, 0.4);
  assert.strictEqual(player.audio.muted, false);

  // Loading the same track keeps the existing audio element untouched
  const first_audio = player.audio;
  assert.strictEqual(player.Load("audio/harbor.mp3"), false);
  assert.strictEqual(player.audio, first_audio);

  // Loading a different track stops the previous one and creates a new one
  first_audio.currentTime = 12;
  assert.strictEqual(player.Load("audio/reef.mp3"), true);
  assert.strictEqual(first_audio.currentTime, 0);
  assert.strictEqual(player.curr_src, "audio/reef.mp3");

  // Loading empty string clears the track
  assert.strictEqual(player.Load(""), true);
  assert.strictEqual(player.audio, null);
  assert.strictEqual(player.curr_src, "");
  assert.strictEqual(player.Load(""), false);
}

async function Test_Play()
{
  const log = [];
  const player = new Music_Player({ create_audio: Make_Mock_Audio_Factory(log) });

  const started = await player.Play("audio/harbor.mp3");
  assert.strictEqual(started, true);
  assert.strictEqual(player.playing, true);
  assert.strictEqual(player.audio.paused, false);

  // Gracefully handles rejected play() promise (e.g. autoplay block)
  const blocked = new Music_Player(
  {
    create_audio(src)
    {
      return {
        src,
        loop: false,
        preload: "",
        volume: 1,
        muted: false,
        paused: true,
        currentTime: 0,
        play: () => Promise.reject(new Error("Autoplay blocked")),
        pause() { this.paused = true; }
      };
    }
  });
  const ok = await blocked.Play("audio/blocked.mp3");
  assert.strictEqual(ok, false);
}

async function Test_Pause()
{
  const player = new Music_Player({ create_audio: Make_Mock_Audio_Factory() });
  await player.Play("audio/harbor.mp3");
  player.audio.currentTime = 15;

  player.Pause();
  assert.strictEqual(player.playing, false);
  assert.strictEqual(player.audio.paused, true);
  assert.strictEqual(player.audio.currentTime, 15);
}

async function Test_Stop()
{
  const player = new Music_Player({ create_audio: Make_Mock_Audio_Factory() });
  await player.Play("audio/harbor.mp3");
  player.audio.currentTime = 22;

  player.Stop();
  assert.strictEqual(player.playing, false);
  assert.strictEqual(player.audio.paused, true);
  assert.strictEqual(player.audio.currentTime, 0);
}

function Test_Set_Volume()
{
  const storage = Make_Mock_Storage();
  const persisted_ctx = new Ctx({ storage });
  const player = new Music_Player(persisted_ctx, { create_audio: Make_Mock_Audio_Factory() });
  player.Load("audio/harbor.mp3");

  player.Set_Volume(0.8);
  assert.strictEqual(player.volume, 0.8);
  assert.strictEqual(player.audio.volume, 0.8);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).music_volume, 0.8);

  player.Set_Volume(-2);
  assert.strictEqual(player.volume, 0);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).music_volume, 0);

  player.Set_Volume(5);
  assert.strictEqual(player.volume, 1);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).music_volume, 1);
}

async function Test_Set_Muted()
{
  const storage = Make_Mock_Storage();
  const persisted_ctx = new Ctx({ storage });
  const player = new Music_Player(persisted_ctx, { create_audio: Make_Mock_Audio_Factory() });
  await player.Play("audio/harbor.mp3");

  assert.strictEqual(player.Set_Muted(true), true);
  assert.strictEqual(player.muted, true);
  assert.strictEqual(player.audio.muted, true);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).muted, true);

  assert.strictEqual(player.Set_Muted(false), false);
  assert.strictEqual(player.muted, false);
  assert.strictEqual(player.audio.muted, false);
  assert.strictEqual(JSON.parse(storage.getItem("nauti-cats")).muted, false);
}

function Test_Toggle_Muted()
{
  const player = new Music_Player({ create_audio: Make_Mock_Audio_Factory() });
  assert.strictEqual(player.muted, false);
  assert.strictEqual(player.Toggle_Muted(), true);
  assert.strictEqual(player.Toggle_Muted(), false);
}
