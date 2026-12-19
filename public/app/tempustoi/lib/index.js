import DE from "/dedial/dedial.js?v=5";
import "../component/de-sun-moon/index.js?v=6";
import "../component/de-event-dlg/index.js?v=6";
import "/component/DeInputPeriod/index.js?v=5";
import "/component/DeInputRepeat/index.js?v=5";
import "/component/DeDialogForm/index.js?v=5";
import "/app/jopr/component/de-field/index.js?v=5";
import ICS from "./ICS.js?v=5";
import Recurrence from "./Recurrence.js?v=5";
import DB_SCHEMA from "../db/schema.js?v=6";
import Idx_Db from "/lib/Idx_Db.js?v=6";
import Utils from "/lib/Utils.js?v=5";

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

const EVENT_TABLE = "event";
const LEGACY_STORAGE_KEY = "tempustoi";
const active_alarms = new Map();
let db = null;

Main();
async function Main()
{
  if ("serviceWorker" in navigator) 
  {
    await navigator.serviceWorker.register("./lib/tempustoi-service-worker.js");
  }

  db = await Idx_Db.New(DB_SCHEMA);
  await Migrate_Local_Storage();

  if ("launchQueue" in window) 
  {
    window.launchQueue.setConsumer(On_Consume_Launch_Queue);
  }

  add_btn.addEventListener("click", On_Click_Add);
  add_timer_btn.addEventListener("click", On_Click_Add);
  add_event_btn.addEventListener("click", On_Click_Add);
  del_all_btn.addEventListener("click", On_Click_Del_All);
  timer_edit_dlg.addEventListener("ok", On_Click_Ok);
  sound_btn.addEventListener("click", On_Click_Sound);
  about_btn.addEventListener("click", On_Click_About);
  save_btn.addEventListener("click", On_Click_Save);
  download_ics_btn.addEventListener("click", On_Click_Download_Ics);
  load_btn.addEventListener("click", On_Click_Load_Btn);
  menu_close_btn.addEventListener("click", On_Click_Close_Menu);

  const landing_add_btn = document.getElementById("landing_add_btn");
  if (landing_add_btn)
  {
    landing_add_btn.addEventListener("click", On_Click_Add);
  }

  const landing_demo_btn = document.getElementById("landing_demo_btn");
  if (landing_demo_btn)
  {
    landing_demo_btn.addEventListener("click", On_Click_Demo);
  }

  const alarmed_timers = await Check_Startup_Alarms();
  const timers = await Select_Timers();
  Render_Timers(timers);
  Update_Nav();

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

function Ads()
{
  //ezstandalone.cmd.push(function() {ezstandalone.showAds(101)});

  const observer = new MutationObserver(On_Mutation);
  On_Mutation.observer = observer;
  observer.observe(document.documentElement, { childList: true, subtree: false });
  function On_Mutation(mutations)
  {
    for (const mutation of mutations)
    {
      for (const node of mutation.addedNodes)
      {
        if (ads_elem && node.nodeType === 1 && node.nodeName == "IFRAME")
        {
          node.style.cssText = "width:100%;position:relative;border:none;";
          ads_elem.appendChild(node);

          console.log("iframe intercepted.");
        }
      }
    }
  }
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
  }
}

async function On_Click_Demo()
{
  const sample_timers = Generate_Sample_Timers();
  await Save_Timers(sample_timers);
  Render_Timers(sample_timers);
  Update_Nav();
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

function On_Click_Sound()
{
  sound_btn.innerText = "Sound On";
  sound_btn.classList.add("on");
}

async function On_Click_Delete_Ok(e)
{
  const btn_elem = e.target;
  const timer_id = btn_elem.timer.id;

  Alarm_Stop(timer_id);

  const timer_elem = document.getElementById("timer_" + timer_id);
  if (timer_elem) timer_elem.stop();

  const panel_elem = document.getElementById("panel_" + timer_id);
  if (panel_elem) panel_elem.remove();
  
  Update_Nav();

  await Delete_Timer(timer_id);
}

// Function referenced by the confirm delete all dialog
async function On_Click_Del_All_Ok()
{
  Alarm_Stop_All();

  for (const timer_elem of document.querySelectorAll("de-timer"))
  {
    timer_elem.stop();
  }

  timers_elem.replaceChildren();
  Update_Nav();

  await Delete_Timers();
}

// rendering ================================================================================

function Set_Animations(panel_elem)
{
  let show_animations = true;
  const show_animations_str = localStorage.getItem("tempustoi-show-anim");
  if (show_animations_str)
  {
    show_animations = JSON.parse(show_animations_str);
  }
  if (show_animations)
  {
    let dial = panel_elem.querySelector(".seconds");
    dial.classList.add("anim-seconds");

    dial = panel_elem.querySelector(".minutes");
    dial.classList.add("anim-minutes");

    dial = panel_elem.querySelector(".hours");
    dial.classList.add("anim-hours");

    dial = panel_elem.querySelector(".days");
    dial.classList.add("anim-days");
  }
}

function Render_Timers(timers)
{
  if (timers)
  {
    document.querySelectorAll(".timer-panel").forEach((elem) => elem.remove());

    Sort_Timers(timers);
    for (const timer of timers)
    {
      if (typeof timer.id =="string" && timer.id.startsWith("timer_"))
      {
        const id = parseInt(timer.id.slice(6));
        timer.id = id;
      }

      const event_elem = document.createElement("de-event");
      event_elem.id = "panel_" + timer.id;
      event_elem.classList.add("timer-panel");
      timers_elem.append(event_elem);
      Render_Timer(timer);
    }
  }
}

function Render_Timer_Title(panel_elem, timer)
{
  if (timer.time)
  {
    const date = new Date(timer.time);
    const date_format =
    {
      weekday: "short", 
      day: "numeric",
      month: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    };
    const date_str = date.toLocaleString(undefined, date_format);
    panel_elem.time_elem.textContent = date_str;

    if (Timer_Is_Overdue(timer))
    {
      panel_elem.overdue_elem.style.display = null;
    }
  }

  if (timer.title)
  {
    panel_elem.title_text_elem.textContent = timer.title;
  }

  if (timer.time || timer.title)
  {
    panel_elem.title_elem.style.display = null;
  }
}

function Update_Nav()
{
  const timer_elems = document.querySelectorAll("de-timer");
  const has_timers = timer_elems.length > 0;

  const landing_elem = document.getElementById("landing_elem");
  if (landing_elem)
  {
    landing_elem.hidden = has_timers;
  }

  bk.hidden = has_timers;
  about_btn.hidden = !has_timers;
  del_all_btn.hidden = !has_timers;
  save_btn.hidden = !has_timers;
  download_ics_btn.hidden = !has_timers;

  if (window.matchMedia("(display-mode: standalone)").matches)
  {
    sound_btn.hidden = true;
  }
}

function Alarm_On(timer)
{
  if (!timer || !timer.id) return;

  if (active_alarms.has(timer.id))
  {
    clearTimeout(active_alarms.get(timer.id));
  }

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

  const timeout_id = setTimeout(() => Alarm_Off(timer), 30000);
  active_alarms.set(timer.id, timeout_id);

  const quiet_btn_elem = document.getElementById("quiet_btn_" + timer.id);
  const panel_elem = document.getElementById("panel_" + timer.id);
  if (quiet_btn_elem && panel_elem)
  {
    quiet_btn_elem.hidden = false;
    panel_elem.classList.add("alarm");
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

    const panel_elem = document.getElementById("panel_" + timer.id);
    if (panel_elem)
    {
      panel_elem.classList.remove("alarm");
    }

    const quiet_btn_elem = document.getElementById("quiet_btn_" + timer.id);
    if (quiet_btn_elem)
    {
      quiet_btn_elem.hidden = true;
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

function Timer_Is_Overdue(timer)
{
  return timer.time <= Date.now();
}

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

function On_Click_View_Btn(e)
{
  const btn_elem = e.target;
  const timer = btn_elem.timer;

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
  }

  timer_view_dlg.Show_Modal(view_timer);
}

function On_Click_Delete(e)
{
  const del_btn = e.target;

  confirm_msg.innerText = 
    del_btn.timer.title ? 
      " you want to delete the \"" + del_btn.timer.title + "\" timer" :
      " you want to delete this timer";

  confirm_ok_btn.onclick = On_Click_Delete_Ok;
  confirm_ok_btn.timer = del_btn.timer;
  confirm_dlg.showModal();
}

function On_Click_Stop(e)
{
  const stop_btn_elem = e.target;
  const timer_elem = document.getElementById("timer_" + stop_btn_elem.timer.id);

  timer_elem.toggle();
}

function On_Click_Quiet(e) 
{
  const timer = e.target.timer;
  Alarm_Off(timer);
}

async function On_Timer_Completed(e)
{
  const timer_elem = e.target;
  const timer = timer_elem.timer;
  if (!timer.recurrence || !timer.recurrence.rate || timer.recurrence.rate <= 0)
  {
    timer.triggered = true;
    await Save_Timer(timer);
  }

  Alarm_On(timer);
}

function On_Timer_Click(event)
{
  const timer_elem = event.currentTarget;
  const elems = event.composedPath();
  const counter_elem = elems.find(elem => elem.classList.contains("counter"));
  timer_elem.On_Dial_Completed(counter_elem);
}

function Render_Timer(timer)
{
  const timer_elem_id = "timer_" + timer.id;
  const del_btn_id = "del_btn_" + timer.id;
  const view_btn_id = "view_btn_" + timer.id;
  const edit_btn_id = "edit_btn_" + timer.id;
  const stop_btn_id = "stop_btn_" + timer.id;
  const quiet_btn_id = "quiet_btn_" + timer.id;
  const panel_id = "panel_" + timer.id;

  const html = `
    <header class="timer">
      <label cid="title_elem" style="display:none;">
        <span cid="time_elem" class="time"></span>
        <span cid="overdue_elem" class="time overdue" style="display:none;">(overdue)</span>
        <div cid="title_text_elem"></div>
      </label>
      <div class="btns">
        <button id="${quiet_btn_id}" hidden>Silence!</button>
        <button id="${view_btn_id}" class="view-btn img">
          <img src="./image/zoom.svg" alt="View">
        </button>
        <button id="${edit_btn_id}" class="edit-btn img">
          <img src="./image/edit.svg" alt="Edit">
        </button>
        <button id="${stop_btn_id}" class="stop-btn img">
          <img src="/images/pause.svg" alt="Pause">
        </button>
        <button id="${del_btn_id}" class="del-btn img">
          <img src="/images/bin.svg" alt="Delete">
        </button>
      </div>
    </header>
    <de-timer id="${timer_elem_id}" show-labels></de-timer>
  `;
  const panel_elem = document.getElementById(panel_id);
  panel_elem.innerHTML = html;
  Utils.Set_Id_Shortcuts(panel_elem, panel_elem, "cid");
  Render_Timer_Title(panel_elem, timer);

  const timer_elem = document.getElementById(timer_elem_id);
  timer_elem.timer = timer;
  timer_elem.time = timer.time;
  if (Timer_Is_Overdue(timer)) timer_elem.classList.add("overdue");
  
  timer_elem.start();

  const quiet_btn_elem = document.getElementById(quiet_btn_id);
  quiet_btn_elem.timer = timer;
  if (active_alarms.has(timer.id))
  {
    quiet_btn_elem.hidden = false;
    panel_elem.classList.add("alarm");
  }
  const stop_btn_elem = document.getElementById(stop_btn_id);
  stop_btn_elem.timer = timer;
  const del_btn_elem = document.getElementById(del_btn_id);
  del_btn_elem.timer = timer;
  const view_btn_elem = document.getElementById(view_btn_id);
  view_btn_elem.timer = timer;
  const edit_btn_elem = document.getElementById(edit_btn_id);
  edit_btn_elem.timer = timer;
  Set_Animations(panel_elem);

  timer_elem.addEventListener("click", On_Timer_Click);
  timer_elem.addEventListener("completed", On_Timer_Completed);
  quiet_btn_elem.addEventListener("click", On_Click_Quiet);
  stop_btn_elem.addEventListener("click", On_Click_Stop);
  del_btn_elem.addEventListener("click", On_Click_Delete);
  view_btn_elem.addEventListener("click", On_Click_View_Btn);
  edit_btn_elem.addEventListener("click", On_Click_Edit_Btn);
}

// timer dlg ================================================================================

function On_Click_Add()
{
  timer_edit_dlg.Show_Modal(null);
}

function On_Click_Edit_Btn(e)
{
  const btn_elem = e.currentTarget || e.target.closest("button");
  const timer = btn_elem.timer;

  timer_edit_dlg.Show_Modal(timer);
}

async function On_Click_Ok()
{
  const dlg = timer_edit_dlg;
  const timer = dlg.value;
  if (dlg.timer)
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
}
