/**
 * @file services.js — Controller for `/services.html` rendering commercial service cards
 * and handling mocked Tradie Account applications via QuoteService.
 *
 * @module wolverton-scrap-metals/page/services
 */

import CmsService from "../lib/Cms_Service.js";
import QuoteService from "../lib/Quote_Service.js";

window.addEventListener("DOMContentLoaded", Init_Services);

/**
 * Initializes the Commercial Services page and wires the Tradie Account form.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Init_Services()
{
  const services = await CmsService.Get_Services();
  if (services?.commercial?.length)
  {
    services_commercial_grid.innerHTML = services.commercial.map(item => `
      <article class="card card-accent" id="${item.id}">
        <h3>${item.title}</h3>
        <p>${item.summary}</p>
        <ul class="check-list">
          ${item.points.map(pt => `<li>${pt}</li>`).join("")}
        </ul>
      </article>
    `).join("");
  }

  tradie_app_form.addEventListener("submit", On_Submit_Tradie_App);
}

/**
 * Validates and submits a Tradie Account application via mocked QuoteService.
 *
 * @async
 * @param {SubmitEvent} event - Form submission event.
 * @returns {Promise<void>}
 */
async function On_Submit_Tradie_App(event)
{
  event.preventDefault();

  const business_name = tradie_business.value.trim();
  const abn = tradie_abn.value.trim();
  const contact_name = tradie_contact.value.trim();
  const phone = tradie_phone.value.trim();
  const email = tradie_email.value.trim();

  if (!business_name || !abn || !contact_name || !phone || !email)
  {
    tradie_feedback_elem.className = "form-feedback error";
    tradie_feedback_elem.textContent = "Please complete all required (*) business and contact fields.";
  }
  else
  {
    tradie_submit_btn.disabled = true;
    tradie_submit_btn.textContent = "Submitting Application…";

    const res = await QuoteService.Apply_Tradie_Account({
      business_name,
      abn,
      contact_name,
      phone,
      email,
      monthly_volume: tradie_volume.value
    });

    tradie_submit_btn.disabled = false;
    tradie_submit_btn.textContent = "Submit Tradie Account Application";

    if (res?.ok)
    {
      tradie_feedback_elem.className = "form-feedback success";
      tradie_feedback_elem.textContent = `Tradie account application received (Ref: ${res.reference_no}). Our commercial desk will verify your ABN and send onboarding details to ${email}.`;
      tradie_app_form.reset();
    }
  }
}
