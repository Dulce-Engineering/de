import { Mock_Element } from "./dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeDialogConfirm from "../../public/component/DeDialogConfirm/index.js";

test("DeDialogConfirm.constructor()", Test_Constructor);
test("DeDialogConfirm.connectedCallback()", Test_ConnectedCallback);
test("DeDialogConfirm.Has_Text()", Test_Has_Text);
test("DeDialogConfirm.Confirm()", Test_Confirm);
test("DeDialogConfirm.On_Click_OK_Btn()", Test_On_Click_OK_Btn);
test("DeDialogConfirm.On_Click_Cancel_Btn()", Test_On_Click_Cancel_Btn);
test("DeDialogConfirm.Render()", Test_Render);

function Make_Slot_Node(tag, slot_name, text)
{
  const node = new Mock_Element(tag);
  node.setAttribute("slot", slot_name);
  node.textContent = text;

  return node;
}

function Test_Constructor()
{
  const elem = new DeDialogConfirm();
  assert.strictEqual(DeDialogConfirm.tname, "de-dialog-confirm");
  assert.strictEqual(customElements.get("de-dialog-confirm"), DeDialogConfirm);
  assert.strictEqual(typeof elem.On_Click_OK_Btn, "function");
  assert.strictEqual(typeof elem.On_Click_Cancel_Btn, "function");
}

function Test_ConnectedCallback()
{
  const elem = new DeDialogConfirm();
  let render_called = false;
  elem.Render = () => { render_called = true; };

  elem.connectedCallback();
  assert.strictEqual(render_called, true);
}

function Test_Has_Text()
{
  const elem = new DeDialogConfirm();

  // Non-string and empty inputs return false
  assert.strictEqual(elem.Has_Text(null), false);
  assert.strictEqual(elem.Has_Text(undefined), false);
  assert.strictEqual(elem.Has_Text(123), false);
  assert.strictEqual(elem.Has_Text(""), false);

  // Control-only ASCII strings return false
  assert.strictEqual(elem.Has_Text("\n\t\r"), false);

  // Printable ASCII and Dingbat Unicode characters return true
  assert.strictEqual(elem.Has_Text("Confirm"), true);
  assert.strictEqual(elem.Has_Text(" "), true);
  assert.strictEqual(elem.Has_Text("\u2600"), true);
}

async function Test_Confirm()
{
  // Scenario 1: Confirm with explicit message resolves true on OK
  const elem = new DeDialogConfirm();
  elem.Render();

  const p_ok = elem.Confirm("Delete this item?");
  assert.strictEqual(elem.dlg.open, true);
  assert.strictEqual(elem.main_elem.innerText, "Delete this item?");
  elem.ok_btn.click();
  const ok_result = await p_ok;
  assert.strictEqual(ok_result, true);
  assert.strictEqual(elem.dlg.open, false);

  // Scenario 2: Confirm without message preserves slotted text and resolves false on Cancel
  const slotted = new DeDialogConfirm();
  slotted.appendChild(Make_Slot_Node("p", "body", "Proceed with action?"));
  slotted.Render();

  const p_cancel = slotted.Confirm();
  assert.strictEqual(slotted.dlg.open, true);
  assert.strictEqual(slotted.main_elem.innerText, "Proceed with action?");
  slotted.cancel_btn.click();
  const cancel_result = await p_cancel;
  assert.strictEqual(cancel_result, false);
  assert.strictEqual(slotted.dlg.open, false);
}

function Test_On_Click_OK_Btn()
{
  const elem = new DeDialogConfirm();
  elem.Render();

  let resolved_val = null;
  elem.resolve = (val) => { resolved_val = val; };
  elem.dlg.showModal();

  elem.On_Click_OK_Btn();
  assert.strictEqual(elem.dlg.open, false);
  assert.strictEqual(resolved_val, true);
}

function Test_On_Click_Cancel_Btn()
{
  const elem = new DeDialogConfirm();
  elem.Render();

  let resolved_val = null;
  elem.resolve = (val) => { resolved_val = val; };
  elem.dlg.showModal();

  elem.On_Click_Cancel_Btn();
  assert.strictEqual(elem.dlg.open, false);
  assert.strictEqual(resolved_val, false);
}

function Test_Render()
{
  // Scenario 1: Default button labels and projected slots
  const elem = new DeDialogConfirm();
  elem.appendChild(Make_Slot_Node("h2", "header", "Confirm Title"));
  elem.appendChild(Make_Slot_Node("p", "body", "Are you sure?"));
  elem.appendChild(Make_Slot_Node("span", "footer", "Extra note"));
  elem.Render();

  assert.ok(elem.dlg);
  assert.ok(elem.main_elem);
  assert.ok(elem.ok_btn);
  assert.ok(elem.cancel_btn);
  assert.strictEqual(elem.ok_btn.textContent, "OK");
  assert.strictEqual(elem.cancel_btn.textContent, "Cancel");
  assert.strictEqual(elem.querySelector("header").textContent, "Confirm Title");
  assert.strictEqual(elem.main_elem.innerText, "Are you sure?");
  assert.ok(elem.querySelector("footer").textContent.includes("Extra note"));

  // Scenario 2: Custom label-ok and label-cancel attributes
  const custom = new DeDialogConfirm();
  custom.setAttribute("label-ok", "Yes, Delete");
  custom.setAttribute("label-cancel", "No, Keep");
  custom.Render();

  assert.strictEqual(custom.ok_btn.textContent, "Yes, Delete");
  assert.strictEqual(custom.cancel_btn.textContent, "No, Keep");
}
