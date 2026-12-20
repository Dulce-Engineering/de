import Water from "../obj/Water.js";
import Cat from "../obj/Cat.js";
import Home from "../obj/Home.js";
import Cannon from "../obj/Cannon.js";
import Clock from "../obj/Clock.js";
import Score from "../obj/Score.js";

/**
 * Defines object layout and initialization for Level 1 of Nauti-Cats,
 * spawning the water surface, floating cats, the central island home,
 * the lower-border cannon, the in-game countdown clock, and the animated score burst.
 *
 * @property {number} cat_count - Number of floating `Cat` objects spawned at the start of the level.
 */
class Level_1
{
  /**
   * Initializes Level 1 configuration with default properties.
   */
  constructor()
  {
    this.cat_count = 100;
  }

  /**
   * Creates all game objects for Level 1 sized to the given `Fluid_Canvas`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @returns {Array<Water|Cat|Home|Cannon|Clock|Score>} Array of initialized game object instances for this level.
   */
  Init_Objs(canvas)
  {
    const objs = [];

    const water_obj = new Water();
    water_obj.id = objs.length;
    objs.push(water_obj);

    for (let i = 0; i < this.cat_count; i++)
    {
      const cat = new Cat();
      cat.id = objs.length;
      cat.x = Math.random() * canvas.objs_canvas_sw;
      cat.y = Math.random() * canvas.objs_canvas_sh;
      cat.img = canvas.cat_img;
      objs.push(cat);
    }

    const home_obj = new Home();
    home_obj.id = objs.length;
    home_obj.x = canvas.objs_canvas_sw / 2;
    home_obj.y = canvas.objs_canvas_sh / 2;
    home_obj.img = canvas.home_img;
    objs.push(home_obj);

    const cannon_obj = new Cannon();
    cannon_obj.id = objs.length;
    cannon_obj.x = canvas.objs_canvas_sw / 2;
    cannon_obj.y = canvas.objs_canvas_sh;
    objs.push(cannon_obj);

    const clock_obj = new Clock();
    clock_obj.id = objs.length;
    clock_obj.r = canvas.objs_canvas_sw * 0.05;
    clock_obj.inner_r = clock_obj.r * 0.8;
    clock_obj.x = canvas.objs_canvas_sw - clock_obj.r - 15;
    clock_obj.y = clock_obj.r + 15;
    objs.push(clock_obj);

    const score_obj = new Score();
    score_obj.id = objs.length;
    score_obj.x = canvas.objs_canvas_sw / 2;
    score_obj.y = canvas.objs_canvas_sh / 2 + 64;
    objs.push(score_obj);

    return objs;
  }
}

export default Level_1;
