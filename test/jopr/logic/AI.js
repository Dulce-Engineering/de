import assert from 'node:assert/strict';
import { test } from 'node:test';
import AI from '../../../public/app/jopr/lib/AI.js';
import Utils from '../../../public/lib/Utils.js';

test('AI.Select_Stat()', Test_Select_Stat);
test('AI.Select_Best_Jobs()', Test_Select_Best_Jobs);
test('AI.To_AI_Date()', Test_To_AI_Date);
test('AI.From_AI_Date()', Test_From_AI_Date);

async function Test_Select_Stat()
{
  const day_1_ms = Utils.toDateOnly('2026-11-10').getTime() + 3600000;
  const day_2_ms = Utils.toDateOnly('2026-11-15').getTime() + 7200000;
  const day_3_ms = Utils.toDateOnly('2026-11-20').getTime() + 10800000;

  const tag_summary = 'AI.Generate_Summary(): generate-summary';
  const tag_skills = 'AI.Generate_Skills(): generate-skills';

  const fixture_data =
  {
    ai_usage:
    [
      {
        id: 1,
        tag: tag_summary,
        totalTokenCount: 1200,
        promptTokenCount: 900,
        candidatesTokenCount: 300,
        execution_time: 1500,
        response_size: 450,
        timestamp: day_1_ms
      },
      {
        id: 2,
        tag: tag_summary,
        totalTokenCount: 800,
        promptTokenCount: 600,
        candidatesTokenCount: 200,
        execution_time: 1100,
        response_size: 350,
        timestamp: day_2_ms
      },
      {
        id: 3,
        tag: tag_skills,
        totalTokenCount: 500,
        promptTokenCount: 400,
        candidatesTokenCount: 100,
        execution_time: 900,
        response_size: 120,
        timestamp: day_2_ms
      },
      {
        id: 4,
        tag: tag_summary,
        totalTokenCount: 1000,
        promptTokenCount: 750,
        candidatesTokenCount: 250,
        execution_time: 1400,
        response_size: 400,
        timestamp: day_3_ms
      }
    ]
  };

  const ctx = Create_Mock_Ctx(fixture_data);

  // Scenario 1: Cumulative sum by tag and value_type across all dates
  {
    const total_tokens = await AI.Select_Stat(ctx, null, null, tag_summary, 'total_tokens');
    assert.strictEqual(total_tokens, 3000, 'Should sum totalTokenCount across all records for tag_summary');

    const exec_time = await AI.Select_Stat(ctx, null, null, tag_summary, 'execution_time');
    assert.strictEqual(exec_time, 4000, 'Should sum execution_time across all records for tag_summary');

    const resp_size = await AI.Select_Stat(ctx, null, null, tag_summary, 'response_size');
    assert.strictEqual(resp_size, 1200, 'Should sum response_size across all records for tag_summary');

    const skills_tokens = await AI.Select_Stat(ctx, null, null, tag_skills, 'totalTokenCount');
    assert.strictEqual(skills_tokens, 500, 'Should sum totalTokenCount for tag_skills');
  }

  // Scenario 2: Filtering by start_date and end_date (YYYY-MM-DD strings and numeric timestamps)
  {
    const mid_range_tokens = await AI.Select_Stat(ctx, '2026-11-12', '2026-11-18', tag_summary, 'total tokens');
    assert.strictEqual(mid_range_tokens, 800, 'Should only include records within YYYY-MM-DD date range');

    const from_day_2_time = await AI.Select_Stat(ctx, '2026-11-15', null, tag_summary, 'execution time');
    assert.strictEqual(from_day_2_time, 2500, 'Should include records on or after start_date');

    const up_to_day_2_size = await AI.Select_Stat(ctx, null, '2026-11-15', tag_summary, 'response size');
    assert.strictEqual(up_to_day_2_size, 800, 'Should include records on or before end_date');

    const exact_ms_tokens = await AI.Select_Stat(ctx, day_1_ms, day_2_ms, tag_summary, 'totalTokenCount');
    assert.strictEqual(exact_ms_tokens, 2000, 'Should filter accurately using numeric millisecond bounds');
  }

  // Scenario 3: Null/empty tag aggregates across all tags
  {
    const all_tags_tokens = await AI.Select_Stat(ctx, null, null, null, 'total_tokens');
    assert.strictEqual(all_tags_tokens, 3500, 'Null tag should sum across all tags');
  }

  // Scenario 4: Non-existent tag, out-of-range dates, or invalid value_type returns 0
  {
    const missing_tag_val = await AI.Select_Stat(ctx, null, null, 'AI.Non_Existent(): none', 'total_tokens');
    assert.strictEqual(missing_tag_val, 0, 'Unknown tag should return 0');

    const out_of_range_val = await AI.Select_Stat(ctx, '2026-12-01', '2026-12-31', tag_summary, 'total_tokens');
    assert.strictEqual(out_of_range_val, 0, 'Date range with no matching records should return 0');

    const empty_type_val = await AI.Select_Stat(ctx, null, null, tag_summary, '');
    assert.strictEqual(empty_type_val, 0, 'Empty value_type should return 0');
  }

  // Scenario 5: Instance method forwarding and options object support
  {
    const ai_instance = new AI();
    const instance_res = await ai_instance.Select_Stat(ctx, '2026-11-10', '2026-11-20', tag_skills, 'response_size');
    assert.strictEqual(instance_res, 120, 'Instance method Select_Stat should return cumulative stat');

    const obj_param_res = await AI.Select_Stat(ctx, {
      start_date: '2026-11-10',
      end_date: '2026-11-15',
      tag: tag_summary,
      value_type: 'execution_time'
    });
    assert.strictEqual(obj_param_res, 2600, 'Should support options object parameter signature');
  }
}

function Create_Mock_AI(prompt_result)
{
  const ai_instance = new AI();
  ai_instance.ai = {};
  ai_instance.fb_ai =
  {
    Schema:
    {
      object: (cfg) => ({ type: 'object', ...cfg }),
      array: (cfg) => ({ type: 'array', ...cfg }),
      integer: (cfg) => ({ type: 'integer', ...cfg }),
      string: (cfg) => ({ type: 'string', ...cfg })
    }
  };
  ai_instance.prompt_calls = 0;
  ai_instance.last_schema = null;
  ai_instance.Prompt = async (prompt, schema) =>
  {
    ai_instance.prompt_calls += 1;
    ai_instance.last_schema = schema;
    return prompt_result;
  };
  return ai_instance;
}

async function Test_Select_Best_Jobs()
{
  const target_job = { role_title: 'Senior Engineer', description: 'Build web apps' };
  const make_jobs = (count) => Array.from({ length: count }, (_, idx) => (
    {
      id: idx + 1,
      role_titles: `Role ${idx + 1}`,
      company_name: `Company ${idx + 1}`,
      start_date: 1700000000000 - idx * 1000000000,
      end_date: null
    }));

  // Scenario 1: 4 or fewer jobs returns all available without calling AI
  {
    const ai_instance = Create_Mock_AI({ selected_job_ids: [1] });
    assert.deepStrictEqual(await ai_instance.Select_Best_Jobs([], target_job), []);
    assert.deepStrictEqual(await ai_instance.Select_Best_Jobs(make_jobs(2), target_job), [1, 2]);
    assert.deepStrictEqual(await ai_instance.Select_Best_Jobs(make_jobs(4), target_job), [1, 2, 3, 4]);
    assert.strictEqual(ai_instance.prompt_calls, 0, 'Should not invoke AI when 4 or fewer jobs exist');
  }

  // Scenario 2: More than 4 jobs and AI returns >= 4 valid IDs
  {
    const ai_instance = Create_Mock_AI({ selected_job_ids: [1, 3, 4, 5, 6] });
    const res = await ai_instance.Select_Best_Jobs(make_jobs(6), target_job);
    assert.strictEqual(ai_instance.prompt_calls, 1);
    assert.strictEqual(ai_instance.last_schema.properties.selected_job_ids.minItems, 4);
    assert.deepStrictEqual(res, [1, 3, 4, 5, 6]);
  }

  // Scenario 3: More than 4 jobs and AI returns fewer than 4 (or duplicates/invalid IDs) -> topped up to 4
  {
    const ai_instance = Create_Mock_AI({ selected_job_ids: [5, 5, 999, 3] });
    const res = await ai_instance.Select_Best_Jobs(make_jobs(6), target_job);
    assert.strictEqual(res.length, 4, 'Should guarantee a minimum of 4 selected jobs');
    assert.deepStrictEqual(res, [5, 3, 1, 2], 'Should keep valid AI selections first and top up with most recent remaining jobs');
  }

  // Scenario 4: More than 4 jobs and AI returns null -> falls back to 4 most recent jobs
  {
    const ai_instance = Create_Mock_AI(null);
    const res = await ai_instance.Select_Best_Jobs(make_jobs(6), target_job);
    assert.deepStrictEqual(res, [1, 2, 3, 4]);
  }
}

function Test_To_AI_Date()
{
  assert.strictEqual(AI.To_AI_Date(Date.UTC(2025, 5, 15)), '2025-06-15');
  assert.strictEqual(AI.To_AI_Date(null), null);
  assert.strictEqual(AI.To_AI_Date(undefined), null);
  assert.strictEqual(AI.To_AI_Date(''), null);
  assert.strictEqual(AI.To_AI_Date('invalid'), null);
}

function Test_From_AI_Date()
{
  assert.strictEqual(AI.From_AI_Date('2025-06-15'), Date.UTC(2025, 5, 15));
  assert.strictEqual(AI.From_AI_Date('2025-06'), Date.UTC(2025, 5, 1));
  assert.strictEqual(AI.From_AI_Date('2025'), Date.UTC(2025, 0, 1));
  assert.strictEqual(AI.From_AI_Date(1700000000000), 1700000000000);
  assert.strictEqual(AI.From_AI_Date('Present'), null);
  assert.strictEqual(AI.From_AI_Date('current'), null);
  assert.strictEqual(AI.From_AI_Date(null), null);
  assert.strictEqual(AI.From_AI_Date(undefined), null);
  assert.strictEqual(AI.From_AI_Date('not-a-date'), null);
}

function Create_Mock_Ctx(initial_data)
{
  const stores =
  {
    ai_usage: (initial_data.ai_usage || []).map(item => ({ ...item }))
  };

  const db =
  {
    async Select(table_name, where_fn)
    {
      const table = stores[table_name] || [];
      const cloned = table.map(item => ({ ...item }));
      return where_fn ? cloned.filter(where_fn) : cloned;
    }
  };

  return { db, Utils };
}
