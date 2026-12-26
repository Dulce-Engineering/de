import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = path.resolve(SCRIPT_DIR, "..");
const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_HOSTING_PORT = 5000;
const DEFAULT_HUB_PORT = 4400;
const HUB_TIMEOUT_MS = 600;

/**
 * Parses CLI arguments into target file path and option flags.
 *
 * @param {Array<string>} argv - Raw CLI arguments (`process.argv.slice(2)`).
 * @returns {{ file_path: string, copy: boolean, open: boolean, hub_port: number|null }} Parsed CLI options.
 */
function Parse_Args(argv)
{
  let file_path = "";
  let copy = false;
  let open = false;
  let hub_port = null;

  for (let i = 0; i < argv.length; i++)
  {
    const arg = argv[i];
    if (arg === "--copy")
    {
      copy = true;
    }
    else if (arg === "--open")
    {
      open = true;
    }
    else if (arg.startsWith("--hub-port="))
    {
      const parsed = Number(arg.slice("--hub-port=".length));
      if (Number.isInteger(parsed) && parsed > 0)
      {
        hub_port = parsed;
      }
    }
    else if (!arg.startsWith("-") && file_path.length === 0)
    {
      file_path = arg;
    }
  }

  const res = { file_path, copy, open, hub_port };

  return res;
}

/**
 * Reads and parses `firebase.json` from the workspace root.
 *
 * @param {string} root_dir - Workspace root directory.
 * @returns {Object} Parsed Firebase configuration object.
 */
function Load_Firebase_Config(root_dir)
{
  const config_path = path.join(root_dir, "firebase.json");
  const raw = fs.readFileSync(config_path, "utf8");
  const config = JSON.parse(raw);

  return config;
}

/**
 * Normalizes the `hosting` section of `firebase.json` into a list of hosting targets
 * with resolved absolute `public` directories.
 *
 * @param {Object} config - Parsed `firebase.json`.
 * @param {string} root_dir - Workspace root directory.
 * @returns {Array<{ target: string, public_rel: string, public_abs: string, index: number }>} Hosting entries.
 */
function Get_Hosting_Targets(config, root_dir)
{
  const raw_list = Array.isArray(config?.hosting)
    ? config.hosting
    : (config?.hosting ? [config.hosting] : []);
  const targets = [];

  for (let i = 0; i < raw_list.length; i++)
  {
    const item = raw_list[i];
    if (typeof item?.public === "string" && item.public.trim().length > 0)
    {
      const public_rel = item.public.trim();
      targets.push({
        target: typeof item.target === "string" ? item.target : `hosting-${i}`,
        public_rel,
        public_abs: path.resolve(root_dir, public_rel),
        index: i
      });
    }
  }

  return targets;
}

/**
 * Finds the hosting target whose `public` directory contains `abs_file`, preferring
 * the most specific (longest) matching `public` path.
 *
 * @param {string} abs_file - Absolute path to the selected file or folder.
 * @param {Array<Object>} targets - Normalized hosting targets.
 * @returns {{ target: Object, rel_path: string }|null} Match details, or `null` if outside all hosting roots.
 */
function Match_Hosting_Target(abs_file, targets)
{
  const sorted = [...targets].sort((a, b) => b.public_abs.length - a.public_abs.length);
  let match = null;

  for (let i = 0; i < sorted.length && match === null; i++)
  {
    const entry = sorted[i];
    const rel = path.relative(entry.public_abs, abs_file);
    const is_inside = rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));

    if (is_inside)
    {
      match = { target: entry, rel_path: rel };
    }
  }

  return match;
}

/**
 * Normalizes wildcard bind addresses (`0.0.0.0`, `::`) to loopback (`127.0.0.1`).
 *
 * @param {string|undefined} host - Raw host string.
 * @returns {string} Browser-reachable local host string.
 */
function Normalize_Host(host)
{
  let res = typeof host === "string" && host.trim().length > 0
    ? host.trim()
    : DEFAULT_HOST;

  if (res === "0.0.0.0" || res === "::" || res === "[::]")
  {
    res = DEFAULT_HOST;
  }

  return res;
}

/**
 * Queries the running Firebase Emulator Hub for live hosting emulator host and port.
 *
 * @param {number} hub_port - Emulator Hub TCP port.
 * @returns {Promise<{ host: string, port: number }|null>} Live hosting endpoint, or `null` if unreachable.
 */
async function Query_Live_Hosting_Endpoint(hub_port)
{
  let endpoint = null;
  const controller = new AbortController();
  const timer_id = setTimeout(() => controller.abort(), HUB_TIMEOUT_MS);

  try
  {
    const response = await fetch(`http://${DEFAULT_HOST}:${hub_port}/emulators`, {
      signal: controller.signal
    });
    if (response.ok)
    {
      const info = await response.json();
      const hosting = info?.hosting;
      if (hosting && typeof hosting.port === "number" && Number.isFinite(hosting.port))
      {
        endpoint = {
          host: Normalize_Host(hosting.host),
          port: hosting.port
        };
      }
    }
  }
  catch (err)
  {
    endpoint = null;
  }
  finally
  {
    clearTimeout(timer_id);
  }

  return endpoint;
}

/**
 * Resolves the local hosting emulator endpoint, preferring the live Emulator Hub and
 * falling back to `firebase.json`.
 *
 * @param {Object} config - Parsed `firebase.json`.
 * @param {number|null} hub_port_override - Optional CLI override for the Emulator Hub port.
 * @returns {Promise<{ host: string, port: number, live: boolean }>} Resolved endpoint info.
 */
async function Resolve_Hosting_Endpoint(config, hub_port_override)
{
  const cfg_hub_port = typeof config?.emulators?.hub?.port === "number"
    ? config.emulators.hub.port
    : DEFAULT_HUB_PORT;
  const hub_port = hub_port_override || cfg_hub_port;

  const live_endpoint = await Query_Live_Hosting_Endpoint(hub_port);
  let res = null;

  if (live_endpoint)
  {
    res = {
      host: live_endpoint.host,
      port: live_endpoint.port,
      live: true
    };
  }
  else
  {
    const cfg_host = Normalize_Host(config?.emulators?.hosting?.host);
    const cfg_port = typeof config?.emulators?.hosting?.port === "number"
      ? config.emulators.hosting.port
      : DEFAULT_HOSTING_PORT;
    res = {
      host: cfg_host,
      port: cfg_port,
      live: false
    };
  }

  return res;
}

/**
 * Builds the local HTTP URL for a matched hosting file path.
 *
 * @param {string} host - Emulator host.
 * @param {number} port - Emulator port.
 * @param {string} rel_path - Path relative to the hosting `public` root.
 * @param {boolean} is_dir - True when the target path is a directory.
 * @returns {string} Full local URL.
 */
function Build_Local_Url(host, port, rel_path, is_dir)
{
  const origin = port === 80 ? `http://${host}` : `http://${host}:${port}`;
  const segments = rel_path
    ? rel_path.split(path.sep).filter(seg => seg.length > 0).map(seg => encodeURIComponent(seg))
    : [];
  const url_path = segments.length > 0
    ? `/${segments.join("/")}${is_dir ? "/" : ""}`
    : "/";
  const res = `${origin}${url_path}`;

  return res;
}

/**
 * Copies `text` to the operating system clipboard.
 *
 * @param {string} text - Text to copy.
 * @returns {boolean} True if copying succeeded.
 */
function Copy_To_Clipboard(text)
{
  let result = null;

  if (process.platform === "win32")
  {
    result = spawnSync("clip", [], { input: text, encoding: "utf8", windowsHide: true });
  }
  else if (process.platform === "darwin")
  {
    result = spawnSync("pbcopy", [], { input: text, encoding: "utf8" });
  }
  else
  {
    result = spawnSync("xclip", ["-selection", "clipboard"], { input: text, encoding: "utf8" });
  }

  const ok = Boolean(result && result.status === 0);

  return ok;
}

/**
 * Opens `url` in the system's default web browser.
 *
 * @param {string} url - URL to open.
 * @returns {boolean} True if launch succeeded.
 */
function Open_In_Browser(url)
{
  let result = null;

  if (process.platform === "win32")
  {
    result = spawnSync("cmd", ["/c", "start", "", url], { stdio: "ignore", windowsHide: true });
  }
  else if (process.platform === "darwin")
  {
    result = spawnSync("open", [url], { stdio: "ignore" });
  }
  else
  {
    result = spawnSync("xdg-open", [url], { stdio: "ignore" });
  }

  const ok = Boolean(result && result.status === 0);

  return ok;
}

/**
 * CLI entry point.
 */
async function Main()
{
  let exit_code = 0;
  const opts = Parse_Args(process.argv.slice(2));

  if (opts.file_path.length === 0)
  {
    console.error("Usage: node script/local-url.mjs <path-under-public> [--copy] [--open]");
    exit_code = 1;
  }
  else
  {
    const config = Load_Firebase_Config(WORKSPACE_ROOT);
    const targets = Get_Hosting_Targets(config, WORKSPACE_ROOT);
    const abs_file = path.resolve(opts.file_path);
    const match = Match_Hosting_Target(abs_file, targets);

    if (!match)
    {
      const roots = targets.map(item => item.public_rel).join(", ");
      console.error(`Selected file is not inside a Firebase Hosting public folder (${roots}): ${opts.file_path}`);
      exit_code = 1;
    }
    else
    {
      const is_dir = fs.existsSync(abs_file) && fs.statSync(abs_file).isDirectory();
      const endpoint = await Resolve_Hosting_Endpoint(config, opts.hub_port);
      const url = Build_Local_Url(endpoint.host, endpoint.port, match.rel_path, is_dir);

      console.log(url);

      if (!endpoint.live)
      {
        console.error(`Note: Firebase Emulator Hub not detected; using firebase.json port (${endpoint.port}).`);
      }

      if (opts.copy)
      {
        const copied = Copy_To_Clipboard(url);
        if (copied)
        {
          console.error("Copied to clipboard.");
        }
        else
        {
          console.error("Warning: Could not copy URL to clipboard.");
        }
      }

      if (opts.open)
      {
        const opened = Open_In_Browser(url);
        if (!opened)
        {
          console.error("Warning: Could not open URL in browser.");
        }
      }
    }
  }

  if (exit_code !== 0)
  {
    process.exitCode = exit_code;
  }
}

Main();
