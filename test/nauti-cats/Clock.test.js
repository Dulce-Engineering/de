import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";

const ctx = new Ctx();
const { Clock, Level_1 } = ctx;

test("Clock.constructor()", Test_Constructor);
test("Clock.Init()", Test_Init);
test("Clock.Update()", Test_Update);
test("Clock.Render()", Test_Render);
test("Level_1.Init_Objs() includes Clock", Test_Level_1_Clock);

function Test_Constructor()
{
  const clock = new Clock(ctx);
  assert.strictEqual(clock.ctx, ctx);
  assert.strictEqual(clock.id, null);
  assert.strictEqual(clock.class_name, "Clock");
  assert.strictEqual(clock.x, 0);
  assert.strictEqual(clock.y, 0);
  assert.strictEqual(clock.r, 50);
  assert.strictEqual(clock.inner_r, 40);
  assert.strictEqual(clock.opacity, 0.5);
  assert.strictEqual(clock.max_clock, 60);
  assert.strictEqual(clock.clock, 60);
  assert.strictEqual(clock.last_timestamp, null);
}

function Test_Init()
{
  const clock = new Clock(ctx);
  clock.max_clock = 45;
  clock.clock = 10;
  clock.last_timestamp = 1234;

  clock.Init({});
  assert.strictEqual(clock.clock, 45);
  assert.strictEqual(clock.last_timestamp, null);
}

function Test_Update()
{
  let finished = false;
  const mock_canvas =
  {
    delta_sec: 1.5,
    Finish() { finished = true; }
  };

  const clock = new Clock(ctx);
  clock.max_clock = 3;
  clock.Init(mock_canvas);

  clock.Update(mock_canvas, 1500);
  assert.strictEqual(clock.clock, 1.5);
  assert.strictEqual(finished, false);

  clock.Update(mock_canvas, 3000);
  assert.strictEqual(clock.clock, 0);
  assert.strictEqual(finished, true);

  // Fallback when canvas.delta_sec is omitted uses timestamp deltas
  let finished_ts = false;
  const ts_canvas = { Finish() { finished_ts = true; } };
  const clock2 = new Clock(ctx);
  clock2.max_clock = 2;
  clock2.Init(ts_canvas);

  clock2.Update(ts_canvas, 1000);
  assert.strictEqual(clock2.clock, 2);
  clock2.Update(ts_canvas, 2500);
  assert.strictEqual(clock2.clock, 0.5);
  assert.strictEqual(finished_ts, false);
  clock2.Update(ts_canvas, 3500);
  assert.strictEqual(clock2.clock, 0);
  assert.strictEqual(finished_ts, true);
}

function Test_Render()
{
  const calls = [];
  const mock_ctx =
  {
    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    font: "",
    textAlign: "",
    textBaseline: "",
    lineJoin: "",
    lineWidth: 0,
    save() { calls.push("save"); },
    restore() { calls.push("restore"); },
    beginPath() { calls.push("beginPath"); },
    moveTo(x, y) { calls.push(["moveTo", x, y]); },
    arc(x, y, r, sa, ea, ccw) { calls.push(["arc", x, y, r, sa, ea, ccw]); },
    closePath() { calls.push("closePath"); },
    fill() { calls.push(["fill", this.fillStyle, this.globalAlpha]); },
    strokeText(text, x, y) { calls.push(["strokeText", text, x, y, this.globalAlpha]); },
    fillText(text, x, y) { calls.push(["fillText", text, x, y, this.globalAlpha]); }
  };

  const clock = new Clock(ctx);
  clock.x = 935;
  clock.y = 65;
  clock.clock = 30;

  clock.Render({ objs_ctx: mock_ctx }, 1000);

  const fills = calls.filter(c => Array.isArray(c) && c[0] === "fill");
  const arcs = calls.filter(c => Array.isArray(c) && c[0] === "arc");
  const texts = calls.filter(c => Array.isArray(c) && c[0] === "fillText");
  assert.strictEqual(fills.length, 2);
  assert.deepStrictEqual(fills[0], ["fill", "#f00", 0.5]);
  assert.deepStrictEqual(fills[1], ["fill", "#f88", 0.5]);
  assert.strictEqual(arcs[0][1], 0);
  assert.strictEqual(arcs[0][2], 0);
  assert.deepStrictEqual(texts, [["fillText", "30", 0, 1, 1]]);
  assert.strictEqual(calls[0], "save");
  assert.strictEqual(calls[calls.length - 1], "restore");

  // Fractional seconds round up and zero displays "0"
  calls.length = 0;
  clock.clock = 12.2;
  clock.Render({ objs_ctx: mock_ctx }, 1016);
  assert.deepStrictEqual(calls.filter(c => Array.isArray(c) && c[0] === "fillText"), [["fillText", "13", 0, 1, 1]]);

  calls.length = 0;
  clock.clock = 0;
  clock.Render({ objs_ctx: mock_ctx }, 1032);
  assert.deepStrictEqual(calls.filter(c => Array.isArray(c) && c[0] === "fillText"), [["fillText", "0", 0, 1, 1]]);
}

function Test_Level_1_Clock()
{
  const level = new Level_1(ctx);
  const mock_canvas =
  {
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000
  };

  const objs = level.Init_Objs(mock_canvas);
  const clock = objs.find(o => o.class_name === "Clock");

  assert.ok(clock instanceof Clock);
  assert.strictEqual(clock.r, 50);
  assert.strictEqual(clock.inner_r, 40);
  assert.strictEqual(clock.x, 935);
  assert.strictEqual(clock.y, 65);
}
