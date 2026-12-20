import Utils from "../../../../../lib/Utils.js";

/**
 * Represents the island home object that acts as a fluid obstacle and rescues colliding cats.
 */
class Home
{
  /**
   * Initializes a Home island with default properties.
   */
  constructor()
  {
    this.id = null;
    this.class_name = "home";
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
      if (obj?.class_name === "cat")
      {
        const is_home = Utils.Is_Circle_Circle_Collision(this.x, this.y, this.r, obj.x, obj.y, obj.r);
        if (is_home)
        {
          objs[i] = null;
          canvas.score++;
          canvas.Render_Score();
        }
      }
    }
  }

  /**
   * Renders the island home image onto the object canvas.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const ctx = canvas.objs_ctx;
    ctx.drawImage(this.img, this.x - 70, this.y - 94);
  }
}

export default Home;
