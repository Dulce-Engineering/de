/**
 * Generic data-driven level class for Nauti-Cats JSON levels that require no
 * custom scripted behavior beyond instantiating the objects declared in `this.config.objs`.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {string} class_name - Exact JavaScript class name (`"Level"`).
 * @property {string|null} id - Level identifier from JSON config.
 * @property {string} name - Human-readable level title from JSON config.
 * @property {string} description - Human-readable level description from JSON config.
 * @property {string} next_level_id - Identifier of the next level to load after completing this level.
 * @property {number} min_score - Minimum score required to progress to the next level.
 * @property {string} music - URL/path of the background music audio track for this level.
 * @property {string} intro_cutscene - Optional URL/path of the intro cutscene JSON file for this level.
 * @property {string} coord_space - Coordinate space for `objs` (`"normalized"` or `"pixels"`).
 * @property {Object|null} config - Loaded JSON level configuration object.
 */
class Level
{
  /**
   * Initializes a generic Level with the given game context.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.class_name = "Level";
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
   * Builds all game objects declared in `this.config.objs` using `ctx.Level_Loader`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @returns {Array<Object>} Array of instantiated game objects for this level.
   */
  Init_Objs(canvas)
  {
    const coord_space = this.config?.coord_space || this.coord_space;
    const objs = this.ctx.Level_Loader.Build_Objs(this.ctx, canvas, this.config?.objs, coord_space);

    return objs;
  }
}

export default Level;
