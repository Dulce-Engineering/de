import test from "node:test";
import assert from "node:assert/strict";
import Ctx from "../../public/app/nauti-cats/lib/Ctx.js";
import Score from "../../public/app/nauti-cats/lib/game/obj/Score.js";
import Level_1 from "../../public/app/nauti-cats/lib/game/level/Level_1.js";

const ctx = new Ctx();

test("Score.constructor()", Test_Constructor);
test("Score.Init()", Test_Init);
test("Score.Trigger()", Test_Trigger);
test("Score.Update()", Test_Update);
test("Score.Render()", Test_Render);
test("Level_1.Init_Objs() includes Score", Test_Level_1_Score);

function Test_Constructor()
{
  const score = new Score(ctx);
  assert.strictEqual(score.ctx, ctx);
  assert.strictEqual(score.id, null);
  assert.strictEqual(score.class_name, "score");
  assert.strictEqual(score.x, 0);
  assert.strictEqual(score.y, 0);
  assert.strictEqual(score.value, 0);
  assert.strictEqual(score.last_score, 0);
  assert.strictEqual(score.animating, false);
  assert.strictEqual(score.anim_duration, 3);
}

function Test_Init()
{
  const score = new Score(ctx);
  score.Trigger(5);
  score.anim_elapsed = 1.2;

  score.Init({ score: 0 });
  assert.strictEqual(score.value, 0);
  assert.strictEqual(score.last_score, 0);
  assert.strictEqual(score.animating, false);
  assert.strictEqual(score.anim_elapsed, 0);
  assert.strictEqual(score.last_timestamp, null);
}

function Test_Trigger()
{
  const score = new Score(ctx);
  score.Trigger(7);
  assert.strictEqual(score.value, 7);
  assert.strictEqual(score.last_score, 7);
  assert.strictEqual(score.animating, true);
  assert.strictEqual(score.anim_elapsed, 0);
}

function Test_Update()
{
  const canvas = { score: 0, delta_sec: 1 };
  const score = new Score(ctx);
  score.Init(canvas);

  // No score change -> stays idle
  score.Update(canvas, 1000);
  assert.strictEqual(score.animating, false);

  // Score increments -> triggers animation at elapsed = 0
  canvas.score = 1;
  score.Update(canvas, 2000);
  assert.strictEqual(score.animating, true);
  assert.strictEqual(score.value, 1);
  assert.strictEqual(score.anim_elapsed, 0);

  // Advances elapsed time and ends after anim_duration (3s)
  score.Update(canvas, 3000);
  assert.strictEqual(score.animating, true);
  assert.strictEqual(score.anim_elapsed, 1);

  canvas.delta_sec = 2;
  score.Update(canvas, 5000);
  assert.strictEqual(score.animating, false);
  assert.strictEqual(score.anim_elapsed, 3);
}

function Test_Render()
{
  const calls = [];
  const mock_ctx =
  {
    globalAlpha: 1,
    fillStyle: "",
    font: "",
    textAlign: "",
    textBaseline: "",
    save() { calls.push("save"); },
    restore() { calls.push("restore"); },
    translate(x, y) { calls.push(["translate", x, y]); },
    rotate(a) { calls.push(["rotate", a]); },
    scale(sx, sy) { calls.push(["scale", sx, sy]); },
    fillText(text, x, y) { calls.push(["fillText", text, x, y, this.globalAlpha]); }
  };

  const score = new Score(ctx);
  score.x = 500;
  score.y = 564;

  // Idle -> does not draw
  score.Render({ objs_ctx: mock_ctx }, 1000);
  assert.strictEqual(calls.length, 0);

  // Mid-animation (50% progress) -> draws scaled, rotated, translucent score text
  score.Trigger(4);
  score.anim_elapsed = 1.5;
  score.Render({ objs_ctx: mock_ctx }, 2500);

  assert.strictEqual(calls[0], "save");
  assert.deepStrictEqual(calls[1], ["translate", 500, 564]);
  assert.deepStrictEqual(calls[3], ["scale", 5, 5]);
  assert.deepStrictEqual(calls[4], ["fillText", "4", 0, 0, 0.5]);
  assert.strictEqual(calls[calls.length - 1], "restore");
}

function Test_Level_1_Score()
{
  const level = new Level_1(ctx);
  const mock_canvas =
  {
    objs_canvas_sw: 1000,
    objs_canvas_sh: 1000,
    cat_img: {},
    home_img: {}
  };

  const objs = level.Init_Objs(mock_canvas);
  const score = objs.find(o => o.class_name === "score");

  assert.ok(score instanceof Score);
  assert.strictEqual(score.x, 500);
  assert.strictEqual(score.y, 564);
}
