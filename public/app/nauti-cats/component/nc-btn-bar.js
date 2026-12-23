import Utils from "../../../lib/Utils.js?v=1";

/**
 * Nc_Btn_Bar is a Nauti-Cats bottom action button bar component housing the
 * gameplay and editor controls (`Pause`/`Continue` or `Pause`/`Start`, `Details`,
 * `Download`, `Upload`, `Restart`, and `Fire!`).
 *
 * @customElement nc-btn-bar
 * @property {HTMLButtonElement} start_btn - Button to pause or resume the simulation.
 * @property {HTMLButtonElement} details_btn - Button to open the level details editor dialog.
 * @property {HTMLButtonElement} download_btn - Button to download the active level as a JSON file.
 * @property {HTMLButtonElement} upload_btn - Button to upload a level JSON file.
 * @property {HTMLButtonElement} reset_btn - Button to restart the current level.
 * @property {HTMLButtonElement} replay_story_btn - Button to replay the active level's intro cutscene.
 * @property {HTMLButtonElement} next_level_btn - Button shown on round completion to advance to the next level.
 * @property {HTMLButtonElement} fire_btn - Prominent button to fire a cat from the active cannon.
 * @property {boolean} is_editor - True when configured for editor mode; false for play mode.
 * @property {boolean} has_story - True when the active level has an intro cutscene available to replay.
 * @fires CustomEvent#toggle-start - Dispatched when the `Pause`/`Continue`/`Start` button is clicked.
 * @fires CustomEvent#details - Dispatched when the `Details` button is clicked.
 * @fires CustomEvent#download - Dispatched when the `Download` button is clicked.
 * @fires CustomEvent#upload - Dispatched when the `Upload` button is clicked.
 * @fires CustomEvent#reset - Dispatched when the `Restart` button is clicked.
 * @fires CustomEvent#replay-story - Dispatched when the `Replay Story` button is clicked.
 * @fires CustomEvent#next-level - Dispatched when the `Next Level` button is clicked.
 * @fires CustomEvent#fire - Dispatched when the `Fire!` button is clicked.
 */
class Nc_Btn_Bar extends HTMLElement
{
  static tname = "nc-btn-bar";

  /**
   * Initializes the Nc_Btn_Bar custom element and binds `On_` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.is_editor = false;
    this.has_story = false;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Renders the action buttons and wires click listeners.
   */
  connectedCallback()
  {
    this.Render();
  }

  /**
   * Renders the button bar markup, binds `cid` shortcuts, and attaches click listeners.
   */
  Render()
  {
    this.innerHTML = `
      <button cid="details_btn" type="button" hidden>Details</button>
      <button cid="upload_btn" type="button" hidden>Load</button>
      <button cid="download_btn" type="button" hidden>Save</button>
      <button cid="replay_story_btn" type="button" hidden>Replay Story</button>
      <button cid="start_btn" type="button" hidden>Pause</button>
      <button cid="reset_btn" type="button" hidden>Restart</button>
      <button cid="next_level_btn" type="button" hidden>Next Level</button>
      <button cid="fire_btn" type="button" class="fire-btn" hidden>Fire!</button>
    `;

    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.start_btn.addEventListener("click", this.On_Click_Start);
    this.details_btn.addEventListener("click", this.On_Click_Details);
    this.download_btn.addEventListener("click", this.On_Click_Download);
    this.upload_btn.addEventListener("click", this.On_Click_Upload);
    this.reset_btn.addEventListener("click", this.On_Click_Reset);
    this.replay_story_btn.addEventListener("click", this.On_Click_Replay_Story);
    this.next_level_btn.addEventListener("click", this.On_Click_Next_Level);
    this.fire_btn.addEventListener("click", this.On_Click_Fire);
  }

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
   * Configures the button bar for an active intro cutscene, displaying only the
   * `"Continue"` button so the player can end the cutscene and proceed to the level intro.
   */
  Set_Cutscene_State()
  {
    this.is_editor = false;
    this.details_btn.hidden = true;
    this.download_btn.hidden = true;
    this.upload_btn.hidden = true;
    this.replay_story_btn.hidden = true;
    this.start_btn.hidden = false;
    this.start_btn.innerText = "Continue";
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
    this.details_btn.hidden = !this.is_editor;
    this.download_btn.hidden = !this.is_editor;
    this.upload_btn.hidden = !this.is_editor;
    this.replay_story_btn.hidden = this.is_editor || running || !this.has_story;
    this.start_btn.hidden = false;
    this.start_btn.innerText = this.Get_Start_Label(running);
    this.fire_btn.hidden = !has_cannon;
    this.fire_btn.disabled = !running;
    this.reset_btn.hidden = !this.is_editor || running;
    this.next_level_btn.hidden = true;
  }

  /**
   * Updates `start_btn` label, `Fire!` enabled state, `Replay Story`, and `Restart` visibility based on running status.
   *
   * @param {boolean} running - True when the active simulation is running.
   */
  Set_Running(running)
  {
    this.start_btn.innerText = this.Get_Start_Label(running);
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
    this.replay_story_btn.hidden = true;
    this.start_btn.hidden = true;
    this.fire_btn.hidden = true;
    this.reset_btn.hidden = !this.is_editor && !show_reset;
    this.next_level_btn.hidden = this.is_editor || !show_next_level;
  }

  /**
   * Handles clicks on the `Fire!` button and dispatches a `fire` event.
   */
  On_Click_Fire()
  {
    this.dispatchEvent(new CustomEvent("fire"));
  }

  /**
   * Handles clicks on the `Pause`/`Start` button and dispatches a `toggle-start` event.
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
   * Handles clicks on the `Upload` button and dispatches an `upload` event.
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
   * Handles clicks on the `Replay Story` button and dispatches a `replay-story` event.
   */
  On_Click_Replay_Story()
  {
    this.dispatchEvent(new CustomEvent("replay-story"));
  }

  /**
   * Handles clicks on the `Next Level` button and dispatches a `next-level` event.
   */
  On_Click_Next_Level()
  {
    this.dispatchEvent(new CustomEvent("next-level"));
  }
}

Utils.Register_Element(Nc_Btn_Bar);
