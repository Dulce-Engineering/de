import Utils from "../../lib/Utils.js";

/**
 * DeAnimFireworks is a transparent, non-blocking canvas overlay Web Component
 * that renders celebratory multi-style fireworks (chrysanthemum, ring, willow,
 * starburst, and peony) over a page or container.
 *
 * @customElement de-anim-fireworks
 * @attribute {number} [duration=5000] - Launch duration in milliseconds (`0` runs continuously until `Stop()` or `Fade_Out()`).
 * @attribute {string} [intensity="medium"] - Launch frequency & richness preset (`"low"`, `"medium"`, `"high"`, or positive multiplier).
 * @attribute {number} [launch-interval] - Optional explicit interval in milliseconds between automatic rocket launches.
 * @attribute {number} [max-particles=450] - Maximum number of simultaneously active spark particles.
 * @attribute {string} [colors] - Optional comma-separated list of CSS color strings for bursts.
 * @attribute {string} [sound] - Presence enables subtle built-in Web Audio launch/burst sound effects.
 * @attribute {number} [sound-volume=0.3] - Sound effect volume in `[0, 1]`.
 * @attribute {string} [auto-start] - Presence (not `"false"`) starts the fireworks show automatically on connect.
 * @attribute {string} [contained] - Presence positions the overlay `absolute` inside its parent instead of `fixed` over the viewport.
 * @property {boolean} active - True while fireworks are launching or particles are still animating.
 * @property {boolean} launching - True while new rockets are being scheduled.
 * @property {number} duration_ms - Configured launch duration in milliseconds (`0` = infinite).
 * @property {string|number} intensity_val - Configured intensity preset or numeric multiplier.
 * @property {number|null} launch_interval_ms - Optional explicit launch interval override in milliseconds.
 * @property {number} max_particles - Active particle cap for smooth frame rates.
 * @property {Array<string>} palette - Active color palette used for rockets and sparks.
 * @property {boolean} sound_enabled - True when built-in or custom firework audio is enabled.
 * @property {number} sound_volume - Audio volume in `[0, 1]`.
 * @property {Function|null} sound_fn - Optional custom sound hook `(type, detail) => void` overriding built-in synth.
 * @property {HTMLCanvasElement|null} canvas_elem - Internal drawing canvas (`cid="canvas_elem"`).
 * @fires CustomEvent#start - Dispatched when `Start()` begins (`detail: { duration, intensity }`).
 * @fires CustomEvent#burst - Dispatched when a firework detonates (`detail: { x, y, color, style, count }`).
 * @fires CustomEvent#complete - Dispatched when a timed show finishes and all particles fade out (`detail: { bursts }`).
 * @fires CustomEvent#stop - Dispatched when halted early via `Stop()` (`detail: { bursts }`).
 */
class DeAnimFireworks extends HTMLElement
{
  static tname = "de-anim-fireworks";
  static DEFAULT_DURATION_MS = 5000;
  static DEFAULT_INTENSITY = "medium";
  static DEFAULT_MAX_PARTICLES = 450;
  static DEFAULT_VOLUME = 0.3;
  static MAX_DPR = 2;
  static MAX_DT_SEC = 0.05;
  static GRAVITY_PX = 240;

  static DEFAULT_COLORS =
  [
    "#ff3b5c",
    "#ffb703",
    "#00b4d8",
    "#06d6a0",
    "#b5179e",
    "#fb8500",
    "#3a86ff",
    "#ff4d94"
  ];

  static BURST_STYLES =
  [
    "chrysanthemum",
    "ring",
    "willow",
    "starburst",
    "peony"
  ];

  static INTENSITY_PRESETS =
  {
    low:
    {
      interval_ms: 820,
      salvo: 2,
      particle_scale: 0.75
    },
    medium:
    {
      interval_ms: 520,
      salvo: 3,
      particle_scale: 1.0
    },
    high:
    {
      interval_ms: 340,
      salvo: 4,
      particle_scale: 1.25
    }
  };

  /**
   * Lists observed HTML attributes that trigger `attributeChangedCallback`.
   *
   * @returns {Array<string>} Observed attribute names.
   */
  static get observedAttributes()
  {
    return [
      "duration",
      "intensity",
      "launch-interval",
      "max-particles",
      "colors",
      "sound",
      "sound-volume",
      "contained"
    ];
  }

  /**
   * Clamps a numeric value into `[min_val, max_val]`.
   *
   * @param {number} value - Input numeric value.
   * @param {number} min_val - Lower bound.
   * @param {number} max_val - Upper bound.
   * @returns {number} Clamped numeric value.
   */
  static Clamp(value, min_val, max_val)
  {
    let res = value;
    if (res < min_val)
    {
      res = min_val;
    }
    else if (res > max_val)
    {
      res = max_val;
    }

    return res;
  }

  /**
   * Generates a random floating-point number in `[min_val, max_val)`.
   *
   * @param {number} min_val - Inclusive lower bound.
   * @param {number} max_val - Exclusive upper bound.
   * @param {Function} [rand_fn=Math.random] - Random source returning `[0, 1)`.
   * @returns {number} Random number in range.
   */
  static Rand_Range(min_val, max_val, rand_fn = Math.random)
  {
    const res = min_val + rand_fn() * (max_val - min_val);

    return res;
  }

  /**
   * Initializes the DeAnimFireworks custom element and binds `On_` handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.active = false;
    this.launching = false;

    this.duration_ms = DeAnimFireworks.DEFAULT_DURATION_MS;
    this.intensity_val = DeAnimFireworks.DEFAULT_INTENSITY;
    this.launch_interval_ms = null;
    this.max_particles = DeAnimFireworks.DEFAULT_MAX_PARTICLES;
    this.palette = [...DeAnimFireworks.DEFAULT_COLORS];

    this.sound_enabled = false;
    this.sound_volume = DeAnimFireworks.DEFAULT_VOLUME;
    this.sound_fn = null;
    this.audio_ctx = null;
    this.noise_buf = null;
    this.create_audio_ctx = null;
    this.rand_fn = () => Math.random();

    this.canvas_elem = null;
    this.ctx2d = null;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.rockets = [];
    this.particles = [];
    this.flashes = [];
    this.burst_count = 0;

    this.raf_id = null;
    this.last_frame_ms = null;
    this.show_elapsed_ms = 0;
    this.active_duration_ms = 0;
    this.next_launch_ms = 0;
    this.active_preset = DeAnimFireworks.INTENSITY_PRESETS.medium;
    this.resolve_show = null;
    this.resize_observer = null;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Synchronizes attributes, renders the internal canvas, binds resize tracking,
   * and starts automatically if `auto-start` is set.
   */
  connectedCallback()
  {
    if (!this.rendered)
    {
      this.Sync_Attributes();
      this.Render();
    }

    this.Attach_Resize_Listeners();

    if (!this.active)
    {
      this.hidden = true;
    }

    if (this.hasAttribute("auto-start") && this.getAttribute("auto-start") !== "false")
    {
      this.Start();
    }
  }

  /**
   * Lifecycle callback invoked when the element is removed from the DOM.
   * Stops any running animation and releases resize listeners cleanly.
   */
  disconnectedCallback()
  {
    this.Stop();
    this.Detach_Resize_Listeners();
  }

  /**
   * Lifecycle callback invoked when an observed attribute changes.
   *
   * @param {string} name - Attribute name.
   * @param {string|null} old_val - Previous attribute value.
   * @param {string|null} new_val - New attribute value.
   */
  attributeChangedCallback(name, old_val, new_val)
  {
    if (old_val !== new_val)
    {
      if (name === "duration")
      {
        this.Apply_Duration_Attr(new_val);
      }
      else if (name === "intensity")
      {
        this.Apply_Intensity_Attr(new_val);
      }
      else if (name === "launch-interval")
      {
        this.Apply_Launch_Interval_Attr(new_val);
      }
      else if (name === "max-particles")
      {
        this.Apply_Max_Particles_Attr(new_val);
      }
      else if (name === "colors")
      {
        this.Apply_Colors_Attr(new_val);
      }
      else if (name === "sound")
      {
        this.sound_enabled = new_val !== null && new_val !== "false";
      }
      else if (name === "sound-volume")
      {
        this.Apply_Volume_Attr(new_val);
      }
      else if (name === "contained")
      {
        if (this.rendered)
        {
          this.Resize();
        }
      }
    }
  }

  // Properties ===================================================================================

  /**
   * Gets the configured show launch duration in milliseconds (`0` = continuous).
   *
   * @returns {number} Launch duration in milliseconds.
   */
  get duration()
  {
    const res = this.duration_ms;

    return res;
  }

  /**
   * Sets the configured show launch duration in milliseconds (`0` = continuous).
   *
   * @param {number} ms - Non-negative duration in milliseconds.
   */
  set duration(ms)
  {
    const parsed = Number(ms);
    if (Number.isFinite(parsed) && parsed >= 0)
    {
      this.duration_ms = Math.round(parsed);
    }
  }

  /**
   * Gets the configured intensity preset (`"low"`, `"medium"`, `"high"`) or numeric multiplier.
   *
   * @returns {string|number} Current intensity setting.
   */
  get intensity()
  {
    const res = this.intensity_val;

    return res;
  }

  /**
   * Sets the intensity preset (`"low"`, `"medium"`, `"high"`) or positive numeric multiplier.
   *
   * @param {string|number} val - Target intensity.
   */
  set intensity(val)
  {
    this.Apply_Intensity_Attr(val);
  }

  /**
   * Gets whether firework audio synthesis / sound callbacks are enabled.
   *
   * @returns {boolean} True when sound is enabled.
   */
  get sound()
  {
    const res = this.sound_enabled;

    return res;
  }

  /**
   * Enables or disables firework audio synthesis / sound callbacks.
   *
   * @param {boolean} enabled - True to enable sound, false to disable.
   */
  set sound(enabled)
  {
    this.sound_enabled = Boolean(enabled);
  }

  /**
   * Gets the audio volume in `[0, 1]`.
   *
   * @returns {number} Current audio volume.
   */
  get volume()
  {
    const res = this.sound_volume;

    return res;
  }

  /**
   * Sets the audio volume, clamped to `[0, 1]`.
   *
   * @param {number} val - Target volume in `[0, 1]`.
   */
  set volume(val)
  {
    const parsed = Number(val);
    if (Number.isFinite(parsed))
    {
      this.sound_volume = DeAnimFireworks.Clamp(parsed, 0, 1);
    }
  }

  /**
   * Gets a copy of the active burst color palette.
   *
   * @returns {Array<string>} Array of CSS color strings.
   */
  get colors()
  {
    const res = [...this.palette];

    return res;
  }

  /**
   * Sets the burst color palette from an array of CSS color strings or a comma-separated string.
   *
   * @param {Array<string>|string} val - New color palette.
   */
  set colors(val)
  {
    if (Array.isArray(val))
    {
      const cleaned = val
        .filter(item => typeof item === "string" && item.trim().length > 0)
        .map(item => item.trim());
      if (cleaned.length > 0)
      {
        this.palette = cleaned;
      }
    }
    else if (typeof val === "string")
    {
      this.Apply_Colors_Attr(val);
    }
  }

  // Attribute Helpers ============================================================================

  /**
   * Synchronizes all supported HTML attributes into component properties.
   */
  Sync_Attributes()
  {
    if (this.hasAttribute("duration"))
    {
      this.Apply_Duration_Attr(this.getAttribute("duration"));
    }
    if (this.hasAttribute("intensity"))
    {
      this.Apply_Intensity_Attr(this.getAttribute("intensity"));
    }
    if (this.hasAttribute("launch-interval"))
    {
      this.Apply_Launch_Interval_Attr(this.getAttribute("launch-interval"));
    }
    if (this.hasAttribute("max-particles"))
    {
      this.Apply_Max_Particles_Attr(this.getAttribute("max-particles"));
    }
    if (this.hasAttribute("colors"))
    {
      this.Apply_Colors_Attr(this.getAttribute("colors"));
    }
    if (this.hasAttribute("sound"))
    {
      const sound_attr = this.getAttribute("sound");
      this.sound_enabled = sound_attr !== "false";
    }
    if (this.hasAttribute("sound-volume"))
    {
      this.Apply_Volume_Attr(this.getAttribute("sound-volume"));
    }
  }

  /**
   * Parses and applies the `duration` attribute value.
   *
   * @param {string|number|null} val - Raw duration value.
   */
  Apply_Duration_Attr(val)
  {
    const parsed = Number(val);
    if (val !== null && val !== "" && Number.isFinite(parsed) && parsed >= 0)
    {
      this.duration_ms = Math.round(parsed);
    }
    else
    {
      this.duration_ms = DeAnimFireworks.DEFAULT_DURATION_MS;
    }
  }

  /**
   * Parses and applies the `intensity` attribute or property value.
   *
   * @param {string|number|null} val - Intensity preset name or positive numeric multiplier.
   */
  Apply_Intensity_Attr(val)
  {
    const str = typeof val === "string" ? val.trim().toLowerCase() : "";
    if (str && Object.prototype.hasOwnProperty.call(DeAnimFireworks.INTENSITY_PRESETS, str))
    {
      this.intensity_val = str;
    }
    else
    {
      const parsed = Number(val);
      if (val !== null && val !== "" && Number.isFinite(parsed) && parsed > 0)
      {
        this.intensity_val = DeAnimFireworks.Clamp(parsed, 0.25, 3);
      }
      else
      {
        this.intensity_val = DeAnimFireworks.DEFAULT_INTENSITY;
      }
    }
  }

  /**
   * Parses and applies the optional `launch-interval` attribute value.
   *
   * @param {string|number|null} val - Launch interval in milliseconds.
   */
  Apply_Launch_Interval_Attr(val)
  {
    const parsed = Number(val);
    if (val !== null && val !== "" && Number.isFinite(parsed) && parsed >= 80)
    {
      this.launch_interval_ms = Math.round(parsed);
    }
    else
    {
      this.launch_interval_ms = null;
    }
  }

  /**
   * Parses and applies the `max-particles` attribute value.
   *
   * @param {string|number|null} val - Maximum active particles.
   */
  Apply_Max_Particles_Attr(val)
  {
    const parsed = Number(val);
    if (val !== null && val !== "" && Number.isFinite(parsed) && parsed >= 20)
    {
      this.max_particles = Math.round(parsed);
    }
    else
    {
      this.max_particles = DeAnimFireworks.DEFAULT_MAX_PARTICLES;
    }
  }

  /**
   * Parses and applies the comma-separated `colors` attribute value.
   *
   * @param {string|null} val - Comma-separated color list.
   */
  Apply_Colors_Attr(val)
  {
    if (typeof val === "string" && val.trim().length > 0)
    {
      const parsed = val
        .split(",")
        .map(part => part.trim())
        .filter(part => part.length > 0);
      if (parsed.length > 0)
      {
        this.palette = parsed;
      }
      else
      {
        this.palette = [...DeAnimFireworks.DEFAULT_COLORS];
      }
    }
    else
    {
      this.palette = [...DeAnimFireworks.DEFAULT_COLORS];
    }
  }

  /**
   * Parses and applies the `sound-volume` attribute value.
   *
   * @param {string|number|null} val - Volume value in `[0, 1]`.
   */
  Apply_Volume_Attr(val)
  {
    const parsed = Number(val);
    if (val !== null && val !== "" && Number.isFinite(parsed))
    {
      this.sound_volume = DeAnimFireworks.Clamp(parsed, 0, 1);
    }
    else
    {
      this.sound_volume = DeAnimFireworks.DEFAULT_VOLUME;
    }
  }

  /**
   * Resolves an effective intensity configuration (`interval_ms`, `salvo`, `particle_scale`)
   * taking `prefers-reduced-motion` into account.
   *
   * @param {string|number} [intensity_override] - Optional override for the current show.
   * @returns {{ interval_ms: number, salvo: number, particle_scale: number }} Resolved intensity config.
   */
  Resolve_Intensity_Config(intensity_override)
  {
    const raw = intensity_override !== undefined ? intensity_override : this.intensity_val;
    const base_med = DeAnimFireworks.INTENSITY_PRESETS.medium;
    let cfg = { ...base_med };

    if (typeof raw === "string" && Object.prototype.hasOwnProperty.call(DeAnimFireworks.INTENSITY_PRESETS, raw))
    {
      cfg = { ...DeAnimFireworks.INTENSITY_PRESETS[raw] };
    }
    else if (typeof raw === "number" && Number.isFinite(raw) && raw > 0)
    {
      const mult = DeAnimFireworks.Clamp(raw, 0.25, 3);
      cfg =
      {
        interval_ms: Math.max(120, Math.round(base_med.interval_ms / mult)),
        salvo: Math.max(1, Math.round(base_med.salvo * mult)),
        particle_scale: DeAnimFireworks.Clamp(mult, 0.5, 1.5)
      };
    }

    if (this.launch_interval_ms !== null)
    {
      cfg.interval_ms = this.launch_interval_ms;
    }

    if (this.Prefers_Reduced_Motion())
    {
      cfg.interval_ms = Math.round(cfg.interval_ms * 1.45);
      cfg.salvo = Math.max(1, Math.min(2, cfg.salvo));
      cfg.particle_scale = cfg.particle_scale * 0.55;
    }

    return cfg;
  }

  /**
   * Checks whether the user's environment requests reduced motion.
   *
   * @returns {boolean} True when `prefers-reduced-motion: reduce` matches.
   */
  Prefers_Reduced_Motion()
  {
    let reduced = false;
    if (typeof globalThis.matchMedia === "function")
    {
      try
      {
        reduced = Boolean(globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches);
      }
      catch (err)
      {
        reduced = false;
      }
    }

    return reduced;
  }

  // Rendering & Sizing ===========================================================================

  /**
   * Renders the internal canvas markup, binds `cid` shortcuts, and initializes the 2D context.
   */
  Render()
  {
    const canvas_elem = document.createElement("canvas");
    canvas_elem.setAttribute("cid", "canvas_elem");
    canvas_elem.classList.add("fireworks-canvas");
    canvas_elem.setAttribute("aria-hidden", "true");

    this.replaceChildren(canvas_elem);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.ctx2d = typeof this.canvas_elem.getContext === "function"
      ? this.canvas_elem.getContext("2d")
      : null;

    this.rendered = true;
    this.Resize();
  }

  /**
   * Synchronizes the internal canvas dimensions and `devicePixelRatio` with the overlay bounds.
   *
   * @returns {{ width: number, height: number, dpr: number }} Updated logical dimensions and DPR.
   */
  Resize()
  {
    let target_w = 0;
    let target_h = 0;

    if (typeof this.getBoundingClientRect === "function")
    {
      const rect = this.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0)
      {
        target_w = rect.width;
        target_h = rect.height;
      }
    }

    if ((target_w <= 0 || target_h <= 0) && !this.hasAttribute("contained"))
    {
      target_w = typeof globalThis.innerWidth === "number" && globalThis.innerWidth > 0
        ? globalThis.innerWidth
        : 800;
      target_h = typeof globalThis.innerHeight === "number" && globalThis.innerHeight > 0
        ? globalThis.innerHeight
        : 600;
    }

    if (target_w <= 0)
    {
      target_w = 800;
    }
    if (target_h <= 0)
    {
      target_h = 600;
    }

    const raw_dpr = typeof globalThis.devicePixelRatio === "number" && globalThis.devicePixelRatio > 0
      ? globalThis.devicePixelRatio
      : 1;
    const dpr = Math.min(raw_dpr, DeAnimFireworks.MAX_DPR);

    this.width = Math.round(target_w);
    this.height = Math.round(target_h);
    this.dpr = dpr;

    if (this.canvas_elem)
    {
      this.canvas_elem.width = Math.max(1, Math.round(this.width * dpr));
      this.canvas_elem.height = Math.max(1, Math.round(this.height * dpr));
    }

    const res = { width: this.width, height: this.height, dpr: this.dpr };

    return res;
  }

  /**
   * Attaches window and container resize listeners so the canvas adapts to viewport changes.
   */
  Attach_Resize_Listeners()
  {
    if (typeof globalThis.addEventListener === "function")
    {
      globalThis.addEventListener("resize", this.On_Resize);
    }

    if (!this.resize_observer && typeof globalThis.ResizeObserver === "function")
    {
      try
      {
        this.resize_observer = new globalThis.ResizeObserver(this.On_Resize);
        this.resize_observer.observe(this);
      }
      catch (err)
      {
        this.resize_observer = null;
      }
    }
  }

  /**
   * Detaches window and container resize listeners.
   */
  Detach_Resize_Listeners()
  {
    if (typeof globalThis.removeEventListener === "function")
    {
      globalThis.removeEventListener("resize", this.On_Resize);
    }

    if (this.resize_observer)
    {
      try
      {
        this.resize_observer.disconnect();
      }
      catch (err)
      {
        // Ignore disconnect errors in restricted environments
      }
      this.resize_observer = null;
    }
  }

  /**
   * Handles viewport or host container resize events.
   */
  On_Resize()
  {
    if (this.rendered)
    {
      this.Resize();
    }
  }

  // Playback Controls ============================================================================

  /**
   * Starts a fireworks overlay show. Launches an opening salvo immediately, then
   * continues firing rockets for `duration` milliseconds (`0` runs continuously)
   * before allowing active particles to fade out cleanly.
   *
   * @param {Object} [opts={}] - Optional per-show overrides.
   * @param {number} [opts.duration] - Override launch duration in milliseconds (`0` = continuous).
   * @param {string|number} [opts.intensity] - Override intensity preset or numeric multiplier.
   * @param {number} [opts.salvo] - Override opening salvo rocket count.
   * @returns {Promise<boolean>} Resolves to `true` on natural completion, or `false` if halted via `Stop()`.
   */
  Start(opts = {})
  {
    if (this.active)
    {
      this.Stop();
    }

    if (!this.rendered)
    {
      this.Render();
    }

    const duration_val = typeof opts.duration === "number" && Number.isFinite(opts.duration) && opts.duration >= 0
      ? Math.round(opts.duration)
      : this.duration_ms;
    const preset = this.Resolve_Intensity_Config(opts.intensity);
    const salvo_count = typeof opts.salvo === "number" && Number.isFinite(opts.salvo) && opts.salvo >= 0
      ? Math.round(opts.salvo)
      : preset.salvo;

    this.hidden = false;
    this.classList.add("active");
    this.Resize();
    this.Clear();

    this.active = true;
    this.launching = true;
    this.burst_count = 0;
    this.show_elapsed_ms = 0;
    this.active_duration_ms = duration_val;
    this.active_preset = preset;
    this.last_frame_ms = null;

    for (let i = 0; i < salvo_count; i++)
    {
      const lane_frac = salvo_count > 1
        ? 0.16 + (0.68 * i) / (salvo_count - 1)
        : 0.5;
      const jitter = DeAnimFireworks.Rand_Range(-0.06, 0.06, this.rand_fn);
      const start_x = this.width * DeAnimFireworks.Clamp(lane_frac + jitter, 0.12, 0.88);
      const target_y = this.height * DeAnimFireworks.Rand_Range(0.18, 0.44, this.rand_fn);
      this.Launch({
        x: start_x,
        target_x: start_x + DeAnimFireworks.Rand_Range(-45, 45, this.rand_fn),
        target_y
      });
    }

    this.next_launch_ms = this.Calc_Next_Launch_Delay(preset.interval_ms);

    const promise = new Promise((resolve) =>
    {
      this.resolve_show = resolve;
    });

    this.dispatchEvent(new CustomEvent("start",
    {
      detail:
      {
        duration: duration_val,
        intensity: opts.intensity !== undefined ? opts.intensity : this.intensity_val
      }
    }));

    this.Schedule_Frame();

    return promise;
  }

  /**
   * Stops launching new rockets while allowing all in-flight rockets and sparks
   * to finish fading out naturally.
   */
  Fade_Out()
  {
    this.launching = false;
  }

  /**
   * Immediately halts the fireworks animation, clears all rockets/particles/canvas,
   * hides the overlay, resolves any pending `Start()` promise with `false`, and
   * dispatches `"stop"`.
   */
  Stop()
  {
    const was_active = this.active || this.raf_id !== null || this.rockets.length > 0 || this.particles.length > 0;
    const bursts = this.burst_count;

    this.Cancel_Frame();
    this.active = false;
    this.launching = false;
    this.last_frame_ms = null;
    this.Clear();
    this.classList.remove("active");
    this.hidden = true;

    const resolve = this.resolve_show;
    this.resolve_show = null;
    if (typeof resolve === "function")
    {
      resolve(false);
    }

    if (was_active)
    {
      this.dispatchEvent(new CustomEvent("stop", { detail: { bursts } }));
    }
  }

  /**
   * Empties all active rockets, particles, and flashes, and clears the canvas.
   */
  Clear()
  {
    this.rockets = [];
    this.particles = [];
    this.flashes = [];

    if (this.ctx2d && this.canvas_elem)
    {
      this.ctx2d.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx2d.clearRect(0, 0, this.canvas_elem.width, this.canvas_elem.height);
    }
  }

  // Spawning Rockets & Bursts ====================================================================

  /**
   * Picks a random color from the active palette.
   *
   * @param {string|null} [exclude_color=null] - Optional color to avoid repeating when possible.
   * @returns {string} Selected CSS color string.
   */
  Pick_Color(exclude_color = null)
  {
    const colors = this.palette.length > 0 ? this.palette : DeAnimFireworks.DEFAULT_COLORS;
    let res = colors[Math.floor(this.rand_fn() * colors.length)] || "#ffb703";

    if (exclude_color && colors.length > 1 && res === exclude_color)
    {
      const idx = colors.indexOf(res);
      res = colors[(idx + 1) % colors.length];
    }

    return res;
  }

  /**
   * Picks a random firework burst style.
   *
   * @returns {string} Burst style identifier.
   */
  Pick_Style()
  {
    const styles = DeAnimFireworks.BURST_STYLES;
    const res = styles[Math.floor(this.rand_fn() * styles.length)] || "chrysanthemum";

    return res;
  }

  /**
   * Computes a jittered delay in milliseconds until the next rocket launch.
   *
   * @param {number} base_ms - Nominal launch interval in milliseconds.
   * @returns {number} Jittered interval in milliseconds.
   */
  Calc_Next_Launch_Delay(base_ms)
  {
    const factor = DeAnimFireworks.Rand_Range(0.72, 1.28, this.rand_fn);
    const res = Math.max(90, Math.round(base_ms * factor));

    return res;
  }

  /**
   * Launches a single firework rocket from the bottom edge toward a target detonation point.
   * Automatically reveals the overlay and starts the animation loop if idle.
   *
   * @param {Object} [opts={}] - Optional launch parameters.
   * @param {number} [opts.x] - Launch X coordinate in CSS pixels.
   * @param {number} [opts.y] - Launch Y coordinate in CSS pixels.
   * @param {number} [opts.target_x] - Target detonation X coordinate in CSS pixels.
   * @param {number} [opts.target_y] - Target detonation Y coordinate in CSS pixels.
   * @param {string} [opts.color] - Primary CSS burst color.
   * @param {string} [opts.style] - Burst style (`"chrysanthemum"`, `"ring"`, `"willow"`, `"starburst"`, `"peony"`).
   * @returns {Object} Newly created rocket state object.
   */
  Launch(opts = {})
  {
    if (!this.rendered)
    {
      this.Render();
    }

    if (!this.active)
    {
      this.hidden = false;
      this.classList.add("active");
      this.Resize();
      this.active = true;
      this.last_frame_ms = null;
      this.Schedule_Frame();
    }

    const w = this.width || 800;
    const h = this.height || 600;
    const start_x = typeof opts.x === "number" && Number.isFinite(opts.x)
      ? opts.x
      : w * DeAnimFireworks.Rand_Range(0.14, 0.86, this.rand_fn);
    const start_y = typeof opts.y === "number" && Number.isFinite(opts.y)
      ? opts.y
      : h + 8;
    const target_x = typeof opts.target_x === "number" && Number.isFinite(opts.target_x)
      ? opts.target_x
      : DeAnimFireworks.Clamp(start_x + DeAnimFireworks.Rand_Range(-80, 80, this.rand_fn), w * 0.1, w * 0.9);
    const target_y = typeof opts.target_y === "number" && Number.isFinite(opts.target_y)
      ? opts.target_y
      : h * DeAnimFireworks.Rand_Range(0.14, 0.48, this.rand_fn);

    const flight_sec = DeAnimFireworks.Rand_Range(0.48, 0.78, this.rand_fn);
    const gravity = DeAnimFireworks.GRAVITY_PX * 0.55;
    const vx = (target_x - start_x) / flight_sec;
    const vy = (target_y - start_y - 0.5 * gravity * flight_sec * flight_sec) / flight_sec;

    const color = typeof opts.color === "string" && opts.color.trim().length > 0
      ? opts.color.trim()
      : this.Pick_Color();
    const style = typeof opts.style === "string" && DeAnimFireworks.BURST_STYLES.includes(opts.style)
      ? opts.style
      : this.Pick_Style();

    const rocket =
    {
      x: start_x,
      y: start_y,
      vx,
      vy,
      gravity,
      target_x,
      target_y,
      color,
      style,
      age: 0,
      max_age: flight_sec,
      trail: [{ x: start_x, y: start_y }]
    };

    this.rockets.push(rocket);
    if (this.sound_enabled)
    {
      this.Play_Sound("launch", { x: start_x, color });
    }

    return rocket;
  }

  /**
   * Immediately detonates a firework burst at `(x, y)` and spawns spark particles.
   * Automatically reveals the overlay and starts the animation loop if idle.
   *
   * @param {number} [x] - Burst X coordinate in CSS pixels (defaults to random upper-center).
   * @param {number} [y] - Burst Y coordinate in CSS pixels (defaults to random upper sky).
   * @param {Object} [opts={}] - Optional burst customization.
   * @param {string} [opts.color] - Primary CSS color for sparks.
   * @param {string} [opts.style] - Burst style identifier.
   * @param {number} [opts.particle_count] - Explicit spark count override.
   * @returns {number} Number of spark particles created.
   */
  Burst(x, y, opts = {})
  {
    if (!this.rendered)
    {
      this.Render();
    }

    if (!this.active)
    {
      this.hidden = false;
      this.classList.add("active");
      this.Resize();
      this.active = true;
      this.last_frame_ms = null;
      this.Schedule_Frame();
    }

    const w = this.width || 800;
    const h = this.height || 600;
    const bx = typeof x === "number" && Number.isFinite(x)
      ? x
      : w * DeAnimFireworks.Rand_Range(0.2, 0.8, this.rand_fn);
    const by = typeof y === "number" && Number.isFinite(y)
      ? y
      : h * DeAnimFireworks.Rand_Range(0.16, 0.46, this.rand_fn);

    const color = typeof opts.color === "string" && opts.color.trim().length > 0
      ? opts.color.trim()
      : this.Pick_Color();
    const secondary = this.Pick_Color(color);
    const style = typeof opts.style === "string" && DeAnimFireworks.BURST_STYLES.includes(opts.style)
      ? opts.style
      : this.Pick_Style();

    const scale = this.active_preset?.particle_scale || 1;
    const size_factor = DeAnimFireworks.Clamp(Math.min(w, h) / 700, 0.72, 1.3);
    const created = this.Create_Burst_Particles(bx, by, color, secondary, style, scale, size_factor, opts.particle_count);

    this.flashes.push({
      x: bx,
      y: by,
      color,
      radius: 14 * size_factor,
      max_radius: 78 * size_factor,
      age: 0,
      life: 0.24
    });

    this.burst_count++;

    if (this.sound_enabled)
    {
      this.Play_Sound("burst", { x: bx, y: by, color, style, count: created });
    }

    this.dispatchEvent(new CustomEvent("burst",
    {
      detail:
      {
        x: bx,
        y: by,
        color,
        style,
        count: created
      }
    }));

    return created;
  }

  /**
   * Generates spark particles for the specified burst style while respecting `this.max_particles`.
   *
   * @param {number} bx - Burst X coordinate.
   * @param {number} by - Burst Y coordinate.
   * @param {string} color - Primary burst color.
   * @param {string} secondary - Secondary complementary burst color.
   * @param {string} style - Burst style name.
   * @param {number} scale - Particle density scale factor.
   * @param {number} size_factor - Viewport-relative velocity/size scale factor.
   * @param {number} [count_override] - Optional explicit particle count.
   * @returns {number} Number of particles spawned.
   */
  Create_Burst_Particles(bx, by, color, secondary, style, scale, size_factor, count_override)
  {
    const base_counts =
    {
      chrysanthemum: 56,
      ring: 44,
      willow: 52,
      starburst: 54,
      peony: 50
    };
    const desired = typeof count_override === "number" && Number.isFinite(count_override) && count_override > 0
      ? Math.round(count_override)
      : Math.max(12, Math.round((base_counts[style] || 50) * scale));

    const available = Math.max(0, this.max_particles - this.particles.length);
    let to_spawn = desired;
    if (to_spawn > available)
    {
      const trim = Math.min(this.particles.length, to_spawn - available);
      if (trim > 0)
      {
        this.particles.splice(0, trim);
      }
      to_spawn = Math.min(desired, this.max_particles);
    }

    const TWO_PI = Math.PI * 2;
    let spawned = 0;

    for (let i = 0; i < to_spawn; i++)
    {
      let angle = DeAnimFireworks.Rand_Range(0, TWO_PI, this.rand_fn);
      let speed = DeAnimFireworks.Rand_Range(90, 260, this.rand_fn) * size_factor;
      let drag = 0.965;
      let gravity = DeAnimFireworks.GRAVITY_PX;
      let life = DeAnimFireworks.Rand_Range(0.85, 1.35, this.rand_fn);
      let radius = DeAnimFireworks.Rand_Range(2.1, 3.6, this.rand_fn);
      let p_color = color;
      let twinkle = false;
      let trail_len = 8;

      if (style === "ring")
      {
        const ring_count = Math.max(12, Math.round(to_spawn * 0.72));
        if (i < ring_count)
        {
          angle = (TWO_PI * i) / ring_count + DeAnimFireworks.Rand_Range(-0.04, 0.04, this.rand_fn);
          speed = DeAnimFireworks.Rand_Range(195, 225, this.rand_fn) * size_factor;
          drag = 0.968;
          gravity = DeAnimFireworks.GRAVITY_PX * 0.65;
          life = DeAnimFireworks.Rand_Range(0.95, 1.25, this.rand_fn);
          radius = 3.0;
          p_color = color;
        }
        else
        {
          speed = DeAnimFireworks.Rand_Range(55, 125, this.rand_fn) * size_factor;
          p_color = secondary;
          twinkle = true;
          radius = 2.4;
        }
      }
      else if (style === "willow")
      {
        speed = DeAnimFireworks.Rand_Range(70, 195, this.rand_fn) * size_factor;
        drag = 0.955;
        gravity = DeAnimFireworks.GRAVITY_PX * 1.28;
        life = DeAnimFireworks.Rand_Range(1.25, 1.8, this.rand_fn);
        p_color = i % 3 === 0 ? "#ffd166" : color;
        twinkle = true;
        trail_len = 10;
        radius = DeAnimFireworks.Rand_Range(2.0, 3.1, this.rand_fn);
      }
      else if (style === "starburst")
      {
        const is_outer = i % 2 === 0;
        angle = (TWO_PI * i) / to_spawn + DeAnimFireworks.Rand_Range(-0.06, 0.06, this.rand_fn);
        speed = (is_outer ? DeAnimFireworks.Rand_Range(200, 265, this.rand_fn) : DeAnimFireworks.Rand_Range(95, 145, this.rand_fn)) * size_factor;
        p_color = is_outer ? color : secondary;
        twinkle = !is_outer;
        life = DeAnimFireworks.Rand_Range(0.9, 1.4, this.rand_fn);
        radius = is_outer ? 3.2 : 2.4;
      }
      else if (style === "peony")
      {
        const pick = i % 3;
        p_color = pick === 0 ? color : (pick === 1 ? secondary : this.Pick_Color());
        speed = DeAnimFireworks.Rand_Range(75, 245, this.rand_fn) * size_factor;
        twinkle = i % 2 === 0;
        life = DeAnimFireworks.Rand_Range(0.85, 1.35, this.rand_fn);
      }

      this.particles.push({
        x: bx,
        y: by,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag,
        gravity,
        age: 0,
        life,
        radius,
        color: p_color,
        twinkle,
        twinkle_phase: DeAnimFireworks.Rand_Range(0, TWO_PI, this.rand_fn),
        trail_len,
        trail: [{ x: bx, y: by }]
      });
      spawned++;
    }

    return spawned;
  }

  // Simulation & Animation Loop ==================================================================

  /**
   * Schedules the next animation frame if one is not already queued.
   */
  Schedule_Frame()
  {
    if (this.raf_id === null && typeof globalThis.requestAnimationFrame === "function")
    {
      this.raf_id = globalThis.requestAnimationFrame(this.On_Animation_Frame);
    }
  }

  /**
   * Cancels any queued animation frame callback.
   */
  Cancel_Frame()
  {
    if (this.raf_id !== null && typeof globalThis.cancelAnimationFrame === "function")
    {
      globalThis.cancelAnimationFrame(this.raf_id);
    }
    this.raf_id = null;
  }

  /**
   * Main `requestAnimationFrame` callback advancing physics and drawing the overlay.
   *
   * @param {DOMHighResTimeStamp} timestamp - High-resolution frame timestamp in milliseconds.
   */
  On_Animation_Frame(timestamp)
  {
    this.raf_id = null;

    if (this.active)
    {
      const now_ms = typeof timestamp === "number" && Number.isFinite(timestamp)
        ? timestamp
        : 0;
      const dt_ms = this.last_frame_ms === null
        ? 16.67
        : Math.max(0, now_ms - this.last_frame_ms);
      this.last_frame_ms = now_ms;

      const dt_sec = Math.min(dt_ms / 1000, DeAnimFireworks.MAX_DT_SEC);
      this.Step(dt_sec);
      this.Draw();

      const has_entities = this.rockets.length > 0 || this.particles.length > 0 || this.flashes.length > 0;
      if (this.launching || has_entities)
      {
        this.Schedule_Frame();
      }
      else
      {
        this.Complete_Show();
      }
    }
  }

  /**
   * Advances automatic launching, rocket trajectories, spark particles, and burst flashes
   * by `dt_sec` seconds.
   *
   * @param {number} dt_sec - Elapsed frame delta in seconds.
   */
  Step(dt_sec)
  {
    const dt = DeAnimFireworks.Clamp(dt_sec, 0, DeAnimFireworks.MAX_DT_SEC);
    const dt_ms = dt * 1000;

    if (this.launching)
    {
      this.show_elapsed_ms += dt_ms;
      this.next_launch_ms -= dt_ms;

      if (this.active_duration_ms > 0 && this.show_elapsed_ms >= this.active_duration_ms)
      {
        this.launching = false;
      }
      else if (this.next_launch_ms <= 0)
      {
        this.Launch();
        const base_interval = this.active_preset?.interval_ms || DeAnimFireworks.INTENSITY_PRESETS.medium.interval_ms;
        this.next_launch_ms = this.Calc_Next_Launch_Delay(base_interval);
      }
    }

    // Update rockets
    const remaining_rockets = [];
    for (let i = 0; i < this.rockets.length; i++)
    {
      const r = this.rockets[i];
      r.age += dt;
      r.vy += r.gravity * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 9)
      {
        r.trail.shift();
      }

      if (r.age >= r.max_age || r.y <= r.target_y)
      {
        this.Burst(r.x, r.y, { color: r.color, style: r.style });
      }
      else
      {
        remaining_rockets.push(r);
      }
    }
    this.rockets = remaining_rockets;

    // Update spark particles
    const drag_exp = dt * 60;
    const remaining_particles = [];
    for (let i = 0; i < this.particles.length; i++)
    {
      const p = this.particles[i];
      p.age += dt;
      if (p.age < p.life)
      {
        const drag_factor = Math.pow(p.drag, drag_exp);
        p.vx *= drag_factor;
        p.vy = p.vy * drag_factor + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > p.trail_len)
        {
          p.trail.shift();
        }

        remaining_particles.push(p);
      }
    }
    this.particles = remaining_particles;

    // Update burst flashes
    const remaining_flashes = [];
    for (let i = 0; i < this.flashes.length; i++)
    {
      const f = this.flashes[i];
      f.age += dt;
      if (f.age < f.life)
      {
        remaining_flashes.push(f);
      }
    }
    this.flashes = remaining_flashes;
  }

  /**
   * Renders all active flashes, rockets, and spark trails onto the transparent 2D canvas.
   */
  Draw()
  {
    const ctx = this.ctx2d;
    if (ctx && this.canvas_elem)
    {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas_elem.width, this.canvas_elem.height);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Draw burst glow halos
      for (let i = 0; i < this.flashes.length; i++)
      {
        const f = this.flashes[i];
        const progress = DeAnimFireworks.Clamp(f.age / f.life, 0, 1);
        const radius = f.radius + (f.max_radius - f.radius) * progress;
        const alpha = (1 - progress) * 0.42;

        if (alpha > 0.01 && typeof ctx.createRadialGradient === "function")
        {
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius);
          grad.addColorStop(0, f.color);
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw ascending rockets
      for (let i = 0; i < this.rockets.length; i++)
      {
        const r = this.rockets[i];
        if (r.trail.length > 1)
        {
          for (let j = 1; j < r.trail.length; j++)
          {
            const seg_alpha = (j / r.trail.length) * 0.85;
            ctx.save();
            ctx.globalAlpha = seg_alpha;
            ctx.strokeStyle = j > r.trail.length - 3 ? "#fff3b0" : r.color;
            ctx.lineWidth = 1.4 + (j / r.trail.length) * 2.2;
            ctx.beginPath();
            ctx.moveTo(r.trail[j - 1].x, r.trail[j - 1].y);
            ctx.lineTo(r.trail[j].x, r.trail[j].y);
            ctx.stroke();
            ctx.restore();
          }
        }

        ctx.save();
        ctx.fillStyle = r.color;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fff8dc";
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw spark trails and heads
      for (let i = 0; i < this.particles.length; i++)
      {
        const p = this.particles[i];
        const life_ratio = DeAnimFireworks.Clamp(1 - p.age / p.life, 0, 1);
        let alpha = Math.pow(life_ratio, 0.85);

        if (p.twinkle && life_ratio < 0.45)
        {
          const flick = 0.45 + 0.55 * Math.sin(p.age * 34 + p.twinkle_phase);
          alpha *= DeAnimFireworks.Clamp(flick, 0.15, 1);
        }

        if (alpha > 0.02)
        {
          const trail = p.trail;
          if (trail.length > 1)
          {
            for (let j = 1; j < trail.length; j++)
            {
              const frac = j / trail.length;
              ctx.save();
              ctx.globalAlpha = alpha * frac * 0.72;
              ctx.strokeStyle = p.color;
              ctx.lineWidth = Math.max(1, p.radius * frac * 1.15);
              ctx.beginPath();
              ctx.moveTo(trail[j - 1].x, trail[j - 1].y);
              ctx.lineTo(trail[j].x, trail[j].y);
              ctx.stroke();
              ctx.restore();
            }
          }

          // Outer colored halo (reads on both dark & white backgrounds)
          ctx.save();
          ctx.globalAlpha = alpha * 0.34;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.1, 0, Math.PI * 2);
          ctx.fill();

          // Saturated spark body
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();

          // Hot luminous core
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.44, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  /**
   * Finalizes a naturally completed show once all particles have faded out.
   */
  Complete_Show()
  {
    const bursts = this.burst_count;
    this.active = false;
    this.launching = false;
    this.last_frame_ms = null;
    this.Clear();
    this.classList.remove("active");
    this.hidden = true;

    const resolve = this.resolve_show;
    this.resolve_show = null;
    if (typeof resolve === "function")
    {
      resolve(true);
    }

    this.dispatchEvent(new CustomEvent("complete", { detail: { bursts } }));
  }

  // Optional Procedural Sound Synthesis ==========================================================

  /**
   * Lazily creates and resumes the Web Audio `AudioContext` used for optional firework audio.
   *
   * @returns {AudioContext|null} Active `AudioContext`, or `null` if unavailable.
   */
  Unlock_Audio()
  {
    if (!this.audio_ctx)
    {
      if (typeof this.create_audio_ctx === "function")
      {
        this.audio_ctx = this.create_audio_ctx();
      }
      else
      {
        try
        {
          const Audio_Ctx_Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (typeof Audio_Ctx_Ctor === "function")
          {
            this.audio_ctx = new Audio_Ctx_Ctor();
          }
        }
        catch (err)
        {
          this.audio_ctx = null;
        }
      }
    }

    if (this.audio_ctx && this.audio_ctx.state === "suspended" && typeof this.audio_ctx.resume === "function")
    {
      try
      {
        const resume_res = this.audio_ctx.resume();
        if (resume_res && typeof resume_res.catch === "function")
        {
          resume_res.catch(() => {});
        }
      }
      catch (err)
      {
        // Ignore resume errors in restricted contexts
      }
    }

    return this.audio_ctx;
  }

  /**
   * Returns a cached mono white-noise `AudioBuffer` for firework pop/whoosh synthesis.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @returns {AudioBuffer|null} Cached noise buffer, or `null` if unsupported.
   */
  Get_Noise_Buffer(ac)
  {
    if (!this.noise_buf && ac && typeof ac.createBuffer === "function")
    {
      const sr = ac.sampleRate || 48000;
      const len = Math.max(1, Math.round(sr * 0.35));
      const buf = ac.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let seed = 0x51f15e5;
      for (let i = 0; i < len; i++)
      {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        data[i] = (seed / 4294967296) * 2 - 1;
      }
      this.noise_buf = buf;
    }

    return this.noise_buf;
  }

  /**
   * Triggers a subtle synthesized launch whoosh or burst pop sound, or invokes `this.sound_fn`.
   *
   * @param {"launch"|"burst"} type - Firework audio event type.
   * @param {Object} [detail={}] - Event metadata passed to custom `sound_fn`.
   * @returns {boolean} True if sound was played; false otherwise.
   */
  Play_Sound(type, detail = {})
  {
    let played = false;

    if (typeof this.sound_fn === "function")
    {
      this.sound_fn(type, detail);
      played = true;
    }
    else if (this.sound_volume > 0)
    {
      const ac = this.Unlock_Audio();
      if (ac)
      {
        try
        {
          const t = ac.currentTime || 0;
          const vol = this.sound_volume;

          if (type === "launch" && typeof ac.createOscillator === "function" && typeof ac.createGain === "function")
          {
            const osc = ac.createOscillator();
            const env = ac.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(340, t);
            osc.frequency.exponentialRampToValueAtTime(860, t + 0.16);
            env.gain.setValueAtTime(0.0001, t);
            env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.08), t + 0.02);
            env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
            osc.connect(env);
            env.connect(ac.destination);
            osc.start(t);
            osc.stop(t + 0.19);
            played = true;
          }
          else if (type === "burst")
          {
            if (typeof ac.createOscillator === "function" && typeof ac.createGain === "function")
            {
              const osc = ac.createOscillator();
              const env = ac.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(140, t);
              osc.frequency.exponentialRampToValueAtTime(42, t + 0.18);
              env.gain.setValueAtTime(0.0001, t);
              env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.24), t + 0.005);
              env.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
              osc.connect(env);
              env.connect(ac.destination);
              osc.start(t);
              osc.stop(t + 0.22);
              played = true;
            }

            const buf = this.Get_Noise_Buffer(ac);
            if (buf && typeof ac.createBufferSource === "function" && typeof ac.createBiquadFilter === "function" && typeof ac.createGain === "function")
            {
              const src = ac.createBufferSource();
              const filter = ac.createBiquadFilter();
              const env = ac.createGain();
              src.buffer = buf;
              filter.type = "bandpass";
              filter.Q.setValueAtTime(0.9, t);
              filter.frequency.setValueAtTime(1500, t);
              filter.frequency.exponentialRampToValueAtTime(380, t + 0.24);
              env.gain.setValueAtTime(0.0001, t);
              env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.22), t + 0.006);
              env.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
              src.connect(filter);
              filter.connect(env);
              env.connect(ac.destination);
              src.start(t);
              src.stop(t + 0.28);
              played = true;
            }
          }
        }
        catch (err)
        {
          played = false;
        }
      }
    }

    return played;
  }
}

Utils.Register_Element(DeAnimFireworks);
export default DeAnimFireworks;
