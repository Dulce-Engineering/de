/**
 * Music_Player manages looping per-level background music using the standard
 * `HTMLAudioElement` API, persisting volume and mute preferences through `Ctx`
 * and preserving uninterrupted playback when consecutive levels share the same track.
 *
 * @property {Ctx|null} ctx - Shared Nauti-Cats context handling persisted game state.
 * @property {HTMLAudioElement|null} audio - Active audio element for the loaded track.
 * @property {string} curr_src - Currently loaded track URL/path (empty when silent).
 * @property {number} volume - Playback volume in `[0, 1]`.
 * @property {boolean} muted - True when background music is muted by the user.
 * @property {boolean} playing - True while playback is logically active (not paused/stopped).
 * @property {Function} create_audio - Factory function creating an audio element for a URL.
 */
class Music_Player
{
  /**
   * Initializes a Music_Player instance and restores saved volume and mute preferences
   * from `ctx` when provided.
   *
   * @param {Ctx|Object|null} [ctx=null] - Shared `Ctx` instance (or options object if `ctx` is omitted).
   * @param {Object} [options] - Optional configuration.
   * @param {number} [options.volume] - Optional initial playback volume in `[0, 1]`.
   * @param {Function} [options.create_audio] - Custom audio factory `(src) => audio` (useful for tests).
   */
  constructor(ctx = null, options = {})
  {
    const has_ctx = Boolean(ctx && typeof ctx.Get_State === "function");
    const cfg = has_ctx ? (options || {}) : (ctx && typeof ctx === "object" ? ctx : {});

    this.ctx = has_ctx ? ctx : null;
    this.audio = null;
    this.curr_src = "";
    this.playing = false;
    this.create_audio = typeof cfg.create_audio === "function"
      ? cfg.create_audio
      : (src) => new Audio(src);

    const saved_state = this.ctx ? this.ctx.Get_State() : null;
    this.volume = saved_state ? saved_state.music_volume : 0.4;
    this.muted = saved_state ? saved_state.muted : false;

    if (typeof cfg.volume === "number" && Number.isFinite(cfg.volume))
    {
      this.volume = this.Clamp_Volume(cfg.volume);
    }
  }

  /**
   * Clamps a numeric volume value into the valid `[0, 1]` range.
   *
   * @param {number} value - Raw volume value.
   * @returns {number} Clamped volume between `0` and `1`.
   */
  Clamp_Volume(value)
  {
    let res = value;
    if (res < 0)
    {
      res = 0;
    }
    else if (res > 1)
    {
      res = 1;
    }

    return res;
  }

  /**
   * Loads a music track URL/path for looping playback.
   * - If `src` is empty, stops and clears any active track.
   * - If `src` matches `this.curr_src`, keeps the existing audio element so playback
   *   position is preserved across levels sharing the same track.
   *
   * @param {string} src - Audio file URL/path (e.g. `"audio/harbor.mp3"`), or empty string for silence.
   * @returns {boolean} True if a new track was created or cleared; false if unchanged.
   */
  Load(src)
  {
    const next_src = typeof src === "string" ? src.trim() : "";
    let changed = false;

    if (next_src.length === 0)
    {
      if (this.audio || this.curr_src.length > 0)
      {
        this.Stop();
        this.audio = null;
        this.curr_src = "";
        changed = true;
      }
    }
    else if (next_src !== this.curr_src || !this.audio)
    {
      this.Stop();
      const audio = this.create_audio(next_src);
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = this.volume;
      audio.muted = this.muted;
      this.audio = audio;
      this.curr_src = next_src;
      changed = true;
    }

    return changed;
  }

  /**
   * Starts or resumes playback of the loaded track (optionally loading `src` first).
   * Gracefully ignores browser autoplay or missing-file rejections.
   *
   * @param {string} [src] - Optional audio file URL/path to load before playing.
   * @returns {Promise<boolean>} Resolves to `true` if playback started, `false` otherwise.
   */
  async Play(src)
  {
    if (src !== undefined)
    {
      this.Load(src);
    }

    let started = false;
    if (this.audio)
    {
      this.audio.volume = this.volume;
      this.audio.muted = this.muted;
      this.playing = true;

      try
      {
        const play_res = this.audio.play();
        if (play_res && typeof play_res.then === "function")
        {
          await play_res;
        }
        started = true;
      }
      catch (err)
      {
        started = false;
      }
    }
    else
    {
      this.playing = false;
    }

    return started;
  }

  /**
   * Pauses playback while retaining the current playback position.
   */
  Pause()
  {
    this.playing = false;
    if (this.audio && typeof this.audio.pause === "function")
    {
      this.audio.pause();
    }
  }

  /**
   * Stops playback and rewinds the active track back to the beginning.
   */
  Stop()
  {
    this.playing = false;
    if (this.audio)
    {
      if (typeof this.audio.pause === "function")
      {
        this.audio.pause();
      }
      this.audio.currentTime = 0;
    }
  }

  /**
   * Sets the playback volume, clamped to `[0, 1]`, and persists it via `this.ctx` when available.
   *
   * @param {number} value - Target volume between `0` (silent) and `1` (full).
   */
  Set_Volume(value)
  {
    if (typeof value === "number" && Number.isFinite(value))
    {
      const clamped = this.Clamp_Volume(value);
      this.volume = this.ctx && typeof this.ctx.Set_Music_Volume === "function"
        ? this.ctx.Set_Music_Volume(clamped)
        : clamped;

      if (this.audio)
      {
        this.audio.volume = this.volume;
      }
    }
  }

  /**
   * Sets the muted state, updates the active audio element, and persists via `this.ctx` when available.
   * If unmuting while playback is active and the element was paused, resumes playback.
   *
   * @param {boolean} muted - True to mute, false to unmute.
   * @returns {boolean} Resulting mute state.
   */
  Set_Muted(muted)
  {
    const next_muted = Boolean(muted);
    this.muted = this.ctx && typeof this.ctx.Set_Muted === "function"
      ? this.ctx.Set_Muted(next_muted)
      : next_muted;

    if (this.audio)
    {
      this.audio.muted = this.muted;
      if (!this.muted && this.playing && this.audio.paused)
      {
        this.Play();
      }
    }

    return this.muted;
  }

  /**
   * Toggles the muted state and persists the updated value.
   *
   * @returns {boolean} New mute state (`true` if now muted).
   */
  Toggle_Muted()
  {
    const res = this.Set_Muted(!this.muted);

    return res;
  }
}

export default Music_Player;
