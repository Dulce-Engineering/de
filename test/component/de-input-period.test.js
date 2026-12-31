import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeInputPeriod from "../../public/component/de-input-period/index.js";

test("DeInputPeriod.Default_Parts()", Test_Default_Parts);
test("DeInputPeriod.Normalize_Unit()", Test_Normalize_Unit);
test("DeInputPeriod.Parts_To_Millis()", Test_Parts_To_Millis);
test("DeInputPeriod.Decompose_Millis()", Test_Decompose_Millis);
test("DeInputPeriod.Normalize_Parts()", Test_Normalize_Parts);
test("DeInputPeriod.Format_Display()", Test_Format_Display);
test("DeInputPeriod.constructor()", Test_Constructor);
test("DeInputPeriod.value", Test_Value);
test("DeInputPeriod.Open_Dialog()", Test_Open_Dialog);
test("DeInputPeriod.On_Click_Ok()", Test_On_Click_Ok);
test("DeInputPeriod.On_Click_Cancel()", Test_On_Click_Cancel);
test("DeInputPeriod.On_Click_Reset()", Test_On_Click_Reset);
test("DeInputPeriod.On_Dialog_Cancel()", Test_On_Dialog_Cancel);
test("DeInputPeriod.On_Reset()", Test_On_Reset);
test("DeInputPeriod.Layout_HTML()", Test_Layout_HTML);

/**
 * Creates a lightweight mock `<de-input-int>` stand-in for testing `DeInputPeriod`.
 *
 * @returns {Object} Mock integer input control with `.value` and `.input_elem.focus()`.
 */
function Make_Mock_Int()
{
  const ctrl =
  {
    value: null,
    input_elem:
    {
      focused: false,
      focus() { this.focused = true; }
    }
  };
  return ctrl;
}

/**
 * Wires mock display, dialog, and four `<de-input-int>` controls onto a `DeInputPeriod` instance.
 *
 * @returns {DeInputPeriod} Configured component instance.
 */
function Create_Wired_Period()
{
  const comp = new DeInputPeriod();
  comp.rendered = true;
  comp.display_input = { value: "No period", title: "" };
  comp.days_elem = Make_Mock_Int();
  comp.hours_elem = Make_Mock_Int();
  comp.mins_elem = Make_Mock_Int();
  comp.secs_elem = Make_Mock_Int();
  comp.dlg =
  {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; }
  };

  return comp;
}

function Test_Default_Parts()
{
  assert.deepStrictEqual(DeInputPeriod.Default_Parts(), {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });
}

function Test_Normalize_Unit()
{
  assert.strictEqual(DeInputPeriod.Normalize_Unit(null), 0);
  assert.strictEqual(DeInputPeriod.Normalize_Unit(""), 0);
  assert.strictEqual(DeInputPeriod.Normalize_Unit(-3), 0);
  assert.strictEqual(DeInputPeriod.Normalize_Unit(2.5), 0);
  assert.strictEqual(DeInputPeriod.Normalize_Unit("15"), 15);
  assert.strictEqual(DeInputPeriod.Normalize_Unit(4), 4);
}

function Test_Parts_To_Millis()
{
  assert.strictEqual(DeInputPeriod.Parts_To_Millis(null), 0);
  assert.strictEqual(DeInputPeriod.Parts_To_Millis({ minutes: 25 }), 25 * 60 * 1000);
  assert.strictEqual(
    DeInputPeriod.Parts_To_Millis({ days: 1, hours: 2, minutes: 3, seconds: 4 }),
    86400000 + 7200000 + 180000 + 4000
  );
}

function Test_Decompose_Millis()
{
  assert.deepStrictEqual(DeInputPeriod.Decompose_Millis(0), DeInputPeriod.Default_Parts());
  assert.deepStrictEqual(DeInputPeriod.Decompose_Millis(null), DeInputPeriod.Default_Parts());
  assert.deepStrictEqual(
    DeInputPeriod.Decompose_Millis(86400000 + 7200000 + 180000 + 4000),
    { days: 1, hours: 2, minutes: 3, seconds: 4 }
  );
}

function Test_Normalize_Parts()
{
  assert.deepStrictEqual(DeInputPeriod.Normalize_Parts(null), DeInputPeriod.Default_Parts());
  assert.deepStrictEqual(DeInputPeriod.Normalize_Parts("5400000"), {
    days: 0,
    hours: 1,
    minutes: 30,
    seconds: 0
  });
  assert.deepStrictEqual(DeInputPeriod.Normalize_Parts({ minutes: 90 }), {
    days: 0,
    hours: 0,
    minutes: 90,
    seconds: 0
  });
}

function Test_Format_Display()
{
  assert.strictEqual(DeInputPeriod.Format_Display(null), "No period");
  assert.strictEqual(DeInputPeriod.Format_Display(DeInputPeriod.Default_Parts()), "No period");
  assert.strictEqual(DeInputPeriod.Format_Display({ minutes: 25 }), "25 minutes");
  assert.strictEqual(DeInputPeriod.Format_Display({ hours: 1, minutes: 30 }), "1 hour, 30 minutes");
  assert.strictEqual(DeInputPeriod.Format_Display({ days: 1, seconds: 1 }), "1 day, 1 second");
  assert.strictEqual(
    DeInputPeriod.Format_Display({ days: 2, hours: 4, minutes: 15, seconds: 10 }),
    "2 days, 4 hours, 15 minutes, 10 seconds"
  );
}

function Test_Constructor()
{
  const comp = new DeInputPeriod();
  assert.strictEqual(DeInputPeriod.tname, "de-input-period");
  assert.strictEqual(comp.rendered, false);
  assert.strictEqual(comp.value, "");
  assert.deepStrictEqual(comp.parts, DeInputPeriod.Default_Parts());

  // Pre-render pending value
  comp.value = 1500000;
  assert.strictEqual(comp.value, "1500000");
  assert.deepStrictEqual(comp.parts, { days: 0, hours: 0, minutes: 25, seconds: 0 });
}

function Test_Value()
{
  const comp = Create_Wired_Period();

  assert.strictEqual(comp.value, "");
  assert.strictEqual(comp.display_input.value, "No period");

  comp.value = { days: 0, hours: 1, minutes: 30, seconds: 0 };
  assert.strictEqual(comp.value, "5400000");
  assert.strictEqual(comp.display_input.value, "1 hour, 30 minutes");
  assert.strictEqual(comp.days_elem.value, null);
  assert.strictEqual(comp.hours_elem.value, 1);
  assert.strictEqual(comp.mins_elem.value, 30);
  assert.strictEqual(comp.secs_elem.value, null);

  comp.value = null;
  assert.strictEqual(comp.value, "");
  assert.strictEqual(comp.display_input.value, "No period");
  assert.strictEqual(comp.hours_elem.value, null);
  assert.strictEqual(comp.mins_elem.value, null);
}

function Test_Open_Dialog()
{
  const comp = Create_Wired_Period();
  comp.value = { minutes: 15 };

  // Dirty draft value should be overwritten with committed value on open
  comp.mins_elem.value = 50;
  comp.Open_Dialog();

  assert.strictEqual(comp.dlg.open, true);
  assert.strictEqual(comp.mins_elem.value, 15);
  assert.strictEqual(comp.days_elem.input_elem.focused, true);
}

function Test_On_Click_Ok()
{
  const comp = Create_Wired_Period();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push(evt.type); };

  comp.Open_Dialog();
  comp.hours_elem.value = 2;
  comp.mins_elem.value = 15;
  comp.On_Click_Ok();

  assert.strictEqual(comp.dlg.open, false);
  assert.strictEqual(comp.value, String(2 * 3600000 + 15 * 60000));
  assert.strictEqual(comp.display_input.value, "2 hours, 15 minutes");
  assert.deepStrictEqual(dispatched, ["input", "change"]);
}

function Test_On_Click_Cancel()
{
  const comp = Create_Wired_Period();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push(evt.type); };

  comp.value = { minutes: 25 };
  comp.Open_Dialog();

  // Mutate draft controls, then cancel
  comp.hours_elem.value = 3;
  comp.mins_elem.value = 40;
  comp.On_Click_Cancel();

  assert.strictEqual(comp.dlg.open, false);
  assert.strictEqual(comp.value, "1500000");
  assert.strictEqual(comp.display_input.value, "25 minutes");
  assert.strictEqual(comp.hours_elem.value, null);
  assert.strictEqual(comp.mins_elem.value, 25);
  assert.strictEqual(dispatched.length, 0);
}

function Test_On_Click_Reset()
{
  const comp = Create_Wired_Period();
  comp.value = { days: 1, hours: 2, minutes: 3, seconds: 4 };
  comp.Open_Dialog();

  comp.On_Click_Reset();

  // Dialog remains open with cleared draft controls until user clicks OK or Cancel
  assert.strictEqual(comp.dlg.open, true);
  assert.strictEqual(comp.days_elem.value, null);
  assert.strictEqual(comp.hours_elem.value, null);
  assert.strictEqual(comp.mins_elem.value, null);
  assert.strictEqual(comp.secs_elem.value, null);
}

function Test_On_Dialog_Cancel()
{
  const comp = Create_Wired_Period();
  comp.value = { minutes: 10 };
  comp.Open_Dialog();
  comp.mins_elem.value = 45;

  let prevented = false;
  let stopped = false;
  const fake_event =
  {
    preventDefault() { prevented = true; },
    stopPropagation() { stopped = true; }
  };

  comp.On_Dialog_Cancel(fake_event);

  assert.strictEqual(prevented, true);
  assert.strictEqual(stopped, true);
  assert.strictEqual(comp.dlg.open, false);
  assert.strictEqual(comp.mins_elem.value, 10);
}

function Test_On_Reset()
{
  const comp = Create_Wired_Period();
  comp.value = { hours: 1, minutes: 30 };

  comp.On_Reset();

  assert.strictEqual(comp.value, "");
  assert.strictEqual(comp.display_input.value, "No period");
  assert.strictEqual(comp.hours_elem.value, null);
  assert.strictEqual(comp.mins_elem.value, null);
}

function Test_Layout_HTML()
{
  const comp = new DeInputPeriod();
  const html = comp.Layout_HTML();

  assert.ok(html.includes('cid="display_input"'));
  assert.ok(html.includes('readonly'));
  assert.ok(html.includes('cid="open_btn"'));
  assert.ok(html.includes('cid="dlg"'));
  assert.ok(html.includes('<de-input-int cid="days_elem"'));
  assert.ok(html.includes('<de-input-int cid="hours_elem"'));
  assert.ok(html.includes('<de-input-int cid="mins_elem"'));
  assert.ok(html.includes('<de-input-int cid="secs_elem"'));
  assert.ok(html.includes('cid="ok_btn"'));
  assert.ok(html.includes('cid="reset_btn"'));
  assert.ok(html.includes('cid="cancel_btn"'));
}
