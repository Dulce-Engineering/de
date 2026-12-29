import Utils from "../../../../lib/Utils.js";
import CmsService from "../../lib/Cms_Service.js";

/**
 * DePriceTable displays indicative daily scrap metal pricing from CmsService
 * with an automated "Last Updated" timestamp and weighbridge grading disclaimer.
 *
 * Supports two display modes via the `mode` attribute:
 * - `"snapshot"`: Compact top-rates table for the homepage with link to full prices.
 * - `"full"`: Complete filterable and searchable rate schedule for the `/prices` page.
 *
 * @customElement de-price-table
 * @attribute {string} [mode="snapshot"] - Display mode (`"snapshot"` or `"full"`).
 * @property {HTMLElement} updated_elem - Timestamp display element.
 * @property {HTMLElement} controls_elem - Filter/search toolbar (hidden in snapshot mode).
 * @property {HTMLInputElement} search_input_elem - Live keyword filter input.
 * @property {HTMLElement} tbody_elem - Table body container for price rows.
 * @property {HTMLElement} disclaimer_elem - Weighbridge grading disclaimer element.
 * @property {HTMLElement} footer_cta_elem - Snapshot link wrapper to the full price page.
 */
class DePriceTable extends HTMLElement
{
  static tname = "de-price-table";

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
   * Initializes internal state and binds event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
    this.price_items = [];
    this.active_category = "all";
    this.search_query = "";
  }

  /**
   * Renders the table layout and fetches live rates from CmsService.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
    this.Load_Prices();
  }

  /**
   * Renders the component shell and binds `cid` element shortcuts.
   *
   * @returns {void}
   */
  Render()
  {
    const mode = this.getAttribute("mode") || "snapshot";
    const is_full = mode === "full";
    const heading_text = is_full
      ? "Indicative Daily Scrap Metal Prices"
      : "Today's Top Rates ($/kg)";

    const html = `
      <div class="wsm-price-box">
        <div class="wsm-price-top">
          <div>
            <h2 class="wsm-price-heading">${heading_text}</h2>
            <p class="wsm-price-updated">
              Last updated: <strong cid="updated_elem">Loading…</strong>
            </p>
          </div>
          <span class="badge badge-copper">AUD Indicative</span>
        </div>

        <div cid="controls_elem" class="wsm-price-controls ${is_full ? "" : "hidden"}">
          <div class="wsm-filter-tabs" role="tablist" aria-label="Filter scrap metal category">
            <button cid="tab_all_btn" class="wsm-tab-btn is-active" type="button" data-cat="all" role="tab" aria-selected="true">All Metals</button>
            <button cid="tab_nonferrous_btn" class="wsm-tab-btn" type="button" data-cat="non-ferrous" role="tab" aria-selected="false">Non-Ferrous ($/kg)</button>
            <button cid="tab_ferrous_btn" class="wsm-tab-btn" type="button" data-cat="ferrous" role="tab" aria-selected="false">Ferrous ($/tonne)</button>
          </div>
          <div class="wsm-search-wrap">
            <label class="sr-only" for="wsm_price_search">Search scrap metal grade</label>
            <input cid="search_input_elem" id="wsm_price_search" type="search" placeholder="Search e.g. copper, brass, battery, steel…">
          </div>
        </div>

        <div class="wsm-table-scroll">
          <table class="wsm-price-table">
            <thead>
              <tr>
                <th scope="col">Material &amp; Grade</th>
                <th scope="col" class="wsm-col-cat ${is_full ? "" : "hidden"}">Category</th>
                <th scope="col" class="wsm-col-rate">Indicative Range</th>
              </tr>
            </thead>
            <tbody cid="tbody_elem">
              <tr>
                <td colspan="3">Loading latest yard rates…</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p cid="disclaimer_elem" class="wsm-price-disclaimer">
          Final grades &amp; weights determined at the weighbridge scale.
        </p>

        <div cid="footer_cta_elem" class="wsm-price-footer ${is_full ? "hidden" : ""}">
          <a class="btn btn-secondary btn-block-mobile" href="./prices.html">
            View Full Price List &amp; Prep Tips &rarr;
          </a>
        </div>
      </div>
    `;

    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    if (is_full)
    {
      this.tab_all_btn.addEventListener("click", this.On_Click_Category);
      this.tab_nonferrous_btn.addEventListener("click", this.On_Click_Category);
      this.tab_ferrous_btn.addEventListener("click", this.On_Click_Category);
      this.search_input_elem.addEventListener("input", this.On_Input_Search);
    }
  }

  /**
   * Fetches the prices bundle from CmsService and renders rows.
   *
   * @async
   * @returns {Promise<void>}
   */
  async Load_Prices()
  {
    const bundle = await CmsService.Get_Prices_Bundle();
    if (bundle?.prices && this.tbody_elem)
    {
      this.price_items = bundle.prices.items || [];
      this.updated_elem.textContent = bundle.prices.last_updated || "Today";
      this.disclaimer_elem.textContent = bundle.prices.disclaimer || "";
      this.Render_Rows();
    }
  }

  /**
   * Filters `this.price_items` by mode, active category, and search query, then updates the table body.
   *
   * @returns {void}
   */
  Render_Rows()
  {
    const mode = this.getAttribute("mode") || "snapshot";
    const is_full = mode === "full";
    const filtered_items = this.Get_Filtered_Items(is_full);

    let html_rows = "";
    if (filtered_items.length === 0)
    {
      html_rows = `
        <tr>
          <td colspan="3" class="wsm-empty-row">No matching scrap grades found. Try clearing your filter or call our yard desk.</td>
        </tr>
      `;
    }
    else
    {
      html_rows = filtered_items.map(item => this.Build_Row_Html(item, is_full)).join("");
    }

    this.tbody_elem.innerHTML = html_rows;
  }

  /**
   * Returns the list of items matching the current display mode, category tab, and search text.
   *
   * @param {boolean} is_full - True for full schedule mode, false for homepage snapshot mode.
   * @returns {Array<Object>} Filtered price item records.
   */
  Get_Filtered_Items(is_full)
  {
    let res = this.price_items;

    if (!is_full)
    {
      res = res.filter(item => item.featured);
    }
    else
    {
      if (this.active_category !== "all")
      {
        res = res.filter(item => item.category === this.active_category);
      }

      if (this.search_query)
      {
        const needle = this.search_query.toLowerCase();
        res = res.filter(item =>
          item.name.toLowerCase().includes(needle) ||
          (item.notes && item.notes.toLowerCase().includes(needle))
        );
      }
    }

    return res;
  }

  /**
   * Formats a single price row into HTML markup.
   *
   * @param {Object} item - Price item record from CmsService.
   * @param {boolean} is_full - True to include category badge and grading notes.
   * @returns {string} HTML `<tr>` string.
   */
  Build_Row_Html(item, is_full)
  {
    const rate_str = this.Format_Range(item.rate_min, item.rate_max, item.unit);
    const cat_label = item.category === "ferrous" ? "Ferrous" : "Non-Ferrous";
    const badge_cls = item.category === "ferrous" ? "badge-steel" : "badge-copper";
    const notes_html = is_full && item.notes ? `<div class="wsm-grade-note">${item.notes}</div>` : "";
    const cat_cell = is_full
      ? `<td class="wsm-col-cat"><span class="badge ${badge_cls}">${cat_label}</span></td>`
      : `<td class="wsm-col-cat hidden"></td>`;

    const res = `
      <tr>
        <td>
          <div class="wsm-grade-name">${item.name}</div>
          ${notes_html}
        </td>
        ${cat_cell}
        <td class="wsm-col-rate">
          <span class="wsm-rate-val">${rate_str}</span>
        </td>
      </tr>
    `;

    return res;
  }

  /**
   * Formats a numeric min/max price pair into an AUD range string.
   *
   * @param {number} min_val - Lower indicative bound.
   * @param {number} max_val - Upper indicative bound.
   * @param {string} unit - Unit label (`"kg"` or `"tonne"`).
   * @returns {string} Formatted AUD price range string.
   */
  Format_Range(min_val, max_val, unit)
  {
    const decimals = unit === "tonne" ? 0 : 2;
    const min_str = "$" + Number(min_val).toFixed(decimals);
    const max_str = "$" + Number(max_val).toFixed(decimals);
    const res = `${min_str} – ${max_str} / ${unit}`;
    return res;
  }

  /**
   * Handles category tab clicks in full mode.
   *
   * @param {MouseEvent} event - Click event from a category tab button.
   * @returns {void}
   */
  On_Click_Category(event)
  {
    const btn_elem = event.currentTarget;
    this.active_category = btn_elem.dataset.cat || "all";

    const tabs = [this.tab_all_btn, this.tab_nonferrous_btn, this.tab_ferrous_btn];
    for (const tab_btn of tabs)
    {
      const is_selected = tab_btn === btn_elem;
      tab_btn.classList.toggle("is-active", is_selected);
      tab_btn.setAttribute("aria-selected", String(is_selected));
    }

    this.Render_Rows();
  }

  /**
   * Handles live search filtering in full mode.
   *
   * @param {InputEvent} event - Input event from the search field.
   * @returns {void}
   */
  On_Input_Search(event)
  {
    this.search_query = event.target.value.trim();
    this.Render_Rows();
  }
}

Utils.Register_Element(DePriceTable);
export default DePriceTable;
