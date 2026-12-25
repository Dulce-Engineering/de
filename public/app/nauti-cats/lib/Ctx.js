import Utils from "../../../lib/Utils.js?v=1";
import Music_Player from "./Music_Player.js?v=1";
import Sfx_Player from "./Sfx_Player.js?v=1";
import Physics from "./game/Physics.js?v=1";
import Level_Loader from "./game/Level_Loader.js?v=1";
import Water from "./game/obj/Water.js?v=1";
import Cat from "./game/obj/Cat.js?v=1";
import Home from "./game/obj/Home.js?v=1";
import Rock from "./game/obj/Rock.js?v=1";
import Wall from "./game/obj/Wall.js?v=1";
import Jet from "./game/obj/Jet.js?v=1";
import Barrel from "./game/obj/Barrel.js?v=1";
import Boulder from "./game/obj/Boulder.js?v=1";
import Cannon from "./game/obj/Cannon.js?v=1";
import Clock from "./game/obj/Clock.js?v=1";
import Score from "./game/obj/Score.js?v=1";
import Level from "./game/level/Level.js?v=1";
import Level_1 from "./game/level/Level_1.js?v=1";
import Level_1a from "./game/level/Level_1a.js?v=1";

/**
 * Ctx is the dependency container and persisted-state manager for Nauti-Cats.
 * It holds class references for all shared utilities, fluid solvers, levels, and
 * game objects so level and game object modules require zero direct `import`
 * statements, and centralizes all `localStorage` persistence under a single JSON
 * object stored at key `"nauti-cats"`.
 *
 * @property {typeof Utils} Utils - Shared Dulce Engineering utility class.
 * @property {typeof Music_Player} Music_Player - Background music player managing looping per-level audio tracks.
 * @property {typeof Sfx_Player} Sfx_Player - Procedural Web Audio sound effects player.
 * @property {typeof Physics} Physics - Unified 2D fluid dynamics and rigid-body physics engine class.
 * @property {typeof Level_Loader} Level_Loader - Declarative JSON level loader class.
 * @property {typeof Water} Water - Water density renderer game object class.
 * @property {typeof Cat} Cat - Ballistic floating cat game object class.
 * @property {typeof Home} Home - Central island home game object class.
 * @property {typeof Rock} Rock - Static solid rock obstacle game object class.
 * @property {typeof Wall} Wall - Fixed thin rectangular wall obstacle game object class.
 * @property {typeof Jet} Jet - Directional fluid jet emitter game object class.
 * @property {typeof Barrel} Barrel - Light movable wooden barrel game object class.
 * @property {typeof Boulder} Boulder - Heavy movable sea boulder game object class.
 * @property {typeof Cannon} Cannon - Swiveling border cannon game object class.
 * @property {typeof Clock} Clock - In-game countdown clock game object class.
 * @property {typeof Score} Score - Animated score burst game object class.
 * @property {typeof Level} Level - Generic data-driven level class.
 * @property {typeof Level_1} Level_1 - Level 1 definition class.
 * @property {typeof Level_1a} Level_1a - Level 1a definition class.
 * @property {string} storage_key - `localStorage` key storing the serialized Nauti-Cats state object.
 * @property {Storage|null} custom_storage - Optional injected Storage implementation (primarily for testing).
 * @property {{ music_volume: number, sfx_volume: number, muted: boolean, current_level: string, played_cutscenes: Array<string> }} state - Latest loaded game state snapshot.
 */
class Ctx
{
  static STORAGE_KEY = "nauti-cats";
  static DEFAULT_MUSIC_VOLUME = 0.4;
  static DEFAULT_SFX_VOLUME = 0.7;
  static DEFAULT_LEVEL_ID = "level-1";

  static Utils = Utils;
  static Music_Player = Music_Player;
  static Sfx_Player = Sfx_Player;

  /**
   * Initializes the Nauti-Cats context with class references required by levels and
   * game objects, and loads any persisted game state from `localStorage`.
   *
   * @param {Object} [options] - Optional configuration.
   * @param {string} [options.storage_key="nauti-cats"] - `localStorage` key for persisted state.
   * @param {Storage} [options.storage] - Optional custom Storage object (defaults to `localStorage`).
   */
  constructor(options = {})
  {
    this.Utils = Utils;
    this.Music_Player = Music_Player;
    this.Sfx_Player = Sfx_Player;
    this.Physics = Physics;
    this.Level_Loader = Level_Loader;
    this.Water = Water;
    this.Cat = Cat;
    this.Home = Home;
    this.Rock = Rock;
    this.Wall = Wall;
    this.Jet = Jet;
    this.Barrel = Barrel;
    this.Boulder = Boulder;
    this.Cannon = Cannon;
    this.Clock = Clock;
    this.Score = Score;
    this.Level = Level;
    this.Level_1 = Level_1;
    this.Level_1a = Level_1a;

    this.storage_key = typeof options.storage_key === "string" && options.storage_key.trim().length > 0
      ? options.storage_key
      : Ctx.STORAGE_KEY;
    this.custom_storage = options.storage || null;
    this.state = this.Get_Default_State();
    this.Load_State();
  }

  /**
   * Returns the active Storage backend (`custom_storage` if provided, otherwise `localStorage`).
   *
   * @returns {Storage|null} Available Storage object, or `null` when unavailable.
   */
  Get_Storage()
  {
    let res = this.custom_storage;
    if (!res)
    {
      try
      {
        if (typeof localStorage !== "undefined" && localStorage !== null)
        {
          res = localStorage;
        }
      }
      catch (err)
      {
        res = null;
      }
    }

    return res;
  }

  /**
   * Clamps a numeric volume value into `[0, 1]`, falling back to `fallback` when non-finite.
   *
   * @param {*} value - Candidate volume value.
   * @param {number} fallback - Default value when `value` is not a finite number.
   * @returns {number} Clamped volume in `[0, 1]`.
   */
  static Clamp_Volume(value, fallback)
  {
    let res = fallback;
    if (typeof value === "number" && Number.isFinite(value))
    {
      res = value;
      if (res < 0)
      {
        res = 0;
      }
      else if (res > 1)
      {
        res = 1;
      }
    }

    return res;
  }

  /**
   * Creates a fresh copy of the default persisted game state.
   *
   * @returns {{ music_volume: number, sfx_volume: number, muted: boolean, current_level: string }} Default game state object.
   */
  Get_Default_State()
  {
    const res =
    {
      music_volume: Ctx.DEFAULT_MUSIC_VOLUME,
      sfx_volume: Ctx.DEFAULT_SFX_VOLUME,
      muted: false,
      current_level: Ctx.DEFAULT_LEVEL_ID,
      played_cutscenes: []
    };

    return res;
  }

  /**
   * Validates and normalizes a raw state object onto default values while preserving
   * any extra custom properties. Migrates legacy single `volume` field when present.
   *
   * @param {Object|null|undefined} raw - Raw parsed state object to sanitize.
   * @returns {{ music_volume: number, sfx_volume: number, muted: boolean, current_level: string, played_cutscenes: Array<string> }} Sanitized state object.
   */
  Sanitize_State(raw)
  {
    const defaults = this.Get_Default_State();
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const res = { ...defaults, ...src };
    delete res.volume;

    const legacy_vol = typeof src.volume === "number" && Number.isFinite(src.volume)
      ? src.volume
      : null;

    res.music_volume = Ctx.Clamp_Volume(
      src.music_volume !== undefined ? src.music_volume : legacy_vol,
      defaults.music_volume
    );
    res.sfx_volume = Ctx.Clamp_Volume(
      src.sfx_volume !== undefined ? src.sfx_volume : legacy_vol,
      defaults.sfx_volume
    );

    res.muted = typeof src.muted === "boolean" ? src.muted : defaults.muted;

    if (typeof src.current_level === "string" && src.current_level.trim().length > 0)
    {
      res.current_level = src.current_level.trim();
    }
    else
    {
      res.current_level = defaults.current_level;
    }

    const played = [];
    if (Array.isArray(src.played_cutscenes))
    {
      for (let i = 0; i < src.played_cutscenes.length; i++)
      {
        const entry = src.played_cutscenes[i];
        if (typeof entry === "string")
        {
          const trimmed = entry.trim();
          if (trimmed.length > 0 && !played.includes(trimmed))
          {
            played.push(trimmed);
          }
        }
      }
    }
    res.played_cutscenes = played;

    return res;
  }

  /**
   * Loads and sanitizes the persisted game state object from `localStorage`.
   * Falls back to defaults when storage is unavailable, empty, or malformed.
   *
   * @returns {{ volume: number, muted: boolean, current_level: string }} Shallow copy of loaded state.
   */
  Load_State()
  {
    const storage = this.Get_Storage();
    let loaded = this.state || this.Get_Default_State();

    if (storage)
    {
      try
      {
        const raw_str = storage.getItem(this.storage_key);
        if (typeof raw_str === "string" && raw_str.trim().length > 0)
        {
          const parsed = JSON.parse(raw_str);
          loaded = this.Sanitize_State(parsed);
        }
        else
        {
          loaded = this.Get_Default_State();
        }
      }
      catch (err)
      {
        loaded = this.Get_Default_State();
      }
    }
    else
    {
      loaded = this.Sanitize_State(loaded);
    }

    this.state = loaded;

    return { ...this.state };
  }

  /**
   * Merges an optional patch into the persisted game state and writes the complete
   * JSON object to `localStorage` under `this.storage_key`.
   *
   * @param {Object|null} [patch=null] - Partial state properties to update before saving.
   * @returns {{ volume: number, muted: boolean, current_level: string }} Shallow copy of saved state.
   */
  Save_State(patch = null)
  {
    const base = this.Load_State();
    const merged = patch && typeof patch === "object" && !Array.isArray(patch)
      ? { ...base, ...patch }
      : base;

    this.state = this.Sanitize_State(merged);

    const storage = this.Get_Storage();
    if (storage)
    {
      try
      {
        storage.setItem(this.storage_key, JSON.stringify(this.state));
      }
      catch (err)
      {
        // Ignore storage quota or access restrictions
      }
    }

    return { ...this.state };
  }

  /**
   * Retrieves the current persisted game state snapshot.
   *
   * @returns {{ volume: number, muted: boolean, current_level: string }} Current state snapshot.
   */
  Get_State()
  {
    const res = this.Load_State();

    return res;
  }

  /**
   * Returns the persisted music volume in `[0, 1]`.
   *
   * @returns {number} Persisted music volume level.
   */
  Get_Music_Volume()
  {
    const res = this.Get_State().music_volume;

    return res;
  }

  /**
   * Persists the music volume (clamped to `[0, 1]`) inside the `"nauti-cats"` state object.
   *
   * @param {number} volume - Desired music playback volume between `0` and `1`.
   * @returns {number} Resulting sanitized music volume value.
   */
  Set_Music_Volume(volume)
  {
    let res = this.Get_Music_Volume();
    if (typeof volume === "number" && Number.isFinite(volume))
    {
      const saved = this.Save_State({ music_volume: volume });
      res = saved.music_volume;
    }

    return res;
  }

  /**
   * Returns the persisted sound effects volume in `[0, 1]`.
   *
   * @returns {number} Persisted SFX volume level.
   */
  Get_Sfx_Volume()
  {
    const res = this.Get_State().sfx_volume;

    return res;
  }

  /**
   * Persists the sound effects volume (clamped to `[0, 1]`) inside the `"nauti-cats"` state object.
   *
   * @param {number} volume - Desired SFX volume between `0` and `1`.
   * @returns {number} Resulting sanitized SFX volume value.
   */
  Set_Sfx_Volume(volume)
  {
    let res = this.Get_Sfx_Volume();
    if (typeof volume === "number" && Number.isFinite(volume))
    {
      const saved = this.Save_State({ sfx_volume: volume });
      res = saved.sfx_volume;
    }

    return res;
  }

  /**
   * Returns the persisted audio mute flag.
   *
   * @returns {boolean} True when audio is muted.
   */
  Get_Muted()
  {
    const res = this.Get_State().muted;

    return res;
  }

  /**
   * Persists the audio mute flag inside the `"nauti-cats"` state object.
   *
   * @param {boolean} muted - True to mute, false to unmute.
   * @returns {boolean} Resulting mute flag.
   */
  Set_Muted(muted)
  {
    const saved = this.Save_State({ muted: Boolean(muted) });
    const res = saved.muted;

    return res;
  }

  /**
   * Returns the player's persisted current level identifier (e.g. `"level-1"`).
   *
   * @returns {string} Current level ID.
   */
  Get_Current_Level()
  {
    const res = this.Get_State().current_level;

    return res;
  }

  /**
   * Persists the player's current level identifier inside the `"nauti-cats"` state object.
   *
   * @param {string} level_id - Non-empty level identifier (e.g. `"level-2"`).
   * @returns {string} Resulting stored level identifier.
   */
  Set_Current_Level(level_id)
  {
    let res = this.Get_Current_Level();
    if (typeof level_id === "string" && level_id.trim().length > 0)
    {
      const saved = this.Save_State({ current_level: level_id.trim() });
      res = saved.current_level;
    }

    return res;
  }

  /**
   * Resets the player's persisted current level back to the default first level (`Ctx.DEFAULT_LEVEL_ID`).
   *
   * @returns {string} Resulting stored level identifier.
   */
  Reset_Current_Level()
  {
    const saved = this.Save_State({ current_level: Ctx.DEFAULT_LEVEL_ID });
    const res = saved.current_level;

    return res;
  }

  /**
   * Resolves the player's persisted current level identifier into a JSON level URL.
   *
   * @returns {string} Level JSON URL (e.g. `"db/level/level-1.json?v=1"`).
   */
  Get_Current_Level_Url()
  {
    const level_id = this.Get_Current_Level();
    const is_path = level_id.includes("/") || /\.json(\?.*)?$/i.test(level_id);
    const res = is_path ? level_id : `db/level/${level_id}.json?v=1`;

    return res;
  }

  /**
   * Returns a copy of the list of cutscene identifiers/paths already played by the player.
   *
   * @returns {Array<string>} Played cutscene identifiers.
   */
  Get_Played_Cutscenes()
  {
    const res = [...this.Get_State().played_cutscenes];

    return res;
  }

  /**
   * Returns true if the given cutscene identifier/path has already been played.
   *
   * @param {string} cutscene_id - Cutscene path or identifier (e.g. `"db/story/level-1-intro.json"`).
   * @returns {boolean} True when already played.
   */
  Has_Played_Cutscene(cutscene_id)
  {
    let res = false;
    if (typeof cutscene_id === "string" && cutscene_id.trim().length > 0)
    {
      res = this.Get_State().played_cutscenes.includes(cutscene_id.trim());
    }

    return res;
  }

  /**
   * Records a cutscene identifier/path as played inside the `"nauti-cats"` state object.
   *
   * @param {string} cutscene_id - Cutscene path or identifier to mark played.
   * @returns {Array<string>} Updated played cutscene list.
   */
  Mark_Cutscene_Played(cutscene_id)
  {
    let res = this.Get_Played_Cutscenes();
    if (typeof cutscene_id === "string" && cutscene_id.trim().length > 0)
    {
      const key = cutscene_id.trim();
      if (!res.includes(key))
      {
        res.push(key);
        const saved = this.Save_State({ played_cutscenes: res });
        res = [...saved.played_cutscenes];
      }
    }

    return res;
  }
}

export default Ctx;
