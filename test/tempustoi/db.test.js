import { test } from 'node:test';
import assert from 'node:assert';
import DB_SCHEMA from '../../public/app/tempustoi/db/schema.js';
import Idx_Db from '../../public/lib/Idx_Db.js';

test('DB_SCHEMA structure', Test_Schema_Structure);
test('Idx_Db.New() with TempusToi schema', Test_Idx_Db_New);
test('DB_SCHEMA.On_Upgrade_Needed() v1 to v2', Test_Schema_Upgrade_V1_To_V2);
test('Idx_Db event CRUD and migration flow', Test_Event_Crud_And_Migration);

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
  assert.strictEqual(DB_SCHEMA.version, 2);
  assert.ok(DB_SCHEMA.stores.event);
  assert.strictEqual(DB_SCHEMA.stores.event.keyPath, 'id');
  assert.strictEqual(DB_SCHEMA.stores.event.autoIncrement, false);
  assert.ok(DB_SCHEMA.stores.task);
  assert.strictEqual(DB_SCHEMA.stores.task.keyPath, 'id');
  assert.strictEqual(DB_SCHEMA.stores.task.autoIncrement, false);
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
  }
  finally
  {
    globalThis.indexedDB = prev_indexedDB;
  }
}

function Test_Schema_Upgrade_V1_To_V2()
{
  const created = [];
  const existing = new Set(['event']);
  const mock_db =
  {
    objectStoreNames:
    {
      contains(name)
      {
        return existing.has(name);
      }
    },
    createObjectStore(name)
    {
      existing.add(name);
      created.push(name);
    }
  };

  Idx_Db.On_Upgrade_Needed({ oldVersion: 1, target: { result: mock_db, transaction: null } }, DB_SCHEMA);

  assert.deepStrictEqual(created, ['task']);
  assert.strictEqual(existing.has('event'), true);
  assert.strictEqual(existing.has('task'), true);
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
  }
  finally
  {
    globalThis.indexedDB = prev_indexedDB;
  }
}
