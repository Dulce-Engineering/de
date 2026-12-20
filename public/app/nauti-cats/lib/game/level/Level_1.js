/**
 * Defines object layout and initialization for Level 1 of Nauti-Cats,
 * spawning the water surface, floating cats, the central island home,
 * the in-game countdown clock, and the animated score burst.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number} cat_count - Number of floating `Cat` objects spawned at the start of the level.
 */
class Level_1
{
  /**
   * Initializes Level 1 configuration with the given game context.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.cat_count = 100;
  }

  /**
   * Creates all game objects for Level 1 sized to the given `Fluid_Canvas`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @returns {Array<Object>} Array of initialized game object instances for this level.
   */
  Init_Objs(canvas)
  {
    const objs = [];

    const water_obj = new this.ctx.Water(this.ctx);
    water_obj.id = objs.length;
    objs.push(water_obj);

    for (let i = 0; i < this.cat_count; i++)
    {
      const cat = new this.ctx.Cat(this.ctx);
      cat.id = objs.length;
      cat.x = Math.random() * canvas.objs_canvas_sw;
      cat.y = Math.random() * canvas.objs_canvas_sh;
      cat.img = canvas.cat_img;
      objs.push(cat);
    }

    const home_obj = new this.ctx.Home(this.ctx);
    home_obj.id = objs.length;
    home_obj.x = canvas.objs_canvas_sw / 2;
    home_obj.y = canvas.objs_canvas_sh / 2;
    home_obj.img = canvas.home_img;
    objs.push(home_obj);

    const clock_obj = new this.ctx.Clock(this.ctx);
    clock_obj.id = objs.length;
    clock_obj.r = canvas.objs_canvas_sw * 0.05;
    clock_obj.inner_r = clock_obj.r * 0.8;
    clock_obj.x = canvas.objs_canvas_sw - clock_obj.r - 15;
    clock_obj.y = clock_obj.r + 15;
    objs.push(clock_obj);

    const score_obj = new this.ctx.Score(this.ctx);
    score_obj.id = objs.length;
    score_obj.x = canvas.objs_canvas_sw / 2;
    score_obj.y = canvas.objs_canvas_sh / 2 + 64;
    objs.push(score_obj);

    return objs;
  }
}

export default Level_1;
