const DB_SCHEMA =
{
  name: "tempustoi",
  version: 1,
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
    }
  }
};

export default DB_SCHEMA;
