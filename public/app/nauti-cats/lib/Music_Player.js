/**
 * Music_Player manages looping per-level background music using the standard
 * `HTMLAudioElement` API, persisting mute state in `localStorage` and preserving
 * uninterrupted playback when consecutive levels share the same track.
 *
 * @property {HTMLAudioElement|null} audio - Active audio element for the loaded track.
 * @property {string} curr_src - Currently loaded track URL/path (empty when silent).
 * @property {number} volume - Playback volume in `[0, 1]`.
 * @property {boolean} muted - True when background music is muted by the user.
 * @property {boolean} playing - True while playback is logically active (not paused/stopped).
 * @property {string} storage_key - `localStorage` key used to persist mute preference.
 * @property {Function} create_audio - Factory function creating an audio element for a URL.
 */
class Music_Player
{
  /**
   * Initializes a Music_Player instance and restores any saved mute preference.
   *
   * @param {Object} [options] - Optional configuration.
   * @param {number} [options.volume=0.5] - Initial playback volume in `[0, 1]`.
   * @param {string} [options.storage_key="nauti_cats_muted"] - `localStorage` key for mute state.
   * @param {Function} [options.create_audio] - Custom audio factory `(src) => audio` (useful for tests).
   */
  constructor(options = {})
  {
    this.audio = null;
    this.curr_src = "";
    this.volume = 0.5;
    this.playing = false;
    this.storage_key = options.storage_key ?? "nauti_cats_muted";
    this.create_audio = typeof options.create_audio === "function"
      ? options.create_audio
      : (src) => new Audio(src);

    if (typeof options.volume === "number")
    {
      this.Set_Volume(options.volume);
    }

    this.muted = this.Load_Muted_State();
  }

  /**
   * Reads the persisted mute preference from `localStorage`, defaulting to `false`.
   *
   * @returns {boolean} Stored mute preference.
   */
  Load_Muted_State()
  {
    let res = false;
    try
    {
      if (typeof localStorage !== "undefined")
      {
        res = localStorage.getItem(this.storage_key) === "true";
      }
    }
    catch (err)
    {
      res = false;
    }

    return res;
  }

  /**
   * Persists the current mute preference to `localStorage`.
   */
  Save_Muted_State()
  {
    try
    {
      if (typeof localStorage !== "undefined")
      {
        localStorage.setItem(this.storage_key, String(this.muted));
      }
    }
    catch (err)
    {
      // Ignore storage access restrictions
    }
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
   * Sets the playback volume, clamped to `[0, 1]`.
   *
   * @param {number} value - Target volume between `0` (silent) and `1` (full).
   */
  Set_Volume(value)
  {
    if (Number.isFinite(value))
    {
      let clamped = value;
      if (clamped < 0)
      {
        clamped = 0;
      }
      else if (clamped > 1)
      {
        clamped = 1;
      }

      this.volume = clamped;
      if (this.audio)
      {
        this.audio.volume = this.volume;
      }
    }
  }

  /**
   * Sets the muted state, updates the active audio element, and persists to `localStorage`.
   * If unmuting while playback is active and the element was paused, resumes playback.
   *
   * @param {boolean} muted - True to mute, false to unmute.
   * @returns {boolean} Resulting mute state.
   */
  Set_Muted(muted)
  {
    this.muted = Boolean(muted);
    this.Save_Muted_State();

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
