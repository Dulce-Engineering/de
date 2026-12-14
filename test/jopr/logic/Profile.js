import assert from 'node:assert/strict';
import { test } from 'node:test';
import Profile from '../../../public/app/jopr/lib/Profile.js';
import Project from '../../../public/app/jopr/lib/Project.js';

test('Profile.Copy()', Test_Copy);
test('Profile.Delete()', Test_Delete);
test('Profile.Export()', Test_Export);
test('Profile.Export_All()', Test_Export_All);
test('Profile.Import()', Test_Import);

async function Test_Copy()
{
  // Scenario 1: Standard copy with career and education records
  {
    const initial_data = Get_Test_Fixture_Data();
    const ctx = Create_Mock_Ctx(initial_data);

    const orig_profile_id = 1;
    const new_profile_id = await Profile.Copy(ctx, orig_profile_id);

    assert.ok(new_profile_id, 'Copy should return a valid new profile ID');
    assert.notStrictEqual(new_profile_id, orig_profile_id, 'New profile ID must be distinct from original');

    const copied_profile = await Profile.Select_By_Id(ctx, new_profile_id);
    assert.ok(copied_profile, 'Copied profile must exist in the database');
    assert.strictEqual(copied_profile.title, 'Copy of Full Stack Developer', 'Title should be prefixed with "Copy of "');
    assert.strictEqual(copied_profile.active, false, 'Copied profile should not be active');
    assert.strictEqual(copied_profile.name, 'Alice Smith', 'Name should be preserved');
    assert.strictEqual(copied_profile.email, 'alice@example.com', 'Email should be preserved');
    assert.strictEqual(copied_profile.phone, '0400000000', 'Phone should be preserved');
    assert.strictEqual(copied_profile.address, '123 Main St', 'Address should be preserved');
    assert.strictEqual(copied_profile.url, 'https://alice.example.com', 'URL should be preserved');
    assert.strictEqual(copied_profile.residency_status, 'Citizen', 'Residency status should be preserved');
    assert.strictEqual(copied_profile.seek_url, 'https://seek.com/alice', 'Seek URL should be preserved');
    assert.strictEqual(copied_profile.linkedin_url, 'https://linkedin.com/in/alice', 'LinkedIn URL should be preserved');

    assert.deepStrictEqual(copied_profile.personal_summary, initial_data.profiles[0].personal_summary);
    assert.deepStrictEqual(copied_profile.skills, initial_data.profiles[0].skills);
    assert.deepStrictEqual(copied_profile.interests, initial_data.profiles[0].interests);

    // Verify arrays are cloned and not shared by reference
    const orig_profile = await Profile.Select_By_Id(ctx, orig_profile_id);
    assert.strictEqual(orig_profile.active, true, 'Original profile must remain active');

    // Verify career jobs duplication
    const copied_jobs = await Profile.Job_Select(ctx, j => j.profile_id == new_profile_id);
    assert.strictEqual(copied_jobs.length, 2, 'Should copy exactly 2 career jobs belonging to profile 1');
    assert.ok(copied_jobs.every(j => j.profile_id == new_profile_id && j.id != 101 && j.id != 102), 'Copied jobs must have new IDs and point to new profile');
    const tech_corp_job = copied_jobs.find(j => j.company_name === 'Tech Corp');
    assert.ok(tech_corp_job, 'Tech Corp job should be copied');
    assert.strictEqual(tech_corp_job.role_titles, 'Senior Software Engineer');
    assert.strictEqual(tech_corp_job.tech, 'JavaScript, C#');

    // Verify education records duplication
    const copied_edus = await Profile.Edu_Select(ctx, e => e.profile_id == new_profile_id);
    assert.strictEqual(copied_edus.length, 1, 'Should copy exactly 1 education record belonging to profile 1');
    assert.ok(copied_edus.every(e => e.profile_id == new_profile_id && e.id != 201), 'Copied education must have a new ID and point to new profile');
    assert.strictEqual(copied_edus[0].title, 'BSc Computer Science');
    assert.strictEqual(copied_edus[0].institution, 'University of Sydney');

    // Verify project records duplication
    const copied_projects = await Project.Select(ctx, p => p.profile_id == new_profile_id);
    assert.strictEqual(copied_projects.length, 2, 'Should copy exactly 2 projects belonging to profile 1');
    assert.ok(copied_projects.every(p => p.profile_id == new_profile_id && p.id != 301 && p.id != 302), 'Copied projects must have new IDs and point to new profile');
    assert.ok(copied_projects.some(p => p.title === 'TempusToi'), 'TempusToi project should be copied');

    // Verify unrelated profile data is untouched
    const other_profile_jobs = await Profile.Job_Select(ctx, j => j.profile_id == 2);
    assert.strictEqual(other_profile_jobs.length, 1, 'Profile 2 jobs should remain unaffected');
    const other_profile_edus = await Profile.Edu_Select(ctx, e => e.profile_id == 2);
    assert.strictEqual(other_profile_edus.length, 1, 'Profile 2 education should remain unaffected');
    const other_profile_projects = await Project.Select(ctx, p => p.profile_id == 2);
    assert.strictEqual(other_profile_projects.length, 1, 'Profile 2 projects should remain unaffected');
  }

  // Scenario 2: Fallback title when original profile title is null/empty
  {
    const fixture = {
      profiles: [
        { id: 10, title: null, name: 'Bob Roberts', active: true },
        { id: 20, title: '', name: null, active: false }
      ],
      career: [],
      education: []
    };
    const ctx = Create_Mock_Ctx(fixture);

    const bob_copy_id = await Profile.Copy(ctx, 10);
    const bob_copy = await Profile.Select_By_Id(ctx, bob_copy_id);
    assert.strictEqual(bob_copy.title, 'Copy of Bob Roberts', 'Fallback to profile name if title is null');

    const untitled_copy_id = await Profile.Copy(ctx, 20);
    const untitled_copy = await Profile.Select_By_Id(ctx, untitled_copy_id);
    assert.strictEqual(untitled_copy.title, 'Copy of Untitled Profile', 'Fallback to Untitled Profile if title and name are missing');
  }

  // Scenario 3: Copying a non-existent profile returns null
  {
    const ctx = Create_Mock_Ctx({ profiles: [], career: [], education: [] });
    const result = await Profile.Copy(ctx, 99999);
    assert.strictEqual(result, null, 'Copying non-existent profile ID should return null');
  }

  // Scenario 4: Copying a profile with no career and no education records
  {
    const fixture = {
      profiles: [{ id: 5, title: 'Blank Slate', name: 'Fresh User', active: true }],
      career: [],
      education: []
    };
    const ctx = Create_Mock_Ctx(fixture);

    const copied_id = await Profile.Copy(ctx, 5);
    assert.ok(copied_id, 'Profile copy without jobs or education should succeed');
    const copied = await Profile.Select_By_Id(ctx, copied_id);
    assert.strictEqual(copied.title, 'Copy of Blank Slate');

    const jobs = await Profile.Job_Select(ctx, j => j.profile_id == copied_id);
    assert.strictEqual(jobs.length, 0);
    const edus = await Profile.Edu_Select(ctx, e => e.profile_id == copied_id);
    assert.strictEqual(edus.length, 0);
  }

  // Scenario 5: Database save failure handling
  {
    const ctx = Create_Mock_Ctx({
      profiles: [{ id: 1, title: 'Test Profile', active: true }],
      career: [],
      education: []
    });
    // Simulate database save failure
    ctx.db.Save = async () => null;

    const result = await Profile.Copy(ctx, 1);
    assert.strictEqual(result, null, 'Should return null if saving the cloned profile fails');
  }
}

async function Test_Delete()
{
  // Scenario 1: Deleting a profile cascades to its career, education, and project records
  {
    const ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());

    const is_deleted = await Profile.Delete(ctx, 1);
    assert.strictEqual(is_deleted, true, 'Should return true when profile is deleted');

    assert.strictEqual(await Profile.Select_By_Id(ctx, 1), null, 'Deleted profile should be removed');
    assert.strictEqual((await Profile.Job_Select(ctx, j => j.profile_id == 1)).length, 0, 'Associated career records should be deleted');
    assert.strictEqual((await Profile.Edu_Select(ctx, e => e.profile_id == 1)).length, 0, 'Associated education records should be deleted');
    assert.strictEqual((await Project.Select(ctx, p => p.profile_id == 1)).length, 0, 'Associated project records should be deleted');

    // Verify other profile is promoted to active and its associated records remain intact
    const remaining_profile = await Profile.Select_By_Id(ctx, 2);
    assert.ok(remaining_profile, 'Other profile should remain intact');
    assert.strictEqual(remaining_profile.active, true, 'Remaining profile should be promoted to active when active profile is deleted');
    const active_profile = await Profile.Select_Active(ctx);
    assert.strictEqual(active_profile?.id, 2, 'Select_Active should return the promoted profile');
    assert.strictEqual((await Profile.Job_Select(ctx, j => j.profile_id == 2)).length, 1, 'Other profile career should remain intact');
    assert.strictEqual((await Profile.Edu_Select(ctx, e => e.profile_id == 2)).length, 1, 'Other profile education should remain intact');
    assert.strictEqual((await Project.Select(ctx, p => p.profile_id == 2)).length, 1, 'Other profile projects should remain intact');

    // Deleting the last remaining profile succeeds cleanly when 0 profiles remain
    const last_deleted = await Profile.Delete(ctx, 2);
    assert.strictEqual(last_deleted, true, 'Deleting last profile should succeed without error');
    assert.strictEqual(await Profile.Select_Active(ctx), null, 'Select_Active should return null when no profiles remain');
  }

  // Scenario 2: Deleting a non-existent profile returns false and leaves data untouched
  {
    const ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());

    const is_deleted = await Profile.Delete(ctx, 99999);
    assert.strictEqual(is_deleted, false, 'Deleting non-existent profile should return false');
    assert.strictEqual(ctx.db.store.profiles.length, 2);
    assert.strictEqual(ctx.db.store.career.length, 3);
    assert.strictEqual(ctx.db.store.education.length, 2);
    assert.strictEqual(ctx.db.store.projects.length, 3);
  }
}

async function Test_Export()
{
  // Scenario 1: Exports a single profile with all associated education, career (raw Unix ms dates), and projects
  {
    const ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());

    const exported = await Profile.Export(ctx, 1);
    assert.ok(exported, 'Should return export bundle for existing profile');
    assert.strictEqual(exported.employee_profile.id, 1);
    assert.strictEqual(exported.employee_profile.title, 'Full Stack Developer');
    assert.strictEqual(exported.education.length, 1);
    assert.strictEqual(exported.education[0].id, 201);
    assert.strictEqual(exported.job_history.length, 2);
    assert.ok(exported.job_history.every(j => j.profile_id == 1));
    assert.strictEqual(exported.job_history[0].start_date, 1600000000000);
    assert.strictEqual(exported.job_history[0].end_date, 1700000000000);
    assert.strictEqual(exported.projects.length, 2);
    assert.ok(exported.projects.every(p => p.profile_id == 1));
  }

  // Scenario 2: Exporting without ID defaults to active/first profile
  {
    const ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());

    const exported = await Profile.Export(ctx);
    assert.strictEqual(exported.employee_profile.id, 1);
    assert.strictEqual(exported.projects.length, 2);
  }

  // Scenario 3: Exporting non-existent profile returns null
  {
    const ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());
    assert.strictEqual(await Profile.Export(ctx, 99999), null);
  }
}

async function Test_Export_All()
{
  // Scenario 1: Exports all profiles with each profile's scoped education, job_history, and projects
  {
    const ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());

    const exported = await Profile.Export_All(ctx);
    assert.ok(exported);
    assert.strictEqual(exported.profiles.length, 2);

    const p1 = exported.profiles.find(p => p.employee_profile.id === 1);
    const p2 = exported.profiles.find(p => p.employee_profile.id === 2);
    assert.strictEqual(p1.education.length, 1);
    assert.strictEqual(p1.job_history.length, 2);
    assert.strictEqual(p1.projects.length, 2);
    assert.strictEqual(p2.education.length, 1);
    assert.strictEqual(p2.job_history.length, 1);
    assert.strictEqual(p2.job_history[0].end_date, null);
    assert.strictEqual(p2.projects.length, 1);
  }

  // Scenario 2: Returns null when no profiles exist
  {
    const ctx = Create_Mock_Ctx({ profiles: [], career: [], education: [], projects: [] });
    assert.strictEqual(await Profile.Export_All(ctx), null);
  }
}

async function Test_Import()
{
  // Scenario 1: Uploading a single exported profile always adds a new profile and preserves existing ones
  {
    const ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());
    const exported_single = await Profile.Export(ctx, 1);

    const added_ids = await Profile.Import(ctx, exported_single);
    assert.strictEqual(added_ids.length, 1);
    const new_id = added_ids[0];
    assert.notStrictEqual(new_id, 1, 'Imported profile must get a new ID and not overwrite original');

    const all_profiles = await Profile.Select_All(ctx);
    assert.strictEqual(all_profiles.length, 3, 'Existing 2 profiles plus 1 uploaded profile');

    // Existing active profile remains active; imported profile does not hijack active status
    const orig_profile = await Profile.Select_By_Id(ctx, 1);
    const new_profile = await Profile.Select_By_Id(ctx, new_id);
    assert.strictEqual(orig_profile.active, true);
    assert.strictEqual(new_profile.active, false);
    assert.strictEqual(new_profile.title, 'Full Stack Developer');

    // Child records are added with new IDs pointing to the newly created profile
    const new_edus = await Profile.Edu_Select(ctx, e => e.profile_id == new_id);
    const new_jobs = await Profile.Job_Select(ctx, j => j.profile_id == new_id);
    const new_projects = await Project.Select(ctx, p => p.profile_id == new_id);
    assert.strictEqual(new_edus.length, 1);
    assert.notStrictEqual(new_edus[0].id, 201);
    assert.strictEqual(new_jobs.length, 2);
    assert.ok(new_jobs.every(j => j.id != 101 && j.id != 102 && j.start_date > 0));
    assert.strictEqual(new_projects.length, 2);
    assert.ok(new_projects.every(p => p.id != 301 && p.id != 302));
  }

  // Scenario 2: Uploading a multi-profile Export_All bundle adds all profiles into a fresh DB
  {
    const source_ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());
    const exported_all = await Profile.Export_All(source_ctx);

    const target_ctx = Create_Mock_Ctx({ profiles: [], career: [], education: [], projects: [] });
    const added_ids = await Profile.Import(target_ctx, exported_all);
    assert.strictEqual(added_ids.length, 2);

    const imported_profiles = await Profile.Select_All(target_ctx);
    assert.strictEqual(imported_profiles.length, 2);
    assert.strictEqual(imported_profiles.filter(p => p.active).length, 1, 'Exactly one profile should be active');

    const p1_id = added_ids[0];
    const p2_id = added_ids[1];
    assert.strictEqual((await Profile.Job_Select(target_ctx, j => j.profile_id == p1_id)).length, 2);
    assert.strictEqual((await Profile.Edu_Select(target_ctx, e => e.profile_id == p1_id)).length, 1);
    assert.strictEqual((await Project.Select(target_ctx, p => p.profile_id == p1_id)).length, 2);
    assert.strictEqual((await Profile.Job_Select(target_ctx, j => j.profile_id == p2_id)).length, 1);
    assert.strictEqual((await Profile.Edu_Select(target_ctx, e => e.profile_id == p2_id)).length, 1);
    assert.strictEqual((await Project.Select(target_ctx, p => p.profile_id == p2_id)).length, 1);
  }

  // Scenario 3: Invalid / empty payload returns empty array without modifying DB
  {
    const ctx = Create_Mock_Ctx(Get_Test_Fixture_Data());
    assert.deepStrictEqual(await Profile.Import(ctx, null), []);
    assert.deepStrictEqual(await Profile.Import(ctx, {}), []);
    assert.strictEqual((await Profile.Select_All(ctx)).length, 2);
  }
}

function Get_Test_Fixture_Data()
{
  return {
    profiles: [
      {
        id: 1,
        title: 'Full Stack Developer',
        active: true,
        name: 'Alice Smith',
        email: 'alice@example.com',
        phone: '0400000000',
        address: '123 Main St',
        url: 'https://alice.example.com',
        residency_status: 'Citizen',
        seek_url: 'https://seek.com/alice',
        linkedin_url: 'https://linkedin.com/in/alice',
        personal_summary: ['Passionate software engineer', '10+ years experience'],
        skills: ['JavaScript', 'HTML5', 'CSS3', 'Node.js'],
        interests: ['Photography', 'Running']
      },
      {
        id: 2,
        title: 'Data Scientist',
        active: false,
        name: 'David Data',
        email: 'david@example.com'
      }
    ],
    career: [
      {
        id: 101,
        profile_id: 1,
        company_name: 'Tech Corp',
        role_titles: 'Senior Software Engineer',
        work_type: 'full-time',
        location: 'Sydney',
        tech: 'JavaScript, C#',
        responsibilities: 'Lead architecture',
        projects: 'PWA migration',
        start_date: 1600000000000,
        end_date: 1700000000000
      },
      {
        id: 102,
        profile_id: 1,
        company_name: 'Startup Inc',
        role_titles: 'Frontend Engineer',
        work_type: 'contract',
        location: 'Remote',
        tech: 'React, TypeScript',
        responsibilities: 'UI components',
        projects: 'Dashboard rewrite',
        start_date: 1500000000000,
        end_date: 1599999999000
      },
      {
        id: 103,
        profile_id: 2,
        company_name: 'Analytics Co',
        role_titles: 'Data Analyst',
        work_type: 'full-time',
        location: 'Melbourne',
        tech: 'Python, SQL',
        responsibilities: 'Data modeling',
        projects: 'BI dashboards',
        start_date: 1610000000000,
        end_date: null
      }
    ],
    education: [
      {
        id: 201,
        profile_id: 1,
        title: 'BSc Computer Science',
        institution: 'University of Sydney',
        year: 2015
      },
      {
        id: 202,
        profile_id: 2,
        title: 'MSc Statistics',
        institution: 'University of Melbourne',
        year: 2018
      }
    ],
    projects: [
      {
        id: 301,
        profile_id: 1,
        title: 'TempusToi',
        url: 'https://example.com/tempustoi',
        description: 'Visual countdown PWA',
        tech: 'JavaScript, HTML5, CSS3'
      },
      {
        id: 302,
        profile_id: 1,
        title: 'JOPR',
        url: 'https://example.com/jopr',
        description: 'Local-first job tracker',
        tech: 'Web Components, IndexedDB'
      },
      {
        id: 303,
        profile_id: 2,
        title: 'ML Pipeline',
        url: 'https://example.com/ml',
        description: 'Data forecasting toolkit',
        tech: 'Python, Pandas'
      }
    ]
  };
}

function Create_Mock_Db(initial_records = {})
{
  let next_id = 500;
  const store = {
    profiles: JSON.parse(JSON.stringify(initial_records.profiles || [])),
    career: JSON.parse(JSON.stringify(initial_records.career || [])),
    education: JSON.parse(JSON.stringify(initial_records.education || [])),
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
      let result = where_fn ? items.filter(where_fn) : [...items];
      if (order_by_fn)
      {
        result.sort(order_by_fn);
      }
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
    },
    async Count(table_name)
    {
      return (store[table_name] || []).length;
    }
  };
}

function Create_Mock_Ctx(initial_records = {})
{
  const db = Create_Mock_Db(initial_records);
  const ctx = {
    db,
    Profile,
    Project
  };
  return ctx;
}
