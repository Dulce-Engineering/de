/**
 * Sfx_Player synthesizes low-latency, polyphonic procedural sound effects for
 * Nauti-Cats using the Web Audio API (`AudioContext`). All mute and volume
 * preferences are read from and persisted through `Ctx` (`localStorage["nauti-cats"]`).
 *
 * Supported sound names:
 * - `"cannon_fire"` — Punchy nautical cannon thump and air pop.
 * - `"cat_rescue"` — Cheerful marimba/chime rescue note (scales up with `streak`).
 * - `"bounce_wood"` — Hollow wooden knock for barrel impacts.
 * - `"bounce_rock"` — Solid damped thud for rock, boulder, and jet housing impacts.
 * - `"bounce_wall"` — Soft springy bank-shot bounce for walls, borders, and cat-cat taps.
 * - `"clock_tick"` — Crisp wooden countdown tick during the final 10 seconds.
 * - `"level_win"` — Celebratory major-9th arpeggio fanfare on passing a level.
 * - `"level_fail"` — Playful descending cadence when finishing below minimum score.
 * - `"ui_click"` — Subtle wooden button tap.
 * - `"dialog_next"` — Warm two-note storybook chime indicating a new cutscene dialog frame.
 *
 * @property {Ctx|null} ctx - Shared Nauti-Cats context managing persisted state.
 * @property {AudioContext|null} audio_ctx - Lazily initialized Web Audio context.
 * @property {AudioBuffer|null} noise_buf - Cached white-noise buffer shared across percussive synths.
 * @property {number} volume - Fallback playback volume in `[0, 1]` when `ctx` is omitted.
 * @property {boolean} muted - Fallback mute flag when `ctx` is omitted.
 * @property {Map<string, number>} last_play_ms - Per-sound timestamps used for cooldown throttling.
 * @property {Function} create_audio_ctx - Factory returning a Web Audio `AudioContext` (or `null`).
 * @property {Function} now - Clock function returning current time in milliseconds.
 */
class Sfx_Player
{
  static COOLDOWN_MS =
  {
    cannon_fire: 40,
    cat_rescue: 35,
    bounce_wood: 55,
    bounce_rock: 55,
    bounce_wall: 55,
    clock_tick: 200,
    level_win: 300,
    level_fail: 300,
    ui_click: 30,
    dialog_next: 80
  };

  /**
   * Initializes an Sfx_Player instance bound to `ctx` (or standalone options).
   *
   * @param {Ctx|Object|null} [ctx=null] - Shared `Ctx` instance (or options object if `ctx` is omitted).
   * @param {Object} [options] - Optional configuration.
   * @param {number} [options.volume] - Optional initial volume in `[0, 1]` when `ctx` is omitted.
   * @param {Function} [options.create_audio_ctx] - Custom `AudioContext` factory (useful for tests).
   * @param {Function} [options.now] - Custom millisecond clock function (defaults to `Date.now`).
   */
  constructor(ctx = null, options = {})
  {
    const has_ctx = Boolean(ctx && typeof ctx.Get_State === "function");
    const cfg = has_ctx ? (options || {}) : (ctx && typeof ctx === "object" ? ctx : {});

    this.ctx = has_ctx ? ctx : null;
    this.audio_ctx = null;
    this.noise_buf = null;
    this.last_play_ms = new Map();
    this.create_audio_ctx = typeof cfg.create_audio_ctx === "function"
      ? cfg.create_audio_ctx
      : () => Sfx_Player.Create_Default_Audio_Context();
    this.now = typeof cfg.now === "function" ? cfg.now : () => Date.now();

    const saved = this.ctx ? this.ctx.Get_State() : null;
    this.volume = saved ? saved.sfx_volume : 0.7;
    this.muted = saved ? saved.muted : false;

    if (typeof cfg.volume === "number" && Number.isFinite(cfg.volume))
    {
      this.volume = Sfx_Player.Clamp(cfg.volume, 0, 1);
    }
  }

  /**
   * Clamps a numeric value into `[min_val, max_val]`.
   *
   * @param {number} value - Input value.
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
   * Creates a browser Web Audio `AudioContext` if supported in the current environment.
   *
   * @returns {AudioContext|null} New `AudioContext`, or `null` when unavailable.
   */
  static Create_Default_Audio_Context()
  {
    let res = null;
    try
    {
      const Audio_Ctx_Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (typeof Audio_Ctx_Ctor === "function")
      {
        res = new Audio_Ctx_Ctor();
      }
    }
    catch (err)
    {
      res = null;
    }

    return res;
  }

  /**
   * Returns the effective playback volume in `[0, 1]`, reading from `this.ctx` when attached.
   *
   * @returns {number} Effective SFX volume.
   */
  Get_Volume()
  {
    const res = this.ctx && typeof this.ctx.Get_Sfx_Volume === "function"
      ? this.ctx.Get_Sfx_Volume()
      : this.volume;

    return res;
  }

  /**
   * Updates the playback volume, clamped to `[0, 1]`, persisting through `this.ctx` when attached.
   *
   * @param {number} value - Target volume in `[0, 1]`.
   * @returns {number} Resulting volume value.
   */
  Set_Volume(value)
  {
    if (typeof value === "number" && Number.isFinite(value))
    {
      const clamped = Sfx_Player.Clamp(value, 0, 1);
      this.volume = this.ctx && typeof this.ctx.Set_Sfx_Volume === "function"
        ? this.ctx.Set_Sfx_Volume(clamped)
        : clamped;
    }

    return this.Get_Volume();
  }

  /**
   * Returns the effective mute flag, reading from `this.ctx` when attached.
   *
   * @returns {boolean} True when audio is muted.
   */
  Is_Muted()
  {
    const res = this.ctx && typeof this.ctx.Get_Muted === "function"
      ? this.ctx.Get_Muted()
      : this.muted;

    return res;
  }

  /**
   * Updates the mute flag, persisting through `this.ctx` when attached.
   *
   * @param {boolean} muted - True to mute, false to unmute.
   * @returns {boolean} Resulting mute flag.
   */
  Set_Muted(muted)
  {
    const next_muted = Boolean(muted);
    this.muted = this.ctx && typeof this.ctx.Set_Muted === "function"
      ? this.ctx.Set_Muted(next_muted)
      : next_muted;

    return this.muted;
  }

  /**
   * Lazily initializes and resumes the Web Audio `AudioContext` so browser autoplay
   * policies allow immediate playback on subsequent game events.
   *
   * @returns {AudioContext|null} Active `AudioContext`, or `null` if unsupported.
   */
  Unlock()
  {
    if (!this.audio_ctx)
    {
      this.audio_ctx = this.create_audio_ctx();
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
   * Returns a cached mono white-noise `AudioBuffer` for percussive synthesis,
   * creating it on first use.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @returns {AudioBuffer|null} Mono noise buffer, or `null` if unavailable.
   */
  Get_Noise_Buffer(ac)
  {
    if (!this.noise_buf && ac && typeof ac.createBuffer === "function")
    {
      const sr = ac.sampleRate || 48000;
      const len = Math.max(1, Math.round(sr * 0.4));
      const buf = ac.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let seed = 0x9e3779b9;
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
   * Checks whether `name` is currently throttled by its cooldown window, updating
   * the last-played timestamp when allowed.
   *
   * @param {string} name - Sound effect identifier.
   * @returns {boolean} True when playback is permitted; false if still cooling down.
   */
  Can_Play_Now(name)
  {
    const now_ms = this.now();
    const cooldown = Sfx_Player.COOLDOWN_MS[name] ?? 0;
    const prev_ms = this.last_play_ms.get(name);
    let allowed = true;

    if (cooldown > 0 && typeof prev_ms === "number" && (now_ms - prev_ms) < cooldown)
    {
      allowed = false;
    }
    else
    {
      this.last_play_ms.set(name, now_ms);
    }

    return allowed;
  }

  /**
   * Plays a named procedural sound effect if unmuted, volume > 0, not cooling down,
   * and Web Audio is available.
   *
   * @param {string} name - Sound effect identifier (e.g. `"cannon_fire"`, `"cat_rescue"`).
   * @param {Object} [opts={}] - Optional dynamic parameters (`intensity`, `streak`, etc.).
   * @returns {boolean} True if the sound effect was scheduled; false otherwise.
   */
  Play(name, opts = {})
  {
    let played = false;
    const vol = this.Get_Volume();

    if (typeof name === "string" && !this.Is_Muted() && vol > 0)
    {
      const recipe = this.Get_Recipe(name);
      if (recipe && this.Can_Play_Now(name))
      {
        const ac = this.Unlock();
        if (ac)
        {
          try
          {
            const intensity = typeof opts.intensity === "number" && Number.isFinite(opts.intensity)
              ? Sfx_Player.Clamp(opts.intensity, 0.1, 1.0)
              : 1.0;
            const gain = Sfx_Player.Clamp(vol * intensity, 0.001, 1.0);
            recipe.call(this, ac, ac.currentTime || 0, gain, opts);
            played = true;
          }
          catch (err)
          {
            played = false;
          }
        }
      }
    }

    return played;
  }

  /**
   * Looks up the synthesis handler method for the given sound name.
   *
   * @param {string} name - Sound effect identifier.
   * @returns {Function|null} Synthesis method, or `null` if unknown.
   */
  Get_Recipe(name)
  {
    const recipes =
    {
      cannon_fire: this.Synth_Cannon_Fire,
      cat_rescue: this.Synth_Cat_Rescue,
      bounce_wood: this.Synth_Bounce_Wood,
      bounce_rock: this.Synth_Bounce_Rock,
      bounce_wall: this.Synth_Bounce_Wall,
      clock_tick: this.Synth_Clock_Tick,
      level_win: this.Synth_Level_Win,
      level_fail: this.Synth_Level_Fail,
      ui_click: this.Synth_Ui_Click,
      dialog_next: this.Synth_Dialog_Next
    };
    const res = recipes[name] || null;

    return res;
  }

  // Synthesis Helpers ============================================================================

  /**
   * Schedules a single enveloped oscillator tone with optional frequency glide.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} start_time - Start time in `ac.currentTime` seconds.
   * @param {Object} cfg - Tone configuration (`type`, `freq_start`, `freq_end`, `dur`, `gain`, `attack`).
   */
  Schedule_Tone(ac, start_time, cfg)
  {
    const osc = ac.createOscillator();
    const env = ac.createGain();
    const dur = cfg.dur;
    const atk = cfg.attack ?? 0.005;
    const peak = Math.max(0.0001, cfg.gain);

    osc.type = cfg.type || "sine";
    osc.frequency.setValueAtTime(Math.max(20, cfg.freq_start), start_time);
    if (typeof cfg.freq_end === "number" && cfg.freq_end !== cfg.freq_start)
    {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, cfg.freq_end), start_time + dur);
    }

    env.gain.setValueAtTime(0.0001, start_time);
    env.gain.linearRampToValueAtTime(peak, start_time + atk);
    env.gain.exponentialRampToValueAtTime(0.0001, start_time + dur);

    osc.connect(env);
    env.connect(ac.destination);

    osc.start(start_time);
    osc.stop(start_time + dur + 0.015);
  }

  /**
   * Schedules a short filtered noise burst for percussive puffs and impacts.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} start_time - Start time in `ac.currentTime` seconds.
   * @param {Object} cfg - Noise configuration (`filter_type`, `freq_start`, `freq_end`, `q`, `dur`, `gain`).
   */
  Schedule_Noise(ac, start_time, cfg)
  {
    const buf = this.Get_Noise_Buffer(ac);
    if (buf && typeof ac.createBufferSource === "function" && typeof ac.createBiquadFilter === "function")
    {
      const src = ac.createBufferSource();
      const filter = ac.createBiquadFilter();
      const env = ac.createGain();
      const dur = cfg.dur;
      const peak = Math.max(0.0001, cfg.gain);

      src.buffer = buf;
      filter.type = cfg.filter_type || "bandpass";
      filter.Q.setValueAtTime(cfg.q ?? 1.2, start_time);
      filter.frequency.setValueAtTime(Math.max(40, cfg.freq_start), start_time);
      if (typeof cfg.freq_end === "number" && cfg.freq_end !== cfg.freq_start)
      {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.freq_end), start_time + dur);
      }

      env.gain.setValueAtTime(0.0001, start_time);
      env.gain.linearRampToValueAtTime(peak, start_time + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, start_time + dur);

      src.connect(filter);
      filter.connect(env);
      env.connect(ac.destination);

      src.start(start_time);
      src.stop(start_time + dur + 0.015);
    }
  }

  // Procedural Sound Recipes =====================================================================

  /**
   * Synthesizes a punchy nautical cannon thump with an airy launch pop.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   */
  Synth_Cannon_Fire(ac, t, gain)
  {
    this.Schedule_Tone(ac, t, {
      type: "sine",
      freq_start: 185,
      freq_end: 48,
      dur: 0.16,
      gain: gain * 0.72,
      attack: 0.003
    });
    this.Schedule_Tone(ac, t, {
      type: "triangle",
      freq_start: 340,
      freq_end: 560,
      dur: 0.055,
      gain: gain * 0.22,
      attack: 0.003
    });
    this.Schedule_Noise(ac, t, {
      filter_type: "bandpass",
      freq_start: 720,
      freq_end: 210,
      q: 1.1,
      dur: 0.13,
      gain: gain * 0.36
    });
  }

  /**
   * Synthesizes a cheerful rescue chime with a subtle upward pentatonic sparkle.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   * @param {Object} opts - Optional `{ streak }` integer for gentle pitch progression.
   */
  Synth_Cat_Rescue(ac, t, gain, opts)
  {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const idx = typeof opts?.streak === "number" && opts.streak >= 0
      ? Math.trunc(opts.streak) % pentatonic.length
      : 0;
    const base_hz = pentatonic[idx];

    this.Schedule_Tone(ac, t, {
      type: "sine",
      freq_start: base_hz,
      freq_end: base_hz * 1.01,
      dur: 0.16,
      gain: gain * 0.34,
      attack: 0.004
    });
    this.Schedule_Tone(ac, t + 0.055, {
      type: "triangle",
      freq_start: base_hz * 1.25,
      freq_end: base_hz * 1.5,
      dur: 0.22,
      gain: gain * 0.38,
      attack: 0.006
    });
  }

  /**
   * Synthesizes a hollow wooden knock for barrel impacts.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   */
  Synth_Bounce_Wood(ac, t, gain)
  {
    this.Schedule_Tone(ac, t, {
      type: "triangle",
      freq_start: 330,
      freq_end: 210,
      dur: 0.085,
      gain: gain * 0.44,
      attack: 0.002
    });
    this.Schedule_Tone(ac, t, {
      type: "sine",
      freq_start: 510,
      freq_end: 390,
      dur: 0.055,
      gain: gain * 0.24,
      attack: 0.002
    });
    this.Schedule_Noise(ac, t, {
      filter_type: "bandpass",
      freq_start: 1100,
      freq_end: 650,
      q: 2.0,
      dur: 0.035,
      gain: gain * 0.18
    });
  }

  /**
   * Synthesizes a solid damped stone thud for rock, boulder, and jet impacts.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   */
  Synth_Bounce_Rock(ac, t, gain)
  {
    this.Schedule_Tone(ac, t, {
      type: "sine",
      freq_start: 155,
      freq_end: 68,
      dur: 0.11,
      gain: gain * 0.50,
      attack: 0.002
    });
    this.Schedule_Noise(ac, t, {
      filter_type: "lowpass",
      freq_start: 520,
      freq_end: 180,
      q: 0.9,
      dur: 0.065,
      gain: gain * 0.26
    });
  }

  /**
   * Synthesizes a soft springy bank-shot bounce for walls, borders, and cat-cat taps.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   */
  Synth_Bounce_Wall(ac, t, gain)
  {
    this.Schedule_Tone(ac, t, {
      type: "sine",
      freq_start: 245,
      freq_end: 365,
      dur: 0.075,
      gain: gain * 0.34,
      attack: 0.003
    });
    this.Schedule_Tone(ac, t, {
      type: "triangle",
      freq_start: 490,
      freq_end: 320,
      dur: 0.045,
      gain: gain * 0.14,
      attack: 0.002
    });
  }

  /**
   * Synthesizes a crisp wooden countdown tick for the final 10 seconds.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   * @param {Object} opts - Optional `{ urgent }` flag for a slightly brighter final-3s tick.
   */
  Synth_Clock_Tick(ac, t, gain, opts)
  {
    const base_hz = opts?.urgent ? 1380 : 1080;
    this.Schedule_Tone(ac, t, {
      type: "sine",
      freq_start: base_hz,
      freq_end: base_hz * 0.82,
      dur: 0.045,
      gain: gain * 0.26,
      attack: 0.002
    });
  }

  /**
   * Synthesizes a warm celebratory major-9th arpeggio fanfare when passing a level.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   */
  Synth_Level_Win(ac, t, gain)
  {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    for (let i = 0; i < notes.length; i++)
    {
      const note_t = t + i * 0.085;
      const is_last = i === notes.length - 1;
      this.Schedule_Tone(ac, note_t, {
        type: "triangle",
        freq_start: notes[i],
        freq_end: notes[i],
        dur: is_last ? 0.55 : 0.24,
        gain: gain * (is_last ? 0.42 : 0.32),
        attack: 0.008
      });
      this.Schedule_Tone(ac, note_t, {
        type: "sine",
        freq_start: notes[i] * 2,
        freq_end: notes[i] * 2,
        dur: is_last ? 0.42 : 0.16,
        gain: gain * 0.12,
        attack: 0.006
      });
    }
  }

  /**
   * Synthesizes a gentle, playful descending cadence when finishing below `min_score`.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   */
  Synth_Level_Fail(ac, t, gain)
  {
    const notes = [392.0, 349.23, 329.63, 293.66];
    for (let i = 0; i < notes.length; i++)
    {
      const note_t = t + i * 0.14;
      const is_last = i === notes.length - 1;
      this.Schedule_Tone(ac, note_t, {
        type: "triangle",
        freq_start: notes[i],
        freq_end: is_last ? notes[i] * 0.92 : notes[i],
        dur: is_last ? 0.48 : 0.20,
        gain: gain * 0.34,
        attack: 0.01
      });
    }
  }

  /**
   * Synthesizes a subtle wooden UI click.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   */
  Synth_Ui_Click(ac, t, gain)
  {
    this.Schedule_Tone(ac, t, {
      type: "sine",
      freq_start: 740,
      freq_end: 420,
      dur: 0.035,
      gain: gain * 0.22,
      attack: 0.002
    });
  }

  /**
   * Synthesizes a warm, gentle two-note storybook chime to indicate a new dialog frame.
   *
   * @param {AudioContext} ac - Active Web Audio context.
   * @param {number} t - Scheduled start time in seconds.
   * @param {number} gain - Master scaled gain.
   */
  Synth_Dialog_Next(ac, t, gain)
  {
    this.Schedule_Tone(ac, t, {
      type: "sine",
      freq_start: 440,
      freq_end: 455,
      dur: 0.085,
      gain: gain * 0.24,
      attack: 0.004
    });
    this.Schedule_Tone(ac, t + 0.045, {
      type: "triangle",
      freq_start: 659.25,
      freq_end: 675,
      dur: 0.13,
      gain: gain * 0.22,
      attack: 0.005
    });
  }
}

export default Sfx_Player;
