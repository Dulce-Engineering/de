/**
 * @file ctx.js — IndexedDB storage context and automatic `localStorage` migration
 * layer for the Porottoz budgeting PWA.
 *
 * Wraps `Idx_Db` (`public/lib/Idx_Db.js`) with clean async CRUD methods for budgets
 * and transparently migrates any pre-existing `localStorage["porottoz-budgets"]`
 * records into IndexedDB on first load without data loss.
 *
 * @module app/porottoz/lib/ctx
 */

import Idx_Db from "../../../lib/Idx_Db.js";
import DB_SCHEMA from "../db/schema.js";

const BUDGET_STORE = "budget";
const LEGACY_STORAGE_KEY = "porottoz-budgets";

/**
 * Manages Porottoz's IndexedDB persistence and legacy `localStorage` migration.
 *
 * @class Porottoz_Ctx
 * @property {Object|null} db - Active `Idx_Db` instance (or test double).
 * @property {Storage|null} storage - Legacy `localStorage` reference used only during one-time migration.
 */
export class Porottoz_Ctx
{
  static budget_store = BUDGET_STORE;
  static legacy_storage_key = LEGACY_STORAGE_KEY;

  /**
   * Creates a new Porottoz storage context.
   */
  constructor()
  {
    this.db = null;
    this.storage = null;
  }

  /**
   * Opens the Porottoz IndexedDB database and runs one-time migration from
   * `localStorage` if legacy budgets exist.
   *
   * @async
   * @param {Object|null} [db_override=null] - Optional mock `Idx_Db` instance for unit tests.
   * @param {Storage|null} [storage_override=null] - Optional `localStorage` stub for unit tests.
   * @returns {Promise<Object>} Opened `Idx_Db` instance.
   */
  async Init(db_override = null, storage_override = null)
  {
    if (storage_override !== null)
    {
      this.storage = storage_override;
    }
    else if (typeof window !== "undefined" && window.localStorage)
    {
      this.storage = window.localStorage;
    }

    if (db_override)
    {
      this.db = db_override;
    }
    else if (!this.db)
    {
      this.db = await Idx_Db.New(DB_SCHEMA);
    }

    await this.Migrate_Legacy_Budgets();

    return this.db;
  }

  /**
   * Migrates any saved budgets from legacy `localStorage["porottoz-budgets"]` into
   * IndexedDB. Preserves original display order via sequential `created_at` timestamps
   * and clears the legacy key only after all records persist cleanly.
   *
   * @async
   * @returns {Promise<number>} Number of legacy budget records migrated.
   */
  async Migrate_Legacy_Budgets()
  {
    let migrated_count = 0;

    if (this.db && this.storage)
    {
      let raw_json = null;
      try
      {
        raw_json = this.storage.getItem(LEGACY_STORAGE_KEY);
      }
      catch (err)
      {
        console.error("Porottoz_Ctx.Migrate_Legacy_Budgets(): Failed to read legacy storage:", err);
      }

      if (raw_json)
      {
        let parsed = null;
        try
        {
          parsed = JSON.parse(raw_json);
        }
        catch (err)
        {
          console.error("Porottoz_Ctx.Migrate_Legacy_Budgets(): Failed to parse legacy budgets:", err);
        }

        if (Array.isArray(parsed))
        {
          const base_ts = Date.now();
          let all_saved = true;

          for (let i = 0; i < parsed.length; i++)
          {
            const raw_item = parsed[i];
            if (raw_item && typeof raw_item === "object")
            {
              const record =
              {
                ...raw_item,
                id: raw_item.id || crypto.randomUUID(),
                created_at: Number.isFinite(raw_item.created_at) ? raw_item.created_at : (base_ts + i),
                updated_at: base_ts
              };
              const saved_id = await this.db.Save(BUDGET_STORE, record);
              if (saved_id)
              {
                migrated_count++;
              }
              else
              {
                all_saved = false;
              }
            }
          }

          if (all_saved)
          {
            try
            {
              this.storage.removeItem(LEGACY_STORAGE_KEY);
            }
            catch (err)
            {
              console.error("Porottoz_Ctx.Migrate_Legacy_Budgets(): Failed to clear legacy key:", err);
            }
          }
        }
      }
    }

    return migrated_count;
  }

  /**
   * Loads all stored budgets from IndexedDB, ordered by `created_at` ascending
   * (preserving creation order regardless of UUID key ordering).
   *
   * @async
   * @returns {Promise<Array<Object>>} Ordered array of budget records.
   */
  async Load_Budgets()
  {
    let budgets = [];

    if (this.db)
    {
      const rows = await this.db.Get_All(BUDGET_STORE);
      if (Array.isArray(rows))
      {
        budgets = rows.slice().sort(Porottoz_Ctx.Compare_Budgets);
      }
    }

    return budgets;
  }

  /**
   * Comparator that orders budgets by `created_at` ascending, falling back to `date`.
   *
   * @param {Object} a - First budget record.
   * @param {Object} b - Second budget record.
   * @returns {number} Negative, zero, or positive sort value.
   */
  static Compare_Budgets(a, b)
  {
    const a_ts = Number.isFinite(a?.created_at) ? a.created_at : (Number(a?.date) || 0);
    const b_ts = Number.isFinite(b?.created_at) ? b.created_at : (Number(b?.date) || 0);
    const res = a_ts - b_ts;
    return res;
  }

  /**
   * Inserts or updates a budget record in IndexedDB, populating `id`, `created_at`,
   * and `updated_at` timestamps automatically.
   *
   * @async
   * @param {Object} budget - Budget data object (`{ id?, title, date, balance, reserve }`).
   * @returns {Promise<Object|null>} Saved budget record, or `null` if database is unavailable.
   */
  async Save_Budget(budget)
  {
    let res = null;

    if (this.db && budget && typeof budget === "object")
    {
      const now_ms = Date.now();
      const record =
      {
        ...budget,
        id: budget.id || crypto.randomUUID(),
        created_at: Number.isFinite(budget.created_at) ? budget.created_at : now_ms,
        updated_at: now_ms
      };

      const saved_id = await this.db.Save(BUDGET_STORE, record);
      if (saved_id)
      {
        res = record;
      }
    }

    return res;
  }

  /**
   * Deletes a single budget record by ID from IndexedDB.
   *
   * @async
   * @param {string} id - Budget record ID.
   * @returns {Promise<boolean>} `true` when deleted, `false` otherwise.
   */
  async Delete_Budget(id)
  {
    let res = false;

    if (this.db && id)
    {
      await this.db.Delete(BUDGET_STORE, [id]);
      res = true;
    }

    return res;
  }
}

const ctx = new Porottoz_Ctx();
export default ctx;
