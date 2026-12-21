import { Mock_Element } from "./dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeDialogAlert from "../../public/component/DeDialogAlert/index.js";

test("DeDialogAlert.constructor()", Test_Constructor);
test("DeDialogAlert.connectedCallback()", Test_ConnectedCallback);
test("DeDialogAlert.Show()", Test_Show);
test("DeDialogAlert.Alert()", Test_Alert);
test("DeDialogAlert.On_Click_OK_Btn()", Test_On_Click_OK_Btn);
test("DeDialogAlert.Render()", Test_Render);

function Make_Slot_Node(tag, slot_name, text)
{
  const node = new Mock_Element(tag);
  node.setAttribute("slot", slot_name);
  node.textContent = text;

  return node;
}

function Test_Constructor()
{
  const elem = new DeDialogAlert();
  assert.strictEqual(DeDialogAlert.tname, "de-dialog-alert");
  assert.strictEqual(customElements.get("de-dialog-alert"), DeDialogAlert);
  assert.strictEqual(typeof elem.On_Click_OK_Btn, "function");
}

function Test_ConnectedCallback()
{
  const elem = new DeDialogAlert();
  let render_called = false;
  elem.Render = () => { render_called = true; };

  elem.connectedCallback();
  assert.strictEqual(render_called, true);
}

function Test_Show()
{
  const elem = new DeDialogAlert();
  elem.Render();

  let alert_called = false;
  let received_arg = "unset";
  elem.Alert = (msg) =>
  {
    alert_called = true;
    received_arg = msg;
  };

  elem.Show();
  assert.strictEqual(alert_called, true);
  assert.strictEqual(received_arg, undefined);
}

function Test_Alert()
{
  // Scenario 1: Alert without message preserves slotted body content and opens modal
  const elem = new DeDialogAlert();
  elem.appendChild(Make_Slot_Node("p", "body", "Slotted body text"));
  elem.Render();

  elem.Alert();
  assert.strictEqual(elem.dlg.open, true);
  assert.strictEqual(elem.dlg.show_modal_calls, 1);
  assert.strictEqual(elem.main_elem.innerText, "Slotted body text");

  // Scenario 2: Alert with explicit message overrides main_elem.innerText and opens modal
  elem.Alert("Dynamic alert message");
  assert.strictEqual(elem.main_elem.innerText, "Dynamic alert message");
  assert.strictEqual(elem.dlg.show_modal_calls, 2);
}

function Test_On_Click_OK_Btn()
{
  const elem = new DeDialogAlert();
  elem.Render();
  elem.Alert("Hello");
  assert.strictEqual(elem.dlg.open, true);

  elem.ok_btn.click();
  assert.strictEqual(elem.dlg.open, false);
  assert.strictEqual(elem.dlg.close_calls, 1);
}

function Test_Render()
{
  // Scenario 1: Default OK label and projected header/body slots
  const elem = new DeDialogAlert();
  elem.appendChild(Make_Slot_Node("h2", "header", "Warning"));
  elem.appendChild(Make_Slot_Node("p", "body", "Check your inputs."));
  elem.Render();

  assert.ok(elem.dlg);
  assert.ok(elem.main_elem);
  assert.ok(elem.ok_btn);
  assert.strictEqual(elem.ok_btn.textContent, "OK");
  assert.strictEqual(elem.main_elem.innerText, "Check your inputs.");
  assert.strictEqual(elem.querySelector("header").textContent, "Warning");

  // Scenario 2: Custom label-ok attribute
  const custom_elem = new DeDialogAlert();
  custom_elem.setAttribute("label-ok", "Understood");
  custom_elem.Render();

  assert.strictEqual(custom_elem.ok_btn.textContent, "Understood");
}
