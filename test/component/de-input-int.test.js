import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeInputInt from "../../public/component/de-input-int/index.js";

test("DeInputInt.Normalize_Value()", Test_Normalize_Value);
test("DeInputInt.constructor()", Test_Constructor);
test("DeInputInt.value", Test_Value);
test("DeInputInt.Add()", Test_Add);
test("DeInputInt.Reset()", Test_Reset);
test("DeInputInt.Clear()", Test_Clear);
test("DeInputInt.On_Keydown_Input()", Test_On_Keydown_Input);
test("DeInputInt.On_Input()", Test_On_Input);
test("DeInputInt.On_Change()", Test_On_Change);
test("DeInputInt.On_Click_Add()", Test_On_Click_Add);
test("DeInputInt.On_Click_Reset()", Test_On_Click_Reset);
test("DeInputInt.On_Form_Reset()", Test_On_Form_Reset);
test("DeInputInt.Layout_HTML()", Test_Layout_HTML);

/**
 * Wires lightweight mock input and attribute helpers onto a `DeInputInt` instance
 * for isolated Node unit tests.
 *
 * @param {Object<string, string>} [attrs={}] - Initial host attributes (`value`, `placeholder`, `max`).
 * @returns {DeInputInt} Configured component instance.
 */
function Create_Wired_Int(attrs = {})
{
  const attr_map = new Map(Object.entries(attrs));
  const comp = new DeInputInt();
  comp.rendered = true;
  comp.getAttribute = (name) => (attr_map.has(name) ? attr_map.get(name) : null);
  comp.input_elem =
  {
    value: "",
    placeholder: "",
    max: "",
    removeAttribute(name) { this[name] = ""; }
  };

  if (attr_map.has("value"))
  {
    comp.value = attr_map.get("value");
  }
  comp.Sync_Attributes();

  return comp;
}

function Test_Normalize_Value()
{
  assert.strictEqual(DeInputInt.Normalize_Value(null), null);
  assert.strictEqual(DeInputInt.Normalize_Value(undefined), null);
  assert.strictEqual(DeInputInt.Normalize_Value(""), null);
  assert.strictEqual(DeInputInt.Normalize_Value("   "), null);
  assert.strictEqual(DeInputInt.Normalize_Value(0), 0);
  assert.strictEqual(DeInputInt.Normalize_Value("0"), 0);
  assert.strictEqual(DeInputInt.Normalize_Value(42), 42);
  assert.strictEqual(DeInputInt.Normalize_Value(" 15 "), 15);
  assert.strictEqual(DeInputInt.Normalize_Value(-1), null);
  assert.strictEqual(DeInputInt.Normalize_Value(3.5), null);
  assert.strictEqual(DeInputInt.Normalize_Value("abc"), null);
  assert.strictEqual(DeInputInt.Normalize_Value(75, 59), 59);
  assert.strictEqual(DeInputInt.Normalize_Value(25, 59), 25);
}

function Test_Constructor()
{
  const comp = new DeInputInt();
  assert.strictEqual(DeInputInt.tname, "de-input-int");
  assert.strictEqual(comp.rendered, false);
  assert.strictEqual(comp.value, null);

  // Pre-render pending value (including 0 and null)
  comp.value = 12;
  assert.strictEqual(comp.value, 12);
  comp.value = 0;
  assert.strictEqual(comp.value, 0);
  comp.value = null;
  assert.strictEqual(comp.value, null);
}

function Test_Value()
{
  const comp = Create_Wired_Int();

  assert.strictEqual(comp.value, null);
  assert.strictEqual(comp.input_elem.value, "");

  comp.value = 10;
  assert.strictEqual(comp.value, 10);
  assert.strictEqual(comp.input_elem.value, "10");

  comp.value = 0;
  assert.strictEqual(comp.value, 0);
  assert.strictEqual(comp.input_elem.value, "0");

  comp.value = null;
  assert.strictEqual(comp.value, null);
  assert.strictEqual(comp.input_elem.value, "");

  comp.value = -5;
  assert.strictEqual(comp.value, null);
  assert.strictEqual(comp.input_elem.value, "");
}

function Test_Add()
{
  const comp = Create_Wired_Int();

  // From null -> treats null as 0
  assert.strictEqual(comp.Add(1), 1);
  assert.strictEqual(comp.Add(2), 3);
  assert.strictEqual(comp.Add(5), 8);
  assert.strictEqual(comp.Add(10), 18);
  assert.strictEqual(comp.Add(20), 38);
  assert.strictEqual(comp.Add(50), 88);
  assert.strictEqual(comp.input_elem.value, "88");

  // Clamped when max attribute is set
  const capped = Create_Wired_Int({ max: "59" });
  assert.strictEqual(capped.Add(50), 50);
  assert.strictEqual(capped.Add(20), 59);
  assert.strictEqual(capped.value, 59);
}

function Test_Reset()
{
  const comp = Create_Wired_Int();

  // Reset from null sets 0
  assert.strictEqual(comp.Reset(), 0);
  assert.strictEqual(comp.value, 0);
  assert.strictEqual(comp.input_elem.value, "0");

  // Reset from positive integer sets 0
  comp.value = 35;
  assert.strictEqual(comp.Reset(), 0);
  assert.strictEqual(comp.value, 0);
  assert.strictEqual(comp.input_elem.value, "0");
}

function Test_Clear()
{
  const comp = Create_Wired_Int({ value: "20" });
  assert.strictEqual(comp.value, 20);

  assert.strictEqual(comp.Clear(), null);
  assert.strictEqual(comp.value, null);
  assert.strictEqual(comp.input_elem.value, "");
}

function Test_On_Keydown_Input()
{
  const comp = Create_Wired_Int();

  for (const key of ["-", "+", ".", "e", "E"])
  {
    let prevented = false;
    comp.On_Keydown_Input({ key, preventDefault() { prevented = true; } });
    assert.strictEqual(prevented, true);
  }

  let digit_prevented = false;
  comp.On_Keydown_Input({ key: "5", preventDefault() { digit_prevented = true; } });
  assert.strictEqual(digit_prevented, false);
}

function Test_On_Input()
{
  const comp = Create_Wired_Int();

  comp.input_elem.value = "25";
  comp.On_Input();
  assert.strictEqual(comp.value, 25);

  comp.input_elem.value = "";
  comp.On_Input();
  assert.strictEqual(comp.value, null);
}

function Test_On_Change()
{
  const comp = Create_Wired_Int({ max: "59" });

  comp.input_elem.value = "99";
  comp.On_Change();
  assert.strictEqual(comp.value, 59);
  assert.strictEqual(comp.input_elem.value, "59");

  comp.input_elem.value = "-4";
  comp.On_Change();
  assert.strictEqual(comp.value, null);
  assert.strictEqual(comp.input_elem.value, "");
}

function Test_On_Click_Add()
{
  const comp = Create_Wired_Int();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push(evt.type); };

  comp.On_Click_Add({ currentTarget: { dataset: { step: "5" } } });
  assert.strictEqual(comp.value, 5);
  assert.deepStrictEqual(dispatched, ["input", "change"]);

  comp.On_Click_Add({ currentTarget: { dataset: { step: "20" } } });
  assert.strictEqual(comp.value, 25);
  assert.deepStrictEqual(dispatched, ["input", "change", "input", "change"]);
}

function Test_On_Click_Reset()
{
  const comp = Create_Wired_Int();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push(evt.type); };

  // From null -> 0 dispatches events
  comp.On_Click_Reset();
  assert.strictEqual(comp.value, 0);
  assert.deepStrictEqual(dispatched, ["input", "change"]);

  // Already 0 -> no duplicate events
  comp.On_Click_Reset();
  assert.strictEqual(comp.value, 0);
  assert.strictEqual(dispatched.length, 2);

  // From 15 -> 0 dispatches events
  comp.value = 15;
  comp.On_Click_Reset();
  assert.strictEqual(comp.value, 0);
  assert.strictEqual(dispatched.length, 4);
}

function Test_On_Form_Reset()
{
  const comp_empty = Create_Wired_Int();
  comp_empty.value = 14;
  comp_empty.On_Form_Reset();
  assert.strictEqual(comp_empty.value, null);
  assert.strictEqual(comp_empty.input_elem.value, "");

  const comp_initial = Create_Wired_Int({ value: "7" });
  comp_initial.value = 30;
  comp_initial.On_Form_Reset();
  assert.strictEqual(comp_initial.value, 7);
  assert.strictEqual(comp_initial.input_elem.value, "7");
}

function Test_Layout_HTML()
{
  const comp = new DeInputInt();
  const html = comp.Layout_HTML();

  assert.ok(html.includes('cid="input_elem"'));
  assert.ok(html.includes('type="number"'));
  assert.ok(html.includes('cid="add_1_btn"'));
  assert.ok(html.includes('cid="add_2_btn"'));
  assert.ok(html.includes('cid="add_5_btn"'));
  assert.ok(html.includes('cid="add_10_btn"'));
  assert.ok(html.includes('cid="add_20_btn"'));
  assert.ok(html.includes('cid="add_50_btn"'));
  assert.ok(html.includes('cid="reset_btn"'));
}
