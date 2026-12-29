/**
 * @file home.js — Homepage controller hydrating dynamic CMS acceptance lists,
 * contact/directions links, Google Reviews highlights, and compliance badges.
 *
 * @module wolverton-scrap-metals/page/home
 */

import CmsService from "../lib/Cms_Service.js";

window.addEventListener("DOMContentLoaded", Init_Home);

/**
 * Loads CMS configuration, review highlights, and acceptance taxonomy into the homepage.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Init_Home()
{
  const payload = await CmsService.Load_Payload();
  const site_cfg = payload.site;
  const acceptance = payload.acceptance;

  if (site_cfg)
  {
    hero_directions_btn.href = site_cfg.maps_url;
    hero_address_elem.textContent = site_cfg.full_address;
    if (site_cfg.landmark_note)
    {
      hero_landmark_elem.textContent = site_cfg.landmark_note;
    }
    hero_hours_elem.textContent = site_cfg.hours_summary;
    hero_call_btn.href = site_cfg.phone_href;
    hero_call_btn.textContent = "Call Yard Desk: " + site_cfg.phone_display;

    home_review_rating.textContent = `${site_cfg.google_rating} Stars on Google (${site_cfg.google_review_count} Verified Reviews)`;
    home_review_btn.href = site_cfg.google_reviews_url;

    badge_abn.textContent = site_cfg.compliance.abn;
    badge_dealer.textContent = site_cfg.compliance.dealer_registration;

    if (Array.isArray(site_cfg.review_highlights) && site_cfg.review_highlights.length > 0)
    {
      home_reviews_grid.innerHTML = site_cfg.review_highlights.map(rev => `
        <blockquote class="card" style="margin:0;">
          <div class="stars" aria-label="${rev.rating} out of 5 stars">★★★★★</div>
          <p style="margin:0.5rem 0;">&ldquo;${rev.quote}&rdquo;</p>
          <footer class="form-hint" style="margin:0;font-weight:700;">&mdash; ${rev.author}, Google Review</footer>
        </blockquote>
      `).join("");
    }
  }

  if (acceptance)
  {
    if (acceptance.ferrous?.length)
    {
      home_ferrous_list.innerHTML = acceptance.ferrous.map(item => `<li>${item}</li>`).join("");
    }
    if (acceptance.non_ferrous?.length)
    {
      home_nonferrous_list.innerHTML = acceptance.non_ferrous.map(item => `<li>${item}</li>`).join("");
    }
    if (acceptance.prohibited?.length)
    {
      home_prohibited_list.innerHTML = acceptance.prohibited
        .map(entry => `<li><strong>${entry.item}</strong> — ${entry.reason}</li>`)
        .join("");
    }
  }
}
