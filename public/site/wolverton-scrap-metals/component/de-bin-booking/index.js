import Utils from "../../../../lib/Utils.js";
import CmsService from "../../lib/Cms_Service.js";
import QuoteService from "../../lib/Quote_Service.js";

/**
 * DeBinBooking lets commercial clients and tradies select a scrap bin or crane truck
 * variant (2m³–10m³ skip bins, 15m³–30m³ hook-lift containers, or Hiab crane trucks)
 * and schedule a mocked drop-off or collection via {@link QuoteService.Book_Bin}.
 *
 * @customElement de-bin-booking
 * @property {HTMLElement} bin_cards_elem - Selectable fleet/bin option cards container.
 * @property {HTMLFormElement} booking_form - Bin dispatch request form.
 * @property {HTMLInputElement} selected_bin_elem - Hidden input tracking chosen bin ID.
 * @property {HTMLElement} selected_label_elem - Visible summary of selected bin/truck option.
 * @property {HTMLElement} feedback_elem - Booking confirmation/error banner.
 */
class DeBinBooking extends HTMLElement
{
  static tname = "de-bin-booking";

  /**
   * Initializes bin options state and binds event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.bins = [];
    this.selected_bin_id = "";
  }

  /**
   * Renders the booking interface and loads bin options from CmsService.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
    this.Load_Bins();
  }

  /**
   * Renders the bin selector cards and booking form markup.
   *
   * @returns {void}
   */
  Render()
  {
    const html = `
      <div class="wsm-bin-booking">
        <div cid="bin_cards_elem" class="wsm-bin-grid" role="radiogroup" aria-label="Choose scrap bin or truck type">
          <div class="card">Loading fleet options…</div>
        </div>

        <form cid="booking_form" class="card card-accent wsm-bin-form" novalidate>
          <div class="wsm-bin-form-head">
            <h3>Book a Pickup or Order a Bin</h3>
            <span cid="selected_label_elem" class="badge badge-copper">Select a bin above</span>
          </div>

          <input cid="selected_bin_elem" type="hidden" name="bin_type" value="">

          <div class="form-grid form-grid-2">
            <div class="form-field">
              <label for="bin_company">Company / Tradie Name *</label>
              <input cid="company_elem" id="bin_company" type="text" required placeholder="e.g. Metro Steel Fabrication">
            </div>
            <div class="form-field">
              <label for="bin_contact">Contact Name *</label>
              <input cid="contact_elem" id="bin_contact" type="text" required placeholder="Site supervisor or foreman">
            </div>
          </div>

          <div class="form-grid form-grid-2">
            <div class="form-field">
              <label for="bin_phone">Phone Number *</label>
              <input cid="phone_elem" id="bin_phone" type="tel" required placeholder="04XX XXX XXX">
            </div>
            <div class="form-field">
              <label for="bin_date">Preferred Drop / Pickup Date *</label>
              <input cid="date_elem" id="bin_date" type="date" required>
            </div>
          </div>

          <div class="form-grid form-grid-2">
            <div class="form-field">
              <label for="bin_address">Site Address / Suburb *</label>
              <input cid="address_elem" id="bin_address" type="text" required placeholder="Street address & suburb">
            </div>
            <div class="form-field">
              <label for="bin_tonnage">Estimated Scrap Tonnage</label>
              <input cid="tonnage_elem" id="bin_tonnage" type="text" placeholder="e.g. 2–5 tonnes mixed steel & copper">
            </div>
          </div>

          <div class="wsm-bin-actions">
            <button cid="submit_btn" class="btn btn-primary btn-block-mobile" type="submit">
              Request Bin / Crane Dispatch
            </button>
            <a class="btn btn-outline btn-block-mobile" href="./quote.html?service=hiab-pickup">
              Attach Site Photos Instead &rarr;
            </a>
          </div>

          <div cid="feedback_elem" class="form-feedback hidden" role="status" aria-live="polite"></div>
          <p class="form-hint">
            <span class="mock-chip">MOCK RPC</span>
            Booking requests currently call mocked <code>QuoteService.Book_Bin</code>.
          </p>
        </form>
      </div>
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.bin_cards_elem.addEventListener("click", this.On_Click_Bin_Card);
    this.booking_form.addEventListener("submit", this.On_Submit_Booking);
  }

  /**
   * Fetches available commercial bin and truck variants from CmsService.
   *
   * @async
   * @returns {Promise<void>}
   */
  async Load_Bins()
  {
    const services = await CmsService.Get_Services();
    if (services?.bins && services.bins.length > 0)
    {
      this.bins = services.bins;
      this.selected_bin_id = this.bins[0].id;
      this.Render_Bin_Cards();
    }
  }

  /**
   * Renders selectable cards for each bin/truck option and updates selection state.
   *
   * @returns {void}
   */
  Render_Bin_Cards()
  {
    const cards_html = this.bins.map(bin =>
    {
      const is_selected = bin.id === this.selected_bin_id;
      return `
        <button
          type="button"
          class="wsm-bin-card ${is_selected ? "is-selected" : ""}"
          data-bin-id="${bin.id}"
          role="radio"
          aria-checked="${is_selected}"
        >
          <span class="wsm-bin-cap">${bin.capacity}</span>
          <strong>${bin.name}</strong>
          <p>${bin.ideal_for}</p>
          <small>${bin.dimensions}</small>
        </button>
      `;
    }).join("");

    this.bin_cards_elem.innerHTML = cards_html;

    const curr_bin = this.bins.find(b => b.id === this.selected_bin_id);
    if (curr_bin)
    {
      this.selected_bin_elem.value = curr_bin.name;
      this.selected_label_elem.textContent = "Selected: " + curr_bin.name;
    }
  }

  /**
   * Handles selection of a bin or crane truck card.
   *
   * @param {MouseEvent} event - Delegated click event.
   * @returns {void}
   */
  On_Click_Bin_Card(event)
  {
    const card_btn = event.target.closest("[data-bin-id]");
    if (card_btn)
    {
      this.selected_bin_id = card_btn.getAttribute("data-bin-id");
      this.Render_Bin_Cards();
    }
  }

  /**
   * Validates and submits the bin/pickup booking to {@link QuoteService.Book_Bin}.
   *
   * @async
   * @param {SubmitEvent} event - Form submit event.
   * @returns {Promise<void>}
   */
  async On_Submit_Booking(event)
  {
    event.preventDefault();

    const company = this.company_elem.value.trim();
    const contact_name = this.contact_elem.value.trim();
    const phone = this.phone_elem.value.trim();
    const preferred_date = this.date_elem.value;
    const site_address = this.address_elem.value.trim();

    if (!company || !contact_name || !phone || !preferred_date || !site_address)
    {
      this.feedback_elem.className = "form-feedback error";
      this.feedback_elem.textContent = "Please complete all required (*) fields to schedule a bin or pickup.";
    }
    else
    {
      this.submit_btn.disabled = true;
      this.submit_btn.textContent = "Scheduling…";

      const payload = {
        bin_type: this.selected_bin_elem.value,
        company,
        contact_name,
        phone,
        preferred_date,
        site_address,
        est_tonnage: this.tonnage_elem.value.trim()
      };

      const res = await QuoteService.Book_Bin(payload);

      this.submit_btn.disabled = false;
      this.submit_btn.textContent = "Request Bin / Crane Dispatch";

      if (res?.ok)
      {
        this.feedback_elem.className = "form-feedback success";
        this.feedback_elem.textContent = `Dispatch request logged (Ref: ${res.reference_no}) for ${payload.bin_type} on ${preferred_date}. Commercial desk will confirm by phone.`;
        this.booking_form.reset();
        this.Render_Bin_Cards();
      }
    }
  }
}

Utils.Register_Element(DeBinBooking);
export default DeBinBooking;
