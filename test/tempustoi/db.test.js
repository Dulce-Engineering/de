import { test } from 'node:test';
import assert from 'node:assert';
import DB_SCHEMA from '../../public/app/tempustoi/db/schema.js';
import Idx_Db from '../../public/lib/Idx_Db.js';

test('DB_SCHEMA structure', Test_Schema_Structure);
test('Idx_Db.New() with TempusToi schema', Test_Idx_Db_New);
test('DB_SCHEMA.On_Upgrade_Needed() v1 and v2 to v3', Test_Schema_Upgrade_To_V3);
test('Idx_Db event and timer CRUD flow', Test_Event_Crud_And_Migration);

function Create_Mock_IndexedDB()
{
  const stores = new Map();

  function Make_Request(executor)
  {
    const req = { result: undefined, error: null, onsuccess: null, onerror: null };
    queueMicrotask(() =>
    {
      try
      {
        req.result = executor();
        if (req.onsuccess) req.onsuccess({ target: req });
      }
      catch (err)
      {
        req.error = err;
        if (req.onerror) req.onerror({ target: req });
      }
    });
    return req;
  }

  function Make_Object_Store(name)
  {
    const data = stores.get(name);
    return {
      put(item)
      {
        return Make_Request(() =>
        {
          data.set(item.id, structuredClone(item));
          return item.id;
        });
      },
      add(item)
      {
        return Make_Request(() =>
        {
          if (data.has(item.id)) throw new Error('ConstraintError');
          data.set(item.id, structuredClone(item));
          return item.id;
        });
      },
      get(id)
      {
        return Make_Request(() => data.get(id));
      },
      getAll()
      {
        return Make_Request(() => Array.from(data.values()).map(v => structuredClone(v)));
      },
      delete(id)
      {
        return Make_Request(() =>
        {
          data.delete(id);
          return undefined;
        });
      },
      clear()
      {
        return Make_Request(() =>
        {
          data.clear();
          return undefined;
        });
      }
    };
  }

  const db_handle =
  {
    objectStoreNames:
    {
      contains(name)
      {
        return stores.has(name);
      }
    },
    createObjectStore(name)
    {
      stores.set(name, new Map());
      return Make_Object_Store(name);
    },
    transaction(store_names)
    {
      return {
        objectStore(name)
        {
          return Make_Object_Store(name);
        }
      };
    }
  };

  return {
    open(name, version)
    {
      const req = {
        result: db_handle,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null
      };
      queueMicrotask(() =>
      {
        if (req.onupgradeneeded)
        {
          req.onupgradeneeded({
            oldVersion: 0,
            newVersion: version,
            target: { result: db_handle, transaction: db_handle.transaction([]) }
          });
        }
        if (req.onsuccess) req.onsuccess({ target: req });
      });
      return req;
    }
  };
}

function Test_Schema_Structure()
{
  assert.strictEqual(DB_SCHEMA.name, 'tempustoi');
  assert.strictEqual(DB_SCHEMA.version, 3);
  assert.ok(DB_SCHEMA.stores.event);
  assert.strictEqual(DB_SCHEMA.stores.event.keyPath, 'id');
  assert.strictEqual(DB_SCHEMA.stores.event.autoIncrement, false);
  assert.ok(DB_SCHEMA.stores.task);
  assert.strictEqual(DB_SCHEMA.stores.task.keyPath, 'id');
  assert.strictEqual(DB_SCHEMA.stores.task.autoIncrement, false);
  assert.ok(DB_SCHEMA.stores.timer);
  assert.strictEqual(DB_SCHEMA.stores.timer.keyPath, 'id');
  assert.strictEqual(DB_SCHEMA.stores.timer.autoIncrement, false);
  assert.deepStrictEqual(DB_SCHEMA.stores.timer.fields, {
    id: 'string',
    title: 'string',
    description: 'string',
    time: 'int'
  });
}

async function Test_Idx_Db_New()
{
  const prev_indexedDB = globalThis.indexedDB;
  globalThis.indexedDB = Create_Mock_IndexedDB();
  try
  {
    const db = await Idx_Db.New(DB_SCHEMA);
    assert.strictEqual(db.schema, DB_SCHEMA);
    assert.strictEqual(db.db.objectStoreNames.contains('event'), true);
    assert.strictEqual(db.db.objectStoreNames.contains('task'), true);
    assert.strictEqual(db.db.objectStoreNames.contains('timer'), true);
  }
  finally
  {
    globalThis.indexedDB = prev_indexedDB;
  }
}

function Test_Schema_Upgrade_To_V3()
{
  // Upgrade from v1 creates task and timer without altering event
  const created_v1 = [];
  const existing_v1 = new Set(['event']);
  const mock_db_v1 =
  {
    objectStoreNames: { contains(name) { return existing_v1.has(name); } },
    createObjectStore(name) { existing_v1.add(name); created_v1.push(name); }
  };

  Idx_Db.On_Upgrade_Needed({ oldVersion: 1, target: { result: mock_db_v1, transaction: null } }, DB_SCHEMA);

  assert.deepStrictEqual(created_v1, ['task', 'timer']);
  assert.strictEqual(existing_v1.has('event'), true);
  assert.strictEqual(existing_v1.has('task'), true);
  assert.strictEqual(existing_v1.has('timer'), true);

  // Upgrade from v2 creates timer only (no migration of existing events)
  const created_v2 = [];
  const existing_v2 = new Set(['event', 'task']);
  const mock_db_v2 =
  {
    objectStoreNames: { contains(name) { return existing_v2.has(name); } },
    createObjectStore(name) { existing_v2.add(name); created_v2.push(name); }
  };

  Idx_Db.On_Upgrade_Needed({ oldVersion: 2, target: { result: mock_db_v2, transaction: null } }, DB_SCHEMA);

  assert.deepStrictEqual(created_v2, ['timer']);
  assert.strictEqual(existing_v2.has('event'), true);
  assert.strictEqual(existing_v2.has('task'), true);
  assert.strictEqual(existing_v2.has('timer'), true);
}

async function Test_Event_Crud_And_Migration()
{
  const prev_indexedDB = globalThis.indexedDB;
  globalThis.indexedDB = Create_Mock_IndexedDB();
  try
  {
    const db = await Idx_Db.New(DB_SCHEMA);

    const legacy_timers =
    [
      { id: 't1', title: 'Sprint', time: 1700000000000, recurrence: { rate: 0 } },
      { id: 't2', title: 'Standup', time: 1700003600000, recurrence: { rate: 1, scale: 'SCALE_DAY' } }
    ];

    for (const timer of legacy_timers)
    {
      await Idx_Db.Put(db.db, 'event', timer);
    }

    const all = await db.Get_All('event');
    assert.strictEqual(all.length, 2);
    assert.strictEqual(all[0].title, 'Sprint');

    await db.Delete('event', ['t1']);
    const remaining = await db.Get_All('event');
    assert.strictEqual(remaining.length, 1);
    assert.strictEqual(remaining[0].id, 't2');

    await db.Clear_Table('event');
    const empty = await db.Get_All('event');
    assert.strictEqual(empty.length, 0);

    // Timer store CRUD
    const duration_timer = { id: 'dt1', title: 'Focus Sprint', description: 'Deep work', time: 1500000 };
    await Idx_Db.Put(db.db, 'timer', duration_timer);
    const saved_timers = await db.Get_All('timer');
    assert.strictEqual(saved_timers.length, 1);
    assert.deepStrictEqual(saved_timers[0], duration_timer);

    await db.Delete('timer', ['dt1']);
    const after_delete = await db.Get_All('timer');
    assert.strictEqual(after_delete.length, 0);
  }
  finally
  {
    globalThis.indexedDB = prev_indexedDB;
  }
}
