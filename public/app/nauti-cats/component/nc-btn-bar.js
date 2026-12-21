import Utils from "../../../lib/Utils.js?v=1";

/**
 * Nc_Btn_Bar is a Nauti-Cats bottom action button bar component housing the
 * gameplay and navigation controls (`Fire!`, `Pause`/`Start`, `Levels`, `New Game`).
 *
 * @customElement nc-btn-bar
 * @property {HTMLButtonElement} fire_btn - Button to fire a cat from the active cannon.
 * @property {HTMLButtonElement} start_btn - Button to pause or resume the simulation.
 * @property {HTMLButtonElement} levels_btn - Button to return to the level selection screen.
 * @property {HTMLButtonElement} details_btn - Button to open the level details editor dialog.
 * @property {HTMLButtonElement} download_btn - Button to download the active level as a JSON file.
 * @property {HTMLButtonElement} upload_btn - Button to upload a level JSON file.
 * @property {HTMLButtonElement} reset_btn - Button to restart the current level.
 * @fires CustomEvent#fire - Dispatched when the `Fire!` button is clicked.
 * @fires CustomEvent#toggle-start - Dispatched when the `Pause`/`Start` button is clicked.
 * @fires CustomEvent#levels - Dispatched when the `Levels` button is clicked.
 * @fires CustomEvent#details - Dispatched when the `Details` button is clicked.
 * @fires CustomEvent#download - Dispatched when the `Download` button is clicked.
 * @fires CustomEvent#upload - Dispatched when the `Upload` button is clicked.
 * @fires CustomEvent#reset - Dispatched when the `New Game` button is clicked.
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
      <button cid="fire_btn" type="button" hidden>Fire!</button>
      <button cid="start_btn" type="button" hidden>Pause</button>
      <button cid="levels_btn" type="button" hidden>Levels</button>
      <button cid="details_btn" type="button" hidden>Details</button>
      <button cid="download_btn" type="button" hidden>Download</button>
      <button cid="upload_btn" type="button">Upload</button>
      <button cid="reset_btn" type="button">New Game</button>
    `;

    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.fire_btn.addEventListener("click", this.On_Click_Fire);
    this.start_btn.addEventListener("click", this.On_Click_Start);
    this.levels_btn.addEventListener("click", this.On_Click_Levels);
    this.details_btn.addEventListener("click", this.On_Click_Details);
    this.download_btn.addEventListener("click", this.On_Click_Download);
    this.upload_btn.addEventListener("click", this.On_Click_Upload);
    this.reset_btn.addEventListener("click", this.On_Click_Reset);
  }

  /**
   * Updates button visibility for the initial level-picker state.
   */
  Set_Picker_State()
  {
    this.levels_btn.hidden = true;
    this.details_btn.hidden = true;
    this.download_btn.hidden = true;
    this.upload_btn.hidden = false;
    this.start_btn.hidden = true;
    this.fire_btn.hidden = true;
  }

  /**
   * Updates button visibility and enabled state after a level resets.
   *
   * @param {boolean} has_cannon - True if the active level contains a `Cannon` object.
   * @param {boolean} [running=true] - True if the level starts running immediately; false if starting paused.
   * @param {boolean} [is_editor=false] - True when the active stage is the editor (shows Details, Download, and Upload).
   */
  Set_Reset_State(has_cannon, running = true, is_editor = false)
  {
    this.levels_btn.hidden = false;
    this.details_btn.hidden = !is_editor;
    this.download_btn.hidden = !is_editor;
    this.upload_btn.hidden = !is_editor;
    this.start_btn.hidden = false;
    this.start_btn.innerText = running ? "Pause" : "Start";
    this.fire_btn.hidden = !has_cannon;
    this.fire_btn.disabled = !running;
  }

  /**
   * Updates `Pause`/`Start` label and `Fire!` enabled state based on running status.
   *
   * @param {boolean} running - True when the active simulation is running.
   */
  Set_Running(running)
  {
    this.start_btn.innerText = running ? "Pause" : "Start";
    this.fire_btn.disabled = !running;
  }

  /**
   * Updates button visibility when a round finishes.
   */
  Set_Finish_State()
  {
    this.start_btn.hidden = true;
    this.fire_btn.hidden = true;
    this.levels_btn.hidden = false;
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
   * Handles clicks on the `Levels` button and dispatches a `levels` event.
   */
  On_Click_Levels()
  {
    this.dispatchEvent(new CustomEvent("levels"));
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
   * Handles clicks on the `New Game` button and dispatches a `reset` event.
   */
  On_Click_Reset()
  {
    this.dispatchEvent(new CustomEvent("reset"));
  }
}

Utils.Register_Element(Nc_Btn_Bar);
