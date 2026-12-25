/**
 * Defines object layout and initialization for Level 1a of Nauti-Cats.
 * When loaded from JSON (`db/level/level-1.json`) via `Level_Loader`, builds all
 * objects directly from `this.config.objs`.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {string} class_name - Exact JavaScript class name (`"Level_1a"`).
 * @property {string|null} id - Level identifier from JSON config.
 * @property {string} name - Human-readable level title from JSON config.
 * @property {string} description - Human-readable level description from JSON config.
 * @property {string} next_level_id - Identifier of the next level to load after completing this level.
 * @property {number} min_score - Minimum score required to progress to the next level.
 * @property {string} music - URL/path of the background music audio track for this level.
 * @property {string} intro_cutscene - Optional URL/path of the intro cutscene JSON file for this level.
 * @property {string} coord_space - Coordinate space for `objs` (`"normalized"` or `"pixels"`).
 * @property {Object|null} config - Optional loaded JSON level configuration.
 */
class Level_1a
{
  /**
   * Initializes Level 1a configuration with the given game context.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.class_name = "Level_1a";
    this.id = null;
    this.name = "";
    this.description = "";
    this.next_level_id = "";
    this.min_score = 0;
    this.music = "";
    this.intro_cutscene = "";
    this.coord_space = "normalized";
    this.config = null;
  }

  /**
   * Creates all game objects declared in `this.config.objs` sized to the given `Fluid_Canvas`.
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
    }

    return objs;
  }
}

export default Level_1a;
