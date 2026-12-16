import Utils from "../../../../../lib/Utils.js";

/**
 * Represents a floating cat game object advected by the fluid velocity field.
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
   * @param {Object} field - Fluid field view with `.canvas` reference.
   */
  Update(field)
  {
    const canvas = field.canvas;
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
   * @param {CanvasRenderingContext2D} ctx - Object canvas 2D rendering context.
   */
  Render(ctx)
  {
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
    if (value < min)
    {
      return min;
    }
    if (value > max)
    {
      return max;
    }
    return value;
  }
}

export default Cat;
