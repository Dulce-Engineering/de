import Utils from "../../lib/Utils.mjs";
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pw from "playwright";

const WAIT_PERIOD = Utils.MILLIS_SECOND * 3;
const LOG_DIR = "log";

main();

async function main()
{
  console.log("Import started...");
  Clear_Log_Dir();
  const queries = Select_All("query");
  const seek_queries = queries.filter
    (q => q.src == "seek" && Query_Needs_Update(q, Utils.MILLIS_DAY));
  const browser = await pw.chromium.launch({ headless: false }); 
  const page = await browser.newPage();

  for (let i = 0; i < seek_queries.length; ++i)
  {
    if (seek_queries.length > 1 && i > 0)
    {
      await Wait(WAIT_PERIOD);
    }

    const query = seek_queries[i];
    const count = await Query_Get_Trend_Count2(query, page);
    if (count>0)
    {
      Trend_Insert_Count(query, count);
    }

    console.log(query.title, count, "...");
  }

  await browser.close();
  console.log("Completed.");
}

/**
 * Navigates to the Seek search URL for a query using Playwright and extracts the job count.
 * Logs full error details, page HTML, and a screenshot to `log/` on any failure.
 *
 * @param {Object} query - Query record containing `id`, `title`, and `terms`.
 * @param {import("playwright").Page} page - Playwright page instance.
 * @returns {Promise<number>} Detected job count, or 0 on failure.
 */
async function Query_Get_Trend_Count2(query, page)
{
  let count = 0;
  let response = null;
  const base_url = "https://www.seek.com.au";
  const search_str = query.terms.replace(" ", "-");
  const classification = "information-communication-technology";
  const url = 
    base_url + "/" +
    search_str + "-jobs-in-" +
    classification;

  try 
  {
    response = await page.goto(url);

    const detected_counts = await Find_Job_Counts(page);

    if (detected_counts.length === 0)
    {
      console.log('element not found.');
      await Log_Scrape_Error(query, url, page, {
        reason: "element_not_found",
        http_status: response ? response.status() : null
      });
      return 0;
    }

    const first_count = detected_counts[0].count;
    const is_consistent = detected_counts.every(item => item.count === first_count);

    if (!is_consistent)
    {
      console.error(
        `Inconsistent job count values found for query: ${query.title || query.terms}`,
        detected_counts
      );
      await Log_Scrape_Error(query, url, page, {
        reason: "inconsistent_counts",
        http_status: response ? response.status() : null,
        detected_counts
      });
      return 0;
    }

    count = first_count;
  } 
  catch (error) 
  {
    console.error(error);
    await Log_Scrape_Error(query, url, page, {
      reason: "exception",
      http_status: response ? response.status() : null,
      error
    });
  } 

  return count;
}

/**
 * Clears all files in the log directory, creating it if it does not exist.
 */
function Clear_Log_Dir()
{
  fs.mkdirSync(LOG_DIR, { recursive: true });
  for (const entry of fs.readdirSync(LOG_DIR))
  {
    fs.rmSync(`${LOG_DIR}/${entry}`, { recursive: true, force: true });
  }
}

/**
 * Captures diagnostic artifacts (error JSON report, page HTML, and PNG screenshot)
 * into the `log/` directory whenever a scrape attempt fails.
 *
 * @param {Object} query - Query record being scraped.
 * @param {string} url - Requested target URL.
 * @param {import("playwright").Page} page - Playwright page instance.
 * @param {Object} info - Failure context (`reason`, `http_status`, `error`, `detected_counts`).
 * @returns {Promise<string>} Base file path of the saved diagnostic artifacts.
 */
async function Log_Scrape_Error(query, url, page, info = {})
{
  fs.mkdirSync(LOG_DIR, { recursive: true });

  const timestamp = Date.now();
  const safe_id = String(query?.id ?? "unknown").replace(/[<>:"/\\|?*]/g, "_");
  const base_path = `${LOG_DIR}/query_${safe_id}_${timestamp}`;

  const error_path = `${base_path}.json`;
  const html_path = `${base_path}.html`;
  const screenshot_path = `${base_path}.png`;

  const report =
  {
    timestamp,
    timestamp_iso: new Date(timestamp).toISOString(),
    reason: info.reason || "unknown",
    query:
    {
      id: query?.id ?? null,
      title: query?.title ?? null,
      terms: query?.terms ?? null
    },
    requested_url: url,
    final_url: null,
    page_title: null,
    http_status: info.http_status ?? null,
    detected_counts: info.detected_counts ?? null,
    error: info.error ? Serialize_Error(info.error) : null,
    artifacts:
    {
      error_json: error_path,
      html: null,
      screenshot: null
    },
    capture_errors: {}
  };

  if (page)
  {
    try
    {
      report.final_url = page.url();
    }
    catch (err)
    {
      report.capture_errors.final_url = err.message;
    }

    try
    {
      report.page_title = await page.title();
    }
    catch (err)
    {
      report.capture_errors.page_title = err.message;
    }

    try
    {
      const html = await page.content();
      fs.writeFileSync(html_path, html, "utf8");
      report.artifacts.html = html_path;
    }
    catch (err)
    {
      report.capture_errors.html = err.message;
    }

    try
    {
      await page.screenshot({ path: screenshot_path, timeout: 5000 });
      report.artifacts.screenshot = screenshot_path;
    }
    catch (err)
    {
      report.capture_errors.screenshot = err.message;
    }
  }

  Write_File(error_path, report);
  if (report.artifacts.screenshot)
  {
    console.error("Screenshot:", path.resolve(screenshot_path));
  }

  return base_path;
}

/**
 * Serializes an Error object into a plain JSON-friendly object with ANSI escape codes stripped.
 *
 * @param {Error|any} error - Caught error value.
 * @returns {Object} Plain serialized error object.
 */
function Serialize_Error(error)
{
  const Strip_Ansi = (str) => typeof str === "string" ? str.replace(/\x1b\[[0-9;]*m/g, "") : str;

  if (error instanceof Error)
  {
    return {
      name: error.name,
      message: Strip_Ansi(error.message),
      stack: Strip_Ansi(error.stack),
      code: error.code ?? null
    };
  }

  return {
    name: typeof error,
    message: Strip_Ansi(String(error)),
    stack: null,
    code: null
  };
}

async function Find_Job_Counts(page)
{
  const detected = [];
  const selectors = [
    '[data-automation="totalJobsCount"]',
    '[data-automation="totalJobsCountBcues"]',
    '[data-automation="jobCounter"]',
    '[data-automation="totalJobsMessage"]',
    '[data-automation="totalJobsMessage"]:first-child',
    '#searchResultSummary[data-sol-meta]',
    '[data-automation="searchResultSummary"][data-sol-meta]'
  ];

  for (const selector of selectors)
  {
    const locator = page.locator(selector);
    const elem_count = await locator.count();
    if (elem_count > 0)
    {
      const elem = locator.first();
      let val = 0;

      const sol_meta = await elem.getAttribute("data-sol-meta");
      if (sol_meta)
      {
        try
        {
          const meta = JSON.parse(sol_meta);
          if (typeof meta.totalJobCount === "number")
          {
            val = meta.totalJobCount;
          }
        }
        catch (e) {}
      }

      if (!val)
      {
        const text = await elem.textContent();
        val = Utils.To_Int(text);
      }

      if (val > 0)
      {
        detected.push({ selector, count: val });
      }
    }
  }

  return detected;
}

function Wait(milliseconds) 
{
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function Query_Needs_Update(query, millis)
{
  let res = true;
  const trends = Select_All("trend/query" + query.id);
  if (trends.length > 0)
  {
    trends.sort((a, b) => b.datetime - a.datetime);
    const last_datetime = trends[0].datetime;
    const millis_since = Date.now() - last_datetime;
    res = millis_since > millis;
  }

  return res;
}

function Trend_Insert_Count(query, count)
{
  const trend =
  {
    count,
    datetime: Date.now(),
    id: crypto.randomUUID(),
    query_id: query.id
  }

  const table = "trend/query" + query.id;
  Insert(table, trend);
}

function Insert(table, item)
{
  const items = Select_All(table);
  items.push(item);
  Save_All(table, items);
}

function Save_All(table, data)
{
  const path = "db/" + table + ".json";
  Write_File(path, data);
}

function Select_All(table)
{
  const path = "db/" + table + ".json";
  let res = [];

  try {res = Read_File(path); }
  catch (e) 
  {
    ///res = [];
    if (!(e.code == "ENOENT" && e.errno == -4058 && e.syscall == "open"))
    {
      console.error(e);
    }
  }

  return res;
}

// uses fetch
async function Query_Get_Trend_Count(query)
{
  let count = 0;
  let err_msg = null;
  let res_text = null;

  const base_url = "https://www.seek.com.au";
  const search_str = query.terms.replace(" ", "-");
  const classification = "information-communication-technology";
  //const where = "All-Sydney-NSW";
  //const work_type = "contract-temp";
  //const class_des = "Information%20%26%20Communication%20Technology";
  
  // do job search and get resulting page
  const url = 
    base_url + "/" +
    search_str + "-jobs-in-" +
    classification;
  const res_http = await fetch(url);
  res_text = await res_http.text();
  if (res_http.ok)
  {
    // find relevant html element
    const elem_start_index = res_text.indexOf("totalJobsCount");
    if (elem_start_index >= 0)
    {
      const elem_end_index = res_text.indexOf(">", elem_start_index);

      // extract job count
      const value_start_index = elem_end_index + 1;
      const value_end_index = res_text.indexOf("<", value_start_index);
      
      const count_str = res_text.substring(value_start_index, value_end_index);
      count = Utils.To_Int(count_str);
    }
    else
    {
      err_msg = "key not found: totalJobsCount";
    }
  }
  else
  {
    err_msg = "fetch failed";
  }

  if (err_msg)
  {
    console.error("msg:", err_msg);
    console.error(`for query: ${query.title} (ID: ${query.id})`);
    console.error("URL fetched:", url);
    if (res_text)
    {
      const timestamp = Date.now();
      const filename = `log/query_${query.id}_${timestamp}.html`;
      fs.writeFileSync(filename, res_text, 'utf8');
    }
  }

  return count;
}

function Import()
{
  const trend_path = "db-firebase/job-woper-default-rtdb-trend-export.json";
  const trend_objs = Read_File(trend_path);
  const trends = To_Array(trend_objs);

  const query_path = "db-firebase/job-woper-default-rtdb-query-export.json";
  const query_objs = Read_File(query_path);
  const queries = To_Array(query_objs, For_Each_Query);
  function For_Each_Query(query)
  {
    query.src = "indeed";

    const query_trends = trends.filter(t => t.query_id == query.id);
    const trend_path = "db/trend/query" + query.id + ".json";
    Write_File(trend_path, query_trends);
  }

  Write_File("db/query.json", queries);
}

function To_Array(obj, on_each_fn)
{
  const array = [];
  for (const id in obj)
  {
    const item = obj[id];
    if (on_each_fn)
    {
      on_each_fn(item);
    }
    array.push(item);
  }

  return array;
}

function Read_File(path)
{
  const json_str = fs.readFileSync(path, 'utf8');
  const obj = JSON.parse(json_str);

  return obj;
}

function Write_File(path, obj)
{
  const json_str = JSON.stringify(obj, null, 2);
  fs.writeFileSync(path, json_str, 'utf8');
}

async function Show_Job_Count()
{
  const base_url = "https://www.seek.com.au";
  const search_str = "react";
  const classification = "information-communication-technology";
  
  // do job search and get resulting page
  const url = 
    base_url + "/" +
    search_str + "-jobs-in-" +
    classification;
  const res_http = await fetch(url);
  const res_text = await res_http.text();

  // find relevant html element
  const elem_start_index = res_text.indexOf("totalJobsCount");
  const elem_end_index = res_text.indexOf(">", elem_start_index);

  // extract job count
  const value_start_index = elem_end_index + 1;
  const value_end_index = res_text.indexOf("<", value_start_index);
  const count_str = res_text.substring(value_start_index, value_end_index);

  console.log("Number of React jobs on Seek: ", count_str);
}
