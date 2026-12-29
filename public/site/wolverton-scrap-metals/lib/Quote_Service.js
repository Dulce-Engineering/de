/**
 * @file Quote_Service.js — Mock RPC_Buddy client for quote submissions, bin bookings,
 * and commercial trade account applications.
 *
 * Persists mock submissions in `localStorage` so frontend flows can be exercised
 * end-to-end before connecting live `RPC_Buddy` endpoints.
 *
 * @module wolverton-scrap-metals/lib/Quote_Service
 */

const STORAGE_KEY = "wsm_mock_submissions_v1";

/**
 * QuoteService mocks an RPC_Buddy-generated backend client for lead capture
 * and commercial dispatch requests.
 *
 * @class QuoteService
 */
class QuoteService
{
  static last_rpc_status = null;
  static last_rpc = null;
  static On_Pre_Fetch = null;
  static On_Fetch = null;
  static On_Error = null;

  /**
   * Submits a photo-upload scrap load quote request (mocked).
   *
   * @async
   * @param {Object} payload - Quote form fields including `name`, `phone`, `suburb`, `est_weight`, `pickup_date`, `notes`, and `photos`.
   * @returns {Promise<Object>} Confirmation envelope with `ok`, `reference_no`, `submitted_at`, and `message`.
   */
  static async Submit_Quote(payload)
  {
    const res = await QuoteService._Mock_RPC_Call("QuoteService.Submit_Quote", "WSM-Q", payload);
    return res;
  }

  /**
   * Submits a commercial skip bin, roll-off container, or hiab truck booking (mocked).
   *
   * @async
   * @param {Object} payload - Booking fields including `bin_type`, `company`, `contact_name`, `phone`, `site_address`, `preferred_date`, and `est_tonnage`.
   * @returns {Promise<Object>} Confirmation envelope with `ok`, `reference_no`, `submitted_at`, and `message`.
   */
  static async Book_Bin(payload)
  {
    const res = await QuoteService._Mock_RPC_Call("QuoteService.Book_Bin", "WSM-B", payload);
    return res;
  }

  /**
   * Submits a commercial tradie account application (mocked).
   *
   * @async
   * @param {Object} payload - Application details including `business_name`, `abn`, `contact_name`, `email`, `phone`, and `monthly_volume`.
   * @returns {Promise<Object>} Confirmation envelope with `ok`, `reference_no`, `submitted_at`, and `message`.
   */
  static async Apply_Tradie_Account(payload)
  {
    const res = await QuoteService._Mock_RPC_Call("QuoteService.Apply_Tradie_Account", "WSM-T", payload);
    return res;
  }

  /**
   * Returns previously saved mock submissions from `localStorage` for local demo inspection.
   *
   * @returns {Array<Object>} Array of stored submission summaries, newest first.
   */
  static Get_Recent_Submissions()
  {
    let res = [];

    try
    {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw)
      {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed))
        {
          res = parsed;
        }
      }
    }
    catch (err)
    {
      res = [];
    }

    return res;
  }

  /**
   * Simulates an asynchronous JSON-RPC 2.0 POST roundtrip with realistic delay,
   * updates RPC_Buddy-compatible diagnostics, and stores a summary record locally.
   *
   * @async
   * @param {string} method - RPC method namespace.
   * @param {string} ref_prefix - Reference number prefix (e.g. `"WSM-Q"`).
   * @param {Object} payload - Submitted payload object.
   * @returns {Promise<Object>} Mock RPC result object.
   */
  static async _Mock_RPC_Call(method, ref_prefix, payload)
  {
    const url = "/rpc-server/" + method;
    const options = { method: "post", body: JSON.stringify(payload) };
    if (QuoteService.On_Pre_Fetch)
    {
      QuoteService.On_Pre_Fetch(url, options);
    }

    await new Promise(resolve => setTimeout(resolve, 350));

    const rand_num = Math.floor(10000 + Math.random() * 89999);
    const reference_no = `${ref_prefix}-${rand_num}`;
    const submitted_at = new Date().toISOString();

    const result = {
      ok: true,
      mock: true,
      method,
      reference_no,
      submitted_at,
      estimated_response: "Within 2 business hours during yard trading hours",
      summary: payload
    };

    QuoteService._Save_Submission(result);
    QuoteService.last_rpc_status = 200;
    QuoteService.last_rpc = {
      jsonrpc: "2.0",
      result,
      id: Date.now(),
      error: null,
      fntime: 12,
      rpctime: 4,
      mock: true
    };

    if (QuoteService.On_Fetch)
    {
      QuoteService.On_Fetch(url, options, { ok: true, status: 200 });
    }

    return result;
  }

  /**
   * Persists a lightweight record of the mock submission in `localStorage`.
   *
   * @param {Object} record - Result record returned by `_Mock_RPC_Call`.
   * @returns {void}
   */
  static _Save_Submission(record)
  {
    try
    {
      const existing = QuoteService.Get_Recent_Submissions();
      existing.unshift({
        reference_no: record.reference_no,
        method: record.method,
        submitted_at: record.submitted_at,
        phone: record.summary?.phone || "",
        est_weight: record.summary?.est_weight || record.summary?.est_tonnage || "",
        photo_count: Array.isArray(record.summary?.photos) ? record.summary.photos.length : 0
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.slice(0, 10)));
    }
    catch (err)
    {
      // Ignore storage quota errors in private browsing modes
    }
  }
}

export default QuoteService;
