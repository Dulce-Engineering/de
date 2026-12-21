/**
 * Defines object layout and initialization for Level 1a of Nauti-Cats,
 * spawning the water surface, the central island home, static rock and wall
 * obstacles, directional fluid jets, light movable barrel and heavy movable
 * boulder test bodies, the lower-border cannon, the in-game countdown clock,
 * and the animated score burst.
 *
 * @property {Object} ctx - Game context containing class references.
 * @property {number} cat_count - Default cat count configuration.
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
    this.cat_count = 100;
  }

  /**
   * Creates all game objects for Level 1a sized to the given `Fluid_Canvas`.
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

    const home_obj = new this.ctx.Home(this.ctx);
    home_obj.id = objs.length;
    home_obj.x = canvas.objs_canvas_sw / 2;
    home_obj.y = canvas.objs_canvas_sh / 2;
    home_obj.img = canvas.home_img;
    objs.push(home_obj);

    const rock_1 = new this.ctx.Rock(this.ctx);
    rock_1.id = objs.length;
    rock_1.x = canvas.objs_canvas_sw * 0.28;
    rock_1.y = canvas.objs_canvas_sh * 0.66;
    rock_1.r = 52;
    rock_1.angle = 0.4;
    objs.push(rock_1);

    const rock_2 = new this.ctx.Rock(this.ctx);
    rock_2.id = objs.length;
    rock_2.x = canvas.objs_canvas_sw * 0.73;
    rock_2.y = canvas.objs_canvas_sh * 0.58;
    rock_2.r = 44;
    rock_2.angle = 2.1;
    objs.push(rock_2);

    const wall_1 = new this.ctx.Wall(this.ctx);
    wall_1.id = objs.length;
    wall_1.Set_Endpoints(
      canvas.objs_canvas_sw * 0.22,
      canvas.objs_canvas_sh * 0.40,
      canvas.objs_canvas_sw * 0.42,
      canvas.objs_canvas_sh * 0.20
    );
    objs.push(wall_1);

    const wall_2 = new this.ctx.Wall(this.ctx);
    wall_2.id = objs.length;
    wall_2.Set_Endpoints(
      canvas.objs_canvas_sw * 0.78,
      canvas.objs_canvas_sh * 0.38,
      canvas.objs_canvas_sw * 0.58,
      canvas.objs_canvas_sh * 0.20
    );
    objs.push(wall_2);

    const jet_1 = new this.ctx.Jet(this.ctx);
    jet_1.id = objs.length;
    jet_1.x = canvas.objs_canvas_sw * 0.12;
    jet_1.y = canvas.objs_canvas_sh * 0.48;
    jet_1.angle = -0.35;
    jet_1.strength = 0.1;
    objs.push(jet_1);

    const jet_2 = new this.ctx.Jet(this.ctx);
    jet_2.id = objs.length;
    jet_2.x = canvas.objs_canvas_sw * 0.86;
    jet_2.y = canvas.objs_canvas_sh * 0.28;
    jet_2.angle = 2.55;
    jet_2.strength = 0.1;
    objs.push(jet_2);

    const barrel_1 = new this.ctx.Barrel(this.ctx);
    barrel_1.id = objs.length;
    barrel_1.x = canvas.objs_canvas_sw * 0.42;
    barrel_1.y = canvas.objs_canvas_sh * 0.74;
    barrel_1.angle = 0.3;
    objs.push(barrel_1);

    const boulder_1 = new this.ctx.Boulder(this.ctx);
    boulder_1.id = objs.length;
    boulder_1.x = canvas.objs_canvas_sw * 0.58;
    boulder_1.y = canvas.objs_canvas_sh * 0.72;
    boulder_1.angle = 1.1;
    objs.push(boulder_1);

    const cannon_obj = new this.ctx.Cannon(this.ctx);
    cannon_obj.id = objs.length;
    cannon_obj.x = canvas.objs_canvas_sw / 2;
    cannon_obj.y = canvas.objs_canvas_sh;
    objs.push(cannon_obj);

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

export default Level_1a;
