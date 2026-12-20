import Utils from "../../../../lib/Utils.js";
import SeatingImageRenderer from "../../lib/SeatingImageRenderer.js";

/**
 * DeSeatingModal displays a full-resolution lightbox preview of a generated
 * IMAX Sydney seating PNG image with download and booking controls.
 *
 * @customElement de-seating-modal
 * @property {string} image_data_url - Active PNG data URL shown in modal.
 * @property {string} image_filename - Active download filename.
 */
class DeSeatingModal extends HTMLElement
{
  static tname = "de-seating-modal";

  constructor()
  {
    super();
    this.image_data_url = "";
    this.image_filename = "neck-saver-seating.png";
    this.is_rendered = false;
    Utils.Bind(this, "On_");
  }

  connectedCallback()
  {
    if (!this.is_rendered)
    {
      this.Render();
      this.is_rendered = true;
    }
  }

  /**
   * Renders the native `<dialog>` lightbox and binds DOM shortcuts.
   */
  Render()
  {
    const html = `
      <dialog cid="modal_dlg" class="seating-modal-dlg">
        <div class="seating-modal-shell">
          <header class="seating-modal-header">
            <div>
              <h2 cid="title_elem" class="seating-modal-title">Neck Saver Seating Map</h2>
              <p cid="sub_elem" class="seating-modal-sub"></p>
            </div>
            <button cid="close_btn" type="button" class="seating-modal-close-btn" aria-label="Close preview">✕</button>
          </header>

          <div class="seating-modal-body">
            <img cid="preview_img" class="seating-modal-img" alt="Full resolution seating availability map">
          </div>

          <footer class="seating-modal-footer">
            <div class="seating-modal-actions">
              <button cid="download_btn" type="button" class="card-btn primary">Download PNG</button>
              <a cid="booking_link" class="card-btn event-link" target="_blank" rel="noopener noreferrer">
                Open on Event Cinemas ↗
              </a>
            </div>
            <button cid="done_btn" type="button" class="card-btn">Close</button>
          </footer>
        </div>
      </dialog>
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.close_btn.addEventListener("click", this.On_Click_Close);
    this.done_btn.addEventListener("click", this.On_Click_Close);
    this.download_btn.addEventListener("click", this.On_Click_Download);
    this.modal_dlg.addEventListener("click", this.On_Click_Backdrop);
  }

  /**
   * Opens the modal populated with a session's generated seating PNG image.
   * @param {object} detail - Preview payload containing session, seating, image_data_url, image_filename.
   */
  Open(detail)
  {
    if (!this.is_rendered)
    {
      this.Render();
      this.is_rendered = true;
    }

    const session = detail.session || {};
    const seating = detail.seating || {};
    const stats = seating.stats || {};

    this.image_data_url = detail.image_data_url || "";
    this.image_filename = detail.image_filename || "neck-saver-seating.png";

    this.title_elem.textContent = session.movie_name || `IMAX Sydney Session #${seating.session_id || ""}`;
    const time_str = SeatingImageRenderer.Format_Session_Time(session.start_time || "");
    const avail_str = typeof stats.available_seats === "number"
      ? `${stats.available_seats} of ${stats.total_seats} seats available`
      : "";
    this.sub_elem.textContent = [time_str, avail_str, `Session #${session.id || seating.session_id || ""}`]
      .filter(Boolean)
      .join("  •  ");

    this.preview_img.src = this.image_data_url;
    this.booking_link.href = session.booking_url || seating.booking_url
      || `https://www.eventcinemas.com.au/orders/tickets#sessionId=${session.id || seating.session_id || ""}&bookingSource=www|cinemas`;

    if (!this.modal_dlg.open)
    {
      this.modal_dlg.showModal();
    }
  }

  /**
   * Closes the modal dialog.
   */
  Close()
  {
    if (this.modal_dlg && this.modal_dlg.open)
    {
      this.modal_dlg.close();
    }
  }

  /**
   * Handles close button clicks.
   */
  On_Click_Close()
  {
    this.Close();
  }

  /**
   * Closes the modal if the user clicks on the backdrop outside the dialog shell.
   * @param {MouseEvent} event - Click event on dialog.
   */
  On_Click_Backdrop(event)
  {
    if (event.target === this.modal_dlg)
    {
      this.Close();
    }
  }

  /**
   * Triggers a PNG download from the modal.
   */
  On_Click_Download()
  {
    if (this.image_data_url)
    {
      const anchor = document.createElement("a");
      anchor.href = this.image_data_url;
      anchor.download = this.image_filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }
  }
}

Utils.Register_Element(DeSeatingModal);
export default DeSeatingModal;
