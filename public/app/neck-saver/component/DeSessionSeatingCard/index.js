import Utils from "../../../../lib/Utils.js";
import SeatingImageRenderer from "../../lib/SeatingImageRenderer.js";

/**
 * DeSessionSeatingCard displays a single IMAX Sydney viewing session along with
 * its generated PNG seating availability image, category breakdown, and export actions.
 *
 * @customElement de-session-seating-card
 * @property {object | null} session_data - Current session metadata object.
 * @property {object | null} seating_data - Current normalized seating map payload.
 * @property {string} image_data_url - Generated PNG data URL for this session.
 * @property {string} image_filename - Suggested PNG download filename.
 */
class DeSessionSeatingCard extends HTMLElement
{
  static tname = "de-session-seating-card";

  constructor()
  {
    super();
    this.session_data = null;
    this.seating_data = null;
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
    if (this.session_data)
    {
      this.Sync_View();
    }
  }

  /**
   * Renders the component template and binds `cid` element shortcuts.
   */
  Render()
  {
    const html = `
      <article class="session-card">
        <header class="session-card-header">
          <div class="session-card-meta">
            <img cid="poster_img" class="session-poster-img" alt="" hidden>
            <div class="session-title-wrap">
              <div class="session-title-row">
                <h2 cid="title_elem" class="session-movie-title">Loading session…</h2>
                <span cid="rating_elem" class="session-rating-pill" hidden></span>
              </div>
              <div class="session-subline">
                <span cid="time_elem"></span>
                <span cid="session_id_elem" class="session-id-tag"></span>
              </div>
            </div>
          </div>
          <div class="session-avail-summary">
            <div cid="avail_count_elem" class="session-avail-count">—</div>
            <div cid="avail_sub_elem" class="session-avail-sub">Checking seats</div>
          </div>
        </header>

        <div cid="breakdown_elem" class="session-breakdown-bar" hidden></div>

        <div class="session-image-stage">
          <div cid="loading_elem" class="session-loading-box">
            <div class="session-spinner"></div>
            <span>Scraping live seat map &amp; generating PNG…</span>
          </div>

          <div cid="error_elem" class="session-error-box" hidden>
            <span cid="error_msg_elem"></span>
            <button cid="retry_btn" type="button" class="card-btn">Retry</button>
          </div>

          <button cid="preview_btn" type="button" class="seating-preview-btn" title="Click to inspect full-size image" hidden>
            <img cid="seating_img" class="seating-preview-img" alt="IMAX Sydney seating availability map">
          </button>
        </div>

        <footer class="session-card-actions">
          <div class="session-action-group">
            <button cid="expand_btn" type="button" class="card-btn" disabled>Expand</button>
            <button cid="download_btn" type="button" class="card-btn primary" disabled>Download PNG</button>
            <button cid="copy_btn" type="button" class="card-btn" disabled>Copy Image</button>
            <button cid="refresh_btn" type="button" class="card-btn">Refresh</button>
          </div>
          <a cid="booking_link" class="card-btn event-link" target="_blank" rel="noopener noreferrer">
            Event Cinemas ↗
          </a>
        </footer>
      </article>
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.preview_btn.addEventListener("click", this.On_Click_Preview);
    this.expand_btn.addEventListener("click", this.On_Click_Preview);
    this.download_btn.addEventListener("click", this.On_Click_Download);
    this.copy_btn.addEventListener("click", this.On_Click_Copy);
    this.refresh_btn.addEventListener("click", this.On_Click_Refresh);
    this.retry_btn.addEventListener("click", this.On_Click_Refresh);
  }

  /**
   * Populates the card with session metadata and optional seating data.
   * @param {object} session - Normalized session object.
   * @param {object | null} [seating] - Normalized seating payload.
   * @param {string | null} [error_msg] - Optional seating error message.
   */
  Set_Session(session, seating, error_msg)
  {
    this.session_data = session;
    this.seating_data = seating || null;
    this.error_msg = error_msg || "";

    if (!this.is_rendered)
    {
      this.Render();
      this.is_rendered = true;
    }

    this.Sync_View();
  }

  /**
   * Shows the loading spinner while seating is being refreshed.
   */
  Set_Loading()
  {
    this.seating_data = null;
    this.error_msg = "";
    this.image_data_url = "";

    if (this.is_rendered)
    {
      this.loading_elem.hidden = false;
      this.error_elem.hidden = true;
      this.preview_btn.hidden = true;
      this.breakdown_elem.hidden = true;
      this.expand_btn.disabled = true;
      this.download_btn.disabled = true;
      this.copy_btn.disabled = true;
      this.avail_count_elem.textContent = "…";
      this.avail_count_elem.className = "session-avail-count";
      this.avail_sub_elem.textContent = "Updating seats";
    }
  }

  /**
   * Synchronizes all DOM elements and generates the PNG seating image when data is available.
   */
  Sync_View()
  {
    const session = this.session_data;
    if (session)
    {
      this.title_elem.textContent = session.movie_name || `IMAX Sydney Session #${session.id}`;
      this.time_elem.textContent = SeatingImageRenderer.Format_Session_Time(session.start_time) || "IMAX Sydney";
      this.session_id_elem.textContent = `#${session.id}`;
      this.booking_link.href = session.booking_url
        || `https://www.eventcinemas.com.au/orders/tickets#sessionId=${session.id}&bookingSource=www|cinemas`;

      if (session.rating)
      {
        this.rating_elem.textContent = session.rating;
        this.rating_elem.hidden = false;
      }
      else
      {
        this.rating_elem.hidden = true;
      }

      if (session.poster_url)
      {
        this.poster_img.src = session.poster_url;
        this.poster_img.alt = `${session.movie_name} poster`;
        this.poster_img.hidden = false;
      }
      else
      {
        this.poster_img.hidden = true;
      }

      if (this.error_msg)
      {
        this.loading_elem.hidden = true;
        this.preview_btn.hidden = true;
        this.breakdown_elem.hidden = true;
        this.error_elem.hidden = false;
        this.error_msg_elem.textContent = this.error_msg;
        this.expand_btn.disabled = true;
        this.download_btn.disabled = true;
        this.copy_btn.disabled = true;
        this.avail_count_elem.textContent = "Error";
        this.avail_count_elem.className = "session-avail-count status-full";
        this.avail_sub_elem.textContent = "Could not load seats";
      }
      else if (this.seating_data)
      {
        this.Render_Seating_Image();
      }
      else
      {
        this.Set_Loading();
      }
    }
  }

  /**
   * Generates the PNG seating map image via SeatingImageRenderer and updates stats & controls.
   */
  Render_Seating_Image()
  {
    const session = this.session_data;
    const seating = this.seating_data;
    const rendered = SeatingImageRenderer.Render_To_Canvas(session, seating);

    this.image_data_url = rendered.data_url;
    this.image_filename = SeatingImageRenderer.Build_Filename(session, seating);

    this.seating_img.src = this.image_data_url;
    this.seating_img.alt =
      `Available seating map for ${session.movie_name} (${SeatingImageRenderer.Format_Session_Time(session.start_time)})`;

    this.loading_elem.hidden = true;
    this.error_elem.hidden = true;
    this.preview_btn.hidden = false;
    this.expand_btn.disabled = false;
    this.download_btn.disabled = false;
    this.copy_btn.disabled = false;

    const stats = seating.stats || { available_seats: 0, total_seats: 0, occupancy_pct: 0, breakdown: [] };
    const status_cls = stats.available_seats > 40
      ? "status-open"
      : (stats.available_seats > 0 ? "status-limited" : "status-full");

    this.avail_count_elem.textContent = `${stats.available_seats} / ${stats.total_seats}`;
    this.avail_count_elem.className = `session-avail-count ${status_cls}`;
    this.avail_sub_elem.textContent = `${100 - stats.occupancy_pct}% available`;

    this.Render_Breakdown_Pills(stats.breakdown || []);
  }

  /**
   * Renders per-category seat availability chips (Standard, Full Recliner, Couples, Private Box, etc.).
   * @param {Array<object>} breakdown - Category availability stats.
   */
  Render_Breakdown_Pills(breakdown)
  {
    this.breakdown_elem.innerHTML = "";
    if (breakdown.length > 0)
    {
      for (const cat of breakdown)
      {
        const pill = document.createElement("span");
        pill.className = `seat-cat-pill ${cat.available > 0 ? "has-avail" : "sold-out"}`;
        pill.textContent = `${cat.label}: ${cat.available}/${cat.total}`;
        this.breakdown_elem.appendChild(pill);
      }
      this.breakdown_elem.hidden = false;
    }
    else
    {
      this.breakdown_elem.hidden = true;
    }
  }

  /**
   * Triggers a PNG file download of the generated seating map.
   */
  Download_Image()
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

  /**
   * Handles clicking the seating image or Expand button.
   */
  On_Click_Preview()
  {
    if (this.image_data_url)
    {
      this.dispatchEvent(new CustomEvent("preview",
      {
        bubbles: true,
        detail:
        {
          session: this.session_data,
          seating: this.seating_data,
          image_data_url: this.image_data_url,
          image_filename: this.image_filename
        }
      }));
    }
  }

  /**
   * Handles clicking the Download PNG button.
   */
  On_Click_Download()
  {
    this.Download_Image();
  }

  /**
   * Handles copying the generated PNG image to the system clipboard.
   */
  async On_Click_Copy()
  {
    if (this.image_data_url)
    {
      const orig_label = this.copy_btn.textContent;
      try
      {
        const blob = await (await fetch(this.image_data_url)).blob();
        if (navigator.clipboard && window.ClipboardItem)
        {
          await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
          this.copy_btn.textContent = "Copied!";
        }
        else
        {
          this.Download_Image();
          this.copy_btn.textContent = "Saved PNG";
        }
      }
      catch
      {
        this.Download_Image();
        this.copy_btn.textContent = "Saved PNG";
      }

      setTimeout(() =>
      {
        this.copy_btn.textContent = orig_label;
      }, 1800);
    }
  }

  /**
   * Emits a refresh request event so the parent page re-scrapes this session's live seating.
   */
  On_Click_Refresh()
  {
    if (this.session_data)
    {
      this.dispatchEvent(new CustomEvent("refresh",
      {
        bubbles: true,
        detail: { session: this.session_data, card_elem: this }
      }));
    }
  }
}

Utils.Register_Element(DeSessionSeatingCard);
export default DeSessionSeatingCard;
