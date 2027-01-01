import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeTimerItem from "../../public/app/tempustoi/component/de-timer-item/index.js";

test("DeTimerItem.constructor()", Test_Constructor);
test("DeTimerItem.Update()", Test_Update);
test("DeTimerItem.Set_Alarm()", Test_Set_Alarm);
test("DeTimerItem.Update_Paused_State()", Test_Update_Paused_State);
test("DeTimerItem.Stop()", Test_Stop);
test("DeTimerItem.Toggle()", Test_Toggle);
test("DeTimerItem.On_Click_View()", Test_On_Click_View);
test("DeTimerItem.On_Click_Edit()", Test_On_Click_Edit);
test("DeTimerItem.On_Click_Stop()", Test_On_Click_Stop);
test("DeTimerItem.On_Click_Delete()", Test_On_Click_Delete);
test("DeTimerItem.On_Click_Quiet()", Test_On_Click_Quiet);
test("DeTimerItem.Layout_HTML()", Test_Layout_HTML);

/**
 * Wires lightweight mock elements onto a `DeTimerItem` instance for isolated tests.
 *
 * @returns {DeTimerItem} Configured timer item component instance.
 */
function Create_Wired_Timer_Item()
{
  const classes = new Set();
  const timer_classes = new Set();
  const comp = new DeTimerItem();
  comp.rendered = true;
  comp.title_elem = { style: {} };
  comp.time_elem = { textContent: "" };
  comp.overdue_elem = { style: {} };
  comp.title_text_elem = { textContent: "" };
  comp.menu_elem = { event_data: null };
  comp.quiet_btn = { hidden: true };
  comp.stop_btn = { checked: false };
  comp.timer_elem =
  {
    timer: null,
    time: null,
    interval_id: null,
    classList:
    {
      add(c) { timer_classes.add(c); },
      remove(c) { timer_classes.delete(c); },
      contains(c) { return timer_classes.has(c); }
    },
    start() { this.interval_id = 1; },
    stop() { this.interval_id = null; },
    toggle() { this.interval_id = this.interval_id ? null : 1; }
  };
  comp.classList =
  {
    add(c) { classes.add(c); },
    remove(c) { classes.delete(c); },
    toggle(c, force)
    {
      if (force) classes.add(c);
      else classes.delete(c);
    },
    contains(c) { return classes.has(c); }
  };
  comp.Set_Animations = () => {};

  return comp;
}

function Test_Constructor()
{
  const comp = new DeTimerItem();
  assert.strictEqual(DeTimerItem.tname, "de-timer-item");
  assert.strictEqual(comp.rendered, false);
  assert.strictEqual(comp.is_paused, false);
  assert.strictEqual(comp.timer, null);
}

function Test_Update()
{
  const comp = Create_Wired_Timer_Item();
  const timer = { id: "tm-1", title: "Focus Sprint", time: Date.now() + 60000 };
  comp.value = timer;

  assert.strictEqual(comp.title_text_elem.textContent, "Focus Sprint");
  assert.strictEqual(comp.menu_elem.event_data, timer);
  assert.strictEqual(comp.is_paused, false);
  assert.strictEqual(comp.stop_btn.checked, false);
  assert.strictEqual(comp.classList.contains("paused"), false);
}

function Test_Set_Alarm()
{
  const comp = Create_Wired_Timer_Item();

  comp.Set_Alarm(true);
  assert.strictEqual(comp.quiet_btn.hidden, false);
  assert.strictEqual(comp.classList.contains("alarm"), true);

  comp.Set_Alarm(false);
  assert.strictEqual(comp.quiet_btn.hidden, true);
  assert.strictEqual(comp.classList.contains("alarm"), false);
}

function Test_Update_Paused_State()
{
  const comp = Create_Wired_Timer_Item();

  comp.is_paused = true;
  comp.Update_Paused_State();
  assert.strictEqual(comp.classList.contains("paused"), true);
  assert.strictEqual(comp.stop_btn.checked, true);

  comp.is_paused = false;
  comp.Update_Paused_State();
  assert.strictEqual(comp.classList.contains("paused"), false);
  assert.strictEqual(comp.stop_btn.checked, false);
}

function Test_Stop()
{
  const comp = Create_Wired_Timer_Item();
  comp.value = { id: "tm-2", title: "Tea Timer", time: Date.now() + 60000 };

  comp.Stop();
  assert.strictEqual(comp.timer_elem.interval_id, null);
  assert.strictEqual(comp.is_paused, true);
  assert.strictEqual(comp.stop_btn.checked, true);
}

function Test_Toggle()
{
  const comp = Create_Wired_Timer_Item();
  comp.value = { id: "tm-3", title: "Break", time: Date.now() + 60000 };

  comp.Toggle();
  assert.strictEqual(comp.is_paused, true);
  assert.strictEqual(comp.stop_btn.checked, true);

  comp.Toggle();
  assert.strictEqual(comp.is_paused, false);
  assert.strictEqual(comp.stop_btn.checked, false);
}

function Test_On_Click_View()
{
  const comp = Create_Wired_Timer_Item();
  const timer = { id: "tm-view", title: "View", time: Date.now() + 60000 };
  comp.value = timer;

  let stopped = false;
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.On_Click_View({ stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "view");
  assert.deepStrictEqual(dispatched[0].detail, { timer });
}

function Test_On_Click_Edit()
{
  const comp = Create_Wired_Timer_Item();
  const timer = { id: "tm-edit", title: "Edit", time: Date.now() + 60000 };
  comp.value = timer;

  let stopped = false;
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.On_Click_Edit({ stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "edit");
  assert.deepStrictEqual(dispatched[0].detail, { timer });
}

function Test_On_Click_Stop()
{
  const comp = Create_Wired_Timer_Item();
  const timer = { id: "tm-stop", title: "Pause", time: Date.now() + 60000 };
  comp.value = timer;

  let stopped = false;
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.On_Click_Stop({ stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.strictEqual(comp.is_paused, true);
  assert.strictEqual(comp.stop_btn.checked, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "stop");
  assert.deepStrictEqual(dispatched[0].detail, { timer });
}

function Test_On_Click_Delete()
{
  const comp = Create_Wired_Timer_Item();
  const timer = { id: "tm-del", title: "Delete", time: Date.now() + 60000 };
  comp.value = timer;

  let stopped = false;
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.On_Click_Delete({ stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "delete");
  assert.deepStrictEqual(dispatched[0].detail, { timer });
}

function Test_On_Click_Quiet()
{
  const comp = Create_Wired_Timer_Item();
  const timer = { id: "tm-quiet", title: "Alarm", time: Date.now() - 1000 };
  comp.value = timer;
  comp.Set_Alarm(true);

  let stopped = false;
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.On_Click_Quiet({ stopPropagation() { stopped = true; } });
  assert.strictEqual(stopped, true);
  assert.strictEqual(comp.quiet_btn.hidden, true);
  assert.strictEqual(comp.classList.contains("alarm"), false);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "quiet");
  assert.deepStrictEqual(dispatched[0].detail, { timer });
}

function Test_Layout_HTML()
{
  const comp = new DeTimerItem();
  const html = comp.Layout_HTML();

  assert.strictEqual(html.includes('class="btns"'), false);
  assert.ok(html.includes('<span class="type-icon" role="img" aria-label="Timer" title="Timer"></span>'));
  assert.ok(html.indexOf('class="type-icon"') < html.indexOf('cid="title_elem"'));
  assert.ok(html.includes('<de-toolbar-menu cid="menu_elem" compact img-base="/images">'));
  assert.ok(html.includes('slot="header"'));
  assert.ok(html.includes("Timer Menu"));
  assert.ok(html.includes('<de-toolbar-btn cid="quiet_btn" event-id="quiet" btn-label="Silence!" hidden>'));
  assert.ok(html.includes('<de-toolbar-btn event-id="view" btn-label="View Timer"'));
  assert.ok(html.includes('<de-toolbar-btn event-id="edit" btn-label="Edit Timer"'));
  assert.ok(html.includes('<de-toolbar-btn event-id="delete" btn-label="Delete Timer"'));
  assert.ok(html.includes('<de-btn-check'));
  assert.ok(html.includes('cid="stop_btn"'));
  assert.ok(html.includes('label-unchecked="Pause Timer"'));
  assert.ok(html.includes('label-checked="Resume Timer"'));
  assert.ok(html.includes('<de-timer cid="timer_elem" show-labels></de-timer>'));
}
