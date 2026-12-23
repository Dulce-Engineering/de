/**
 * Represents the water surface game object responsible for rendering the fluid
 * simulation's scalar density field (`canvas.physics`) onto `canvas.canvas_ctx`.
 *
 * @property {Object} ctx - Game context containing class references (e.g. `Utils`).
 * @property {number|string|null} id - Unique object identifier within the level.
 * @property {string} class_name - Exact JavaScript class name (`"Water"`).
 * @property {HTMLCanvasElement|null} buffer - Offscreen scratch canvas used to allocate `ImageData`.
 * @property {ImageData|null} buffer_data - Reusable RGBA pixel buffer matching the fluid grid dimensions.
 * @property {boolean} clamp_data - True if `ImageData` values require manual clamping.
 */
class Water
{
  /**
   * Initializes a Water renderer with the given game context and default properties.
   *
   * @param {Object} ctx - Game context containing class references.
   */
  constructor(ctx)
  {
    this.ctx = ctx;
    this.id = null;
    this.class_name = "Water";
    this.buffer = null;
    this.buffer_data = null;
    this.clamp_data = false;
  }

  /**
   * Reports this water object's inspectable attributes, values, and descriptions for editor display.
   *
   * @returns {Array<{ key: string, value: *, type: string, readonly?: boolean, description: string }>} Attribute descriptors.
   */
  Get_Attrs()
  {
    const attrs =
    [
      { key: "id", value: this.id, type: "number", readonly: true, description: "Unique object identifier within the level." },
      { key: "class_name", value: this.class_name, type: "string", readonly: true, description: "Exact JavaScript class name used by Level_Loader." }
    ];

    return attrs;
  }

  /**
   * Maps a scalar fluid density value to an interpolated RGB color on a cyclic nautical palette.
   *
   * @param {number} value - Scaled fluid density value.
   * @returns {{ r: number, g: number, b: number }} Interpolated RGB color object.
   */
  To_Colour(value)
  {
    const colours =
    [
      { x: 0,   colour: { r: 173, g: 205, b: 212 } },
      { x: 50,  colour: { r: 10,  g: 56,  b: 89  } }, // dark blue
      { x: 100, colour: { r: 236, g: 235, b: 238 } }, // almost white
      { x: 150, colour: { r: 134, g: 155, b: 183 } }, // light blue
      { x: 200, colour: { r: 124, g: 132, b: 108 } }, // grey
      { x: 250, colour: { r: 135, g: 185, b: 76  } }, // green
      { x: 300, colour: { r: 173, g: 205, b: 212 } }
    ];
    const v = this.ctx.Utils.Wrap_To_Range(value, 0, 300);
    const res = this.ctx.Utils.Interpolate_Colour(v, colours);

    return res;
  }

  /**
   * Resets cached pixel buffers so they are cleanly allocated for the active fluid field.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   */
  Init(canvas)
  {
    this.buffer = null;
    this.buffer_data = null;
    this.clamp_data = false;
  }

  /**
   * Allocates or resizes the offscreen RGBA `ImageData` buffer to match the fluid grid dimensions.
   *
   * @param {number} width - Fluid grid width in cells.
   * @param {number} height - Fluid grid height in cells.
   * @returns {ImageData|null} Prepared `ImageData` buffer, or `null` if unavailable.
   */
  Prepare_Buffer(width, height)
  {
    if (!this.buffer || this.buffer.width !== width || this.buffer.height !== height)
    {
      this.buffer = document.createElement("canvas");
      this.buffer.width = width;
      this.buffer.height = height;
      const context = this.buffer.getContext("2d");

      try
      {
        this.buffer_data = context.createImageData(width, height);
      }
      catch (e)
      {
        this.buffer_data = null;
      }

      if (this.buffer_data)
      {
        const max = width * height * 4;
        for (let i = 3; i < max; i += 4)
        {
          this.buffer_data.data[i] = 255;
        }
        this.buffer_data.data[0] = 256;
        if (this.buffer_data.data[0] > 255)
        {
          this.clamp_data = true;
        }
        this.buffer_data.data[0] = 0;
      }
    }

    return this.buffer_data;
  }

  /**
   * Per-frame update hook (fluid stepping itself is owned by `Fluid_Canvas`).
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Update(canvas, timestamp)
  {
  }

  /**
   * Renders the fluid field's scalar density grid from `canvas.physics` onto
   * `canvas.canvas_ctx` using `Water.To_Colour()`.
   *
   * @param {HTMLElement} canvas - Host `Fluid_Canvas` component instance.
   * @param {DOMHighResTimeStamp} timestamp - Frame timestamp supplied by `requestAnimationFrame`.
   */
  Render(canvas, timestamp)
  {
    const physics = canvas.physics;
    const ctx = canvas.canvas_ctx;

    if (physics && ctx && physics.grid_width > 0 && physics.grid_height > 0)
    {
      const width = physics.grid_width;
      const height = physics.grid_height;
      this.Prepare_Buffer(width, height);

      if (this.buffer_data)
      {
        const data = this.buffer_data.data;
        for (let x = 0; x < width; x++)
        {
          for (let y = 0; y < height; y++)
          {
            const d = (physics.Get_Density(x, y) * 255) / 5;
            const colour = this.To_Colour(d);
            const pixel_idx = 4 * (y * width + x);

            data[pixel_idx] = colour.r;
            data[pixel_idx + 1] = colour.g;
            data[pixel_idx + 2] = colour.b;
          }
        }
        ctx.putImageData(this.buffer_data, 0, 0);
      }
      else
      {
        for (let x = 0; x < width; x++)
        {
          for (let y = 0; y < height; y++)
          {
            const d = physics.Get_Density(x, y) / 5;
            ctx.setFillColor(0, d, 0, 1);
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
  }
}

export default Water;
