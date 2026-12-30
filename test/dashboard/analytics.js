/**
 * @file analytics.js — Unit tests for the Dashboard first-party `Analytics` model
 * (`functions/app/dashboard/Analytics.js`).
 */

import test from "node:test";
import assert from "node:assert/strict";
import Analytics from "../../functions/app/dashboard/Analytics.js";

/**
 * Minimal in-memory mock matching the `Db_Firestore` methods used by `Analytics`.
 *
 * @returns {Object} Mock database adapter with an internal `store` Map.
 */
function Create_Mock_Db()
{
  const store = new Map();

  const db =
  {
    store,
    async Select_Row_By_Id(id, table_name)
    {
      const key = `${table_name}/${id}`;
      const existing = store.get(key);
      const res = existing ? structuredClone(existing) : null;
      return res;
    },
    async Update_Row(id, obj, table_name)
    {
      const key = `${table_name}/${id}`;
      store.set(key, structuredClone(obj));
      return id;
    },
    async Select(table_name, where)
    {
      const rows = [];
      const prefix = `${table_name}/`;
      for (const [key, val] of store.entries())
      {
        if (key.startsWith(prefix))
        {
          let keep = true;
          if (Array.isArray(where))
          {
            for (const clause of where)
            {
              if (clause.op === "==" && val[clause.field] !== clause.value)
              {
                keep = false;
              }
            }
          }
          if (keep)
          {
            rows.push(structuredClone(val));
          }
        }
      }
      return rows;
    }
  };

  return db;
}

test("Analytics.Sanitize_Key()", Test_Sanitize_Key);
test("Analytics.Build_Attribution_Key()", Test_Build_Attribution_Key);
test("Analytics.Track()", Test_Track);
test("Analytics.Select_Summary()", Test_Select_Summary);

function Test_Sanitize_Key()
{
  assert.strictEqual(Analytics.Sanitize_Key("  Instagram  "), "instagram");
  assert.strictEqual(Analytics.Sanitize_Key("post-01.slide/2$bad"), "post-01_slide_2_bad");
  assert.strictEqual(Analytics.Sanitize_Key("___"), "none");
  assert.strictEqual(Analytics.Sanitize_Key(null, "direct"), "direct");
  assert.strictEqual(Analytics.Sanitize_Key("a".repeat(100), "none", 16).length, 16);
}

function Test_Build_Attribution_Key()
{
  const ig_attr = Analytics.Build_Attribution_Key({
    source: "Instagram",
    medium: "Story",
    campaign: "Launch",
    content: "Post-02"
  });
  assert.strictEqual(ig_attr.source, "instagram");
  assert.strictEqual(ig_attr.medium, "story");
  assert.strictEqual(ig_attr.campaign, "launch");
  assert.strictEqual(ig_attr.content, "post-02");
  assert.strictEqual(ig_attr.key, "instagram|story|launch|post-02");

  const def_attr = Analytics.Build_Attribution_Key({});
  assert.strictEqual(def_attr.key, "direct|none|none|none");
}

async function Test_Track()
{
  Analytics.Reset_Rate_Limit();
  const db = Create_Mock_Db();
  const day_ms = Date.parse("2026-12-30T03:00:00Z");

  // Invalid event rejected
  const bad_res = await Analytics.Track(db, { ip: "10.0.0.1" }, {
    app: "porottoz",
    event: "unknown_event",
    now_ms: day_ms
  });
  assert.strictEqual(bad_res.ok, false);
  assert.strictEqual(db.store.size, 0);

  // All 10 supported events accepted & accumulated cleanly
  for (const ev of Analytics.allowed_events)
  {
    const extra = ev === "budget_created"
      ? { has_reserve: true }
      : (ev === "feedback_submitted" ? { feedback_type: "feature" } : {});

    const ok_res = await Analytics.Track(db, { ip: "10.0.0.2", user_agent: "SecretUA" }, {
      app: "porottoz",
      event: ev,
      source: "instagram",
      medium: "bio",
      campaign: "launch",
      content: "post-01",
      now_ms: day_ms,
      ...extra
    });
    assert.strictEqual(ok_res.ok, true);
    assert.strictEqual(ok_res.id, "porottoz_2026-12-30");
  }

  // Second page_view increments existing counter without overwriting
  await Analytics.Track(db, { ip: "10.0.0.2" }, {
    app: "porottoz",
    event: "page_view",
    source: "instagram",
    medium: "bio",
    campaign: "launch",
    content: "post-01",
    now_ms: day_ms
  });

  const saved = db.store.get("analytics_daily/porottoz_2026-12-30");
  assert.ok(saved);
  assert.strictEqual(saved.events.page_view, 2);
  assert.strictEqual(saved.events.budget_created, 1);
  assert.strictEqual(saved.events.budget_created_with_reserve, 1);
  assert.strictEqual(saved.events.budget_edited, 1);
  assert.strictEqual(saved.events.budget_deleted, 1);
  assert.strictEqual(saved.events.purchase_logged, 1);
  assert.strictEqual(saved.events.income_logged, 1);
  assert.strictEqual(saved.events.feedback_submitted, 1);
  assert.strictEqual(saved.events.pwa_installed, 1);
  assert.strictEqual(saved.events.kofi_clicked, 1);
  assert.strictEqual(saved.feedback_types.feature, 1);
  assert.strictEqual(saved.attribution["instagram|bio|launch|post-01"].events.page_view, 2);

  // Zero PII persisted
  const serialized = JSON.stringify(saved);
  assert.strictEqual(serialized.includes("10.0.0.2"), false);
  assert.strictEqual(serialized.includes("SecretUA"), false);

  // Rate limiting triggers after 120 events from the same IP
  Analytics.Reset_Rate_Limit();
  for (let i = 0; i < 120; i++)
  {
    const step_res = await Analytics.Track(db, { ip: "10.0.0.99" }, {
      app: "porottoz",
      event: "page_view",
      now_ms: day_ms
    });
    assert.strictEqual(step_res.ok, true);
  }
  const limited_res = await Analytics.Track(db, { ip: "10.0.0.99" }, {
    app: "porottoz",
    event: "page_view",
    now_ms: day_ms
  });
  assert.strictEqual(limited_res.ok, false);
}

async function Test_Select_Summary()
{
  Analytics.Reset_Rate_Limit();
  const db = Create_Mock_Db();
  const now_ms = Date.parse("2026-12-30T12:00:00Z");

  // Seed data across 3 dates (including 1 outside 7-day window and 1 for another app)
  const day_old = Date.parse("2026-12-10T12:00:00Z");
  const day_28 = Date.parse("2026-12-28T12:00:00Z");
  const day_30 = Date.parse("2026-12-30T12:00:00Z");

  await Analytics.Track(db, {}, { app: "porottoz", event: "page_view", source: "direct", now_ms: day_old });
  await Analytics.Track(db, {}, { app: "otherapp", event: "page_view", source: "direct", now_ms: day_30 });

  await Analytics.Track(db, {}, { app: "porottoz", event: "page_view", source: "instagram", medium: "bio", campaign: "launch", content: "post-01", now_ms: day_28 });
  await Analytics.Track(db, {}, { app: "porottoz", event: "budget_created", source: "instagram", medium: "bio", campaign: "launch", content: "post-01", now_ms: day_28 });
  await Analytics.Track(db, {}, { app: "porottoz", event: "page_view", source: "instagram", medium: "bio", campaign: "launch", content: "post-01", now_ms: day_30 });
  await Analytics.Track(db, {}, { app: "porottoz", event: "page_view", source: "direct", now_ms: day_30 });

  // 7-day summary fills all 7 continuous days and excludes Dec 10 + otherapp
  const sum_7 = await Analytics.Select_Summary(db, "porottoz", 7, now_ms);
  assert.strictEqual(sum_7.days, 7);
  assert.strictEqual(sum_7.daily.length, 7);
  assert.strictEqual(sum_7.start_date, "2026-12-24");
  assert.strictEqual(sum_7.end_date, "2026-12-30");
  assert.strictEqual(sum_7.total_page_views, 3);
  assert.strictEqual(sum_7.events.budget_created, 1);
  assert.strictEqual(sum_7.daily.find(d => d.date === "2026-12-29").page_view, 0);
  assert.strictEqual(sum_7.attribution.length, 2);
  assert.strictEqual(sum_7.attribution[0].content, "post-01");
  assert.strictEqual(sum_7.attribution[0].page_view, 2);
  assert.strictEqual(sum_7.attribution[1].source, "direct");
  assert.strictEqual(sum_7.attribution[1].page_view, 1);

  // All-time summary spans back to Dec 10 and includes that visit
  const sum_all = await Analytics.Select_Summary(db, "porottoz", "all", now_ms);
  assert.strictEqual(sum_all.days, "all");
  assert.strictEqual(sum_all.start_date, "2026-12-10");
  assert.strictEqual(sum_all.end_date, "2026-12-30");
  assert.strictEqual(sum_all.daily.length, 21);
  assert.strictEqual(sum_all.total_page_views, 4);
}
