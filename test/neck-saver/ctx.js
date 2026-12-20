import assert from "node:assert/strict";
import { test } from "node:test";
import NeckSaverCtx from "../../public/app/neck-saver/lib/ctx.js";

test("NeckSaverCtx.Load()", Test_Load);
test("NeckSaverCtx.Save()", Test_Save);
test("NeckSaverCtx.Clear()", Test_Clear);

function Create_Memory_Storage()
{
  const map = new Map();
  const res =
  {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, val) { map.set(key, String(val)); },
    removeItem(key) { map.delete(key); }
  };
  return res;
}

function Test_Load()
{
  const store = Create_Memory_Storage();
  const defaults = NeckSaverCtx.Load(store);
  assert.deepStrictEqual(defaults, { selected_month: "", selected_movie_id: "all" });

  store.setItem(NeckSaverCtx.STORAGE_KEY, "{bad-json");
  const fallback = NeckSaverCtx.Load(store);
  assert.deepStrictEqual(fallback, { selected_month: "", selected_movie_id: "all" });
}

function Test_Save()
{
  const store = Create_Memory_Storage();
  const saved = NeckSaverCtx.Save({ selected_month: "2027-01", selected_movie_id: "20179" }, store);
  assert.deepStrictEqual(saved, { selected_month: "2027-01", selected_movie_id: "20179" });

  const merged = NeckSaverCtx.Save({ selected_movie_id: "all" }, store);
  assert.deepStrictEqual(merged, { selected_month: "2027-01", selected_movie_id: "all" });
  assert.deepStrictEqual(NeckSaverCtx.Load(store), { selected_month: "2027-01", selected_movie_id: "all" });
}

function Test_Clear()
{
  const store = Create_Memory_Storage();
  NeckSaverCtx.Save({ selected_month: "2026-12" }, store);
  NeckSaverCtx.Clear(store);
  assert.deepStrictEqual(NeckSaverCtx.Load(store), { selected_month: "", selected_movie_id: "all" });
}
