import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeTask from "../../public/app/tempustoi/component/de-task/index.js";

test("DeTask.Update()", Test_Update);
test("DeTask.Update_Completed_State()", Test_Update_Completed_State);
test("DeTask.On_Click_View()", Test_On_Click_View);
test("DeTask.On_Click_Edit()", Test_On_Click_Edit);
test("DeTask.On_Click_Check()", Test_On_Click_Check);
test("DeTask.On_Click_Delete()", Test_On_Click_Delete);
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
  comp.completed_elem = { textContent: "", hidden: true };
  comp.title_text_elem = { textContent: "" };
  comp.menu_elem = { event_data: null };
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

function Test_Update()
{
  const comp = Create_Wired_Task();
  const task = { id: "t0", title: "Ship toolbar", completed_at: null };
  comp.value = task;

  assert.strictEqual(comp.title_text_elem.textContent, "Ship toolbar");
  assert.strictEqual(comp.completed_elem.textContent, "");
  assert.strictEqual(comp.completed_elem.hidden, true);
  assert.strictEqual(comp.menu_elem.event_data, task);

  comp.Set_Completed(Date.now());
  assert.ok(comp.completed_elem.textContent.startsWith("Completed:"));
  assert.strictEqual(comp.completed_elem.hidden, false);

  comp.Set_Completed(null);
  assert.strictEqual(comp.completed_elem.textContent, "");
  assert.strictEqual(comp.completed_elem.hidden, true);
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

function Test_On_Click_View()
{
  const comp = Create_Wired_Task();
  const task = { id: "t-view", title: "Inspect task", completed_at: null };
  comp.value = task;

  let stopped = false;
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.On_Click_View({ stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "view");
  assert.deepStrictEqual(dispatched[0].detail, { task });
}

function Test_On_Click_Edit()
{
  const comp = Create_Wired_Task();
  const task = { id: "t-edit", title: "Edit task", completed_at: null };
  comp.value = task;

  let stopped = false;
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.On_Click_Edit({ stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "edit");
  assert.deepStrictEqual(dispatched[0].detail, { task });
}

function Test_On_Click_Check()
{
  const comp = Create_Wired_Task();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.value = { id: "t2", title: "Deploy app", completed_at: null };

  // Driven by <de-btn-check event-id="check"> event with detail.checked = true
  let stopped = false;
  comp.On_Click_Check({ detail: { checked: true }, stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.ok(comp.task.completed_at > 0);
  assert.strictEqual(comp.check_btn.checked, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "check");

  // Driven by <de-btn-check event-id="check"> event with detail.checked = false
  comp.On_Click_Check({ detail: { checked: false }, stopPropagation() {} });
  assert.strictEqual(comp.task.completed_at, null);
  assert.strictEqual(comp.check_btn.checked, false);
  assert.strictEqual(dispatched.length, 2);
}

function Test_On_Click_Delete()
{
  const comp = Create_Wired_Task();
  const task = { id: "t-del", title: "Delete task", completed_at: null };
  comp.value = task;

  let stopped = false;
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.On_Click_Delete({ stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "delete");
  assert.deepStrictEqual(dispatched[0].detail, { task });
}

function Test_Layout_HTML()
{
  const comp = new DeTask();
  const html = comp.Layout_HTML();

  assert.strictEqual(html.includes('class="btns"'), false);
  assert.ok(html.includes('<span class="type-icon" role="img" aria-label="Task" title="Task"></span>'));
  assert.ok(html.indexOf('class="type-icon"') < html.indexOf('cid="title_elem"'));
  assert.ok(html.includes('<de-toolbar-menu cid="menu_elem" compact img-base="/images">'));
  assert.ok(html.includes('slot="header"'));
  assert.ok(html.includes("Task Menu"));
  assert.ok(html.includes('<de-toolbar-btn event-id="view" btn-label="View Task"'));
  assert.ok(html.includes('<de-toolbar-btn event-id="edit" btn-label="Edit Task"'));
  assert.ok(html.includes('<de-toolbar-btn event-id="delete" btn-label="Delete Task"'));
  assert.ok(html.includes("<de-btn-check"));
  assert.ok(html.includes('cid="check_btn"'));
  assert.ok(html.includes('event-id="check"'));
  assert.ok(html.includes('label-unchecked="Complete Task"'));
  assert.ok(html.includes('label-checked="Reopen Task"'));
}
