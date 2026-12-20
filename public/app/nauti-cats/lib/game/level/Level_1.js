import Cat from "../obj/Cat.js";
import Home from "../obj/Home.js";
import Cannon from "../obj/Cannon.js";

/**
 * Defines object layout and initialization for Level 1.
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
   * Creates all game objects for Level 1 sized to the given Fluid_Canvas.
   *
   * @param {HTMLElement} canvas - Host Fluid_Canvas component instance.
   * @returns {Array<Cat|Home|Cannon>} Array of game objects for this level.
   */
  Init_Objs(canvas)
  {
    const objs = new Array(this.cat_count);

    for (let i = 0; i < this.cat_count; i++)
    {
      const cat = new Cat();
      cat.id = i;
      cat.x = Math.random() * canvas.objs_canvas_sw;
      cat.y = Math.random() * canvas.objs_canvas_sh;
      cat.img = canvas.cat_img;
      objs[i] = cat;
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

    return objs;
  }
}

export default Level_1;
