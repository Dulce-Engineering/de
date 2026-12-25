/**
 * Represents the portal home object that acts as a fluid obstacle, manages its own
 * portal sprite image variants, and rescues colliding cats.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Utils`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Home"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} r - Cat rescue collision radius in `objs_canvas` pixels.
 * @property {number} obstacle_r - Solid circular obstacle radius registered with the fluid solver.
 * @property {Array<string>} img_urls - Ordered list of portal variant image URLs managed by this object.
 * @property {number} variant_idx - Zero-based index into `img_urls` selecting the active portal variant.
 * @property {HTMLImageElement|null} img - Loaded portal sprite image used for rendering.
 */
class Home
{
  static DEFAULT_IMG_URLS =
  [
    "image/portal-face-front.png",
    "image/portal-face-left.png",
    "image/portal-face-right.png"
  ];
  static img_cache = new Map();

  /**
   * Initializes a Home portal with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Home";
    this.x = 0;
    this.y = 0;
    this.r = 75;
    this.obstacle_r = 50;
    this.is_fluid_obstacle = true;
    this.img_urls = [...Home.DEFAULT_IMG_URLS];
    this.variant_idx = 0;
    this.img = null;
  }

  /**
   * Reports this portal home's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, min?: number, max?: number, step?: number, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const max_variant = Array.isArray(this.img_urls) && this.img_urls.length > 0
      ? this.img_urls.length - 1
      : Home.DEFAULT_IMG_URLS.length - 1;
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." },
      { key: "x", value: this.x, type: "number", description: "Horizontal center position in canvas pixels." },
      { key: "y", value: this.y, type: "number", description: "Vertical center position in canvas pixels." },
      { key: "r", value: this.r, type: "number", description: "Cat rescue collision radius in canvas pixels." },
      { key: "obstacle_r", value: this.obstacle_r, type: "number", description: "Solid circular obstacle radius registered with the fluid solver." },
      { key: "variant_idx", value: this.variant_idx, type: "number", min: 0, max: max_variant, step: 1, description: `Index into img_urls selecting the portal variant to render (0..${max_variant}: 0 = front, 1 = left, 2 = right).` }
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
        : Home.DEFAULT_IMG_URLS;
      const raw = Number.isFinite(value) ? Math.trunc(value) : 0;
      this.variant_idx = Math.max(0, Math.min(urls.length - 1, raw));
    }
    else
    {
      this[key] = value;
    }
  }

  /**
   * Resolves the active portal sprite URL from `this.img_urls` at `this.variant_idx`.
   * Clamps out-of-range indices and falls back to `Home.DEFAULT_IMG_URLS[0]` if empty.
   *
   * @returns {string} Active portal sprite URL.
   */
  Get_Img_Url()
  {
    const urls = Array.isArray(this.img_urls) && this.img_urls.length > 0
      ? this.img_urls
      : Home.DEFAULT_IMG_URLS;
    const raw_idx = Number.isFinite(this.variant_idx) ? Math.trunc(this.variant_idx) : 0;
    const clamped_idx = Math.max(0, Math.min(urls.length - 1, raw_idx));
    const candidate = urls[clamped_idx];
    const url = typeof candidate === "string" && candidate.trim().length > 0
      ? candidate.trim()
      : Home.DEFAULT_IMG_URLS[0];

    return url;
  }

  /**
   * Loads (or retrieves from `Home.img_cache`) the portal sprite image for the active variant URL.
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
        if (Home.img_cache.has(src))
        {
          img = Home.img_cache.get(src);
        }
        else
        {
          img = new Image();
          img._nc_src = src;
          img.src = src;
          Home.img_cache.set(src, img);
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
   * Ensures the portal sprite is loaded and registers this home as a solid circular obstacle in the fluid simulation.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   */
  Init(canvas)
  {
    this.Load_Img(canvas);
    canvas?.physics?.Add_Circle_Obstacle?.(this.x, this.y, this.obstacle_r);
  }

  /**
   * Checks for collisions with floating cats, removing rescued cats and incrementing the score.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    const objs = canvas.objs;

    for (let i = 0; i < objs.length; i++)
    {
      const obj = objs[i];
      if (obj?.class_name === "Cat")
      {
        const is_home = this.ctx.Utils.Is_Circle_Circle_Collision(this.x, this.y, this.r, obj.x, obj.y, obj.r);
        if (is_home)
        {
          objs[i] = null;
          canvas.score++;
          canvas.sfx?.Play?.("cat_rescue", { streak: canvas.score - 1 });
        }
      }
    }
  }

  /**
   * Renders the portal home sprite centered around local origin `(0, 0)`.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const img = this.Load_Img(canvas);
    const is_ready = Boolean(img) && (img.complete === undefined || (img.complete && img.naturalWidth > 0));
    if (is_ready)
    {
      const ctx = canvas.objs_ctx;
      ctx.drawImage(img, -70, -94);
    }
  }

  /**
   * Renders a dashed selection highlight ring around the island rescue perimeter at local origin `(0, 0)`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Editor` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render_Selection_Highlight(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;

    ctx.save();
    ctx.strokeStyle = canvas.highlight_colour;
    ctx.lineWidth = 8;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, this.r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export default Home;
