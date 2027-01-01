/**
 * @file schema.js — IndexedDB schema definition and version upgrade hook for the
 * Porottoz budgeting PWA.
 *
 * Follows the shared `Idx_Db` (`public/lib/Idx_Db.js`) schema convention used across
 * Dulce Engineering PWAs (`jopr`, `tempustoi`).
 *
 * @module app/porottoz/db/schema
 */

const DB_SCHEMA =
{
  name: "porottoz",
  version: 1,
  stores:
  {
    budget:
    {
      keyPath: "id",
      autoIncrement: false,
      fields:
      {
        id: "string",
        title: "string",
        date: "int",
        balance: "number",
        reserve: "number",
        created_at: "int",
        updated_at: "int"
      }
    }
  },

  /**
   * Handles IndexedDB schema upgrades for Porottoz.
   *
   * @param {IDBVersionChangeEvent} event - IndexedDB upgrade event.
   * @param {Object} schema - Database schema definition.
   * @param {typeof import("/lib/Idx_Db.js").default} db_class - `Idx_Db` helper class.
   * @returns {void}
   */
  On_Upgrade_Needed(event, schema, db_class)
  {
    const idxdb = event.target.result;
    switch (event.oldVersion)
    {
      case 0:
        db_class.Create_Tables(idxdb, schema);
        break;
    }
  }
};

export default DB_SCHEMA;
