import "./dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeTextTypewriter from "../../public/component/DeTextAnims/de-text-typewriter/index.js";

test("DeTextTypewriter.constructor()", Test_Constructor);
test("DeTextTypewriter.connectedCallback()", Test_ConnectedCallback);
test("DeTextTypewriter.attributeChangedCallback()", Test_AttributeChangedCallback);
test("DeTextTypewriter.Type()", Test_Type);
test("DeTextTypewriter.Finish()", Test_Finish);
test("DeTextTypewriter.Stop()", Test_Stop);
test("DeTextTypewriter.Reset()", Test_Reset);
test("DeTextTypewriter.Play_Key_Sound()", Test_Play_Key_Sound);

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
        type: "triangle",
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
    }
  };

  return ac;
}

function Test_Constructor()
{
  const elem = new DeTextTypewriter();
  assert.strictEqual(DeTextTypewriter.tname, "de-text-typewriter");
  assert.strictEqual(customElements.get("de-text-typewriter"), DeTextTypewriter);
  assert.strictEqual(elem.speed, 45);
  assert.strictEqual(elem.sound, false);
  assert.strictEqual(elem.volume, 0.35);
  assert.strictEqual(elem.typing, false);
}

function Test_ConnectedCallback()
{
  const elem = new DeTextTypewriter();
  elem.textContent = "Ahoy!";
  elem.setAttribute("speed", "20");
  elem.setAttribute("sound", "");
  elem.setAttribute("auto-start", "false");

  elem.connectedCallback();

  assert.strictEqual(elem.rendered, true);
  assert.strictEqual(elem.text, "Ahoy!");
  assert.strictEqual(elem.speed, 20);
  assert.strictEqual(elem.sound, true);
  assert.strictEqual(elem.typing, false);
}

function Test_AttributeChangedCallback()
{
  const elem = new DeTextTypewriter();
  elem.Render();

  elem.attributeChangedCallback("speed", null, "15");
  assert.strictEqual(elem.speed, 15);

  elem.attributeChangedCallback("sound", null, "");
  assert.strictEqual(elem.sound, true);

  elem.attributeChangedCallback("sound", "", "false");
  assert.strictEqual(elem.sound, false);

  elem.attributeChangedCallback("sound-volume", null, "0.8");
  assert.strictEqual(elem.volume, 0.8);

  elem.setAttribute("cursor", "none");
  elem.attributeChangedCallback("cursor", null, "none");
  assert.strictEqual(elem.cursor_elem.hidden, true);
}

async function Test_Type()
{
  const elem = new DeTextTypewriter();
  elem.Render();
  elem.speed = 5;
  elem.sound = true;

  const sounded = [];
  elem.sound_fn = (ch) => sounded.push(ch);

  const chars = [];
  elem.addEventListener("char", (ev) => chars.push(ev.detail.char));

  let completed_text = null;
  elem.addEventListener("complete", (ev) => { completed_text = ev.detail.text; });

  const done = await elem.Type("Hi a!");
  assert.strictEqual(done, true);
  assert.strictEqual(elem.typing, false);
  assert.strictEqual(elem.text_elem.textContent, "Hi a!");
  assert.deepStrictEqual(chars, ["H", "i", " ", "a", "!"]);
  // Whitespace is skipped by key-click sound
  assert.deepStrictEqual(sounded, ["H", "i", "a", "!"]);
  assert.strictEqual(completed_text, "Hi a!");
}

async function Test_Finish()
{
  const elem = new DeTextTypewriter();
  elem.Render();
  elem.speed = 200;

  let completed = false;
  elem.addEventListener("complete", () => { completed = true; });

  const promise = elem.Type("Long message here");
  elem.Finish();
  const res = await promise;

  assert.strictEqual(res, true);
  assert.strictEqual(completed, true);
  assert.strictEqual(elem.typing, false);
  assert.strictEqual(elem.text_elem.textContent, "Long message here");
}

async function Test_Stop()
{
  const elem = new DeTextTypewriter();
  elem.Render();
  elem.speed = 200;

  let stopped = false;
  elem.addEventListener("stop", () => { stopped = true; });

  const promise = elem.Type("Hello world");
  elem.Stop();
  const res = await promise;

  assert.strictEqual(res, false);
  assert.strictEqual(stopped, true);
  assert.strictEqual(elem.typing, false);
  assert.strictEqual(elem.text_elem.textContent, "");
}

function Test_Reset()
{
  const elem = new DeTextTypewriter();
  elem.Render();
  elem.Type("Test");
  elem.Finish();
  assert.strictEqual(elem.text_elem.textContent, "Test");

  elem.Reset();
  assert.strictEqual(elem.text_elem.textContent, "");
  assert.strictEqual(elem.curr_index, 0);
  assert.strictEqual(elem.typing, false);
}

function Test_Play_Key_Sound()
{
  const log = [];
  const elem = new DeTextTypewriter();
  elem.create_audio_ctx = () => Make_Mock_Audio_Context(log);
  elem.volume = 0.5;

  assert.strictEqual(elem.Play_Key_Sound("A", 0), true);
  assert.ok(log.includes("resume"));
  assert.ok(log.includes("osc"));

  // Zero volume skips sound synthesis
  elem.volume = 0;
  assert.strictEqual(elem.Play_Key_Sound("B", 1), false);
}
