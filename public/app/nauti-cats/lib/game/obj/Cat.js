import Utils from "../../../../../lib/Utils.js";

/**
 * Represents a floating cat game object advected by the fluid velocity field.
 *
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Object type tag (`"cat"`).
 * @property {number} x - Horizontal position in `objs_canvas` coordinates.
 * @property {number} y - Vertical position in `objs_canvas` coordinates.
 * @property {number} vx - Current horizontal velocity sampled from the fluid field.
 * @property {number} vy - Current vertical velocity sampled from the fluid field.
 * @property {number} r - Collision radius in `objs_canvas` pixels.
 * @property {HTMLImageElement|null} img - Directional sprite sheet image used for rendering.
 */
class Cat
{
  /**
   * Initializes a Cat with default properties.
   */
  constructor()
  {
    this.id = null;
    this.class_name = "cat";
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.r = 8;
    this.img = null;
  }

  /**
   * Samples the fluid velocity at this cat's position and updates its coordinates.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
    const field = canvas.field.output_view;
    const src_size = { x: canvas.objs_canvas_sw, y: canvas.objs_canvas_sh };
    const dest_size = { x: field.width(), y: field.height() };
    const field_pos = canvas.Scale_Pos(this, src_size, dest_size, true);

    this.vx = field.getXVelocity(field_pos.x, field_pos.y) * 100;
    this.vy = field.getYVelocity(field_pos.x, field_pos.y) * 100;

    this.x = Cat.Limit_To_Range(this.x + this.vx, 0, canvas.objs_canvas_sw);
    this.y = Cat.Limit_To_Range(this.y + this.vy, 0, canvas.objs_canvas_sh);
  }

  /**
   * Renders the cat sprite oriented along its current velocity vector.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    const dir = Utils.Calc_Direction(this.vx, -this.vy);
    const frame_dy = dir * 32 + 1;
    ctx.drawImage(this.img, 0, frame_dy, 32, 32, this.x - 16, this.y - 22, 64, 64);
  }

  /**
   * Clamps a numeric value to the inclusive range [min, max].
   *
   * @param {number} value - Value to clamp.
   * @param {number} min - Lower bound.
   * @param {number} max - Upper bound.
   * @returns {number}
   */
  static Limit_To_Range(value, min, max)
  {
    let res = value;
    if (value < min)
    {
      res = min;
    }
    else if (value > max)
    {
      res = max;
    }

    return res;
  }
}

export default Cat;
