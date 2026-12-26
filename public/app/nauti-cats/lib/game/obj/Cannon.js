/**
 * Represents a swiveling cannon game object mounted on the lower game border.
 * Its aim angle oscillates smoothly from left to right and back again indefinitely
 * as a parametric function of elapsed time.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Cat`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Cannon"`).
 * @property {number} x - Horizontal pivot position in `objs_canvas` coordinates.
 * @property {number} y - Vertical pivot position in `objs_canvas` coordinates.
 * @property {number} base_angle - Center aim angle in radians (defaults to `-Math.PI / 2`, facing upward).
 * @property {number} swing_amplitude - Maximum angular deflection in radians to each side of `base_angle`.
 * @property {number} swing_period - Duration in milliseconds of one full left-right-left oscillation cycle.
 * @property {number} phase_offset - Initial phase shift in radians (defaults to `-Math.PI / 2` to start aimed left).
 * @property {number} angle - Current barrel aim angle in radians.
 * @property {number} elapsed_ms - Accumulated active simulation time in milliseconds.
 * @property {DOMHighResTimeStamp|null} last_timestamp - Previous frame timestamp used when `canvas.delta_sec` is not provided.
 * @property {number} barrel_length - Rendered length of the cannon barrel in `objs_canvas` pixels.
 * @property {number} barrel_width - Rendered breech width of the cannon barrel in `objs_canvas` pixels.
 * @property {number} base_radius - Rendered radius of the border turret mount in `objs_canvas` pixels.
 * @property {number} launch_speed - Initial cat speed in `objs_canvas` pixels per 60 FPS frame when fired.
 * @property {number} cat_count - Starting number of cats loaded in the cannon for the level.
 * @property {number} cats_left - Remaining number of cats currently available to fire.
 * @property {number} jet_strength - Directional fluid velocity magnitude projected when firing with no cats left.
 * @property {number} jet_density - Visible dye density injected into the fluid pulse when firing empty.
 * @property {number} jet_radius - Fluid injection brush radius in grid cells when firing empty.
 * @property {number} jet_frames - Number of simulation frames to sustain the empty-fire fluid pulse.
 * @property {string} img_url - Top-down cannon sprite image URL.
 * @property {HTMLImageElement|null} img - Loaded cannon sprite image used for rendering.
 */
class Cannon
{
  static DEFAULT_IMG_URL = "image/boat-cannon.webp";
  static img_cache = new Map();
  static MUZZLE_RATIO = 122 / 256;
  static BASE_RADIUS_RATIO = 88.6 / 256;

  /**
   * Initializes a Cannon with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Cannon";
    this.x = 0;
    this.y = 0;
    this.base_angle = -Math.PI / 2;
    this.swing_amplitude = Math.PI / 3;
    this.swing_period = 6000;
    this.phase_offset = -Math.PI / 2;
    this.angle = this.base_angle - this.swing_amplitude;
    this.elapsed_ms = 0;
    this.last_timestamp = null;
    this.barrel_length = 74;
    this.barrel_width = 26;
    this.base_radius = 30;
    this.launch_speed = 55;
    this.cat_count = 30;
    this.cats_left = this.cat_count;
    this.jet_strength = 2.5;
    this.jet_density = 25;
    this.jet_radius = 3;
    this.jet_frames = 10;
    this.img_url = Cannon.DEFAULT_IMG_URL;
    this.img = null;
  }

  /**
   * Reports this cannon's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, min?: number, step?: number, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." },
      { key: "x", value: this.x, type: "number", description: "Horizontal turret pivot position in canvas pixels." },
      { key: "y", value: this.y, type: "number", description: "Vertical turret pivot position in canvas pixels." },
      { key: "base_angle", value: this.base_angle, type: "number", description: "Center aim angle in radians around which the barrel oscillates." },
      { key: "swing_amplitude", value: this.swing_amplitude, type: "number", description: "Maximum angular deflection in radians to each side of base_angle." },
      { key: "swing_period", value: this.swing_period, type: "number", description: "Duration in milliseconds of one full left-right-left swing cycle." },
      { key: "phase_offset", value: this.phase_offset, type: "number", description: "Initial sinusoidal phase shift in radians at round start." },
      { key: "angle", value: this.angle, type: "number", description: "Current barrel aim angle in radians." },
      { key: "barrel_length", value: this.barrel_length, type: "number", description: "Rendered barrel length from pivot to muzzle tip in canvas pixels." },
      { key: "barrel_width", value: this.barrel_width, type: "number", description: "Rendered breech width of the cannon barrel in canvas pixels." },
      { key: "base_radius", value: this.base_radius, type: "number", description: "Rendered radius of the circular swivel turret mount in canvas pixels." },
      { key: "launch_speed", value: this.launch_speed, type: "number", description: "Initial ballistic speed of fired cats in canvas pixels per 60 FPS frame." },
      { key: "cat_count", value: this.cat_count, type: "number", min: 0, step: 1, description: "Number of cats loaded at the start of the level; once exhausted, firing projects a fluid current instead." },
      { key: "cats_left", value: this.cats_left, type: "number", readonly: true, description: "Remaining cats left to fire during the current round." },
      { key: "jet_strength", value: this.jet_strength, type: "number", min: 0, description: "Fluid velocity impulse magnitude projected when firing with no cats remaining." },
      { key: "jet_density", value: this.jet_density, type: "number", min: 0, description: "Visible dye density injected into the fluid pulse when firing with no cats remaining." }
    ];

    return attrs;
  }

  /**
   * Updates an attribute value from the editor, clamping `cat_count` to a non-negative integer
   * and synchronizing `cats_left`.
   *
   * @param {string} key - Attribute name to update.
   * @param {*} value - New attribute value.
   */
  Set_Attr(key, value)
  {
    if (key === "cat_count")
    {
      const count = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
      this.cat_count = count;
      this.cats_left = count;
    }
    else
    {
      this[key] = value;
    }
  }

  /**
   * Resolves the active cannon sprite URL, falling back to `Cannon.DEFAULT_IMG_URL`.
   *
   * @returns {string} Active cannon sprite URL.
   */
  Get_Img_Url()
  {
    const url = typeof this.img_url === "string" && this.img_url.trim().length > 0
      ? this.img_url.trim()
      : Cannon.DEFAULT_IMG_URL;

    return url;
  }

  /**
   * Loads (or retrieves from `Cannon.img_cache`) the top-down cannon sprite image.
   * If the image finishes loading while `canvas` is paused, triggers a redraw so the sprite appears immediately.
   *
   * @param {HTMLElement|null} [canvas=null] - Optional host canvas component to redraw on async load.
   * @returns {HTMLImageElement|null} Loaded or loading image element, or existing `this.img` when `Image` is unavailable.
   */
  Load_Img(canvas = null)
  {
    let img = this.img;
    const src = this.Get_Img_Url();

    if (typeof Image === "function")
    {
      const needs_load = !img || (img._nc_src && img._nc_src !== src);
      if (needs_load)
      {
        if (Cannon.img_cache.has(src))
        {
          img = Cannon.img_cache.get(src);
        }
        else
        {
          img = new Image();
          img._nc_src = src;
          img.src = src;
          Cannon.img_cache.set(src, img);
        }
        this.img = img;
      }

      if (img && !img.complete && typeof img.addEventListener === "function" && canvas)
      {
        img.addEventListener("load", () =>
        {
          if (!canvas.running && Array.isArray(canvas.objs) && typeof canvas.Render_Objs === "function")
          {
            canvas.Render_Objs(0);
          }
        }, { once: true });
      }
    }

    return img;
  }

  /**
   * Resets the cannon's animation clock, starting angle, available cat supply, and preloads its sprite.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   */
  Init(canvas)
  {
    const count = Number.isFinite(this.cat_count) ? Math.max(0, Math.trunc(this.cat_count)) : 0;
    this.cat_count = count;
    this.cats_left = count;
    this.elapsed_ms = 0;
    this.last_timestamp = null;
    this.angle = this.Angle_At(0);
    this.Load_Img(canvas);
  }

  /**
   * Computes the cannon's aim angle (in radians) at a given elapsed time using
   * a sinusoidal parametric function:
   * `angle(t) = base_angle + swing_amplitude * sin((2 * PI * t / swing_period) + phase_offset)`.
   *
   * @param {number} elapsed_ms - Elapsed time in milliseconds since initialization.
   * @returns {number} Aim angle in radians.
   */
  Angle_At(elapsed_ms)
  {
    let res = this.base_angle;
    if (this.swing_period > 0)
    {
      const omega = (2 * Math.PI) / this.swing_period;
      res = this.base_angle + this.swing_amplitude * Math.sin(omega * elapsed_ms + this.phase_offset);
    }

    return res;
  }

  /**
   * Computes the world coordinates of the cannon muzzle tip in `objs_canvas` space.
   *
   * @returns {{ x: number, y: number }} Muzzle tip coordinates.
   */
  Get_Tip_Pos()
  {
    const res =
    {
      x: this.x + Math.cos(this.angle) * this.barrel_length,
      y: this.y + Math.sin(this.angle) * this.barrel_length
    };

    return res;
  }

  /**
   * Fires a new `Cat` at high ballistic velocity from the tip of the cannon barrel
   * while `this.cats_left > 0`. Once all cats are exhausted, projects a directional
   * fluid current pulse from the muzzle tip so the player can still push stranded cats.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @returns {Cat|null} Newly spawned `Cat` object, or `null` when firing an empty fluid pulse or if `canvas` has no `objs` array.
   */
  Fire(canvas)
  {
    let cat = null;

    if (canvas && Array.isArray(canvas.objs))
    {
      const tip = this.Get_Tip_Pos();
      const dir_x = Math.cos(this.angle);
      const dir_y = Math.sin(this.angle);

      if (this.cats_left > 0)
      {
        this.cats_left--;

        cat = new this.ctx.Cat(this.ctx);
        cat.id = canvas.objs.length;
        cat.x = tip.x;
        cat.y = tip.y;
        cat.vx = dir_x * this.launch_speed;
        cat.vy = dir_y * this.launch_speed;

        const cannon_idx = canvas.objs.indexOf(this);
        if (cannon_idx >= 0)
        {
          canvas.objs.splice(cannon_idx, 0, cat);
        }
        else
        {
          canvas.objs.push(cat);
        }

        cat.Init?.(canvas);
        canvas.sfx?.Play?.("cannon_fire");
      }
      else
      {
        const boost_fn = typeof canvas.physics?.Add_Fluid_Boost === "function"
          ? canvas.physics.Add_Fluid_Boost.bind(canvas.physics)
          : (typeof canvas.Add_Fluid_Boost === "function" ? canvas.Add_Fluid_Boost.bind(canvas) : null);

        if (boost_fn && this.jet_strength > 0)
        {
          boost_fn(
            tip.x,
            tip.y,
            dir_x * this.jet_strength,
            dir_y * this.jet_strength,
            this.jet_density,
            this.jet_radius,
            this.jet_frames
          );
        }

        canvas.sfx?.Play?.("cannon_fire");
      }
    }

    return cat;
  }

  /**
   * Advances the cannon's accumulated swing time and updates its aim angle.
   * Uses `canvas.delta_sec` when available so pausing and continuing never causes
   * the swing angle to jump; falls back to frame `timestamp` deltas otherwise.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    let delta_ms = 0;
    if (typeof canvas?.delta_sec === "number")
    {
      delta_ms = canvas.delta_sec * 1000;
    }
    else if (this.last_timestamp !== null)
    {
      delta_ms = timestamp - this.last_timestamp;
    }

    this.last_timestamp = timestamp;
    this.elapsed_ms += delta_ms;
    this.angle = this.Angle_At(this.elapsed_ms);
  }

  /**
   * Renders the top-down cannon sprite centered on the turret pivot (falling back to a
   * procedural vector cannon while the image is loading) and overlays the upright
   * remaining-cats counter. Position and rotation transforms are applied by `Fluid_Canvas.Render_Objs`.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const img = this.Load_Img(canvas);
    const is_ready = Boolean(img) && (img.complete === undefined || (img.complete && img.naturalWidth > 0));

    if (is_ready && typeof ctx.drawImage === "function")
    {
      const draw_size = this.barrel_length / Cannon.MUZZLE_RATIO;
      const half = draw_size / 2;
      ctx.drawImage(img, -half, -half, draw_size, draw_size);
    }
    else
    {
      this.Render_Fallback(ctx);
    }

    // Upright remaining-cats counter centered on the turret base
    if (typeof ctx.fillText === "function")
    {
      const font_size = Math.max(16, Math.round(this.base_radius * 0.78));
      const label = String(Math.max(0, Math.trunc(this.cats_left)));
      ctx.save();
      ctx.rotate(-this.angle);
      ctx.font = `700 ${font_size}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(4, Math.round(font_size * 0.22));
      ctx.strokeStyle = "#3b261d";
      ctx.fillStyle = this.cats_left > 0 ? "#ffffff" : "#9dc3e2";
      if (typeof ctx.strokeText === "function")
      {
        ctx.strokeText(label, 0, 1);
      }
      ctx.fillText(label, 0, 1);
      ctx.restore();
    }
  }

  /**
   * Renders a procedural vector fallback cannon while the sprite image is still loading.
   *
   * @param {CanvasRenderingContext2D} ctx - 2D rendering context in local cannon space.
   */
  Render_Fallback(ctx)
  {
    const half_back = this.barrel_width / 2;
    const half_front = half_back * 0.72;
    const muzzle_start = this.barrel_length - 10;
    const muzzle_half = half_front + 3.5;

    const barrel_grad = ctx.createLinearGradient(0, -half_back, 0, half_back);
    barrel_grad.addColorStop(0, "#4a5568");
    barrel_grad.addColorStop(0.35, "#2d3748");
    barrel_grad.addColorStop(1, "#111827");

    // Tapered iron barrel body
    ctx.beginPath();
    ctx.moveTo(-6, -half_back);
    ctx.lineTo(muzzle_start, -half_front);
    ctx.lineTo(muzzle_start, half_front);
    ctx.lineTo(-6, half_back);
    ctx.closePath();
    ctx.fillStyle = barrel_grad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#0b0f17";
    ctx.stroke();

    // Brass reinforcing band near mid-barrel
    ctx.fillStyle = "#d69e2e";
    ctx.fillRect(this.barrel_length * 0.42, -half_front - 1.5, 6, (half_front + 1.5) * 2);

    // Flared muzzle ring
    ctx.beginPath();
    ctx.roundRect(muzzle_start, -muzzle_half, 10, muzzle_half * 2, 3);
    ctx.fillStyle = "#1f2937";
    ctx.fill();
    ctx.strokeStyle = "#d69e2e";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Breech knob (cascabel)
    ctx.beginPath();
    ctx.arc(-10, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#2d3748";
    ctx.fill();
    ctx.strokeStyle = "#0b0f17";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Wooden / brass swivel turret mount anchored at local origin
    ctx.beginPath();
    ctx.arc(0, 0, this.base_radius, 0, Math.PI * 2);
    ctx.fillStyle = "#744210";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#d69e2e";
    ctx.stroke();

    // Center pivot pin
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#ecc94b";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#4a2508";
    ctx.stroke();
  }

  /**
   * Renders a dashed selection highlight enclosing the cannon turret and barrel in local space.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Editor` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render_Selection_Highlight(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const pad = 8;
    const sprite_base_r = (this.barrel_length / Cannon.MUZZLE_RATIO) * Cannon.BASE_RADIUS_RATIO;
    const visual_radius = Math.max(this.base_radius, sprite_base_r);
    const left = -visual_radius - pad;
    const top = -visual_radius - pad;
    const width = visual_radius + this.barrel_length + pad * 2;
    const height = (visual_radius + pad) * 2;

    ctx.save();
    ctx.strokeStyle = canvas.highlight_colour;
    ctx.lineWidth = 8;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, visual_radius + pad);
    ctx.stroke();
    ctx.restore();
  }
}

export default Cannon;
