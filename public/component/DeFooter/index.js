import Utils from "../../lib/Utils.js";

const DEFAULT_CLIENT_URL = "/api/dashboard/rpc-client";
const DEFAULT_SERVER_HOST = "/api/dashboard";

/**
 * DeFooter renders the global Dulce Engineering site footer and a working
 * "Contact Us" modal dialog backed by the `/api/dashboard` `Feedback.Save` RPC endpoint.
 *
 * @customElement de-footer
 * @property {HTMLAnchorElement} open_btn - Footer CTA button that opens the contact modal.
 * @property {HTMLDialogElement} dlg_elem - Contact Us modal dialog.
 * @property {HTMLImageElement} close_btn - Close button inside the dialog header.
 * @property {HTMLInputElement} name_elem - Sender name input.
 * @property {HTMLInputElement} email_elem - Sender email input.
 * @property {HTMLTextAreaElement} msg_elem - Inquiry message textarea.
 * @property {HTMLInputElement} honeypot_elem - Hidden anti-spam honeypot field.
 * @property {HTMLElement} status_elem - Status feedback label.
 * @property {HTMLButtonElement} send_btn - Submit button.
 */
class DeFooter extends HTMLElement
{
  static tname = "de-footer";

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
   * Renders the footer and wires modal listeners when connected to the DOM.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
  }

  /**
   * Resets fields and opens the Contact Us modal dialog.
   *
   * @returns {void}
   */
  On_Click_Open()
  {
    this.name_elem.value = "";
    this.email_elem.value = "";
    this.msg_elem.value = "";
    this.honeypot_elem.value = "";
    this.status_elem.textContent = "";
    this.status_elem.style.visibility = "hidden";
    this.send_btn.disabled = false;
    this.dlg_elem.showModal();
  }

  /**
   * Closes the Contact Us modal dialog.
   *
   * @returns {void}
   */
  On_Click_Close()
  {
    this.dlg_elem.close();
  }

  /**
   * Lazy-loads and caches the `Feedback` RPC_Buddy client class.
   *
   * @async
   * @returns {Promise<Function|null>} Loaded `Feedback` proxy class, or `null`.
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
   * Validates and submits the Contact Us message to `Feedback.Save`.
   *
   * @async
   * @returns {Promise<void>}
   */
  async On_Click_Send()
  {
    const message = this.msg_elem.value.trim();
    if (!message)
    {
      this.Show_Status("Please enter a message.", "#fca5a5");
    }
    else
    {
      this.send_btn.disabled = true;
      this.Show_Status("Sending…", "#ffffff");

      try
      {
        const Feedback_API = await this.Get_Feedback_API();
        if (!Feedback_API)
        {
          this.Show_Status("Unable to reach server. Please try again later.", "#fca5a5");
          this.send_btn.disabled = false;
        }
        else
        {
          const payload =
          {
            app: "website",
            version: "",
            type: "contact",
            name: this.name_elem.value.trim(),
            email: this.email_elem.value.trim(),
            message,
            page_url: window.location.href,
            website: this.honeypot_elem.value
          };

          const result = await Feedback_API.Save(payload);
          if (result?.ok)
          {
            this.Show_Status("Your message was sent!", "#86efac");
            setTimeout(() =>
            {
              if (this.dlg_elem.open)
              {
                this.dlg_elem.close();
              }
            }, 1800);
          }
          else
          {
            this.Show_Status(result?.error || "Could not send message.", "#fca5a5");
            this.send_btn.disabled = false;
          }
        }
      }
      catch (err)
      {
        console.error("DeFooter.On_Click_Send():", err);
        this.Show_Status("Could not connect to feedback server.", "#fca5a5");
        this.send_btn.disabled = false;
      }
    }
  }

  /**
   * Updates the status text and visibility inside the dialog footer.
   *
   * @param {string} msg - Status text to show.
   * @param {string} [color] - Optional CSS text colour.
   * @returns {void}
   */
  Show_Status(msg, color)
  {
    this.status_elem.textContent = msg;
    this.status_elem.style.visibility = "visible";
    if (color)
    {
      this.status_elem.style.color = color;
    }
  }

  /**
   * Renders the footer markup, Contact Us modal, and binds event listeners.
   *
   * @returns {void}
   */
  Render()
  {
    this.classList.add("footer");
    this.innerHTML = `
      <img src="images-de/logo.svg" alt="Dulce Engineering">
      <ul hidden class="social-media">
        <li><a href="#">FB</a></li>
        <li><a href="#">TW</a></li>
        <li><a href="#">YT</a></li>
        <li><a href="#">BE</a></li>
      </ul>
      <h4>Creativity Starts Here</h4>
      <h2>Have an idea or project? Let's talk</h2>
      <a cid="open_btn" class="btn-contact">
        <span data-hover="LET'S DO THIS">GET IN TOUCH</span>
      </a>
      <div class="footer-bar"> 
        © 2026 Dulce Engineering - All rights reserved.
      </div>

      <dialog cid="dlg_elem">
        <header>
          <h5>Contact Us</h5>
          <img cid="close_btn" src="/images/cross-white.svg" alt="Close">
        </header>
        <main>
          <label for="de_footer_name">Name</label><input cid="name_elem" id="de_footer_name" type="text">
          <label for="de_footer_email">Email</label><input cid="email_elem" id="de_footer_email" type="email">
          <label for="de_footer_msg">Message</label><textarea cid="msg_elem" id="de_footer_msg" rows="10"></textarea>
          <input cid="honeypot_elem" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0;">
        </main>
        <footer>
          <span cid="status_elem"></span>
          <button cid="send_btn" type="button">Send</button>
        </footer>
      </dialog>
    `;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.open_btn.addEventListener("click", this.On_Click_Open);
    this.close_btn.addEventListener("click", this.On_Click_Close);
    this.send_btn.addEventListener("click", this.On_Click_Send);

    if (this.previousElementSibling)
    {
      const height = this.clientHeight + 100;
      this.previousElementSibling.style = "padding-bottom:" + height + "px";
    }
  }
}

Utils.Register_Element(DeFooter);
export default DeFooter;
