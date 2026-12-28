import Ctx from "../lib/Ctx.js?v=1";

/**
 * Nc_Btn_Bar is the unified Nauti-Cats toolbar component housing the left-aligned
 * application title and active level name alongside right-aligned gameplay/editor
 * controls (`Details`, `Load`, `Save`, `Pause`/`Continue`/`Start`, `Restart`,
 * `Next Level`, `Fire!`), the Ko-fi support link, and a settings button that opens
 * the settings modal dialog (audio controls, `Replay Story`, and `Reset to Level 1`)
 * persisted via `Ctx`.
 *
 * @customElement nc-btn-bar
 * @attribute {string} [title-text="Nauti-Cats"] - Application title displayed on the left.
 * @attribute {string} [home-href="index.html"] - Destination URL for the title link (empty string disables link).
 * @attribute {string} [level-name=""] - Active level name displayed beside the application title.
 * @property {Ctx} ctx - Shared Nauti-Cats context managing persisted settings in `localStorage["nauti-cats"]`.
 * @property {HTMLAnchorElement} title_elem - Title link element (`cid="title_elem"`).
 * @property {HTMLImageElement} title_img - Main logo image inside `title_elem` (`cid="title_img"`).
 * @property {HTMLSpanElement} level_name_elem - Element displaying the active level name (`cid="level_name_elem"`).
 * @property {HTMLButtonElement} start_btn - Button to pause or resume the simulation (`cid="start_btn"`).
 * @property {HTMLButtonElement} details_btn - Button to open the level details editor dialog (`cid="details_btn"`).
 * @property {HTMLButtonElement} download_btn - Button to download the active level as a JSON file (`cid="download_btn"`).
 * @property {HTMLButtonElement} upload_btn - Button to upload a level JSON file (`cid="upload_btn"`).
 * @property {HTMLButtonElement} reset_btn - Button to restart the current level (`cid="reset_btn"`).
 * @property {HTMLButtonElement} replay_story_btn - Button to replay the active level's intro cutscene (`cid="replay_story_btn"`).
 * @property {HTMLButtonElement} next_level_btn - Button shown on round completion to advance to the next level (`cid="next_level_btn"`).
 * @property {HTMLButtonElement} fire_btn - Prominent button to fire a cat from the active cannon (`cid="fire_btn"`).
 * @property {HTMLAnchorElement} kofi_elem - Ko-fi support link element (`cid="kofi_elem"`).
 * @property {HTMLButtonElement} settings_btn - Gear button opening the audio settings dialog (`cid="settings_btn"`).
 * @property {HTMLDialogElement} settings_dlg - Modal audio settings dialog (`cid="settings_dlg"`).
 * @property {HTMLInputElement} mute_input - Checkbox toggling mute for all audio (`cid="mute_input"`).
 * @property {HTMLInputElement} music_vol_input - Range slider (0–100) for music volume (`cid="music_vol_input"`).
 * @property {HTMLSpanElement} music_vol_val - Percentage readout for music volume (`cid="music_vol_val"`).
 * @property {HTMLInputElement} sfx_vol_input - Range slider (0–100) for SFX volume (`cid="sfx_vol_input"`).
 * @property {HTMLSpanElement} sfx_vol_val - Percentage readout for SFX volume (`cid="sfx_vol_val"`).
 * @property {HTMLSpanElement} curr_level_val - Readout showing the player's saved current level (`cid="curr_level_val"`).
 * @property {HTMLButtonElement} reset_level_btn - Button resetting saved progress back to Level 1 (`cid="reset_level_btn"`).
 * @property {HTMLButtonElement} close_settings_btn - Button closing the settings dialog (`cid="close_settings_btn"`).
 * @property {boolean} is_editor - True when configured for editor mode; false for play mode.
 * @property {boolean} has_story - True when the active level has an intro cutscene available to replay.
 * @property {boolean} has_cannon - True when the active level contains a `Cannon` object.
 * @fires CustomEvent#toggle-start - Dispatched when the `Pause`/`Continue`/`Start` button is clicked.
 * @fires CustomEvent#details - Dispatched when the `Details` button is clicked.
 * @fires CustomEvent#download - Dispatched when the `Download` button is clicked.
 * @fires CustomEvent#upload - Dispatched when the `Upload` button is clicked.
 * @fires CustomEvent#reset - Dispatched when the `Restart` button is clicked.
 * @fires CustomEvent#replay-story - Dispatched when the `Replay Story` button is clicked.
 * @fires CustomEvent#next-level - Dispatched when the `Next Level` button is clicked.
 * @fires CustomEvent#fire - Dispatched when the `Fire!` button is clicked.
 * @fires CustomEvent#settings-change - Dispatched whenever mute, music volume, or SFX volume changes.
 * @fires CustomEvent#reset-progress - Dispatched when the player resets saved level progress back to Level 1.
 */
class Nc_Btn_Bar extends HTMLElement
{
  static tname = "nc-btn-bar";

  /**
   * Lists observed HTML attributes that trigger `attributeChangedCallback`.
   *
   * @returns {Array<string>} Observed attribute names.
   */
  static get observedAttributes()
  {
    return ["title-text", "home-href", "level-name"];
  }

  /**
   * Initializes the Nc_Btn_Bar custom element, creates its `Ctx` handle, and binds `On_` event handlers.
   */
  constructor()
  {
    super();
    this.ctx = new Ctx();
    this.ctx.Utils.Bind(this, "On_");
    this.is_editor = false;
    this.has_story = false;
    this.has_cannon = false;
    this.rendered = false;
    this.pending_level_name = null;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Renders the title, action buttons, Ko-fi link, and audio settings dialog.
   */
  connectedCallback()
  {
    this.Render();
  }

  /**
   * Lifecycle callback invoked when an observed attribute changes.
   *
   * @param {string} name - Attribute name.
   * @param {string|null} old_val - Previous attribute value.
   * @param {string|null} new_val - New attribute value.
   */
  attributeChangedCallback(name, old_val, new_val)
  {
    if (old_val !== new_val && this.rendered)
    {
      if (name === "title-text" || name === "home-href")
      {
        this.Update_Title();
      }
      else if (name === "level-name")
      {
        this.Set_Level_Name(new_val || "");
      }
    }
  }

  /**
   * Gets the currently displayed level name.
   *
   * @returns {string} Active level name or empty string.
   */
  get level_name()
  {
    let res = "";
    if (this.level_name_elem)
    {
      res = this.level_name_elem.innerText;
    }
    else if (typeof this.pending_level_name === "string")
    {
      res = this.pending_level_name;
    }
    else if (this.hasAttribute("level-name"))
    {
      res = this.getAttribute("level-name") || "";
    }

    return res;
  }

  /**
   * Sets the displayed level name and hides the label when empty.
   *
   * @param {string} value - Level name to display.
   */
  set level_name(value)
  {
    this.Set_Level_Name(value);
  }

  /**
   * Renders the toolbar markup and modal settings dialog, binds `cid` shortcuts,
   * and wires all event listeners.
   */
  Render()
  {
    this.innerHTML = `
      <div class="bar-title">
        <a cid="title_elem" class="app-title" href="index.html" aria-label="Nauti-Cats">
          <img cid="title_img" class="app-title-logo" src="image/title-logo.svg" alt="Nauti-Cats">
        </a>
        <span cid="level_name_elem" class="level-name" hidden></span>
      </div>
      <div class="bar-actions">
        <a cid="kofi_elem" title="Support me on ko-fi.com" class="kofi-button" href="https://ko-fi.com/Q8R825A1ZQ" target="_blank" rel="noopener noreferrer"><img src="/images-de/ko-fi/blue.webp" alt="Ko-fi support"></a>
        <button cid="settings_btn" type="button" class="bar-btn">Settings</button>
        <button cid="details_btn" type="button" class="bar-btn" hidden>Details</button>
        <button cid="upload_btn" type="button" class="bar-btn" hidden>Load</button>
        <button cid="download_btn" type="button" class="bar-btn" hidden>Save</button>
        <button cid="start_btn" type="button" class="bar-btn" hidden>Pause</button>
        <button cid="reset_btn" type="button" class="bar-btn" hidden>Restart</button>
        <button cid="next_level_btn" type="button" class="bar-btn" hidden>Next Level</button>
        <button cid="fire_btn" type="button" class="bar-btn fire-btn" hidden>Fire!</button>
      </div>
      <dialog cid="settings_dlg" class="nc-settings-dlg" aria-label="Settings">
        <h2 class="nc-settings-title">Settings</h2>
        <div class="nc-settings-body">
          <label class="nc-settings-toggle">
            <span>Turn off all sound</span>
            <input cid="mute_input" type="checkbox" class="nc-settings-check">
          </label>
          <div cid="sliders_elem" class="nc-settings-sliders">
            <label class="nc-settings-slider-row">
              <div class="nc-settings-slider-hdr">
                <span>Music volume</span>
                <span cid="music_vol_val" class="nc-settings-val">40%</span>
              </div>
              <input cid="music_vol_input" type="range" min="0" max="100" step="1" class="nc-settings-range">
            </label>
            <label class="nc-settings-slider-row">
              <div class="nc-settings-slider-hdr">
                <span>SFX volume</span>
                <span cid="sfx_vol_val" class="nc-settings-val">70%</span>
              </div>
              <input cid="sfx_vol_input" type="range" min="0" max="100" step="1" class="nc-settings-range">
            </label>
          </div>
          <div class="nc-settings-section">
            <div class="nc-settings-section-hdr">
              <span>Current level</span>
              <span cid="curr_level_val" class="nc-settings-val">level-1</span>
            </div>
            <button cid="replay_story_btn" type="button" class="nc-settings-action-btn" hidden>Replay Story</button>
            <button cid="reset_level_btn" type="button" class="nc-settings-reset-btn">Reset to Level 1</button>
          </div>
        </div>
        <div class="nc-settings-actions">
          <button cid="close_settings_btn" type="button" class="nc-settings-close-btn">Close</button>
        </div>
      </dialog>
    `;

    this.ctx.Utils.Set_Id_Shortcuts(this, this, "cid");

    this.start_btn.addEventListener("click", this.On_Click_Start);
    this.details_btn.addEventListener("click", this.On_Click_Details);
    this.download_btn.addEventListener("click", this.On_Click_Download);
    this.upload_btn.addEventListener("click", this.On_Click_Upload);
    this.reset_btn.addEventListener("click", this.On_Click_Reset);
    this.replay_story_btn.addEventListener("click", this.On_Click_Replay_Story);
    this.next_level_btn.addEventListener("click", this.On_Click_Next_Level);
    this.fire_btn.addEventListener("click", this.On_Click_Fire);

    this.settings_btn.addEventListener("click", this.On_Click_Settings);
    this.reset_level_btn.addEventListener("click", this.On_Click_Reset_Level);
    this.close_settings_btn.addEventListener("click", this.On_Click_Close_Settings);
    this.settings_dlg.addEventListener("click", this.On_Click_Dialog_Backdrop);
    this.mute_input.addEventListener("change", this.On_Change_Mute);
    this.music_vol_input.addEventListener("input", this.On_Input_Music_Volume);
    this.sfx_vol_input.addEventListener("input", this.On_Input_Sfx_Volume);
    this.sfx_vol_input.addEventListener("change", this.On_Change_Sfx_Volume);

    this.rendered = true;

    this.Update_Title();
    this.Sync_Settings_UI();

    const initial_level = this.pending_level_name !== null
      ? this.pending_level_name
      : (this.getAttribute("level-name") || "");
    this.pending_level_name = null;
    this.Set_Level_Name(initial_level);
  }

  // Title & Level Name ===========================================================================

  /**
   * Synchronizes the title label/alt text and link destination from the `title-text` and `home-href` attributes.
   */
  Update_Title()
  {
    if (this.title_elem)
    {
      const title_text = this.getAttribute("title-text") || "Nauti-Cats";
      this.title_elem.setAttribute("aria-label", title_text);
      if (this.title_img)
      {
        this.title_img.alt = title_text;
      }

      const home_href = this.hasAttribute("home-href") ? this.getAttribute("home-href") : "index.html";
      if (home_href)
      {
        this.title_elem.setAttribute("href", home_href);
      }
      else
      {
        this.title_elem.removeAttribute("href");
      }
    }
  }

  /**
   * Updates the displayed active level name beside the title and hides it when blank.
   *
   * @param {string} label - Level name or identifier to display.
   */
  Set_Level_Name(label)
  {
    const text = typeof label === "string" ? label.trim() : "";
    if (this.level_name_elem)
    {
      this.level_name_elem.innerText = text;
      this.level_name_elem.hidden = text.length === 0;
    }
    else
    {
      this.pending_level_name = text;
    }
  }

  /**
   * Clears and hides the active level name label.
   */
  Clear_Level_Name()
  {
    this.Set_Level_Name("");
  }

  // Settings Dialog ==============================================================================

  /**
   * Refreshes the settings dialog controls and settings button state from `this.ctx`.
   */
  Sync_Settings_UI()
  {
    if (this.rendered)
    {
      const state = this.ctx.Get_State();
      const music_pct = Math.round(state.music_volume * 100);
      const sfx_pct = Math.round(state.sfx_volume * 100);

      this.mute_input.checked = state.muted;
      this.music_vol_input.value = String(music_pct);
      this.music_vol_val.innerText = `${music_pct}%`;
      this.sfx_vol_input.value = String(sfx_pct);
      this.sfx_vol_val.innerText = `${sfx_pct}%`;

      this.music_vol_input.disabled = state.muted;
      this.sfx_vol_input.disabled = state.muted;
      this.sliders_elem.classList.toggle("muted", state.muted);
      this.settings_btn.classList.toggle("muted", state.muted);
      if (this.curr_level_val)
      {
        this.curr_level_val.innerText = state.current_level;
      }
    }
  }

  /**
   * Opens the audio settings modal dialog synced to the latest persisted state.
   */
  Open_Settings()
  {
    this.Sync_Settings_UI();
    if (this.settings_dlg && !this.settings_dlg.open)
    {
      this.settings_dlg.showModal();
    }
  }

  /**
   * Closes the audio settings modal dialog if open.
   */
  Close_Settings()
  {
    if (this.settings_dlg?.open)
    {
      this.settings_dlg.close();
    }
  }

  /**
   * Dispatches a `settings-change` CustomEvent with the latest persisted audio state.
   *
   * @param {string} key - Which setting changed (`"muted"`, `"music_volume"`, or `"sfx_volume"`).
   * @param {boolean} [preview=false] - True when an SFX sample should be played at the new volume.
   */
  Dispatch_Settings_Change(key, preview = false)
  {
    const state = this.ctx.Get_State();
    this.dispatchEvent(new CustomEvent("settings-change",
    {
      detail:
      {
        key,
        preview,
        muted: state.muted,
        music_volume: state.music_volume,
        sfx_volume: state.sfx_volume
      }
    }));
  }

  // Gameplay & Editor Button States ==============================================================

  /**
   * Returns the appropriate label for `start_btn` based on running state and mode.
   *
   * @param {boolean} running - True when the simulation is running.
   * @returns {string} `"Pause"` while running, `"Start"` when paused in editor, or `"Continue"` when paused in play mode.
   */
  Get_Start_Label(running)
  {
    let res = "Pause";
    if (!running)
    {
      res = this.is_editor ? "Start" : "Continue";
    }

    return res;
  }

  /**
   * Updates button visibility for the initial start screen state.
   */
  Set_Picker_State()
  {
    this.settings_btn.hidden = false;
    this.details_btn.hidden = true;
    this.download_btn.hidden = true;
    this.upload_btn.hidden = true;
    this.replay_story_btn.hidden = true;
    this.start_btn.hidden = true;
    this.fire_btn.hidden = true;
    this.reset_btn.hidden = true;
    this.next_level_btn.hidden = true;
  }

  /**
   * Configures the button bar for an active cutscene, hiding gameplay action buttons
   * so the cutscene cannot be skipped while playing.
   */
  Set_Cutscene_State()
  {
    this.is_editor = false;
    this.settings_btn.hidden = true;
    this.details_btn.hidden = true;
    this.download_btn.hidden = true;
    this.upload_btn.hidden = true;
    this.replay_story_btn.hidden = true;
    this.start_btn.hidden = true;
    this.fire_btn.hidden = true;
    this.reset_btn.hidden = true;
    this.next_level_btn.hidden = true;
  }

  /**
   * Updates button visibility and enabled state after a level resets.
   *
   * @param {boolean} has_cannon - True if the active level contains a `Cannon` object.
   * @param {boolean} [running=true] - True if the level starts running immediately; false if starting paused.
   * @param {boolean} [is_editor=false] - True when the active stage is the editor (shows Details, Download, Upload, and Restart when paused).
   * @param {boolean} [has_story=false] - True when the active level has an intro cutscene available to replay.
   */
  Set_Reset_State(has_cannon, running = true, is_editor = false, has_story = false)
  {
    this.is_editor = Boolean(is_editor);
    this.has_story = Boolean(has_story);
    this.has_cannon = Boolean(has_cannon);
    this.settings_btn.hidden = !this.is_editor && Boolean(running);
    this.details_btn.hidden = !this.is_editor;
    this.download_btn.hidden = !this.is_editor;
    this.upload_btn.hidden = !this.is_editor;
    this.replay_story_btn.hidden = this.is_editor || running || !this.has_story;
    this.start_btn.hidden = false;
    this.start_btn.innerText = this.Get_Start_Label(running);
    this.fire_btn.hidden = !this.has_cannon || !running;
    this.fire_btn.disabled = !running;
    this.reset_btn.hidden = !this.is_editor || running;
    this.next_level_btn.hidden = true;
  }

  /**
   * Updates `start_btn` label, `Fire!` visibility/enabled state, and `settings_btn`/`Replay Story`/`Restart` visibility based on running status.
   *
   * @param {boolean} running - True when the active simulation is running.
   */
  Set_Running(running)
  {
    this.settings_btn.hidden = !this.is_editor && Boolean(running);
    this.start_btn.innerText = this.Get_Start_Label(running);
    this.fire_btn.hidden = !this.has_cannon || !running;
    this.fire_btn.disabled = !running;
    this.reset_btn.hidden = !this.is_editor || running;
    this.replay_story_btn.hidden = this.is_editor || running || !this.has_story;
  }

  /**
   * Updates button visibility when a round finishes.
   *
   * @param {boolean} [show_next_level=false] - True when the player met the minimum score and a next level is available.
   * @param {boolean} [show_reset=false] - True when the restart button should be shown in play mode (e.g. score below minimum).
   */
  Set_Finish_State(show_next_level = false, show_reset = false)
  {
    this.settings_btn.hidden = false;
    this.replay_story_btn.hidden = true;
    this.start_btn.hidden = true;
    this.fire_btn.hidden = true;
    this.reset_btn.hidden = !this.is_editor && !show_reset;
    this.next_level_btn.hidden = this.is_editor || !show_next_level;
  }

  // Event Handlers ===============================================================================

  /**
   * Handles clicks on the `Fire!` button and dispatches a `fire` event.
   */
  On_Click_Fire()
  {
    this.dispatchEvent(new CustomEvent("fire"));
  }

  /**
   * Handles clicks on the `Pause`/`Continue`/`Start` button and dispatches a `toggle-start` event.
   */
  On_Click_Start()
  {
    this.dispatchEvent(new CustomEvent("toggle-start"));
  }

  /**
   * Handles clicks on the `Details` button and dispatches a `details` event.
   */
  On_Click_Details()
  {
    this.dispatchEvent(new CustomEvent("details"));
  }

  /**
   * Handles clicks on the `Download` button and dispatches a `download` event.
   */
  On_Click_Download()
  {
    this.dispatchEvent(new CustomEvent("download"));
  }

  /**
   * Handles clicks on the `Upload` button and dispatches a `upload` event.
   */
  On_Click_Upload()
  {
    this.dispatchEvent(new CustomEvent("upload"));
  }

  /**
   * Handles clicks on the `Restart` button and dispatches a `reset` event.
   */
  On_Click_Reset()
  {
    this.dispatchEvent(new CustomEvent("reset"));
  }

  /**
   * Handles clicks on the `Replay Story` button inside the settings dialog,
   * closes the dialog, and dispatches a `replay-story` event.
   */
  On_Click_Replay_Story()
  {
    this.Close_Settings();
    this.dispatchEvent(new CustomEvent("replay-story"));
  }

  /**
   * Handles clicks on the `Next Level` button and dispatches a `next-level` event.
   */
  On_Click_Next_Level()
  {
    this.dispatchEvent(new CustomEvent("next-level"));
  }

  /**
   * Handles clicks on the settings gear button.
   */
  On_Click_Settings()
  {
    this.Open_Settings();
  }

  /**
   * Handles clicks on the "Reset to Level 1" button inside the settings dialog.
   * Resets persisted `current_level` in `Ctx`, closes the dialog, and dispatches `reset-progress`.
   */
  On_Click_Reset_Level()
  {
    const current_level = this.ctx.Reset_Current_Level();
    const level_url = this.ctx.Get_Current_Level_Url();
    this.Sync_Settings_UI();
    this.Close_Settings();
    this.dispatchEvent(new CustomEvent("reset-progress",
    {
      detail:
      {
        current_level,
        level_url
      }
    }));
  }

  /**
   * Handles clicks on the settings dialog Close button.
   */
  On_Click_Close_Settings()
  {
    this.Close_Settings();
  }

  /**
   * Closes the settings dialog when the user clicks on its dimmed backdrop area.
   *
   * @param {MouseEvent} event - Click event on `<dialog>`.
   */
  On_Click_Dialog_Backdrop(event)
  {
    if (event.target === this.settings_dlg)
    {
      const rect = this.settings_dlg.getBoundingClientRect();
      const outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (outside)
      {
        this.Close_Settings();
      }
    }
  }

  /**
   * Handles changes to the "Turn off all sound" toggle.
   */
  On_Change_Mute()
  {
    this.ctx.Set_Muted(this.mute_input.checked);
    this.Sync_Settings_UI();
    this.Dispatch_Settings_Change("muted");
  }

  /**
   * Handles live input on the music volume slider.
   */
  On_Input_Music_Volume()
  {
    const pct = Number.parseInt(this.music_vol_input.value, 10);
    if (Number.isFinite(pct))
    {
      const vol = pct / 100;
      this.ctx.Set_Music_Volume(vol);
      this.music_vol_val.innerText = `${pct}%`;
      this.Dispatch_Settings_Change("music_volume");
    }
  }

  /**
   * Handles live input on the SFX volume slider.
   */
  On_Input_Sfx_Volume()
  {
    const pct = Number.parseInt(this.sfx_vol_input.value, 10);
    if (Number.isFinite(pct))
    {
      const vol = pct / 100;
      this.ctx.Set_Sfx_Volume(vol);
      this.sfx_vol_val.innerText = `${pct}%`;
      this.Dispatch_Settings_Change("sfx_volume", false);
    }
  }

  /**
   * Handles release of the SFX volume slider and requests an audio preview tap.
   */
  On_Change_Sfx_Volume()
  {
    const pct = Number.parseInt(this.sfx_vol_input.value, 10);
    if (Number.isFinite(pct))
    {
      const vol = pct / 100;
      this.ctx.Set_Sfx_Volume(vol);
      this.sfx_vol_val.innerText = `${pct}%`;
      this.Dispatch_Settings_Change("sfx_volume", true);
    }
  }
}

Ctx.Utils.Register_Element(Nc_Btn_Bar);
