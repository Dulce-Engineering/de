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

import Db_Firestore from "../../lib/db-buddy/Db_Firestore.js";
import Feedback from "./Feedback.js";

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
   * @param {Function} express - Express factory function.
   * @param {Function} cors - CORS middleware factory.
   * @param {Function} RPC_Buddy - `RPC_Buddy` constructor class.
   * @param {Object} firebase - `firebase-admin` module instance.
   * @returns {Object} Configured Express application ready for `functions.https.onRequest`.
   */
  static New_Express(express, cors, RPC_Buddy, firebase)
  {
    const app = express();
    app.use(cors({ origin: true }));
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
        Feedback
      ],
      [
        { name: "Feedback.Save", inject: [db, Dashboard_Server.Get_Request_Meta] },
        { name: "Feedback.Select_All", inject: [db] },
        { name: "Feedback.Update_Status", inject: [db] },
        { name: "Feedback.Delete", inject: [db] }
      ],
      RPC_Buddy.Express
    );
    rpc_buddy.client_cache_control = "max-age=86400"; // 24 hours

    return app;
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
