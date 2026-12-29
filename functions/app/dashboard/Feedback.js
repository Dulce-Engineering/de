/**
 * @file Feedback.js — Feedback domain model and RPC_Buddy methods for the
 * Dulce Engineering Dashboard backend.
 *
 * Uses `De_Db_Firestore` (`functions/app/cms/De_Db_Firestore.js`) to isolate
 * Firestore persistence so the data layer can be swapped during future refactoring.
 *
 * @module functions/app/dashboard/Feedback
 */

const ALLOWED_TYPES = ["feature", "bug", "comment", "praise", "contact"];
const ALLOWED_STATUSES = ["new", "reviewed", "planned", "done", "archived"];
const MAX_MESSAGE_LENGTH = 2000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 5;

const ip_submission_log = new Map();

/**
 * Feedback represents a single user feedback submission collected from any
 * Dulce Engineering web app or PWA.
 *
 * @class Feedback
 * @property {string|null} id - Firestore document ID.
 * @property {string} app - Source app slug (e.g. `"porottoz"`, `"jopr"`).
 * @property {string} version - Source app version string.
 * @property {string} type - Feedback category (`"feature"`, `"bug"`, `"comment"`, `"praise"`).
 * @property {string} message - User feedback text.
 * @property {string} email - Optional reply email address.
 * @property {string} status - Workflow triage status (`"new"`, `"reviewed"`, `"planned"`, `"done"`, `"archived"`).
 * @property {number} created_at - Unix epoch timestamp in milliseconds.
 * @property {string} page_url - Page URL from which the submission originated.
 * @property {string} user_agent - Client browser user agent string.
 */
class Feedback
{
  static table_name = "feedback";

  /**
   * Constructs a Feedback instance from a raw data object.
   *
   * @param {Object} [data] - Source property map.
   */
  constructor(data)
  {
    this.id = data?.id || null;
    this.app = data?.app || "unknown";
    this.version = data?.version || "";
    this.type = data?.type || "comment";
    this.name = data?.name || "";
    this.message = data?.message || "";
    this.email = data?.email || "";
    this.status = data?.status || "new";
    this.created_at = data?.created_at || Date.now();
    this.page_url = data?.page_url || "";
    this.user_agent = data?.user_agent || "";
  }

  /**
   * Checks whether the given client IP has exceeded the in-memory submission rate limit.
   *
   * @param {string} ip_addr - Client IP address.
   * @param {number} [now_ms] - Current timestamp in milliseconds.
   * @returns {boolean} `true` if rate limit is exceeded, `false` otherwise.
   */
  static Is_Rate_Limited(ip_addr, now_ms = Date.now())
  {
    let is_limited = false;

    if (ip_addr)
    {
      const prev = ip_submission_log.get(ip_addr) || [];
      const recent = prev.filter(ts => (now_ms - ts) < RATE_WINDOW_MS);
      if (recent.length >= MAX_SUBMISSIONS_PER_WINDOW)
      {
        is_limited = true;
      }
      else
      {
        recent.push(now_ms);
        ip_submission_log.set(ip_addr, recent);
      }
    }

    return is_limited;
  }

  /**
   * Resets the in-memory IP rate limiter (useful for unit tests).
   *
   * @returns {void}
   */
  static Reset_Rate_Limit()
  {
    ip_submission_log.clear();
  }

  /**
   * Validates and persists a new anonymous user feedback submission.
   * Enforces a honeypot field (`website`), per-IP rate limiting, and field length bounds.
   *
   * @async
   * @param {Object} db - `De_Db_Firestore` instance injected by `RPC_Buddy`.
   * @param {Object} req_meta - Request metadata (`{ ip, user_agent }`) injected by `RPC_Buddy`.
   * @param {Object} data - Submitted payload (`{ app, version, type, message, email, page_url, website }`).
   * @returns {Promise<{ok: boolean, id?: string, error?: string}>} Submission result envelope.
   */
  static async Save(db, req_meta, data)
  {
    let res = { ok: false, error: "Invalid feedback payload." };

    if (data && typeof data.website === "string" && data.website.trim().length > 0)
    {
      // Honeypot triggered: silently succeed to avoid tipping off automated bots.
      res = { ok: true, id: "ignored" };
    }
    else if (Feedback.Is_Rate_Limited(req_meta?.ip))
    {
      res = { ok: false, error: "Too many submissions. Please try again in a few minutes." };
    }
    else
    {
      const raw_msg = typeof data?.message === "string" ? data.message.trim() : "";
      if (!raw_msg)
      {
        res = { ok: false, error: "Please enter a feedback message." };
      }
      else if (raw_msg.length > MAX_MESSAGE_LENGTH)
      {
        res = { ok: false, error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` };
      }
      else
      {
        const raw_type = typeof data?.type === "string" ? data.type.toLowerCase().trim() : "comment";
        const type = ALLOWED_TYPES.includes(raw_type) ? raw_type : "comment";
        const app = typeof data?.app === "string" && data.app.trim() ? data.app.trim().slice(0, 64) : "unknown";
        const version = typeof data?.version === "string" ? data.version.trim().slice(0, 32) : "";
        const name = typeof data?.name === "string" ? data.name.trim().slice(0, 120) : "";
        const email = typeof data?.email === "string" ? data.email.trim().slice(0, 160) : "";
        const page_url = typeof data?.page_url === "string" ? data.page_url.trim().slice(0, 300) : "";
        const user_agent = typeof req_meta?.user_agent === "string" ? req_meta.user_agent.slice(0, 240) : "";

        const record = new Feedback({
          app,
          version,
          type,
          name,
          message: raw_msg,
          email,
          status: "new",
          created_at: Date.now(),
          page_url,
          user_agent
        });

        const id = await db.Save(record, Feedback.table_name);
        if (id)
        {
          res = { ok: true, id };
        }
        else
        {
          res = { ok: false, error: "Unable to save feedback right now." };
        }
      }
    }

    return res;
  }

  /**
   * Retrieves feedback submissions with optional filtering by `app`, `type`, or `status`,
   * sorted newest-first.
   *
   * @async
   * @param {Object} db - `De_Db_Firestore` instance injected by `RPC_Buddy`.
   * @param {Object} [filters] - Optional filter criteria (`{ app, type, status }`).
   * @returns {Promise<Array<Object>>} Array of feedback records sorted by `created_at` descending.
   */
  static async Select_All(db, filters)
  {
    let items = await db.Select(Feedback.table_name);
    if (!Array.isArray(items))
    {
      items = [];
    }

    if (filters?.app && filters.app !== "all")
    {
      items = items.filter(item => item.app === filters.app);
    }
    if (filters?.type && filters.type !== "all")
    {
      items = items.filter(item => item.type === filters.type);
    }
    if (filters?.status && filters.status !== "all")
    {
      items = items.filter(item => item.status === filters.status);
    }

    items = db.Order_By(items, [{ field: "created_at", dir: "desc" }]) || [];
    return items;
  }

  /**
   * Updates the triage status of an existing feedback record.
   *
   * @async
   * @param {Object} db - `De_Db_Firestore` instance injected by `RPC_Buddy`.
   * @param {string} id - Firestore document ID.
   * @param {string} status - New status (`"new"`, `"reviewed"`, `"planned"`, `"done"`, `"archived"`).
   * @returns {Promise<{ok: boolean, item?: Object, error?: string}>} Update result envelope.
   */
  static async Update_Status(db, id, status)
  {
    let res = { ok: false, error: "Invalid feedback ID or status." };

    if (id && ALLOWED_STATUSES.includes(status))
    {
      const existing = await db.Select_Row_By_Id(id, Feedback.table_name);
      if (existing)
      {
        existing.status = status;
        const updated_id = await db.Update(existing, Feedback.table_name);
        if (updated_id)
        {
          res = { ok: true, item: existing };
        }
      }
      else
      {
        res = { ok: false, error: "Feedback item not found." };
      }
    }

    return res;
  }

  /**
   * Permanently deletes a feedback record by ID.
   *
   * @async
   * @param {Object} db - `De_Db_Firestore` instance injected by `RPC_Buddy`.
   * @param {string} id - Firestore document ID.
   * @returns {Promise<boolean>} `true` if deletion succeeded.
   */
  static async Delete(db, id)
  {
    let res = false;

    if (id)
    {
      res = await db.Delete(Feedback.table_name, id);
    }

    return res;
  }
}

export default Feedback;
