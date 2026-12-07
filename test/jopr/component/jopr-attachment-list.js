import './dom-mock.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import JOPRAttachmentList from '../../../public/app/jopr/component/jopr-attachment-list/index.js';

test('JOPRAttachmentList.constructor()', Test_Constructor);
test('JOPRAttachmentList.Format_Label()', Test_Format_Label);
test('JOPRAttachmentList.Layout_HTML()', Test_Layout_HTML);
test('JOPRAttachmentList.Render()', Test_Render);
test('JOPRAttachmentList.set value()', Test_Set_Value);
test('JOPRAttachmentList.get value()', Test_Get_Value);
test('JOPRAttachmentList.Update_Visibility()', Test_Update_Visibility);
test('JOPRAttachmentList.Add()', Test_Add);
test('JOPRAttachmentList.Remove()', Test_Remove);
test('JOPRAttachmentList.On_Render_Item()', Test_On_Render_Item);
test('JOPRAttachmentList.On_Click_Open()', Test_On_Click_Open);
test('JOPRAttachmentList.On_Click_Download()', Test_On_Click_Download);
test('JOPRAttachmentList.On_Click_Delete()', Test_On_Click_Delete);

function Create_Test_Element()
{
  const element = new JOPRAttachmentList();
  element.connectedCallback();
  return element;
}

function Create_Mock_Row_Item(attachment)
{
  const name_elem = document.createElement('span');
  const open_btn = document.createElement('button');
  const download_btn = document.createElement('button');
  const del_btn = document.createElement('button');

  return {
    item_obj: attachment,
    name_elem,
    open_btn,
    download_btn,
    del_btn
  };
}

function Test_Constructor()
{
  const element = new JOPRAttachmentList();
  assert.strictEqual(JOPRAttachmentList.tname, 'jopr-attachment-list');
  assert.strictEqual(element.rendered, false);
  assert.strictEqual(element.pending_value, undefined);
}

function Test_Format_Label()
{
  assert.strictEqual(
    JOPRAttachmentList.Format_Label({ filename: 'resume.pdf', size: 2048 }),
    'resume.pdf (2 KB)'
  );

  assert.strictEqual(
    JOPRAttachmentList.Format_Label({ file: { name: 'cover-letter.docx', size: 1536 } }),
    'cover-letter.docx (2 KB)'
  );

  assert.strictEqual(
    JOPRAttachmentList.Format_Label({ filename: 'notes.txt', size: 0 }),
    'notes.txt'
  );

  assert.strictEqual(
    JOPRAttachmentList.Format_Label({}),
    'Unnamed file'
  );

  assert.strictEqual(
    JOPRAttachmentList.Format_Label(null),
    'Unnamed file'
  );
}

function Test_Layout_HTML()
{
  const element = new JOPRAttachmentList();
  const html = element.Layout_HTML();

  assert.ok(html.includes('<de-input-list cid="list_elem">'));
  assert.ok(html.includes('<h3 slot="header">Attachments</h3>'));
  assert.ok(html.includes('cid="name_elem"'));
  assert.ok(html.includes('cid="del_btn"'));
  assert.ok(html.includes('cid="download_btn"'));
  assert.ok(html.includes('cid="open_btn"'));
}

function Test_Render()
{
  // Scenario 1: Standard render without pending value hides the component
  {
    const element = Create_Test_Element();
    assert.strictEqual(element.rendered, true);
    assert.ok(element.list_elem);
    assert.ok(element.list_elem.listeners.render.length > 0);
    assert.strictEqual(element.style.display, 'none');
  }

  // Scenario 2: Pre-render pending_value is applied and shown after connectedCallback()
  {
    const element = new JOPRAttachmentList();
    const attachments = [{ id: 1, filename: 'offer.pdf', size: 4096 }];
    element.value = attachments;
    assert.strictEqual(element.rendered, false);

    element.connectedCallback();
    assert.deepStrictEqual(element.value, attachments);
    assert.strictEqual(element.style.display, null);
  }
}

function Test_Set_Value()
{
  const element = Create_Test_Element();

  const attachments = [
    { id: 1, filename: 'cv.pdf', size: 1024 },
    { id: 2, filename: 'portfolio.pdf', size: 5120 }
  ];
  element.value = attachments;
  assert.deepStrictEqual(element.list_elem.value, attachments);
  assert.strictEqual(element.style.display, null);

  element.value = [];
  assert.deepStrictEqual(element.list_elem.value, []);
  assert.strictEqual(element.style.display, 'none');

  element.value = null;
  assert.deepStrictEqual(element.list_elem.value, []);
  assert.strictEqual(element.style.display, 'none');
}

function Test_Get_Value()
{
  const unrendered = new JOPRAttachmentList();
  assert.deepStrictEqual(unrendered.value, []);

  const pending = [{ id: 10, filename: 'pending.pdf' }];
  unrendered.value = pending;
  assert.deepStrictEqual(unrendered.value, pending);

  const element = Create_Test_Element();
  const rendered_items = [{ id: 20, filename: 'rendered.pdf' }];
  element.value = rendered_items;
  assert.deepStrictEqual(element.value, rendered_items);
}

function Test_Update_Visibility()
{
  const element = Create_Test_Element();

  element.Update_Visibility([{ id: 1 }]);
  assert.strictEqual(element.style.display, null);

  element.Update_Visibility([]);
  assert.strictEqual(element.style.display, 'none');

  element.Update_Visibility(null);
  assert.strictEqual(element.style.display, 'none');
}

function Test_Add()
{
  const element = Create_Test_Element();
  assert.strictEqual(element.style.display, 'none');

  const attachment = { id: 5, filename: 'spec.pdf', size: 2048 };
  element.Add(attachment);

  assert.deepStrictEqual(element.value, [attachment]);
  assert.strictEqual(element.style.display, null);
}

function Test_Remove()
{
  const element = Create_Test_Element();
  const a1 = { id: 1, filename: 'one.pdf' };
  const a2 = { id: 2, filename: 'two.pdf' };
  element.value = [a1, a2];

  element.Remove(1);
  assert.deepStrictEqual(element.value, [a2]);
  assert.strictEqual(element.style.display, null);

  element.Remove(2);
  assert.deepStrictEqual(element.value, []);
  assert.strictEqual(element.style.display, 'none');
}

function Test_On_Render_Item()
{
  const element = Create_Test_Element();
  const attachment = { id: 7, filename: 'brief.pdf', size: 3072 };
  const item_elem = Create_Mock_Row_Item(attachment);

  element.On_Render_Item({ detail: { obj: attachment, item_elem } });

  assert.strictEqual(item_elem.name_elem.textContent, 'brief.pdf (3 KB)');
  assert.strictEqual(item_elem.open_btn.attachment, attachment);
  assert.strictEqual(item_elem.download_btn.attachment, attachment);
  assert.strictEqual(item_elem.del_btn.attachment, attachment);
  assert.strictEqual(item_elem.open_btn.listeners.click.length, 1);
  assert.strictEqual(item_elem.download_btn.listeners.click.length, 1);
  assert.strictEqual(item_elem.del_btn.listeners.click.length, 1);
}

function Test_On_Click_Open()
{
  const element = Create_Test_Element();
  const attachment = { id: 11, filename: 'open-me.pdf' };
  const item_elem = Create_Mock_Row_Item(attachment);
  element.On_Render_Item({ detail: { obj: attachment, item_elem } });

  let received = null;
  let bubbled = false;
  element.addEventListener('open', (e) => {
    received = e.detail.attachment;
    bubbled = e.bubbles;
  });

  item_elem.open_btn.click();
  assert.strictEqual(received, attachment);
  assert.strictEqual(bubbled, true);
}

function Test_On_Click_Download()
{
  const element = Create_Test_Element();
  const attachment = { id: 12, filename: 'download-me.pdf' };
  const item_elem = Create_Mock_Row_Item(attachment);
  element.On_Render_Item({ detail: { obj: attachment, item_elem } });

  let received = null;
  let bubbled = false;
  element.addEventListener('download', (e) => {
    received = e.detail.attachment;
    bubbled = e.bubbles;
  });

  item_elem.download_btn.click();
  assert.strictEqual(received, attachment);
  assert.strictEqual(bubbled, true);
}

function Test_On_Click_Delete()
{
  const element = Create_Test_Element();
  const attachment = { id: 13, filename: 'delete-me.pdf' };
  const item_elem = Create_Mock_Row_Item(attachment);
  element.On_Render_Item({ detail: { obj: attachment, item_elem } });

  let received = null;
  let bubbled = false;
  element.addEventListener('delete', (e) => {
    received = e.detail.attachment;
    bubbled = e.bubbles;
  });

  item_elem.del_btn.click();
  assert.strictEqual(received, attachment);
  assert.strictEqual(bubbled, true);
}
