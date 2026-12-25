import Ctx from "../lib/Ctx.js?v=1";
import "../../../component/DeTextAnims/de-text-typewriter/index.js?v=1";

/**
 * Nc_Cutscene is a portrait-based story cutscene overlay Web Component for Nauti-Cats.
 * Loads a JSON array of dialog frames (or plays an in-memory array), displays each
 * character portrait and dialog in sequence with a character-length-based auto-advance
 * timer bar, and supports click/tap, Space, and Tab to advance early.
 *
 * Frame object schema:
 * - `speaker` {string} — Character display name.
 * - `image` {string} — Path/URL to character portrait image.
 * - `text` {string} — Dialog line for this frame.
 * - `side` {"left"|"right"|"center"} [side="left"] — Portrait alignment.
 *
 * @customElement nc-cutscene
 * @attribute {string} [hide-counter] - Presence hides the frame counter label (`counter_elem`).
 * @attribute {string} [hide-timer] - Presence hides the bottom progress timer track (`timer_track_elem`).
 * @attribute {string} [hide-hint] - Presence hides the advance hint text (`hint_elem`).
 * @property {Ctx} ctx - Shared Nauti-Cats context handle.
 * @property {Sfx_Player} sfx - Sound effects player used for new-dialog frame cues.
 * @property {boolean} active - True while a cutscene sequence is loading or playing.
 * @property {boolean} loading - True while character portraits are preloading prior to frame 0.
 * @property {Array<Object>} frames - Active sequence of cutscene frames.
 * @property {number} curr_index - Zero-based index of the currently displayed frame.
 * @property {number|null} timer_id - Active auto-advance timeout handle.
 * @property {number} play_token - Monotonic token used to cancel stale async preload completions.
 * @property {Map<string, HTMLImageElement>} preloaded_imgs - Decoded `<img>` cache keyed by image URL.
 * @property {Function|null} resolve_play - Pending Promise resolver for the active `Play()` call.
 * @property {HTMLElement} loading_elem - Loading indicator shown while portraits preload (`cid="loading_elem"`).
 * @property {HTMLElement} card_elem - Main cutscene dialog card (`cid="card_elem"`).
 * @property {HTMLElement} portrait_wrap - Container aligning the portrait (`cid="portrait_wrap"`).
 * @property {HTMLImageElement} portrait_img - Character portrait image element (`cid="portrait_img"`).
 * @property {HTMLElement} speaker_elem - Speaker name heading (`cid="speaker_elem"`).
 * @property {HTMLElement} counter_elem - Frame counter label (`cid="counter_elem"`).
 * @property {DeTextTypewriter} typewriter_elem - Typewriter dialog text component (`cid="typewriter_elem"`).
 * @property {HTMLElement} hint_elem - Advance hint label (`cid="hint_elem"`).
 * @property {HTMLElement} timer_track_elem - Bottom timer progress track container (`cid="timer_track_elem"`).
 * @property {HTMLElement} timer_fill_elem - Animated timer progress bar fill (`cid="timer_fill_elem"`).
 * @fires CustomEvent#frame - Dispatched whenever a frame becomes visible (`detail: { index, total, frame, delay_ms }`).
 * @fires CustomEvent#complete - Dispatched when the final frame completes naturally or via advance.
 * @fires CustomEvent#stop - Dispatched when playback is interrupted via `Stop()`.
 */
class Nc_Cutscene extends HTMLElement
{
  static tname = "nc-cutscene";
  static MIN_DELAY_MS = 2200;
  static BASE_DELAY_MS = 1000;
  static MS_PER_CHAR = 200;
  static TYPEWRITER_SPEED_MS = 32;

  /**
   * Lists observed HTML attributes that trigger `attributeChangedCallback`.
   *
   * @returns {Array<string>} Observed attribute names.
   */
  static get observedAttributes()
  {
    return ["hide-counter", "hide-timer", "hide-hint"];
  }

  /**
   * Computes the display duration in milliseconds for a frame based on text length.
   *
   * @param {string} text - Dialog text of the frame.
   * @returns {number} Calculated delay in milliseconds.
   */
  static Calc_Delay_Ms(text)
  {
    const len = typeof text === "string" ? text.trim().length : 0;
    const res = Math.max(
      Nc_Cutscene.MIN_DELAY_MS,
      Math.round(len * Nc_Cutscene.MS_PER_CHAR + Nc_Cutscene.BASE_DELAY_MS)
    );

    return res;
  }

  /**
   * Initializes the Nc_Cutscene custom element.
   */
  constructor()
  {
    super();
    this.ctx = new Ctx();
    this.sfx = new this.ctx.Sfx_Player(this.ctx);
    this.ctx.Utils.Bind(this, "On_");
    this.active = false;
    this.loading = false;
    this.frames = [];
    this.curr_index = -1;
    this.timer_id = null;
    this.play_token = 0;
    this.preloaded_imgs = new Map();
    this.resolve_play = null;
    this.rendered = false;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   */
  connectedCallback()
  {
    this.hidden = true;
    this.Render();
  }

  /**
   * Lifecycle callback invoked when the element is removed from the DOM.
   * Cleans up any active timers and window keyboard listeners.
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
    if (old_val !== new_val && this.rendered)
    {
      if (name === "hide-counter" || name === "hide-timer" || name === "hide-hint")
      {
        this.Update_Visibility();
      }
    }
  }

  /**
   * Synchronizes visibility of the frame counter, timer track, and advance hint from HTML attributes.
   */
  Update_Visibility()
  {
    if (this.counter_elem)
    {
      const hide_counter = this.hasAttribute("hide-counter") && this.getAttribute("hide-counter") !== "false";
      this.counter_elem.hidden = hide_counter;
    }

    if (this.timer_track_elem)
    {
      const hide_timer = this.hasAttribute("hide-timer") && this.getAttribute("hide-timer") !== "false";
      this.timer_track_elem.hidden = hide_timer;
    }

    if (this.hint_elem)
    {
      const hide_hint = this.hasAttribute("hide-hint") && this.getAttribute("hide-hint") !== "false";
      this.hint_elem.hidden = hide_hint;
    }
  }

  /**
   * Renders the cutscene overlay markup, binds `cid` shortcuts, and wires click navigation.
   */
  Render()
  {
    this.innerHTML = `
      <div cid="loading_elem" class="nc-cutscene-loading" role="status" aria-live="polite" hidden>Loading story...</div>
      <div cid="card_elem" class="nc-cutscene-card" role="dialog" aria-live="polite" aria-label="Story cutscene">
        <div cid="portrait_wrap" class="nc-cutscene-portrait-wrap side-left">
          <img cid="portrait_img" class="nc-cutscene-portrait" alt="">
        </div>
        <div class="nc-cutscene-content">
          <div class="nc-cutscene-header">
            <h2 cid="speaker_elem" class="nc-cutscene-speaker"></h2>
            <span cid="counter_elem" class="nc-cutscene-counter"></span>
          </div>
          <div class="nc-cutscene-text">
            <de-text-typewriter cid="typewriter_elem" auto-start="false" speed="${Nc_Cutscene.TYPEWRITER_SPEED_MS}"></de-text-typewriter>
          </div>
          <div cid="hint_elem" class="nc-cutscene-hint">Click, Space, or Tab to advance</div>
        </div>
        <div cid="timer_track_elem" class="nc-cutscene-timer-track">
          <div cid="timer_fill_elem" class="nc-cutscene-timer-fill"></div>
        </div>
      </div>
    `;

    this.ctx.Utils.Set_Id_Shortcuts(this, this, "cid");
    this.addEventListener("click", this.On_Click);
    this.rendered = true;
    this.Update_Visibility();
  }

  /**
   * Fetches a cutscene JSON file (array of frame objects) and plays it.
   *
   * @param {string} url - URL of the cutscene JSON file.
   * @returns {Promise<boolean>} Resolves to `true` when completed, or `false` if stopped or empty.
   */
  async Play_Url(url)
  {
    let res = false;
    if (typeof url === "string" && url.trim().length > 0)
    {
      const response = await fetch(url);
      if (!response.ok)
      {
        throw new Error(`Failed to load cutscene "${url}": HTTP ${response.status}`);
      }
      const frames = await response.json();
      res = await this.Play(frames);
    }

    return res;
  }

  /**
   * Preloads and decodes a single portrait image URL, caching the ready `HTMLImageElement`
   * in `this.preloaded_imgs` so frame swaps never re-fetch or display a stale character.
   *
   * @param {string} url - Portrait image URL/path.
   * @returns {Promise<HTMLImageElement|null>} Resolves to the cached image element once loaded/decoded (or settled on error).
   */
  Preload_Image(url)
  {
    let promise = Promise.resolve(null);
    const clean_url = typeof url === "string" ? url.trim() : "";

    if (clean_url.length > 0)
    {
      if (this.preloaded_imgs.has(clean_url))
      {
        promise = Promise.resolve(this.preloaded_imgs.get(clean_url));
      }
      else
      {
        const img = new Image();
        img.className = "nc-cutscene-portrait";
        img.decoding = "async";
        img.alt = "";

        promise = new Promise((resolve) =>
        {
          const on_done = () =>
          {
            img.removeEventListener("load", on_load);
            img.removeEventListener("error", on_error);
            this.preloaded_imgs.set(clean_url, img);
            resolve(img);
          };
          const on_load = () =>
          {
            if (typeof img.decode === "function")
            {
              img.decode().catch(() => {}).finally(on_done);
            }
            else
            {
              on_done();
            }
          };
          const on_error = () =>
          {
            img.removeEventListener("load", on_load);
            img.removeEventListener("error", on_error);
            resolve(null);
          };

          img.addEventListener("load", on_load, { once: true });
          img.addEventListener("error", on_error, { once: true });
          img.src = clean_url;

          if (img.complete && img.naturalWidth > 0)
          {
            on_load();
          }
        });
      }
    }

    return promise;
  }

  /**
   * Preloads and decodes every unique portrait image referenced by `frames` in parallel.
   *
   * @param {Array<Object>} frames - Cutscene frames to preload images for.
   * @returns {Promise<Array<HTMLImageElement|null>>} Resolves once all unique images have settled.
   */
  Preload_Images(frames)
  {
    const seen = new Set();
    const tasks = [];

    if (Array.isArray(frames))
    {
      for (let i = 0; i < frames.length; i++)
      {
        const raw = frames[i]?.image;
        const url = typeof raw === "string" ? raw.trim() : "";
        if (url.length > 0 && !seen.has(url))
        {
          seen.add(url);
          tasks.push(this.Preload_Image(url));
        }
      }
    }

    const res = Promise.all(tasks);

    return res;
  }

  /**
   * Preloads all frame portraits and plays an ordered array of cutscene frames
   * from start to finish.
   *
   * @param {Array<Object>} frames - Ordered list of cutscene frame objects.
   * @returns {Promise<boolean>} Resolves to `true` on completion, `false` if stopped early or empty.
   */
  Play(frames)
  {
    this.Stop();

    let promise = Promise.resolve(false);
    if (Array.isArray(frames) && frames.length > 0)
    {
      if (!this.rendered)
      {
        this.Render();
      }

      const token = ++this.play_token;
      this.frames = frames;
      this.curr_index = -1;
      this.active = true;
      this.loading = true;
      this.hidden = false;
      this.card_elem.hidden = true;
      this.loading_elem.hidden = false;
      window.addEventListener("keydown", this.On_Keydown);

      promise = new Promise((resolve) =>
      {
        this.resolve_play = resolve;
        this.Preload_Images(frames).then(() =>
        {
          if (this.active && token === this.play_token)
          {
            this.loading = false;
            this.loading_elem.hidden = true;
            this.card_elem.hidden = false;
            this.Show_Frame(0);
          }
        });
      });
    }

    return promise;
  }

  /**
   * Displays the frame at `index`, starts its character-length auto-advance timer,
   * and animates the progress timer bar.
   *
   * @param {number} index - Zero-based frame index to display.
   */
  Show_Frame(index)
  {
    this.Clear_Timer();

    if (index >= this.frames.length)
    {
      this.Finish(true);
    }
    else
    {
      const frame = this.frames[index] || {};
      const speaker = typeof frame.speaker === "string" ? frame.speaker.trim() : "";
      const text = typeof frame.text === "string" ? frame.text : "";
      const image = typeof frame.image === "string" ? frame.image.trim() : "";
      const side = frame.side === "right" || frame.side === "center" ? frame.side : "left";
      const delay_ms = Nc_Cutscene.Calc_Delay_Ms(text);

      this.curr_index = index;
      this.speaker_elem.innerText = speaker;
      this.speaker_elem.hidden = speaker.length === 0;
      this.counter_elem.innerText = `${index + 1} / ${this.frames.length}`;

      this.portrait_wrap.classList.remove("side-left", "side-right", "side-center");
      this.portrait_wrap.classList.add(`side-${side}`);

      if (image.length > 0)
      {
        let img = this.preloaded_imgs.get(image);
        if (!img)
        {
          img = new Image();
          img.className = "nc-cutscene-portrait";
          img.src = image;
          this.preloaded_imgs.set(image, img);
        }
        img.alt = speaker || "Character portrait";
        this.portrait_img = img;
        this.portrait_wrap.replaceChildren(img);
        this.portrait_wrap.hidden = false;
      }
      else
      {
        this.portrait_wrap.replaceChildren();
        this.portrait_img = null;
        this.portrait_wrap.hidden = true;
      }

      this.Sync_Audio_Settings();
      this.sfx?.Play?.("dialog_next");
      this.typewriter_elem.Type(text);

      this.Start_Timer_Bar(delay_ms);
      this.timer_id = window.setTimeout(this.On_Timer_Elapsed, delay_ms);

      this.dispatchEvent(new CustomEvent("frame",
      {
        detail:
        {
          index,
          total: this.frames.length,
          frame,
          delay_ms
        }
      }));
    }
  }

  /**
   * Resets and starts the CSS linear transition on the bottom timer bar for `delay_ms`.
   *
   * @param {number} delay_ms - Duration in milliseconds for the timer bar to empty.
   */
  Start_Timer_Bar(delay_ms)
  {
    if (this.timer_fill_elem)
    {
      this.timer_fill_elem.style.transition = "none";
      this.timer_fill_elem.style.width = "100%";
      void this.timer_fill_elem.offsetWidth;
      this.timer_fill_elem.style.transition = `width ${delay_ms}ms linear`;
      this.timer_fill_elem.style.width = "0%";
    }
  }

  /**
   * Clears any pending auto-advance timeout.
   */
  Clear_Timer()
  {
    if (this.timer_id !== null)
    {
      window.clearTimeout(this.timer_id);
      this.timer_id = null;
    }
  }

  /**
   * Synchronizes the typewriter component's sound toggle and volume with `this.ctx`.
   */
  Sync_Audio_Settings()
  {
    if (this.typewriter_elem)
    {
      const state = this.ctx.Get_State();
      this.typewriter_elem.sound = !state.muted && state.sfx_volume > 0;
      this.typewriter_elem.volume = state.sfx_volume;
    }
  }

  /**
   * Advances cutscene interaction: if the active frame is still typing, reveals
   * its full text immediately; otherwise advances to the next frame.
   */
  Next()
  {
    if (this.active && !this.loading)
    {
      this.sfx?.Unlock?.();
      this.typewriter_elem?.Unlock_Audio?.();

      if (this.typewriter_elem?.typing)
      {
        this.typewriter_elem.Finish();
      }
      else
      {
        this.Show_Frame(this.curr_index + 1);
      }
    }
  }

  /**
   * Stops playback immediately, hides the overlay, and resolves any active `Play()` promise with `false`.
   */
  Stop()
  {
    if (this.active)
    {
      this.Finish(false);
    }
  }

  /**
   * Shared teardown for completing or stopping playback cleanly.
   *
   * @param {boolean} completed - True if playback reached the end; false if stopped early.
   */
  Finish(completed)
  {
    this.play_token++;
    this.Clear_Timer();
    this.typewriter_elem?.Stop?.();
    window.removeEventListener("keydown", this.On_Keydown);

    this.active = false;
    this.loading = false;
    this.frames = [];
    this.curr_index = -1;
    this.hidden = true;
    if (this.loading_elem)
    {
      this.loading_elem.hidden = true;
    }
    if (this.card_elem)
    {
      this.card_elem.hidden = false;
    }

    const resolve = this.resolve_play;
    this.resolve_play = null;
    if (typeof resolve === "function")
    {
      resolve(Boolean(completed));
    }

    this.dispatchEvent(new CustomEvent(completed ? "complete" : "stop"));
  }

  /**
   * Handles auto-advance timeout completion for the active frame.
   */
  On_Timer_Elapsed()
  {
    this.timer_id = null;
    if (this.active)
    {
      this.Show_Frame(this.curr_index + 1);
    }
  }

  /**
   * Handles click/tap anywhere on the cutscene overlay to advance to the next frame.
   */
  On_Click()
  {
    this.Next();
  }

  /**
   * Handles Space and Tab keyboard presses to advance frames while no modal dialog is open.
   *
   * @param {KeyboardEvent} event - Keydown event on `window`.
   */
  On_Keydown(event)
  {
    const has_open_dialog = Boolean(document.querySelector("dialog[open]"));
    if (this.active && !has_open_dialog)
    {
      const is_advance_key =
        event.code === "Space" ||
        event.key === " " ||
        event.key === "Tab";
      if (is_advance_key)
      {
        event.preventDefault();
        this.Next();
      }
    }
  }
}

Ctx.Utils.Register_Element(Nc_Cutscene);
