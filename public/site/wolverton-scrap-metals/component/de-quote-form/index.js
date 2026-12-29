import Utils from "../../../../lib/Utils.js";
import QuoteService from "../../lib/Quote_Service.js";

const MAX_PHOTOS = 6;

/**
 * DeQuoteForm provides a mobile-first photo-upload quote and pickup request form
 * backed by the mocked {@link QuoteService} RPC client.
 *
 * Supports two modes via the `mode` attribute:
 * - `"compact"`: Streamlined homepage lead-capture widget (Photos, Est. Weight, Phone).
 * - `"full"`: Complete quote & dispatch form for `/quote` (contact details, suburb,
 *   service type, tonnage, preferred date, notes, multi-photo previews, and recent mock history).
 *
 * @customElement de-quote-form
 * @attribute {string} [mode="compact"] - Form layout mode (`"compact"` or `"full"`).
 * @property {HTMLFormElement} quote_form - Underlying HTML form element.
 * @property {HTMLInputElement} photo_input_elem - Multi-image file input supporting camera/gallery.
 * @property {HTMLElement} preview_list_elem - Thumbnail container for selected load photos.
 * @property {HTMLButtonElement} submit_btn - Primary form submission trigger.
 * @property {HTMLElement} feedback_elem - Submission confirmation or validation message banner.
 */
class DeQuoteForm extends HTMLElement
{
  static tname = "de-quote-form";

  /**
   * Attributes observed by this custom element.
   *
   * @returns {Array<string>} List of observed attribute names.
   */
  static get observedAttributes()
  {
    return ["mode"];
  }

  /**
   * Initializes selected photo state and binds event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.selected_photos = [];
  }

  /**
   * Renders the form and pre-fills query-string presets (e.g., `?service=hiab`) if present.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
    this.Apply_Url_Preset();
    this.Render_Recent_History();
  }

  /**
   * Releases any object URLs created for image previews when removed from DOM.
   *
   * @returns {void}
   */
  disconnectedCallback()
  {
    this.Clear_Photo_Urls();
  }

  /**
   * Renders the compact or full quote form HTML and binds `cid` references.
   *
   * @returns {void}
   */
  Render()
  {
    const is_full = (this.getAttribute("mode") || "compact") === "full";
    const id_prefix = is_full ? "wsm_full" : "wsm_compact";

    const extra_fields_html = is_full ? `
      <div class="form-grid form-grid-2">
        <div class="form-field">
          <label for="${id_prefix}_name">Your Name / Business *</label>
          <input cid="name_elem" id="${id_prefix}_name" name="name" type="text" required placeholder="e.g. Sam Patel / Apex Electrical">
        </div>
        <div class="form-field">
          <label for="${id_prefix}_email">Email (for digital quote)</label>
          <input cid="email_elem" id="${id_prefix}_email" name="email" type="email" placeholder="name@company.com.au">
        </div>
      </div>

      <div class="form-grid form-grid-2">
        <div class="form-field">
          <label for="${id_prefix}_suburb">Load Location / Suburb *</label>
          <input cid="suburb_elem" id="${id_prefix}_suburb" name="suburb" type="text" required placeholder="e.g. Marrickville, Newtown, St Peters">
        </div>
        <div class="form-field">
          <label for="${id_prefix}_service">Request Type</label>
          <select cid="service_elem" id="${id_prefix}_service" name="service_type">
            <option value="walk-in-estimate">Walk-In Load Appraisal</option>
            <option value="skip-bin">Skip Bin Hire (2m³ – 10m³)</option>
            <option value="hooklift-bin">Roll-Off / Hook-Lift Bin (15m³ – 30m³)</option>
            <option value="hiab-pickup">Hiab / Crane Truck Pickup</option>
            <option value="vehicle-removal">End-of-Life Vehicle (ELV) Removal</option>
            <option value="site-clearance">Factory / Site Clearance</option>
          </select>
        </div>
      </div>

      <div class="form-grid form-grid-2">
        <div class="form-field">
          <label for="${id_prefix}_date">Preferred Pickup / Drop-off Date</label>
          <input cid="date_elem" id="${id_prefix}_date" name="pickup_date" type="date">
        </div>
        <div class="form-field">
          <label for="${id_prefix}_materials">Primary Metal Types</label>
          <input cid="materials_elem" id="${id_prefix}_materials" name="materials" type="text" placeholder="e.g. Copper cable, brass, steel beams">
        </div>
      </div>
    ` : "";

    const notes_html = is_full ? `
      <div class="form-field">
        <label for="${id_prefix}_notes">Load &amp; Site Access Notes</label>
        <textarea cid="notes_elem" id="${id_prefix}_notes" name="notes" placeholder="Mention crane access, gate heights, forklift availability, or rough material breakdown…"></textarea>
      </div>
    ` : "";

    const history_html = is_full ? `
      <div cid="history_box_elem" class="wsm-history-box hidden">
        <h3>Recent Demo Submissions (Local Mock)</h3>
        <ul cid="history_list_elem" class="wsm-history-list"></ul>
      </div>
    ` : "";

    const html = `
      <form cid="quote_form" class="wsm-quote-form" novalidate>
        ${extra_fields_html}

        <div class="form-grid form-grid-2">
          <div class="form-field">
            <label for="${id_prefix}_weight">Estimated Weight / Tonnage *</label>
            <input cid="weight_elem" id="${id_prefix}_weight" name="est_weight" type="text" required placeholder="e.g. 150 kg copper or 3 tonnes steel">
          </div>
          <div class="form-field">
            <label for="${id_prefix}_phone">Mobile / Phone Number *</label>
            <input cid="phone_elem" id="${id_prefix}_phone" name="phone" type="tel" required placeholder="04XX XXX XXX">
          </div>
        </div>

        <div class="form-field">
          <label for="${id_prefix}_photos">Upload Load Photos (Camera or Gallery — up to ${MAX_PHOTOS})</label>
          <label class="wsm-upload-zone" for="${id_prefix}_photos">
            <span class="wsm-upload-title">Tap to Snap or Choose Photos</span>
            <span class="wsm-upload-sub">JPG, PNG, HEIC &bull; Helps our yard buyers give an accurate range fast</span>
            <input cid="photo_input_elem" id="${id_prefix}_photos" type="file" accept="image/*" multiple class="sr-only">
          </label>
          <div cid="preview_list_elem" class="wsm-preview-grid" aria-live="polite"></div>
        </div>

        ${notes_html}

        <div class="wsm-quote-actions">
          <button cid="submit_btn" class="btn btn-primary btn-block-mobile" type="submit">
            ${is_full ? "Send Quote & Pickup Request" : "Send Quick Estimate Request"}
          </button>
          ${!is_full ? `<a class="btn btn-outline btn-block-mobile" href="./quote.html">Need a Bin or Crane? Full Form &rarr;</a>` : ""}
        </div>

        <div cid="feedback_elem" class="form-feedback hidden" role="status" aria-live="polite"></div>
        <p class="form-hint">
          <span class="mock-chip">MOCK RPC</span>
          Submissions are currently mocked client-side via <code>QuoteService.Submit_Quote</code> ready for RPC Buddy integration.
        </p>
      </form>
      ${history_html}
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.photo_input_elem.addEventListener("change", this.On_Change_Photos);
    this.quote_form.addEventListener("submit", this.On_Submit_Quote);
    this.preview_list_elem.addEventListener("click", this.On_Click_Preview);
  }

  /**
   * Pre-selects a service option when navigated to `/quote.html?service=...`.
   *
   * @returns {void}
   */
  Apply_Url_Preset()
  {
    const preset = Utils.Get_Param("service");
    if (preset && this.service_elem)
    {
      const matching_opt = this.service_elem.querySelector(`option[value="${preset}"]`);
      if (matching_opt)
      {
        this.service_elem.value = preset;
      }
    }
  }

  /**
   * Handles new image selections from camera or gallery, capping at `MAX_PHOTOS`.
   *
   * @param {Event} event - File input change event.
   * @returns {void}
   */
  On_Change_Photos(event)
  {
    const file_list = Array.from(event.target.files || []);
    const slots_left = MAX_PHOTOS - this.selected_photos.length;
    const accepted_files = file_list.slice(0, Math.max(0, slots_left));

    for (const file of accepted_files)
    {
      this.selected_photos.push({
        id: "img_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
        name: file.name,
        size_kb: Math.max(1, Math.round(file.size / 1024)),
        type: file.type,
        preview_url: URL.createObjectURL(file)
      });
    }

    this.photo_input_elem.value = "";
    this.Render_Previews();
  }

  /**
   * Handles clicking a remove button on an uploaded photo thumbnail.
   *
   * @param {MouseEvent} event - Click event delegated from `preview_list_elem`.
   * @returns {void}
   */
  On_Click_Preview(event)
  {
    const remove_btn = event.target.closest("[data-remove-id]");
    if (remove_btn)
    {
      const remove_id = remove_btn.getAttribute("data-remove-id");
      const target = this.selected_photos.find(p => p.id === remove_id);
      if (target)
      {
        URL.revokeObjectURL(target.preview_url);
      }
      this.selected_photos = this.selected_photos.filter(p => p.id !== remove_id);
      this.Render_Previews();
    }
  }

  /**
   * Renders thumbnail cards for currently attached load photos.
   *
   * @returns {void}
   */
  Render_Previews()
  {
    const cards_html = this.selected_photos.map(photo => `
      <div class="wsm-preview-card">
        <img src="${photo.preview_url}" alt="Attached scrap load photo ${photo.name}">
        <div class="wsm-preview-meta">
          <span title="${photo.name}">${photo.name}</span>
          <small>${photo.size_kb} KB</small>
        </div>
        <button class="wsm-preview-remove" type="button" data-remove-id="${photo.id}" aria-label="Remove ${photo.name}">✕</button>
      </div>
    `).join("");

    this.preview_list_elem.innerHTML = cards_html;
  }

  /**
   * Validates inputs and dispatches the quote request to the mocked {@link QuoteService}.
   *
   * @async
   * @param {SubmitEvent} event - Form submit event.
   * @returns {Promise<void>}
   */
  async On_Submit_Quote(event)
  {
    event.preventDefault();

    const phone_val = this.phone_elem.value.trim();
    const weight_val = this.weight_elem.value.trim();
    const is_full = (this.getAttribute("mode") || "compact") === "full";
    const name_val = is_full ? this.name_elem.value.trim() : "Walk-In Quick Quote";
    const suburb_val = is_full ? this.suburb_elem.value.trim() : "Marrickville / Inner West";

    if (!phone_val || !weight_val || (is_full && (!name_val || !suburb_val)))
    {
      this.Show_Feedback("error", "Please fill in the required fields (marked with *) so our yard team can call you back.");
    }
    else
    {
      this.submit_btn.disabled = true;
      this.submit_btn.textContent = "Sending Request…";

      const payload = {
        mode: is_full ? "full" : "compact",
        name: name_val,
        phone: phone_val,
        email: this.email_elem ? this.email_elem.value.trim() : "",
        suburb: suburb_val,
        service_type: this.service_elem ? this.service_elem.value : "walk-in-estimate",
        est_weight: weight_val,
        pickup_date: this.date_elem ? this.date_elem.value : "",
        materials: this.materials_elem ? this.materials_elem.value.trim() : "",
        notes: this.notes_elem ? this.notes_elem.value.trim() : "",
        photos: this.selected_photos.map(p => ({ name: p.name, size_kb: p.size_kb, type: p.type }))
      };

      const res = await QuoteService.Submit_Quote(payload);

      this.submit_btn.disabled = false;
      this.submit_btn.textContent = is_full ? "Send Quote & Pickup Request" : "Send Quick Estimate Request";

      if (res?.ok)
      {
        const photo_msg = payload.photos.length > 0 ? ` with ${payload.photos.length} photo(s)` : "";
        this.Show_Feedback(
          "success",
          `Quote request received (Ref: ${res.reference_no})${photo_msg}. Our buyer will respond ${res.estimated_response.toLowerCase()}.`
        );
        this.quote_form.reset();
        this.Clear_Photo_Urls();
        this.selected_photos = [];
        this.Render_Previews();
        this.Render_Recent_History();
      }
      else
      {
        this.Show_Feedback("error", "Unable to submit right now. Please call the yard directly.");
      }
    }
  }

  /**
   * Displays a styled success or validation error message beneath the form.
   *
   * @param {"success"|"error"} kind - Feedback styling class.
   * @param {string} msg - Message to display.
   * @returns {void}
   */
  Show_Feedback(kind, msg)
  {
    this.feedback_elem.className = `form-feedback ${kind}`;
    this.feedback_elem.textContent = msg;
  }

  /**
   * Renders locally stored recent mock submissions in full mode for testing visibility.
   *
   * @returns {void}
   */
  Render_Recent_History()
  {
    if (this.history_box_elem && this.history_list_elem)
    {
      const recent = QuoteService.Get_Recent_Submissions();
      if (recent.length > 0)
      {
        this.history_list_elem.innerHTML = recent.slice(0, 4).map(item => `
          <li>
            <strong>${item.reference_no}</strong>
            <span>${item.est_weight || "Load enquiry"} &bull; ${item.photo_count} photo(s)</span>
            <small>${new Date(item.submitted_at).toLocaleString()}</small>
          </li>
        `).join("");
        this.history_box_elem.classList.remove("hidden");
      }
    }
  }

  /**
   * Revokes all allocated preview Object URLs.
   *
   * @returns {void}
   */
  Clear_Photo_Urls()
  {
    for (const photo of this.selected_photos)
    {
      URL.revokeObjectURL(photo.preview_url);
    }
  }
}

Utils.Register_Element(DeQuoteForm);
export default DeQuoteForm;
