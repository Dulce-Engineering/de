/**
 * Defines object layout and procedural cat-spawning behavior for Level 1 of Nauti-Cats.
 * When loaded from JSON via `Level_Loader`, builds base objects from `this.config.objs`
 * and spawns `this.cat_count` randomly scattered `Cat` objects right after `Water`.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {string} class_name - Exact JavaScript class name (`"Level_1"`).
 * @property {string|null} id - Level identifier from JSON config.
 * @property {string} name - Human-readable level title from JSON config.
 * @property {string} description - Human-readable level description from JSON config.
 * @property {string} next_level_id - Identifier of the next level to load after completing this level.
 * @property {number} min_score - Minimum score required to progress to the next level.
 * @property {string} music - URL/path of the background music audio track for this level.
 * @property {string} intro_cutscene - Optional URL/path of the intro cutscene JSON file for this level.
 * @property {string} coord_space - Coordinate space for `objs` (`"normalized"` or `"pixels"`).
 * @property {Object|null} config - Optional loaded JSON level configuration.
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
    this.class_name = "Level_1";
    this.id = null;
    this.name = "";
    this.description = "";
    this.next_level_id = "";
    this.min_score = 0;
    this.music = "";
    this.intro_cutscene = "";
    this.coord_space = "normalized";
    this.config = null;
    this.cat_count = 100;
  }

  /**
   * Creates `this.cat_count` randomly positioned `Cat` objects across `canvas`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @returns {Array<Object>} Newly created `Cat` objects.
   */
  Spawn_Cats(canvas)
  {
    const cats = [];
    for (let i = 0; i < this.cat_count; i++)
    {
      const cat = new this.ctx.Cat(this.ctx);
      cat.x = Math.random() * canvas.objs_canvas_sw;
      cat.y = Math.random() * canvas.objs_canvas_sh;
      cat.img = canvas.cat_img;
      cats.push(cat);
    }

    return cats;
  }

  /**
   * Creates all game objects for Level 1 sized to the given `Fluid_Canvas`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @returns {Array<Object>} Array of initialized game object instances for this level.
   */
  Init_Objs(canvas)
  {
    let objs = [];

    if (Array.isArray(this.config?.objs))
    {
      const coord_space = this.config.coord_space || "normalized";
      objs = this.ctx.Level_Loader.Build_Objs(this.ctx, canvas, this.config.objs, coord_space);
      const cats = this.Spawn_Cats(canvas);
      const water_idx = objs.findIndex(obj => obj?.class_name === "Water");
      const insert_at = water_idx >= 0 ? water_idx + 1 : 0;
      objs.splice(insert_at, 0, ...cats);

      for (let i = 0; i < objs.length; i++)
      {
        objs[i].id = i;
      }
    }
    else
    {
      const water_obj = new this.ctx.Water(this.ctx);
      water_obj.id = objs.length;
      objs.push(water_obj);

      const cats = this.Spawn_Cats(canvas);
      for (let i = 0; i < cats.length; i++)
      {
        cats[i].id = objs.length;
        objs.push(cats[i]);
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
    }

    return objs;
  }
}

export default Level_1;
