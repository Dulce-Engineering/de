import "./dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeAnimFireworks from "../../public/component/de-anim-fireworks/index.js";

test("DeAnimFireworks.constructor()", Test_Constructor);
test("DeAnimFireworks.connectedCallback()", Test_ConnectedCallback);
test("DeAnimFireworks.attributeChangedCallback()", Test_AttributeChangedCallback);
test("DeAnimFireworks.Render()", Test_Render);
test("DeAnimFireworks.Resize()", Test_Resize);
test("DeAnimFireworks.Start()", Test_Start);
test("DeAnimFireworks.Fade_Out()", Test_Fade_Out);
test("DeAnimFireworks.Stop()", Test_Stop);
test("DeAnimFireworks.Launch()", Test_Launch);
test("DeAnimFireworks.Burst()", Test_Burst);
test("DeAnimFireworks.Step()", Test_Step);
test("DeAnimFireworks.Draw()", Test_Draw);
test("DeAnimFireworks.Play_Sound()", Test_Play_Sound);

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
    save()
    {
      calls.push("save");
    },
    restore()
    {
      calls.push("restore");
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
    fill()
    {
      calls.push("fill");
    },
    stroke()
    {
      calls.push("stroke");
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
    currentTime: 0.25,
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

function Attach_Mock_Canvas_Context(elem, calls = [])
{
  const ctx = Make_Mock_Canvas_Context(calls);
  elem.ctx2d = ctx;

  return ctx;
}

function Test_Constructor()
{
  const elem = new DeAnimFireworks();
  assert.strictEqual(DeAnimFireworks.tname, "de-anim-fireworks");
  assert.strictEqual(customElements.get("de-anim-fireworks"), DeAnimFireworks);
  assert.strictEqual(elem.active, false);
  assert.strictEqual(elem.launching, false);
  assert.strictEqual(elem.duration, DeAnimFireworks.DEFAULT_DURATION_MS);
  assert.strictEqual(elem.intensity, DeAnimFireworks.DEFAULT_INTENSITY);
  assert.strictEqual(elem.sound, false);
  assert.strictEqual(elem.volume, DeAnimFireworks.DEFAULT_VOLUME);
  assert.ok(elem.colors.length > 0);
}

function Test_ConnectedCallback()
{
  const elem = new DeAnimFireworks();
  elem.setAttribute("duration", "3000");
  elem.setAttribute("intensity", "high");
  elem.setAttribute("sound", "");
  elem.setAttribute("sound-volume", "0.6");
  elem.setAttribute("colors", "#ff0000, #00ff00");

  elem.connectedCallback();

  assert.strictEqual(elem.rendered, true);
  assert.strictEqual(elem.hidden, true);
  assert.strictEqual(elem.active, false);
  assert.strictEqual(elem.duration, 3000);
  assert.strictEqual(elem.intensity, "high");
  assert.strictEqual(elem.sound, true);
  assert.strictEqual(elem.volume, 0.6);
  assert.deepStrictEqual(elem.colors, ["#ff0000", "#00ff00"]);

  const auto_elem = new DeAnimFireworks();
  auto_elem.setAttribute("auto-start", "");
  auto_elem.connectedCallback();
  assert.strictEqual(auto_elem.active, true);
  assert.strictEqual(auto_elem.hidden, false);
  auto_elem.Stop();
}

function Test_AttributeChangedCallback()
{
  const elem = new DeAnimFireworks();
  elem.Render();

  elem.attributeChangedCallback("duration", null, "1200");
  assert.strictEqual(elem.duration, 1200);

  elem.attributeChangedCallback("intensity", null, "low");
  assert.strictEqual(elem.intensity, "low");

  elem.attributeChangedCallback("intensity", "low", "1.5");
  assert.strictEqual(elem.intensity, 1.5);

  elem.attributeChangedCallback("launch-interval", null, "250");
  assert.strictEqual(elem.launch_interval_ms, 250);

  elem.attributeChangedCallback("max-particles", null, "200");
  assert.strictEqual(elem.max_particles, 200);

  elem.attributeChangedCallback("colors", null, "#111111, #222222");
  assert.deepStrictEqual(elem.colors, ["#111111", "#222222"]);

  elem.attributeChangedCallback("sound", null, "");
  assert.strictEqual(elem.sound, true);

  elem.attributeChangedCallback("sound", "", "false");
  assert.strictEqual(elem.sound, false);

  elem.attributeChangedCallback("sound-volume", null, "0.75");
  assert.strictEqual(elem.volume, 0.75);
}

function Test_Render()
{
  const elem = new DeAnimFireworks();
  elem.Render();

  assert.strictEqual(elem.rendered, true);
  assert.ok(elem.canvas_elem);
  assert.strictEqual(elem.canvas_elem.tagName, "CANVAS");
  assert.strictEqual(elem.canvas_elem.classList.contains("fireworks-canvas"), true);
  assert.strictEqual(elem.canvas_elem.getAttribute("aria-hidden"), "true");
}

function Test_Resize()
{
  const elem = new DeAnimFireworks();
  elem.Render();
  elem.getBoundingClientRect = () => ({ width: 640, height: 480 });

  const info = elem.Resize();
  assert.strictEqual(info.width, 640);
  assert.strictEqual(info.height, 480);
  assert.strictEqual(elem.canvas_elem.width, Math.round(640 * info.dpr));
  assert.strictEqual(elem.canvas_elem.height, Math.round(480 * info.dpr));
}

async function Test_Start()
{
  const elem = new DeAnimFireworks();
  elem.Render();
  elem.rand_fn = () => 0.5;

  let start_detail = null;
  let complete_detail = null;
  elem.addEventListener("start", (ev) => { start_detail = ev.detail; });
  elem.addEventListener("complete", (ev) => { complete_detail = ev.detail; });

  const promise = elem.Start({ duration: 100, salvo: 2 });
  assert.strictEqual(elem.active, true);
  assert.strictEqual(elem.launching, true);
  assert.strictEqual(elem.hidden, false);
  assert.strictEqual(elem.classList.contains("active"), true);
  assert.strictEqual(elem.rockets.length, 2);
  assert.deepStrictEqual(start_detail, { duration: 100, intensity: "medium" });

  // Advance frames until timed show completes naturally
  let t = 0;
  for (let i = 0; i < 160 && elem.active; i++)
  {
    t += 40;
    elem.On_Animation_Frame(t);
  }

  const finished = await promise;
  assert.strictEqual(finished, true);
  assert.strictEqual(elem.active, false);
  assert.strictEqual(elem.launching, false);
  assert.strictEqual(elem.hidden, true);
  assert.strictEqual(elem.classList.contains("active"), false);
  assert.ok(complete_detail && complete_detail.bursts >= 2);
}

async function Test_Fade_Out()
{
  const elem = new DeAnimFireworks();
  elem.Render();
  elem.rand_fn = () => 0.5;

  const promise = elem.Start({ duration: 0, salvo: 1 });
  assert.strictEqual(elem.launching, true);

  elem.Fade_Out();
  assert.strictEqual(elem.launching, false);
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
  const elem = new DeAnimFireworks();
  elem.Render();

  let stop_detail = null;
  elem.addEventListener("stop", (ev) => { stop_detail = ev.detail; });

  const promise = elem.Start({ duration: 5000, salvo: 2 });
  elem.Stop();

  const res = await promise;
  assert.strictEqual(res, false);
  assert.strictEqual(elem.active, false);
  assert.strictEqual(elem.launching, false);
  assert.strictEqual(elem.hidden, true);
  assert.strictEqual(elem.rockets.length, 0);
  assert.strictEqual(elem.particles.length, 0);
  assert.strictEqual(elem.flashes.length, 0);
  assert.ok(stop_detail !== null);
}

function Test_Launch()
{
  const elem = new DeAnimFireworks();
  elem.Render();
  elem.rand_fn = () => 0.5;

  const rocket = elem.Launch({
    x: 200,
    y: 500,
    target_x: 220,
    target_y: 150,
    color: "#ffb703",
    style: "ring"
  });

  assert.strictEqual(elem.active, true);
  assert.strictEqual(elem.rockets.length, 1);
  assert.strictEqual(rocket.x, 200);
  assert.strictEqual(rocket.y, 500);
  assert.strictEqual(rocket.color, "#ffb703");
  assert.strictEqual(rocket.style, "ring");
  assert.ok(rocket.vy < 0);

  elem.Stop();
}

function Test_Burst()
{
  const elem = new DeAnimFireworks();
  elem.Render();
  elem.max_particles = 40;

  let burst_detail = null;
  elem.addEventListener("burst", (ev) => { burst_detail = ev.detail; });

  const count = elem.Burst(300, 180, { color: "#06d6a0", style: "starburst", particle_count: 30 });
  assert.strictEqual(count, 30);
  assert.strictEqual(elem.particles.length, 30);
  assert.strictEqual(elem.flashes.length, 1);
  assert.strictEqual(elem.burst_count, 1);
  assert.deepStrictEqual(burst_detail, {
    x: 300,
    y: 180,
    color: "#06d6a0",
    style: "starburst",
    count: 30
  });

  // Respects max_particles cap by trimming oldest particles
  const count2 = elem.Burst(400, 200, { color: "#ff3b5c", style: "willow", particle_count: 25 });
  assert.strictEqual(count2, 25);
  assert.strictEqual(elem.particles.length, 40);

  elem.Stop();
}

function Test_Step()
{
  const elem = new DeAnimFireworks();
  elem.Render();
  elem.rand_fn = () => 0.5;

  const rocket = elem.Launch({
    x: 300,
    y: 300,
    target_x: 300,
    target_y: 295,
    color: "#3a86ff",
    style: "peony"
  });
  rocket.max_age = 0.02;

  elem.Step(0.03);
  assert.strictEqual(elem.rockets.length, 0);
  assert.ok(elem.particles.length > 0);
  assert.strictEqual(elem.burst_count, 1);

  const initial_y = elem.particles[0].y;
  elem.Step(0.03);
  assert.notStrictEqual(elem.particles[0].y, initial_y);

  elem.Stop();
}

function Test_Draw()
{
  const calls = [];
  const elem = new DeAnimFireworks();
  elem.Render();
  Attach_Mock_Canvas_Context(elem, calls);

  elem.Launch({ x: 200, y: 400, target_x: 200, target_y: 120, color: "#ffb703", style: "chrysanthemum" });
  elem.Burst(320, 180, { color: "#ff3b5c", style: "ring", particle_count: 10 });
  elem.Step(0.016);
  elem.Draw();

  assert.ok(calls.includes("clearRect"));
  assert.ok(calls.includes("createRadialGradient"));
  assert.ok(calls.includes("stroke"));
  assert.ok(calls.includes("arc"));
  assert.ok(calls.includes("fill"));

  elem.Stop();
}

function Test_Play_Sound()
{
  const log = [];
  const elem = new DeAnimFireworks();
  elem.create_audio_ctx = () => Make_Mock_Audio_Context(log);
  elem.volume = 0.5;

  assert.strictEqual(elem.Play_Sound("launch", { x: 100 }), true);
  assert.ok(log.includes("resume"));
  assert.ok(log.includes("osc"));

  assert.strictEqual(elem.Play_Sound("burst", { x: 100, y: 100 }), true);
  assert.ok(log.includes("buffer"));
  assert.ok(log.includes("noise"));

  // Custom sound_fn overrides built-in synth
  const custom_events = [];
  elem.sound_fn = (type, detail) => custom_events.push({ type, detail });
  assert.strictEqual(elem.Play_Sound("burst", { style: "ring" }), true);
  assert.deepStrictEqual(custom_events, [{ type: "burst", detail: { style: "ring" } }]);

  // Zero volume skips built-in synthesis
  elem.sound_fn = null;
  elem.volume = 0;
  assert.strictEqual(elem.Play_Sound("burst"), false);
}
