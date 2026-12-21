import Utils from "../../../lib/Utils.js?v=1";

/**
 * Nc_Header is the common Nauti-Cats page header Web Component displaying the
 * application title link, optional active level name, and Ko-fi support button.
 *
 * @customElement nc-header
 * @attribute {string} [title-text="Nauti-Cats"] - Application title displayed on the left.
 * @attribute {string} [home-href="index.html"] - Destination URL for the title link (empty string disables link).
 * @attribute {string} [level-name=""] - Active level name displayed beside the application title.
 * @property {HTMLAnchorElement} title_elem - Title link element (`cid="title_elem"`).
 * @property {HTMLSpanElement} level_name_elem - Element displaying the active level name (`cid="level_name_elem"`).
 * @property {HTMLAnchorElement} kofi_elem - Ko-fi support link element (`cid="kofi_elem"`).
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
    return ["title-text", "home-href", "level-name"];
  }

  /**
   * Initializes the Nc_Header custom element.
   */
  constructor()
  {
    super();
    this.rendered = false;
    this.pending_level_name = null;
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
    `;

    Utils.Set_Id_Shortcuts(this, this, "cid");
    this.rendered = true;

    this.Update_Title();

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
}

Utils.Register_Element(Nc_Header);
