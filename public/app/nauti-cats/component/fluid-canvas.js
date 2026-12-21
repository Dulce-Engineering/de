import Utils from "../../../lib/Utils.js?v=1";
import Ctx from "../lib/Ctx.js?v=1";

/**
 * Fluid_Canvas is a Web Component that hosts the Nauti-Cats fluid simulation,
 * game object engine, countdown clock, and score display.
 *
 * @customElement fluid-canvas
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
 * @property {HTMLElement} finish_dlg - End-of-round summary overlay.
 * @property {HTMLElement} cat_count - Element inside `finish_dlg` displaying saved cats count.
 * @property {HTMLElement} saved_pts - Element inside `finish_dlg` displaying points earned from saved cats.
 * @property {HTMLElement} unsaved_count - Element inside `finish_dlg` displaying unsaved cats count.
 * @property {HTMLElement} unsaved_pts - Element inside `finish_dlg` displaying points lost from unsaved cats.
 * @property {HTMLElement} total_pts - Element inside `finish_dlg` displaying net total points.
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
 * @fires CustomEvent#start - Dispatched when the game loop starts or resumes.
 * @fires CustomEvent#pause - Dispatched when the game loop is paused.
 * @fires CustomEvent#reset - Dispatched after the fluid, objects, and clock are reset for a new game.
 * @fires CustomEvent#finish - Dispatched when the countdown clock reaches zero.
 */
class Fluid_Canvas extends HTMLElement
{
  static tname = "fluid-canvas";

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

  // Lifecycle ====================================================================================

  /**
   * Initializes the Fluid_Canvas custom element and binds `On_` and `Callback_` handlers.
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
      <canvas id="canvas"></canvas>
      <canvas id="objs_canvas" width="1000" height="1000"></canvas>
      <img id="home_img" src="image/home.png" hidden>
      <img id="cat_img" src="image/cats.png" hidden>  
      <div id="finish_dlg" class="msg">
        <h2 class="finish-title">Time's Up!</h2>
        <div class="finish-summary">
          <div class="finish-row">
            <span class="finish-label">Cats saved</span>
            <span id="cat_count" class="finish-count">0</span>
            <span id="saved_pts" class="finish-pts positive">0 pts</span>
          </div>
          <div class="finish-row">
            <span class="finish-label">Cats not saved</span>
            <span id="unsaved_count" class="finish-count">0</span>
            <span id="unsaved_pts" class="finish-pts negative">0 pts</span>
          </div>
          <div class="finish-row finish-total">
            <span class="finish-label">Total points</span>
            <span class="finish-count"></span>
            <span id="total_pts" class="finish-pts">0 pts</span>
          </div>
        </div>
      </div>
    `;

    this.On_Load();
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
   * Starts or resumes the unified `requestAnimationFrame` simulation loop and hides overlays.
   */
  Start()
  {
    this.running = true;
    this.finish_dlg.style.display = "none";
    cancelAnimationFrame(this.raf_id);
    this.last_frame_time = null;
    this.raf_id = requestAnimationFrame(this.Callback_Update_Frame);
    this.dispatchEvent(new CustomEvent("start"));
  }

  /**
   * Pauses the animation loop while preserving current game state and remaining clock time.
   */
  Pause()
  {
    this.running = false;
    cancelAnimationFrame(this.raf_id);
    this.raf_id = null;
    this.last_frame_time = null;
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
   * Resets the fluid solver, score, and level objects, optionally starting the round immediately.
   * When `auto_start` is `false`, stays paused and renders an initial static preview frame.
   * Awaits any in-flight JSON level load before initializing objects.
   *
   * @param {boolean} [auto_start=true] - Whether to start the animation loop immediately after reset.
   */
  async Reset(auto_start = true)
  {
    if (this.level_ready)
    {
      await this.level_ready;
    }

    this.running = false;
    cancelAnimationFrame(this.raf_id);
    this.raf_id = null;
    this.last_frame_time = null;
    this.finish_dlg.style.display = "none";

    this.score = 0;
    this.fluid_boosts = [];
    this.field.reset();
    this.Init_Objs();

    if (auto_start)
    {
      this.Start();
    }
    else
    {
      this.Render_Objs(0);
    }

    this.dispatchEvent(new CustomEvent("reset"));
  }

  /**
   * Counts the number of floating `Cat` objects still active (not yet rescued) in `this.objs`.
   *
   * @returns {number} Count of unsaved cats remaining on the playfield.
   */
  Get_Unsaved_Cat_Count()
  {
    let res = 0;
    if (Array.isArray(this.objs))
    {
      for (let i = 0; i < this.objs.length; i++)
      {
        if (this.objs[i]?.class_name === "Cat")
        {
          res++;
        }
      }
    }

    return res;
  }

  /**
   * Formats a numeric point total with singular/plural unit and optional leading `+` sign.
   *
   * @param {number} pts - Numeric points value.
   * @param {boolean} [show_plus=false] - Whether to prepend `+` for positive values.
   * @returns {string} Formatted points string (e.g. `"+3 pts"`, `"-1 pt"`, `"0 pts"`).
   */
  Format_Points(pts, show_plus = false)
  {
    const prefix = show_plus && pts > 0 ? "+" : "";
    const unit = Math.abs(pts) === 1 ? "pt" : "pts";
    const res = `${prefix}${pts} ${unit}`;

    return res;
  }

  /**
   * Computes the player's net total points (`+1` per saved cat, `-1` per unsaved cat).
   *
   * @returns {number} Net total points.
   */
  Get_Total_Points()
  {
    const res = this.score - this.Get_Unsaved_Cat_Count();

    return res;
  }

  /**
   * Ends the current round, stops the animation loop, and displays the final score breakdown dialog.
   */
  Finish()
  {
    this.running = false;
    cancelAnimationFrame(this.raf_id);
    this.raf_id = null;
    this.last_frame_time = null;

    const saved_count = this.score;
    const saved_pts = saved_count;
    const unsaved_count = this.Get_Unsaved_Cat_Count();
    const unsaved_pts = -unsaved_count;
    const total_pts = saved_pts + unsaved_pts;

    this.cat_count.innerText = String(saved_count);
    this.saved_pts.innerText = this.Format_Points(saved_pts, true);
    this.unsaved_count.innerText = String(unsaved_count);
    this.unsaved_pts.innerText = this.Format_Points(unsaved_pts, false);
    this.total_pts.innerText = this.Format_Points(total_pts, false);
    this.finish_dlg.style.display = "flex";
    this.dispatchEvent(new CustomEvent("finish",
    {
      detail:
      {
        saved_count,
        saved_pts,
        unsaved_count,
        unsaved_pts,
        total_pts
      }
    }));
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
   * Renders all game objects onto `this.objs_canvas` without advancing physics
   * or update logic. Automatically applies canvas translation (when numeric `x`/`y`
   * exist), rotation (when an angle or direction vector exists), and scaling (when a
   * numeric or `{ x, y }` `scale` exists), restoring the context after each object renders.
   *
   * @param {DOMHighResTimeStamp} [timestamp=0] - Frame timestamp supplied to each object's `Render()`.
   */
  Render_Objs(timestamp = 0)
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
  }

  /**
   * Updates and renders all game objects for the current animation frame.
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

    for (let i = 0; i < this.objs.length; i++)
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

    this.finish_dlg.style.display = "none";

    this.objs_ctx = this.objs_canvas.getContext("2d");
    this.canvas_ctx = this.canvas.getContext("2d");

    this.field = new this.ctx.Fluid_MM2();
    this.field.setUICallback(this.Callback_UI);

    this.canvas.width = this.fieldRes;
    this.canvas.height = this.fieldRes;

    const r = this.Get_Attribute_Int("resolution", 128);
    this.Set_Resolution(r);

    this.home_img.addEventListener("load", () =>
    {
      if (!this.running && Array.isArray(this.objs))
      {
        this.Render_Objs(0);
      }
    });

    const level_url = this.getAttribute("level") || "level/level-1a.json?v=1";
    this.level_ready = this.Load_Level(level_url).catch(err => console.error(err));
  }
}

Utils.Register_Element(Fluid_Canvas);