/**
 * @file prices.js — Controller for `/prices.html` hydrating accepted materials,
 * prohibited items, and scrap preparation tips from CmsService.
 *
 * @module wolverton-scrap-metals/page/prices
 */

import CmsService from "../lib/Cms_Service.js";

window.addEventListener("DOMContentLoaded", Init_Prices);

/**
 * Loads the prices & materials bundle from CmsService and populates acceptance lists and tips.
 *
 * @async
 * @returns {Promise<void>}
 */
async function Init_Prices()
{
  const bundle = await CmsService.Get_Prices_Bundle();
  const acceptance = bundle.acceptance;
  const prep_tips = bundle.prep_tips;

  if (acceptance)
  {
    prices_nonferrous_list.innerHTML = (acceptance.non_ferrous || [])
      .map(item => `<li>${item}</li>`)
      .join("");

    prices_ferrous_list.innerHTML = (acceptance.ferrous || [])
      .map(item => `<li>${item}</li>`)
      .join("");

    prices_prohibited_list.innerHTML = (acceptance.prohibited || [])
      .map(entry => `<li><strong>${entry.item}</strong> — ${entry.reason}</li>`)
      .join("");
  }

  if (Array.isArray(prep_tips) && prep_tips.length > 0)
  {
    prices_tips_grid.innerHTML = prep_tips.map(tip => `
      <article class="card">
        <span class="badge badge-ok" style="margin-bottom:0.5rem;">${tip.gain}</span>
        <h3>${tip.title}</h3>
        <p style="margin-bottom:0;">${tip.summary}</p>
      </article>
    `).join("");
  }
}
