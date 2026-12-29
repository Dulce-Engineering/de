/**
 * @file Cms_Server.js — Express + RPC_Buddy server factory for the migrated deCMS backend.
 *
 * Exposes all CMS domain classes (`De_Project`, `De_Component`, `De_Component_Link`,
 * `De_Component_Image`, `De_Product`, `De_Tag`, `De_Brand`) on a dedicated Cloud Function
 * (`cms`) with its own isolated `RPC_Buddy` instance.
 *
 * @module functions/app/cms/Cms_Server
 */

import Db_Firestore from "../../lib/db-buddy/Db_Firestore.js";
import De_Project from "./De_Project.js";
import De_Component from "./De_Component.js";
import De_Component_Link from "./De_Component_Link.js";
import De_Component_Image from "./De_Component_Image.js";
import De_Product from "./De_Product.js";
import De_Tag from "./De_Tag.js";
import De_Brand from "./De_Brand.js";

const HOSTING_PREFIX = "/api/cms";

/**
 * Factory class that builds the Express application hosting the CMS `RPC_Buddy` endpoints.
 *
 * @class Cms_Server
 */
class Cms_Server
{
  /**
   * Creates an Express application wired with CORS, JSON parsing, Hosting rewrite
   * prefix normalization, and a dedicated `RPC_Buddy` instance for CMS methods.
   *
   * Supports both direct Cloud Function URLs (`/rpc-client`, `/rpc-server/*`) and
   * Firebase Hosting rewritten URLs (`/api/cms/rpc-client`, `/api/cms/rpc-server/*`).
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
    app.use(Cms_Server.Normalize_Hosting_Prefix);

    const fb_app = firebase.apps.length ? firebase.app() : firebase.initializeApp();
    const db = new Db_Firestore(fb_app.firestore());

    const rpc_buddy = new RPC_Buddy
    (
      app,
      "/rpc-server",
      "/rpc-client",
      [
        De_Project,
        De_Component,
        De_Component_Link,
        De_Component_Image,
        De_Product,
        De_Tag,
        De_Brand
      ],
      [
        { name: "De_Project.Select_By_Id", inject: [db] },
        { name: "De_Project.Select_By_Key", inject: [db] },
        { name: "De_Project.Select_All_By_User", inject: [db] },
        { name: "De_Project.Select_As_Options", inject: [db] },
        { name: "De_Project.Save", inject: [db] },
        { name: "De_Project.Delete", inject: [db] },
        { name: "De_Project.New" },

        { name: "De_Component.Select_All", inject: [db] },
        { name: "De_Component.Select_Contents", inject: [db] },
        { name: "De_Component.Select_By_Id", inject: [db] },
        { name: "De_Component.Save", inject: [db] },
        { name: "De_Component.New" },
        { name: "De_Component.Get_Child_Ids", inject: [db] },
        { name: "De_Component.Has_Children", inject: [db] },
        { name: "De_Component.Get_Title", inject: [db] },
        { name: "De_Component.Get_Path", inject: [db] },
        { name: "De_Component.Get_Parent_Id", inject: [db] },

        { name: "De_Component_Link.Select_Contents", inject: [db] },
        { name: "De_Component_Link.Select_By_Id", inject: [db] },
        { name: "De_Component_Link.Get_Children", inject: [db] },
        { name: "De_Component_Link.Has_Children", inject: [db] },
        { name: "De_Component_Link.Get_Title", inject: [db] },
        { name: "De_Component_Link.Save", inject: [db] },
        { name: "De_Component_Link.New" },

        { name: "De_Component_Image.Select_Contents", inject: [db] },
        { name: "De_Component_Image.Select_By_Id", inject: [db] },
        { name: "De_Component_Image.Get_Children", inject: [db] },
        { name: "De_Component_Image.Has_Children", inject: [db] },
        { name: "De_Component_Image.Get_Title", inject: [db] },
        { name: "De_Component_Image.Save", inject: [db] },
        { name: "De_Component_Image.New" },

        { name: "De_Product.Select_All", inject: [db] },
        { name: "De_Product.Select_By_Id_With_Details", inject: [db] },
        { name: "De_Product.Delete", inject: [db] },
        { name: "De_Product.Save", inject: [db] },
        { name: "De_Product.New" },

        { name: "De_Tag.Select_All", inject: [db] },

        { name: "De_Brand.Select_All", inject: [db] }
      ],
      RPC_Buddy.Express
    );
    rpc_buddy.client_cache_control = "max-age=2592000"; // 30 days

    return app;
  }

  /**
   * Strips the `/api/cms` prefix when requests arrive via Firebase Hosting rewrites,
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

export default Cms_Server;
