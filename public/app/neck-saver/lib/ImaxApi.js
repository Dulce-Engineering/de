/**
 * ImaxApi communicates with the backend scraper endpoints (/api/imax/*)
 * to load live Event Cinemas IMAX Sydney viewing sessions and seating layouts.
 */
class ImaxApi
{
  static API_BASE = "/api/imax";

  /**
   * Extracts a numeric session ID from either a raw number or an Event Cinemas booking URL.
   * @param {string | number} raw_input - Session ID or full URL.
   * @returns {number | null} Parsed session ID, or null if invalid.
   */
  static Parse_Session_Id(raw_input)
  {
    let res = null;

    if (typeof raw_input === "number" && Number.isInteger(raw_input) && raw_input > 0)
    {
      res = raw_input;
    }
    else if (typeof raw_input === "string")
    {
      const trimmed_str = raw_input.trim();
      const param_match = trimmed_str.match(/sessionId=(\d+)/i);
      if (param_match)
      {
        res = Number.parseInt(param_match[1], 10);
      }
      else if (/^\d+$/.test(trimmed_str))
      {
        const parsed_num = Number.parseInt(trimmed_str, 10);
        if (parsed_num > 0)
        {
          res = parsed_num;
        }
      }
    }

    return res;
  }

  /**
   * Fetches all viewing sessions across every available date in a given month.
   * @param {string | null} [month_str] - Month in YYYY-MM format (optional).
   * @param {boolean} [force_refresh] - Bypass backend cache when true.
   * @returns {Promise<object>} Scraped month sessions payload.
   */
  static async Fetch_Month_Sessions(month_str, force_refresh)
  {
    const params = new URLSearchParams();
    if (month_str)
    {
      params.set("month", month_str);
    }
    if (force_refresh)
    {
      params.set("refresh", "1");
    }

    const query = params.toString();
    const url = `${ImaxApi.API_BASE}/month${query ? `?${query}` : ""}`;
    const res = await ImaxApi.Request_Json(url);
    return res;
  }

  /**
   * Fetches all viewing sessions and available dates for a given day.
   * @param {string | null} [date_str] - Date in YYYY-MM-DD format (optional).
   * @param {boolean} [force_refresh] - Bypass backend cache when true.
   * @returns {Promise<object>} Scraped sessions payload.
   */
  static async Fetch_Sessions(date_str, force_refresh)
  {
    const params = new URLSearchParams();
    if (date_str)
    {
      params.set("date", date_str);
    }
    if (force_refresh)
    {
      params.set("refresh", "1");
    }

    const query = params.toString();
    const url = `${ImaxApi.API_BASE}/sessions${query ? `?${query}` : ""}`;
    const res = await ImaxApi.Request_Json(url);
    return res;
  }

  /**
   * Fetches the live seating layout and statistics for a single viewing session.
   * @param {number | string} session_id - Event Cinemas session ID or ticket URL.
   * @param {boolean} [force_refresh] - Bypass backend cache when true.
   * @returns {Promise<object>} Scraped seating payload.
   */
  static async Fetch_Seating(session_id, force_refresh)
  {
    const parsed_id = ImaxApi.Parse_Session_Id(session_id);
    if (!parsed_id)
    {
      throw new Error("Please enter a valid Event Cinemas Session ID or ticket URL.");
    }

    const params = new URLSearchParams({ sessionId: String(parsed_id) });
    if (force_refresh)
    {
      params.set("refresh", "1");
    }

    const url = `${ImaxApi.API_BASE}/seating?${params.toString()}`;
    const res = await ImaxApi.Request_Json(url);
    return res;
  }

  /**
   * Fetches all sessions and their seating layouts for a given date.
   * @param {string | null} [date_str] - Date in YYYY-MM-DD format.
   * @param {boolean} [force_refresh] - Bypass backend cache when true.
   * @returns {Promise<object>} Scraped sessions with seating payload.
   */
  static async Fetch_Day_With_Seating(date_str, force_refresh)
  {
    const params = new URLSearchParams();
    if (date_str)
    {
      params.set("date", date_str);
    }
    if (force_refresh)
    {
      params.set("refresh", "1");
    }

    const query = params.toString();
    const url = `${ImaxApi.API_BASE}/day${query ? `?${query}` : ""}`;
    const res = await ImaxApi.Request_Json(url);
    return res;
  }

  /**
   * Performs a JSON GET request and unwraps the `{ ok, data, error }` envelope.
   * @param {string} url - Endpoint URL.
   * @returns {Promise<object>} Unwrapped response `data`.
   */
  static async Request_Json(url)
  {
    const response = await fetch(url, { headers: { "Accept": "application/json" } });
    const text = await response.text();
    let payload = null;

    try
    {
      payload = JSON.parse(text);
    }
    catch
    {
      throw new Error(`Unexpected response from ${url} (HTTP ${response.status})`);
    }

    if (!response.ok || !payload || !payload.ok)
    {
      const err_msg = (payload && payload.error) || `Request failed with HTTP ${response.status}`;
      throw new Error(err_msg);
    }

    const res = payload.data;
    return res;
  }
}

export default ImaxApi;
