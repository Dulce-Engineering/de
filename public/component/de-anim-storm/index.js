import Utils from "../../lib/Utils.js";

/**
 * DeAnimStorm is a click-through canvas overlay Web Component that renders a
 * dramatic storm over a page or container, featuring rolling illuminated storm clouds,
 * surging wind gusts and air streaks, multi-depth driving rain with splashes,
 * forked lightning bolts with sheet flashes, and optional Web Audio rain, howling wind,
 * and rolling thunder synthesis.
 *
 * @customElement de-anim-storm
 * @attribute {number} [duration=8000] - Active storm duration in milliseconds (`0` runs continuously until `Stop()` or `Fade_Out()`).
 * @attribute {string} [intensity="vicious"] - Storm intensity preset (`"light"`, `"medium"`, `"heavy"`, `"vicious"`, or numeric multiplier in `[0.25, 2.5]`).
 * @attribute {number} [wind=0.78] - Wind strength and direction in `[-1, 1]` (positive blows right, negative blows left).
 * @attribute {number} [darkness=0.42] - Storm atmosphere veil opacity in `[0, 0.85]`.
 * @attribute {number} [lightning-interval] - Optional explicit average interval in milliseconds between lightning strikes (minimum `400`).
 * @attribute {string} [sound] - Presence enables procedural Web Audio rain, wind, and thunder sound effects.
 * @attribute {number} [sound-volume=0.45] - Audio master volume in `[0, 1]`.
 * @attribute {string} [auto-start] - Presence (not `"false"`) starts the storm automatically when connected to the DOM.
 * @attribute {string} [contained] - Presence positions the overlay `absolute` inside its parent instead of `fixed` over the viewport.
 * @property {boolean} active - True while the storm overlay is animating (including fade-in/fade-out).
 * @property {boolean} storming - True while the storm is actively raging (before fade-out begins).
 * @property {number} duration_ms - Configured active duration in milliseconds (`0` = continuous).
 * @property {string|number} intensity_val - Configured intensity preset or numeric multiplier.
 * @property {number} wind_val - Configured base wind velocity/direction in `[-1, 1]`.
 * @property {number} darkness_val - Configured storm atmosphere darkness veil opacity in `[0, 0.85]`.
 * @property {number|null} lightning_interval_ms - Optional explicit lightning interval override in milliseconds.
 * @property {boolean} sound_enabled - True when built-in or custom storm audio is enabled.
 * @property {number} sound_volume - Audio volume in `[0, 1]`.
 * @property {Function|null} sound_fn - Optional custom sound hook `(type, detail) => void` overriding built-in synth.
 * @property {HTMLCanvasElement|null} canvas_elem - Internal drawing canvas (`cid="canvas_elem"`).
 * @fires CustomEvent#start - Dispatched when `Start()` begins (`detail: { duration, intensity, wind }`).
 * @fires CustomEvent#lightning - Dispatched when a lightning bolt strikes (`detail: { x, branches, intensity }`).
 * @fires CustomEvent#thunder - Dispatched when a thunderclap sounds (`detail: { delay_ms, intensity }`).
 * @fires CustomEvent#gust - Dispatched when a strong wind gust surges (`detail: { strength }`).
 * @fires CustomEvent#complete - Dispatched when a timed or faded storm completes naturally (`detail: { strikes }`).
 * @fires CustomEvent#stop - Dispatched when halted early via `Stop()` (`detail: { strikes }`).
 */
class DeAnimStorm extends HTMLElement
{
  static tname = "de-anim-storm";
  static DEFAULT_DURATION_MS = 8000;
  static DEFAULT_INTENSITY = "vicious";
  static DEFAULT_WIND = 0.78;
  static DEFAULT_DARKNESS = 0.42;
  static DEFAULT_VOLUME = 0.45;
  static MAX_DPR = 2;
  static MAX_DT_SEC = 0.05;
  static FADE_IN_SEC = 0.9;
  static FADE_OUT_SEC = 1.4;

  static INTENSITY_PRESETS =
  {
    light:
    {
      rain_count: 110,
      wind_streak_count: 8,
      cloud_count: 10,
      lightning_ms: 4800,
      gust_ms: 4200,
      rain_speed: 620,
      flash_max: 0.45,
      darkness_scale: 0.7
    },
    medium:
    {
      rain_count: 200,
      wind_streak_count: 14,
      cloud_count: 14,
      lightning_ms: 3200,
      gust_ms: 3000,
      rain_speed: 840,
      flash_max: 0.62,
      darkness_scale: 0.88
    },
    heavy:
    {
      rain_count: 300,
      wind_streak_count: 22,
      cloud_count: 18,
      lightning_ms: 2100,
      gust_ms: 2200,
      rain_speed: 1060,
      flash_max: 0.75,
      darkness_scale: 1.0
    },
    vicious:
    {
      rain_count: 420,
      wind_streak_count: 30,
      cloud_count: 22,
      lightning_ms: 1450,
      gust_ms: 1650,
      rain_speed: 1280,
      flash_max: 0.86,
      darkness_scale: 1.12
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
      "wind",
      "darkness",
      "lightning-interval",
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
   * @returns {number} Clamped value.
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
   * Initializes the DeAnimStorm custom element and binds `On_` handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.active = false;
    this.storming = false;

    this.duration_ms = DeAnimStorm.DEFAULT_DURATION_MS;
    this.intensity_val = DeAnimStorm.DEFAULT_INTENSITY;
    this.wind_val = DeAnimStorm.DEFAULT_WIND;
    this.darkness_val = DeAnimStorm.DEFAULT_DARKNESS;
    this.lightning_interval_ms = null;

    this.sound_enabled = false;
    this.sound_volume = DeAnimStorm.DEFAULT_VOLUME;
    this.sound_fn = null;
    this.audio_ctx = null;
    this.noise_buf = null;
    this.create_audio_ctx = null;
    this.ambient_nodes = null;
    this.rand_fn = () => Math.random();

    this.canvas_elem = null;
    this.ctx2d = null;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.clouds = [];
    this.raindrops = [];
    this.splashes = [];
    this.wind_streaks = [];
    this.bolts = [];
    this.pending_thunders = [];

    this.strike_count = 0;
    this.envelope = 0;
    this.flash_alpha = 0;
    this.cloud_glow_x = 0.5;
    this.cloud_glow_alpha = 0;
    this.gust_level = 0;
    this.gust_target = 0;
    this.gust_timer_ms = 0;
    this.next_strike_ms = 0;

    this.raf_id = null;
    this.last_frame_ms = null;
    this.show_elapsed_ms = 0;
    this.active_duration_ms = 0;
    this.active_preset = DeAnimStorm.INTENSITY_PRESETS.vicious;
    this.resolve_show = null;
    this.resize_observer = null;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Synchronizes attributes, renders the internal canvas, attaches resize listeners,
   * and auto-starts if the `auto-start` attribute is present.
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
   * Stops animation, silences ambient audio, and releases resize listeners.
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
      else if (name === "wind")
      {
        this.Apply_Wind_Attr(new_val);
      }
      else if (name === "darkness")
      {
        this.Apply_Darkness_Attr(new_val);
      }
      else if (name === "lightning-interval")
      {
        this.Apply_Lightning_Interval_Attr(new_val);
      }
      else if (name === "sound")
      {
        this.sound = new_val !== null && new_val !== "false";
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
   * Gets the configured storm launch duration in milliseconds (`0` = continuous).
   *
   * @returns {number} Active duration in milliseconds.
   */
  get duration()
  {
    const res = this.duration_ms;

    return res;
  }

  /**
   * Sets the configured storm duration in milliseconds (`0` = continuous).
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
   * Gets the configured storm intensity preset or numeric multiplier.
   *
   * @returns {string|number} Current intensity setting.
   */
  get intensity()
  {
    const res = this.intensity_val;

    return res;
  }

  /**
   * Sets the storm intensity preset (`"light"`, `"medium"`, `"heavy"`, `"vicious"`)
   * or a positive numeric multiplier, re-tuning active particle counts if running.
   *
   * @param {string|number} val - Target intensity.
   */
  set intensity(val)
  {
    this.Apply_Intensity_Attr(val);
    if (this.active)
    {
      this.active_preset = this.Resolve_Intensity_Config();
      this.Populate_Storm_Elements();
    }
  }

  /**
   * Gets the base wind direction and strength in `[-1, 1]`.
   *
   * @returns {number} Current wind value.
   */
  get wind()
  {
    const res = this.wind_val;

    return res;
  }

  /**
   * Sets the base wind direction and strength, clamped to `[-1, 1]`.
   *
   * @param {number} val - Target wind value (`-1` full left, `0` calm, `1` full right).
   */
  set wind(val)
  {
    const parsed = Number(val);
    if (Number.isFinite(parsed))
    {
      this.wind_val = DeAnimStorm.Clamp(parsed, -1, 1);
    }
  }

  /**
   * Gets the storm sky darkness veil opacity in `[0, 0.85]`.
   *
   * @returns {number} Darkness opacity.
   */
  get darkness()
  {
    const res = this.darkness_val;

    return res;
  }

  /**
   * Sets the storm sky darkness veil opacity, clamped to `[0, 0.85]`.
   *
   * @param {number} val - Target opacity.
   */
  set darkness(val)
  {
    const parsed = Number(val);
    if (Number.isFinite(parsed))
    {
      this.darkness_val = DeAnimStorm.Clamp(parsed, 0, 0.85);
    }
  }

  /**
   * Gets whether storm audio synthesis / sound callbacks are enabled.
   *
   * @returns {boolean} True when sound is enabled.
   */
  get sound()
  {
    const res = this.sound_enabled;

    return res;
  }

  /**
   * Enables or disables storm audio synthesis / sound callbacks, updating live ambient
   * rain/wind playback immediately if the storm is running.
   *
   * @param {boolean} enabled - True to enable sound, false to mute/stop audio.
   */
  set sound(enabled)
  {
    const next = Boolean(enabled);
    this.sound_enabled = next;
    if (this.active)
    {
      if (next && this.storming)
      {
        this.Start_Ambient_Sound();
      }
      else if (!next)
      {
        this.Stop_Ambient_Sound();
      }
    }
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
   * Sets the audio volume, clamped to `[0, 1]`, updating active ambient audio gain live.
   *
   * @param {number} val - Target volume in `[0, 1]`.
   */
  set volume(val)
  {
    const parsed = Number(val);
    if (Number.isFinite(parsed))
    {
      this.sound_volume = DeAnimStorm.Clamp(parsed, 0, 1);
      this.Update_Ambient_Audio();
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
    if (this.hasAttribute("wind"))
    {
      this.Apply_Wind_Attr(this.getAttribute("wind"));
    }
    if (this.hasAttribute("darkness"))
    {
      this.Apply_Darkness_Attr(this.getAttribute("darkness"));
    }
    if (this.hasAttribute("lightning-interval"))
    {
      this.Apply_Lightning_Interval_Attr(this.getAttribute("lightning-interval"));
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
      this.duration_ms = DeAnimStorm.DEFAULT_DURATION_MS;
    }
  }

  /**
   * Parses and applies the `intensity` attribute or property value.
   *
   * @param {string|number|null} val - Preset name or positive numeric multiplier.
   */
  Apply_Intensity_Attr(val)
  {
    const str = typeof val === "string" ? val.trim().toLowerCase() : "";
    if (str && Object.prototype.hasOwnProperty.call(DeAnimStorm.INTENSITY_PRESETS, str))
    {
      this.intensity_val = str;
    }
    else
    {
      const parsed = Number(val);
      if (val !== null && val !== "" && Number.isFinite(parsed) && parsed > 0)
      {
        this.intensity_val = DeAnimStorm.Clamp(parsed, 0.25, 2.5);
      }
      else
      {
        this.intensity_val = DeAnimStorm.DEFAULT_INTENSITY;
      }
    }
  }

  /**
   * Parses and applies the `wind` attribute value.
   *
   * @param {string|number|null} val - Wind strength/direction in `[-1, 1]`.
   */
  Apply_Wind_Attr(val)
  {
    const parsed = Number(val);
    if (val !== null && val !== "" && Number.isFinite(parsed))
    {
      this.wind_val = DeAnimStorm.Clamp(parsed, -1, 1);
    }
    else
    {
      this.wind_val = DeAnimStorm.DEFAULT_WIND;
    }
  }

  /**
   * Parses and applies the `darkness` attribute value.
   *
   * @param {string|number|null} val - Darkness veil opacity in `[0, 0.85]`.
   */
  Apply_Darkness_Attr(val)
  {
    const parsed = Number(val);
    if (val !== null && val !== "" && Number.isFinite(parsed))
    {
      this.darkness_val = DeAnimStorm.Clamp(parsed, 0, 0.85);
    }
    else
    {
      this.darkness_val = DeAnimStorm.DEFAULT_DARKNESS;
    }
  }

  /**
   * Parses and applies the optional `lightning-interval` attribute value.
   *
   * @param {string|number|null} val - Interval in milliseconds (minimum `400`).
   */
  Apply_Lightning_Interval_Attr(val)
  {
    const parsed = Number(val);
    if (val !== null && val !== "" && Number.isFinite(parsed) && parsed >= 400)
    {
      this.lightning_interval_ms = Math.round(parsed);
    }
    else
    {
      this.lightning_interval_ms = null;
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
      this.sound_volume = DeAnimStorm.Clamp(parsed, 0, 1);
    }
    else
    {
      this.sound_volume = DeAnimStorm.DEFAULT_VOLUME;
    }
  }

  /**
   * Resolves effective storm simulation parameters for the active intensity preset,
   * factoring in `lightning-interval` overrides and `prefers-reduced-motion`.
   *
   * @param {string|number} [intensity_override] - Optional override for the current run.
   * @returns {Object} Effective storm preset configuration.
   */
  Resolve_Intensity_Config(intensity_override)
  {
    const raw = intensity_override !== undefined ? intensity_override : this.intensity_val;
    const base = DeAnimStorm.INTENSITY_PRESETS.heavy;
    let cfg = { ...base };

    if (typeof raw === "string" && Object.prototype.hasOwnProperty.call(DeAnimStorm.INTENSITY_PRESETS, raw))
    {
      cfg = { ...DeAnimStorm.INTENSITY_PRESETS[raw] };
    }
    else if (typeof raw === "number" && Number.isFinite(raw) && raw > 0)
    {
      const mult = DeAnimStorm.Clamp(raw, 0.25, 2.5);
      cfg =
      {
        rain_count: Math.max(40, Math.round(base.rain_count * mult)),
        wind_streak_count: Math.max(4, Math.round(base.wind_streak_count * mult)),
        cloud_count: Math.max(6, Math.round(base.cloud_count * Math.min(mult, 1.5))),
        lightning_ms: Math.max(600, Math.round(base.lightning_ms / mult)),
        gust_ms: Math.max(800, Math.round(base.gust_ms / mult)),
        rain_speed: Math.round(base.rain_speed * DeAnimStorm.Clamp(0.7 + mult * 0.3, 0.65, 1.4)),
        flash_max: DeAnimStorm.Clamp(base.flash_max * (0.75 + mult * 0.2), 0.3, 0.9),
        darkness_scale: DeAnimStorm.Clamp(0.8 + mult * 0.2, 0.6, 1.2)
      };
    }

    if (this.lightning_interval_ms !== null)
    {
      cfg.lightning_ms = this.lightning_interval_ms;
    }

    if (this.Prefers_Reduced_Motion())
    {
      cfg.rain_count = Math.max(50, Math.round(cfg.rain_count * 0.45));
      cfg.wind_streak_count = Math.max(4, Math.round(cfg.wind_streak_count * 0.45));
      cfg.lightning_ms = Math.round(cfg.lightning_ms * 1.85);
      cfg.flash_max = Math.min(cfg.flash_max, 0.28);
      cfg.rain_speed = Math.round(cfg.rain_speed * 0.72);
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
   * Renders the internal canvas markup, binds `cid` shortcuts, and acquires the 2D context.
   */
  Render()
  {
    const canvas_elem = document.createElement("canvas");
    canvas_elem.setAttribute("cid", "canvas_elem");
    canvas_elem.classList.add("storm-canvas");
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
    const dpr = Math.min(raw_dpr, DeAnimStorm.MAX_DPR);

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
   * Attaches window and container resize listeners so the storm canvas adapts to viewport changes.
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
   * Handles viewport or container resize events.
   */
  On_Resize()
  {
    if (this.rendered)
    {
      this.Resize();
      if (this.active)
      {
        this.Populate_Storm_Elements();
      }
    }
  }

  // Playback Controls ============================================================================

  /**
   * Starts the vicious storm overlay. Smoothly rolls in storm clouds, wind gusts,
   * driving rain, and periodic forked lightning with thunder for `duration` ms
   * (`0` runs continuously) before fading out gracefully.
   *
   * @param {Object} [opts={}] - Optional per-run overrides.
   * @param {number} [opts.duration] - Override duration in milliseconds (`0` = continuous).
   * @param {string|number} [opts.intensity] - Override intensity preset or multiplier.
   * @param {number} [opts.wind] - Override wind direction/strength in `[-1, 1]`.
   * @param {boolean} [opts.initial_strike=true] - Trigger a dramatic opening lightning bolt shortly after start.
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
    if (typeof opts.wind === "number" && Number.isFinite(opts.wind))
    {
      this.wind_val = DeAnimStorm.Clamp(opts.wind, -1, 1);
    }

    const preset = this.Resolve_Intensity_Config(opts.intensity);

    this.hidden = false;
    this.classList.add("active");
    this.Resize();
    this.Clear();

    this.active = true;
    this.storming = true;
    this.strike_count = 0;
    this.envelope = 0.08;
    this.flash_alpha = 0;
    this.cloud_glow_alpha = 0;
    this.gust_level = 0.35;
    this.gust_target = 0.65;
    this.show_elapsed_ms = 0;
    this.active_duration_ms = duration_val;
    this.active_preset = preset;
    this.last_frame_ms = null;

    this.Populate_Storm_Elements();

    const do_initial = opts.initial_strike !== false;
    this.next_strike_ms = do_initial
      ? Math.min(550, Math.round(preset.lightning_ms * 0.35))
      : this.Calc_Next_Interval(preset.lightning_ms);
    this.gust_timer_ms = this.Calc_Next_Interval(preset.gust_ms * 0.5);

    if (this.sound_enabled)
    {
      this.Start_Ambient_Sound();
    }

    const promise = new Promise((resolve) =>
    {
      this.resolve_show = resolve;
    });

    this.dispatchEvent(new CustomEvent("start",
    {
      detail:
      {
        duration: duration_val,
        intensity: opts.intensity !== undefined ? opts.intensity : this.intensity_val,
        wind: this.wind_val
      }
    }));

    this.Schedule_Frame();

    return promise;
  }

  /**
   * Begins a smooth storm fade-out: stops scheduling new lightning strikes and gently
   * clears clouds, rain, wind, and ambient audio before resolving `Start()`.
   */
  Fade_Out()
  {
    this.storming = false;
  }

  /**
   * Immediately halts the storm overlay, silences all audio, clears all elements and
   * canvas, hides the element, resolves any pending `Start()` promise with `false`,
   * and dispatches `"stop"`.
   */
  Stop()
  {
    const was_active = this.active || this.raf_id !== null || this.raindrops.length > 0 || this.bolts.length > 0;
    const strikes = this.strike_count;

    this.Cancel_Frame();
    this.Stop_Ambient_Sound();
    this.active = false;
    this.storming = false;
    this.envelope = 0;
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
      this.dispatchEvent(new CustomEvent("stop", { detail: { strikes } }));
    }
  }

  /**
   * Clears all storm clouds, raindrops, splashes, wind streaks, lightning bolts,
   * pending thunder events, and wipes the canvas transparent.
   */
  Clear()
  {
    this.clouds = [];
    this.raindrops = [];
    this.splashes = [];
    this.wind_streaks = [];
    this.bolts = [];
    this.pending_thunders = [];
    this.flash_alpha = 0;
    this.cloud_glow_alpha = 0;

    if (this.ctx2d && this.canvas_elem)
    {
      this.ctx2d.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx2d.clearRect(0, 0, this.canvas_elem.width, this.canvas_elem.height);
    }
  }

  // Spawning Storm Elements ======================================================================

  /**
   * Computes a jittered timing interval around `base_ms` for organic storm rhythm.
   *
   * @param {number} base_ms - Nominal interval in milliseconds.
   * @returns {number} Jittered interval in milliseconds.
   */
  Calc_Next_Interval(base_ms)
  {
    const factor = DeAnimStorm.Rand_Range(0.55, 1.45, this.rand_fn);
    const res = Math.max(250, Math.round(base_ms * factor));

    return res;
  }

  /**
   * Initializes or adjusts clouds, raindrops, and wind streaks to match current
   * viewport dimensions and `this.active_preset`.
   */
  Populate_Storm_Elements()
  {
    const w = this.width || 800;
    const h = this.height || 600;
    const preset = this.active_preset || DeAnimStorm.INTENSITY_PRESETS.vicious;

    // Populate turbulent multi-layer storm cloud canopy across top of viewport
    this.clouds = [];
    for (let i = 0; i < preset.cloud_count; i++)
    {
      const layer = i % 3; // 0 = high dark backdrop, 1 = mid churning bank, 2 = low fast scud
      const radius_x = DeAnimStorm.Rand_Range(w * 0.14, w * 0.28, this.rand_fn);
      const radius_y = DeAnimStorm.Rand_Range(h * 0.08, h * 0.17, this.rand_fn);
      const base_y = layer === 0
        ? DeAnimStorm.Rand_Range(-radius_y * 0.2, h * 0.07, this.rand_fn)
        : (layer === 1
          ? DeAnimStorm.Rand_Range(h * 0.03, h * 0.15, this.rand_fn)
          : DeAnimStorm.Rand_Range(h * 0.09, h * 0.23, this.rand_fn));

      this.clouds.push({
        x: DeAnimStorm.Rand_Range(-radius_x, w + radius_x, this.rand_fn),
        y: base_y,
        rx: radius_x,
        ry: radius_y,
        layer,
        speed: DeAnimStorm.Rand_Range(28, 72, this.rand_fn) * (1 + layer * 0.45),
        alpha: DeAnimStorm.Rand_Range(0.45, 0.78, this.rand_fn),
        phase: DeAnimStorm.Rand_Range(0, Math.PI * 2, this.rand_fn)
      });
    }

    // Populate multi-depth driving raindrops
    this.raindrops = [];
    for (let i = 0; i < preset.rain_count; i++)
    {
      this.raindrops.push(this.Create_Raindrop(true));
    }

    // Populate howling translucent wind streaks
    this.wind_streaks = [];
    for (let i = 0; i < preset.wind_streak_count; i++)
    {
      this.wind_streaks.push(this.Create_Wind_Streak(true));
    }
  }

  /**
   * Creates a single raindrop particle with depth-scaled length, speed, and opacity.
   *
   * @param {boolean} random_y - When true, places drop anywhere vertically; otherwise spawns above top edge.
   * @returns {Object} Raindrop state object.
   */
  Create_Raindrop(random_y)
  {
    const w = this.width || 800;
    const h = this.height || 600;
    const depth = DeAnimStorm.Rand_Range(0.35, 1.0, this.rand_fn);
    const margin = w * 0.35;

    const drop =
    {
      x: DeAnimStorm.Rand_Range(-margin, w + margin, this.rand_fn),
      y: random_y ? DeAnimStorm.Rand_Range(-h * 0.15, h, this.rand_fn) : DeAnimStorm.Rand_Range(-h * 0.22, -10, this.rand_fn),
      depth,
      length: DeAnimStorm.Rand_Range(16, 36, this.rand_fn) * depth,
      width: 0.7 + depth * 1.15,
      alpha: (0.24 + depth * 0.48)
    };

    return drop;
  }

  /**
   * Creates a curved translucent wind gust ribbon that sweeps diagonally across the viewport.
   *
   * @param {boolean} random_x - When true, places streak anywhere horizontally; otherwise spawns upwind.
   * @returns {Object} Wind streak state object.
   */
  Create_Wind_Streak(random_x)
  {
    const w = this.width || 800;
    const h = this.height || 600;
    const dir = this.wind_val >= 0 ? 1 : -1;
    const length = DeAnimStorm.Rand_Range(w * 0.12, w * 0.28, this.rand_fn);

    const streak =
    {
      x: random_x
        ? DeAnimStorm.Rand_Range(0, w, this.rand_fn)
        : (dir >= 0 ? -length : w + length),
      y: DeAnimStorm.Rand_Range(h * 0.08, h * 0.92, this.rand_fn),
      length,
      curve: DeAnimStorm.Rand_Range(-18, 18, this.rand_fn),
      speed: DeAnimStorm.Rand_Range(650, 1250, this.rand_fn),
      width: DeAnimStorm.Rand_Range(1.0, 2.4, this.rand_fn),
      alpha: DeAnimStorm.Rand_Range(0.08, 0.24, this.rand_fn),
      life: DeAnimStorm.Rand_Range(0.45, 1.05, this.rand_fn),
      age: random_x ? DeAnimStorm.Rand_Range(0, 0.4, this.rand_fn) : 0
    };

    return streak;
  }

  /**
   * Triggers a sudden violent wind gust surge, bending rain and accelerating wind streaks.
   *
   * @param {number} [strength=1] - Gust strength multiplier in `[0.2, 1.5]`.
   * @returns {number} Effective gust strength applied.
   */
  Gust(strength = 1)
  {
    const clamped = DeAnimStorm.Clamp(Number.isFinite(strength) ? strength : 1, 0.2, 1.5);
    this.gust_target = clamped;
    this.gust_level = Math.max(this.gust_level, clamped * 0.72);

    if (this.sound_enabled)
    {
      this.Play_Sound("gust", { strength: clamped });
    }

    this.dispatchEvent(new CustomEvent("gust", { detail: { strength: clamped } }));

    return clamped;
  }

  /**
   * Triggers a forked lightning strike from the upper storm cloud bank, creating a
   * sheet-lightning sky flash and scheduling a rolling thunderclap.
   * Automatically reveals the overlay and starts the animation loop if idle.
   *
   * @param {Object} [opts={}] - Optional strike customization.
   * @param {number} [opts.x] - Horizontal origin in CSS pixels (defaults to random upper sky).
   * @param {number} [opts.intensity] - Strike brightness/power in `[0.4, 1.2]`.
   * @param {number} [opts.branches] - Number of secondary lightning forks.
   * @param {number} [opts.thunder_delay_ms] - Delay before thunderclap sounds (default `80..320ms`).
   * @returns {Object} Newly created lightning bolt state object.
   */
  Strike(opts = {})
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
      this.envelope = Math.max(this.envelope, 0.6);
      this.last_frame_ms = null;
      this.Schedule_Frame();
    }

    const w = this.width || 800;
    const h = this.height || 600;
    const start_x = typeof opts.x === "number" && Number.isFinite(opts.x)
      ? opts.x
      : w * DeAnimStorm.Rand_Range(0.12, 0.88, this.rand_fn);
    const start_y = DeAnimStorm.Rand_Range(0, h * 0.14, this.rand_fn);
    const end_x = DeAnimStorm.Clamp(start_x + DeAnimStorm.Rand_Range(-w * 0.2, w * 0.2, this.rand_fn), w * 0.05, w * 0.95);
    const end_y = h * DeAnimStorm.Rand_Range(0.62, 0.98, this.rand_fn);

    const power = typeof opts.intensity === "number" && Number.isFinite(opts.intensity)
      ? DeAnimStorm.Clamp(opts.intensity, 0.4, 1.2)
      : DeAnimStorm.Rand_Range(0.75, 1.15, this.rand_fn);
    const branch_count = typeof opts.branches === "number" && Number.isFinite(opts.branches) && opts.branches >= 0
      ? Math.round(opts.branches)
      : Math.floor(DeAnimStorm.Rand_Range(2, 6, this.rand_fn));

    const segments = this.Build_Lightning_Segments(start_x, start_y, end_x, end_y, branch_count);
    const bolt =
    {
      x: start_x,
      y: start_y,
      intensity: power,
      branches: branch_count,
      segments,
      age: 0,
      life: DeAnimStorm.Rand_Range(0.32, 0.52, this.rand_fn),
      restrike_at: DeAnimStorm.Rand_Range(0.09, 0.17, this.rand_fn)
    };

    this.bolts.push(bolt);
    this.strike_count++;

    const flash_cap = this.active_preset?.flash_max || 0.78;
    this.flash_alpha = Math.max(this.flash_alpha, Math.min(flash_cap, 0.68 * power));
    this.cloud_glow_x = DeAnimStorm.Clamp(start_x / w, 0, 1);
    this.cloud_glow_alpha = Math.max(this.cloud_glow_alpha, Math.min(0.95, 0.85 * power));

    const thunder_delay = typeof opts.thunder_delay_ms === "number" && Number.isFinite(opts.thunder_delay_ms) && opts.thunder_delay_ms >= 0
      ? Math.round(opts.thunder_delay_ms)
      : Math.round(DeAnimStorm.Rand_Range(70, 290, this.rand_fn));

    this.pending_thunders.push({
      remaining_ms: thunder_delay,
      delay_ms: thunder_delay,
      intensity: power
    });

    this.dispatchEvent(new CustomEvent("lightning",
    {
      detail:
      {
        x: start_x,
        branches: branch_count,
        intensity: power
      }
    }));

    return bolt;
  }

  /**
   * Builds jagged trunk and forked branch polyline segments using midpoint displacement.
   *
   * @param {number} x1 - Start X coordinate.
   * @param {number} y1 - Start Y coordinate.
   * @param {number} x2 - End X coordinate.
   * @param {number} y2 - End Y coordinate.
   * @param {number} branch_count - Number of secondary branches to fork off the main trunk.
   * @returns {Array<{ points: Array<{ x: number, y: number }>, width: number, alpha: number }>} Bolt polylines.
   */
  Build_Lightning_Segments(x1, y1, x2, y2, branch_count)
  {
    const trunk_pts = this.Subdivide_Bolt_Path(x1, y1, x2, y2, 5, 58);
    const segments = [{ points: trunk_pts, width: 3.4, alpha: 1.0 }];

    for (let b = 0; b < branch_count; b++)
    {
      const min_idx = Math.max(2, Math.floor(trunk_pts.length * 0.14));
      const max_idx = Math.max(min_idx + 1, Math.floor(trunk_pts.length * 0.78));
      const fork_idx = Math.floor(DeAnimStorm.Rand_Range(min_idx, max_idx, this.rand_fn));
      const origin = trunk_pts[Math.min(fork_idx, trunk_pts.length - 1)];

      const dir = (b % 2 === 0 ? 1 : -1) * DeAnimStorm.Rand_Range(0.7, 1.35, this.rand_fn);
      const bx2 = origin.x + dir * DeAnimStorm.Rand_Range(45, 145, this.rand_fn);
      const by2 = origin.y + DeAnimStorm.Rand_Range(65, 185, this.rand_fn);
      const branch_pts = this.Subdivide_Bolt_Path(origin.x, origin.y, bx2, by2, 3, 28);

      segments.push({ points: branch_pts, width: 1.8, alpha: 0.78 });

      // Occasional crisp tertiary twig off a secondary fork
      if (branch_pts.length > 4 && this.rand_fn() > 0.45)
      {
        const sub_origin = branch_pts[Math.floor(branch_pts.length * 0.5)];
        const sx2 = sub_origin.x + (dir > 0 ? 1 : -1) * DeAnimStorm.Rand_Range(24, 65, this.rand_fn);
        const sy2 = sub_origin.y + DeAnimStorm.Rand_Range(32, 85, this.rand_fn);
        const twig_pts = this.Subdivide_Bolt_Path(sub_origin.x, sub_origin.y, sx2, sy2, 2, 14);
        segments.push({ points: twig_pts, width: 1.1, alpha: 0.55 });
      }
    }

    return segments;
  }

  /**
   * Generates a jagged polyline between two endpoints via iterative midpoint displacement.
   *
   * @param {number} x1 - Start X coordinate.
   * @param {number} y1 - Start Y coordinate.
   * @param {number} x2 - End X coordinate.
   * @param {number} y2 - End Y coordinate.
   * @param {number} iterations - Subdivision depth.
   * @param {number} sway - Maximum horizontal displacement on iteration 0.
   * @returns {Array<{ x: number, y: number }>} Jagged vertices.
   */
  Subdivide_Bolt_Path(x1, y1, x2, y2, iterations, sway)
  {
    let pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
    let disp = sway;

    for (let iter = 0; iter < iterations; iter++)
    {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++)
      {
        const a = pts[i];
        const b = pts[i + 1];
        const mx = (a.x + b.x) * 0.5 + DeAnimStorm.Rand_Range(-disp, disp, this.rand_fn);
        const my = (a.y + b.y) * 0.5 + DeAnimStorm.Rand_Range(-disp * 0.22, disp * 0.22, this.rand_fn);
        next.push({ x: mx, y: my });
        next.push(b);
      }
      pts = next;
      disp *= 0.54;
    }

    return pts;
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
   * Main `requestAnimationFrame` callback advancing storm physics and rendering the overlay.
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

      const dt_sec = Math.min(dt_ms / 1000, DeAnimStorm.MAX_DT_SEC);
      this.Step(dt_sec);
      this.Draw();

      const still_visible = this.storming || this.envelope > 0.01 || this.bolts.length > 0 || this.flash_alpha > 0.01;
      if (still_visible)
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
   * Advances storm envelope, wind gusts, clouds, driving rain, splashes, lightning bolts,
   * and pending thunder triggers by `dt_sec` seconds.
   *
   * @param {number} dt_sec - Elapsed frame delta in seconds.
   */
  Step(dt_sec)
  {
    const dt = DeAnimStorm.Clamp(dt_sec, 0, DeAnimStorm.MAX_DT_SEC);
    const dt_ms = dt * 1000;
    const w = this.width || 800;
    const h = this.height || 600;
    const preset = this.active_preset || DeAnimStorm.INTENSITY_PRESETS.vicious;

    // Envelope & timed storm lifecycle
    if (this.storming)
    {
      this.show_elapsed_ms += dt_ms;
      this.envelope = Math.min(1, this.envelope + dt / DeAnimStorm.FADE_IN_SEC);

      if (this.active_duration_ms > 0 && this.show_elapsed_ms >= this.active_duration_ms)
      {
        this.storming = false;
      }
      else
      {
        this.next_strike_ms -= dt_ms;
        if (this.next_strike_ms <= 0)
        {
          this.Strike();
          this.next_strike_ms = this.Calc_Next_Interval(preset.lightning_ms);
        }

        this.gust_timer_ms -= dt_ms;
        if (this.gust_timer_ms <= 0)
        {
          this.Gust(DeAnimStorm.Rand_Range(0.55, 1.35, this.rand_fn));
          this.gust_timer_ms = this.Calc_Next_Interval(preset.gust_ms);
        }
      }
    }
    else
    {
      this.envelope = Math.max(0, this.envelope - dt / DeAnimStorm.FADE_OUT_SEC);
    }

    // Smooth surging wind gust physics
    this.gust_level += (this.gust_target - this.gust_level) * Math.min(1, dt * 3.4);
    this.gust_target = Math.max(0.2, this.gust_target - dt * 0.45);
    const effective_wind = this.wind_val * (0.72 + this.gust_level * 0.78);

    // Update rolling clouds
    const wind_dir = effective_wind >= 0 ? 1 : -1;
    const wind_mag = Math.max(0.25, Math.abs(effective_wind));
    for (let i = 0; i < this.clouds.length; i++)
    {
      const c = this.clouds[i];
      c.x += wind_dir * c.speed * (0.65 + wind_mag * 1.45) * dt;
      c.phase += dt * (0.8 + c.layer * 0.35);

      if (wind_dir >= 0 && c.x - c.rx > w + 40)
      {
        c.x = -c.rx - 40;
      }
      else if (wind_dir < 0 && c.x + c.rx < -40)
      {
        c.x = w + c.rx + 40;
      }
    }

    // Update driving rain & bottom splashes
    const base_rain_vy = preset.rain_speed;
    const base_rain_vx = effective_wind * base_rain_vy * 0.58;
    for (let i = 0; i < this.raindrops.length; i++)
    {
      const d = this.raindrops[i];
      const vy = base_rain_vy * (0.55 + d.depth * 0.65);
      const vx = base_rain_vx * (0.6 + d.depth * 0.6);
      d.x += vx * dt;
      d.y += vy * dt;

      if (d.y > h + 16)
      {
        if (this.envelope > 0.25 && d.depth > 0.65 && this.splashes.length < 48 && this.rand_fn() < 0.22)
        {
          this.splashes.push({
            x: DeAnimStorm.Clamp(d.x, 4, w - 4),
            y: h - DeAnimStorm.Rand_Range(1, 5, this.rand_fn),
            vx: vx * 0.08 + DeAnimStorm.Rand_Range(-45, 45, this.rand_fn),
            vy: -DeAnimStorm.Rand_Range(55, 130, this.rand_fn),
            age: 0,
            life: DeAnimStorm.Rand_Range(0.14, 0.26, this.rand_fn)
          });
        }
        this.raindrops[i] = this.Create_Raindrop(false);
      }
      else if (d.x > w + w * 0.42)
      {
        d.x -= w * 1.75;
      }
      else if (d.x < -w * 0.42)
      {
        d.x += w * 1.75;
      }
    }

    // Update splashes
    const remaining_splashes = [];
    for (let i = 0; i < this.splashes.length; i++)
    {
      const s = this.splashes[i];
      s.age += dt;
      if (s.age < s.life)
      {
        s.vy += 520 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        remaining_splashes.push(s);
      }
    }
    this.splashes = remaining_splashes;

    // Update howling wind streaks
    for (let i = 0; i < this.wind_streaks.length; i++)
    {
      const ws = this.wind_streaks[i];
      ws.age += dt;
      ws.x += wind_dir * ws.speed * (0.55 + wind_mag * 0.95) * dt;
      ws.y += ws.curve * dt * 1.5;

      const out_of_bounds = (wind_dir >= 0 && ws.x - ws.length > w + 60) || (wind_dir < 0 && ws.x + ws.length < -60);
      if (ws.age >= ws.life || out_of_bounds)
      {
        this.wind_streaks[i] = this.Create_Wind_Streak(false);
      }
    }

    // Update lightning bolts & flash decay
    const remaining_bolts = [];
    for (let i = 0; i < this.bolts.length; i++)
    {
      const bolt = this.bolts[i];
      const prev_age = bolt.age;
      bolt.age += dt;

      // Secondary re-strike flash pulse
      if (prev_age < bolt.restrike_at && bolt.age >= bolt.restrike_at)
      {
        const flash_cap = preset.flash_max || 0.78;
        this.flash_alpha = Math.max(this.flash_alpha, Math.min(flash_cap, 0.52 * bolt.intensity));
        this.cloud_glow_alpha = Math.max(this.cloud_glow_alpha, Math.min(0.9, 0.75 * bolt.intensity));
      }

      if (bolt.age < bolt.life)
      {
        remaining_bolts.push(bolt);
      }
    }
    this.bolts = remaining_bolts;

    this.flash_alpha = Math.max(0, this.flash_alpha - dt * 2.8);
    this.cloud_glow_alpha = Math.max(0, this.cloud_glow_alpha - dt * 1.9);

    // Trigger delayed thunderclaps
    const remaining_thunders = [];
    for (let i = 0; i < this.pending_thunders.length; i++)
    {
      const th = this.pending_thunders[i];
      th.remaining_ms -= dt_ms;
      if (th.remaining_ms <= 0)
      {
        if (this.sound_enabled)
        {
          this.Play_Sound("thunder", { delay_ms: th.delay_ms, intensity: th.intensity });
        }
        this.dispatchEvent(new CustomEvent("thunder",
        {
          detail:
          {
            delay_ms: th.delay_ms,
            intensity: th.intensity
          }
        }));
      }
      else
      {
        remaining_thunders.push(th);
      }
    }
    this.pending_thunders = remaining_thunders;

    this.Update_Ambient_Audio();
  }

  /**
   * Renders the complete storm overlay (atmosphere veil, illuminated clouds, lightning bolts,
   * driving rain, splashes, wind streaks, and sheet-lightning flash) onto the 2D canvas.
   */
  Draw()
  {
    const ctx = this.ctx2d;
    if (ctx && this.canvas_elem)
    {
      const w = this.width;
      const h = this.height;
      const env = this.envelope;
      const preset = this.active_preset || DeAnimStorm.INTENSITY_PRESETS.vicious;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas_elem.width, this.canvas_elem.height);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // 1. Storm darkness veil
      const veil_alpha = DeAnimStorm.Clamp(this.darkness_val * (preset.darkness_scale || 1) * env, 0, 0.85);
      if (veil_alpha > 0.005)
      {
        if (typeof ctx.createLinearGradient === "function")
        {
          const sky_grad = ctx.createLinearGradient(0, 0, 0, h);
          sky_grad.addColorStop(0, `rgba(7, 13, 24, ${Math.min(0.92, veil_alpha * 1.45)})`);
          sky_grad.addColorStop(0.45, `rgba(11, 20, 34, ${veil_alpha})`);
          sky_grad.addColorStop(1, `rgba(9, 16, 28, ${veil_alpha * 0.72})`);
          ctx.fillStyle = sky_grad;
        }
        else
        {
          ctx.fillStyle = `rgba(10, 18, 32, ${veil_alpha})`;
        }
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Rolling storm cloud canopy (with under-lit lightning glow)
      if (env > 0.01)
      {
        for (let i = 0; i < this.clouds.length; i++)
        {
          const c = this.clouds[i];
          const bob_y = c.y + Math.sin(c.phase) * 5;
          const dist_x = Math.abs((c.x / Math.max(1, w)) - this.cloud_glow_x);
          const lit = this.cloud_glow_alpha * Math.max(0, 1 - dist_x * 2.1);

          if (typeof ctx.createRadialGradient === "function")
          {
            ctx.save();
            ctx.translate(c.x, bob_y);
            ctx.scale(1, c.ry / Math.max(1, c.rx));
            const grad = ctx.createRadialGradient(0, 0, c.rx * 0.12, 0, 0, c.rx);
            const r_base = Math.round(18 + c.layer * 10 + lit * 145);
            const g_base = Math.round(26 + c.layer * 12 + lit * 165);
            const b_base = Math.round(38 + c.layer * 15 + lit * 195);
            grad.addColorStop(0, `rgba(${r_base}, ${g_base}, ${b_base}, ${c.alpha * env})`);
            grad.addColorStop(0.58, `rgba(${Math.round(14 + lit * 90)}, ${Math.round(22 + lit * 110)}, ${Math.round(34 + lit * 145)}, ${c.alpha * 0.68 * env})`);
            grad.addColorStop(1, "rgba(12, 20, 32, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, c.rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      // 3. Forked lightning bolts (outer electric glow + bright core)
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < this.bolts.length; i++)
      {
        const bolt = this.bolts[i];
        const norm = DeAnimStorm.Clamp(bolt.age / bolt.life, 0, 1);
        let flick = Math.pow(1 - norm, 1.35);
        if (Math.abs(bolt.age - bolt.restrike_at) < 0.045)
        {
          flick = Math.max(flick, 0.92);
        }

        if (flick > 0.02)
        {
          for (let s = 0; s < bolt.segments.length; s++)
          {
            const seg = bolt.segments[s];
            const pts = seg.points;
            if (pts.length > 1)
            {
              // Wide electric violet-blue glow
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              for (let p = 1; p < pts.length; p++)
              {
                ctx.lineTo(pts[p].x, pts[p].y);
              }
              ctx.globalAlpha = flick * seg.alpha * 0.34;
              ctx.strokeStyle = "#7dd3fc";
              ctx.lineWidth = seg.width * 5.2;
              ctx.stroke();

              // Crisp electric blue mid-glow
              ctx.globalAlpha = flick * seg.alpha * 0.72;
              ctx.strokeStyle = "#bae6fd";
              ctx.lineWidth = seg.width * 2.2;
              ctx.stroke();

              // Pure white core
              ctx.globalAlpha = Math.min(1, flick * seg.alpha * 1.05);
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = seg.width;
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      }

      // 4. Driving wind-slanted rain & ground splashes
      const effective_wind = this.wind_val * (0.72 + this.gust_level * 0.78);
      const slant_ratio = effective_wind * 0.58;
      if (env > 0.01)
      {
        const rain_lit = Math.min(1, this.flash_alpha * 1.4);
        const r_col = Math.round(178 + rain_lit * 77);
        const g_col = Math.round(206 + rain_lit * 49);
        const b_col = Math.round(234 + rain_lit * 21);

        ctx.save();
        for (let i = 0; i < this.raindrops.length; i++)
        {
          const d = this.raindrops[i];
          const dx = d.length * slant_ratio;
          const dy = d.length;
          ctx.globalAlpha = Math.min(0.95, d.alpha * env * (1 + rain_lit * 0.45));
          ctx.strokeStyle = `rgb(${r_col}, ${g_col}, ${b_col})`;
          ctx.lineWidth = d.width;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + dx, d.y + dy);
          ctx.stroke();
        }
        ctx.restore();

        // Bottom impact splashes
        if (this.splashes.length > 0)
        {
          ctx.save();
          ctx.fillStyle = `rgb(${r_col}, ${g_col}, ${b_col})`;
          for (let i = 0; i < this.splashes.length; i++)
          {
            const s = this.splashes[i];
            const s_alpha = (1 - s.age / s.life) * 0.62 * env;
            if (s_alpha > 0.02)
            {
              ctx.globalAlpha = s_alpha;
              ctx.beginPath();
              ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }

        // 5. Howling wind gust ribbons
        const wind_vis = DeAnimStorm.Clamp((Math.abs(effective_wind) + this.gust_level * 0.5) * env, 0, 1);
        if (wind_vis > 0.08)
        {
          const dir = effective_wind >= 0 ? 1 : -1;
          ctx.save();
          ctx.strokeStyle = "rgba(210, 232, 250, 0.85)";
          for (let i = 0; i < this.wind_streaks.length; i++)
          {
            const ws = this.wind_streaks[i];
            const life_frac = DeAnimStorm.Clamp(ws.age / ws.life, 0, 1);
            const fade = Math.sin(life_frac * Math.PI);
            const alpha = ws.alpha * fade * wind_vis;
            if (alpha > 0.01)
            {
              const x_end = ws.x + dir * ws.length;
              const cx = (ws.x + x_end) * 0.5;
              const cy = ws.y + ws.curve;
              ctx.globalAlpha = alpha;
              ctx.lineWidth = ws.width;
              ctx.beginPath();
              ctx.moveTo(ws.x, ws.y);
              if (typeof ctx.quadraticCurveTo === "function")
              {
                ctx.quadraticCurveTo(cx, cy, x_end, ws.y + ws.curve * 0.35);
              }
              else
              {
                ctx.lineTo(x_end, ws.y);
              }
              ctx.stroke();
            }
          }
          ctx.restore();
        }
      }

      // 6. Full-screen sheet-lightning flash
      if (this.flash_alpha > 0.01)
      {
        ctx.save();
        ctx.fillStyle = `rgba(218, 238, 255, ${this.flash_alpha})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
  }

  /**
   * Finalizes a naturally faded-out storm, silencing audio and hiding the overlay.
   */
  Complete_Show()
  {
    const strikes = this.strike_count;
    this.Stop_Ambient_Sound();
    this.active = false;
    this.storming = false;
    this.envelope = 0;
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

    this.dispatchEvent(new CustomEvent("complete", { detail: { strikes } }));
  }

  // Optional Procedural Storm Soundscape (Rain, Wind, Thunder) ===================================

  /**
   * Lazily creates and resumes the Web Audio `AudioContext` used for optional storm sound.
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
   * Returns a cached 2-second mono white-noise `AudioBuffer` shared by rain, wind, and thunder synths.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @returns {AudioBuffer|null} Cached noise buffer, or `null` if unsupported.
   */
  Get_Noise_Buffer(ac)
  {
    if (!this.noise_buf && ac && typeof ac.createBuffer === "function")
    {
      const sr = ac.sampleRate || 48000;
      const len = Math.max(1, Math.round(sr * 2.0));
      const buf = ac.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let seed = 0x71a5c0de;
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
   * Starts continuous procedural rain hiss and howling wind audio loops.
   *
   * @returns {boolean} True when ambient audio started successfully.
   */
  Start_Ambient_Sound()
  {
    let started = false;

    if (typeof this.sound_fn === "function")
    {
      this.sound_fn("rain_start", { volume: this.sound_volume });
      started = true;
    }
    else if (!this.ambient_nodes && this.sound_volume > 0)
    {
      const ac = this.Unlock_Audio();
      const buf = this.Get_Noise_Buffer(ac);
      if (ac && buf && typeof ac.createBufferSource === "function" && typeof ac.createBiquadFilter === "function" && typeof ac.createGain === "function")
      {
        try
        {
          const t = ac.currentTime || 0;

          // Rain hiss voice
          const rain_src = ac.createBufferSource();
          rain_src.buffer = buf;
          rain_src.loop = true;
          const rain_filter = ac.createBiquadFilter();
          rain_filter.type = "bandpass";
          rain_filter.frequency.setValueAtTime(2200, t);
          rain_filter.Q.setValueAtTime(0.65, t);
          const rain_gain = ac.createGain();
          rain_gain.gain.setValueAtTime(0.0001, t);

          rain_src.connect(rain_filter);
          rain_filter.connect(rain_gain);
          rain_gain.connect(ac.destination);
          rain_src.start(t);

          // Howling wind voice
          const wind_src = ac.createBufferSource();
          wind_src.buffer = buf;
          wind_src.loop = true;
          const wind_filter = ac.createBiquadFilter();
          wind_filter.type = "bandpass";
          wind_filter.frequency.setValueAtTime(340, t);
          wind_filter.Q.setValueAtTime(3.2, t);
          const wind_gain = ac.createGain();
          wind_gain.gain.setValueAtTime(0.0001, t);

          wind_src.connect(wind_filter);
          wind_filter.connect(wind_gain);
          wind_gain.connect(ac.destination);
          wind_src.start(t);

          this.ambient_nodes =
          {
            rain_src,
            rain_filter,
            rain_gain,
            wind_src,
            wind_filter,
            wind_gain
          };
          started = true;
        }
        catch (err)
        {
          this.ambient_nodes = null;
          started = false;
        }
      }
    }

    return started;
  }

  /**
   * Modulates live rain and wind audio gains/frequencies according to `envelope` and `gust_level`.
   */
  Update_Ambient_Audio()
  {
    if (this.ambient_nodes && this.audio_ctx)
    {
      try
      {
        const t = this.audio_ctx.currentTime || 0;
        const vol = this.sound_enabled ? this.sound_volume * this.envelope : 0;
        const wind_mag = Math.abs(this.wind_val) * (0.65 + this.gust_level * 0.75);

        const rain_target = Math.max(0.0001, vol * (0.14 + this.gust_level * 0.06));
        const wind_target = Math.max(0.0001, vol * Math.min(0.24, 0.08 + wind_mag * 0.14));
        const wind_hz = 240 + Math.min(1.5, wind_mag) * 320;

        this.ambient_nodes.rain_gain.gain.setValueAtTime(rain_target, t);
        this.ambient_nodes.wind_gain.gain.setValueAtTime(wind_target, t);
        this.ambient_nodes.wind_filter.frequency.setValueAtTime(wind_hz, t);
      }
      catch (err)
      {
        // Ignore audio scheduling errors in restricted contexts
      }
    }
  }

  /**
   * Stops and disconnects any active continuous rain/wind ambient audio nodes.
   */
  Stop_Ambient_Sound()
  {
    if (typeof this.sound_fn === "function" && this.active)
    {
      this.sound_fn("rain_stop", {});
    }

    if (this.ambient_nodes)
    {
      const nodes = this.ambient_nodes;
      this.ambient_nodes = null;
      try
      {
        nodes.rain_src.stop();
        nodes.wind_src.stop();
      }
      catch (err)
      {
        // Ignore already-stopped nodes
      }
    }
  }

  /**
   * Plays a procedural storm event sound (`"thunder"` crack & rolling boom, or `"gust"` swell),
   * or delegates to `this.sound_fn` when configured.
   *
   * @param {"thunder"|"gust"} type - Storm audio event type.
   * @param {Object} [detail={}] - Event metadata (`intensity`, `strength`, `delay_ms`).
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
      const buf = this.Get_Noise_Buffer(ac);
      if (ac && buf && typeof ac.createBufferSource === "function" && typeof ac.createBiquadFilter === "function" && typeof ac.createGain === "function")
      {
        try
        {
          const t = ac.currentTime || 0;
          const vol = this.sound_volume;

          if (type === "thunder")
          {
            const power = DeAnimStorm.Clamp(typeof detail.intensity === "number" ? detail.intensity : 1, 0.4, 1.2);

            // Sharp electric crack
            const crack_src = ac.createBufferSource();
            crack_src.buffer = buf;
            const crack_filter = ac.createBiquadFilter();
            crack_filter.type = "bandpass";
            crack_filter.frequency.setValueAtTime(1150, t);
            crack_filter.frequency.exponentialRampToValueAtTime(180, t + 0.32);
            crack_filter.Q.setValueAtTime(0.8, t);
            const crack_env = ac.createGain();
            crack_env.gain.setValueAtTime(0.0001, t);
            crack_env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.42 * power), t + 0.012);
            crack_env.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
            crack_src.connect(crack_filter);
            crack_filter.connect(crack_env);
            crack_env.connect(ac.destination);
            crack_src.start(t);
            crack_src.stop(t + 0.4);

            // Deep rolling thunder rumble
            const rumble_src = ac.createBufferSource();
            rumble_src.buffer = buf;
            rumble_src.loop = true;
            const rumble_filter = ac.createBiquadFilter();
            rumble_filter.type = "lowpass";
            rumble_filter.frequency.setValueAtTime(210, t);
            rumble_filter.frequency.exponentialRampToValueAtTime(68, t + 2.1);
            const rumble_env = ac.createGain();
            rumble_env.gain.setValueAtTime(0.0001, t);
            rumble_env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.55 * power), t + 0.09);
            rumble_env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.24 * power), t + 0.65);
            rumble_env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.34 * power), t + 1.05);
            rumble_env.gain.exponentialRampToValueAtTime(0.0001, t + 2.35);
            rumble_src.connect(rumble_filter);
            rumble_filter.connect(rumble_env);
            rumble_env.connect(ac.destination);
            rumble_src.start(t);
            rumble_src.stop(t + 2.4);

            // Sub-bass thunder boom
            if (typeof ac.createOscillator === "function")
            {
              const sub = ac.createOscillator();
              const sub_env = ac.createGain();
              sub.type = "sine";
              sub.frequency.setValueAtTime(86, t);
              sub.frequency.exponentialRampToValueAtTime(34, t + 0.85);
              sub_env.gain.setValueAtTime(0.0001, t);
              sub_env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.32 * power), t + 0.04);
              sub_env.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
              sub.connect(sub_env);
              sub_env.connect(ac.destination);
              sub.start(t);
              sub.stop(t + 1.0);
            }

            played = true;
          }
          else if (type === "gust")
          {
            const strength = DeAnimStorm.Clamp(typeof detail.strength === "number" ? detail.strength : 1, 0.2, 1.5);
            const gust_src = ac.createBufferSource();
            gust_src.buffer = buf;
            const gust_filter = ac.createBiquadFilter();
            gust_filter.type = "bandpass";
            gust_filter.Q.setValueAtTime(3.8, t);
            gust_filter.frequency.setValueAtTime(280, t);
            gust_filter.frequency.exponentialRampToValueAtTime(640, t + 0.45);
            gust_filter.frequency.exponentialRampToValueAtTime(250, t + 1.25);
            const gust_env = ac.createGain();
            gust_env.gain.setValueAtTime(0.0001, t);
            gust_env.gain.linearRampToValueAtTime(Math.max(0.0001, vol * 0.16 * strength), t + 0.35);
            gust_env.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
            gust_src.connect(gust_filter);
            gust_filter.connect(gust_env);
            gust_env.connect(ac.destination);
            gust_src.start(t);
            gust_src.stop(t + 1.35);
            played = true;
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

Utils.Register_Element(DeAnimStorm);
export default DeAnimStorm;
