/**
 * @file config.js — Runtime API endpoint configuration for the Dulce Engineering Dashboard.
 *
 * Uses the `/api/dashboard` Firebase Hosting rewrite by default so local emulators
 * and production hosting share the same origin without CORS friction.
 *
 * @module app/dashboard/lib/config
 */

const DASHBOARD_FN_PROD = "https://australia-southeast1-dulce-engineering.cloudfunctions.net/dashboard";

const config =
{
  "localhost":
  {
    api_client_url: "/api/dashboard/rpc-client",
    api_server_host: "/api/dashboard"
  },
  "127.0.0.1":
  {
    api_client_url: "/api/dashboard/rpc-client",
    api_server_host: "/api/dashboard"
  },
  "localhost:5000":
  {
    api_client_url: "http://localhost:5001/dulce-engineering/australia-southeast1/dashboard/rpc-client",
    api_server_host: "http://localhost:5001/dulce-engineering/australia-southeast1/dashboard"
  },
  "dulceeng.com.au":
  {
    api_client_url: "/api/dashboard/rpc-client",
    api_server_host: "/api/dashboard"
  },
  "www.dulceeng.com.au":
  {
    api_client_url: "/api/dashboard/rpc-client",
    api_server_host: "/api/dashboard"
  },
  default:
  {
    api_client_url: DASHBOARD_FN_PROD + "/rpc-client",
    api_server_host: DASHBOARD_FN_PROD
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
