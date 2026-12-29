import Utils from "../../../../lib/Utils.js";
import CmsService from "../../lib/Cms_Service.js";

/**
 * DeSiteFooter renders the global Wolverton Scrap Metals footer including yard address
 * and Google Maps trigger, trading hours, direct contact details, quick navigation links,
 * and regulatory compliance / licensing credentials.
 *
 * @customElement de-site-footer
 * @property {HTMLElement} address_elem - Yard street address display.
 * @property {HTMLAnchorElement} maps_btn - One-tap Google Maps directions link.
 * @property {HTMLElement} hours_elem - Weekday & Saturday hours summary.
 * @property {HTMLElement} gate_note_elem - Weighbridge gate closing note.
 * @property {HTMLAnchorElement} phone_elem - Click-to-call yard phone link.
 * @property {HTMLAnchorElement} email_elem - Yard email link.
 * @property {HTMLElement} compliance_elem - EPA license, dealer registration & insurance credentials.
 */
class DeSiteFooter extends HTMLElement
{
  static tname = "de-site-footer";

  /**
   * Renders the global footer and populates dynamic fields from CmsService.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
    this.Load_Config();
  }

  /**
   * Renders the footer HTML template and binds `cid` shortcuts.
   *
   * @returns {void}
   */
  Render()
  {
    const year_num = new Date().getFullYear();
    const html = `
      <footer class="wsm-footer">
        <div class="container">
          <div class="wsm-footer-grid">
            <div class="wsm-footer-col">
              <h3 class="wsm-footer-title">Wolverton Scrap Metals</h3>
              <p cid="address_elem" class="wsm-footer-text">42 Foundry Road, Wolverton NSW 2144</p>
              <a cid="maps_btn" class="btn btn-outline-light wsm-footer-map" href="#" target="_blank" rel="noopener">
                Open Google Maps Directions
              </a>
            </div>

            <div class="wsm-footer-col">
              <h3 class="wsm-footer-title">Yard Hours</h3>
              <p cid="hours_elem" class="wsm-footer-text">Mon–Fri 7:00am – 4:30pm<br>Sat 8:00am – 12:00pm | Sun Closed</p>
              <p cid="gate_note_elem" class="wsm-footer-note">Last weighbridge entry 15 minutes before closing.</p>
            </div>

            <div class="wsm-footer-col">
              <h3 class="wsm-footer-title">Contact &amp; Trade Desk</h3>
              <ul class="wsm-footer-links">
                <li><a cid="phone_elem" href="tel:+61295550148">(02) 9555 0148</a></li>
                <li><a cid="trade_phone_elem" href="tel:+61295550149">Commercial Desk: (02) 9555 0149</a></li>
                <li><a cid="email_elem" href="mailto:yard@wolvertonscrap.com.au">yard@wolvertonscrap.com.au</a></li>
                <li><a cid="review_elem" href="#" target="_blank" rel="noopener">Leave a Google Review ★</a></li>
              </ul>
            </div>

            <div class="wsm-footer-col">
              <h3 class="wsm-footer-title">Quick Links</h3>
              <ul class="wsm-footer-links">
                <li><a href="./prices.html">Today's Scrap Prices</a></li>
                <li><a href="./services.html">Commercial Bins &amp; Services</a></li>
                <li><a href="./quote.html">Photo-Upload Quote / Book Pickup</a></li>
                <li><a href="./how-it-works.html">Payment, Photo ID &amp; First Visit</a></li>
                <li><a href="./contact.html">Location, Hours &amp; Compliance</a></li>
              </ul>
            </div>
          </div>

          <div class="wsm-footer-compliance" cid="compliance_elem">
            <span>EPA Licensed: EPA-NSW-21448</span>
            <span>Registered Scrap Metal Dealer: SMD-NSW-009412</span>
            <span>$20M Public Liability Insured</span>
            <span>NMI Certified Weighbridge</span>
          </div>

          <div class="wsm-footer-bottom">
            <span>&copy; ${year_num} Wolverton Scrap Metals. All rights reserved.</span>
            <span>Cashless EFT payouts only &mdash; Valid photo ID required by law.</span>
          </div>
        </div>
      </footer>
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");
  }

  /**
   * Loads yard metadata and compliance numbers from CmsService.
   *
   * @async
   * @returns {Promise<void>}
   */
  async Load_Config()
  {
    const site_cfg = await CmsService.Get_Site_Config();
    if (site_cfg && this.address_elem)
    {
      this.address_elem.textContent = site_cfg.full_address;
      this.maps_btn.href = site_cfg.maps_url;
      this.hours_elem.textContent = site_cfg.hours_summary + " | Sun Closed";
      this.gate_note_elem.textContent = site_cfg.gate_closure_note;

      this.phone_elem.href = site_cfg.phone_href;
      this.phone_elem.textContent = "Yard Office: " + site_cfg.phone_display;

      this.trade_phone_elem.href = site_cfg.trade_phone_href;
      this.trade_phone_elem.textContent = "Commercial Desk: " + site_cfg.trade_phone_display;

      this.email_elem.href = "mailto:" + site_cfg.email;
      this.email_elem.textContent = site_cfg.email;

      this.review_elem.href = site_cfg.google_reviews_url;

      const comp = site_cfg.compliance;
      this.compliance_elem.innerHTML = `
        <span>EPA Licence: ${comp.epa_license}</span>
        <span>Scrap Metal Dealer Reg: ${comp.dealer_registration}</span>
        <span>${comp.public_liability}</span>
        <span>ABN: ${comp.abn}</span>
      `;
    }
  }
}

Utils.Register_Element(DeSiteFooter);
export default DeSiteFooter;
