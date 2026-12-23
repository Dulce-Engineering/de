import Utils from "../../../lib/Utils.js?v=1";
import Music_Player from "./Music_Player.js?v=1";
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
 * Ctx is the dependency container for Nauti-Cats holding class references for all
 * shared utilities, fluid solvers, levels, and game objects so level and game object
 * modules require zero direct `import` statements.
 *
 * @property {typeof Utils} Utils - Shared Dulce Engineering utility class.
 * @property {typeof Music_Player} Music_Player - Background music player managing looping per-level audio tracks.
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
 */
class Ctx
{
  static Utils = Utils;
  static Music_Player = Music_Player;

  /**
   * Initializes the Nauti-Cats context with class references required by levels and game objects.
   */
  constructor()
  {
    this.Utils = Utils;
    this.Music_Player = Music_Player;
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
  }
}

export default Ctx;
