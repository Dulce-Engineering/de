import Ctx from "../lib/Ctx.js?v=1";

/**
 * Nc_Header is the common Nauti-Cats page header Web Component displaying the
 * application title link, optional active level name, Ko-fi support button,
 * and a right-aligned settings button that opens an audio settings dialog
 * (mute all sound, SFX volume slider, and music volume slider) persisted via `Ctx`.
 *
 * @customElement nc-header
 * @attribute {string} [title-text="Nauti-Cats"] - Application title displayed on the left.
 * @attribute {string} [home-href="index.html"] - Destination URL for the title link (empty string disables link).
 * @attribute {string} [level-name=""] - Active level name displayed beside the application title.
 * @property {Ctx} ctx - Shared Nauti-Cats context managing persisted settings in `localStorage["nauti-cats"]`.
 * @property {HTMLAnchorElement} title_elem - Title link element (`cid="title_elem"`).
 * @property {HTMLSpanElement} level_name_elem - Element displaying the active level name (`cid="level_name_elem"`).
 * @property {HTMLAnchorElement} kofi_elem - Ko-fi support link element (`cid="kofi_elem"`).
 * @property {HTMLButtonElement} settings_btn - Right-aligned gear button opening the settings dialog (`cid="settings_btn"`).
 * @property {HTMLDialogElement} settings_dlg - Modal audio settings dialog (`cid="settings_dlg"`).
 * @property {HTMLInputElement} mute_input - Checkbox toggling mute for all audio (`cid="mute_input"`).
 * @property {HTMLInputElement} music_vol_input - Range slider (0–100) for music volume (`cid="music_vol_input"`).
 * @property {HTMLSpanElement} music_vol_val - Percentage readout for music volume (`cid="music_vol_val"`).
 * @property {HTMLInputElement} sfx_vol_input - Range slider (0–100) for SFX volume (`cid="sfx_vol_input"`).
 * @property {HTMLSpanElement} sfx_vol_val - Percentage readout for SFX volume (`cid="sfx_vol_val"`).
 * @property {HTMLButtonElement} close_settings_btn - Button closing the settings dialog (`cid="close_settings_btn"`).
 * @fires CustomEvent#settings-change - Dispatched whenever mute, music volume, or SFX volume changes.
 */
class Nc_Header extends HTMLElement
{
  static tname = "nc-header";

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
   * Initializes the Nc_Header custom element and creates its `Ctx` handle.
   */
  constructor()
  {
    super();
    this.ctx = new Ctx();
    this.ctx.Utils.Bind(this, "On_");
    this.rendered = false;
    this.pending_level_name = null;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Sets landmark role if unset and renders the header markup.
   */
  connectedCallback()
  {
    if (!this.hasAttribute("role"))
    {
      this.setAttribute("role", "banner");
    }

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
   * Renders the header markup and modal settings dialog, binds `cid` shortcuts,
   * and attaches event listeners.
   */
  Render()
  {
    this.innerHTML = `
      <div class="header-title">
        <a cid="title_elem" class="app-title" href="index.html">Nauti-Cats</a>
        <span cid="level_name_elem" class="level-name" hidden></span>
      </div>
      <div class="header-actions">
        <a
          cid="kofi_elem"
          title="Support me on ko-fi.com"
          class="kofi-button"
          href="https://ko-fi.com/Q8R825A1ZQ"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src="/images-de/ko-fi/blue.webp" alt="Ko-fi support">
        </a>
        <button cid="settings_btn" type="button" class="settings-btn" title="Sound settings" aria-label="Sound settings">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.02 7.02 0 0 0-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.37 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/>
          </svg>
        </button>
      </div>
      <dialog cid="settings_dlg" class="nc-settings-dlg" aria-labelledby="nc_settings_title">
        <h2 id="nc_settings_title" class="nc-settings-title">Sound Settings</h2>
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
        </div>
        <div class="nc-settings-actions">
          <button cid="close_settings_btn" type="button" class="nc-settings-close-btn">Close</button>
        </div>
      </dialog>
    `;

    this.ctx.Utils.Set_Id_Shortcuts(this, this, "cid");

    this.settings_btn.addEventListener("click", this.On_Click_Settings);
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

  /**
   * Synchronizes the title text and link destination from the `title-text` and `home-href` attributes.
   */
  Update_Title()
  {
    if (this.title_elem)
    {
      const title_text = this.getAttribute("title-text") || "Nauti-Cats";
      this.title_elem.innerText = title_text;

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

  /**
   * Refreshes the settings dialog controls and header button state from `this.ctx`.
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

  /**
   * Handles clicks on the right-aligned header settings button.
   */
  On_Click_Settings()
  {
    this.Open_Settings();
  }

  /**
   * Handles clicks on the dialog Close button.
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

Ctx.Utils.Register_Element(Nc_Header);
