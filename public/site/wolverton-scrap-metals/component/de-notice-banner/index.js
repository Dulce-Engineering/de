import Utils from "../../../../lib/Utils.js";
import CmsService from "../../lib/Cms_Service.js";

/**
 * DeNoticeBanner renders a CMS-driven operational alert banner (such as holiday hours
 * or adverse weather yard closures). Automatically collapses completely when inactive.
 *
 * @customElement de-notice-banner
 * @property {HTMLElement} banner_elem - Outer banner container toggled by active state.
 * @property {HTMLElement} title_elem - Alert heading element.
 * @property {HTMLElement} message_elem - Alert detail text element.
 * @property {HTMLButtonElement} dismiss_btn - Button to dismiss the banner for the current session.
 */
class DeNoticeBanner extends HTMLElement
{
  static tname = "de-notice-banner";

  /**
   * Initializes the notice banner component and binds handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
  }

  /**
   * Renders the banner shell and fetches the latest operational notice from CmsService.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
    this.Load_Notice();
  }

  /**
   * Renders the initial hidden notice banner markup.
   *
   * @returns {void}
   */
  Render()
  {
    const html = `
      <div cid="banner_elem" class="wsm-notice hidden" role="status" aria-live="polite">
        <div class="container wsm-notice-inner">
          <div class="wsm-notice-content">
            <span class="wsm-notice-tag" cid="title_elem">Notice</span>
            <span class="wsm-notice-msg" cid="message_elem"></span>
          </div>
          <button cid="dismiss_btn" class="wsm-notice-close" type="button" aria-label="Dismiss operational notice">
            ✕
          </button>
        </div>
      </div>
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");
    this.dismiss_btn.addEventListener("click", this.On_Click_Dismiss);
  }

  /**
   * Loads operational alert state from CmsService and reveals the banner only if active
   * and not already dismissed during the current browser session.
   *
   * @async
   * @returns {Promise<void>}
   */
  async Load_Notice()
  {
    const notice = await CmsService.Get_Notice();
    const dismissed_key = notice?.updated_at ? `wsm_notice_dismissed_${notice.updated_at}` : null;
    const is_dismissed = dismissed_key && sessionStorage.getItem(dismissed_key) === "1";

    if (notice && notice.active && !is_dismissed && this.banner_elem)
    {
      this.dismissed_key = dismissed_key;
      this.title_elem.textContent = notice.title || "Yard Notice";
      this.message_elem.textContent = notice.message || "";
      this.banner_elem.dataset.severity = notice.severity || "info";
      this.banner_elem.classList.remove("hidden");
    }
  }

  /**
   * Dismisses the banner and remembers dismissal for the current session.
   *
   * @returns {void}
   */
  On_Click_Dismiss()
  {
    this.banner_elem.classList.add("hidden");
    if (this.dismissed_key)
    {
      sessionStorage.setItem(this.dismissed_key, "1");
    }
  }
}

Utils.Register_Element(DeNoticeBanner);
export default DeNoticeBanner;
