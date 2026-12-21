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
  }

  /**
   * Advances the countdown timer for the current frame and calls `canvas.Finish()`
   * when remaining time reaches zero.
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
  }

  /**
   * Renders the circular countdown wedge centered at local origin `(0, 0)` onto `canvas.objs_ctx`.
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

    ctx.restore();
  }
}

export default Clock;
