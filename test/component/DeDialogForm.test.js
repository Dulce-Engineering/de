import { Mock_Element } from "./dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeDialogForm from "../../public/component/DeDialogForm/index.js";

test("DeDialogForm.constructor()", Test_Constructor);
test("DeDialogForm.connectedCallback()", Test_ConnectedCallback);
test("DeDialogForm.set value()", Test_Set_Value);
test("DeDialogForm.get value()", Test_Get_Value);
test("DeDialogForm.On_KeyDown()", Test_On_KeyDown);
test("DeDialogForm.On_Click_Cancel_Btn()", Test_On_Click_Cancel_Btn);
test("DeDialogForm.On_Click_OK_Btn()", Test_On_Click_OK_Btn);
test("DeDialogForm.Close()", Test_Close);
test("DeDialogForm.Show_Modal()", Test_Show_Modal);
test("DeDialogForm.Show_Async()", Test_Show_Async);
test("DeDialogForm.HTML_Form()", Test_HTML_Form);
test("DeDialogForm.Render()", Test_Render);

function Make_Form_With_Fields()
{
  const elem = new DeDialogForm();

  const header = new Mock_Element("h1");
  header.setAttribute("slot", "header");
  header.textContent = "Edit Person";
  elem.appendChild(header);

  const fields = new Mock_Element("div");
  fields.setAttribute("slot", "fields");

  const name_input = new Mock_Element("input");
  name_input.setAttribute("name", "name");
  name_input.setAttribute("type", "text");
  fields.appendChild(name_input);

  const age_input = new Mock_Element("input");
  age_input.setAttribute("name", "age");
  age_input.setAttribute("type", "number");
  fields.appendChild(age_input);

  const active_input = new Mock_Element("input");
  active_input.setAttribute("name", "active");
  active_input.setAttribute("type", "checkbox");
  fields.appendChild(active_input);

  elem.appendChild(fields);
  elem.Render();

  return { elem, name_input, age_input, active_input };
}

function Test_Constructor()
{
  const elem = new DeDialogForm();
  assert.strictEqual(DeDialogForm.tname, "de-dialog-form");
  assert.strictEqual(customElements.get("de-dialog-form"), DeDialogForm);
  assert.strictEqual(typeof elem.On_KeyDown, "function");
  assert.strictEqual(typeof elem.On_Click_OK_Btn, "function");
  assert.strictEqual(typeof elem.On_Click_Cancel_Btn, "function");
}

function Test_ConnectedCallback()
{
  const elem = new DeDialogForm();
  let render_called = false;
  elem.Render = () => { render_called = true; };

  elem.connectedCallback();
  assert.strictEqual(render_called, true);
}

function Test_Set_Value()
{
  const { elem, name_input, age_input, active_input } = Make_Form_With_Fields();
  const data = { name: "Ada", age: 36, active: true };

  elem.value = data;
  assert.strictEqual(elem.obj, data);
  assert.strictEqual(name_input.value, "Ada");
  assert.strictEqual(age_input.value, 36);
  assert.strictEqual(active_input.checked, true);
}

function Test_Get_Value()
{
  const { elem, name_input, age_input, active_input } = Make_Form_With_Fields();
  elem.value = { id: 7, name: "Initial", age: 20, active: false };

  name_input.value = "Grace";
  age_input.value = "45";
  active_input.checked = true;

  const res = elem.value;
  assert.strictEqual(res.id, 7);
  assert.strictEqual(res.name, "Grace");
  assert.strictEqual(res.age, 45);
  assert.strictEqual(res.active, true);
}

function Test_On_KeyDown()
{
  const { elem } = Make_Form_With_Fields();
  let ok_clicked = false;
  elem.ok_btn.click = () => { ok_clicked = true; };

  // Non-Enter key does nothing
  let prevented = false;
  elem.On_KeyDown({ keyCode: 27, preventDefault: () => { prevented = true; } });
  assert.strictEqual(prevented, false);
  assert.strictEqual(ok_clicked, false);

  // Enter key prevents default and clicks ok_btn
  elem.On_KeyDown({ keyCode: 13, preventDefault: () => { prevented = true; } });
  assert.strictEqual(prevented, true);
  assert.strictEqual(ok_clicked, true);
}

function Test_On_Click_Cancel_Btn()
{
  const { elem } = Make_Form_With_Fields();

  // No resolver: does not throw
  elem.resolve = null;
  elem.On_Click_Cancel_Btn();

  // Active resolver: resolves with null
  let resolved_val = "unset";
  elem.resolve = (val) => { resolved_val = val; };
  elem.On_Click_Cancel_Btn();
  assert.strictEqual(resolved_val, null);
}

function Test_On_Click_OK_Btn()
{
  // Scenario 1: Event mode (no resolve) dispatches "ok" event
  const { elem, name_input } = Make_Form_With_Fields();
  let ok_event_fired = false;
  elem.addEventListener("ok", () => { ok_event_fired = true; });
  elem.resolve = null;
  elem.On_Click_OK_Btn();
  assert.strictEqual(ok_event_fired, true);

  // Scenario 2: Async mode resolves promise with current form value
  let resolved_data = null;
  elem.value = { name: "Old", age: 10, active: false };
  name_input.value = "Updated";
  elem.resolve = (val) => { resolved_data = val; };
  elem.On_Click_OK_Btn();
  assert.strictEqual(resolved_data.name, "Updated");
}

function Test_Close()
{
  const { elem } = Make_Form_With_Fields();
  elem.Show_Modal({ name: "Test" });
  assert.strictEqual(elem.dlg.open, true);
  assert.strictEqual(elem.classList.contains("hydrated"), true);

  elem.Close();
  assert.strictEqual(elem.dlg.open, false);
  assert.strictEqual(elem.dlg.close_calls, 1);
  assert.strictEqual(elem.classList.contains("hydrated"), false);
}

function Test_Show_Modal()
{
  const { elem, name_input } = Make_Form_With_Fields();
  elem.resolve = () => {};
  elem.reject = () => {};

  elem.Show_Modal({ name: "Modal User", age: 30, active: true });
  assert.strictEqual(elem.classList.contains("hydrated"), true);
  assert.strictEqual(elem.resolve, null);
  assert.strictEqual(elem.reject, null);
  assert.strictEqual(name_input.value, "Modal User");
  assert.strictEqual(elem.dlg.open, true);
}

async function Test_Show_Async()
{
  // Scenario 1: OK resolves with edited form values
  const { elem, name_input, age_input } = Make_Form_With_Fields();
  const p_ok = elem.Show_Async({ name: "Start", age: 25, active: false });
  assert.strictEqual(elem.classList.contains("hydrated"), true);
  assert.strictEqual(elem.dlg.open, true);

  name_input.value = "Edited";
  age_input.value = "28";
  elem.ok_btn.click();

  const ok_res = await p_ok;
  assert.strictEqual(ok_res.name, "Edited");
  assert.strictEqual(ok_res.age, 28);

  // Scenario 2: Cancel resolves with null
  const p_cancel = elem.Show_Async({ name: "Keep" });
  elem.cancel_btn.click();
  const cancel_res = await p_cancel;
  assert.strictEqual(cancel_res, null);
}

function Test_HTML_Form()
{
  const elem = new DeDialogForm();
  const html = elem.HTML_Form();

  assert.ok(html.includes('<form method="dialog">'));
  assert.ok(html.includes('<slot name="header"></slot>'));
  assert.ok(html.includes('<slot name="fields"></slot>'));
  assert.ok(html.includes('<slot name="footer"></slot>'));
  assert.ok(html.includes('cid="ok_btn"'));
  assert.ok(html.includes('cid="clr_btn"'));
  assert.ok(html.includes('cid="cancel_btn"'));
}

function Test_Render()
{
  // Scenario 1: Default labels and buttons visible
  const { elem } = Make_Form_With_Fields();
  assert.ok(elem.dlg);
  assert.ok(elem.main_elem);
  assert.strictEqual(elem.ok_btn.textContent, "OK");
  assert.strictEqual(elem.clr_btn.textContent, "Clear");
  assert.strictEqual(elem.cancel_btn.textContent, "Cancel");
  assert.strictEqual(elem.clr_btn.hidden, false);
  assert.strictEqual(elem.cancel_btn.hidden, false);
  assert.strictEqual(elem.querySelector("header").textContent, "Edit Person");

  // Scenario 2: Custom labels and hide-clr / hide-cancel attributes
  const custom = new DeDialogForm();
  custom.setAttribute("label-ok", "Save");
  custom.setAttribute("label-cancel", "Dismiss");
  custom.setAttribute("label-clr", "Reset");
  custom.setAttribute("hide-clr", "");
  custom.setAttribute("hide-cancel", "");
  custom.Render();

  assert.strictEqual(custom.ok_btn.textContent, "Save");
  assert.strictEqual(custom.cancel_btn.textContent, "Dismiss");
  assert.strictEqual(custom.clr_btn.textContent, "Reset");
  assert.strictEqual(custom.clr_btn.hidden, true);
  assert.strictEqual(custom.cancel_btn.hidden, true);
}
