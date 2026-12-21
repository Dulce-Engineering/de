/**
 * Represents the island home object that acts as a fluid obstacle and rescues colliding cats.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Utils`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Home"`).
 * @property {number} x - Horizontal center position in `objs_canvas` coordinates.
 * @property {number} y - Vertical center position in `objs_canvas` coordinates.
 * @property {number} r - Cat rescue collision radius in `objs_canvas` pixels.
 * @property {number} obstacle_r - Solid circular obstacle radius registered with the fluid solver.
 * @property {HTMLImageElement|null} img - Island sprite image used for rendering.
 */
class Home
{
  /**
   * Initializes a Home island with the given game context and default properties.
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
    this.img = null;
  }

  /**
   * Registers this island as a solid circular obstacle in the fluid simulation.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   */
  Init(canvas)
  {
    if (!this.img && canvas?.home_img)
    {
      this.img = canvas.home_img;
    }

    const src_size = { x: canvas.objs_canvas_sw, y: canvas.objs_canvas_sh };
    const dst_size = { x: canvas.field.width, y: canvas.field.height };
    const pos = canvas.Scale_Pos(this, src_size, dst_size, false);
    const radius = this.obstacle_r * (dst_size.x / src_size.x);

    canvas.field.setCircleObstacle?.(pos.x, pos.y, radius);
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
        }
      }
    }
  }

  /**
   * Renders the island home image centered around local origin `(0, 0)`.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    ctx.drawImage(this.img, -70, -94);
  }
}

export default Home;
