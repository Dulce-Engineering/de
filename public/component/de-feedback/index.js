import Utils from "../../lib/Utils.js";

const DEFAULT_CLIENT_URL = "/api/dashboard/rpc-client";
const DEFAULT_SERVER_HOST = "/api/dashboard";

/**
 * DeFeedback is a reusable, zero-login feedback button and modal dialog Web Component
 * designed to drop into any Dulce Engineering PWA or website.
 *
 * Lazy-loads the `Feedback` RPC_Buddy client from the dedicated `/api/dashboard`
 * Cloud Function upon submission and dispatches a `submitted` CustomEvent on success.
 *
 * @customElement de-feedback
 * @attribute {string} [app="unknown"] - Source application slug (e.g. `"porottoz"`, `"jopr"`).
 * @attribute {string} [version=""] - Source application version string.
 * @attribute {string} [label="Feedback"] - Text or icon rendered on the trigger button.
 * @attribute {string} [btn-title="Send Feedback"] - Tooltip / `aria-label` for the trigger button.
 * @attribute {boolean} [hide-trigger] - When present, hides the built-in trigger button so the dialog can be opened programmatically via `Open()` (e.g., from a `<de-toolbar-menu>` item).
 * @attribute {string} [api-client-url="/api/dashboard/rpc-client"] - Override for RPC_Buddy client URL.
 * @attribute {string} [api-server-host="/api/dashboard"] - Override for RPC_Buddy server host prefix.
 * @property {HTMLButtonElement} open_btn - Trigger button that opens the feedback dialog.
 * @property {HTMLDialogElement} dlg_elem - Native modal `<dialog>` element.
 * @property {HTMLFormElement} form_elem - Feedback form inside the dialog.
 * @property {HTMLSelectElement} type_elem - Feedback category select (`feature`, `bug`, `comment`, `praise`).
 * @property {HTMLTextAreaElement} message_elem - Feedback message textarea.
 * @property {HTMLInputElement} email_elem - Optional reply email input.
 * @property {HTMLInputElement} honeypot_elem - Hidden anti-spam honeypot field.
 * @property {HTMLButtonElement} submit_btn - Submit button.
 * @property {HTMLButtonElement} cancel_btn - Cancel / close button.
 * @property {HTMLElement} status_elem - Inline validation, success, or error message container.
 * @fires CustomEvent#submitted - Fired when feedback is successfully saved (`detail: { id, app, type }`).
 */
class DeFeedback extends HTMLElement
{
  static tname = "de-feedback";

  /**
   * Initializes component state and binds `On_` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.api_class = null;
  }

  /**
   * Renders the trigger button and dialog when connected to the DOM.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
  }

  /**
   * Renders the trigger button and modal dialog markup and attaches listeners.
   *
   * @returns {void}
   */
  Render()
  {
    const label = this.getAttribute("label") || "Feedback";
    const btn_title = this.getAttribute("btn-title") || "Send Feedback";
    const app_name = this.getAttribute("app") || "this app";
    const hide_trigger = this.hasAttribute("hide-trigger") ? " hidden" : "";

    const html = `
      <button cid="open_btn" class="de-fb-trigger" type="button" title="${btn_title}" aria-label="${btn_title}"${hide_trigger}>
        ${label}
      </button>

      <dialog cid="dlg_elem" class="de-fb-dialog" aria-labelledby="de_fb_heading">
        <form cid="form_elem" class="de-fb-form" novalidate>
          <header class="de-fb-header">
            <h2 id="de_fb_heading" class="de-fb-title">Send Feedback</h2>
            <button cid="close_btn" class="de-fb-close" type="button" aria-label="Close feedback dialog">&times;</button>
          </header>

          <p class="de-fb-intro">
            Help improve <strong>${app_name}</strong> &mdash; no login required.
          </p>

          <div class="de-fb-field">
            <label for="de_fb_type">Category</label>
            <select cid="type_elem" id="de_fb_type" name="type">
              <option value="feature">Feature Idea</option>
              <option value="bug">Bug / Something Broken</option>
              <option value="comment">General Comment</option>
              <option value="praise">What's Working Well</option>
            </select>
          </div>

          <div class="de-fb-field">
            <label for="de_fb_msg">Your Feedback *</label>
            <textarea
              cid="message_elem"
              id="de_fb_msg"
              name="message"
              rows="4"
              maxlength="2000"
              required
              placeholder="What would make this app more useful for you?"
            ></textarea>
          </div>

          <div class="de-fb-field">
            <label for="de_fb_email">Email (optional)</label>
            <input
              cid="email_elem"
              id="de_fb_email"
              name="email"
              type="email"
              maxlength="160"
              placeholder="Only if you'd like a reply"
            >
          </div>

          <div class="de-fb-hp" aria-hidden="true">
            <label for="de_fb_website">Website</label>
            <input cid="honeypot_elem" id="de_fb_website" name="website" type="text" tabindex="-1" autocomplete="off">
          </div>

          <div cid="status_elem" class="de-fb-status hidden" role="status" aria-live="polite"></div>

          <footer class="de-fb-footer">
            <button cid="cancel_btn" class="de-fb-btn de-fb-btn-secondary" type="button">Cancel</button>
            <button cid="submit_btn" class="de-fb-btn de-fb-btn-primary" type="submit">Send Feedback</button>
          </footer>
        </form>
      </dialog>
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.open_btn.addEventListener("click", this.On_Click_Open);
    this.close_btn.addEventListener("click", this.On_Click_Cancel);
    this.cancel_btn.addEventListener("click", this.On_Click_Cancel);
    this.form_elem.addEventListener("submit", this.On_Submit);
  }

  /**
   * Programmatically opens the modal feedback dialog.
   *
   * @returns {void}
   */
  Open()
  {
    this.On_Click_Open();
  }

  /**
   * Programmatically closes the modal feedback dialog.
   *
   * @returns {void}
   */
  Close()
  {
    this.On_Click_Cancel();
  }

  /**
   * Opens the modal feedback dialog and clears any prior status message.
   *
   * @returns {void}
   */
  On_Click_Open()
  {
    this.Hide_Status();
    this.dlg_elem.showModal();
    this.message_elem.focus();
  }

  /**
   * Closes the modal feedback dialog.
   *
   * @returns {void}
   */
  On_Click_Cancel()
  {
    this.dlg_elem.close();
  }

  /**
   * Lazy-loads and caches the `Feedback` RPC_Buddy client class.
   *
   * @async
   * @returns {Promise<Function|null>} Loaded `Feedback` RPC proxy class, or `null` on failure.
   */
  async Get_Feedback_API()
  {
    let res = this.api_class || window.Feedback || null;

    if (!res)
    {
      const api_client_url = this.getAttribute("api-client-url") || DEFAULT_CLIENT_URL;
      const api_server_host = this.getAttribute("api-server-host") || DEFAULT_SERVER_HOST;
      const apis = await Utils.Import_API({ api_client_url, api_server_host });
      if (apis?.Feedback)
      {
        this.api_class = apis.Feedback;
        res = apis.Feedback;
      }
    }

    return res;
  }

  /**
   * Validates and submits feedback via the `Feedback.Save` RPC endpoint.
   *
   * @async
   * @param {SubmitEvent} event - Form submit event.
   * @returns {Promise<void>}
   */
  async On_Submit(event)
  {
    event.preventDefault();

    const message = this.message_elem.value.trim();
    if (!message)
    {
      this.Show_Status("error", "Please enter a brief message before sending.");
    }
    else
    {
      this.submit_btn.disabled = true;
      this.submit_btn.textContent = "Sending…";
      this.Hide_Status();

      try
      {
        const Feedback_API = await this.Get_Feedback_API();
        if (!Feedback_API)
        {
          this.Show_Status("error", "Feedback service is temporarily unavailable. Please try again later.");
        }
        else
        {
          const payload =
          {
            app: this.getAttribute("app") || "unknown",
            version: this.getAttribute("version") || "",
            type: this.type_elem.value,
            message,
            email: this.email_elem.value.trim(),
            page_url: window.location.href,
            website: this.honeypot_elem.value
          };

          const result = await Feedback_API.Save(payload);
          if (result?.ok)
          {
            this.Show_Status("success", "Thanks! Your feedback has been received.");
            this.form_elem.reset();
            this.dispatchEvent(new CustomEvent("submitted", {
              bubbles: true,
              detail: { id: result.id, app: payload.app, type: payload.type }
            }));
            setTimeout(() =>
            {
              if (this.dlg_elem.open)
              {
                this.dlg_elem.close();
              }
            }, 1400);
          }
          else
          {
            this.Show_Status("error", result?.error || "Could not send feedback right now.");
          }
        }
      }
      catch (err)
      {
        console.error("DeFeedback.On_Submit():", err);
        this.Show_Status("error", "Unable to reach feedback server. Please check your connection.");
      }

      this.submit_btn.disabled = false;
      this.submit_btn.textContent = "Send Feedback";
    }
  }

  /**
   * Displays an inline status banner inside the feedback dialog.
   *
   * @param {"success"|"error"} kind - Status variant.
   * @param {string} text - Message text to display.
   * @returns {void}
   */
  Show_Status(kind, text)
  {
    this.status_elem.textContent = text;
    this.status_elem.className = `de-fb-status de-fb-status-${kind}`;
  }

  /**
   * Hides the inline status banner.
   *
   * @returns {void}
   */
  Hide_Status()
  {
    this.status_elem.textContent = "";
    this.status_elem.className = "de-fb-status hidden";
  }
}

Utils.Register_Element(DeFeedback);
export default DeFeedback;
