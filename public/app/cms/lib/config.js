/**
 * @file config.js — Runtime API endpoint configuration for the migrated deCMS frontend.
 *
 * Uses the `/api/cms` Firebase Hosting rewrite by default so local emulators and
 * production hosting share the same origin without CORS issues. When embedding CMS
 * components on an external domain, the `external` profile targets the dedicated
 * `cms` Cloud Function directly.
 *
 * @module app/cms/lib/config
 */

const CMS_FN_PROD = "https://australia-southeast1-dulce-engineering.cloudfunctions.net/cms";

const config =
{
  "localhost":
  {
    api_client_url: "/api/cms/rpc-client",
    api_server_host: "/api/cms"
  },
  "127.0.0.1":
  {
    api_client_url: "/api/cms/rpc-client",
    api_server_host: "/api/cms"
  },
  "localhost:5000":
  {
    api_client_url: "http://localhost:5001/dulce-engineering/australia-southeast1/cms/rpc-client",
    api_server_host: "http://localhost:5001/dulce-engineering/australia-southeast1/cms"
  },
  "dulceeng.com.au":
  {
    api_client_url: "/api/cms/rpc-client",
    api_server_host: "/api/cms"
  },
  "www.dulceeng.com.au":
  {
    api_client_url: "/api/cms/rpc-client",
    api_server_host: "/api/cms"
  },
  default:
  {
    api_client_url: CMS_FN_PROD + "/rpc-client",
    api_server_host: CMS_FN_PROD
  },

  /**
   * Resolves the RPC_Buddy client and server endpoints for the current host.
   *
   * @returns {{api_client_url: string, api_server_host: string}} Active API configuration.
   */
  get: function()
  {
    const res = config[window.location.host] || config.default;
    return res;
  }
};

export default config;
