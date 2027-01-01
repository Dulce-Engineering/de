import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeTask from "../../public/app/tempustoi/component/de-task/index.js";

test("DeTask.Update_Completed_State()", Test_Update_Completed_State);
test("DeTask.On_Click_Check()", Test_On_Click_Check);
test("DeTask.Layout_HTML()", Test_Layout_HTML);

/**
 * Wires lightweight mock elements onto a `DeTask` instance for isolated tests.
 *
 * @returns {DeTask} Configured task component instance.
 */
function Create_Wired_Task()
{
  const classes = new Set();
  const comp = new DeTask();
  comp.rendered = true;
  comp.completed_elem = { textContent: "" };
  comp.title_text_elem = { textContent: "" };
  comp.check_btn = { checked: false };
  comp.classList =
  {
    toggle(name, force)
    {
      if (force) classes.add(name);
      else classes.delete(name);
    },
    contains(name) { return classes.has(name); }
  };

  return comp;
}

function Test_Update_Completed_State()
{
  const comp = Create_Wired_Task();
  comp.value = { id: "t1", title: "Write tests", completed_at: null };

  assert.strictEqual(comp.classList.contains("completed"), false);
  assert.strictEqual(comp.check_btn.checked, false);

  comp.Set_Completed(Date.now());
  assert.strictEqual(comp.classList.contains("completed"), true);
  assert.strictEqual(comp.check_btn.checked, true);
}

function Test_On_Click_Check()
{
  const comp = Create_Wired_Task();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.value = { id: "t2", title: "Deploy app", completed_at: null };

  // Driven by <de-btn-check> change event with detail.checked = true
  comp.On_Click_Check({ detail: { checked: true }, stopPropagation() {} });
  assert.ok(comp.task.completed_at > 0);
  assert.strictEqual(comp.check_btn.checked, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "check");

  // Driven by <de-btn-check> change event with detail.checked = false
  comp.On_Click_Check({ detail: { checked: false }, stopPropagation() {} });
  assert.strictEqual(comp.task.completed_at, null);
  assert.strictEqual(comp.check_btn.checked, false);
  assert.strictEqual(dispatched.length, 2);
}

function Test_Layout_HTML()
{
  const comp = new DeTask();
  const html = comp.Layout_HTML();

  assert.ok(html.includes("<de-btn-check"));
  assert.ok(html.includes('cid="check_btn"'));
  assert.strictEqual(html.includes('cid="check_btn_img"'), false);
}
