/**
 * Represents the in-game animated score burst rendered onto `objs_canvas` whenever
 * `canvas.score` changes. Zooms, rotates, and fades out over `anim_duration` seconds.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Score"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} angle - Current animation rotation angle in radians (applied by `Fluid_Canvas.Process_Objs`).
 * @property {number} scale - Current uniform animation scale factor (applied by `Fluid_Canvas.Process_Objs`).
 * @property {number} value - Current score value being displayed.
 * @property {number} last_score - Last observed `canvas.score` value used to detect increments.
 * @property {boolean} animating - True while the zoom/rotate/fade animation is playing.
 * @property {number} anim_elapsed - Elapsed seconds into the current animation.
 * @property {number} anim_duration - Total animation duration in seconds.
 * @property {number} min_scale - Starting scale factor at animation progress `0`.
 * @property {number} max_scale - Ending scale factor at animation progress `1`.
 * @property {number} max_rotation_deg - Total clockwise rotation in degrees over the animation.
 * @property {number} font_size - Base font size in `objs_canvas` pixels.
 * @property {string} font_family - CSS font family string used when rendering the score.
 * @property {string} colour - Fill color string for the score text.
 * @property {DOMHighResTimeStamp|null} last_timestamp - Previous frame timestamp used when `canvas.delta_sec` is not provided.
 */
class Score
{
  /**
   * Initializes a Score game object with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Score";
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.scale = 0;
    this.value = 0;
    this.last_score = 0;
    this.animating = false;
    this.anim_elapsed = 0;
    this.anim_duration = 3;
    this.min_scale = 0;
    this.max_scale = 10;
    this.max_rotation_deg = 400;
    this.font_size = 128;
    this.font_family = "'Borel', cursive";
    this.colour = "rgb(135, 255, 76)";
    this.last_timestamp = null;
  }

  /**
   * Reports this score burst's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." },
      { key: "x", value: this.x, type: "number", description: "Horizontal anchor position for the score burst in canvas pixels." },
      { key: "y", value: this.y, type: "number", description: "Vertical anchor position for the score burst in canvas pixels." },
      { key: "value", value: this.value, type: "number", description: "Current score number displayed by the burst." },
      { key: "anim_duration", value: this.anim_duration, type: "number", description: "Total duration in seconds of the zoom, spin, and fade animation." },
      { key: "min_scale", value: this.min_scale, type: "number", description: "Starting scale factor at the beginning of the animation." },
      { key: "max_scale", value: this.max_scale, type: "number", description: "Ending scale factor at the completion of the animation." },
      { key: "max_rotation_deg", value: this.max_rotation_deg, type: "number", description: "Total clockwise rotation in degrees over the animation." },
      { key: "font_size", value: this.font_size, type: "number", description: "Base font size in canvas pixels." },
      { key: "font_family", value: this.font_family, type: "string", description: "CSS font family used when drawing the score text." },
      { key: "colour", value: this.colour, type: "string", description: "CSS fill color used for the score text." }
    ];

    return attrs;
  }

  /**
   * Synchronizes the score tracker with `canvas.score` and clears animation state.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   */
  Init(canvas)
  {
    const initial_score = typeof canvas?.score === "number" ? canvas.score : 0;
    this.value = initial_score;
    this.last_score = initial_score;
    this.angle = 0;
    this.scale = 0;
    this.animating = false;
    this.anim_elapsed = 0;
    this.last_timestamp = null;
  }

  /**
   * Starts the zoom, spin, and fade-out score burst animation for the given value.
   *
   * @param {number} score_value - Score value to display.
   */
  Trigger(score_value)
  {
    this.value = score_value;
    this.last_score = score_value;
    this.angle = 0;
    this.scale = this.min_scale;
    this.anim_elapsed = 0;
    this.animating = true;
  }

  /**
   * Watches `canvas.score` for changes and advances any active score animation.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    let delta_sec = 0;
    if (typeof canvas?.delta_sec === "number")
    {
      delta_sec = canvas.delta_sec;
    }
    else if (this.last_timestamp !== null)
    {
      delta_sec = (timestamp - this.last_timestamp) / 1000;
    }
    this.last_timestamp = timestamp;

    if (typeof canvas?.score === "number" && canvas.score !== this.last_score)
    {
      if (canvas.score > 0)
      {
        this.Trigger(canvas.score);
      }
      else
      {
        this.value = canvas.score;
        this.last_score = canvas.score;
        this.angle = 0;
        this.scale = 0;
        this.animating = false;
        this.anim_elapsed = 0;
      }
    }
    else if (this.animating)
    {
      this.anim_elapsed += delta_sec;
      if (this.anim_elapsed >= this.anim_duration)
      {
        this.animating = false;
        this.anim_elapsed = this.anim_duration;
        this.angle = 0;
        this.scale = 0;
      }
      else if (this.anim_duration > 0)
      {
        const progress = Math.min(1, Math.max(0, this.anim_elapsed / this.anim_duration));
        this.angle = (this.max_rotation_deg * progress * Math.PI) / 180;
        this.scale = this.min_scale + (this.max_scale - this.min_scale) * progress;
      }
    }
  }

  /**
   * Renders the animated score burst at local origin `(0, 0)` onto `canvas.objs_ctx`
   * while `this.animating` is true (translation, rotation, and scaling are applied
   * by `Fluid_Canvas.Process_Objs`).
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    if (this.animating && this.anim_duration > 0 && this.scale > 0)
    {
      const ctx = canvas.objs_ctx;
      const progress = Math.min(1, Math.max(0, this.anim_elapsed / this.anim_duration));
      const alpha = 1 - progress;

      if (alpha > 0)
      {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.colour;
        ctx.font = `${this.font_size}px ${this.font_family}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(this.value), 0, 0);
        ctx.restore();
      }
    }
  }

  /**
   * Renders a dashed selection highlight marker around the score anchor at local origin `(0, 0)`.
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
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export default Score;
