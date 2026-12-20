const DB_SCHEMA =
{
  name: "tempustoi",
  version: 2,
  stores:
  {
    event:
    {
      keyPath: "id",
      autoIncrement: false,
      fields:
      {
        id: "string",
        calendar_id: "string",
        sequence: "int",
        updated_at: "int",
        title: "string",
        time: "int",
        description: "string",
        recurrence: "object",
        triggered: "bool"
      }
    },
    task:
    {
      keyPath: "id",
      autoIncrement: false,
      fields:
      {
        id: "string",
        title: "string",
        description: "string",
        created_at: "int",
        updated_at: "int",
        completed_at: "int"
      }
    }
  },

  /**
   * Handles IndexedDB schema upgrades for TempusToi.
   *
   * @param {IDBVersionChangeEvent} event - Upgrade event.
   * @param {Object} schema - Database schema definition.
   * @param {typeof import("/lib/Idx_Db.js").default} db_class - Idx_Db helper class.
   */
  On_Upgrade_Needed(event, schema, db_class)
  {
    const idxdb = event.target.result;
    switch (event.oldVersion)
    {
      case 0:
        db_class.Create_Tables(idxdb, schema);
        break;

      case 1:
        db_class.Create_Table(idxdb, schema, "task");
        break;
    }
  }
};

export default DB_SCHEMA;
