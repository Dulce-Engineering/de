/**
 * @file Dashboard_Server.js — Express + RPC_Buddy server factory for the
 * Dulce Engineering Dashboard & User Feedback backend.
 *
 * Runs as a dedicated Cloud Function (`dashboard`) with its own isolated
 * `RPC_Buddy` instance on `/api/dashboard` (via Firebase Hosting rewrite) or
 * directly on `/rpc-client` and `/rpc-server/*`.
 *
 * @module functions/app/dashboard/Dashboard_Server
 */

import crypto from "crypto";
import Db_Firestore from "../../lib/db-buddy/Db_Firestore.js";
import Feedback from "./Feedback.js";
import Analytics from "./Analytics.js";

const HOSTING_PREFIX = "/api/dashboard";

/**
 * Factory class that creates the Express application hosting the Dashboard `RPC_Buddy` API.
 *
 * @class Dashboard_Server
 */
class Dashboard_Server
{
  /**
   * Creates an Express application wired with CORS, JSON body parsing, Hosting rewrite
   * prefix normalization, and a dedicated `RPC_Buddy` instance exposing `Feedback` methods.
   *
   * `Feedback.Save` remains public so user-facing apps can submit anonymous feedback,
   * while admin triage methods (`Select_All`, `Update_Status`, `Delete`) require
   * `DASHBOARD_ADMIN_KEY` authentication via {@link Dashboard_Server.Is_Admin}.
   *
   * @param {Function} express - Express factory function.
   * @param {Function} cors - CORS middleware factory.
   * @param {Function} RPC_Buddy - `RPC_Buddy` constructor class.
   * @param {Object} firebase - `firebase-admin` module instance.
   * @returns {Object} Configured Express application ready for `functions.https.onRequest`.
   */
  static New_Express(express, cors, RPC_Buddy, firebase)
  {
    const app = express();
    app.use(cors({
      origin: true,
      allowedHeaders: ["Content-Type", "Authorization", "X-Dashboard-Key"]
    }));
    app.use(express.json());
    app.use(Dashboard_Server.Normalize_Hosting_Prefix);

    const fb_app = firebase.apps.length ? firebase.app() : firebase.initializeApp();
    const db = new Db_Firestore(fb_app.firestore());

    const rpc_buddy = new RPC_Buddy
    (
      app,
      "/rpc-server",
      "/rpc-client",
      [
        Feedback,
        Analytics
      ],
      [
        { name: "Feedback.Save", inject: [db, Dashboard_Server.Get_Request_Meta] },
        { name: "Feedback.Select_All", inject: [db], on_auth_fn: Dashboard_Server.Is_Admin },
        { name: "Feedback.Update_Status", inject: [db], on_auth_fn: Dashboard_Server.Is_Admin },
        { name: "Feedback.Delete", inject: [db], on_auth_fn: Dashboard_Server.Is_Admin },
        { name: "Analytics.Track", inject: [db, Dashboard_Server.Get_Request_Meta] },
        { name: "Analytics.Select_Summary", inject: [db], on_auth_fn: Dashboard_Server.Is_Admin }
      ],
      RPC_Buddy.Express
    );
    rpc_buddy.client_cache_control = "max-age=86400"; // 24 hours

    return app;
  }

  /**
   * Authorizes admin dashboard RPC calls using a timing-safe SHA-256 comparison against
   * `process.env.DASHBOARD_ADMIN_KEY`.
   *
   * Accepts the key in either the `X-Dashboard-Key` header or `Authorization: Bearer <key>`.
   * Fails closed in production if `DASHBOARD_ADMIN_KEY` is unset; allows local emulator
   * development when `FUNCTIONS_EMULATOR === "true"` and no key is configured.
   *
   * @param {Object} req - Incoming Express request object.
   * @returns {boolean} `true` when authorized, otherwise `false`.
   */
  static Is_Admin(req)
  {
    let res = false;
    const expected_key = (process.env.DASHBOARD_ADMIN_KEY || "").trim();

    if (!expected_key)
    {
      if (process.env.FUNCTIONS_EMULATOR === "true")
      {
        res = true;
      }
      else
      {
        console.warn("Dashboard_Server.Is_Admin(): DASHBOARD_ADMIN_KEY is not configured; rejecting admin request.");
      }
    }
    else
    {
      const provided_key = Dashboard_Server.Extract_Admin_Key(req);
      if (provided_key)
      {
        const expected_hash = crypto.createHash("sha256").update(expected_key).digest();
        const provided_hash = crypto.createHash("sha256").update(provided_key).digest();
        res = crypto.timingSafeEqual(expected_hash, provided_hash);
      }
    }

    return res;
  }

  /**
   * Extracts the admin key from `X-Dashboard-Key` or `Authorization: Bearer <key>`.
   *
   * @param {Object} req - Incoming Express request object.
   * @returns {string} Trimmed admin key, or empty string if absent.
   */
  static Extract_Admin_Key(req)
  {
    let res = "";
    const direct_key = req?.headers?.["x-dashboard-key"];
    const auth_header = req?.headers?.["authorization"];

    if (typeof direct_key === "string" && direct_key.trim())
    {
      res = direct_key.trim();
    }
    else if (typeof auth_header === "string" && auth_header.toLowerCase().startsWith("bearer "))
    {
      res = auth_header.slice(7).trim();
    }

    return res;
  }

  /**
   * Extracts sanitized client metadata (`ip` and `user_agent`) from an incoming Express request
   * for `RPC_Buddy` dependency injection.
   *
   * @param {Object} req - Express request object.
   * @returns {{ip: string, user_agent: string}} Client metadata object.
   */
  static Get_Request_Meta(req)
  {
    const forwarded = req?.headers?.["x-forwarded-for"];
    const ip = typeof forwarded === "string"
      ? forwarded.split(",")[0].trim()
      : (req?.ip || req?.socket?.remoteAddress || "");
    const user_agent = req?.headers?.["user-agent"] || "";

    const res = { ip, user_agent };
    return res;
  }

  /**
   * Strips the `/api/dashboard` prefix when requests arrive via Firebase Hosting rewrites,
   * allowing the same Express routes to handle both direct function URLs and Hosting rewrites.
   *
   * @param {Object} req - Express request object.
   * @param {Object} res - Express response object.
   * @param {Function} next - Express `next` callback.
   * @returns {void}
   */
  static Normalize_Hosting_Prefix(req, res, next)
  {
    if (req.url === HOSTING_PREFIX || req.url.startsWith(HOSTING_PREFIX + "/") || req.url.startsWith(HOSTING_PREFIX + "?"))
    {
      req.url = req.url.slice(HOSTING_PREFIX.length) || "/";
    }
    next();
  }
}

export default Dashboard_Server;
