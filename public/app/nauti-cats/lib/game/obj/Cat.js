/**
 * Represents a floating cat game object driven by the `Physics` system.
 * Declares `mass`, velocity, radius, and hydrodynamic drag parameters so `Physics.Step`
 * automatically handles fluid drag, two-way momentum transfer, border bounce, and collisions.
 * Manages its own 9-row directional WebP sprite sheet (`0:S`..`8:N`) and mirrors rows `7..1`
 * at runtime via `ctx.scale(-1, 1)` to render smooth 16-direction headings.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Utils`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Cat"`).
 * @property {number} x - Horizontal position in `objs_canvas` coordinates.
 * @property {number} y - Vertical position in `objs_canvas` coordinates.
 * @property {number} vx - Current horizontal velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} vy - Current vertical velocity in `objs_canvas` pixels per 60 FPS frame.
 * @property {number} r - Collision and border radius in `objs_canvas` pixels.
 * @property {number} mass - Inertial mass governing fluid drag response, wake momentum, and collisions.
 * @property {number} linear_drag - Linear hydrodynamic drag coefficient per frame.
 * @property {number} quad_drag - Quadratic hydrodynamic drag coefficient per frame.
 * @property {number} bounce_restitution - Velocity retention factor (0..1) on border and obstacle rebounds.
 * @property {number} fluid_coupling - Multiplier converting lost momentum into fluid velocity impulse.
 * @property {number} wake_density_scale - Multiplier converting lost momentum into wake dye density.
 * @property {number} max_wake_density - Maximum wake dye density stamped per cell.
 * @property {number} wake_radius - Wake brush radius in fluid grid cells.
 * @property {number} wake_threshold - Minimum lost momentum per frame required to disturb the fluid.
 * @property {Array<string>} img_urls - Ordered list of directional sprite sheet URLs for cat variants.
 * @property {number} variant_idx - Zero-based index into `img_urls` selecting the active cat variant.
 * @property {HTMLImageElement|null} img - Loaded directional sprite sheet image used for rendering.
 * @property {number} last_dir - Most recent 16-direction heading index (`0..15`), retained when stationary.
 */
class Cat
{
  static DEFAULT_IMG_URLS =
  [
    "image/cat-ginger-boat.webp"
  ];
  static img_cache = new Map();
  static CELL_SIZE = 96;
  static DRAW_SIZE = 64;
  static DIR_COUNT = 16;

  /**
   * Maps a canvas-space velocity vector `(vx, vy)` (`+x` East, `+y` South) to one of
   * 16 clockwise compass direction indices (`0 = S`, `4 = W`, `8 = N`, `12 = E`).
   *
   * @param {number} vx - Horizontal velocity in canvas pixels per frame.
   * @param {number} vy - Vertical velocity in canvas pixels per frame.
   * @returns {number} Direction index in `0..15`.
   */
  static Calc_Dir_16(vx, vy)
  {
    let angle = Math.atan2(-vx, vy);
    if (angle < 0)
    {
      angle += Math.PI * 2;
    }
    const step = (Math.PI * 2) / Cat.DIR_COUNT;
    const dir = (Math.round(angle / step) % Cat.DIR_COUNT) || 0;

    return dir;
  }

  /**
   * Initializes a Cat with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Cat";
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.r = 8;
    this.mass = 1;
    this.linear_drag = 0.08;
    this.quad_drag = 0.0018;
    this.bounce_restitution = 0.65;
    this.fluid_coupling = 6;
    this.wake_density_scale = 20;
    this.max_wake_density = 120;
    this.wake_radius = 1;
    this.wake_threshold = 0.15;
    this.img_urls = [...Cat.DEFAULT_IMG_URLS];
    this.variant_idx = 0;
    this.img = null;
    this.last_dir = 0;
  }

  /**
   * Reports this cat's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, min?: number, max?: number, step?: number, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const max_variant = Array.isArray(this.img_urls) && this.img_urls.length > 0
      ? this.img_urls.length - 1
      : Cat.DEFAULT_IMG_URLS.length - 1;
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." },
      { key: "x", value: this.x, type: "number", description: "Horizontal position in canvas pixels." },
      { key: "y", value: this.y, type: "number", description: "Vertical position in canvas pixels." },
      { key: "vx", value: this.vx, type: "number", description: "Horizontal velocity in canvas pixels per 60 FPS frame." },
      { key: "vy", value: this.vy, type: "number", description: "Vertical velocity in canvas pixels per 60 FPS frame." },
      { key: "r", value: this.r, type: "number", description: "Collision and border radius in canvas pixels." },
      { key: "mass", value: this.mass, type: "number", description: "Inertial mass governing fluid drag response, wake momentum, and collisions." },
      { key: "linear_drag", value: this.linear_drag, type: "number", description: "Linear hydrodynamic drag coefficient per frame." },
      { key: "quad_drag", value: this.quad_drag, type: "number", description: "Quadratic hydrodynamic drag coefficient at high launch speeds." },
      { key: "bounce_restitution", value: this.bounce_restitution, type: "number", description: "Velocity retention factor (0 to 1) on border and obstacle rebounds." },
      { key: "fluid_coupling", value: this.fluid_coupling, type: "number", description: "Multiplier converting lost momentum into fluid velocity impulse." },
      { key: "wake_density_scale", value: this.wake_density_scale, type: "number", description: "Multiplier converting lost momentum into visible wake dye." },
      { key: "max_wake_density", value: this.max_wake_density, type: "number", description: "Maximum wake dye density stamped per fluid cell." },
      { key: "wake_radius", value: this.wake_radius, type: "number", description: "Wake brush radius in fluid grid cells." },
      { key: "wake_threshold", value: this.wake_threshold, type: "number", description: "Minimum lost momentum per frame required to disturb the fluid." },
      { key: "variant_idx", value: this.variant_idx, type: "number", min: 0, max: max_variant, step: 1, description: `Index into img_urls selecting the cat sprite sheet variant (0..${max_variant}).` }
    ];

    return attrs;
  }

  /**
   * Updates an attribute value from the editor, clamping `variant_idx` to the valid `img_urls` range.
   *
   * @param {string} key - Attribute name to update.
   * @param {*} value - New attribute value.
   */
  Set_Attr(key, value)
  {
    if (key === "variant_idx")
    {
      const urls = Array.isArray(this.img_urls) && this.img_urls.length > 0
        ? this.img_urls
        : Cat.DEFAULT_IMG_URLS;
      const raw = Number.isFinite(value) ? Math.trunc(value) : 0;
      this.variant_idx = Math.max(0, Math.min(urls.length - 1, raw));
    }
    else
    {
      this[key] = value;
    }
  }

  /**
   * Resolves the active cat sprite sheet URL from `this.img_urls` at `this.variant_idx`.
   *
   * @returns {string} Active sprite sheet URL.
   */
  Get_Img_Url()
  {
    const urls = Array.isArray(this.img_urls) && this.img_urls.length > 0
      ? this.img_urls
      : Cat.DEFAULT_IMG_URLS;
    const raw_idx = Number.isFinite(this.variant_idx) ? Math.trunc(this.variant_idx) : 0;
    const clamped_idx = Math.max(0, Math.min(urls.length - 1, raw_idx));
    const candidate = urls[clamped_idx];
    const url = typeof candidate === "string" && candidate.trim().length > 0
      ? candidate.trim()
      : Cat.DEFAULT_IMG_URLS[0];

    return url;
  }

  /**
   * Loads (or retrieves from `Cat.img_cache`) the directional sprite sheet for the active variant URL.
   * If the image finishes loading while `canvas` is paused, triggers a redraw so the cat appears immediately.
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
        if (Cat.img_cache.has(src))
        {
          img = Cat.img_cache.get(src);
        }
        else
        {
          img = new Image();
          img._nc_src = src;
          img.src = src;
          Cat.img_cache.set(src, img);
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
   * Ensures the cat's directional sprite sheet is loaded.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   */
  Init(canvas)
  {
    this.Load_Img(canvas);
  }

  /**
   * Renders the cat sprite at local origin `(0, 0)` oriented along its current velocity vector
   * using 16-direction lookup against the 9-row sprite sheet with runtime horizontal mirroring.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const img = this.Load_Img(canvas);
    const is_ready = Boolean(img) && (img.complete === undefined || (img.complete && img.naturalWidth > 0));
    if (is_ready)
    {
      const speed_sq = this.vx * this.vx + this.vy * this.vy;
      if (speed_sq > 1e-6)
      {
        this.last_dir = Cat.Calc_Dir_16(this.vx, this.vy);
      }

      const dir = this.last_dir;
      const mirror = dir > 8;
      const row = mirror ? Cat.DIR_COUNT - dir : dir;
      const cell = Cat.CELL_SIZE;
      const draw = Cat.DRAW_SIZE;
      const half = draw / 2;
      const ctx = canvas.objs_ctx;

      if (mirror)
      {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, row * cell, cell, cell, -half, -half, draw, draw);
        ctx.restore();
      }
      else
      {
        ctx.drawImage(img, 0, row * cell, cell, cell, -half, -half, draw, draw);
      }
    }
  }

  /**
   * Renders a dashed selection highlight ring around the cat at local origin `(0, 0)`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Editor` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render_Selection_Highlight(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const rad = Math.max(this.r + 12, 26);

    ctx.save();
    ctx.strokeStyle = canvas.highlight_colour;
    ctx.lineWidth = 8;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export default Cat;
