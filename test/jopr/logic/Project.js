import assert from 'node:assert/strict';
import { test } from 'node:test';
import Project from '../../../public/app/jopr/lib/Project.js';
import Profile from '../../../public/app/jopr/lib/Profile.js';

test('Project.Save()', Test_Save);
test('Project.Select_Active()', Test_Select_Active);

async function Test_Save()
{
  // Scenario 1: Save with explicit profile_id trims strings and persists profile_id
  {
    const ctx = Create_Mock_Ctx({
      profiles: [
        { id: 1, title: 'Active Profile', active: true },
        { id: 2, title: 'Secondary Profile', active: false }
      ],
      projects: []
    });

    const saved_id = await Project.Save(ctx, {
      profile_id: 2,
      title: '  TempusToi  ',
      url: ' https://example.com ',
      description: '  Visual timer PWA  ',
      tech: '  JS, HTML, CSS  '
    });

    assert.ok(saved_id, 'Should return saved project ID');
    const saved = await Project.Select_By_Id(ctx, saved_id);
    assert.strictEqual(saved.profile_id, 2);
    assert.strictEqual(saved.title, 'TempusToi');
    assert.strictEqual(saved.url, 'https://example.com');
    assert.strictEqual(saved.description, 'Visual timer PWA');
    assert.strictEqual(saved.tech, 'JS, HTML, CSS');
  }

  // Scenario 2: Save without profile_id falls back to active profile
  {
    const ctx = Create_Mock_Ctx({
      profiles: [
        { id: 1, title: 'Inactive Profile', active: false },
        { id: 2, title: 'Active Profile', active: true }
      ],
      projects: []
    });

    const saved_id = await Project.Save(ctx, {
      title: 'JOPR',
      url: '',
      description: null,
      tech: 'Vanilla JS'
    });

    const saved = await Project.Select_By_Id(ctx, saved_id);
    assert.strictEqual(saved.profile_id, 2);
    assert.strictEqual(saved.title, 'JOPR');
    assert.strictEqual(saved.url, null);
  }

  // Scenario 3: Save returns null when no profile_id and no active profile exists
  {
    const ctx = Create_Mock_Ctx({ profiles: [], projects: [] });
    const saved_id = await Project.Save(ctx, { title: 'Orphan Project' });
    assert.strictEqual(saved_id, null);
    assert.strictEqual(ctx.db.store.projects.length, 0);
  }
}

async function Test_Select_Active()
{
  // Scenario 1: Returns only projects belonging to the active profile
  {
    const ctx = Create_Mock_Ctx({
      profiles: [
        { id: 1, title: 'Profile 1', active: false },
        { id: 2, title: 'Profile 2', active: true }
      ],
      projects: [
        { id: 10, profile_id: 1, title: 'P1 Project' },
        { id: 11, profile_id: 2, title: 'P2 Project A' },
        { id: 12, profile_id: 2, title: 'P2 Project B' }
      ]
    });

    const active_projects = await Project.Select_Active(ctx);
    assert.strictEqual(active_projects.length, 2);
    assert.ok(active_projects.every(p => p.profile_id === 2));
  }

  // Scenario 2: Returns empty array when no active profile exists
  {
    const ctx = Create_Mock_Ctx({
      profiles: [],
      projects: [{ id: 10, profile_id: 1, title: 'P1 Project' }]
    });

    const active_projects = await Project.Select_Active(ctx);
    assert.deepStrictEqual(active_projects, []);
  }
}

function Create_Mock_Db(initial_records = {})
{
  let next_id = 100;
  const store = {
    profiles: JSON.parse(JSON.stringify(initial_records.profiles || [])),
    projects: JSON.parse(JSON.stringify(initial_records.projects || []))
  };

  return {
    store,
    async Select_By_Id(table_name, id)
    {
      const items = store[table_name] || [];
      const found = items.find(item => item.id == id);
      return found ? JSON.parse(JSON.stringify(found)) : null;
    },
    async Select(table_name, where_fn, order_by_fn)
    {
      const items = store[table_name] || [];
      const result = where_fn ? items.filter(where_fn) : [...items];
      if (order_by_fn) result.sort(order_by_fn);
      return JSON.parse(JSON.stringify(result));
    },
    async Select_First(table_name, where_fn)
    {
      const items = store[table_name] || [];
      const found = where_fn ? items.find(where_fn) : items[0];
      return found ? JSON.parse(JSON.stringify(found)) : null;
    },
    async Save(table_name, item)
    {
      if (!store[table_name]) store[table_name] = [];
      const copy = JSON.parse(JSON.stringify(item));
      if (copy.id != null && copy.id != undefined)
      {
        const index = store[table_name].findIndex(i => i.id == copy.id);
        if (index >= 0)
        {
          store[table_name][index] = copy;
          return copy.id;
        }
      }
      copy.id = ++next_id;
      store[table_name].push(copy);
      return copy.id;
    },
    async Delete(table_name, ids)
    {
      if (!store[table_name]) return false;
      const initial_len = store[table_name].length;
      store[table_name] = store[table_name].filter(i => !ids.includes(i.id));
      return store[table_name].length < initial_len;
    }
  };
}

function Create_Mock_Ctx(initial_records = {})
{
  const db = Create_Mock_Db(initial_records);
  return {
    db,
    Profile,
    Project
  };
}
