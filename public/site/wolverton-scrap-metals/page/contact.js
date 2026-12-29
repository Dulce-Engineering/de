/**
 * @file contact.js — Controller for `/contact.html` hydrating operating hours,
 * open/closed badge, map directions, contact buttons, and compliance credentials.
 *
 * @module wolverton-scrap-metals/page/contact
 */

import CmsService from "../lib/Cms_Service.js";

window.addEventListener("DOMContentLoaded", Init_Contact);

/**
 * Loads site configuration from CmsService and renders hours, links, and licensing details.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Init_Contact()
{
  const site_cfg = await CmsService.Get_Site_Config();
  if (site_cfg)
  {
    const status = CmsService.Get_Open_Status(site_cfg);
    contact_status_badge.textContent = status.status_label;
    contact_status_badge.className = "badge " + (status.is_open ? "badge-ok" : "badge-danger");

    const day_names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const today_name = day_names[new Date().getDay()];

    contact_hours_tbody.innerHTML = site_cfg.hours.map(entry =>
    {
      const row_classes = [];
      if (entry.day === today_name)
      {
        row_classes.push("is-today");
      }
      if (entry.day === "Saturday")
      {
        row_classes.push("is-sat");
      }
      return `
        <tr class="${row_classes.join(" ")}">
          <td>${entry.day}</td>
          <td>${entry.display}</td>
        </tr>
      `;
    }).join("");

    contact_gate_note.textContent = site_cfg.gate_closure_note;
    contact_address_elem.textContent = site_cfg.full_address;
    if (site_cfg.landmark_note)
    {
      contact_landmark_elem.textContent = site_cfg.landmark_note;
    }

    contact_call_btn.href = site_cfg.phone_href;
    contact_call_btn.textContent = "Call Now: " + site_cfg.phone_display;

    contact_maps_btn.href = site_cfg.maps_url;
    contact_maps_btn_2.href = site_cfg.maps_url;

    contact_yard_phone.href = site_cfg.phone_href;
    contact_yard_phone.textContent = "Yard Desk: " + site_cfg.phone_display;

    contact_email_link.href = "mailto:" + site_cfg.email;
    contact_email_link.textContent = "Email: " + site_cfg.email;

    comp_abn_elem.textContent = "ABN: " + site_cfg.compliance.abn;
    comp_dealer_elem.textContent = site_cfg.compliance.dealer_registration;
    comp_liability_elem.textContent = site_cfg.compliance.public_liability;
    if (Array.isArray(site_cfg.accessibility) && site_cfg.accessibility.length > 0)
    {
      comp_access_elem.textContent = site_cfg.accessibility.join(" & ");
    }

    contact_review_title.textContent = `Rated ${site_cfg.google_rating} Stars on Google (${site_cfg.google_review_count} Reviews)`;
    contact_review_btn.href = site_cfg.google_reviews_url;
  }
}
