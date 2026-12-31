import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeInputRepeat from "../../public/component/de-input-repeat/index.js";

test("DeInputRepeat.Default_Value()", Test_Default_Value);
test("DeInputRepeat.Normalize_Value()", Test_Normalize_Value);
test("DeInputRepeat.Format_Display()", Test_Format_Display);
test("DeInputRepeat.constructor()", Test_Constructor);
test("DeInputRepeat.value", Test_Value);
test("DeInputRepeat.date", Test_Date);
test("DeInputRepeat.Open_Dialog()", Test_Open_Dialog);
test("DeInputRepeat.On_Click_Ok()", Test_On_Click_Ok);
test("DeInputRepeat.On_Click_Cancel()", Test_On_Click_Cancel);
test("DeInputRepeat.On_Click_Reset()", Test_On_Click_Reset);
test("DeInputRepeat.On_Dialog_Cancel()", Test_On_Dialog_Cancel);
test("DeInputRepeat.On_Repeat_Scale_Change()", Test_On_Repeat_Scale_Change);
test("DeInputRepeat.On_Reset()", Test_On_Reset);

/**
 * Wires lightweight mock DOM controls onto a `DeInputRepeat` instance so dialog
 * and property behaviors can be verified cleanly under Node without a browser.
 *
 * @returns {DeInputRepeat} Configured component instance with mock controls.
 */
function Create_Wired_Repeat()
{
  const comp = new DeInputRepeat();
  comp.rendered = true;
  comp.display_input = { value: "Does not repeat", title: "" };
  comp.repeat_every = { value: "0", focused: false, focus() { this.focused = true; } };
  comp.repeat_scale = { value: "SCALE_DAY" };
  comp.repeat_weekdays = { hidden: true };
  comp.repeat_month = { hidden: true, value: "MONTH_DAY" };
  comp.month_day = { innerText: "" };
  comp.position = { innerText: "" };
  comp.day_name = { innerText: "" };

  const days =
  [
    ["monday", "WEEKDAYS_MONDAY"],
    ["tuesday", "WEEKDAYS_TUESDAY"],
    ["wednesday", "WEEKDAYS_WEDNESDAY"],
    ["thursday", "WEEKDAYS_THURSDAY"],
    ["friday", "WEEKDAYS_FRIDAY"],
    ["saturday", "WEEKDAYS_SATURDAY"],
    ["sunday", "WEEKDAYS_SUNDAY"]
  ];
  for (const [key, val] of days)
  {
    comp[key] = { value: val, checked: false };
  }

  comp.dlg =
  {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; }
  };

  return comp;
}

function Test_Default_Value()
{
  const def = DeInputRepeat.Default_Value();
  assert.deepStrictEqual(def, {
    rate: 0,
    scale: "SCALE_DAY",
    weekdays: null,
    month: null
  });
}

function Test_Normalize_Value()
{
  assert.deepStrictEqual(DeInputRepeat.Normalize_Value(null), DeInputRepeat.Default_Value());

  const weekly = DeInputRepeat.Normalize_Value({
    rate: "2",
    scale: "SCALE_WEEK",
    weekdays: "WEEKDAYS_FRIDAY, WEEKDAYS_MONDAY, INVALID"
  });
  assert.deepStrictEqual(weekly, {
    rate: 2,
    scale: "SCALE_WEEK",
    weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_FRIDAY"],
    month: null
  });

  const monthly = DeInputRepeat.Normalize_Value({
    rate: 1,
    scale: "SCALE_MONTH",
    month: "MONTH_WEEK"
  });
  assert.deepStrictEqual(monthly, {
    rate: 1,
    scale: "SCALE_MONTH",
    weekdays: null,
    month: "MONTH_WEEK"
  });

  const negative = DeInputRepeat.Normalize_Value({ rate: -5, scale: "INVALID" });
  assert.deepStrictEqual(negative, {
    rate: 0,
    scale: "SCALE_DAY",
    weekdays: null,
    month: null
  });
}

function Test_Format_Display()
{
  assert.strictEqual(DeInputRepeat.Format_Display(null), "Does not repeat");
  assert.strictEqual(DeInputRepeat.Format_Display({ rate: 0, scale: "SCALE_WEEK" }), "Does not repeat");
  assert.strictEqual(DeInputRepeat.Format_Display({ rate: 1, scale: "SCALE_DAY" }), "Repeats every day");
  assert.strictEqual(DeInputRepeat.Format_Display({ rate: 3, scale: "SCALE_DAY" }), "Repeats every 3 days");
  assert.strictEqual(
    DeInputRepeat.Format_Display({ rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_THURSDAY"] }),
    "Repeats every week on Thursday"
  );
  assert.strictEqual(
    DeInputRepeat.Format_Display({ rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_FRIDAY", "WEEKDAYS_MONDAY"] }),
    "Repeats every week on Monday and Friday"
  );
  assert.strictEqual(
    DeInputRepeat.Format_Display({
      rate: 2,
      scale: "SCALE_WEEK",
      weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_WEDNESDAY", "WEEKDAYS_FRIDAY"]
    }),
    "Repeats every 2 weeks on Mon, Wed, Fri"
  );
  assert.strictEqual(
    DeInputRepeat.Format_Display({
      rate: 1,
      scale: "SCALE_WEEK",
      weekdays: [
        "WEEKDAYS_MONDAY", "WEEKDAYS_TUESDAY", "WEEKDAYS_WEDNESDAY",
        "WEEKDAYS_THURSDAY", "WEEKDAYS_FRIDAY", "WEEKDAYS_SATURDAY", "WEEKDAYS_SUNDAY"
      ]
    }),
    "Repeats every week on every day"
  );
  assert.strictEqual(DeInputRepeat.Format_Display({ rate: 1, scale: "SCALE_MONTH" }), "Repeats every month");
  assert.strictEqual(DeInputRepeat.Format_Display({ rate: 2, scale: "SCALE_YEAR" }), "Repeats every 2 years");
}

function Test_Constructor()
{
  const comp = new DeInputRepeat();
  assert.strictEqual(DeInputRepeat.tname, "de-input-repeat");
  assert.strictEqual(comp.rendered, false);
  assert.strictEqual(comp.start_date, null);
  assert.strictEqual(comp.weekdays_touched, false);
  assert.deepStrictEqual(comp.value, DeInputRepeat.Default_Value());
}

function Test_Value()
{
  const comp = Create_Wired_Repeat();

  comp.value = { rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_THURSDAY"] };
  assert.strictEqual(comp.display_input.value, "Repeats every week on Thursday");
  assert.strictEqual(comp.thursday.checked, true);
  assert.strictEqual(comp.repeat_weekdays.hidden, false);
  assert.deepStrictEqual(comp.value, {
    rate: 1,
    scale: "SCALE_WEEK",
    weekdays: ["WEEKDAYS_THURSDAY"],
    month: null
  });

  // Setting null resets display and controls
  comp.value = null;
  assert.strictEqual(comp.display_input.value, "Does not repeat");
  assert.strictEqual(comp.thursday.checked, false);
  assert.strictEqual(comp.repeat_weekdays.hidden, true);
  assert.deepStrictEqual(comp.value, DeInputRepeat.Default_Value());
}

function Test_Date()
{
  const comp = Create_Wired_Repeat();

  // 2026-12-31 is a Thursday (5th Thursday of December)
  comp.value = { rate: 1, scale: "SCALE_WEEK", weekdays: null };
  comp.weekdays_touched = false;
  comp.date = new Date(2026, 11, 31, 9, 0, 0).getTime();

  assert.strictEqual(comp.month_day.innerText, 31);
  assert.strictEqual(comp.position.innerText, "fifth");
  assert.strictEqual(comp.day_name.innerText, "Thursday");
  assert.strictEqual(comp.thursday.checked, true);
  assert.strictEqual(comp.display_input.value, "Repeats every week on Thursday");
}

function Test_Open_Dialog()
{
  const comp = Create_Wired_Repeat();
  comp.value = { rate: 2, scale: "SCALE_DAY" };

  // Dirty draft value should be overwritten with committed value upon opening
  comp.repeat_every.value = "9";
  comp.Open_Dialog();

  assert.strictEqual(comp.dlg.open, true);
  assert.strictEqual(comp.repeat_every.value, 2);
  assert.strictEqual(comp.repeat_every.focused, true);
}

function Test_On_Click_Ok()
{
  const comp = Create_Wired_Repeat();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push(evt.type); };

  comp.Open_Dialog();
  comp.repeat_every.value = "1";
  comp.repeat_scale.value = "SCALE_WEEK";
  comp.Clear_Weekdays();
  comp.monday.checked = true;
  comp.friday.checked = true;

  comp.On_Click_Ok();

  assert.strictEqual(comp.dlg.open, false);
  assert.strictEqual(comp.display_input.value, "Repeats every week on Monday and Friday");
  assert.deepStrictEqual(comp.value, {
    rate: 1,
    scale: "SCALE_WEEK",
    weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_FRIDAY"],
    month: null
  });
  assert.deepStrictEqual(dispatched, ["change"]);
}

function Test_On_Click_Cancel()
{
  const comp = Create_Wired_Repeat();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push(evt.type); };

  comp.value = { rate: 1, scale: "SCALE_DAY" };
  comp.Open_Dialog();

  // Mutate draft controls, then cancel
  comp.repeat_every.value = "4";
  comp.repeat_scale.value = "SCALE_YEAR";
  comp.On_Click_Cancel();

  assert.strictEqual(comp.dlg.open, false);
  assert.strictEqual(comp.display_input.value, "Repeats every day");
  assert.deepStrictEqual(comp.value, {
    rate: 1,
    scale: "SCALE_DAY",
    weekdays: null,
    month: null
  });
  assert.strictEqual(comp.repeat_every.value, 1);
  assert.strictEqual(comp.repeat_scale.value, "SCALE_DAY");
  assert.strictEqual(dispatched.length, 0);
}

function Test_On_Click_Reset()
{
  const comp = Create_Wired_Repeat();
  comp.value = { rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_TUESDAY"] };
  comp.Open_Dialog();

  comp.On_Click_Reset();

  // Dialog remains open with cleared draft controls until user clicks OK or Cancel
  assert.strictEqual(comp.dlg.open, true);
  assert.strictEqual(comp.repeat_every.value, 0);
  assert.strictEqual(comp.repeat_scale.value, "SCALE_DAY");
  assert.strictEqual(comp.tuesday.checked, false);
  assert.strictEqual(comp.repeat_weekdays.hidden, true);
}

function Test_On_Dialog_Cancel()
{
  const comp = Create_Wired_Repeat();
  comp.value = { rate: 3, scale: "SCALE_MONTH" };
  comp.Open_Dialog();
  comp.repeat_every.value = "7";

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
  assert.strictEqual(comp.repeat_every.value, 3);
}

function Test_On_Repeat_Scale_Change()
{
  const comp = Create_Wired_Repeat();
  comp.date = new Date(2026, 11, 31, 9, 0, 0).getTime();

  // Interactive scale change while rate is 0 promotes rate to 1 and reveals weekly checkboxes
  comp.repeat_every.value = "0";
  comp.repeat_scale.value = "SCALE_WEEK";
  comp.On_Repeat_Scale_Change({ type: "change" });

  assert.strictEqual(comp.repeat_every.value, 1);
  assert.strictEqual(comp.repeat_weekdays.hidden, false);
  assert.strictEqual(comp.thursday.checked, true);
}

function Test_On_Reset()
{
  const comp = Create_Wired_Repeat();
  comp.value = { rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_MONDAY"] };

  comp.On_Reset();

  assert.strictEqual(comp.display_input.value, "Does not repeat");
  assert.strictEqual(comp.monday.checked, false);
  assert.strictEqual(comp.repeat_weekdays.hidden, true);
  assert.deepStrictEqual(comp.value, DeInputRepeat.Default_Value());
}
