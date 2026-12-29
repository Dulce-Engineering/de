import '../jopr/component/dom-mock.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import PBudgets from '../../public/app/porottoz/component/p-budgets/index.js';

test('PBudgets.constructor()', Test_Constructor);
test('PBudgets.Normalize_Budget()', Test_Normalize_Budget);
test('PBudgets.Parse_Budget_Date()', Test_Parse_Budget_Date);
test('PBudgets.Get_Target_End()', Test_Get_Target_End);
test('PBudgets.Calc_Inclusive_Days()', Test_Calc_Inclusive_Days);
test('PBudgets.Update_Budget_Funds()', Test_Update_Budget_Funds);
test('PBudgets.Render_Avail()', Test_Render_Avail);
test('PBudgets.Update_Budget_Elem()', Test_Update_Budget_Elem);
test('PBudgets.Find()', Test_Find);
test('PBudgets.On_Click_List()', Test_On_Click_List);

function Make_Mock_Budget_Elem(budget)
{
  const normalized = PBudgets.Normalize_Budget(budget);
  const elem =
  {
    budget: normalized,
    title_elem: { textContent: '' },
    date_text: { textContent: '' },
    bal_text: { textContent: '' },
    res_title: { hidden: true },
    res_text: { hidden: true, textContent: '' },
    avail_title: { hidden: true },
    avail_text: { hidden: true, textContent: '' },
    funds_elem: { value: 0 },
    allowance_text: { textContent: '' },
    hr_text: { textContent: '' },
    min_text: { textContent: '' },
    sec_text: { textContent: '' },
    timer_elem: { time: null, start() {}, stop() {}, removeEventListener() {} }
  };

  return elem;
}

function Test_Constructor()
{
  const element = new PBudgets();
  assert.strictEqual(PBudgets.tname, 'p-budgets');
  assert.strictEqual(element.is_bound, false);
}

function Test_Normalize_Budget()
{
  const clean = PBudgets.Normalize_Budget({ id: 'b1', title: 'Payday', balance: '125.456', reserve: null });
  assert.strictEqual(clean.title, 'Payday');
  assert.strictEqual(clean.balance, 125.46);
  assert.strictEqual(clean.reserve, 0);

  const empty = PBudgets.Normalize_Budget({});
  assert.strictEqual(empty.title, '');
  assert.strictEqual(empty.balance, 0);
  assert.strictEqual(empty.reserve, 0);
}

function Test_Parse_Budget_Date()
{
  const from_str = PBudgets.Parse_Budget_Date('2026-12-31');
  assert.strictEqual(from_str.getFullYear(), 2026);
  assert.strictEqual(from_str.getMonth(), 11);
  assert.strictEqual(from_str.getDate(), 31);

  const ts = new Date(2026, 5, 15).getTime();
  const from_ts = PBudgets.Parse_Budget_Date(ts);
  assert.strictEqual(from_ts.getFullYear(), 2026);
  assert.strictEqual(from_ts.getMonth(), 5);
  assert.strictEqual(from_ts.getDate(), 15);
}

function Test_Get_Target_End()
{
  const end = PBudgets.Get_Target_End('2026-12-31');
  assert.strictEqual(end.getFullYear(), 2027);
  assert.strictEqual(end.getMonth(), 0);
  assert.strictEqual(end.getDate(), 1);
  assert.strictEqual(end.getHours(), 0);
  assert.strictEqual(end.getMinutes(), 0);
}

function Test_Calc_Inclusive_Days()
{
  const target_end = PBudgets.Get_Target_End('2026-12-31');

  assert.strictEqual(PBudgets.Calc_Inclusive_Days(new Date(2026, 11, 29, 17, 40), target_end), 3);
  assert.strictEqual(PBudgets.Calc_Inclusive_Days(new Date(2026, 11, 30, 9, 0), target_end), 2);
  assert.strictEqual(PBudgets.Calc_Inclusive_Days(new Date(2026, 11, 31, 9, 0), target_end), 1);
  assert.strictEqual(PBudgets.Calc_Inclusive_Days(new Date(2026, 11, 31, 23, 59, 59), target_end), 1);
  assert.strictEqual(PBudgets.Calc_Inclusive_Days(new Date(2027, 0, 1, 1, 0), target_end), 0);
}

function Test_Update_Budget_Funds()
{
  const comp = new PBudgets();
  const dec31 = new Date(2026, 11, 31).getTime();

  // 3 inclusive days (Dec 29, 30, 31) with $300 available -> $100/day
  const e1 = Make_Mock_Budget_Elem({ id: '1', balance: 300, reserve: 0, date: dec31 });
  comp.Update_Budget_Funds(e1, new Date(2026, 11, 29, 17, 40, 0));
  assert.strictEqual(e1.allowance_text.textContent, '100.00');
  assert.ok(Math.abs(e1.funds_elem.value - (100 / 3)) < 0.01);

  // Last day (Dec 31 at 9am) -> inclusive 1 day remaining, $200 available
  const e2 = Make_Mock_Budget_Elem({ id: '2', balance: 250, reserve: 50, date: dec31 });
  comp.Update_Budget_Funds(e2, new Date(2026, 11, 31, 9, 0, 0));
  assert.strictEqual(e2.allowance_text.textContent, '200.00');
  assert.strictEqual(e2.funds_elem.value, 100);
  assert.ok(e2.hr_text.textContent.endsWith('/hr'));

  // Past target date with $400 remaining -> gauge clamped to 100 (not raw dollars)
  const e3 = Make_Mock_Budget_Elem({ id: '3', balance: 400, reserve: 0, date: dec31 });
  comp.Update_Budget_Funds(e3, new Date(2027, 0, 1, 1, 0, 0));
  assert.strictEqual(e3.allowance_text.textContent, '400.00');
  assert.strictEqual(e3.funds_elem.value, 100);
  assert.strictEqual(e3.hr_text.textContent, '');

  // Over-reserved (balance < reserve) -> $0.00 and gauge 0
  const e4 = Make_Mock_Budget_Elem({ id: '4', balance: 40, reserve: 100, date: dec31 });
  comp.Update_Budget_Funds(e4, new Date(2026, 11, 29, 12, 0, 0));
  assert.strictEqual(e4.allowance_text.textContent, '0.00');
  assert.strictEqual(e4.funds_elem.value, 0);
}

function Test_Render_Avail()
{
  const comp = new PBudgets();
  assert.strictEqual(comp.Render_Avail(4.25, 'hr'), '4.25/hr');
  assert.strictEqual(comp.Render_Avail(0.001, 'sec'), '');
}

function Test_Update_Budget_Elem()
{
  const comp = new PBudgets();
  const elem = Make_Mock_Budget_Elem({ id: 'u1', title: 'Old', balance: 100, reserve: 0, date: '2026-12-31' });

  comp.Update_Budget_Elem(elem, PBudgets.Normalize_Budget({ id: 'u1', title: 'Rent & Food', balance: 500, reserve: 150, date: '2026-12-31' }));
  assert.strictEqual(elem.title_elem.textContent, 'Rent & Food');
  assert.strictEqual(elem.bal_text.textContent, '500.00');
  assert.strictEqual(elem.res_title.hidden, false);
  assert.strictEqual(elem.res_text.textContent, '150.00');
  assert.strictEqual(elem.avail_text.textContent, '350.00');

  comp.Update_Budget_Elem(elem, PBudgets.Normalize_Budget({ id: 'u1', title: 'No Reserve', balance: 200, reserve: 0, date: '2026-12-31' }));
  assert.strictEqual(elem.res_title.hidden, true);
  assert.strictEqual(elem.avail_title.hidden, true);
  assert.strictEqual(elem.res_text.textContent, '');
}

function Test_Find()
{
  const comp = new PBudgets();
  const e1 = Make_Mock_Budget_Elem({ id: 'a1', title: 'First', balance: 10, reserve: 0 });
  const e2 = Make_Mock_Budget_Elem({ id: 'b2', title: 'Second', balance: 20, reserve: 0 });
  comp.querySelectorAll = () => [e1, e2];

  assert.strictEqual(comp.Find('b2'), e2);
  assert.strictEqual(comp.Find('missing'), null);
  assert.strictEqual(comp.Find(null), null);
}

function Test_On_Click_List()
{
  const comp = new PBudgets();
  const dispatched = [];
  comp.dispatchEvent = (evt) => { dispatched.push({ type: evt.type, detail: evt.detail }); };

  const budget = { id: 'c1', title: 'Holiday', balance: 300, reserve: 50 };
  const budget_elem = { budget };

  const actions = [
    ['earn_btn', 'acquire'],
    ['spend_btn', 'purchase'],
    ['edit_btn', 'edit'],
    ['del_btn', 'remove']
  ];

  for (const [cid, expected_event] of actions)
  {
    const btn =
    {
      getAttribute(name) { return name === 'cid' ? cid : null; },
      closest(sel) { return sel === 'li' ? budget_elem : null; }
    };
    const fake_event =
    {
      target:
      {
        closest(sel) { return sel === 'button[cid]' ? btn : null; }
      }
    };
    comp.On_Click_List(fake_event);
    const last = dispatched[dispatched.length - 1];
    assert.strictEqual(last.type, expected_event);
    assert.strictEqual(last.detail, budget);
  }
}
