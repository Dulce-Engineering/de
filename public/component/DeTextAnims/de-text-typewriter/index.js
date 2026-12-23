import Utils from "../../../lib/Utils.js";

/**
 * DeTextTypewriter is a multi-line typewriter effect Web Component that reveals
 * text character-by-character at a configurable speed with an optional Web Audio
 * mechanical key-click sound effect.
 *
 * @customElement de-text-typewriter
 * @attribute {number} [speed=45] - Reveal delay in milliseconds per character.
 * @attribute {string} [sound] - Presence enables the built-in mechanical key-click sound effect.
 * @attribute {number} [sound-volume=0.35] - Sound effect volume in `[0, 1]`.
 * @attribute {string} [cursor] - Set to `"none"` to hide the blinking cursor caret.
 * @attribute {string} [auto-start="true"] - Set to `"false"` to prevent typing automatically on connect.
 * @property {string} full_text - Complete target text to be revealed.
 * @property {Array<string>} chars - Unicode-safe character array of `full_text`.
 * @property {number} curr_index - Number of characters currently revealed.
 * @property {boolean} typing - True while characters are actively being revealed.
 * @property {number|null} timer_id - Active step timeout handle.
 * @property {Function|null} sound_fn - Optional custom sound hook `(char, index) => void` overriding built-in synth.
 * @property {AudioContext|null} audio_ctx - Lazily initialized Web Audio context for key-click synthesis.
 * @property {HTMLSpanElement|null} text_elem - Element rendering revealed characters (`cid="text_elem"`).
 * @property {HTMLSpanElement|null} cursor_elem - Blinking caret element (`cid="cursor_elem"`).
 * @fires CustomEvent#char - Dispatched after each revealed character (`detail: { char, index, total }`).
 * @fires CustomEvent#complete - Dispatched when all characters have been revealed (`detail: { text }`).
 * @fires CustomEvent#stop - Dispatched when typing is halted early via `Stop()` (`detail: { text, revealed }`).
 */
class DeTextTypewriter extends HTMLElement
{
  static tname = "de-text-typewriter";
  static DEFAULT_SPEED_MS = 45;
  static DEFAULT_VOLUME = 0.35;

  /**
   * Lists observed HTML attributes that trigger `attributeChangedCallback`.
   *
   * @returns {Array<string>} Observed attribute names.
   */
  static get observedAttributes()
  {
    return ["speed", "sound", "sound-volume", "cursor"];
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
   * Initializes the DeTextTypewriter custom element and binds `On_` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.full_text = "";
    this.chars = [];
    this.curr_index = 0;
    this.typing = false;
    this.timer_id = null;
    this.resolve_type = null;
    this.rendered = false;
    this.speed_ms = DeTextTypewriter.DEFAULT_SPEED_MS;
    this.sound_enabled = false;
    this.sound_volume = DeTextTypewriter.DEFAULT_VOLUME;
    this.sound_fn = null;
    this.audio_ctx = null;
    this.create_audio_ctx = null;
    this.text_elem = null;
    this.cursor_elem = null;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Captures initial text content, syncs attributes, renders internal markup,
   * and starts typing unless `auto-start="false"`.
   */
  connectedCallback()
  {
    if (!this.rendered)
    {
      if (this.full_text.length === 0)
      {
        const raw = this.textContent || "";
        this.full_text = raw.trim();
      }
      this.Sync_Attributes();
      this.Render();
    }

    const auto_start = this.getAttribute("auto-start");
    if (auto_start !== "false" && this.full_text.length > 0)
    {
      this.Type(this.full_text);
    }
  }

  /**
   * Lifecycle callback invoked when the element is removed from the DOM.
   * Clears any pending timers cleanly.
   */
  disconnectedCallback()
  {
    this.Stop();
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
      if (name === "speed")
      {
        this.Apply_Speed_Attr(new_val);
      }
      else if (name === "sound")
      {
        this.sound_enabled = new_val !== null && new_val !== "false";
      }
      else if (name === "sound-volume")
      {
        this.Apply_Volume_Attr(new_val);
      }
      else if (name === "cursor")
      {
        this.Update_Cursor_Visibility();
      }
    }
  }

  // Properties ===================================================================================

  /**
   * Gets the full target text string.
   *
   * @returns {string} Full target text.
   */
  get text()
  {
    const res = this.full_text;

    return res;
  }

  /**
   * Sets new target text and immediately starts typing it from the beginning.
   *
   * @param {string} text_str - Target text to reveal.
   */
  set text(text_str)
  {
    const next_text = typeof text_str === "string" ? text_str : "";
    this.full_text = next_text;
    if (this.rendered)
    {
      this.Type(next_text);
    }
  }

  /**
   * Gets the reveal speed in milliseconds per character.
   *
   * @returns {number} Delay per character in milliseconds.
   */
  get speed()
  {
    const res = this.speed_ms;

    return res;
  }

  /**
   * Sets the reveal speed in milliseconds per character (minimum `1`).
   *
   * @param {number} ms - Delay per character in milliseconds.
   */
  set speed(ms)
  {
    const parsed = Number(ms);
    if (Number.isFinite(parsed) && parsed >= 1)
    {
      this.speed_ms = Math.round(parsed);
    }
  }

  /**
   * Gets whether the optional typing sound effect is enabled.
   *
   * @returns {boolean} True when key-click sound is enabled.
   */
  get sound()
  {
    const res = this.sound_enabled;

    return res;
  }

  /**
   * Enables or disables the optional typing sound effect.
   *
   * @param {boolean} enabled - True to enable sound, false to disable.
   */
  set sound(enabled)
  {
    this.sound_enabled = Boolean(enabled);
  }

  /**
   * Gets the typing sound effect volume in `[0, 1]`.
   *
   * @returns {number} Current sound volume.
   */
  get volume()
  {
    const res = this.sound_volume;

    return res;
  }

  /**
   * Sets the typing sound effect volume, clamped to `[0, 1]`.
   *
   * @param {number} value - Target volume between `0` and `1`.
   */
  set volume(value)
  {
    const parsed = Number(value);
    if (Number.isFinite(parsed))
    {
      this.sound_volume = DeTextTypewriter.Clamp(parsed, 0, 1);
    }
  }

  // Attribute Helpers ============================================================================

  /**
   * Synchronizes `speed`, `sound`, and `sound-volume` properties from HTML attributes.
   */
  Sync_Attributes()
  {
    if (this.hasAttribute("speed"))
    {
      this.Apply_Speed_Attr(this.getAttribute("speed"));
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
   * Parses and applies the `speed` attribute value.
   *
   * @param {string|null} val - Raw attribute string.
   */
  Apply_Speed_Attr(val)
  {
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed >= 1)
    {
      this.speed_ms = Math.round(parsed);
    }
    else
    {
      this.speed_ms = DeTextTypewriter.DEFAULT_SPEED_MS;
    }
  }

  /**
   * Parses and applies the `sound-volume` attribute value.
   *
   * @param {string|null} val - Raw attribute string.
   */
  Apply_Volume_Attr(val)
  {
    const parsed = Number(val);
    if (Number.isFinite(parsed))
    {
      this.sound_volume = DeTextTypewriter.Clamp(parsed, 0, 1);
    }
    else
    {
      this.sound_volume = DeTextTypewriter.DEFAULT_VOLUME;
    }
  }

  // Rendering ====================================================================================

  /**
   * Renders the internal text and blinking cursor elements and binds `cid` shortcuts.
   */
  Render()
  {
    const text_elem = document.createElement("span");
    text_elem.setAttribute("cid", "text_elem");
    text_elem.classList.add("text");

    const cursor_elem = document.createElement("span");
    cursor_elem.setAttribute("cid", "cursor_elem");
    cursor_elem.classList.add("cursor");
    cursor_elem.setAttribute("aria-hidden", "true");

    this.replaceChildren(text_elem, cursor_elem);
    Utils.Set_Id_Shortcuts(this, this, "cid");
    this.rendered = true;
    this.Update_Cursor_Visibility();
  }

  /**
   * Shows or hides the blinking cursor element based on the `cursor` attribute.
   */
  Update_Cursor_Visibility()
  {
    if (this.cursor_elem)
    {
      const hide_cursor = this.getAttribute("cursor") === "none";
      this.cursor_elem.hidden = hide_cursor;
    }
  }

  // Playback Controls ============================================================================

  /**
   * Starts revealing `text_str` (or `this.full_text` when omitted) character-by-character.
   *
   * @param {string|null} [text_str=null] - Optional text to type.
   * @returns {Promise<boolean>} Resolves to `true` when completed, or `false` if stopped early.
   */
  Type(text_str = null)
  {
    this.Stop();

    if (!this.rendered)
    {
      this.Render();
    }

    if (typeof text_str === "string")
    {
      this.full_text = text_str;
    }

    this.chars = Array.from(this.full_text);
    this.curr_index = 0;

    if (this.text_elem)
    {
      this.text_elem.textContent = "";
    }

    let promise = Promise.resolve(true);

    if (this.chars.length === 0)
    {
      this.typing = false;
      this.classList.remove("typing");
      this.dispatchEvent(new CustomEvent("complete", { detail: { text: "" } }));
    }
    else
    {
      this.typing = true;
      this.classList.add("typing");

      promise = new Promise((resolve) =>
      {
        this.resolve_type = resolve;
        this.Schedule_Next_Char();
      });
    }

    return promise;
  }

  /**
   * Immediately reveals all remaining characters and completes the active typing sequence.
   */
  Finish()
  {
    this.Clear_Timer();

    if (!this.rendered)
    {
      this.Render();
    }

    this.curr_index = this.chars.length;
    if (this.text_elem)
    {
      this.text_elem.textContent = this.full_text;
    }

    if (this.typing)
    {
      this.Complete_Typing(true);
    }
  }

  /**
   * Stops typing at the currently revealed character without revealing the remainder.
   */
  Stop()
  {
    if (this.typing || this.timer_id !== null)
    {
      this.Clear_Timer();
      this.Complete_Typing(false);
    }
  }

  /**
   * Stops any active typing and clears the displayed text back to empty.
   */
  Reset()
  {
    this.Stop();
    this.curr_index = 0;
    if (this.text_elem)
    {
      this.text_elem.textContent = "";
    }
  }

  /**
   * Schedules the next character reveal step using `this.speed_ms`.
   */
  Schedule_Next_Char()
  {
    this.Clear_Timer();
    this.timer_id = setTimeout(this.On_Step_Char, this.speed_ms);
  }

  /**
   * Clears any pending reveal step timeout.
   */
  Clear_Timer()
  {
    if (this.timer_id !== null)
    {
      clearTimeout(this.timer_id);
      this.timer_id = null;
    }
  }

  /**
   * Reveals the next character, triggers the optional key-click sound, and either
   * schedules the following step or completes the sequence.
   */
  On_Step_Char()
  {
    this.timer_id = null;

    if (this.typing)
    {
      if (this.curr_index < this.chars.length)
      {
        const ch = this.chars[this.curr_index];
        const char_index = this.curr_index;
        this.curr_index++;

        if (this.text_elem)
        {
          this.text_elem.textContent += ch;
        }

        if (this.sound_enabled && !/^\s$/.test(ch))
        {
          this.Play_Key_Sound(ch, char_index);
        }

        this.dispatchEvent(new CustomEvent("char",
        {
          detail:
          {
            char: ch,
            index: char_index,
            total: this.chars.length
          }
        }));

        if (this.curr_index < this.chars.length)
        {
          this.Schedule_Next_Char();
        }
        else
        {
          this.Complete_Typing(true);
        }
      }
      else
      {
        this.Complete_Typing(true);
      }
    }
  }

  /**
   * Finalizes typing state, resolves any pending `Type()` promise, and dispatches
   * `"complete"` or `"stop"`.
   *
   * @param {boolean} completed - True when all characters were revealed; false when stopped early.
   */
  Complete_Typing(completed)
  {
    this.typing = false;
    this.classList.remove("typing");

    const resolve = this.resolve_type;
    this.resolve_type = null;
    if (typeof resolve === "function")
    {
      resolve(Boolean(completed));
    }

    if (completed)
    {
      this.dispatchEvent(new CustomEvent("complete", { detail: { text: this.full_text } }));
    }
    else
    {
      const revealed = this.chars.slice(0, this.curr_index).join("");
      this.dispatchEvent(new CustomEvent("stop", { detail: { text: this.full_text, revealed } }));
    }
  }

  // Optional Key-Click Sound Synthesis ===========================================================

  /**
   * Lazily creates and resumes the Web Audio `AudioContext` used for optional key clicks.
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
   * Plays a crisp, subtle mechanical typewriter key-click for the revealed character,
   * or invokes `this.sound_fn` when a custom sound handler is supplied.
   *
   * @param {string} ch - Character just revealed.
   * @param {number} index - Zero-based character index.
   * @returns {boolean} True if a sound was triggered; false otherwise.
   */
  Play_Key_Sound(ch, index)
  {
    let played = false;

    if (typeof this.sound_fn === "function")
    {
      this.sound_fn(ch, index);
      played = true;
    }
    else if (this.sound_volume > 0)
    {
      const ac = this.Unlock_Audio();
      if (ac && typeof ac.createOscillator === "function" && typeof ac.createGain === "function")
      {
        try
        {
          const t = ac.currentTime || 0;
          const jitter = ((ch.charCodeAt(0) + index * 7) % 11) - 5;
          const base_hz = 1150 + jitter * 35;
          const peak = Math.max(0.0001, this.sound_volume * 0.22);

          const osc = ac.createOscillator();
          const env = ac.createGain();

          osc.type = "triangle";
          osc.frequency.setValueAtTime(base_hz, t);
          osc.frequency.exponentialRampToValueAtTime(280, t + 0.024);

          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(peak, t + 0.002);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);

          osc.connect(env);
          env.connect(ac.destination);

          osc.start(t);
          osc.stop(t + 0.032);
          played = true;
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

Utils.Register_Element(DeTextTypewriter);
export default DeTextTypewriter;
