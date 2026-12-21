import Utils from "../../../lib/Utils.js?v=1";
import Ctx from "../lib/Ctx.js?v=1";

/**
 * Fluid_Editor is a Web Component that hosts the Nauti-Cats fluid simulation,
 * game object engine, countdown clock, and score display.
 *
 * @customElement fluid-editor
 * @attribute {number} [resolution=128] - Square grid resolution of the fluid simulation.
 * @attribute {string} [level="level/level-1a.json?v=1"] - URL of the default JSON level configuration to load.
 * @property {Ctx} ctx - Dependency container holding class references for levels and game objects.
 * @property {HTMLCanvasElement} canvas - Fluid density rendering canvas element.
 * @property {CanvasRenderingContext2D} canvas_ctx - 2D context for `canvas`.
 * @property {HTMLCanvasElement} objs_canvas - Overlay canvas element used to render game objects.
 * @property {CanvasRenderingContext2D} objs_ctx - 2D context for `objs_canvas`.
 * @property {number} objs_canvas_sw - Logical width of `objs_canvas`.
 * @property {number} objs_canvas_sh - Logical height of `objs_canvas`.
 * @property {HTMLImageElement} home_img - Preloaded sprite image for the island home.
 * @property {HTMLImageElement} cat_img - Preloaded sprite sheet for floating cats.
 * @property {Fluid_MM2|null} field - Active 2D fluid solver instance.
 * @property {number} fieldRes - Current fluid grid resolution (width and height).
 * @property {boolean} running - True while the main animation loop is active.
 * @property {number|null} raf_id - Active `requestAnimationFrame` handle.
 * @property {DOMHighResTimeStamp|null} last_frame_time - Timestamp of the previous animation frame.
 * @property {number} delta_sec - Elapsed time in seconds between the previous and current animation frame.
 * @property {Date} start - Component instantiation timestamp.
 * @property {number} score - Number of cats rescued during the current game.
 * @property {Array<Object|null>} objs - Active game object instances for the current level.
 * @property {Array<Object>} fluid_boosts - Queued directional fluid boost impulses applied during `Callback_UI`.
 * @property {Physics} physics - General fluid-body physics solver stepping all objects with `mass`.
 * @property {Level_Loader} level_loader - Declarative JSON level loader instantiating levels and objects from `ctx`.
 * @property {Object|null} level - Current level instance responsible for creating game objects and optional level scripts.
 * @property {Promise<Object>|null} level_ready - Pending promise while an async JSON level load is in flight.
 * @property {Object|null} selected_obj - Currently selected game object displayed in the attributes panel.
 * @property {string} highlight_colour - Resolved CSS `--highlight-colour` value used for selection highlights.
 * @property {HTMLElement} side_panel - Left-hand editor sidebar split into objects and attributes panes.
 * @property {HTMLElement} obj_count_elem - Badge showing the number of active game objects in the level.
 * @property {HTMLButtonElement} add_obj_btn - Header button opening the add-object dialog.
 * @property {HTMLButtonElement} del_obj_btn - Header button opening the delete-confirmation dialog.
 * @property {HTMLElement} obj_list_elem - Scrollable container listing the level's game objects.
 * @property {HTMLDialogElement} del_obj_dlg - Yes/No modal dialog confirming deletion of the selected object.
 * @property {HTMLElement} del_obj_msg - Message text inside `del_obj_dlg`.
 * @property {HTMLButtonElement} del_yes_btn - Confirm deletion ("Yes") button inside `del_obj_dlg`.
 * @property {HTMLButtonElement} del_no_btn - Cancel deletion ("No") button inside `del_obj_dlg`.
 * @property {HTMLDialogElement} add_obj_dlg - Modal dialog listing available game object classes to add.
 * @property {HTMLElement} add_obj_list_elem - Scrollable list container inside `add_obj_dlg`.
 * @property {HTMLButtonElement} add_cancel_btn - Cancel button inside `add_obj_dlg`.
 * @property {HTMLDialogElement} attr_info_dlg - Modal dialog displaying an attribute's name and description.
 * @property {HTMLElement} attr_info_title - Heading inside `attr_info_dlg` showing the attribute name.
 * @property {HTMLElement} attr_info_desc - Paragraph inside `attr_info_dlg` showing the attribute description.
 * @property {HTMLButtonElement} attr_info_close_btn - Close ("OK") button inside `attr_info_dlg`.
 * @property {HTMLDialogElement} level_details_dlg - Modal dialog for editing level metadata (`id`, `name`, `description`, `next_level_id`, `min_score`).
 * @property {HTMLInputElement} level_id_input - Text input for level `id`.
 * @property {HTMLInputElement} level_name_input - Text input for level `name`.
 * @property {HTMLTextAreaElement} level_desc_input - Textarea for level `description`.
 * @property {HTMLInputElement} level_next_id_input - Text input for `next_level_id`.
 * @property {HTMLInputElement} level_min_score_input - Number input for `min_score`.
 * @property {HTMLButtonElement} level_details_save_btn - Save button inside `level_details_dlg`.
 * @property {HTMLButtonElement} level_details_cancel_btn - Cancel button inside `level_details_dlg`.
 * @fires CustomEvent#level-change - Dispatched when level metadata is updated.
 * @property {HTMLElement} attr_title_elem - Header text showing the currently selected object's name.
 * @property {HTMLElement} attr_list_elem - Scrollable container listing the selected object's attributes.
 * @property {HTMLElement} transform_bar - Floating overlay bar holding position, scale, and angle buttons centered on the selected object.
 * @property {HTMLButtonElement} pos_btn - Transform button indicating/editing object position.
 * @property {HTMLButtonElement} scale_btn - Transform button indicating/editing object scale.
 * @property {HTMLButtonElement} angle_btn - Transform button indicating/editing object angle.
 * @property {string|null} drag_mode - Active transform drag mode (`"pos"`, `"angle"`, `"scale"`, or `null`).
 * @property {{ x: number, y: number }|null} drag_offset - Offset between object origin and pointer start in canvas pixels.
 * @property {number|null} drag_angle_offset - Angular offset between object orientation and pointer angle at drag start.
 * @property {{ sx: number, sy: number, px: number, py: number, ref: number }|null} drag_scale_start - Initial scale and pointer coordinates captured at scale drag start.
 * @property {number} next_export_id - Autoincrementing counter used to generate exported level IDs and generic names.
 * @fires CustomEvent#start - Dispatched when the game loop starts or resumes.
 * @fires CustomEvent#pause - Dispatched when the game loop is paused.
 * @fires CustomEvent#reset - Dispatched after the fluid, objects, and clock are reset for a new game.
 * @fires CustomEvent#finish - Dispatched when the countdown clock reaches zero.
 */
class Fluid_Editor extends HTMLElement
{
  static tname = "fluid-editor";

  canvas;
  field = null;
  fieldRes;
  running = false;
  raf_id = null;
  last_frame_time = null;
  delta_sec = 0;
  start = new Date;
  score = 0;
  objs_canvas;
  objs;
  fluid_boosts = [];
  ctx = new Ctx();
  physics = null;
  level_loader = null;
  level = null;
  level_ready = null;
  selected_obj = null;
  highlight_colour = "#0f0";
  drag_mode = null;
  drag_offset = null;
  drag_angle_offset = null;
  drag_scale_start = null;
  next_export_id = 1;

  // Lifecycle ====================================================================================

  /**
   * Initializes the Fluid_Editor custom element and binds `On_` and `Callback_` handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    Utils.Bind(this, "Callback_");
    this.physics = new this.ctx.Physics(this.ctx);
    this.level_loader = new this.ctx.Level_Loader(this.ctx);
    this.level = new this.ctx.Level_1a(this.ctx);
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Renders internal canvases, sprite assets, and dialog overlays, then calls `On_Load()`.
   */
  connectedCallback()
  {
    this.innerHTML = `
      <aside cid="side_panel" class="editor-panel">
        <section class="panel-section objects-section">
          <div class="panel-header">
            <div class="panel-title-group">
              <span>Objects</span>
              <span cid="obj_count_elem" class="panel-badge">0</span>
            </div>
            <div class="panel-actions">
              <button cid="add_obj_btn" type="button" class="panel-icon-btn" title="Add object" aria-label="Add object">+</button>
              <button cid="del_obj_btn" type="button" class="panel-icon-btn danger" title="Delete selected object" aria-label="Delete selected object">−</button>
            </div>
          </div>
          <div cid="obj_list_elem" class="section-scroll"></div>
        </section>
        <section class="panel-section attrs-section">
          <div class="panel-header">
            <span cid="attr_title_elem">Attributes</span>
          </div>
          <div cid="attr_list_elem" class="section-scroll"></div>
        </section>
      </aside>
      <div class="editor-canvas-wrap">
        <div class="editor-canvas-box">
          <canvas id="canvas"></canvas>
          <canvas id="objs_canvas" width="1000" height="1000"></canvas>
          <div cid="transform_bar" class="editor-transform-bar" hidden>
            <button cid="pos_btn" type="button" class="transform-btn" title="Position" aria-label="Edit Position">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2l3 3h-2v6h6V9l3 3-3 3v-2h-6v6h2l-3 3-3-3h2v-6H5v2l-3-3 3-3v2h6V5H9l3-3z"/>
              </svg>
            </button>
            <button cid="scale_btn" type="button" class="transform-btn" title="Scale" aria-label="Edit Scale">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 3h6v6l-2.3-2.3-4.6 4.6-1.4-1.4 4.6-4.6L15 3zM9 21H3v-6l2.3 2.3 4.6-4.6 1.4 1.4-4.6 4.6L9 21z"/>
              </svg>
            </button>
            <button cid="angle_btn" type="button" class="transform-btn" title="Angle" aria-label="Edit Angle">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5V2l4 4-4 4V7a5 5 0 1 0 5 5h2a7 7 0 1 1-7-7z"/>
              </svg>
            </button>
          </div>
          <img id="home_img" src="image/home.png" hidden>
          <img id="cat_img" src="image/cats.png" hidden>
        </div>
      </div>
      <dialog cid="del_obj_dlg" class="editor-dlg">
        <h3 class="editor-dlg-title">Delete Object</h3>
        <p cid="del_obj_msg" class="editor-dlg-msg">Delete this object?</p>
        <div class="editor-dlg-actions">
          <button cid="del_yes_btn" type="button" class="editor-dlg-btn danger">Yes</button>
          <button cid="del_no_btn" type="button" class="editor-dlg-btn">No</button>
        </div>
      </dialog>
      <dialog cid="add_obj_dlg" class="editor-dlg">
        <h3 class="editor-dlg-title">Add Object</h3>
        <div cid="add_obj_list_elem" class="editor-dlg-list"></div>
        <div class="editor-dlg-actions">
          <button cid="add_cancel_btn" type="button" class="editor-dlg-btn">Cancel</button>
        </div>
      </dialog>
      <dialog cid="attr_info_dlg" class="editor-dlg">
        <h3 cid="attr_info_title" class="editor-dlg-title">Attribute</h3>
        <p cid="attr_info_desc" class="editor-dlg-msg"></p>
        <div class="editor-dlg-actions">
          <button cid="attr_info_close_btn" type="button" class="editor-dlg-btn">OK</button>
        </div>
      </dialog>
      <dialog cid="level_details_dlg" class="editor-dlg">
        <h3 class="editor-dlg-title">Level Details</h3>
        <div class="editor-dlg-fields">
          <label class="editor-dlg-field">
            <span>ID</span>
            <input cid="level_id_input" type="text" class="editor-dlg-input" placeholder="level-1">
          </label>
          <label class="editor-dlg-field">
            <span>Name</span>
            <input cid="level_name_input" type="text" class="editor-dlg-input" placeholder="Level Name">
          </label>
          <label class="editor-dlg-field">
            <span>Description</span>
            <textarea cid="level_desc_input" rows="3" class="editor-dlg-textarea" placeholder="Describe this level..."></textarea>
          </label>
          <label class="editor-dlg-field">
            <span>Next Level ID</span>
            <input cid="level_next_id_input" type="text" class="editor-dlg-input" placeholder="level-2">
          </label>
          <label class="editor-dlg-field">
            <span>Min Score</span>
            <input cid="level_min_score_input" type="number" step="1" class="editor-dlg-input" placeholder="0">
          </label>
        </div>
        <div class="editor-dlg-actions">
          <button cid="level_details_save_btn" type="button" class="editor-dlg-btn primary">Save</button>
          <button cid="level_details_cancel_btn" type="button" class="editor-dlg-btn">Cancel</button>
        </div>
      </dialog>
    `;

    this.On_Load();
  }

  /**
   * Lifecycle callback invoked when the element is disconnected from the DOM.
   * Cleans up global pointer listeners and any active animation loop.
   */
  disconnectedCallback()
  {
    cancelAnimationFrame(this.raf_id);
    window.removeEventListener("pointermove", this.On_Move_Drag);
    window.removeEventListener("pointerup", this.On_Up_Drag);
    window.removeEventListener("pointercancel", this.On_Up_Drag);
  }

  // Misc =========================================================================================

  /**
   * Computes an element's cumulative top-left offset relative to the document.
   *
   * @param {HTMLElement} element - Element to measure.
   * @returns {{ left: number, top: number }} Cumulative document offset in pixels.
   */
  getTopLeftOfElement(element)
  {
    var top = 0;
    var left = 0;
    do
    {
      top += element.offsetTop;
      left += element.offsetLeft;
    } 
    while (element = element.offsetParent);
    return { left: left, top: top };
  }

  /**
   * Scales a 2D coordinate from a source coordinate space into a destination coordinate space.
   *
   * @param {{ x: number, y: number }} src_pos - Source coordinate.
   * @param {{ x: number, y: number }} src_size - Source space dimensions.
   * @param {{ x: number, y: number }} dest_size - Destination space dimensions.
   * @param {boolean} as_int - When true, truncates output coordinates to integers.
   * @returns {{ x: number, y: number }} Scaled coordinate in the destination space.
   */
  Scale_Pos(src_pos, src_size, dest_size, as_int)
  {
    const wr = dest_size.x / src_size.x;
    const hr = dest_size.y / src_size.y;
    const res =
    {
      x: src_pos.x * wr,
      y: src_pos.y * hr
    };

    if (as_int)
    {
      res.x = Math.trunc(res.x);
      res.y = Math.trunc(res.y);
    }

    return res;
  }

  /**
   * Parses a CSS pixel string (e.g. `"120px"`) into a floating-point number.
   *
   * @param {string} px_str - Pixel length string ending in `"px"`.
   * @returns {number} Parsed numeric value.
   */
  To_Float(px_str)
  {
    return Number.parseFloat(px_str.substring(0, px_str.length-2));
  }

  /**
   * Updates the fluid canvas dimensions and simulation grid resolution.
   *
   * @param {number} r - Square grid width and height in cells.
   */
  Set_Resolution(r)
  {
    this.canvas.width = r;
    this.canvas.height = r;
    this.fieldRes = r;
    this.field.setResolution(r, r);
  }

  /**
   * Reads an integer HTML attribute from this element, falling back to `def_value` when absent.
   *
   * @param {string} name - Attribute name.
   * @param {number} def_value - Default value if the attribute is not set.
   * @returns {number} Parsed integer attribute value or default.
   */
  Get_Attribute_Int(name, def_value)
  {
    let res = def_value;
    if (this.hasAttribute(name))
    {
      res = this.getAttribute(name);
      res = parseInt(res);
    }

    return res;
  }

  /**
   * Starts or resumes the unified `requestAnimationFrame` simulation loop,
   * syncs the editor object list right as playback starts, and hides overlays.
   */
  Start()
  {
    this.Sync_Panels();
    this.running = true;
    cancelAnimationFrame(this.raf_id);
    this.last_frame_time = null;
    this.raf_id = requestAnimationFrame(this.Callback_Update_Frame);
    this.dispatchEvent(new CustomEvent("start"));
  }

  /**
   * Pauses the animation loop while preserving current game state and remaining clock time,
   * then refreshes the editor object list and attributes panel.
   */
  Pause()
  {
    this.running = false;
    cancelAnimationFrame(this.raf_id);
    this.raf_id = null;
    this.last_frame_time = null;
    this.Sync_Panels();
    if (Array.isArray(this.objs))
    {
      this.Render_Objs(0);
    }
    this.dispatchEvent(new CustomEvent("pause"));
  }

  /**
   * Loads a level from a JSON URL string or an in-memory level config object
   * using `this.level_loader`, assigning the instantiated level class to `this.level`.
   *
   * @param {string|Object} source - Level JSON URL or parsed level config object.
   * @returns {Promise<Object>} Resolves to the instantiated level instance.
   */
  async Load_Level(source)
  {
    let level = null;
    if (typeof source === "string")
    {
      level = await this.level_loader.Load_Url(source);
    }
    else
    {
      level = this.level_loader.Create_Level(source);
    }

    this.level = level;

    return level;
  }

  /**
   * Returns true if the active level currently contains a `Cannon` game object.
   *
   * @returns {boolean} True when a cannon is present in `this.objs`.
   */
  Has_Cannon()
  {
    const res = Boolean(Array.isArray(this.objs) && this.objs.some(obj => obj?.class_name === "Cannon"));

    return res;
  }

  /**
   * Resets the fluid solver, score, and level objects in a paused state so the user
   * can inspect and edit the level immediately, then renders a static preview frame.
   * Awaits any in-flight JSON level load before initializing objects.
   */
  async Reset()
  {
    if (this.level_ready)
    {
      await this.level_ready;
    }

    this.running = false;
    cancelAnimationFrame(this.raf_id);
    this.raf_id = null;
    this.last_frame_time = null;

    this.score = 0;
    this.fluid_boosts = [];
    this.field.reset();
    this.Init_Objs();
    this.Render_Objs(0);
    this.dispatchEvent(new CustomEvent("reset"));
  }

  /**
   * Stops the animation loop and object processing without showing an endgame overlay,
   * then syncs the editor panels to the final state.
   */
  Finish()
  {
    this.running = false;
    cancelAnimationFrame(this.raf_id);
    this.raf_id = null;
    this.last_frame_time = null;
    this.Sync_Panels();
    if (Array.isArray(this.objs))
    {
      this.Render_Objs(0);
    }
    this.dispatchEvent(new CustomEvent("finish"));
  }

  // Obj Processing ===============================================================================

  /**
   * Populates `this.objs` from the active level definition and invokes each object's `Init(this)` hook.
   */
  Init_Objs()
  {
    this.objs_canvas_sw = this.objs_canvas.width;
    this.objs_canvas_sh = this.objs_canvas.height;
    this.objs_ctx.fillStyle = "#f00";

    this.objs = this.level.Init_Objs(this);

    for (const obj of this.objs)
    {
      obj?.Init?.(this);
    }

    this.selected_obj = this.objs.find(Boolean) || null;
    this.Sync_Panels();
  }

  // Editor Panel =================================================================================

  /**
   * Synchronizes the left-hand object list and attributes panel with `this.objs`.
   * Intended to run only when the playfield is paused, resetting, or starting —
   * never during active simulation frames.
   */
  Sync_Panels()
  {
    if (!this.running)
    {
      const active_objs = Array.isArray(this.objs) ? this.objs.filter(Boolean) : [];
      if (!active_objs.includes(this.selected_obj))
      {
        this.selected_obj = active_objs[0] || null;
      }

      this.Render_Obj_List();
      this.Render_Attr_Panel();
      if (this.del_obj_btn)
      {
        this.del_obj_btn.disabled = !this.selected_obj;
      }
    }
  }

  /**
   * Renders the scrollable list of active level game objects in the top half of the left panel.
   */
  Render_Obj_List()
  {
    if (this.obj_list_elem && !this.running)
    {
      this.obj_list_elem.innerHTML = "";
      const active_objs = Array.isArray(this.objs) ? this.objs.filter(Boolean) : [];

      if (this.obj_count_elem)
      {
        this.obj_count_elem.innerText = String(active_objs.length);
      }

      for (let i = 0; i < active_objs.length; i++)
      {
        const obj = active_objs[i];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = obj === this.selected_obj ? "editor-obj-item selected" : "editor-obj-item";
        btn.dataset.objId = String(obj.id ?? i);
        btn.innerText = `#${obj.id ?? i} ${obj.class_name || obj.constructor?.name || "Object"}`;
        btn.addEventListener("click", () => this.On_Click_Obj(obj));
        this.obj_list_elem.appendChild(btn);
      }
    }
  }

  /**
   * Selects a game object, updates its highlight in the objects list, and refreshes the attributes panel.
   *
   * @param {Object|null} obj - Game object to select.
   */
  Select_Obj(obj)
  {
    this.selected_obj = obj || null;

    if (this.obj_list_elem)
    {
      const active_objs = Array.isArray(this.objs) ? this.objs.filter(Boolean) : [];
      const items = this.obj_list_elem.querySelectorAll(".editor-obj-item");
      for (let i = 0; i < items.length; i++)
      {
        items[i].classList.toggle("selected", active_objs[i] === this.selected_obj);
      }
    }

    this.Render_Attr_Panel();

    if (this.del_obj_btn)
    {
      this.del_obj_btn.disabled = !this.selected_obj;
    }

    if (!this.running && Array.isArray(this.objs))
    {
      this.Render_Objs(0);
    }
  }

  /**
   * Discovers all instantiable game object classes registered on `this.ctx`
   * (any class whose prototype implements `Render`).
   *
   * @returns {Array<string>} Sorted list of available game object class names.
   */
  Get_Available_Obj_Classes()
  {
    const names = [];
    if (this.ctx)
    {
      for (const [key, value] of Object.entries(this.ctx))
      {
        if (typeof value === "function" && typeof value.prototype?.Render === "function")
        {
          names.push(key);
        }
      }
      names.sort();
    }

    return names;
  }

  /**
   * Computes the next unused numeric object ID across `this.objs`.
   *
   * @returns {number} Next unique numeric ID.
   */
  Get_Next_Obj_Id()
  {
    let max_id = -1;
    if (Array.isArray(this.objs))
    {
      for (let i = 0; i < this.objs.length; i++)
      {
        const id = this.objs[i]?.id;
        if (typeof id === "number" && Number.isFinite(id) && id > max_id)
        {
          max_id = id;
        }
      }
    }

    const res = max_id + 1;

    return res;
  }

  /**
   * Opens the Yes/No confirmation dialog for deleting `this.selected_obj`.
   */
  On_Click_Del_Obj()
  {
    if (this.selected_obj && this.del_obj_dlg)
    {
      if (this.running)
      {
        this.Pause();
      }
      const label = this.selected_obj.class_name || this.selected_obj.constructor?.name || "Object";
      if (this.del_obj_msg)
      {
        this.del_obj_msg.innerText = `Delete ${label} #${this.selected_obj.id ?? ""}?`;
      }
      this.del_obj_dlg.showModal();
    }
  }

  /**
   * Confirms deletion of `this.selected_obj`, removes it from `this.objs`, rebuilds
   * fluid obstacles if required, and refreshes the editor panels and canvas.
   */
  On_Confirm_Del_Obj()
  {
    const obj = this.selected_obj;
    if (obj && Array.isArray(this.objs))
    {
      const idx = this.objs.indexOf(obj);
      if (idx >= 0)
      {
        this.objs.splice(idx, 1);
      }

      if (obj.is_fluid_obstacle)
      {
        this.Rebuild_Obstacles();
      }

      const active_objs = this.objs.filter(Boolean);
      this.selected_obj = active_objs[Math.min(idx, active_objs.length - 1)] || null;
      this.Sync_Panels();
      this.Render_Objs(0);
    }

    this.del_obj_dlg?.close();
  }

  /**
   * Closes the delete confirmation dialog without modifying `this.objs`.
   */
  On_Cancel_Del_Obj()
  {
    this.del_obj_dlg?.close();
  }

  /**
   * Populates and opens the modal dialog listing available game object types to add.
   */
  On_Click_Add_Obj()
  {
    if (this.add_obj_dlg && this.add_obj_list_elem)
    {
      if (this.running)
      {
        this.Pause();
      }

      this.add_obj_list_elem.innerHTML = "";
      const class_names = this.Get_Available_Obj_Classes();

      for (let i = 0; i < class_names.length; i++)
      {
        const class_name = class_names[i];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "editor-dlg-item";
        btn.dataset.className = class_name;
        btn.innerText = class_name;
        btn.addEventListener("click", () => this.On_Select_Add_Obj(class_name));
        this.add_obj_list_elem.appendChild(btn);
      }

      this.add_obj_dlg.showModal();
    }
  }

  /**
   * Instantiates a new game object of type `class_name`, places it at the center of
   * the canvas if it supports positioning, initializes it, selects it, and closes the dialog.
   *
   * @param {string} class_name - Exact JavaScript class name registered on `this.ctx`.
   * @returns {Object|null} Newly created object instance, or `null` if class not found.
   */
  On_Select_Add_Obj(class_name)
  {
    let obj = null;
    const Obj_Class = this.ctx?.[class_name];

    if (typeof Obj_Class === "function" && Array.isArray(this.objs))
    {
      obj = new Obj_Class(this.ctx);
      obj.id = this.Get_Next_Obj_Id();

      if (typeof obj.x === "number" && typeof obj.y === "number")
      {
        obj.x = Math.round((this.objs_canvas_sw || this.objs_canvas.width || 1000) * 0.5);
        obj.y = Math.round((this.objs_canvas_sh || this.objs_canvas.height || 1000) * 0.5);
      }

      this.objs.push(obj);
      obj.Init?.(this);

      this.selected_obj = obj;
      this.Sync_Panels();
      this.Render_Objs(0);
    }

    this.add_obj_dlg?.close();

    return obj;
  }

  /**
   * Serializes a single game object into a compact, `Level_Loader`-compatible JSON
   * descriptor using normalized (`0..1`) coordinates and omitting unchanged defaults.
   *
   * @param {Object} obj - Active game object instance to serialize.
   * @returns {Object} Plain JSON-serializable object definition.
   */
  Serialize_Obj(obj)
  {
    const class_name = obj.class_name || obj.constructor?.name;
    const def = { class_name };
    const Obj_Class = this.ctx?.[class_name];
    const defaults = typeof Obj_Class === "function" ? new Obj_Class(this.ctx) : null;
    const sw = this.objs_canvas_sw || this.objs_canvas?.width || 1000;
    const sh = this.objs_canvas_sh || this.objs_canvas?.height || 1000;
    const attrs = typeof obj.Get_Attrs === "function" ? obj.Get_Attrs() : [];

    for (let i = 0; i < attrs.length; i++)
    {
      const attr = attrs[i];
      const key = attr.key;
      const value = attr.value;
      const is_valid = !attr.readonly && value !== null && (typeof value !== "number" || Number.isFinite(value));

      if (is_valid && key !== "id" && key !== "class_name")
      {
        if (key === "x")
        {
          def.x = Number((value / sw).toFixed(4));
        }
        else if (key === "y")
        {
          def.y = Number((value / sh).toFixed(4));
        }
        else if (!defaults || defaults[key] !== value)
        {
          def[key] = typeof value === "number" ? Number(value.toFixed(4)) : value;
        }
      }
    }

    return def;
  }

  /**
   * Builds a `Level_Loader`-compatible JSON configuration object for the current
   * edited level, using the level's configured `id`, `name`, and `description` when
   * present or falling back to an autoincremented `id` and generic `name`.
   *
   * @returns {Object} Exportable level configuration object.
   */
  Export_Level_Config()
  {
    const has_custom_id = typeof this.level?.id === "string" && this.level.id.trim().length > 0;
    const has_custom_name = typeof this.level?.name === "string" && this.level.name.trim().length > 0;
    let seq = null;
    if (!has_custom_id || !has_custom_name)
    {
      seq = this.next_export_id++;
    }

    const level_class = this.level?.class_name || "Level";
    const config =
    {
      id: has_custom_id ? this.level.id.trim() : `level-${seq}`,
      name: has_custom_name ? this.level.name.trim() : `Level ${seq}`,
      description: typeof this.level?.description === "string" ? this.level.description : "",
      next_level_id: typeof this.level?.next_level_id === "string" ? this.level.next_level_id.trim() : "",
      min_score: typeof this.level?.min_score === "number" && Number.isFinite(this.level.min_score) ? this.level.min_score : 0,
      class_name: level_class,
      coord_space: "normalized"
    };

    if (this.level && "cat_count" in this.level && typeof this.level.cat_count === "number")
    {
      config.cat_count = this.level.cat_count;
    }

    const active_objs = Array.isArray(this.objs) ? this.objs.filter(Boolean) : [];
    const serialized = [];

    for (let i = 0; i < active_objs.length; i++)
    {
      serialized.push(this.Serialize_Obj(active_objs[i]));
    }

    config.objs = serialized;

    return config;
  }

  /**
   * Exports the current edited level as a formatted JSON file and opens the native
   * Save File dialog via `Utils.Save_File()` (falling back to `Utils.Download_File()`
   * if unsupported). Rolls back `next_export_id` if the user cancels the dialog.
   *
   * @returns {Promise<Object|null>} Exported level config if saved, or `null` if cancelled.
   */
  async Download_Level()
  {
    const prev_seq = this.next_export_id;
    const config = this.Export_Level_Config();
    const json_text = JSON.stringify(config, null, 2);
    const blob = new Blob([json_text], { type: "application/json" });
    const filename = `${config.id}.json`;
    const types =
    [
      {
        description: "Nauti-Cats Level JSON",
        accept: { "application/json": [".json"] }
      }
    ];

    const saved = await Utils.Save_File(blob, filename, types);
    if (!saved)
    {
      this.next_export_id = prev_seq;
    }

    const res = saved ? config : null;

    return res;
  }

  /**
   * Opens the Level Details modal dialog pre-populated with the active level's
   * `id`, `name`, `description`, `next_level_id`, and `min_score`.
   */
  Edit_Level_Details()
  {
    if (this.level && this.level_details_dlg)
    {
      if (this.running)
      {
        this.Pause();
      }

      this.level_id_input.value = this.level.id || "";
      this.level_name_input.value = this.level.name || "";
      this.level_desc_input.value = this.level.description || "";
      this.level_next_id_input.value = this.level.next_level_id || "";
      this.level_min_score_input.value =
        typeof this.level.min_score === "number" && Number.isFinite(this.level.min_score)
          ? String(this.level.min_score)
          : "0";
      this.level_details_dlg.showModal();
    }
  }

  /**
   * Applies edited level metadata (`id`, `name`, `description`, `next_level_id`, `min_score`)
   * from `level_details_dlg` onto `this.level`, dispatches a `"level-change"` event,
   * and closes the dialog.
   */
  On_Save_Level_Details()
  {
    if (this.level)
    {
      const parsed_min = Number(this.level_min_score_input.value);
      this.level.id = this.level_id_input.value.trim();
      this.level.name = this.level_name_input.value.trim();
      this.level.description = this.level_desc_input.value.trim();
      this.level.next_level_id = this.level_next_id_input.value.trim();
      this.level.min_score = Number.isFinite(parsed_min) ? parsed_min : 0;
      this.dispatchEvent(new CustomEvent("level-change", { detail: this.level }));
    }

    this.level_details_dlg?.close();
  }

  /**
   * Closes the Level Details dialog without saving changes.
   */
  On_Cancel_Level_Details()
  {
    this.level_details_dlg?.close();
  }

  /**
   * Prompts the user to select a level JSON file via `Utils.Select_Files()`,
   * instantiates the declared level class via `Level_Loader.Load_File()`, and
   * resets the editor to display the uploaded level.
   *
   * @returns {Promise<Object|null>} Instantiated level instance, or `null` if cancelled.
   */
  async Upload_Level()
  {
    let level = null;
    const files = await Utils.Select_Files();

    if (files && files.length > 0)
    {
      const load_promise = this.level_loader.Load_File(files[0]);
      this.level_ready = load_promise;
      level = await load_promise;
      this.level = level;
      await this.Reset();
    }

    return level;
  }

  /**
   * Closes the add-object dialog without creating a new object.
   */
  On_Cancel_Add_Obj()
  {
    this.add_obj_dlg?.close();
  }

  /**
   * Handles clicking a game object entry in the objects list.
   *
   * @param {Object} obj - Clicked game object.
   */
  On_Click_Obj(obj)
  {
    this.Select_Obj(obj);
  }

  /**
   * Opens the attribute info dialog displaying the attribute's name and description
   * provided by the selected object's `Get_Attrs()` descriptor.
   *
   * @param {{ key: string, description?: string }} attr - Attribute descriptor from `obj.Get_Attrs()`.
   */
  On_Click_Attr_Info(attr)
  {
    if (attr && this.attr_info_dlg)
    {
      if (this.attr_info_title)
      {
        this.attr_info_title.innerText = attr.key || "Attribute";
      }
      if (this.attr_info_desc)
      {
        this.attr_info_desc.innerText = attr.description || "No description available.";
      }
      this.attr_info_dlg.showModal();
    }
  }

  /**
   * Closes the attribute info dialog.
   */
  On_Close_Attr_Info()
  {
    this.attr_info_dlg?.close();
  }

  /**
   * Renders the scrollable attributes editor for `this.selected_obj` in the bottom half
   * of the left panel using attributes self-reported by `obj.Get_Attrs()`.
   */
  Render_Attr_Panel()
  {
    if (this.attr_list_elem)
    {
      this.attr_list_elem.innerHTML = "";

      if (!this.selected_obj)
      {
        if (this.attr_title_elem)
        {
          this.attr_title_elem.innerText = "Attributes";
        }
        const empty = document.createElement("div");
        empty.className = "editor-empty";
        empty.innerText = "Select an object above to view its attributes.";
        this.attr_list_elem.appendChild(empty);
      }
      else
      {
        const obj = this.selected_obj;
        if (this.attr_title_elem)
        {
          const label = obj.class_name || obj.constructor?.name || "Object";
          this.attr_title_elem.innerText = `${label} #${obj.id ?? ""}`;
        }

        const attrs = typeof obj.Get_Attrs === "function" ? obj.Get_Attrs() : [];

        if (attrs.length === 0)
        {
          const empty = document.createElement("div");
          empty.className = "editor-empty";
          empty.innerText = "No attributes reported by this object.";
          this.attr_list_elem.appendChild(empty);
        }

        for (let i = 0; i < attrs.length; i++)
        {
          const attr = attrs[i];
          const key = attr.key;
          const value = attr.value;
          const type = attr.type || (value === null ? "null" : typeof value);
          const is_readonly = Boolean(attr.readonly) || value === null || (type === "number" && !Number.isFinite(value));

          const row = document.createElement("div");
          row.className = "editor-attr-row";

          const info_btn = document.createElement("button");
          info_btn.type = "button";
          info_btn.className = "editor-attr-info-btn";
          info_btn.dataset.attrKey = key;
          info_btn.title = `Info for ${key}`;
          info_btn.setAttribute("aria-label", `Info for ${key}`);
          info_btn.innerText = "i";
          info_btn.addEventListener("click", () => this.On_Click_Attr_Info(attr));
          row.appendChild(info_btn);

          const name_span = document.createElement("span");
          name_span.className = "editor-attr-key";
          name_span.innerText = key;
          row.appendChild(name_span);

          if (is_readonly)
          {
            const val_span = document.createElement("span");
            val_span.className = "editor-attr-readonly";
            val_span.innerText = String(value);
            row.appendChild(val_span);
          }
          else if (type === "boolean")
          {
            const input = document.createElement("input");
            input.type = "checkbox";
            input.className = "editor-attr-check";
            input.checked = Boolean(value);
            input.addEventListener("change", () => this.On_Change_Attr(obj, key, input.checked));
            row.appendChild(input);
          }
          else if (type === "number")
          {
            const input = document.createElement("input");
            input.type = "number";
            input.step = attr.step !== undefined ? String(attr.step) : "any";
            if (typeof attr.min === "number")
            {
              input.min = String(attr.min);
            }
            if (typeof attr.max === "number")
            {
              input.max = String(attr.max);
            }
            input.className = "editor-attr-input";
            input.dataset.attrKey = key;
            input.value = String(Number(value.toFixed(4)));
            input.addEventListener("change", () => this.On_Change_Number_Attr(obj, key, input));
            row.appendChild(input);
          }
          else
          {
            const input = document.createElement("input");
            input.type = "text";
            input.className = "editor-attr-input";
            input.value = String(value);
            input.addEventListener("change", () => this.On_Change_Attr(obj, key, input.value));
            row.appendChild(input);
          }

          this.attr_list_elem.appendChild(row);
        }
      }
    }
  }

  /**
   * Parses a numeric attribute edit and forwards valid numbers to `On_Change_Attr`.
   *
   * @param {Object} obj - Target game object.
   * @param {string} key - Attribute key.
   * @param {HTMLInputElement} input - Numeric input element.
   */
  On_Change_Number_Attr(obj, key, input)
  {
    const parsed = Number.parseFloat(input.value);
    if (Number.isFinite(parsed))
    {
      this.On_Change_Attr(obj, key, parsed);
    }
    else
    {
      input.value = String(obj[key]);
    }
  }

  /**
   * Applies an attribute change to `obj`, refreshes solid fluid obstacles if `obj.is_fluid_obstacle`
   * is set, and redraws the canvas immediately when paused.
   *
   * @param {Object} obj - Target game object.
   * @param {string} key - Attribute key being updated.
   * @param {*} value - New attribute value.
   */
  On_Change_Attr(obj, key, value)
  {
    if (typeof obj.Set_Attr === "function")
    {
      obj.Set_Attr(key, value);
    }
    else
    {
      obj[key] = value;
    }

    if (obj.is_fluid_obstacle)
    {
      this.Rebuild_Obstacles();
    }

    if (!this.running && Array.isArray(this.objs))
    {
      this.Render_Objs(0);
    }
  }

  /**
   * Resets fluid obstacle boundary flags and re-stamps all active level obstacles at their current positions.
   */
  Rebuild_Obstacles()
  {
    if (this.field && Array.isArray(this.objs))
    {
      const n = this.field.numY;
      for (let i = 1; i <= this.field.width; i++)
      {
        const col = i * n;
        for (let j = 1; j <= this.field.height; j++)
        {
          this.field.s[col + j] = 1.0;
        }
      }

      for (let i = 0; i < this.objs.length; i++)
      {
        const obj = this.objs[i];
        if (obj?.is_fluid_obstacle)
        {
          obj.Init?.(this);
        }
      }
    }
  }

  /**
   * Reads the resolved `--highlight-colour` CSS custom property from this editor element.
   *
   * @returns {string} Resolved CSS color string (defaults to `"#0f0"`).
   */
  Get_Highlight_Colour()
  {
    const val = getComputedStyle(this).getPropertyValue("--highlight-colour").trim();
    const res = val || "#0f0";

    return res;
  }

  /**
   * Converts viewport client coordinates into `objs_canvas` logical coordinates.
   *
   * @param {number} client_x - Pointer client X coordinate.
   * @param {number} client_y - Pointer client Y coordinate.
   * @returns {{ x: number, y: number }} Logical coordinates in `objs_canvas` space.
   */
  Client_To_Canvas_Pos(client_x, client_y)
  {
    const rect = this.objs_canvas.getBoundingClientRect();
    const sw = this.objs_canvas_sw || this.objs_canvas.width || 1000;
    const sh = this.objs_canvas_sh || this.objs_canvas.height || 1000;
    const res =
    {
      x: rect.width > 0 ? ((client_x - rect.left) / rect.width) * sw : 0,
      y: rect.height > 0 ? ((client_y - rect.top) / rect.height) * sh : 0
    };

    return res;
  }

  /**
   * Starts dragging the selected object's position on pointer down of `pos_btn`.
   *
   * @param {PointerEvent} event - Pointer down event.
   */
  On_Down_Pos(event)
  {
    const obj = this.selected_obj;
    if (obj && !this.pos_btn.disabled && typeof obj.x === "number" && typeof obj.y === "number")
    {
      event.preventDefault();
      const pt = this.Client_To_Canvas_Pos(event.clientX, event.clientY);
      this.drag_mode = "pos";
      this.drag_offset = { x: obj.x - pt.x, y: obj.y - pt.y };
      this.pos_btn.classList.add("dragging");
    }
  }

  /**
   * Starts rotating the selected object on pointer down of `angle_btn`, preserving
   * the initial angular offset so rotation tracks pointer sweep smoothly without jumping.
   *
   * @param {PointerEvent} event - Pointer down event.
   */
  On_Down_Angle(event)
  {
    const obj = this.selected_obj;
    const curr_angle = obj ? this.Get_Obj_Angle(obj) : null;
    const has_pos = Boolean(obj) && typeof obj.x === "number" && typeof obj.y === "number";

    if (obj && !this.angle_btn.disabled && has_pos && curr_angle !== null)
    {
      event.preventDefault();
      const pt = this.Client_To_Canvas_Pos(event.clientX, event.clientY);
      const ptr_angle = Math.atan2(pt.y - obj.y, pt.x - obj.x);

      this.drag_mode = "angle";
      this.drag_angle_offset = curr_angle - ptr_angle;
      this.angle_btn.classList.add("dragging");
    }
  }

  /**
   * Applies a new orientation angle in radians back to `obj` according to whichever
   * rotation property (`angle`, `rotation`, or direction vector) `obj` uses.
   *
   * @param {Object} obj - Target game object.
   * @param {number} next_angle - New orientation angle in radians.
   */
  Set_Obj_Angle(obj, next_angle)
  {
    if (typeof obj.angle === "number")
    {
      obj.angle = next_angle;
      this.Update_Attr_Input("angle", next_angle);
    }
    else if (typeof obj.rotation === "number")
    {
      obj.rotation = next_angle;
      this.Update_Attr_Input("rotation", next_angle);
    }
    else
    {
      const vec = obj.dir || obj.direction || obj.rotation;
      if (vec && typeof vec.x === "number" && typeof vec.y === "number")
      {
        const mag = Math.hypot(vec.x, vec.y) || 1;
        vec.x = Math.cos(next_angle) * mag;
        vec.y = Math.sin(next_angle) * mag;
      }
    }
  }

  /**
   * Starts scaling the selected object on pointer down of `scale_btn`, capturing
   * initial horizontal/vertical scale factors and pointer position so scaling grows
   * or shrinks smoothly without an initial jump.
   *
   * @param {PointerEvent} event - Pointer down event.
   */
  On_Down_Scale(event)
  {
    const obj = this.selected_obj;
    const curr_scale = obj ? this.Get_Obj_Scale(obj) : null;

    if (obj && !this.scale_btn.disabled && curr_scale !== null)
    {
      event.preventDefault();
      const pt = this.Client_To_Canvas_Pos(event.clientX, event.clientY);

      this.drag_mode = "scale";
      this.drag_scale_start =
      {
        sx: curr_scale.x,
        sy: curr_scale.y,
        px: pt.x,
        py: pt.y,
        ref: 100
      };
      this.scale_btn.classList.add("dragging");
    }
  }

  /**
   * Applies horizontal and vertical scale factors back to `obj` according to its
   * scale representation (`Set_Scale`, `{ x, y }` vector `scale`, or numeric `scale`).
   *
   * @param {Object} obj - Target game object.
   * @param {number} next_sx - New horizontal scale factor.
   * @param {number} next_sy - New vertical scale factor.
   */
  Set_Obj_Scale(obj, next_sx, next_sy)
  {
    if (typeof obj.Set_Scale === "function")
    {
      obj.Set_Scale(next_sx, next_sy);
    }
    else if (obj.scale && typeof obj.scale === "object" && typeof obj.scale.x === "number" && typeof obj.scale.y === "number")
    {
      obj.scale.x = next_sx;
      obj.scale.y = next_sy;
    }
    else if (typeof obj.scale === "number")
    {
      const uniform = Number(((next_sx + next_sy) * 0.5).toFixed(4));
      obj.scale = uniform;
      this.Update_Attr_Input("scale", uniform);
    }
  }

  /**
   * Updates the selected object's position, angle, or scale as the pointer moves during an active drag.
   *
   * @param {PointerEvent} event - Pointer move event.
   */
  On_Move_Drag(event)
  {
    const obj = this.selected_obj;
    if (this.drag_mode === "pos" && obj && this.drag_offset)
    {
      const sw = this.objs_canvas_sw || this.objs_canvas.width || 1000;
      const sh = this.objs_canvas_sh || this.objs_canvas.height || 1000;
      const pt = this.Client_To_Canvas_Pos(event.clientX, event.clientY);
      const next_x = Math.round(Math.min(sw, Math.max(0, pt.x + this.drag_offset.x)));
      const next_y = Math.round(Math.min(sh, Math.max(0, pt.y + this.drag_offset.y)));

      obj.x = next_x;
      obj.y = next_y;

      this.Update_Attr_Input("x", next_x);
      this.Update_Attr_Input("y", next_y);

      if (!this.running && Array.isArray(this.objs))
      {
        this.Render_Objs(0);
      }
    }
    else if (this.drag_mode === "angle" && obj && this.drag_angle_offset !== null)
    {
      const pt = this.Client_To_Canvas_Pos(event.clientX, event.clientY);
      const dx = pt.x - obj.x;
      const dy = pt.y - obj.y;

      if (Math.hypot(dx, dy) >= 2)
      {
        const ptr_angle = Math.atan2(dy, dx);
        const raw_angle = ptr_angle + this.drag_angle_offset;
        const norm_angle = Math.atan2(Math.sin(raw_angle), Math.cos(raw_angle));
        const rounded = Number(norm_angle.toFixed(4));

        this.Set_Obj_Angle(obj, rounded);

        if (!this.running && Array.isArray(this.objs))
        {
          this.Render_Objs(0);
        }
      }
    }
    else if (this.drag_mode === "scale" && obj && this.drag_scale_start)
    {
      const pt = this.Client_To_Canvas_Pos(event.clientX, event.clientY);
      const start = this.drag_scale_start;
      const next_sx = Math.max(0.1, Number((start.sx + (pt.x - start.px) / start.ref).toFixed(4)));
      const next_sy = Math.max(0.1, Number((start.sy + (pt.y - start.py) / start.ref).toFixed(4)));

      this.Set_Obj_Scale(obj, next_sx, next_sy);

      if (!this.running && Array.isArray(this.objs))
      {
        this.Render_Objs(0);
      }
    }
  }

  /**
   * Ends an active transform drag on pointer release and refreshes fluid obstacles if needed.
   */
  On_Up_Drag()
  {
    if (this.drag_mode !== null)
    {
      const obj = this.selected_obj;
      this.drag_mode = null;
      this.drag_offset = null;
      this.drag_angle_offset = null;
      this.drag_scale_start = null;
      this.pos_btn?.classList.remove("dragging");
      this.scale_btn?.classList.remove("dragging");
      this.angle_btn?.classList.remove("dragging");

      if (obj?.is_fluid_obstacle)
      {
        this.Rebuild_Obstacles();
      }

      if (!this.running)
      {
        this.Render_Attr_Panel();
        if (Array.isArray(this.objs))
        {
          this.Render_Objs(0);
        }
      }
    }
  }

  /**
   * Updates a single numeric attribute input in the Attributes panel without rebuilding the panel DOM.
   *
   * @param {string} key - Attribute key name.
   * @param {number} value - Updated numeric value.
   */
  Update_Attr_Input(key, value)
  {
    if (this.attr_list_elem)
    {
      const input = this.attr_list_elem.querySelector(`input[data-attr-key="${key}"]`);
      if (input)
      {
        input.value = String(value);
      }
    }
  }

  /**
   * Updates the transparent transform button overlay (position, scale, angle) centered
   * on the selected object, disabling and greying out buttons not applicable to `obj`.
   *
   * @param {Object|null} obj - Currently selected game object.
   * @param {boolean} has_pos - True if `obj` supports `x`/`y` positioning.
   * @param {boolean} has_scale - True if `obj` supports scaling.
   * @param {boolean} has_angle - True if `obj` supports rotation/angle.
   */
  Update_Transform_Buttons(obj, has_pos, has_scale, has_angle)
  {
    if (this.transform_bar)
    {
      const has_any = Boolean(obj) && (has_pos || has_scale || has_angle);
      this.transform_bar.hidden = !has_any;

      if (has_any)
      {
        const sw = this.objs_canvas_sw || this.objs_canvas?.width || 1000;
        const sh = this.objs_canvas_sh || this.objs_canvas?.height || 1000;
        const pct_x = has_pos ? (obj.x / sw) * 100 : 50;
        const pct_y = has_pos ? (obj.y / sh) * 100 : 50;

        this.transform_bar.style.left = `clamp(56px, ${pct_x}%, calc(100% - 56px))`;
        this.transform_bar.style.top = `clamp(20px, ${pct_y}%, calc(100% - 20px))`;

        this.pos_btn.disabled = !has_pos;
        this.scale_btn.disabled = !has_scale;
        this.angle_btn.disabled = !has_angle;
      }
    }
  }

  /**
   * Delegates selection highlight rendering to `this.selected_obj.Render_Selection_Highlight(this, timestamp)`
   * if implemented by the selected object, applying its position, rotation, and non-zero scale transforms,
   * and updates the floating position/scale/angle transform buttons centered on the object.
   *
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame` or `0` when paused.
   */
  Render_Selection_Highlight(timestamp)
  {
    const obj = this.selected_obj;
    const has_pos = Boolean(obj) && typeof obj.x === "number" && typeof obj.y === "number";
    const angle = obj ? this.Get_Obj_Angle(obj) : null;
    const scale = obj ? this.Get_Obj_Scale(obj) : null;
    const has_angle = angle !== null;
    const has_scale = scale !== null;

    this.Update_Transform_Buttons(obj, has_pos, has_scale, has_angle);

    if (obj?.Render_Selection_Highlight)
    {
      this.highlight_colour = this.Get_Highlight_Colour();

      const use_scale = has_scale && scale.x !== 0 && scale.y !== 0;
      const has_transform = has_pos || has_angle || use_scale;

      if (has_transform)
      {
        this.objs_ctx.save();
        if (has_pos)
        {
          this.objs_ctx.translate(obj.x, obj.y);
        }
        if (has_angle)
        {
          this.objs_ctx.rotate(angle);
        }
        if (use_scale)
        {
          this.objs_ctx.scale(scale.x, scale.y);
        }
      }

      obj.Render_Selection_Highlight(this, timestamp);

      if (has_transform)
      {
        this.objs_ctx.restore();
      }
    }
  }

  /**
   * Resolves an object's render rotation angle in radians from either a numeric
   * angle (`obj.angle` or `obj.rotation`) or a 2D direction vector (`obj.dir`,
   * `obj.direction`, or `obj.rotation` with numeric `{ x, y }`).
   *
   * @param {Object} obj - Game object to inspect.
   * @returns {number|null} Rotation angle in radians, or `null` if the object does not support rotation.
   */
  Get_Obj_Angle(obj)
  {
    let res = null;

    if (typeof obj.angle === "number")
    {
      res = obj.angle;
    }
    else if (typeof obj.rotation === "number")
    {
      res = obj.rotation;
    }
    else
    {
      const vec = obj.dir || obj.direction || obj.rotation;
      if (vec && typeof vec.x === "number" && typeof vec.y === "number")
      {
        res = (vec.x !== 0 || vec.y !== 0) ? Math.atan2(vec.y, vec.x) : 0;
      }
    }

    return res;
  }

  /**
   * Resolves an object's render scale factors from either a uniform numeric `obj.scale`
   * or a 2D vector `obj.scale` (`{ x, y }`).
   *
   * @param {Object} obj - Game object to inspect.
   * @returns {{ x: number, y: number }|null} Scale factors, or `null` if the object does not support scaling.
   */
  Get_Obj_Scale(obj)
  {
    let res = null;

    if (typeof obj.scale === "number")
    {
      res = { x: obj.scale, y: obj.scale };
    }
    else if (obj.scale && typeof obj.scale.x === "number" && typeof obj.scale.y === "number")
    {
      res = { x: obj.scale.x, y: obj.scale.y };
    }

    return res;
  }

  /**
   * Renders all game objects and the active selection highlight onto `objs_canvas`
   * without stepping physics or object updates (used both by `Process_Objs` and
   * for static preview rendering while paused).
   *
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame` or `0` when paused.
   */
  Render_Objs(timestamp)
  {
    this.objs_ctx.clearRect(0, 0, this.objs_canvas.width, this.objs_canvas.height);
    for (let i = 0; i < this.objs.length; i++)
    {
      const obj = this.objs[i];
      if (obj?.Render)
      {
        const has_pos = typeof obj.x === "number" && typeof obj.y === "number";
        const angle = this.Get_Obj_Angle(obj);
        const scale = this.Get_Obj_Scale(obj);
        const has_transform = has_pos || angle !== null || scale !== null;

        if (has_transform)
        {
          this.objs_ctx.save();
          if (has_pos)
          {
            this.objs_ctx.translate(obj.x, obj.y);
          }
          if (angle !== null)
          {
            this.objs_ctx.rotate(angle);
          }
          if (scale !== null)
          {
            this.objs_ctx.scale(scale.x, scale.y);
          }
        }

        obj.Render(this, timestamp);

        if (has_transform)
        {
          this.objs_ctx.restore();
        }
      }
    }

    this.Render_Selection_Highlight(timestamp);
  }

  /**
   * Updates and renders all game objects for the current animation frame.
   * Automatically applies canvas translation (when numeric `x`/`y` exist),
   * rotation (when an angle or direction vector exists), and scaling (when a
   * numeric or `{ x, y }` `scale` exists), restoring the context after each object renders.
   *
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Process_Objs(timestamp)
  {
    this.physics.Step(this, timestamp);

    if (this.level?.Update)
    {
      this.level.Update(this, timestamp);
    }

    for (let i = 0; i < this.objs.length && this.running; i++)
    {
      const obj = this.objs[i];
      if (obj?.Update)
      {
        obj.Update(this, timestamp);
      }
    }

    this.Render_Objs(timestamp);
  }

  /**
   * Queues a directional fluid velocity and dye impulse stamped continuously along
   * the segment `(x0, y0) -> (x1, y1)` in `objs_canvas` coordinates.
   *
   * @param {number} x0 - Segment start X coordinate in `objs_canvas` space.
   * @param {number} y0 - Segment start Y coordinate in `objs_canvas` space.
   * @param {number} x1 - Segment end X coordinate in `objs_canvas` space.
   * @param {number} y1 - Segment end Y coordinate in `objs_canvas` space.
   * @param {number} vx - Horizontal fluid velocity impulse.
   * @param {number} vy - Vertical fluid velocity impulse.
   * @param {number} [density=100] - Dye density injected into the fluid.
   * @param {number} [radius=1] - Brush radius in fluid grid cells.
   * @param {number} [frames=1] - Number of simulation frames to sustain the boost.
   */
  Add_Fluid_Segment(x0, y0, x1, y1, vx, vy, density = 100, radius = 1, frames = 1)
  {
    this.fluid_boosts.push(
    {
      x0,
      y0,
      x1,
      y1,
      vx,
      vy,
      density,
      radius,
      remaining_frames: frames
    });
  }

  /**
   * Queues a directional fluid velocity and dye impulse centered at `(x, y)` in `objs_canvas` coordinates.
   *
   * @param {number} x - Impulse X coordinate in `objs_canvas` space.
   * @param {number} y - Impulse Y coordinate in `objs_canvas` space.
   * @param {number} vx - Horizontal fluid velocity impulse.
   * @param {number} vy - Vertical fluid velocity impulse.
   * @param {number} [density=100] - Dye density injected into the fluid.
   * @param {number} [radius=3] - Nozzle radius in fluid grid cells.
   * @param {number} [frames=6] - Number of simulation frames to sustain the boost.
   */
  Add_Fluid_Boost(x, y, vx, vy, density = 100, radius = 3, frames = 6)
  {
    this.Add_Fluid_Segment(x, y, x, y, vx, vy, density, radius, frames);
  }

  /**
   * Injects all active queued fluid impulses into the solver's input view, sampling
   * continuously along each impulse's segment, and retires completed boosts.
   *
   * @param {Object} field - Fluid input view exposing `width()`, `height()`, `setVelocity()`, and `setDensity()`.
   */
  Apply_Fluid_Boosts(field)
  {
    if (this.fluid_boosts.length > 0 && this.objs_canvas_sw > 0 && this.objs_canvas_sh > 0)
    {
      const src_size = { x: this.objs_canvas_sw, y: this.objs_canvas_sh };
      const dst_size = { x: field.width(), y: field.height() };
      const next_boosts = [];

      for (const boost of this.fluid_boosts)
      {
        const p0 = this.Scale_Pos({ x: boost.x0, y: boost.y0 }, src_size, dst_size, false);
        const p1 = this.Scale_Pos({ x: boost.x1, y: boost.y1 }, src_size, dst_size, false);
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
        const r = Math.max(0, Math.round(boost.radius));
        const r2 = r * r;

        for (let s = 0; s <= steps; s++)
        {
          const t = s / steps;
          const cx = Math.trunc(p0.x + dx * t);
          const cy = Math.trunc(p0.y + dy * t);

          for (let ox = -r; ox <= r; ox++)
          {
            for (let oy = -r; oy <= r; oy++)
            {
              if (ox * ox + oy * oy <= r2)
              {
                field.setVelocity(cx + ox, cy + oy, boost.vx, boost.vy);
                field.setDensity(cx + ox, cy + oy, boost.density);
              }
            }
          }
        }

        boost.remaining_frames--;
        if (boost.remaining_frames > 0)
        {
          next_boosts.push(boost);
        }
      }

      this.fluid_boosts = next_boosts;
    }
  }

  /**
   * Fires a cat from the active level's `Cannon` object if the simulation is running.
   *
   * @returns {Object|null} Newly spawned `Cat` object, or `null` if no cannon can fire.
   */
  Fire_Cannon()
  {
    let res = null;
    if (this.running && Array.isArray(this.objs))
    {
      const cannon = this.objs.find(obj => obj?.class_name === "Cannon");
      if (cannon?.Fire)
      {
        res = cannon.Fire(this);
      }
    }

    return res;
  }

  // Callbacks & Events ===========================================================================

  /**
   * Injects queued fluid boost impulses (such as jets and wakes) into the fluid solver input view.
   *
   * @param {Object} field - Fluid input view exposing `width()`, `height()`, `setVelocity()`, and `setDensity()`.
   */
  Callback_UI(field)
  {
    this.Apply_Fluid_Boosts(field);
  }

  /**
   * Single `requestAnimationFrame` update and render loop that steps the fluid
   * simulation and updates/renders all game objects.
   *
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Callback_Update_Frame(timestamp)
  {
    if (this.last_frame_time === null)
    {
      this.last_frame_time = timestamp;
    }

    this.delta_sec = (timestamp - this.last_frame_time) / 1000;
    this.last_frame_time = timestamp;

    this.field.update();
    this.Process_Objs(timestamp);

    if (this.running)
    {
      this.raf_id = requestAnimationFrame(this.Callback_Update_Frame);
    }
  }

  /**
   * Initializes DOM shortcuts, 2D canvas contexts, fluid solver instance, and initial level load.
   */
  On_Load()
  {
    Utils.Set_Id_Shortcuts(this, this);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.objs_ctx = this.objs_canvas.getContext("2d");
    this.canvas_ctx = this.canvas.getContext("2d");

    this.field = new this.ctx.Fluid_MM2();
    this.field.setUICallback(this.Callback_UI);

    this.canvas.width = this.fieldRes;
    this.canvas.height = this.fieldRes;

    const r = this.Get_Attribute_Int("resolution", 128);
    this.Set_Resolution(r);

    const level_url = this.getAttribute("level") || "level/level-1a.json?v=1";
    this.level_ready = this.Load_Level(level_url).catch(err => console.error(err));

    this.home_img.addEventListener("load", this.On_Image_Load);
    this.cat_img.addEventListener("load", this.On_Image_Load);
    this.add_obj_btn.addEventListener("click", this.On_Click_Add_Obj);
    this.del_obj_btn.addEventListener("click", this.On_Click_Del_Obj);
    this.del_yes_btn.addEventListener("click", this.On_Confirm_Del_Obj);
    this.del_no_btn.addEventListener("click", this.On_Cancel_Del_Obj);
    this.add_cancel_btn.addEventListener("click", this.On_Cancel_Add_Obj);
    this.attr_info_close_btn.addEventListener("click", this.On_Close_Attr_Info);
    this.level_details_save_btn.addEventListener("click", this.On_Save_Level_Details);
    this.level_details_cancel_btn.addEventListener("click", this.On_Cancel_Level_Details);
    this.pos_btn.addEventListener("pointerdown", this.On_Down_Pos);
    this.scale_btn.addEventListener("pointerdown", this.On_Down_Scale);
    this.angle_btn.addEventListener("pointerdown", this.On_Down_Angle);
    window.addEventListener("pointermove", this.On_Move_Drag);
    window.addEventListener("pointerup", this.On_Up_Drag);
    window.addEventListener("pointercancel", this.On_Up_Drag);
  }

  /**
   * Redraws the paused preview frame once preloaded sprite assets finish loading.
   */
  On_Image_Load()
  {
    if (!this.running && Array.isArray(this.objs))
    {
      this.Render_Objs(0);
    }
  }
}

Utils.Register_Element(Fluid_Editor);