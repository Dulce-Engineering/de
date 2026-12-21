/**
 * Loads declarative JSON level definitions and instantiates their paired level
 * class and game objects directly from `ctx` using exact JavaScript class names
 * (requiring no separate type-mapping table).
 *
 * @property {Object} ctx - Game context containing class references for levels and game objects.
 */
class Level_Loader
{
  /**
   * Initializes the Level_Loader with the shared game context.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
  }

  /**
   * Resolves a coordinate value into `objs_canvas` pixels according to `coord_space`.
   *
   * @param {number} value - Coordinate value from level config.
   * @param {number} size - Canvas dimension (`objs_canvas_sw` or `objs_canvas_sh`).
   * @param {string} [coord_space="normalized"] - Either `"normalized"` (`0..1` fraction) or `"pixels"`.
   * @returns {number} Coordinate in `objs_canvas` pixels.
   */
  static Resolve_Coord(value, size, coord_space = "normalized")
  {
    let res = value;
    if (coord_space !== "pixels")
    {
      res = value * size;
    }

    return res;
  }

  /**
   * Instantiates and configures a single game object directly from `ctx[def.class_name]`.
   *
   * @param {Object} ctx - Game context containing class references.
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {Object} def - Declarative object definition containing `class_name` and properties.
   * @param {number} index - Positional index used as default `obj.id` when `def.id` is omitted.
   * @param {string} [coord_space="normalized"] - Coordinate mode (`"normalized"` or `"pixels"`).
   * @returns {Object} Instantiated and hydrated game object.
   */
  static Create_Obj(ctx, canvas, def, index, coord_space = "normalized")
  {
    if (!def || typeof def.class_name !== "string")
    {
      throw new Error("Level object definition must include a string class_name");
    }

    const Obj_Class = ctx[def.class_name];
    if (typeof Obj_Class !== "function")
    {
      throw new Error(`Unknown game object class_name: "${def.class_name}"`);
    }

    const obj = new Obj_Class(ctx);
    const sw = typeof canvas?.objs_canvas_sw === "number" ? canvas.objs_canvas_sw : 1000;
    const sh = typeof canvas?.objs_canvas_sh === "number" ? canvas.objs_canvas_sh : 1000;

    obj.id = def.id !== undefined ? def.id : index;

    const has_endpoints =
      typeof obj.Set_Endpoints === "function" &&
      typeof def.x1 === "number" &&
      typeof def.y1 === "number" &&
      typeof def.x2 === "number" &&
      typeof def.y2 === "number";

    const skip_keys = new Set(["class_name", "id", "x", "y", "x1", "y1", "x2", "y2"]);

    for (const [key, value] of Object.entries(def))
    {
      if (!skip_keys.has(key))
      {
        if (key === "img" && typeof value === "string" && canvas && value in canvas)
        {
          obj.img = canvas[value];
        }
        else
        {
          obj[key] = value;
        }
      }
    }

    if (has_endpoints)
    {
      obj.Set_Endpoints(
        Level_Loader.Resolve_Coord(def.x1, sw, coord_space),
        Level_Loader.Resolve_Coord(def.y1, sh, coord_space),
        Level_Loader.Resolve_Coord(def.x2, sw, coord_space),
        Level_Loader.Resolve_Coord(def.y2, sh, coord_space)
      );
    }
    else
    {
      if (typeof def.x === "number")
      {
        obj.x = Level_Loader.Resolve_Coord(def.x, sw, coord_space);
      }
      if (typeof def.y === "number")
      {
        obj.y = Level_Loader.Resolve_Coord(def.y, sh, coord_space);
      }
    }

    return obj;
  }

  /**
   * Instantiates all game objects defined in a JSON `objs` array.
   *
   * @param {Object} ctx - Game context containing class references.
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {Array<Object>} obj_defs - Array of declarative object definitions.
   * @param {string} [coord_space="normalized"] - Coordinate mode (`"normalized"` or `"pixels"`).
   * @returns {Array<Object>} Array of instantiated game objects.
   */
  static Build_Objs(ctx, canvas, obj_defs, coord_space = "normalized")
  {
    const objs = [];
    if (Array.isArray(obj_defs))
    {
      for (let i = 0; i < obj_defs.length; i++)
      {
        objs.push(Level_Loader.Create_Obj(ctx, canvas, obj_defs[i], i, coord_space));
      }
    }

    return objs;
  }

  /**
   * Instance convenience wrapper around `Level_Loader.Build_Objs()`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {Array<Object>} obj_defs - Array of declarative object definitions.
   * @param {string} [coord_space="normalized"] - Coordinate mode (`"normalized"` or `"pixels"`).
   * @returns {Array<Object>} Array of instantiated game objects.
   */
  Build_Objs(canvas, obj_defs, coord_space = "normalized")
  {
    const objs = Level_Loader.Build_Objs(this.ctx, canvas, obj_defs, coord_space);

    return objs;
  }

  /**
   * Instantiates the level class declared by `config.class_name` directly from `this.ctx`
   * and attaches `config` plus top-level metadata fields to the level instance.
   *
   * @param {Object} config - Parsed JSON level configuration object.
   * @returns {Object} Instantiated level object ready for `Init_Objs(canvas)`.
   */
  Create_Level(config)
  {
    if (!config || typeof config.class_name !== "string")
    {
      throw new Error("Level config must include a string class_name");
    }

    const Level_Class = this.ctx[config.class_name];
    if (typeof Level_Class !== "function")
    {
      throw new Error(`Unknown level class_name: "${config.class_name}"`);
    }

    const level = new Level_Class(this.ctx);
    level.config = config;

    for (const [key, value] of Object.entries(config))
    {
      if (key !== "class_name" && key !== "objs" && key in level)
      {
        level[key] = value;
      }
    }

    return level;
  }

  /**
   * Fetches a JSON level configuration from `url` and instantiates its paired level class.
   *
   * @param {string} url - URL of the JSON level file.
   * @returns {Promise<Object>} Promise resolving to the instantiated level object.
   */
  async Load_Url(url)
  {
    const response = await fetch(url);
    if (!response.ok)
    {
      throw new Error(`Failed to load level "${url}": HTTP ${response.status}`);
    }

    const config = await response.json();
    const level = this.Create_Level(config);

    return level;
  }

  /**
   * Reads a JSON level `File` or `Blob`, parses its configuration, and instantiates
   * the paired level class declared by `config.class_name`.
   *
   * @param {File|Blob} file - JSON level file to read.
   * @returns {Promise<Object>} Promise resolving to the instantiated level object.
   */
  async Load_File(file)
  {
    if (!file || typeof file.text !== "function")
    {
      throw new Error("A valid File or Blob is required to load a level");
    }

    const text = await file.text();
    const config = JSON.parse(text);
    const level = this.Create_Level(config);

    return level;
  }
}

export default Level_Loader;
