/**
 * @file ctx.js — Unit tests for Porottoz's IndexedDB storage context (`Porottoz_Ctx`)
 * and schema upgrade hook (`DB_SCHEMA`).
 */

import test from "node:test";
import assert from "node:assert/strict";
import { Porottoz_Ctx } from "../../public/app/porottoz/lib/ctx.js";
import DB_SCHEMA from "../../public/app/porottoz/db/schema.js";

/**
 * Creates an in-memory mock matching the `Idx_Db` methods used by `Porottoz_Ctx`.
 *
 * @param {Object} [opts] - Optional behavior toggles (`{ fail_save: boolean }`).
 * @returns {Object} Mock `Idx_Db` adapter with an internal `rows` Map.
 */
function Create_Mock_Idx_Db(opts = {})
{
  const rows = new Map();
  const delete_calls = [];

  const db =
  {
    rows,
    delete_calls,
    async Get_All(table_name)
    {
      const res = [];
      for (const [key, val] of rows.entries())
      {
        if (key.startsWith(`${table_name}/`))
        {
          res.push(structuredClone(val));
        }
      }
      return res;
    },
    async Save(table_name, item)
    {
      let res = null;
      if (!opts.fail_save)
      {
        const key = `${table_name}/${item.id}`;
        const prev = rows.get(key) || {};
        rows.set(key, structuredClone({ ...prev, ...item }));
        res = item.id;
      }
      return res;
    },
    async Delete(table_name, ids)
    {
      delete_calls.push({ table_name, ids });
      if (Array.isArray(ids))
      {
        for (const id of ids)
        {
          rows.delete(`${table_name}/${id}`);
        }
      }
      return true;
    }
  };

  return db;
}

/**
 * Creates an in-memory `localStorage` stub for migration tests.
 *
 * @param {Object<string, string>} [initial] - Initial key/value entries.
 * @returns {Object} Storage stub implementing `getItem`, `setItem`, and `removeItem`.
 */
function Create_Mock_Storage(initial = {})
{
  const data = new Map(Object.entries(initial));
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
    },
    removeItem(key)
    {
      data.delete(key);
    }
  };
  return storage;
}

test("DB_SCHEMA.On_Upgrade_Needed()", Test_On_Upgrade_Needed);
test("Porottoz_Ctx.Init()", Test_Init);
test("Porottoz_Ctx.Migrate_Legacy_Budgets()", Test_Migrate_Legacy_Budgets);
test("Porottoz_Ctx.Load_Budgets()", Test_Load_Budgets);
test("Porottoz_Ctx.Save_Budget()", Test_Save_Budget);
test("Porottoz_Ctx.Delete_Budget()", Test_Delete_Budget);

function Test_On_Upgrade_Needed()
{
  let created_schema = null;
  const fake_db_class =
  {
    Create_Tables(idxdb, schema)
    {
      created_schema = { idxdb, schema };
    }
  };

  const fake_event = { oldVersion: 0, target: { result: { tag: "fake-idb" } } };
  DB_SCHEMA.On_Upgrade_Needed(fake_event, DB_SCHEMA, fake_db_class);

  assert.ok(created_schema);
  assert.strictEqual(created_schema.schema.name, "porottoz");
  assert.strictEqual(created_schema.schema.version, 1);
  assert.strictEqual(created_schema.schema.stores.budget.keyPath, "id");
}

async function Test_Init()
{
  const legacy = [{ id: "b-1", title: "Payday", date: 1768435200000, balance: 500, reserve: 100 }];
  const storage = Create_Mock_Storage({ [Porottoz_Ctx.legacy_storage_key]: JSON.stringify(legacy) });
  const mock_db = Create_Mock_Idx_Db();
  const ctx = new Porottoz_Ctx();

  const opened = await ctx.Init(mock_db, storage);
  assert.strictEqual(opened, mock_db);

  const loaded = await ctx.Load_Budgets();
  assert.strictEqual(loaded.length, 1);
  assert.strictEqual(loaded[0].title, "Payday");
  assert.strictEqual(storage.getItem(Porottoz_Ctx.legacy_storage_key), null);
}

async function Test_Migrate_Legacy_Budgets()
{
  // Migrates multiple legacy budgets in order and fills missing IDs
  const legacy =
  [
    { title: "First", date: 1768435200000, balance: 200, reserve: 0 },
    { id: "second-id", title: "Second", date: 1769000000000, balance: 400, reserve: 50 }
  ];
  const storage = Create_Mock_Storage({ [Porottoz_Ctx.legacy_storage_key]: JSON.stringify(legacy) });
  const mock_db = Create_Mock_Idx_Db();
  const ctx = new Porottoz_Ctx();
  ctx.db = mock_db;
  ctx.storage = storage;

  const count = await ctx.Migrate_Legacy_Budgets();
  assert.strictEqual(count, 2);
  assert.strictEqual(storage.getItem(Porottoz_Ctx.legacy_storage_key), null);

  const budgets = await ctx.Load_Budgets();
  assert.strictEqual(budgets.length, 2);
  assert.strictEqual(budgets[0].title, "First");
  assert.ok(budgets[0].id);
  assert.strictEqual(budgets[1].id, "second-id");

  // Keeps legacy key intact when save fails so no data is lost
  const fail_storage = Create_Mock_Storage({ [Porottoz_Ctx.legacy_storage_key]: JSON.stringify(legacy) });
  const fail_ctx = new Porottoz_Ctx();
  fail_ctx.db = Create_Mock_Idx_Db({ fail_save: true });
  fail_ctx.storage = fail_storage;

  const failed_count = await fail_ctx.Migrate_Legacy_Budgets();
  assert.strictEqual(failed_count, 0);
  assert.ok(fail_storage.getItem(Porottoz_Ctx.legacy_storage_key));

  // Corrupt JSON does not throw
  const bad_storage = Create_Mock_Storage({ [Porottoz_Ctx.legacy_storage_key]: "{bad-json" });
  const bad_ctx = new Porottoz_Ctx();
  bad_ctx.db = Create_Mock_Idx_Db();
  bad_ctx.storage = bad_storage;

  const bad_count = await bad_ctx.Migrate_Legacy_Budgets();
  assert.strictEqual(bad_count, 0);
}

async function Test_Load_Budgets()
{
  const mock_db = Create_Mock_Idx_Db();
  const ctx = new Porottoz_Ctx();
  await ctx.Init(mock_db, Create_Mock_Storage());

  // Empty store returns empty array
  const empty = await ctx.Load_Budgets();
  assert.deepStrictEqual(empty, []);

  // Returns records sorted by created_at ascending regardless of key order
  await mock_db.Save("budget", { id: "aaa", title: "Newer", date: 2000, balance: 100, reserve: 0, created_at: 200 });
  await mock_db.Save("budget", { id: "zzz", title: "Older", date: 1000, balance: 100, reserve: 0, created_at: 100 });

  const sorted = await ctx.Load_Budgets();
  assert.strictEqual(sorted.length, 2);
  assert.strictEqual(sorted[0].title, "Older");
  assert.strictEqual(sorted[1].title, "Newer");
}

async function Test_Save_Budget()
{
  const mock_db = Create_Mock_Idx_Db();
  const ctx = new Porottoz_Ctx();
  await ctx.Init(mock_db, Create_Mock_Storage());

  // Saves new budget with generated id and timestamps
  const saved = await ctx.Save_Budget({ title: "Trip", date: 1768435200000, balance: 300, reserve: 50 });
  assert.ok(saved.id);
  assert.ok(Number.isFinite(saved.created_at));
  assert.ok(Number.isFinite(saved.updated_at));

  // Updating preserves original created_at
  const original_created = saved.created_at;
  const updated = await ctx.Save_Budget({ ...saved, balance: 250 });
  assert.strictEqual(updated.id, saved.id);
  assert.strictEqual(updated.balance, 250);
  assert.strictEqual(updated.created_at, original_created);
}

async function Test_Delete_Budget()
{
  const mock_db = Create_Mock_Idx_Db();
  const ctx = new Porottoz_Ctx();
  await ctx.Init(mock_db, Create_Mock_Storage());

  const saved = await ctx.Save_Budget({ id: "del-1", title: "Temp", date: 1768435200000, balance: 10, reserve: 0 });
  assert.strictEqual(await ctx.Delete_Budget(""), false);

  const deleted = await ctx.Delete_Budget(saved.id);
  assert.strictEqual(deleted, true);
  assert.deepStrictEqual(mock_db.delete_calls, [{ table_name: "budget", ids: ["del-1"] }]);

  const remaining = await ctx.Load_Budgets();
  assert.strictEqual(remaining.length, 0);
}
