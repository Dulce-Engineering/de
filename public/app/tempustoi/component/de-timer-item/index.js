import Utils from "../../../../lib/Utils.js";
import "../../../../component/de-btn-check/index.js";
import "../../../../component/de-toolbar-menu/index.js";
import Recurrence from "../../lib/Recurrence.js";

/**
 * Recurrence configuration structure for timers.
 * @typedef {Object} TimerRecurrence
 * @property {number} [rate] - Repeat interval rate.
 * @property {'SCALE_DAY'|'SCALE_WEEK'|'SCALE_MONTH'|'SCALE_YEAR'} [scale] - Repeat time scale.
 * @property {Array<string>} [weekdays] - Selected days of the week when recurring weekly.
 * @property {'MONTH_DAY'|'MONTH_WEEK'} [month] - Month recurrence rule mode.
 */

/**
 * Data structure representing a Timer entity.
 * @typedef {Object} Timer
 * @property {number|string} [id] - Unique identifier of the timer.
 * @property {string} [calendar_id] - Unique calendar event UID for ICS export/import to prevent duplicate events.
 * @property {number} [sequence] - Revision sequence number incremented on each update to ensure changes are applied when importing.
 * @property {number} [updated_at] - Timestamp in milliseconds when the timer was last modified.
 * @property {string} [title] - Title/label of the timer.
 * @property {string|null} [description] - Detailed description of the timer.
 * @property {number} [time] - Target completion timestamp in milliseconds.
 * @property {TimerRecurrence} [recurrence] - Optional recurrence rule for recurring timers.
 * @property {boolean} [triggered] - Whether the timer alarm has fired.
 */

/**
 * DeTimerItem is a Web Component that encapsulates the display and interaction logic
 * of an individual duration timer item in the TempusToi PWA.
 *
 * It manages the header display (title, formatted scheduled time, overdue indicator,
 * and action controls: silence, view, edit, toggle/pause, delete) and hosts a `<de-timer>`
 * element to display animated countdown dials.
 *
 * @customElement de-timer-item
 *
 * @property {HTMLElement} title_elem - Header label container for the timer title and timestamp.
 * @property {HTMLElement} time_elem - Element displaying the formatted target time.
 * @property {HTMLElement} overdue_elem - Badge element displayed when the timer timestamp is past due.
 * @property {HTMLElement} title_text_elem - Element displaying the timer title text.
 * @property {HTMLElement} menu_elem - `<de-toolbar-menu>` action bar containing silence, view, edit, pause/resume, and delete controls.
 * @property {HTMLElement} quiet_btn - `<de-toolbar-btn>` to silence/dismiss an active alarm.
 * @property {HTMLElement} stop_btn - `<de-btn-check>` component toggling pause/resume state.
 * @property {HTMLElement} timer_elem - The child `<de-timer>` countdown component instance.
 * @property {Timer|null} timer - The current timer data object.
 *
 * @fires CustomEvent#view - Dispatched when the user clicks the view button.
 * @fires CustomEvent#edit - Dispatched when the user clicks the edit button.
 * @fires CustomEvent#delete - Dispatched when the user clicks the delete button.
 * @fires CustomEvent#stop - Dispatched when the user clicks the pause/stop toggle button.
 * @fires CustomEvent#quiet - Dispatched when the user clicks the silence button.
 * @fires CustomEvent#completed - Dispatched when the countdown finishes and triggers.
 */
class DeTimerItem extends HTMLElement
{
  static tname = "de-timer-item";

  /**
   * Initializes the DeTimerItem component instance and binds event handler methods.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.pending_value = null;
    this.pending_alarm = false;
    this.is_paused = false;
    this.timer = null;
  }

  /**
   * Lifecycle callback invoked when the element is inserted into the DOM.
   * Triggers template rendering and event registration.
   */
  connectedCallback()
  {
    this.Render();
  }

  /**
   * Lifecycle callback invoked when the element is removed from the DOM.
   * Stops the child countdown timer to avoid leaking intervals.
   */
  disconnectedCallback()
  {
    this.Stop();
  }

  // properties ===============================================================

  /**
   * Sets the timer data model object and refreshes the component display.
   *
   * @param {Timer} v - Timer data object.
   */
  set value(v)
  {
    this.timer = v;
    if (this.rendered)
    {
      this.Update();
    }
    else
    {
      this.pending_value = v;
    }
  }

  /**
   * Gets the current timer data model object.
   *
   * @returns {Timer|null} The current timer object.
   */
  get value()
  {
    return this.timer;
  }

  // methods ==================================================================

  /**
   * Formats a recurrence configuration into a human-readable text string.
   *
   * @param {TimerRecurrence} recurrence - The recurrence configuration object.
   * @returns {string|null} Formatted recurrence text or null if non-recurring.
   */
  static Format_Recurrence(recurrence)
  {
    const res = Recurrence.Format(recurrence);
    return res;
  }

  /**
   * Determines whether the current timer timestamp has elapsed.
   *
   * @returns {boolean} True if the timer is past due.
   */
  Is_Overdue()
  {
    const res = this.timer && this.timer.time ? this.timer.time <= Date.now() : false;
    return res;
  }

  /**
   * Sets or clears the active alarm state and toggles the silence button.
   *
   * @param {boolean} [active=true] - True to activate alarm visual styles, false to deactivate.
   */
  Set_Alarm(active = true)
  {
    this.pending_alarm = Boolean(active);
    if (this.quiet_btn)
    {
      this.quiet_btn.hidden = !active;
    }
    if (active)
    {
      this.classList.add("alarm");
    }
    else
    {
      this.classList.remove("alarm");
    }
  }

  /**
   * Applies dial animation CSS classes based on user preferences in localStorage.
   */
  Set_Animations()
  {
    let show_animations = true;
    const show_animations_str = localStorage.getItem("tempustoi-show-anim");
    if (show_animations_str)
    {
      show_animations = JSON.parse(show_animations_str);
    }
    if (show_animations)
    {
      const dial_seconds = this.querySelector(".seconds");
      dial_seconds?.classList.add("anim-seconds");

      const dial_minutes = this.querySelector(".minutes");
      dial_minutes?.classList.add("anim-minutes");

      const dial_hours = this.querySelector(".hours");
      dial_hours?.classList.add("anim-hours");

      const dial_days = this.querySelector(".days");
      dial_days?.classList.add("anim-days");
    }
  }

  /**
   * Updates the timer title, formatted date/time string, and overdue badge.
   */
  Render_Title()
  {
    if (this.timer)
    {
      if (this.timer.time)
      {
        const date = new Date(this.timer.time);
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
        this.time_elem.textContent = date_str;

        if (this.Is_Overdue())
        {
          this.overdue_elem.style.display = null;
        }
        else
        {
          this.overdue_elem.style.display = "none";
        }
      }
      else
      {
        this.time_elem.textContent = "";
        this.overdue_elem.style.display = "none";
      }

      if (this.timer.title)
      {
        this.title_text_elem.textContent = this.timer.title;
      }
      else
      {
        this.title_text_elem.textContent = "";
      }

      if (this.timer.time || this.timer.title)
      {
        this.title_elem.style.display = null;
      }
      else
      {
        this.title_elem.style.display = "none";
      }
    }
  }

  /**
   * Synchronizes all visual elements and the child countdown timer with current timer state.
   */
  Update()
  {
    if (this.timer)
    {
      this.Render_Title();
      if (this.menu_elem)
      {
        this.menu_elem.event_data = this.timer;
      }

      if (this.timer_elem)
      {
        this.timer_elem.timer = this.timer;
        this.timer_elem.time = this.timer.time;
        if (this.Is_Overdue())
        {
          this.timer_elem.classList.add("overdue");
        }
        else
        {
          this.timer_elem.classList.remove("overdue");
        }
        this.timer_elem.start?.();
        this.is_paused = false;
        this.Update_Paused_State();
      }

      this.Set_Animations();
    }
  }

  /**
   * Synchronizes the `.paused` class and `<de-btn-check>` pause/resume checked state
   * with `this.is_paused`.
   */
  Update_Paused_State()
  {
    this.classList.toggle("paused", this.is_paused);
    if (this.stop_btn)
    {
      this.stop_btn.checked = this.is_paused;
    }
  }

  /**
   * Pauses the countdown timer display and dial animations.
   */
  Stop()
  {
    this.timer_elem?.stop?.();
    this.is_paused = true;
    this.Update_Paused_State();
  }

  /**
   * Toggles the countdown timer display and dial animations between running and paused states
   * without altering the target deadline.
   */
  Toggle()
  {
    this.timer_elem?.toggle?.();
    this.is_paused = !Boolean(this.timer_elem?.interval_id);
    this.Update_Paused_State();
  }

  // events ===================================================================

  /**
   * Handles click on the View button and dispatches a 'view' event.
   * @param {MouseEvent} [e] - Click event.
   */
  On_Click_View(e)
  {
    e?.stopPropagation?.();
    this.dispatchEvent(new CustomEvent("view", {
      detail: { timer: this.timer },
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Handles click on the Edit button and dispatches an 'edit' event.
   * @param {MouseEvent} [e] - Click event.
   */
  On_Click_Edit(e)
  {
    e?.stopPropagation?.();
    this.dispatchEvent(new CustomEvent("edit", {
      detail: { timer: this.timer },
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Handles click on the Delete button and dispatches a 'delete' event.
   * @param {MouseEvent} [e] - Click event.
   */
  On_Click_Delete(e)
  {
    e?.stopPropagation?.();
    this.dispatchEvent(new CustomEvent("delete", {
      detail: { timer: this.timer },
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Handles click on the Stop/Pause button, toggles timer state, and dispatches a 'stop' event.
   * @param {MouseEvent} [e] - Click event.
   */
  On_Click_Stop(e)
  {
    e?.stopPropagation?.();
    this.Toggle();
    this.dispatchEvent(new CustomEvent("stop", {
      detail: { timer: this.timer },
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Handles click on the Silence button, clears alarm state, and dispatches a 'quiet' event.
   * @param {MouseEvent} [e] - Click event.
   */
  On_Click_Quiet(e)
  {
    e?.stopPropagation?.();
    this.Set_Alarm(false);
    this.dispatchEvent(new CustomEvent("quiet", {
      detail: { timer: this.timer },
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Handles click events on the countdown dials.
   * @param {MouseEvent} event - Click event.
   */
  On_Timer_Click(event)
  {
    const elems = event.composedPath();
    const counter_elem = elems.find(elem => elem.classList?.contains("counter"));
    if (counter_elem && this.timer_elem?.On_Dial_Completed)
    {
      this.timer_elem.On_Dial_Completed(counter_elem);
    }
  }

  /**
   * Handles the 'completed' event from the child timer, activates alarm, and dispatches 'completed'.
   * @param {CustomEvent} [e] - Completed event.
   */
  On_Timer_Completed(e)
  {
    e?.stopPropagation?.();
    if (this.timer && (!this.timer.recurrence || !this.timer.recurrence.rate || this.timer.recurrence.rate <= 0))
    {
      this.timer.triggered = true;
    }
    this.Set_Alarm(true);
    this.dispatchEvent(new CustomEvent("completed", {
      detail: { timer: this.timer },
      bubbles: true,
      composed: true
    }));
  }

  // rendering ================================================================

  /**
   * Returns the component's inline HTML template string.
   *
   * @returns {string} HTML markup for the timer header and countdown dials.
   */
  Layout_HTML()
  {
    const arc_id = "arc_" + crypto.randomUUID();
    const html = `
      <header class="timer">
        <span class="type-icon" role="img" aria-label="Timer" title="Timer"></span>
        <label cid="title_elem" style="display:none;">
          <span cid="time_elem" class="time"></span>
          <span cid="overdue_elem" class="time overdue" style="display:none;">(overdue)</span>
          <div cid="title_text_elem"></div>
        </label>
        <de-toolbar-btn cid="quiet_btn" event-id="quiet" btn-label="Silence!" hidden></de-toolbar-btn>
        <de-toolbar-menu cid="menu_elem" compact img-base="/images">
          <svg slot="header" class="menu-title-svg" viewBox="0 0 320 75" aria-hidden="true">
            <path id="${arc_id}" d="M 10 68 A 260 110 0 0 1 310 68" fill="none" stroke="none"/>
            <text>
              <textPath href="#${arc_id}" startOffset="50%" text-anchor="middle">
                Timer Menu
              </textPath>
            </text>
          </svg>
          <de-toolbar-btn event-id="view" btn-label="View Timer" btn-img="/app/tempustoi/image/zoom.svg"></de-toolbar-btn>
          <de-toolbar-btn event-id="edit" btn-label="Edit Timer" btn-img="/app/tempustoi/image/edit.svg"></de-toolbar-btn>
          <de-btn-check
            cid="stop_btn"
            event-id="stop"
            src-unchecked="/images/pause.svg"
            src-checked="/images/play.svg"
            label-unchecked="Pause Timer"
            label-checked="Resume Timer"
            close-menu
          ></de-btn-check>
          <de-toolbar-btn event-id="delete" btn-label="Delete Timer" btn-img="/images/bin.svg"></de-toolbar-btn>
        </de-toolbar-menu>
      </header>
      <de-timer cid="timer_elem" show-labels></de-timer>
    `;

    return html;
  }

  /**
   * Renders the inline layout template into the component, binds `cid` shortcuts,
   * attaches toolbar and timer event listeners, and applies any pending value or alarm state.
   */
  Render()
  {
    const html = this.Layout_HTML();
    const html_elements = Utils.To_Document(html, this);
    Utils.Set_Id_Shortcuts(html_elements, this, "cid");
    this.replaceChildren(html_elements);

    this.quiet_btn.addEventListener("quiet", this.On_Click_Quiet);
    this.menu_elem.addEventListener("view", this.On_Click_View);
    this.menu_elem.addEventListener("edit", this.On_Click_Edit);
    this.menu_elem.addEventListener("stop", this.On_Click_Stop);
    this.menu_elem.addEventListener("delete", this.On_Click_Delete);

    this.timer_elem.addEventListener("click", this.On_Timer_Click);
    this.timer_elem.addEventListener("completed", this.On_Timer_Completed);

    this.rendered = true;
    if (this.pending_value)
    {
      this.value = this.pending_value;
      this.pending_value = null;
    }
    if (this.pending_alarm)
    {
      this.Set_Alarm(true);
    }
  }
}

Utils.Register_Element(DeTimerItem);
export default DeTimerItem;
