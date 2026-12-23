import Utils from "../../../lib/Utils.js?v=1";

/**
 * Nc_Header is the common Nauti-Cats page header Web Component displaying the
 * application title link, optional active level name, optional music mute button,
 * and Ko-fi support button.
 *
 * @customElement nc-header
 * @attribute {string} [title-text="Nauti-Cats"] - Application title displayed on the left.
 * @attribute {string} [home-href="index.html"] - Destination URL for the title link (empty string disables link).
 * @attribute {string} [level-name=""] - Active level name displayed beside the application title.
 * @attribute {string} [show-mute] - Presence shows the music mute/unmute toggle button.
 * @property {HTMLAnchorElement} title_elem - Title link element (`cid="title_elem"`).
 * @property {HTMLSpanElement} level_name_elem - Element displaying the active level name (`cid="level_name_elem"`).
 * @property {HTMLButtonElement} mute_btn - Music mute/unmute button (`cid="mute_btn"`).
 * @property {SVGElement} icon_unmuted - Speaker-on icon inside `mute_btn` (`cid="icon_unmuted"`).
 * @property {SVGElement} icon_muted - Speaker-muted icon inside `mute_btn` (`cid="icon_muted"`).
 * @property {HTMLAnchorElement} kofi_elem - Ko-fi support link element (`cid="kofi_elem"`).
 * @fires CustomEvent#toggle-mute - Dispatched when the user clicks the mute toggle button.
 */
class Nc_Header extends HTMLElement
{
  static tname = "nc-header";

  /**
   * Lists observed HTML attributes that trigger `attributeChangedCallback`.
   *
   * @returns {Array<string>} Observed attribute names.
   */
  static get observedAttributes()
  {
    return ["title-text", "home-href", "level-name", "show-mute"];
  }

  /**
   * Initializes the Nc_Header custom element.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.rendered = false;
    this.pending_level_name = null;
    this.muted = false;
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Sets landmark role if unset and renders the header markup.
   */
  connectedCallback()
  {
    if (!this.hasAttribute("role"))
    {
      this.setAttribute("role", "banner");
    }

    this.Render();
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
      if (name === "title-text" || name === "home-href")
      {
        this.Update_Title();
      }
      else if (name === "level-name")
      {
        this.Set_Level_Name(new_val || "");
      }
      else if (name === "show-mute")
      {
        this.Update_Mute_Visibility();
      }
    }
  }

  /**
   * Gets the currently displayed level name.
   *
   * @returns {string} Active level name or empty string.
   */
  get level_name()
  {
    let res = "";
    if (this.level_name_elem)
    {
      res = this.level_name_elem.innerText;
    }
    else if (typeof this.pending_level_name === "string")
    {
      res = this.pending_level_name;
    }
    else if (this.hasAttribute("level-name"))
    {
      res = this.getAttribute("level-name") || "";
    }

    return res;
  }

  /**
   * Sets the displayed level name and hides the label when empty.
   *
   * @param {string} value - Level name to display.
   */
  set level_name(value)
  {
    this.Set_Level_Name(value);
  }

  /**
   * Renders the header markup, binds `cid` shortcuts, and applies initial attribute values.
   */
  Render()
  {
    this.innerHTML = `
      <div class="header-title">
        <a cid="title_elem" class="app-title" href="index.html">Nauti-Cats</a>
        <span cid="level_name_elem" class="level-name" hidden></span>
      </div>
      <div class="header-actions">
        <button cid="mute_btn" type="button" class="mute-btn" title="Mute music" aria-label="Mute music" aria-pressed="false" hidden>
          <svg cid="icon_unmuted" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.49 4.49 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z"/>
          </svg>
          <svg cid="icon_muted" viewBox="0 0 24 24" aria-hidden="true" hidden>
            <path d="M16.5 12a4.5 4.5 0 0 0-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
          </svg>
        </button>
        <a
          cid="kofi_elem"
          title="Support me on ko-fi.com"
          class="kofi-button"
          href="https://ko-fi.com/Q8R825A1ZQ"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src="/images-de/ko-fi/blue.webp" alt="Ko-fi support">
        </a>
      </div>
    `;

    Utils.Set_Id_Shortcuts(this, this, "cid");
    this.mute_btn.addEventListener("click", this.On_Click_Mute);
    this.rendered = true;

    this.Update_Title();
    this.Update_Mute_Visibility();
    this.Set_Muted(this.muted);

    const initial_level = this.pending_level_name !== null
      ? this.pending_level_name
      : (this.getAttribute("level-name") || "");
    this.pending_level_name = null;
    this.Set_Level_Name(initial_level);
  }

  /**
   * Synchronizes the title text and link destination from the `title-text` and `home-href` attributes.
   */
  Update_Title()
  {
    if (this.title_elem)
    {
      const title_text = this.getAttribute("title-text") || "Nauti-Cats";
      this.title_elem.innerText = title_text;

      const home_href = this.hasAttribute("home-href") ? this.getAttribute("home-href") : "index.html";
      if (home_href)
      {
        this.title_elem.setAttribute("href", home_href);
      }
      else
      {
        this.title_elem.removeAttribute("href");
      }
    }
  }

  /**
   * Updates the displayed active level name beside the title and hides it when blank.
   *
   * @param {string} label - Level name or identifier to display.
   */
  Set_Level_Name(label)
  {
    const text = typeof label === "string" ? label.trim() : "";
    if (this.level_name_elem)
    {
      this.level_name_elem.innerText = text;
      this.level_name_elem.hidden = text.length === 0;
    }
    else
    {
      this.pending_level_name = text;
    }
  }

  /**
   * Clears and hides the active level name label.
   */
  Clear_Level_Name()
  {
    this.Set_Level_Name("");
  }

  /**
   * Synchronizes visibility of the mute toggle button from the `show-mute` attribute.
   */
  Update_Mute_Visibility()
  {
    if (this.mute_btn)
    {
      this.mute_btn.hidden = !this.hasAttribute("show-mute");
    }
  }

  /**
   * Updates the mute button icon, tooltip, and ARIA state to reflect `muted`.
   *
   * @param {boolean} muted - True when music is muted.
   */
  Set_Muted(muted)
  {
    this.muted = Boolean(muted);

    if (this.mute_btn)
    {
      const label = this.muted ? "Unmute music" : "Mute music";
      this.mute_btn.setAttribute("aria-pressed", String(this.muted));
      this.mute_btn.setAttribute("aria-label", label);
      this.mute_btn.title = label;
      this.mute_btn.classList.toggle("muted", this.muted);

      if (this.icon_unmuted)
      {
        this.icon_unmuted.hidden = this.muted;
      }
      if (this.icon_muted)
      {
        this.icon_muted.hidden = !this.muted;
      }
    }
  }

  /**
   * Handles clicks on the mute toggle button and dispatches a `toggle-mute` event.
   */
  On_Click_Mute()
  {
    this.dispatchEvent(new CustomEvent("toggle-mute"));
  }
}

Utils.Register_Element(Nc_Header);
