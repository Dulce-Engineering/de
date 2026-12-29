import Utils from "../../../../lib/Utils.js";
import CmsService from "../../lib/Cms_Service.js";

/**
 * DeSiteHeader renders the sticky top utility bar (live open status, hours,
 * click-to-call button) and primary responsive navigation bar for Wolverton Scrap Metals.
 *
 * @customElement de-site-header
 * @attribute {string} [active-page] - Current page key ("home", "prices", "services", "how-it-works", "contact", "quote").
 * @property {HTMLElement} status_badge_elem - Live Open/Closed indicator badge.
 * @property {HTMLElement} hours_text_elem - Today's operating hours summary.
 * @property {HTMLAnchorElement} call_btn - Persistent click-to-call phone link.
 * @property {HTMLButtonElement} menu_btn - Mobile hamburger toggle button.
 * @property {HTMLElement} nav_elem - Primary navigation container.
 */
class DeSiteHeader extends HTMLElement
{
  static tname = "de-site-header";

  /**
   * Attributes observed by this custom element.
   *
   * @returns {Array<string>} List of observed attribute names.
   */
  static get observedAttributes()
  {
    return ["active-page"];
  }

  /**
   * Initializes the header component and binds event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.is_menu_open = false;
  }

  /**
   * Renders the component and loads live site configuration from CmsService.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
    this.Load_Config();
  }

  /**
   * Updates active navigation highlighting when the `active-page` attribute changes.
   *
   * @param {string} name - Attribute name.
   * @param {string|null} old_val - Previous value.
   * @param {string|null} new_val - New value.
   * @returns {void}
   */
  attributeChangedCallback(name, old_val, new_val)
  {
    if (old_val !== new_val && name === "active-page")
    {
      this.Update_Active_Nav();
    }
  }

  /**
   * Renders the sticky utility bar and primary header markup.
   *
   * @returns {void}
   */
  Render()
  {
    const html = `
      <div class="wsm-header-wrap">
        <div class="wsm-utility-bar">
          <div class="container wsm-utility-inner">
            <div class="wsm-utility-status">
              <span cid="status_badge_elem" class="wsm-status-pill">Checking hours…</span>
              <span cid="hours_text_elem" class="wsm-utility-hours">Mon–Fri 7:00am – 4:30pm (Sat 8am–12pm)</span>
            </div>
            <a cid="call_btn" class="wsm-utility-call" href="tel:+61295550148" aria-label="Call Wolverton Scrap Metals now">
              <svg class="wsm-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z"/>
              </svg>
              <span cid="call_label_elem">Call Now</span>
            </a>
          </div>
        </div>

        <header class="wsm-primary-header">
          <div class="container wsm-header-inner">
            <a class="wsm-brand" href="./index.html" aria-label="Wolverton Scrap Metals Home">
              <svg class="wsm-brand-mark" viewBox="0 0 40 40" aria-hidden="true">
                <rect x="2" y="2" width="36" height="36" rx="6" fill="#14181e" stroke="#d96712" stroke-width="2.5"/>
                <path d="M8 13l4.5 15h3.2l4.3-11 4.3 11h3.2L32 13h-3.6l-2.7 10.2L21.5 13h-3l-4.2 10.2L11.6 13H8z" fill="#f28a30"/>
                <rect x="9" y="30" width="22" height="2.5" rx="1" fill="#ffffff" opacity="0.85"/>
              </svg>
              <span class="wsm-brand-text">
                <strong>Wolverton</strong>
                <small>Scrap Metals</small>
              </span>
            </a>

            <button cid="menu_btn" class="wsm-menu-toggle" type="button" aria-expanded="false" aria-controls="wsm_main_nav" aria-label="Toggle navigation menu">
              <span class="wsm-burger" aria-hidden="true"></span>
              <span cid="menu_label_elem">Menu</span>
            </button>

            <nav cid="nav_elem" id="wsm_main_nav" class="wsm-nav" aria-label="Primary navigation">
              <a class="wsm-nav-link" data-page="prices" href="./prices.html">Prices</a>
              <a class="wsm-nav-link" data-page="services" href="./services.html">Services</a>
              <a class="wsm-nav-link" data-page="how-it-works" href="./how-it-works.html">Visit &amp; ID</a>
              <a class="wsm-nav-link" data-page="contact" href="./contact.html">Contact</a>
              <a class="btn btn-primary wsm-nav-cta" data-page="quote" href="./quote.html">Get Quote</a>
            </nav>
          </div>
        </header>
      </div>
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.menu_btn.addEventListener("click", this.On_Click_Menu);
    this.Update_Active_Nav();
  }

  /**
   * Fetches site operating hours and contact phone from CmsService and updates the utility bar.
   *
   * @async
   * @returns {Promise<void>}
   */
  async Load_Config()
  {
    const site_cfg = await CmsService.Get_Site_Config();
    if (site_cfg && this.status_badge_elem)
    {
      const status = CmsService.Get_Open_Status(site_cfg);
      this.status_badge_elem.textContent = status.status_label;
      this.status_badge_elem.classList.toggle("is-open", status.is_open);
      this.status_badge_elem.classList.toggle("is-closed", !status.is_open);

      this.hours_text_elem.textContent = `Today: ${status.today_hours} (Sat 8am–12pm)`;
      this.call_btn.href = site_cfg.phone_href;
      this.call_label_elem.textContent = `Call ${site_cfg.phone_display}`;
    }
  }

  /**
   * Highlights the navigation link matching the `active-page` attribute.
   *
   * @returns {void}
   */
  Update_Active_Nav()
  {
    const active_page = this.getAttribute("active-page") || "";
    if (this.nav_elem)
    {
      const links = this.nav_elem.querySelectorAll("[data-page]");
      for (const link_elem of links)
      {
        const is_current = link_elem.getAttribute("data-page") === active_page;
        link_elem.classList.toggle("is-active", is_current);
        if (is_current)
        {
          link_elem.setAttribute("aria-current", "page");
        }
        else
        {
          link_elem.removeAttribute("aria-current");
        }
      }
    }
  }

  /**
   * Toggles the mobile navigation drawer.
   *
   * @returns {void}
   */
  On_Click_Menu()
  {
    this.is_menu_open = !this.is_menu_open;
    this.nav_elem.classList.toggle("is-open", this.is_menu_open);
    this.menu_btn.setAttribute("aria-expanded", String(this.is_menu_open));
    this.menu_label_elem.textContent = this.is_menu_open ? "Close" : "Menu";
  }
}

Utils.Register_Element(DeSiteHeader);
export default DeSiteHeader;
