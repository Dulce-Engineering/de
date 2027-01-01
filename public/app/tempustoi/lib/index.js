import DE from "/component/DeDial/dedial.js?v=5";
import "../component/de-sun-moon/index.js?v=6";
import "../component/de-event/index.js?v=11";
import "../component/de-timer-item/index.js?v=5";
import "../component/de-task/index.js?v=13";
import "../component/de-event-dlg/index.js?v=9";
import "../component/de-task-dlg/index.js?v=6";
import "../component/de-timer-dlg/index.js?v=2";
import "/component/de-input-period/index.js?v=6";
import "/component/de-input-repeat/index.js?v=6";
import "/component/DeDialogForm/index.js?v=5";
import "/component/de-feedback/index.js";
import "/app/jopr/component/de-field/index.js?v=5";
import ICS from "./ICS.js?v=5";
import Recurrence from "./Recurrence.js?v=5";
import DB_SCHEMA from "../db/schema.js?v=7";
import Idx_Db from "/lib/Idx_Db.js?v=6";
import Utils from "/lib/Utils.js?v=5";
import { Extract_Attribution } from "/app/dashboard/lib/analytics-helpers.js";

/**
 * @typedef {object} Repeat
 * @property {number} rate - The frequency of the recurrence (e.g., 1 for every, 2 for every other).
 * @property {'SCALE_DAY'|'SCALE_WEEK'|'SCALE_MONTH'|'SCALE_YEAR'} scale - The time unit for the recurrence.
 * @property {Array<string>|null} [weekdays] - List of weekdays for weekly recurrence (e.g., ['WEEKDAYS_MONDAY', 'WEEKDAYS_FRIDAY']).
 * @property {'MONTH_DAY'|'MONTH_WEEK'|null} [month] - MONTH_DAY indicates that the event should recur on the same day of the month. MONTH_WEEK indicates that the event should recur on the same day and week of the month.
 */

/**
 * @typedef {object} Timer
 * @property {number|string} id - The unique identifier for the timer (timestamp or uuid).
 * @property {string} [calendar_id] - Unique calendar event UID for ICS export/import to prevent duplicate events.
 * @property {number} [sequence] - Revision sequence number incremented on each update to ensure changes are applied when importing.
 * @property {number} [updated_at] - Timestamp in milliseconds when the timer was last modified.
 * @property {string} title - The optional title of the timer.
 * @property {number} time - The target time in milliseconds since the epoch.
 * @property {string} [description] - The optional description of the timer.
 * @property {Repeat} recurrence - Optional recurrence rules for the timer.
 * @property {boolean} [triggered] - Whether the timer alarm has fired.
 */

/**
 * @typedef {object} Task
 * @property {number|string} id - Unique identifier for the task.
 * @property {string} title - Task title.
 * @property {string|null} [description] - Optional task description.
 * @property {number} [created_at] - Timestamp in milliseconds when the task was created.
 * @property {number} [updated_at] - Timestamp in milliseconds when the task was last modified.
 * @property {number|null} [completed_at] - Timestamp in milliseconds when the task was completed, or null if incomplete.
 */

/**
 * @typedef {object} DurationTimer
 * @property {number|string} id - Unique identifier for the timer.
 * @property {string} title - Timer title.
 * @property {string|null} [description] - Optional timer description.
 * @property {number} time - Timer duration in milliseconds (`int >= 0`).
 */

const EVENT_TABLE = "event";
const TASK_TABLE = "task";
const TIMER_TABLE = "timer";
const LEGACY_STORAGE_KEY = "tempustoi";
const ANALYTICS_CFG =
{
  api_client_url: "/api/dashboard/rpc-client",
  api_server_host: "/api/dashboard"
};
const active_alarms = new Map();
let db = null;
let analytics_api = null;
let analytics_api_promise = null;
let session_attribution = null;

Main();
async function Main()
{
  if ("serviceWorker" in navigator) 
  {
    await navigator.serviceWorker.register("./lib/tempustoi-service-worker.js");
  }

  session_attribution = Extract_Attribution(
    window.location.search,
    document.referrer,
    window.sessionStorage
  );

  db = await Idx_Db.New(DB_SCHEMA);
  await Migrate_Local_Storage();

  if ("launchQueue" in window) 
  {
    window.launchQueue.setConsumer(On_Consume_Launch_Queue);
  }

  add_btn.addEventListener("click", On_Click_Add);
  add_timer_btn.addEventListener("click", On_Click_Add_Timer);
  add_event_btn.addEventListener("click", On_Click_Add);
  add_task_btn.addEventListener("click", On_Click_Add_Task);
  del_all_btn.addEventListener("click", On_Click_Del_All);
  timer_edit_dlg.addEventListener("ok", On_Click_Ok);
  task_edit_dlg.addEventListener("ok", On_Click_Task_Ok);
  timer_dlg.addEventListener("ok", On_Click_Timer_Dlg_Ok);
  sound_btn.addEventListener("change", On_Change_Sound);
  about_btn.addEventListener("click", On_Click_About);
  save_btn.addEventListener("click", On_Click_Save);
  download_ics_btn.addEventListener("click", On_Click_Download_Ics);
  load_btn.addEventListener("click", On_Click_Load_Btn);
  menu_close_btn.addEventListener("click", On_Click_Close_Menu);
  feedback_elem.addEventListener("submitted", On_Feedback_Submitted);
  kofi_btn.addEventListener("click", On_Click_Kofi_Btn);
  window.addEventListener("appinstalled", On_App_Installed);

  if (typeof landing_add_btn !== "undefined" && landing_add_btn)
  {
    landing_add_btn.addEventListener("click", On_Click_Add);
  }

  if (typeof landing_demo_btn !== "undefined" && landing_demo_btn)
  {
    landing_demo_btn.addEventListener("click", On_Click_Demo);
  }

  const alarmed_timers = await Check_Startup_Alarms();
  const tasks = await Select_Tasks();
  Render_Tasks(tasks);
  const duration_timers = await Select_Duration_Timers();
  Render_Duration_Timers(duration_timers);
  const timers = await Select_Timers();
  Render_Timers(timers);
  Update_Nav();
  Track_Event("page_view");

  for (const timer of alarmed_timers)
  {
    Alarm_On(timer);
  }

  const url_params = new URLSearchParams(window.location.search);
  const action = url_params.get("action");
  if (action === "add")
  {
    On_Click_Add();
  }
  else if (action === "export-ics")
  {
    await On_Click_Download_Ics();
  }
  
  //Ads();
}

// events ===================================================================================

async function On_Consume_Launch_Queue(launchParams)
{
  if (!launchParams.files || !launchParams.files.length) return;

  for (const handle of launchParams.files) 
  {
    try 
    {
      // Obtain the native File object from the handle
      const file = await handle.getFile();
      
      if (file.name.toLowerCase().endsWith(".ics")) 
      {
        const text = await file.text();
        
        // Re-use your updated parsing logic
        const events = ICS.Parse(text); 
        
        if (events.length > 0) 
        {
          for (const ev of events) 
          {
            if (ev.time) 
            {
              const timer = 
              {
                id: crypto.randomUUID(),
                calendar_id: ev.calendar_id || `${crypto.randomUUID()}@tempustoi`,
                sequence: typeof ev.sequence === "number" ? ev.sequence : 0,
                updated_at: ev.updated_at || Date.now(),
                title: ev.title || "Imported Event",
                time: ev.time,
                description: ev.description || null,
                recurrence: ev.recurrence || { rate: 0 }
              };
              await Save_Timer(timer);
            }
          }
          
          // Refresh UI
          const timers = await Select_Timers();
          Render_Timers(timers);
          Update_Nav();
          Track_Event("file_imported");
        }
      }
    } 
    catch (err) 
    {
      console.error("Failed to read launched file:", err);
    }
  }
}

function On_Click_Close_Menu()
{
  menu_panel.hidePopover();
}

function On_Click_About()
{
  about_panel.showPopover();
}

function On_Click_Load_Btn()
{
  menu_panel.hidePopover();

  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,.tt,.ics,application/json,text/calendar";
  input.onchange = On_Change_File;
  input.click();

  function On_Change_File(event)
  {
    const file = event.target.files[0];
    if (file)
    {
      const reader = new FileReader();
      reader.onload = (e) => On_Load_File(e, file.name);
      reader.readAsText(file);
    }
  }
  
  async function On_Load_File(reader_event, filename)
  {
    const text = reader_event.target.result;
    if (filename.toLowerCase().endsWith(".ics"))
    {
      const events = ICS.Parse(text);
      if (events.length === 0)
      {
        alert("No valid events found in the selected ICS file.");
      }
      else
      {
        let importedCount = 0;
        for (const ev of events)
        {
          if (ev.time)
          {
            const timer = {
              id: crypto.randomUUID(),
              calendar_id: ev.calendar_id || `${crypto.randomUUID()}@tempustoi`,
              sequence: typeof ev.sequence === "number" ? ev.sequence : 0,
              updated_at: ev.updated_at || Date.now(),
              title: ev.title || "Imported Event",
              time: ev.time,
              description: ev.description || null,
              recurrence: ev.recurrence || { rate: 0 }
            };
            await Save_Timer(timer);
            importedCount++;
          }
        }

        if (importedCount > 0)
        {
          const timers = await Select_Timers();
          Render_Timers(timers);
          Update_Nav();
          Track_Event("file_imported");
        }
        else
        {
          alert("No events with valid start dates were found.");
        }
      }
    }
    else
    {
      try
      {
        const timers = JSON.parse(text);
        await Save_Timers(timers);
        const saved_timers = await Select_Timers();
        Render_Timers(saved_timers);
        Update_Nav();
        Track_Event("file_imported");
      }
      catch (e)
      {
        alert("Failed to parse the loaded file as JSON.");
        console.error(e);
      }
    }
  }
}

async function On_Click_Save()
{
  const timers = await Select_Timers();
  if (timers && timers.length > 0)
  {
    const json_str = JSON.stringify(timers);
    const blob = new Blob([json_str], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "tempustoi.tt";
    link.click();
    
    URL.revokeObjectURL(url);
  }
}

async function On_Click_Download_Ics()
{
  menu_panel.hidePopover();

  const timers = await Select_Timers();
  if (!timers || timers.length === 0)
  {
    alert("No timer events to export.");
  }
  else
  {
    ICS.Download(timers, "tempustoi.ics");
    Track_Event("ics_exported");
  }
}

async function On_Click_Demo()
{
  const sample_timers = Generate_Sample_Timers();
  await Save_Timers(sample_timers);
  Render_Timers(sample_timers);
  Update_Nav();
  Track_Event("demo_timers_loaded");
}

function Generate_Sample_Timers()
{
  const now = Date.now();
  return [
    {
      id: crypto.randomUUID(),
      calendar_id: `${crypto.randomUUID()}@tempustoi`,
      sequence: 0,
      updated_at: now,
      title: "Focus Sprint",
      time: now + 25 * 60 * 1000,
      description: "25-minute Pomodoro deep work sprint.",
      recurrence: { rate: 0 }
    },
    {
      id: crypto.randomUUID(),
      calendar_id: `${crypto.randomUUID()}@tempustoi`,
      sequence: 0,
      updated_at: now,
      title: "Product Release Milestone",
      time: now + (3 * 24 + 4) * 3600 * 1000,
      description: "Finalize deployment and marketing release notes.",
      recurrence: { rate: 0 }
    },
    {
      id: crypto.randomUUID(),
      calendar_id: `${crypto.randomUUID()}@tempustoi`,
      sequence: 0,
      updated_at: now,
      title: "Weekly Planning & Review",
      time: now + (2 * 24 + 1) * 3600 * 1000,
      description: "Review sprint goals and upcoming deadlines.",
      recurrence: { rate: 1, scale: "SCALE_WEEK", weekdays: ["WEEKDAYS_MONDAY", "WEEKDAYS_FRIDAY"] }
    }
  ];
}

function On_Click_Del_All()
{
  confirm_msg.innerText = " you want to delete all timers";
  confirm_ok_btn.onclick = On_Click_Del_All_Ok;
  confirm_dlg.showModal();
}

/**
 * Handles sound toggle changes from `<de-btn-check id="sound_btn">`.
 * Silences any playing alarm audio immediately when toggled off.
 *
 * @returns {void}
 */
function On_Change_Sound()
{
  if (!sound_btn.checked)
  {
    alarm.pause();
    alarm.currentTime = 0;
  }
}

async function On_Click_Delete_Ok(e)
{
  const btn_elem = e.target;
  const timer_id = btn_elem.timer.id;

  Alarm_Stop(timer_id);
  await Delete_Timer(timer_id);

  const panel_elem = document.getElementById("panel_" + timer_id);
  if (panel_elem)
  {
    panel_elem.Stop();
    panel_elem.remove();
  }
  
  Update_Nav();
  Track_Event("timer_deleted");
}

// Function referenced by the confirm delete all dialog
async function On_Click_Del_All_Ok()
{
  Alarm_Stop_All();

  for (const panel_elem of document.querySelectorAll("de-event, de-timer-item"))
  {
    panel_elem.Stop();
  }

  events_elem.replaceChildren();
  timers_elem.replaceChildren();
  Update_Nav();

  await Delete_Timers();
  await Delete_Duration_Timers();
  Track_Event("timer_deleted");
}

// analytics ================================================================================

/**
 * Lazy-loads the `Analytics` RPC_Buddy client from `/api/dashboard` once per session.
 * Silently returns `null` when offline or unreachable.
 *
 * @async
 * @returns {Promise<Function|null>} Loaded `Analytics` client class, or `null`.
 */
async function Get_Analytics_API()
{
  let res = analytics_api;

  if (!res)
  {
    if (!analytics_api_promise)
    {
      analytics_api_promise = Utils.Import_API(ANALYTICS_CFG)
        .then(Resolve_Analytics_API)
        .catch(Handle_Analytics_Import_Error);
    }

    res = await analytics_api_promise;
    if (res)
    {
      analytics_api = res;
    }
    else
    {
      analytics_api_promise = null;
    }
  }

  return res;
}

/**
 * Extracts the `Analytics` proxy from the imported API map.
 *
 * @param {Object|null} apis - Imported RPC_Buddy client map.
 * @returns {Function|null} `Analytics` client class or `null`.
 */
function Resolve_Analytics_API(apis)
{
  const res = apis?.Analytics || null;
  return res;
}

/**
 * Fallback handler when the analytics API cannot be reached (e.g. offline mode).
 *
 * @returns {null} Always returns `null`.
 */
function Handle_Analytics_Import_Error()
{
  return null;
}

/**
 * Fires a first-party anonymous analytics event to `/api/dashboard` without sending
 * any cookies, PII, or schedule content. Failures are swallowed silently so offline
 * usage is never disrupted.
 *
 * @param {string} event_name - Allowed analytics event identifier.
 * @param {Object} [params] - Optional non-sensitive metadata (`feedback_type`).
 * @returns {void}
 */
function Track_Event(event_name, params = {})
{
  const attr = session_attribution || Extract_Attribution(
    window.location.search,
    document.referrer,
    window.sessionStorage
  );

  const payload =
  {
    app: "tempustoi",
    event: event_name,
    source: attr.source,
    medium: attr.medium,
    campaign: attr.campaign,
    content: attr.content,
    ...params
  };

  Send_Analytics_Event(payload);
}

/**
 * Dispatches an analytics payload asynchronously, ignoring network/offline errors.
 *
 * @async
 * @param {Object} payload - Sanitized analytics payload.
 * @returns {Promise<void>}
 */
async function Send_Analytics_Event(payload)
{
  try
  {
    const api = await Get_Analytics_API();
    if (api)
    {
      await api.Track(payload);
    }
  }
  catch (err)
  {
    // Analytics is strictly best-effort and must never interrupt offline usage.
  }
}

/**
 * Records an anonymous first-party event when the PWA is installed.
 *
 * @returns {void}
 */
function On_App_Installed()
{
  Track_Event("pwa_installed");
}

/**
 * Records an anonymous first-party event when the Ko-fi support link is clicked.
 *
 * @returns {void}
 */
function On_Click_Kofi_Btn()
{
  Track_Event("kofi_clicked");
}

/**
 * Records an anonymous first-party event when a user submits feedback.
 *
 * @param {CustomEvent} event - `submitted` event from `<de-feedback>`.
 * @returns {void}
 */
function On_Feedback_Submitted(event)
{
  Track_Event("feedback_submitted", { feedback_type: event.detail?.type || "comment" });
}

// rendering ================================================================================

function Render_Timers(timers)
{
  if (timers)
  {
    events_elem.replaceChildren();

    Sort_Timers(timers);
    for (const timer of timers)
    {
      if (typeof timer.id == "string" && timer.id.startsWith("timer_"))
      {
        const id = parseInt(timer.id.slice(6), 10);
        timer.id = id;
      }

      Render_Timer(timer);
    }
  }
}

function Update_Nav()
{
  const has_events = events_elem.querySelectorAll("de-event").length > 0;
  const has_duration_timers = timers_elem.querySelectorAll("de-timer-item").length > 0;
  const has_tasks = tasks_elem.querySelectorAll("de-task").length > 0;
  const has_items = has_events || has_duration_timers || has_tasks;

  if (typeof landing_elem !== "undefined" && landing_elem)
  {
    landing_elem.hidden = has_items;
  }

  bk.hidden = has_items;
  about_btn.hidden = !has_items;
  del_all_btn.hidden = !(has_events || has_duration_timers);
  save_btn.hidden = !has_events;
  download_ics_btn.hidden = !has_events;

  if (window.matchMedia("(display-mode: standalone)").matches)
  {
    sound_btn.hidden = true;
  }
}

function Alarm_On(timer)
{
  if (timer && timer.id)
  {
    if (active_alarms.has(timer.id))
    {
      clearTimeout(active_alarms.get(timer.id));
    }

    if (sound_btn.hidden || sound_btn.checked)
    {
      try
      {
        const playPromise = alarm.play();
        if (playPromise !== undefined)
        {
          playPromise.catch((err) => console.warn("Alarm audio play error:", err));
        }
      }
      catch (e)
      {
        console.warn("Alarm audio play error:", e);
      }
    }

    const timeout_id = setTimeout(() => Alarm_Off(timer), 30000);
    active_alarms.set(timer.id, timeout_id);

    const panel_elem = document.getElementById("panel_" + timer.id) || document.getElementById("timer_panel_" + timer.id);
    if (panel_elem)
    {
      panel_elem.Set_Alarm(true);
    }
  }
}

async function Alarm_Off(timer)
{
  if (timer && timer.id)
  {
    if (active_alarms.has(timer.id))
    {
      clearTimeout(active_alarms.get(timer.id));
      active_alarms.delete(timer.id);
    }

    if (active_alarms.size === 0)
    {
      alarm.pause();
      alarm.currentTime = 0;
    }

    const panel_elem = document.getElementById("panel_" + timer.id) || document.getElementById("timer_panel_" + timer.id);
    if (panel_elem)
    {
      panel_elem.Set_Alarm(false);
    }

    const timers = await Select_Timers();
    const current_timer = timers.find(t => t.id == timer.id);
    if (current_timer && current_timer.recurrence && current_timer.recurrence.rate > 0 && current_timer.time <= Date.now())
    {
      Increment_Timer(current_timer);
      await Save_Timer(current_timer);
    }

    Render_Timers(timers);
  }
}

function Alarm_Stop(timer_id)
{
  if (!timer_id) return;

  if (active_alarms.has(timer_id))
  {
    clearTimeout(active_alarms.get(timer_id));
    active_alarms.delete(timer_id);
  }

  if (active_alarms.size === 0)
  {
    alarm.pause();
    alarm.currentTime = 0;
  }
}

function Alarm_Stop_All()
{
  for (const timeout_id of active_alarms.values())
  {
    clearTimeout(timeout_id);
  }
  active_alarms.clear();

  alarm.pause();
  alarm.currentTime = 0;
}

// misc =====================================================================================

function To_Elements(html_str)
{
  const template = document.createElement("template");
  template.innerHTML = html_str.trim();
  const elements = template.content.children;

  const id_elems = template.querySelectorAll("[id]");
  for (const id_elem of id_elems)
  {
    const id = id_elem.getAttribute("id");
    elements[id] = id_elem;
  }

  return elements;
}

// db =======================================================================================

/**
 * Normalizes a timer record's metadata fields (id, calendar_id, sequence, updated_at, weekdays).
 *
 * @param {Timer} timer - Timer record to normalize in place.
 * @returns {boolean} True if any field on the timer was modified.
 */
function Normalize_Timer(timer)
{
  let modified = false;

  if (typeof timer.id === "string" && timer.id.startsWith("timer_"))
  {
    timer.id = parseInt(timer.id.slice(6), 10);
    modified = true;
  }
  if (timer.id === null || timer.id === undefined || timer.id === "")
  {
    timer.id = crypto.randomUUID();
    modified = true;
  }
  if (!timer.calendar_id)
  {
    timer.calendar_id = `${timer.id}@tempustoi`;
    modified = true;
  }
  if (typeof timer.sequence !== "number")
  {
    timer.sequence = 0;
    modified = true;
  }
  if (!timer.updated_at)
  {
    timer.updated_at = timer.time || Date.now();
    modified = true;
  }
  if (timer.recurrence && typeof timer.recurrence.weekdays === "string")
  {
    const normalized = Recurrence.Normalize_Weekdays(timer.recurrence.weekdays);
    timer.recurrence.weekdays = normalized.length > 0 ? normalized : null;
    modified = true;
  }

  return modified;
}

/**
 * Migrates any legacy timers stored in localStorage ("tempustoi") into the IndexedDB
 * `event` object store, then removes the legacy localStorage entry.
 *
 * @returns {Promise<number>} Number of migrated timers.
 */
async function Migrate_Local_Storage()
{
  let migrated_count = 0;
  const timers_str = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (timers_str !== null)
  {
    try
    {
      const legacy_timers = JSON.parse(timers_str);
      if (Array.isArray(legacy_timers))
      {
        for (const timer of legacy_timers)
        {
          if (timer)
          {
            Normalize_Timer(timer);
            await Idx_Db.Put(db.db, EVENT_TABLE, timer);
            migrated_count++;
          }
        }
      }
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    catch (e)
    {
      console.error("Failed to migrate timers from localStorage:", e);
    }
  }

  return migrated_count;
}

/**
 * Replaces all records in the IndexedDB `event` store with the given array of timers.
 *
 * @param {Array<Timer>} timers - Timers to persist.
 * @returns {Promise<void>}
 */
async function Save_Timers(timers)
{
  await db.Clear_Table(EVENT_TABLE);
  if (Array.isArray(timers))
  {
    for (const timer of timers)
    {
      if (timer)
      {
        Normalize_Timer(timer);
        await Idx_Db.Put(db.db, EVENT_TABLE, timer);
      }
    }
  }
}

function Sort_Timers(timers)
{
  if (timers)
  {
    const now = Date.now();
    timers.sort(By_Now);
    function By_Now(t1, t2)
    {
      let res = 0;
      if (!t1.time && !t2.time)
      {
        res = 0;
      }
      else if (!t1.time)
      {
        res = 1;
      }
      else if (!t2.time)
      {
        res = -1;
      }
      else
      {
        const t1_overdue = t1.time <= now;
        const t2_overdue = t2.time <= now;
        if (t1_overdue && !t2_overdue)
        {
          res = -1;
        }
        else if (!t1_overdue && t2_overdue)
        {
          res = 1;
        }
        else
        {
          res = t1.time - t2.time;
        }
      }
      return res;
    }
  }
}

/**
 * Retrieves all timer records from the IndexedDB `event` store and normalizes any missing fields.
 *
 * @returns {Promise<Array<Timer>>} Array of stored timers.
 */
async function Select_Timers()
{
  let timers = [];
  try
  {
    const stored_timers = await db.Get_All(EVENT_TABLE);
    if (Array.isArray(stored_timers))
    {
      timers = stored_timers;
      for (const timer of timers)
      {
        if (timer && Normalize_Timer(timer))
        {
          await Idx_Db.Put(db.db, EVENT_TABLE, timer);
        }
      }
    }
  }
  catch (e)
  {
    console.error("Failed to select timers from IndexedDB:", e);
  }

  return timers;
}

/**
 * Inserts or updates a single timer record in the IndexedDB `event` store, matching
 * existing records by `id` or `calendar_id`.
 *
 * @param {Timer} timer - Timer record to save.
 * @returns {Promise<void>}
 */
async function Save_Timer(timer)
{
  const timers = await Select_Timers();
  const existing = timers.find(
    t => (timer.id && t.id == timer.id) || (timer.calendar_id && t.calendar_id == timer.calendar_id)
  );

  if (existing)
  {
    if (!timer.id) timer.id = existing.id;
    if (!timer.calendar_id) timer.calendar_id = existing.calendar_id || `${timer.id}@tempustoi`;
    if (typeof timer.sequence !== "number")
    {
      timer.sequence = (typeof existing.sequence === "number" ? existing.sequence : 0) + 1;
    }
    if (!timer.updated_at)
    {
      timer.updated_at = Date.now();
    }
  }
  else
  {
    if (!timer.id)
    {
      timer.id = crypto.randomUUID();
    }
    if (!timer.calendar_id)
    {
      timer.calendar_id = `${timer.id}@tempustoi`;
    }
    if (typeof timer.sequence !== "number")
    {
      timer.sequence = 0;
    }
    if (!timer.updated_at)
    {
      timer.updated_at = Date.now();
    }
  }

  Normalize_Timer(timer);
  await Idx_Db.Put(db.db, EVENT_TABLE, timer);
}

/**
 * Stops all active alarms and removes all timers from the IndexedDB `event` store.
 *
 * @returns {Promise<void>}
 */
async function Delete_Timers()
{
  Alarm_Stop_All();
  await db.Clear_Table(EVENT_TABLE);
}

/**
 * Stops any active alarm for `id` and deletes the timer from the IndexedDB `event` store.
 *
 * @param {number|string} id - Timer identifier to delete.
 * @returns {Promise<void>}
 */
async function Delete_Timer(id)
{
  Alarm_Stop(id);
  await db.Delete(EVENT_TABLE, [id]);
}

/**
 * Checks for overdue timers on startup, marks newly triggered one-time timers in IndexedDB,
 * and returns the list of timers whose alarms should fire.
 *
 * @returns {Promise<Array<{ id: number|string }>>} Timers that should trigger alarms.
 */
async function Check_Startup_Alarms()
{
  const alarmed_timers = [];
  const timers = await Select_Timers();
  for (const timer of timers)
  {
    if (timer.time && timer.time <= Date.now())
    {
      if (timer.recurrence && timer.recurrence.rate > 0)
      {
        alarmed_timers.push({ id: timer.id });
      }
      else if (!timer.triggered)
      {
        alarmed_timers.push({ id: timer.id });
        timer.triggered = true;
        await Idx_Db.Put(db.db, EVENT_TABLE, timer);
      }
    }
  }

  return alarmed_timers;
}

function Increment_Timer(timer)
{
  let res = false;

  if (timer?.recurrence?.rate > 0)
  {
    const next_time = Recurrence.Next_Time(timer.time, timer.recurrence);
    if (next_time !== null && next_time !== timer.time)
    {
      timer.time = next_time;
      res = true;
    }
  }

  return res;
}

// de-event component =======================================================================

function Format_Recurrence(recurrence)
{
  return Recurrence.Format(recurrence);
}

/**
 * Converts detected URLs (`http://`, `https://`, `www.`) into clickable HTML links
 * and newline characters into `<br>` tags for display in the View Timer dialog.
 *
 * @param {string|null|undefined} description - Raw timer description text.
 * @returns {string|null} HTML-formatted description, or null if empty.
 */
function Format_Description(description)
{
  let res = null;
  if (description)
  {
    const url_pattern = /(<a\b[^>]*>[\s\S]*?<\/a>)|((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
    const linked = description.replace(url_pattern, Format_Url_Match);
    res = linked.replace(/\r\n|\r|\n/g, "<br>");
  }

  return res;
}

/**
 * Regex replacer that preserves existing `<a>` tags and wraps bare URLs in anchor tags,
 * stripping trailing sentence punctuation while keeping balanced URL parentheses.
 *
 * @param {string} match - Full regex match.
 * @param {string|undefined} existing_anchor - Existing `<a>...</a>` match if present.
 * @param {string|undefined} raw_url - Bare URL match if present.
 * @returns {string} Formatted HTML fragment.
 */
function Format_Url_Match(match, existing_anchor, raw_url)
{
  let res = match;
  if (!existing_anchor && raw_url)
  {
    let url = raw_url;
    let trailing = "";
    while (url.length > 0)
    {
      const last_char = url[url.length - 1];
      const is_punct = ".,!?;:".includes(last_char);
      const is_unmatched_paren =
        last_char === ")" && (url.split("(").length - 1) < (url.split(")").length - 1);
      const is_unmatched_bracket =
        last_char === "]" && (url.split("[").length - 1) < (url.split("]").length - 1);

      if (is_punct || is_unmatched_paren || is_unmatched_bracket)
      {
        trailing = last_char + trailing;
        url = url.slice(0, -1);
      }
      else
      {
        break;
      }
    }

    if (url.length > 0)
    {
      const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      res = `<a href="${href}" target="_blank" rel="noopener noreferrer">${url}</a>${trailing}`;
    }
  }

  return res;
}

function On_Click_View_Btn(e)
{
  const timer = e.detail.timer;

  const date_options = 
  {
    weekday: "long",
    year: "numeric", month: "long", day: "numeric",
    hour: "numeric", minute: "2-digit", second: "2-digit",
    hour12: true
  };
  const view_timer = 
  {
    ...timer,
    time:
      timer.time ? new Date(timer.time).toLocaleString(undefined, date_options) : null,
    recurrence: Format_Recurrence(timer.recurrence),
    description: Format_Description(timer.description),
  };

  timer_view_dlg.Show_Modal(view_timer);
}

function On_Click_Delete(e)
{
  const timer = e.detail.timer;

  confirm_msg.innerText = 
    timer.title ? 
      " you want to delete the \"" + timer.title + "\" timer" :
      " you want to delete this timer";

  confirm_ok_btn.onclick = On_Click_Delete_Ok;
  confirm_ok_btn.timer = timer;
  confirm_dlg.showModal();
}

function On_Click_Quiet(e) 
{
  const timer = e.detail.timer;
  Alarm_Off(timer);
}

async function On_Timer_Completed(e)
{
  const timer = e.detail.timer;
  if (!timer.recurrence || !timer.recurrence.rate || timer.recurrence.rate <= 0)
  {
    timer.triggered = true;
    await Save_Timer(timer);
  }

  Alarm_On(timer);
}

function Render_Timer(timer)
{
  const event_elem = document.createElement("de-event");
  event_elem.id = "panel_" + timer.id;
  event_elem.classList.add("timer-panel");
  events_elem.append(event_elem);

  event_elem.value = timer;
  if (active_alarms.has(timer.id))
  {
    event_elem.Set_Alarm(true);
  }

  event_elem.addEventListener("view", On_Click_View_Btn);
  event_elem.addEventListener("edit", On_Click_Edit_Btn);
  event_elem.addEventListener("delete", On_Click_Delete);
  event_elem.addEventListener("quiet", On_Click_Quiet);
  event_elem.addEventListener("completed", On_Timer_Completed);
}

// timer dlg ================================================================================

function On_Click_Add()
{
  timer_edit_dlg.Show_Modal(null);
}

function On_Click_Edit_Btn(e)
{
  const timer = e.detail.timer;

  timer_edit_dlg.Show_Modal(timer);
}

async function On_Click_Ok()
{
  const dlg = timer_edit_dlg;
  const timer = dlg.value;
  const is_edit = Boolean(dlg.timer);
  if (is_edit)
  {
    timer.id = dlg.timer.id;
    timer.calendar_id = dlg.timer.calendar_id || `${timer.id}@tempustoi`;
    timer.sequence = (typeof dlg.timer.sequence === "number" ? dlg.timer.sequence : 0) + 1;
    timer.updated_at = Date.now();
    if (timer.time > Date.now())
    {
      timer.triggered = false;
      Alarm_Stop(timer.id);
    }
  }
  else
  {
    timer.id = crypto.randomUUID();
    timer.calendar_id = `${timer.id}@tempustoi`;
    timer.sequence = 0;
    timer.updated_at = Date.now();
  }

  await Save_Timer(timer);

  const timers = await Select_Timers();
  Render_Timers(timers);
  Update_Nav();
  Track_Event(is_edit ? "timer_edited" : "timer_created");
}

// de-task component ========================================================================

/**
 * Renders all tasks into the dedicated `#tasks_elem` list above the timers list.
 *
 * @param {Array<Task>} tasks - Array of tasks to display.
 */
function Render_Tasks(tasks)
{
  if (tasks)
  {
    tasks_elem.replaceChildren();
    Sort_Tasks(tasks);
    for (const task of tasks)
    {
      Render_Task(task);
    }
  }
}

/**
 * Sorts tasks in place by creation timestamp ascending so list order remains stable
 * when toggling completion state.
 *
 * @param {Array<Task>} tasks - Array of tasks to sort.
 */
function Sort_Tasks(tasks)
{
  if (tasks)
  {
    tasks.sort(By_Created_At);
  }
}

/**
 * Comparator that orders tasks by `created_at` ascending.
 *
 * @param {Task} t1 - First task.
 * @param {Task} t2 - Second task.
 * @returns {number} Sort order difference.
 */
function By_Created_At(t1, t2)
{
  const res = (t1.created_at || 0) - (t2.created_at || 0);
  return res;
}

/**
 * Creates, appends, and wires a `<de-task>` element for a single task inside `tasks_elem`.
 *
 * @param {Task} task - Task record to render.
 */
function Render_Task(task)
{
  const task_elem = document.createElement("de-task");
  task_elem.id = "task_panel_" + task.id;
  task_elem.classList.add("task-panel");
  tasks_elem.append(task_elem);

  task_elem.value = task;
  task_elem.addEventListener("view", On_Click_Task_View);
  task_elem.addEventListener("edit", On_Click_Task_Edit);
  task_elem.addEventListener("check", On_Click_Task_Check);
  task_elem.addEventListener("delete", On_Click_Task_Delete);
}

/**
 * Opens the View Task dialog populated with formatted completion time and description.
 *
 * @param {CustomEvent} e - View event dispatched by `<de-task>`.
 */
function On_Click_Task_View(e)
{
  const task = e.detail.task;
  const date_options =
  {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  };
  const view_task =
  {
    ...task,
    completed_at:
      task.completed_at ? new Date(task.completed_at).toLocaleString(undefined, date_options) : null,
    description: Format_Description(task.description)
  };

  task_view_dlg.Show_Modal(view_task);
}

/**
 * Opens the task dialog to edit an existing task.
 *
 * @param {CustomEvent} e - Edit event dispatched by `<de-task>`.
 */
function On_Click_Task_Edit(e)
{
  const task = e.detail.task;
  task_edit_dlg.Show_Modal(task);
}

/**
 * Persists a task's updated completion timestamp when checked or unchecked.
 *
 * @param {CustomEvent} e - Check event dispatched by `<de-task>`.
 * @returns {Promise<void>}
 */
async function On_Click_Task_Check(e)
{
  const task = e.detail.task;
  if (task)
  {
    await Save_Task(task);
    if (task.completed_at)
    {
      Track_Event("task_completed");
    }
  }
}

/**
 * Prompts the user for confirmation before deleting a task.
 *
 * @param {CustomEvent} e - Delete event dispatched by `<de-task>`.
 */
function On_Click_Task_Delete(e)
{
  const task = e.detail.task;

  confirm_msg.innerText =
    task.title ?
      " you want to delete the \"" + task.title + "\" task" :
      " you want to delete this task";

  confirm_ok_btn.onclick = On_Click_Task_Delete_Ok;
  confirm_ok_btn.task = task;
  confirm_dlg.showModal();
}

/**
 * Removes the confirmed task from the DOM and IndexedDB `task` store.
 *
 * @param {MouseEvent} e - Click event from the confirmation OK button.
 * @returns {Promise<void>}
 */
async function On_Click_Task_Delete_Ok(e)
{
  const btn_elem = e.target;
  const task_id = btn_elem.task.id;

  await Delete_Task(task_id);

  const panel_elem = document.getElementById("task_panel_" + task_id);
  if (panel_elem)
  {
    panel_elem.remove();
  }

  Update_Nav();
}

// task dlg =================================================================================

/**
 * Opens the task dialog to create a new task.
 */
function On_Click_Add_Task()
{
  menu_panel.hidePopover();
  task_edit_dlg.Show_Modal(null);
}

/**
 * Persists a created or edited task into the IndexedDB `task` table and refreshes the task list.
 *
 * @returns {Promise<void>}
 */
async function On_Click_Task_Ok()
{
  const dlg = task_edit_dlg;
  const task = dlg.value;
  const now = Date.now();
  const is_edit = Boolean(dlg.task);

  if (is_edit)
  {
    task.id = dlg.task.id;
    task.created_at = dlg.task.created_at || now;
    task.updated_at = now;
    task.completed_at = dlg.task.completed_at || null;
  }
  else
  {
    task.id = crypto.randomUUID();
    task.created_at = now;
    task.updated_at = now;
    task.completed_at = null;
  }

  await Save_Task(task);

  const tasks = await Select_Tasks();
  Render_Tasks(tasks);
  Update_Nav();
  if (!is_edit)
  {
    Track_Event("task_created");
  }
}

/**
 * Retrieves all task records from the IndexedDB `task` store.
 *
 * @returns {Promise<Array<Task>>} Array of stored tasks.
 */
async function Select_Tasks()
{
  let tasks = [];
  try
  {
    const stored_tasks = await db.Get_All(TASK_TABLE);
    if (Array.isArray(stored_tasks))
    {
      tasks = stored_tasks;
    }
  }
  catch (e)
  {
    console.error("Failed to select tasks from IndexedDB:", e);
  }

  return tasks;
}

/**
 * Inserts or updates a task record in the IndexedDB `task` store.
 *
 * @param {Task} task - Task record to store.
 * @returns {Promise<void>}
 */
async function Save_Task(task)
{
  if (!task.id)
  {
    task.id = crypto.randomUUID();
  }
  await Idx_Db.Put(db.db, TASK_TABLE, task);
}

/**
 * Deletes a single task record from the IndexedDB `task` store.
 *
 * @param {number|string} id - Task identifier to delete.
 * @returns {Promise<void>}
 */
async function Delete_Task(id)
{
  await db.Delete(TASK_TABLE, [id]);
}

// duration timers ==========================================================================

/**
 * Comparator that sorts duration timers by their target occurrence timestamp ascending
 * (earliest occurrence at the top; timers without a valid time placed last).
 *
 * @param {DurationTimer} t1 - First duration timer.
 * @param {DurationTimer} t2 - Second duration timer.
 * @returns {number} Sort order difference.
 */
function By_Occurrence_Time(t1, t2)
{
  let res = 0;

  if (!t1.time && !t2.time)
  {
    res = 0;
  }
  else if (!t1.time)
  {
    res = 1;
  }
  else if (!t2.time)
  {
    res = -1;
  }
  else
  {
    res = t1.time - t2.time;
  }

  return res;
}

/**
 * Sorts duration timers in place so the earliest occurrence appears at the top.
 *
 * @param {Array<DurationTimer>} timers - Array of duration timers to sort.
 * @returns {void}
 */
function Sort_Duration_Timers(timers)
{
  if (Array.isArray(timers))
  {
    timers.sort(By_Occurrence_Time);
  }
}

/**
 * Renders all duration timers into `<section id="timers_elem">` ordered earliest-first.
 *
 * @param {Array<DurationTimer>} timers - Array of duration timers to render.
 * @returns {void}
 */
function Render_Duration_Timers(timers)
{
  if (timers)
  {
    timers_elem.replaceChildren();
    Sort_Duration_Timers(timers);
    for (const timer of timers)
    {
      Render_Duration_Timer(timer);
    }
  }
}

/**
 * Creates, appends, and wires a `<de-timer-item>` panel for a single duration timer inside `timers_elem`.
 *
 * @param {DurationTimer} timer - Duration timer record to render.
 * @returns {void}
 */
function Render_Duration_Timer(timer)
{
  const panel_elem = document.createElement("de-timer-item");
  panel_elem.id = "timer_panel_" + timer.id;
  panel_elem.classList.add("timer-panel");
  timers_elem.append(panel_elem);

  panel_elem.value = timer;
  if (active_alarms.has(timer.id))
  {
    panel_elem.Set_Alarm(true);
  }

  panel_elem.addEventListener("view", On_Click_View_Btn);
  panel_elem.addEventListener("edit", On_Click_Duration_Timer_Edit);
  panel_elem.addEventListener("delete", On_Click_Duration_Timer_Delete);
  panel_elem.addEventListener("quiet", On_Click_Duration_Timer_Quiet);
  panel_elem.addEventListener("completed", On_Duration_Timer_Completed);
}

/**
 * Opens `timer_dlg` to edit an existing duration timer.
 *
 * @param {CustomEvent} e - Edit event dispatched by `<de-timer-item>` inside `timers_elem`.
 * @returns {void}
 */
function On_Click_Duration_Timer_Edit(e)
{
  const timer = e.detail.timer;
  timer_dlg.Show_Modal(timer);
}

/**
 * Prompts the user for confirmation before deleting a duration timer.
 *
 * @param {CustomEvent} e - Delete event dispatched by `<de-timer-item>` inside `timers_elem`.
 * @returns {void}
 */
function On_Click_Duration_Timer_Delete(e)
{
  const timer = e.detail.timer;

  confirm_msg.innerText =
    timer.title ?
      " you want to delete the \"" + timer.title + "\" timer" :
      " you want to delete this timer";

  confirm_ok_btn.onclick = On_Click_Duration_Timer_Delete_Ok;
  confirm_ok_btn.timer = timer;
  confirm_dlg.showModal();
}

/**
 * Deletes the confirmed duration timer from IndexedDB and removes it from `timers_elem`.
 *
 * @param {MouseEvent} e - Click event from the confirmation OK button.
 * @returns {Promise<void>}
 */
async function On_Click_Duration_Timer_Delete_Ok(e)
{
  const btn_elem = e.target;
  const timer_id = btn_elem.timer.id;

  Alarm_Stop(timer_id);
  await Delete_Duration_Timer(timer_id);

  const panel_elem = document.getElementById("timer_panel_" + timer_id);
  if (panel_elem)
  {
    panel_elem.Stop();
    panel_elem.remove();
  }

  Update_Nav();
  Track_Event("timer_deleted");
}

/**
 * Silences an active alarm on a duration timer panel.
 *
 * @param {CustomEvent} e - Quiet event dispatched by `<de-timer-item>` inside `timers_elem`.
 * @returns {void}
 */
function On_Click_Duration_Timer_Quiet(e)
{
  const timer = e.detail.timer;
  Alarm_Off(timer);
}

/**
 * Fires the alarm when a duration timer reaches zero.
 *
 * @param {CustomEvent} e - Completed event dispatched by `<de-timer-item>` inside `timers_elem`.
 * @returns {void}
 */
function On_Duration_Timer_Completed(e)
{
  const timer = e.detail.timer;
  Alarm_On(timer);
}

// duration timer dlg =======================================================================

/**
 * Opens the duration timer dialog to create a new timer.
 *
 * @returns {void}
 */
function On_Click_Add_Timer()
{
  menu_panel.hidePopover();
  timer_dlg.Show_Modal(null);
}

/**
 * Persists a created or edited duration timer into the IndexedDB `timer` store
 * and re-renders `<section id="timers_elem">` sorted earliest-first.
 *
 * @returns {Promise<void>}
 */
async function On_Click_Timer_Dlg_Ok()
{
  const dlg = timer_dlg;
  const val = dlg.value;
  const is_edit = Boolean(dlg.timer);

  const timer =
  {
    id: is_edit ? dlg.timer.id : crypto.randomUUID(),
    title: val.title || "",
    description: val.description || null,
    time: Number.isFinite(val.time) && val.time > 0 ? Math.floor(val.time) : Date.now()
  };

  if (timer.time > Date.now())
  {
    Alarm_Stop(timer.id);
  }

  await Save_Duration_Timer(timer);

  const duration_timers = await Select_Duration_Timers();
  Render_Duration_Timers(duration_timers);
  Update_Nav();
  Track_Event(is_edit ? "timer_edited" : "timer_created");
}

/**
 * Retrieves all duration timer records from the IndexedDB `timer` store.
 *
 * @returns {Promise<Array<DurationTimer>>} Array of stored duration timers.
 */
async function Select_Duration_Timers()
{
  let timers = [];
  try
  {
    const stored_timers = await db.Get_All(TIMER_TABLE);
    if (Array.isArray(stored_timers))
    {
      timers = stored_timers;
    }
  }
  catch (e)
  {
    console.error("Failed to select timers from IndexedDB:", e);
  }

  return timers;
}

/**
 * Inserts or updates a duration timer record in the IndexedDB `timer` store.
 *
 * @param {DurationTimer} timer - Duration timer record (`id`, `title`, `description`, `time`).
 * @returns {Promise<void>}
 */
async function Save_Duration_Timer(timer)
{
  if (!timer.id)
  {
    timer.id = crypto.randomUUID();
  }
  await Idx_Db.Put(db.db, TIMER_TABLE, timer);
}

/**
 * Deletes a single duration timer record from the IndexedDB `timer` store.
 *
 * @param {number|string} id - Duration timer identifier to delete.
 * @returns {Promise<void>}
 */
async function Delete_Duration_Timer(id)
{
  await db.Delete(TIMER_TABLE, [id]);
}

/**
 * Removes all duration timer records from the IndexedDB `timer` store.
 *
 * @returns {Promise<void>}
 */
async function Delete_Duration_Timers()
{
  await db.Clear_Table(TIMER_TABLE);
}
