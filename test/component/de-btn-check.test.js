import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeBtnCheck from "../../public/component/de-btn-check/index.js";

test("DeBtnCheck.constructor()", Test_Constructor);
test("DeBtnCheck.connectedCallback()", Test_Connected_Callback);
test("DeBtnCheck.checked", Test_Checked);
test("DeBtnCheck.value", Test_Value);
test("DeBtnCheck.disabled", Test_Disabled);
test("DeBtnCheck.label", Test_Label);
test("DeBtnCheck.show_label", Test_Show_Label);
test("DeBtnCheck.close_menu", Test_Close_Menu);
test("DeBtnCheck.Toggle()", Test_Toggle);
test("DeBtnCheck.Update_Display()", Test_Update_Display);
test("DeBtnCheck.attributeChangedCallback()", Test_Attribute_Changed_Callback);
test("DeBtnCheck.On_Click_Btn()", Test_On_Click_Btn);
test("DeBtnCheck.Layout_HTML()", Test_Layout_HTML);

/**
 * Wires lightweight mock DOM elements and attribute helpers onto a `DeBtnCheck` instance.
 *
 * @param {Object<string, string>} [attrs={}] - Initial host attributes.
 * @returns {DeBtnCheck} Configured component instance.
 */
function Create_Wired_Btn_Check(attrs = {})
{
  const attr_map = new Map(Object.entries(attrs));
  const class_set = new Set();
  const btn_attrs = new Map();

  const comp = new DeBtnCheck();
  comp.rendered = true;
  comp.getAttribute = (name) => (attr_map.has(name) ? attr_map.get(name) : null);
  comp.hasAttribute = (name) => attr_map.has(name);
  comp.classList =
  {
    toggle(name, force)
    {
      if (force) class_set.add(name);
      else class_set.delete(name);
    },
    contains(name) { return class_set.has(name); }
  };
  const btn_classes = new Set(["check-btn", "img"]);
  comp.btn_elem =
  {
    title: "",
    disabled: false,
    classList:
    {
      toggle(name, force)
      {
        if (force) btn_classes.add(name);
        else btn_classes.delete(name);
      },
      contains(name) { return btn_classes.has(name); }
    },
    setAttribute(name, val) { btn_attrs.set(name, val); },
    getAttribute(name) { return btn_attrs.get(name); }
  };
  comp.label_elem = { textContent: "", hidden: true };
  comp.img_elem = { src: "", alt: "" };

  comp.Update_Display();
  return comp;
}

function Test_Constructor()
{
  const comp = new DeBtnCheck();
  assert.strictEqual(DeBtnCheck.tname, "de-btn-check");
  assert.strictEqual(comp.rendered, false);
  assert.strictEqual(comp.checked, false);
  assert.strictEqual(comp.value, false);
  assert.strictEqual(comp.disabled, false);

  // Pre-render pending value
  comp.checked = true;
  assert.strictEqual(comp.checked, true);
  assert.strictEqual(comp.has_pending_value, true);
}

function Test_Connected_Callback()
{
  const comp = Create_Wired_Btn_Check();
  let render_calls = 0;
  let update_calls = 0;
  comp.Render = () => { render_calls += 1; comp.rendered = true; };
  comp.Update_Display = () => { update_calls += 1; };

  // Already rendered (e.g. moved into compact de-toolbar-menu popover) — refreshes display without re-rendering
  comp.connectedCallback();
  assert.strictEqual(render_calls, 0);
  assert.strictEqual(update_calls, 1);

  // Unrendered instance renders once on connect
  comp.rendered = false;
  comp.connectedCallback();
  assert.strictEqual(render_calls, 1);
  comp.connectedCallback();
  assert.strictEqual(render_calls, 1);
  assert.strictEqual(update_calls, 2);
}

function Test_Checked()
{
  const comp = Create_Wired_Btn_Check();

  comp.checked = true;
  assert.strictEqual(comp.checked, true);
  assert.strictEqual(comp.classList.contains("checked"), true);
  assert.strictEqual(comp.btn_elem.getAttribute("aria-pressed"), "true");
  assert.strictEqual(comp.btn_elem.title, "Mark incomplete");
  assert.strictEqual(comp.img_elem.src, "/images/checkbox-checked.svg");
  assert.strictEqual(comp.img_elem.alt, "Mark incomplete");

  comp.checked = false;
  assert.strictEqual(comp.checked, false);
  assert.strictEqual(comp.classList.contains("checked"), false);
  assert.strictEqual(comp.btn_elem.getAttribute("aria-pressed"), "false");
  assert.strictEqual(comp.btn_elem.title, "Complete");
  assert.strictEqual(comp.img_elem.src, "/images/checkbox-unchecked.svg");
}

function Test_Value()
{
  const comp = Create_Wired_Btn_Check();

  comp.value = true;
  assert.strictEqual(comp.value, true);
  assert.strictEqual(comp.checked, true);

  comp.value = 0;
  assert.strictEqual(comp.value, false);
  assert.strictEqual(comp.checked, false);
}

function Test_Disabled()
{
  const comp = Create_Wired_Btn_Check();

  comp.disabled = true;
  assert.strictEqual(comp.disabled, true);
  assert.strictEqual(comp.btn_elem.disabled, true);
  assert.strictEqual(comp.classList.contains("disabled"), true);

  comp.disabled = false;
  assert.strictEqual(comp.disabled, false);
  assert.strictEqual(comp.btn_elem.disabled, false);
  assert.strictEqual(comp.classList.contains("disabled"), false);
}

function Test_Label()
{
  const comp = Create_Wired_Btn_Check();
  assert.strictEqual(comp.label, "");
  assert.strictEqual(comp.label_elem.hidden, true);
  assert.strictEqual(comp.btn_elem.classList.contains("has-label"), false);
  assert.strictEqual(comp.btn_elem.classList.contains("img"), true);

  comp.label = "Sound";
  assert.strictEqual(comp.label, "Sound");
  assert.strictEqual(comp.label_elem.textContent, "Sound");
  assert.strictEqual(comp.label_elem.hidden, false);
  assert.strictEqual(comp.btn_elem.classList.contains("has-label"), true);
  assert.strictEqual(comp.btn_elem.classList.contains("img"), false);

  comp.label = "";
  assert.strictEqual(comp.label_elem.hidden, true);
  assert.strictEqual(comp.btn_elem.classList.contains("has-label"), false);
  assert.strictEqual(comp.btn_elem.classList.contains("img"), true);

  // Attribute-driven label
  const from_attr = Create_Wired_Btn_Check({ label: "Sound" });
  assert.strictEqual(from_attr.label, "Sound");
  assert.strictEqual(from_attr.label_elem.textContent, "Sound");
  assert.strictEqual(from_attr.label_elem.hidden, false);
}

function Test_Show_Label()
{
  const comp = Create_Wired_Btn_Check({
    "label-unchecked": "Pause",
    "label-checked": "Resume",
    "src-unchecked": "/images/pause.svg",
    "src-checked": "/images/play.svg"
  });
  assert.strictEqual(comp.show_label, false);
  assert.strictEqual(comp.label_elem.hidden, true);

  comp.show_label = true;
  assert.strictEqual(comp.show_label, true);
  assert.strictEqual(comp.label_elem.hidden, false);
  assert.strictEqual(comp.label_elem.textContent, "Pause");
  assert.strictEqual(comp.img_elem.alt, "");

  comp.checked = true;
  assert.strictEqual(comp.label_elem.textContent, "Resume");
  assert.strictEqual(comp.btn_elem.title, "Resume");

  // Static label still takes precedence over dynamic state label
  comp.label = "Custom";
  assert.strictEqual(comp.label_elem.textContent, "Custom");

  // Inside compact de-toolbar-menu popover, state label displays automatically without show-label
  const compact_item = Create_Wired_Btn_Check({
    "label-unchecked": "Pause",
    "label-checked": "Resume"
  });
  compact_item.closest = (sel) => (sel === "de-toolbar-menu[compact] dialog[popover]" ? {} : null);
  compact_item.Update_Display();
  assert.strictEqual(compact_item.label_elem.hidden, false);
  assert.strictEqual(compact_item.label_elem.textContent, "Pause");

  // Pinned outside the popover on a compact toolbar bar stays icon-only by default
  const pinned_item = Create_Wired_Btn_Check({
    "label-unchecked": "Pause",
    "label-checked": "Resume"
  });
  pinned_item.closest = (sel) => (sel === "de-toolbar-menu[compact]" ? {} : null);
  pinned_item.Update_Display();
  assert.strictEqual(pinned_item.label_elem.hidden, true);
  assert.strictEqual(pinned_item.label_elem.textContent, "");
}

function Test_Close_Menu()
{
  let closed = 0;
  const parent_menu =
  {
    event_data: { id: "ev-1" },
    Close() { closed += 1; }
  };

  const comp = Create_Wired_Btn_Check({ "event-id": "stop" });
  comp.closest = (sel) => (sel === "de-toolbar-menu" ? parent_menu : null);
  comp.dispatchEvent = () => {};

  // Default: popover stays open
  assert.strictEqual(comp.close_menu, false);
  comp.On_Click_Btn();
  assert.strictEqual(closed, 0);

  // With close_menu enabled: popover closes on click
  comp.close_menu = true;
  assert.strictEqual(comp.close_menu, true);
  comp.On_Click_Btn();
  assert.strictEqual(closed, 1);
}

function Test_Toggle()
{
  const comp = Create_Wired_Btn_Check();

  assert.strictEqual(comp.Toggle(), true);
  assert.strictEqual(comp.checked, true);

  assert.strictEqual(comp.Toggle(), false);
  assert.strictEqual(comp.checked, false);
}

function Test_Update_Display()
{
  const comp = Create_Wired_Btn_Check({
    "label-unchecked": "Select item",
    "label-checked": "Deselect item",
    "src-unchecked": "/custom/off.svg",
    "src-checked": "/custom/on.svg"
  });

  assert.strictEqual(comp.btn_elem.title, "Select item");
  assert.strictEqual(comp.img_elem.src, "/custom/off.svg");
  assert.strictEqual(comp.img_elem.alt, "Select item");

  comp.checked = true;
  assert.strictEqual(comp.btn_elem.title, "Deselect item");
  assert.strictEqual(comp.img_elem.src, "/custom/on.svg");
  assert.strictEqual(comp.img_elem.alt, "Deselect item");
}

function Test_Attribute_Changed_Callback()
{
  const comp = Create_Wired_Btn_Check();

  comp.attributeChangedCallback("checked", null, "");
  assert.strictEqual(comp.checked, true);

  comp.attributeChangedCallback("checked", "", null);
  assert.strictEqual(comp.checked, false);

  comp.attributeChangedCallback("disabled", null, "");
  assert.strictEqual(comp.disabled, true);

  comp.attributeChangedCallback("disabled", "", "false");
  assert.strictEqual(comp.disabled, false);

  comp.attributeChangedCallback("show-label", null, "");
  assert.strictEqual(comp.show_label, true);

  comp.attributeChangedCallback("show-label", "", null);
  assert.strictEqual(comp.show_label, false);

  comp.attributeChangedCallback("close-menu", null, "");
  assert.strictEqual(comp.close_menu, true);

  comp.attributeChangedCallback("close-menu", "", "false");
  assert.strictEqual(comp.close_menu, false);
}

function Test_On_Click_Btn()
{
  const comp = Create_Wired_Btn_Check();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  let stopped = false;
  comp.On_Click_Btn({ stopPropagation() { stopped = true; } });

  assert.strictEqual(stopped, true);
  assert.strictEqual(comp.checked, true);
  assert.strictEqual(dispatched.length, 1);
  assert.strictEqual(dispatched[0].type, "change");
  assert.deepStrictEqual(dispatched[0].detail, { checked: true, value: true });

  // Disabled button ignores clicks
  comp.disabled = true;
  comp.On_Click_Btn();
  assert.strictEqual(comp.checked, true);
  assert.strictEqual(dispatched.length, 1);

  // Inside a compact de-toolbar-menu with event-id: dispatches both change and event-id,
  // propagates parent event_data, and keeps the parent popover open
  let closed = 0;
  const parent_menu =
  {
    event_data: { source: "toolbar", id: 55 },
    Close() { closed += 1; }
  };
  const menu_check = Create_Wired_Btn_Check({ "event-id": "sound", label: "Sound" });
  menu_check.closest = (sel) => (sel === "de-toolbar-menu" ? parent_menu : null);

  const menu_events = [];
  menu_check.dispatchEvent = (evt) => { menu_events.push({ type: evt.type, detail: evt.detail, bubbles: evt.bubbles }); };

  menu_check.On_Click_Btn();
  assert.strictEqual(closed, 0, "Compact toolbar popover stays open on check button click");
  assert.strictEqual(menu_events.length, 2);
  assert.strictEqual(menu_events[0].type, "change");
  assert.deepStrictEqual(menu_events[0].detail, { checked: true, value: true });
  assert.strictEqual(menu_events[1].type, "sound");
  assert.deepStrictEqual(menu_events[1].detail, {
    checked: true,
    value: true,
    data: { source: "toolbar", id: 55 }
  });
  assert.strictEqual(menu_events[1].bubbles, true);

  // event-id="change" does not dispatch duplicate change events
  const dup_check = Create_Wired_Btn_Check({ "event-id": "change" });
  const dup_events = [];
  dup_check.dispatchEvent = (evt) => { dup_events.push(evt.type); };
  dup_check.On_Click_Btn();
  assert.deepStrictEqual(dup_events, ["change"]);
}

function Test_Layout_HTML()
{
  const comp = new DeBtnCheck();
  const html = comp.Layout_HTML();

  assert.ok(html.includes('cid="btn_elem"'));
  assert.ok(html.includes('cid="label_elem"'));
  assert.ok(html.includes('cid="img_elem"'));
  assert.ok(html.indexOf('cid="label_elem"') < html.indexOf('cid="img_elem"'));
  assert.ok(html.includes('/images/checkbox-unchecked.svg'));
  assert.ok(html.includes('aria-pressed="false"'));
}
