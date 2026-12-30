/**
 * @file analytics-view.js — Unit tests for shared dashboard/Porottoz analytics helpers
 * (`public/app/dashboard/lib/analytics-helpers.js`).
 */

import test from "node:test";
import assert from "node:assert/strict";
import {
  Build_Attribution_Rows,
  Build_Tempustoi_Attribution_Rows,
  Calc_Conversion_Rate,
  Calc_Gauge_Scale,
  Extract_Attribution
} from "../../public/app/dashboard/lib/analytics-helpers.js";

/**
 * Creates a simple in-memory `sessionStorage` stub for attribution tests.
 *
 * @returns {Object} Storage stub implementing `getItem` and `setItem`.
 */
function Create_Mock_Storage()
{
  const data = new Map();
  const storage =
  {
    getItem(key)
    {
      const res = data.has(key) ? data.get(key) : null;
      return res;
    },
    setItem(key, val)
    {
      data.set(key, String(val));
    }
  };
  return storage;
}

test("analytics-helpers.Calc_Conversion_Rate()", Test_Calc_Conversion_Rate);
test("analytics-helpers.Calc_Gauge_Scale()", Test_Calc_Gauge_Scale);
test("analytics-helpers.Extract_Attribution()", Test_Extract_Attribution);
test("analytics-helpers.Build_Attribution_Rows()", Test_Build_Attribution_Rows);
test("analytics-helpers.Build_Tempustoi_Attribution_Rows()", Test_Build_Tempustoi_Attribution_Rows);

function Test_Calc_Conversion_Rate()
{
  assert.strictEqual(Calc_Conversion_Rate(0, 0), 0);
  assert.strictEqual(Calc_Conversion_Rate(5, 0), 0);
  assert.strictEqual(Calc_Conversion_Rate(0, 20), 0);
  assert.strictEqual(Calc_Conversion_Rate(1, 4), 25);
  assert.strictEqual(Calc_Conversion_Rate(1, 3), 33.3);
}

function Test_Calc_Gauge_Scale()
{
  assert.deepStrictEqual(Calc_Gauge_Scale(0), { max_value: 50, pct: 0 });
  assert.deepStrictEqual(Calc_Gauge_Scale(25), { max_value: 50, pct: 50 });
  assert.deepStrictEqual(Calc_Gauge_Scale(75), { max_value: 100, pct: 75 });
  assert.deepStrictEqual(Calc_Gauge_Scale(180), { max_value: 250, pct: 72 });
  assert.deepStrictEqual(Calc_Gauge_Scale(1), { max_value: 50, pct: 2 });
}

function Test_Extract_Attribution()
{
  const storage = Create_Mock_Storage();

  // Parses full Instagram UTM params and persists to sessionStorage
  const utm_attr = Extract_Attribution(
    "?utm_source=Instagram&utm_medium=Story&utm_campaign=Launch&utm_content=post-02",
    "",
    storage
  );
  assert.deepStrictEqual(utm_attr, {
    source: "instagram",
    medium: "story",
    campaign: "launch",
    content: "post-02"
  });

  // Subsequent call without UTM query params reuses stored tab attribution
  const persisted_attr = Extract_Attribution("", "", storage);
  assert.deepStrictEqual(persisted_attr, utm_attr);

  // Fresh tab with referrer falls back to referrer host
  const ref_storage = Create_Mock_Storage();
  const ref_attr = Extract_Attribution("", "https://www.google.com/search?q=porottoz", ref_storage);
  assert.deepStrictEqual(ref_attr, {
    source: "google_com",
    medium: "referral",
    campaign: "none",
    content: "none"
  });

  // Fresh tab with no UTM and no referrer defaults to direct
  const direct_attr = Extract_Attribution("", "", Create_Mock_Storage());
  assert.deepStrictEqual(direct_attr, {
    source: "direct",
    medium: "none",
    campaign: "none",
    content: "none"
  });
}

function Test_Build_Attribution_Rows()
{
  const rows = Build_Attribution_Rows([
    {
      source: "direct",
      medium: "none",
      campaign: "none",
      content: "none",
      page_view: 4,
      demo_budget_created: 1,
      budget_created: 0,
      purchase_logged: 0,
      income_logged: 0,
      feedback_submitted: 0
    },
    {
      source: "instagram",
      medium: "bio",
      campaign: "launch",
      content: "post-01",
      page_view: 10,
      demo_budget_created: 2,
      budget_created: 3,
      purchase_logged: 4,
      income_logged: 1,
      feedback_submitted: 2
    }
  ]);

  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].source, "instagram");
  assert.strictEqual(rows[0].spend_income, 5);
  assert.strictEqual(rows[0].conv_rate, 50);
  assert.strictEqual(rows[1].source, "direct");
  assert.strictEqual(rows[1].conv_rate, 25);
}

function Test_Build_Tempustoi_Attribution_Rows()
{
  const rows = Build_Tempustoi_Attribution_Rows([
    {
      source: "direct",
      medium: "none",
      campaign: "none",
      content: "none",
      page_view: 5,
      demo_timers_loaded: 1,
      timer_created: 0,
      task_created: 0,
      ics_exported: 0,
      file_imported: 0,
      feedback_submitted: 0
    },
    {
      source: "instagram",
      medium: "bio",
      campaign: "launch",
      content: "post-01",
      page_view: 10,
      demo_timers_loaded: 2,
      timer_created: 2,
      task_created: 1,
      ics_exported: 3,
      file_imported: 1,
      feedback_submitted: 2
    }
  ]);

  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].source, "instagram");
  assert.strictEqual(rows[0].demo_timers_loaded, 2);
  assert.strictEqual(rows[0].timer_created, 2);
  assert.strictEqual(rows[0].task_created, 1);
  assert.strictEqual(rows[0].ics_activity, 4);
  assert.strictEqual(rows[0].feedback_submitted, 2);
  assert.strictEqual(rows[0].conv_rate, 50);
  assert.strictEqual(rows[1].source, "direct");
  assert.strictEqual(rows[1].conv_rate, 20);
}
