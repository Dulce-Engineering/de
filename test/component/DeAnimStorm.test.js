import "./dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeAnimStorm from "../../public/component/de-anim-storm/index.js";

test("DeAnimStorm.constructor()", Test_Constructor);
test("DeAnimStorm.connectedCallback()", Test_ConnectedCallback);
test("DeAnimStorm.attributeChangedCallback()", Test_AttributeChangedCallback);
test("DeAnimStorm.Render()", Test_Render);
test("DeAnimStorm.Resize()", Test_Resize);
test("DeAnimStorm.Start()", Test_Start);
test("DeAnimStorm.Fade_Out()", Test_Fade_Out);
test("DeAnimStorm.Stop()", Test_Stop);
test("DeAnimStorm.Strike()", Test_Strike);
test("DeAnimStorm.Gust()", Test_Gust);
test("DeAnimStorm.Step()", Test_Step);
test("DeAnimStorm.Draw()", Test_Draw);
test("DeAnimStorm.Start_Ambient_Sound()", Test_Start_Ambient_Sound);
test("DeAnimStorm.Play_Sound()", Test_Play_Sound);

function Make_Mock_Canvas_Context(calls = [])
{
  const ctx =
  {
    fillStyle: "",
    strokeStyle: "",
    globalAlpha: 1,
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    setTransform()
    {
      calls.push("setTransform");
    },
    clearRect()
    {
      calls.push("clearRect");
    },
    fillRect()
    {
      calls.push("fillRect");
    },
    save()
    {
      calls.push("save");
    },
    restore()
    {
      calls.push("restore");
    },
    translate()
    {
      calls.push("translate");
    },
    scale()
    {
      calls.push("scale");
    },
    beginPath()
    {
      calls.push("beginPath");
    },
    arc()
    {
      calls.push("arc");
    },
    moveTo()
    {
      calls.push("moveTo");
    },
    lineTo()
    {
      calls.push("lineTo");
    },
    quadraticCurveTo()
    {
      calls.push("quadraticCurveTo");
    },
    fill()
    {
      calls.push("fill");
    },
    stroke()
    {
      calls.push("stroke");
    },
    createLinearGradient()
    {
      calls.push("createLinearGradient");
      return { addColorStop() {} };
    },
    createRadialGradient()
    {
      calls.push("createRadialGradient");
      return { addColorStop() {} };
    }
  };

  return ctx;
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
    currentTime: 0.5,
    sampleRate: 48000,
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
      log.push("buffer");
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
        loop: false,
        connect() {},
        start()
        {
          log.push("start");
        },
        stop()
        {
          log.push("stop");
        }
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
  const elem = new DeAnimStorm();
  assert.strictEqual(DeAnimStorm.tname, "de-anim-storm");
  assert.strictEqual(customElements.get("de-anim-storm"), DeAnimStorm);
  assert.strictEqual(elem.active, false);
  assert.strictEqual(elem.storming, false);
  assert.strictEqual(elem.duration, DeAnimStorm.DEFAULT_DURATION_MS);
  assert.strictEqual(elem.intensity, DeAnimStorm.DEFAULT_INTENSITY);
  assert.strictEqual(elem.wind, DeAnimStorm.DEFAULT_WIND);
  assert.strictEqual(elem.darkness, DeAnimStorm.DEFAULT_DARKNESS);
  assert.strictEqual(elem.sound, false);
  assert.strictEqual(elem.volume, DeAnimStorm.DEFAULT_VOLUME);
}

function Test_ConnectedCallback()
{
  const elem = new DeAnimStorm();
  elem.setAttribute("duration", "4000");
  elem.setAttribute("intensity", "heavy");
  elem.setAttribute("wind", "-0.65");
  elem.setAttribute("darkness", "0.5");
  elem.setAttribute("sound", "");
  elem.setAttribute("sound-volume", "0.7");

  elem.connectedCallback();

  assert.strictEqual(elem.rendered, true);
  assert.strictEqual(elem.hidden, true);
  assert.strictEqual(elem.active, false);
  assert.strictEqual(elem.duration, 4000);
  assert.strictEqual(elem.intensity, "heavy");
  assert.strictEqual(elem.wind, -0.65);
  assert.strictEqual(elem.darkness, 0.5);
  assert.strictEqual(elem.sound, true);
  assert.strictEqual(elem.volume, 0.7);

  const auto_elem = new DeAnimStorm();
  auto_elem.setAttribute("auto-start", "");
  auto_elem.connectedCallback();
  assert.strictEqual(auto_elem.active, true);
  assert.strictEqual(auto_elem.hidden, false);
  auto_elem.Stop();
}

function Test_AttributeChangedCallback()
{
  const elem = new DeAnimStorm();
  elem.Render();

  elem.attributeChangedCallback("duration", null, "2500");
  assert.strictEqual(elem.duration, 2500);

  elem.attributeChangedCallback("intensity", null, "light");
  assert.strictEqual(elem.intensity, "light");

  elem.attributeChangedCallback("intensity", "light", "1.4");
  assert.strictEqual(elem.intensity, 1.4);

  elem.attributeChangedCallback("wind", null, "-0.9");
  assert.strictEqual(elem.wind, -0.9);

  elem.attributeChangedCallback("darkness", null, "0.6");
  assert.strictEqual(elem.darkness, 0.6);

  elem.attributeChangedCallback("lightning-interval", null, "900");
  assert.strictEqual(elem.lightning_interval_ms, 900);

  elem.attributeChangedCallback("sound", null, "");
  assert.strictEqual(elem.sound, true);

  elem.attributeChangedCallback("sound", "", "false");
  assert.strictEqual(elem.sound, false);

  elem.attributeChangedCallback("sound-volume", null, "0.8");
  assert.strictEqual(elem.volume, 0.8);
}

function Test_Render()
{
  const elem = new DeAnimStorm();
  elem.Render();

  assert.strictEqual(elem.rendered, true);
  assert.ok(elem.canvas_elem);
  assert.strictEqual(elem.canvas_elem.tagName, "CANVAS");
  assert.strictEqual(elem.canvas_elem.classList.contains("storm-canvas"), true);
  assert.strictEqual(elem.canvas_elem.getAttribute("aria-hidden"), "true");
}

function Test_Resize()
{
  const elem = new DeAnimStorm();
  elem.Render();
  elem.getBoundingClientRect = () => ({ width: 1024, height: 768 });

  const info = elem.Resize();
  assert.strictEqual(info.width, 1024);
  assert.strictEqual(info.height, 768);
  assert.strictEqual(elem.canvas_elem.width, Math.round(1024 * info.dpr));
  assert.strictEqual(elem.canvas_elem.height, Math.round(768 * info.dpr));
}

async function Test_Start()
{
  const elem = new DeAnimStorm();
  elem.Render();
  elem.rand_fn = () => 0.5;

  let start_detail = null;
  let complete_detail = null;
  elem.addEventListener("start", (ev) => { start_detail = ev.detail; });
  elem.addEventListener("complete", (ev) => { complete_detail = ev.detail; });

  const promise = elem.Start({ duration: 180, intensity: "medium", wind: 0.6 });
  assert.strictEqual(elem.active, true);
  assert.strictEqual(elem.storming, true);
  assert.strictEqual(elem.hidden, false);
  assert.strictEqual(elem.classList.contains("active"), true);
  assert.ok(elem.clouds.length > 0);
  assert.ok(elem.raindrops.length > 0);
  assert.ok(elem.wind_streaks.length > 0);
  assert.deepStrictEqual(start_detail, { duration: 180, intensity: "medium", wind: 0.6 });

  let t = 0;
  for (let i = 0; i < 160 && elem.active; i++)
  {
    t += 40;
    elem.On_Animation_Frame(t);
  }

  const finished = await promise;
  assert.strictEqual(finished, true);
  assert.strictEqual(elem.active, false);
  assert.strictEqual(elem.storming, false);
  assert.strictEqual(elem.hidden, true);
  assert.strictEqual(elem.classList.contains("active"), false);
  assert.ok(complete_detail !== null);
}

async function Test_Fade_Out()
{
  const elem = new DeAnimStorm();
  elem.Render();
  elem.rand_fn = () => 0.5;

  const promise = elem.Start({ duration: 0, initial_strike: false });
  assert.strictEqual(elem.storming, true);

  elem.Fade_Out();
  assert.strictEqual(elem.storming, false);
  assert.strictEqual(elem.active, true);

  let t = 0;
  for (let i = 0; i < 160 && elem.active; i++)
  {
    t += 40;
    elem.On_Animation_Frame(t);
  }

  const finished = await promise;
  assert.strictEqual(finished, true);
  assert.strictEqual(elem.active, false);
}

async function Test_Stop()
{
  const elem = new DeAnimStorm();
  elem.Render();

  let stop_detail = null;
  elem.addEventListener("stop", (ev) => { stop_detail = ev.detail; });

  const promise = elem.Start({ duration: 8000 });
  elem.Stop();

  const res = await promise;
  assert.strictEqual(res, false);
  assert.strictEqual(elem.active, false);
  assert.strictEqual(elem.storming, false);
  assert.strictEqual(elem.hidden, true);
  assert.strictEqual(elem.clouds.length, 0);
  assert.strictEqual(elem.raindrops.length, 0);
  assert.strictEqual(elem.bolts.length, 0);
  assert.ok(stop_detail !== null);
}

function Test_Strike()
{
  const elem = new DeAnimStorm();
  elem.Render();
  elem.rand_fn = () => 0.5;

  let lightning_detail = null;
  let thunder_detail = null;
  elem.addEventListener("lightning", (ev) => { lightning_detail = ev.detail; });
  elem.addEventListener("thunder", (ev) => { thunder_detail = ev.detail; });

  const bolt = elem.Strike({ x: 350, intensity: 1.0, branches: 3, thunder_delay_ms: 40 });
  assert.strictEqual(elem.active, true);
  assert.strictEqual(elem.bolts.length, 1);
  assert.strictEqual(bolt.x, 350);
  assert.strictEqual(bolt.branches, 3);
  assert.ok(bolt.segments.length >= 4);
  assert.ok(elem.flash_alpha > 0);
  assert.deepStrictEqual(lightning_detail, { x: 350, branches: 3, intensity: 1.0 });

  // Advance past thunder delay to verify delayed thunderclap event
  elem.Step(0.05);
  assert.deepStrictEqual(thunder_detail, { delay_ms: 40, intensity: 1.0 });

  elem.Stop();
}

function Test_Gust()
{
  const elem = new DeAnimStorm();
  elem.Render();

  let gust_detail = null;
  elem.addEventListener("gust", (ev) => { gust_detail = ev.detail; });

  const applied = elem.Gust(1.2);
  assert.strictEqual(applied, 1.2);
  assert.strictEqual(elem.gust_target, 1.2);
  assert.ok(elem.gust_level >= 0.8);
  assert.deepStrictEqual(gust_detail, { strength: 1.2 });
}

function Test_Step()
{
  const elem = new DeAnimStorm();
  elem.Render();
  elem.rand_fn = () => 0.5;
  elem.Start({ duration: 5000, initial_strike: false });

  const drop0_y = elem.raindrops[0].y;
  const cloud0_x = elem.clouds[0].x;
  const env0 = elem.envelope;

  elem.Step(0.04);

  assert.notStrictEqual(elem.raindrops[0].y, drop0_y);
  assert.notStrictEqual(elem.clouds[0].x, cloud0_x);
  assert.ok(elem.envelope > env0);

  elem.Stop();
}

function Test_Draw()
{
  const calls = [];
  const elem = new DeAnimStorm();
  elem.Render();
  elem.ctx2d = Make_Mock_Canvas_Context(calls);
  elem.rand_fn = () => 0.5;

  elem.Start({ duration: 5000, initial_strike: false });
  elem.Strike({ x: 400, branches: 2 });
  elem.Step(0.02);
  elem.Draw();

  assert.ok(calls.includes("clearRect"));
  assert.ok(calls.includes("createLinearGradient"));
  assert.ok(calls.includes("createRadialGradient"));
  assert.ok(calls.includes("fillRect"));
  assert.ok(calls.includes("stroke"));
  assert.ok(calls.includes("quadraticCurveTo"));

  elem.Stop();
}

function Test_Start_Ambient_Sound()
{
  const log = [];
  const elem = new DeAnimStorm();
  elem.create_audio_ctx = () => Make_Mock_Audio_Context(log);
  elem.volume = 0.5;

  assert.strictEqual(elem.Start_Ambient_Sound(), true);
  assert.ok(elem.ambient_nodes !== null);
  assert.ok(log.includes("resume"));
  assert.ok(log.includes("buffer"));
  assert.ok(log.includes("start"));

  elem.Stop_Ambient_Sound();
  assert.strictEqual(elem.ambient_nodes, null);
  assert.ok(log.includes("stop"));
}

function Test_Play_Sound()
{
  const log = [];
  const elem = new DeAnimStorm();
  elem.create_audio_ctx = () => Make_Mock_Audio_Context(log);
  elem.volume = 0.6;

  assert.strictEqual(elem.Play_Sound("thunder", { intensity: 1.0 }), true);
  assert.ok(log.includes("resume"));
  assert.ok(log.includes("noise"));
  assert.ok(log.includes("osc"));

  assert.strictEqual(elem.Play_Sound("gust", { strength: 1.1 }), true);

  // Custom sound_fn overrides built-in synth
  const custom_events = [];
  elem.sound_fn = (type, detail) => custom_events.push({ type, detail });
  assert.strictEqual(elem.Play_Sound("thunder", { intensity: 0.9 }), true);
  assert.deepStrictEqual(custom_events, [{ type: "thunder", detail: { intensity: 0.9 } }]);

  // Zero volume skips built-in synthesis
  elem.sound_fn = null;
  elem.volume = 0;
  assert.strictEqual(elem.Play_Sound("thunder"), false);
}
