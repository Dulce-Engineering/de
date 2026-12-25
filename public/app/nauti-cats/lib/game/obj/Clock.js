/**
 * Represents the in-game circular countdown clock rendered onto the object canvas.
 * Decrements remaining round time each animation frame and ends the round when
 * the timer reaches zero.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Clock"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} r - Outer circle radius in `objs_canvas` pixels.
 * @property {number} inner_r - Inner circle radius in `objs_canvas` pixels.
 * @property {number} opacity - Canvas alpha opacity applied when rendering the clock.
 * @property {number} max_clock - Total round duration in seconds.
 * @property {number} clock - Remaining round time in seconds.
 * @property {DOMHighResTimeStamp|null} last_timestamp - Previous frame timestamp used when `canvas.delta_sec` is not provided.
 */
class Clock
{
  /**
   * Initializes a Clock with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Clock";
    this.x = 0;
    this.y = 0;
    this.r = 50;
    this.inner_r = 40;
    this.opacity = 0.5;
    this.max_clock = 60;
    this.clock = 60;
    this.last_timestamp = null;
    this.last_tick_sec = null;
  }

  /**
   * Reports this clock's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." },
      { key: "x", value: this.x, type: "number", description: "Horizontal center position of the clock dial in canvas pixels." },
      { key: "y", value: this.y, type: "number", description: "Vertical center position of the clock dial in canvas pixels." },
      { key: "r", value: this.r, type: "number", description: "Outer circle radius of the countdown dial in canvas pixels." },
      { key: "inner_r", value: this.inner_r, type: "number", description: "Inner highlight circle radius of the countdown dial in canvas pixels." },
      { key: "opacity", value: this.opacity, type: "number", description: "Canvas alpha opacity (0 to 1) used when rendering the clock." },
      { key: "max_clock", value: this.max_clock, type: "number", description: "Total round duration in seconds when reset." },
      { key: "clock", value: this.clock, type: "number", description: "Remaining round time in seconds." }
    ];

    return attrs;
  }

  /**
   * Resets remaining time to `max_clock` and clears frame timing state.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   */
  Init(canvas)
  {
    this.clock = this.max_clock;
    this.last_timestamp = null;
    this.last_tick_sec = Math.ceil(this.clock);
  }

  /**
   * Advances the countdown timer for the current frame, plays a countdown tick
   * during the final 10 seconds, and calls `canvas.Finish()` when time reaches zero.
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
    this.clock = Math.max(0, this.clock - delta_sec);

    if (this.clock <= 0)
    {
      canvas.Finish?.();
    }
    else
    {
      const tick_sec = Math.ceil(this.clock);
      if (this.last_tick_sec !== null && tick_sec < this.last_tick_sec && tick_sec <= 10)
      {
        canvas.sfx?.Play?.("clock_tick", { urgent: tick_sec <= 3 });
      }
      this.last_tick_sec = tick_sec;
    }
  }

  /**
   * Renders the circular countdown wedge and centered remaining-seconds readout at
   * local origin `(0, 0)` onto `canvas.objs_ctx`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const step = (2 * Math.PI) / this.max_clock;
    const start_angle = Math.PI * 1.5;
    const end_angle = start_angle - step * this.clock;
    const remaining_sec = Math.max(0, Math.ceil(this.clock));
    const font_size = Math.max(14, Math.round(this.r * 0.62));

    ctx.save();
    ctx.globalAlpha = this.opacity;

    if (this.clock > 0)
    {
      ctx.fillStyle = "#f00";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, this.r, start_angle, end_angle, true);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#f88";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, this.inner_r, start_angle, end_angle, true);
      ctx.closePath();
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.font = `700 ${font_size}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, Math.round(font_size * 0.16));
    ctx.strokeStyle = "#3b261d";
    ctx.fillStyle = "#fff";
    if (typeof ctx.strokeText === "function")
    {
      ctx.strokeText(String(remaining_sec), 0, 1);
    }
    if (typeof ctx.fillText === "function")
    {
      ctx.fillText(String(remaining_sec), 0, 1);
    }

    ctx.restore();
  }

  /**
   * Renders a dashed selection highlight ring around the clock dial at local origin `(0, 0)`.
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

export default Clock;
