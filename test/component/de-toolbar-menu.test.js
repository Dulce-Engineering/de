import "../jopr/component/dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeToolbarMenu, {
  DeToolbarBtn,
  BUILTIN_ACTIONS,
  DEFAULT_IMG_BASE
} from "../../public/component/de-toolbar-menu/index.js";
import DeBtnCheck from "../../public/component/de-btn-check/index.js";

test("DeToolbarMenu.constructor()", Test_Constructor);
test("DeToolbarMenu.Get_Img_Url()", Test_Get_Img_Url);
test("DeToolbarMenu.Open()", Test_Open);
test("DeToolbarMenu.Close()", Test_Close);
test("DeToolbarMenu.Render_Title()", Test_Render_Title);
test("DeToolbarMenu.On_Click_Btn()", Test_On_Click_Btn);
test("DeToolbarMenu.Render_Btn()", Test_Render_Btn);
test("DeToolbarMenu.Render()", Test_Render);
test("DeToolbarBtn.constructor()", Test_Btn_Constructor);
test("DeToolbarBtn.On_Click_Btn()", Test_Btn_On_Click_Btn);
test("DeToolbarBtn.Render()", Test_Btn_Render);

/**
 * Helper to create a `DeToolbarMenu` instance with specified attributes.
 *
 * @param {Object<string, string>} [attrs={}] - Initial host attributes.
 * @returns {DeToolbarMenu} Configured menu instance.
 */
function Create_Menu(attrs = {})
{
  const menu = new DeToolbarMenu();
  for (const [key, val] of Object.entries(attrs))
  {
    menu.setAttribute(key, val);
  }
  return menu;
}

/**
 * Helper to capture a dispatched CustomEvent onto a target array.
 *
 * @param {Array<CustomEvent>} log - Destination log array.
 * @returns {function(CustomEvent): void} Event listener callback.
 */
function Make_Event_Recorder(log)
{
  function Record(event)
  {
    log.push(event);
  }
  return Record;
}

function Test_Constructor()
{
  const menu = new DeToolbarMenu();
  assert.strictEqual(DeToolbarMenu.tname, "de-toolbar-menu");
  assert.strictEqual(menu.singular_title, null);
  assert.strictEqual(menu.plural_title, null);
  assert.strictEqual(menu.event_data, null);
  assert.strictEqual(menu.rendered, false);
  assert.strictEqual(BUILTIN_ACTIONS.length, 16);
}

function Test_Get_Img_Url()
{
  const default_menu = Create_Menu();
  assert.strictEqual(
    default_menu.Get_Img_Url("edit.svg"),
    `${DEFAULT_IMG_BASE}/edit.svg`
  );

  const custom_menu = Create_Menu({ "img-base": "./image/" });
  assert.strictEqual(custom_menu.Get_Img_Url("delete.svg"), "./image/delete.svg");

  const clean_menu = Create_Menu({ "img-base": "/assets/icons" });
  assert.strictEqual(clean_menu.Get_Img_Url("add.svg"), "/assets/icons/add.svg");
}

function Test_Open()
{
  const menu = Create_Menu();
  // Safe no-op when menu_elem is absent
  assert.doesNotThrow(() => menu.Open());

  let opened = 0;
  menu.menu_elem = { showPopover() { opened += 1; } };
  menu.Open();
  assert.strictEqual(opened, 1);
}

function Test_Close()
{
  const menu = Create_Menu();
  // Safe no-op when menu_elem is absent
  assert.doesNotThrow(() => menu.Close());

  let closed = 0;
  menu.menu_elem = { hidePopover() { closed += 1; } };
  menu.Close();
  assert.strictEqual(closed, 1);
}

function Test_Render_Title()
{
  const menu = Create_Menu();
  assert.strictEqual(menu.Render_Title("Edit", "singular"), "Edit");
  assert.strictEqual(menu.Render_Title("List", "plural"), "List");

  menu.singular_title = "Job";
  menu.plural_title = "Jobs";
  assert.strictEqual(menu.Render_Title("Edit", "singular"), "Edit Job");
  assert.strictEqual(menu.Render_Title("List", "plural"), "List Jobs");
  assert.strictEqual(menu.Render_Title("Other", "unknown"), "Other");
}

function Test_On_Click_Btn()
{
  const menu = Create_Menu();
  const payload = { id: 7, name: "Report" };
  menu.event_data = payload;

  let closed = 0;
  menu.menu_elem = { hidePopover() { closed += 1; } };

  const events = [];
  menu.addEventListener("edit", Make_Event_Recorder(events));
  menu.addEventListener("delete", Make_Event_Recorder(events));

  // Direct string action call
  menu.On_Click_Btn("edit");
  assert.strictEqual(closed, 1);
  assert.strictEqual(events.length, 1);
  assert.strictEqual(events[0].type, "edit");
  assert.deepStrictEqual(events[0].detail, payload);
  assert.strictEqual(events[0].bubbles, true);

  // Event-based action call reading data-action from currentTarget
  const mock_event =
  {
    currentTarget:
    {
      getAttribute(name)
      {
        return name === "data-action" ? "delete" : null;
      }
    }
  };
  menu.On_Click_Btn(mock_event);
  assert.strictEqual(closed, 2);
  assert.strictEqual(events.length, 2);
  assert.strictEqual(events[1].type, "delete");
  assert.deepStrictEqual(events[1].detail, payload);
}

function Test_Render_Btn()
{
  const menu = Create_Menu({
    "show-edit": "",
    "label-edit": "Edit Record"
  });
  const container = document.createElement("div");

  // Hidden action returns null and appends nothing
  const hidden_btn = menu.Render_Btn("delete", "/component/de-toolbar-menu/image/delete.svg", container);
  assert.strictEqual(hidden_btn, null);
  assert.strictEqual(container.children.length, 0);

  // Enabled action appends button and binds click handler
  const edit_btn = menu.Render_Btn("edit", "/component/de-toolbar-menu/image/edit.svg", container);
  assert.ok(edit_btn, "Returns rendered button element");
  assert.strictEqual(edit_btn.getAttribute("cid"), "edit_btn");
  assert.strictEqual(container.children.length, 1);

  const events = [];
  menu.event_data = { id: 99 };
  menu.addEventListener("edit", Make_Event_Recorder(events));
  edit_btn.setAttribute("data-action", "edit");
  edit_btn.click();
  assert.strictEqual(events.length, 1);
  assert.deepStrictEqual(events[0].detail, { id: 99 });
}

function Test_Render()
{
  // Inline mode renders only enabled built-in buttons
  const inline_menu = Create_Menu({
    "show-add": "",
    "show-edit": "",
    "label-edit": "Edit"
  });
  inline_menu.connectedCallback();
  assert.strictEqual(inline_menu.rendered, true);
  assert.strictEqual(inline_menu.children.length, 2);
  assert.strictEqual(inline_menu.children[0].getAttribute("cid"), "edit_btn");
  assert.strictEqual(inline_menu.children[1].getAttribute("cid"), "add_btn");

  // Re-calling connectedCallback is idempotent when already rendered
  inline_menu.connectedCallback();
  assert.strictEqual(inline_menu.children.length, 2);

  // Compact mode builds popover scaffold, keeps pinned items on host bar, and moves unpinned childNodes into <main>
  const compact_menu = Create_Menu({
    "compact": "",
    "pin-edit": "",
    "show-delete": ""
  });
  const pinned_child = document.createElement("de-toolbar-btn");
  pinned_child.setAttribute("event-id", "pin_custom");
  pinned_child.setAttribute("pin", "");
  const header_child = document.createElement("span");
  header_child.setAttribute("slot", "header");
  const custom_child = document.createElement("de-toolbar-btn");
  custom_child.setAttribute("event-id", "custom");
  const check_child = new DeBtnCheck();
  check_child.setAttribute("event-id", "sound");
  check_child.setAttribute("label", "Sound");
  check_child.rendered = true;
  compact_menu.childNodes = [header_child, pinned_child, custom_child, check_child];

  const orig_create = document.createElement;
  const captured_htmls = [];
  const mock_main = orig_create("main");
  const mock_header = orig_create("header");
  const mock_close_btn = orig_create("button");
  mock_close_btn.setAttribute("cid", "close_btn");
  const header_inserted_before = [];
  mock_header.insertBefore = (node, ref) =>
  {
    header_inserted_before.push({ node, ref });
    mock_header.children.push(node);
    return node;
  };
  const mock_menu_btn = orig_create("button");
  mock_menu_btn.setAttribute("cid", "menu_btn");
  const inserted_before = [];
  compact_menu.insertBefore = (node, ref) =>
  {
    inserted_before.push({ node, ref });
    compact_menu.children.push(node);
    return node;
  };

  document.createElement = function Mock_Template_Create(tag)
  {
    let elem = null;
    if (tag === "template")
    {
      let val = "";
      elem =
      {
        content:
        {
          firstChild: orig_create("button"),
          querySelector(sel)
          {
            let found = null;
            if (sel.endsWith("_main")) found = mock_main;
            else if (sel === '[cid="menu_btn"]') found = mock_menu_btn;
            else if (sel === '[cid="menu_header_elem"]') found = mock_header;
            else if (sel === '[cid="close_btn"]') found = mock_close_btn;
            return found;
          },
          querySelectorAll()
          {
            return [];
          }
        },
        get innerHTML() { return val; },
        set innerHTML(html)
        {
          val = html;
          captured_htmls.push(html);
          if (html.includes('cid="delete_btn"'))
          {
            const btn = orig_create("button");
            btn.setAttribute("cid", "delete_btn");
            btn.setAttribute("data-action", "delete");
            this.content.firstChild = btn;
          }
          else if (html.includes('cid="edit_btn"'))
          {
            const btn = orig_create("button");
            btn.setAttribute("cid", "edit_btn");
            btn.setAttribute("data-action", "edit");
            btn.setAttribute("data-pinned", "");
            this.content.firstChild = btn;
          }
        }
      };
    }
    else
    {
      elem = orig_create(tag);
    }
    return elem;
  };

  try
  {
    compact_menu.Render();
    const dlg_html = captured_htmls[0] || "";
    assert.strictEqual(compact_menu.rendered, true);
    assert.ok(dlg_html.includes('popovertargetaction="hide"'), "Close button uses standard popovertargetaction='hide'");
    assert.ok(dlg_html.includes(`${DEFAULT_IMG_BASE}/menu.svg`), "Trigger icon uses global default base path");
    assert.ok(dlg_html.includes(`${DEFAULT_IMG_BASE}/close.svg`), "Close icon uses global default base path");
    assert.strictEqual(header_inserted_before.length, 1, "Moves slot='header' child into menu header before close_btn");
    assert.strictEqual(header_inserted_before[0].node, header_child);
    assert.strictEqual(header_inserted_before[0].ref, mock_close_btn);
    assert.strictEqual(mock_main.children.length, 3, "Moves unpinned child nodes and unpinned delete button into popover <main>");
    assert.strictEqual(mock_main.children[0], custom_child);
    assert.strictEqual(mock_main.children[1], check_child);
    assert.strictEqual(mock_main.children[2].getAttribute("cid"), "delete_btn");
    assert.strictEqual(inserted_before.length, 1, "Built-in pin-edit button is inserted on host bar before menu_btn");
    assert.strictEqual(inserted_before[0].node.getAttribute("cid"), "edit_btn");
    assert.strictEqual(inserted_before[0].ref, mock_menu_btn);

    // When all items are pinned (0 overflow items), menu_btn is hidden
    const all_pinned = Create_Menu({ "compact": "", "pin-edit": "" });
    all_pinned.childNodes = [pinned_child];
    all_pinned.querySelectorAll = (sel) => (sel === "[cid]" ? [mock_menu_btn] : []);
    mock_menu_btn.hidden = false;
    all_pinned.Render();
    assert.strictEqual(mock_menu_btn.hidden, true, "Hides menu_btn when no unpinned overflow items exist");
  }
  finally
  {
    document.createElement = orig_create;
  }
}

function Test_Btn_Constructor()
{
  const btn = new DeToolbarBtn();
  assert.strictEqual(DeToolbarBtn.tname, "de-toolbar-btn");
  assert.strictEqual(typeof btn.On_Click_Btn, "function");
}

function Test_Btn_On_Click_Btn()
{
  // Standalone DeToolbarBtn dispatches bubbling event with null detail
  const standalone = new DeToolbarBtn();
  standalone.setAttribute("event-id", "export");
  const standalone_events = [];
  standalone.addEventListener("export", Make_Event_Recorder(standalone_events));
  standalone.On_Click_Btn();
  assert.strictEqual(standalone_events.length, 1);
  assert.strictEqual(standalone_events[0].type, "export");
  assert.strictEqual(standalone_events[0].detail, null);
  assert.strictEqual(standalone_events[0].bubbles, true);

  // Inside a parent DeToolbarMenu, closes parent popover and propagates event_data
  const parent_menu = Create_Menu();
  parent_menu.event_data = { job_id: "J-12" };
  let closed = 0;
  parent_menu.menu_elem = { hidePopover() { closed += 1; } };

  const child_btn = new DeToolbarBtn();
  child_btn.setAttribute("event-id", "gencv");
  child_btn.closest = (sel) => (sel === "de-toolbar-menu" ? parent_menu : null);

  const child_events = [];
  child_btn.addEventListener("gencv", Make_Event_Recorder(child_events));
  child_btn.On_Click_Btn();

  assert.strictEqual(closed, 1);
  assert.strictEqual(child_events.length, 1);
  assert.strictEqual(child_events[0].type, "gencv");
  assert.deepStrictEqual(child_events[0].detail, { job_id: "J-12" });
}

function Test_Btn_Render()
{
  const btn = new DeToolbarBtn();
  btn.setAttribute("event-id", "status");
  btn.setAttribute("btn-label", "Update Status");
  btn.setAttribute("btn-img", "/component/de-toolbar-menu/image/note-add.svg");

  const inner_btn = document.createElement("button");
  inner_btn.setAttribute("cid", "status_btn");
  btn.querySelectorAll = (sel) => (sel === "[cid]" ? [inner_btn] : []);

  btn.connectedCallback();
  assert.ok(btn.innerHTML.includes('cid="status_btn"'));
  assert.ok(btn.innerHTML.includes('title="Update Status"'));
  assert.ok(btn.innerHTML.includes('src="/component/de-toolbar-menu/image/note-add.svg"'));
  assert.strictEqual(btn.status_btn, inner_btn);

  const events = [];
  btn.addEventListener("status", Make_Event_Recorder(events));
  btn.status_btn.click();
  assert.strictEqual(events.length, 1);
  assert.strictEqual(events[0].type, "status");
}
