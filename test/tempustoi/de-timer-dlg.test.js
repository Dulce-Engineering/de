import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeTimerDlg from "../../public/app/tempustoi/component/de-timer-dlg/index.js";

test("DeTimerDlg.constructor()", Test_Constructor);
test("DeTimerDlg.value", Test_Value);
test("DeTimerDlg.Show_Modal()", Test_Show_Modal);
test("DeTimerDlg.Close()", Test_Close);
test("DeTimerDlg.On_Click_Ok()", Test_On_Click_Ok);
test("DeTimerDlg.Layout_HTML()", Test_Layout_HTML);

/**
 * Wires lightweight mock form, dialog, and `<de-input-period>` controls onto a
 * `DeTimerDlg` instance for isolated Node unit tests.
 *
 * @returns {DeTimerDlg} Configured dialog component instance.
 */
function Create_Wired_Timer_Dlg()
{
  const comp = new DeTimerDlg();
  comp.rendered = true;
  comp.header_elem = { innerText: "Create Timer" };
  comp.title_input = { value: "" };
  comp.description_input = { value: "" };
  comp.duration_input = { value: "" };
  comp.form_elem =
  {
    reset_count: 0,
    reset()
    {
      this.reset_count++;
      comp.title_input.value = "";
      comp.description_input.value = "";
    }
  };
  comp.dlg =
  {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; }
  };

  return comp;
}

function Test_Constructor()
{
  const comp = new DeTimerDlg();
  assert.strictEqual(DeTimerDlg.tname, "de-timer-dlg");
  assert.strictEqual(comp.rendered, false);
  assert.strictEqual(comp.timer, null);
  assert.strictEqual(comp.has_pending_value, false);
}

function Test_Value()
{
  const comp = Create_Wired_Timer_Dlg();
  const future_time = Date.now() + 1500000;

  comp.value = { id: "t1", title: "Focus Sprint", description: "Deep work", time: future_time };
  assert.strictEqual(comp.title_input.value, "Focus Sprint");
  assert.strictEqual(comp.description_input.value, "Deep work");
  assert.ok(comp.duration_input.value > 1495000 && comp.duration_input.value <= 1500000);

  comp.duration_input.value = "1500000";
  const before = Date.now();
  const out = comp.value;
  const after = Date.now();
  assert.strictEqual(out.title, "Focus Sprint");
  assert.strictEqual(out.description, "Deep work");
  assert.ok(out.time >= before + 1500000 && out.time <= after + 1500000);

  // Setting null clears all fields and yields ~Date.now()
  comp.value = null;
  assert.strictEqual(comp.timer, null);
  assert.strictEqual(comp.title_input.value, "");
  assert.strictEqual(comp.description_input.value, "");
  assert.strictEqual(comp.duration_input.value, null);
  const empty_before = Date.now();
  const empty_out = comp.value;
  const empty_after = Date.now();
  assert.strictEqual(empty_out.title, "");
  assert.strictEqual(empty_out.description, null);
  assert.ok(empty_out.time >= empty_before && empty_out.time <= empty_after);
}

function Test_Show_Modal()
{
  const comp = Create_Wired_Timer_Dlg();

  comp.Show_Modal(null);
  assert.strictEqual(comp.dlg.open, true);
  assert.strictEqual(comp.header_elem.innerText, "Create Timer");

  comp.Show_Modal({ id: "t2", title: "Tea", description: null, time: Date.now() + 180000 });
  assert.strictEqual(comp.dlg.open, true);
  assert.strictEqual(comp.header_elem.innerText, "Edit Timer");
  assert.strictEqual(comp.title_input.value, "Tea");
  assert.ok(comp.duration_input.value > 175000 && comp.duration_input.value <= 180000);
}

function Test_Close()
{
  const comp = Create_Wired_Timer_Dlg();
  comp.Show_Modal(null);
  assert.strictEqual(comp.dlg.open, true);

  comp.Close();
  assert.strictEqual(comp.dlg.open, false);
}

function Test_On_Click_Ok()
{
  const comp = Create_Wired_Timer_Dlg();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  comp.title_input.value = "Pomodoro";
  comp.description_input.value = "Write code";
  comp.duration_input.value = "1500000";

  const before = Date.now();
  comp.On_Click_Ok();
  const after = Date.now();

  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "ok");
  assert.strictEqual(dispatched[0].detail.title, "Pomodoro");
  assert.strictEqual(dispatched[0].detail.description, "Write code");
  assert.ok(dispatched[0].detail.time >= before + 1500000 && dispatched[0].detail.time <= after + 1500000);
}

function Test_Layout_HTML()
{
  const comp = new DeTimerDlg();
  const html = comp.Layout_HTML();

  assert.ok(html.includes('cid="title_input"'));
  assert.ok(html.includes('cid="description_input"'));
  assert.ok(html.includes('<de-input-period cid="duration_input"></de-input-period>'));
  assert.ok(html.includes('cid="ok_btn"'));
  assert.ok(html.includes('cid="clr_btn"'));
  assert.ok(html.includes('cid="cancel_btn"'));
}
