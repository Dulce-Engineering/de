# RPC Buddy

**RPC Buddy** automatically exposes back-end Node.js class methods for direct use by browser front-end code over JSON-RPC 2.0—without writing boilerplate `fetch()` wrappers or manual REST endpoints.

Attach a single `RPC_Buddy` instance to your Express or Koa server, declare which classes and methods to expose, and import the dynamically generated JavaScript client straight into your browser code.

---

## Table of Contents

1. [Why RPC Buddy?](#why-rpc-buddy)
2. [Quick Start (Express)](#quick-start-express)
3. [Client Loading Modes & Query Parameters](#client-loading-modes--query-parameters)
4. [Server-Side Features & Usage Scenarios](#server-side-features--usage-scenarios)
   - [Per-Method Authorization (`on_auth_fn`)](#per-method-authorization-on_auth_fn)
   - [Dependency Injection (`inject`)](#dependency-injection-inject)
   - [Injecting Class Constructors (`is_class`)](#injecting-class-constructors-is_class)
   - [Using Koa & Per-Route Middleware (`RPC_Buddy.Koa`)](#using-koa--per-route-middleware-rpc_buddykoa)
   - [Express Request Interception (`On_Post_Server`)](#express-request-interception-on_post_server)
   - [Centralized Error Handling (`on_error_fn`)](#centralized-error-handling-on_error_fn)
   - [Client Script Caching (`client_cache_control`)](#client-script-caching-client_cache_control)
   - [Firebase Cloud Functions (v2) Example](#firebase-cloud-functions-v2-example)
   - [Writing a Custom Framework Adapter](#writing-a-custom-framework-adapter)
5. [Client-Side Features & Usage Scenarios](#client-side-features--usage-scenarios)
   - [Custom HTTP Headers (`headers`)](#custom-http-headers-headers)
   - [Lifecycle Hooks (`On_Pre_Fetch`, `On_Fetch`, `On_Error`)](#lifecycle-hooks-on_pre_fetch-on_fetch-on_error)
   - [Runtime Host Switching (`server_host`)](#runtime-host-switching-server_host)
   - [Inspecting Responses & Performance Telemetry](#inspecting-responses--performance-telemetry)
6. [JSON-RPC 2.0 Wire Protocol](#json-rpc-20-wire-protocol)
7. [API & Configuration Reference](#api--configuration-reference)
8. [Production & Security Considerations](#production--security-considerations)

---

## Why RPC Buddy?

Never again write repetitive `fetch()` glue code for every back-end action:

- **Zero boilerplate**: Expose static methods on existing classes and call them with identical names and signatures in the browser.
- **Dynamically generated client**: Served directly from your server as an ES module (or classic script) with configurable HTTP caching.
- **Framework adapters**: Built-in support for **Express** (`RPC_Buddy.Express`) and **Koa** (`RPC_Buddy.Koa`), plus an extensible adapter contract.
- **Server-side controls**: Per-method authorization guards, static & async per-request dependency injection, Koa route middleware, Express pre-hooks, and centralized error callbacks.
- **Client-side controls**: Custom headers, `On_Pre_Fetch` / `On_Fetch` / `On_Error` hooks, runtime host overrides, and execution timing diagnostics.

---

## Quick Start (Express)

### 1. Define a Back-End Class

```javascript
// someClass.js
class someClass
{
  static someFunction(p1, p2, p3)
  {
    return p1 + ", " + p2 + ", " + p3;
  }
}

module.exports = someClass;
```

### 2. Attach RPC Buddy to Express

Make sure JSON body parsing (`express.json()`) is enabled before registering routes.

```javascript
// server.js
const express = require("express");
const RPC_Buddy = require("./RPC_Buddy");
const someClass = require("./someClass");

const app = express();
app.use(express.json());

new RPC_Buddy(
  app,
  "/serverUrl",                           // Base path for RPC POST endpoints
  "/clientUrl",                           // Path for the generated JS client
  [someClass],                            // Classes to expose
  [{ name: "someClass.someFunction" }],   // Class methods to expose
  RPC_Buddy.Express                       // Framework adapter
);

app.listen(3000);
```

### 3. Call the Method from Browser Code

```javascript
// main.js (loaded with <script type="module">)
import someClass from "/clientUrl?class=someClass";

window.onload = main;

async function main()
{
  const res = await someClass.someFunction("one", "two", "three");
  alert(res); // "one, two, three"
}
```

---

## Client Loading Modes & Query Parameters

The client GET endpoint (`client_url`) accepts three query parameters:

| Query Param | Description | Default |
| :--- | :--- | :--- |
| `class` | Name of a single registered class to generate. Omit to generate all registered classes. | All classes |
| `serverHost` | Origin/host URL prepended to RPC POST endpoints (useful for cross-origin APIs). | `""` (same origin) |
| `noexport` | If present (any value, e.g. `?noexport=1`), omits `export default` statements for non-module scripts. | `undefined` (ES module) |

### Single Class as an ES Module

```javascript
import Users from "/rpc-client?class=Users";

const profile = await Users.Get_Profile(42);
```

### All Classes as a Single ES Module

When `class` is omitted, RPC Buddy emits `export default { ClassA, ClassB, ... };`:

```javascript
import api from "/rpc-client";

const { Users, Orders } = api;
const user = await Users.Get_Profile(42);
const orders = await Orders.List_By_User(user.id);
```

### Cross-Origin API via `serverHost`

If your front-end is hosted on a different origin from your API (with CORS enabled on the server):

```javascript
import Users from "https://api.example.com/rpc-client?class=Users&serverHost=https://api.example.com";

const profile = await Users.Get_Profile(42);
```

### Classic `<script>` Tag (Non-Module)

Pass `noexport` to omit ES module `export default` syntax:

```html
<!-- Single class available in global/script scope -->
<script src="/rpc-client?class=Users&noexport=1"></script>
<script>
  Users.Get_Profile(42).then(console.log);
</script>
```

When `class` is omitted alongside `noexport`, RPC Buddy defines each class and also declares `const rpc_classes = [ClassA, ClassB, ...];`:

```html
<script src="/rpc-client?noexport=1"></script>
<script>
  console.log(rpc_classes); // [Users, Orders]
</script>
```

---

## Server-Side Features & Usage Scenarios

### Per-Method Authorization (`on_auth_fn`)

Each entry in `fns` may include an `on_auth_fn(req)` callback (synchronous or `async`). If it returns a falsy value, the method is **not** executed and RPC Buddy returns an error with code `RPC_ERROR_NO_AUTH`.

```javascript
async function Is_Authenticated(req)
{
  const token = req.headers.authorization?.replace("Bearer ", "");
  return Boolean(token && await Verify_Token(token));
}

async function Is_Staff(req)
{
  const user = await Get_User_From_Request(req);
  return user?.role === "staff";
}

new RPC_Buddy(
  app,
  "/rpc-server",
  "/rpc-client",
  [Server, Party],
  [
    { name: "Server.Status" },                                // Public
    { name: "Party.Save", on_auth_fn: Is_Authenticated },     // Logged-in users
    { name: "Party.Force_Close", on_auth_fn: Is_Staff }       // Staff only
  ],
  RPC_Buddy.Express
);
```

### Dependency Injection (`inject`)

Use `inject` on a method descriptor to supply server-side dependencies that the browser should never control (database handles, authenticated user IDs, request contexts, etc.).

- Injected values are **prepended** (`unshift`) ahead of the arguments sent by the browser.
- Static objects and primitives are passed directly.
- Functions are invoked with `(req)` and awaited on every request.

```javascript
async function Get_Uid(req)
{
  const decoded = await Verify_Bearer_Token(req.headers.authorization);
  return decoded.uid;
}

class Party
{
  // `db` and `uid` are injected by the server; `party_id` comes from the browser
  static async Select_By_Id(db, uid, party_id)
  {
    return db.collection("parties").where("owner", "==", uid).doc(party_id).get();
  }
}

new RPC_Buddy(
  app,
  "/rpc-server",
  "/rpc-client",
  [Party],
  [
    {
      name: "Party.Select_By_Id",
      on_auth_fn: Is_Authenticated,
      inject: [db, Get_Uid]
    }
  ],
  RPC_Buddy.Express
);
```

On the browser, you only pass the client arguments:

```javascript
const party = await Party.Select_By_Id("party_123");
```

### Injecting Class Constructors (`is_class`)

Because JavaScript classes have `typeof MyClass === "function"`, RPC Buddy would normally try to call an injected class as a factory function `MyClass(req)`. To inject a class constructor itself, mark it with `is_class = true`:

```javascript
class AuditLogger
{
  static Log(msg) { console.log("[AUDIT]", msg); }
}
AuditLogger.is_class = true;

class Account
{
  static async Delete(db, LoggerClass, account_id)
  {
    await db.Delete_Account(account_id);
    LoggerClass.Log(`Deleted account ${account_id}`);
    return true;
  }
}

new RPC_Buddy(
  app,
  "/rpc-server",
  "/rpc-client",
  [Account],
  [
    {
      name: "Account.Delete",
      inject: [db, AuditLogger] // AuditLogger is passed as the class, not called!
    }
  ],
  RPC_Buddy.Express
);
```

### Using Koa & Per-Route Middleware (`RPC_Buddy.Koa`)

`RPC_Buddy.Koa` mounts routes on a Koa router (such as `@koa/router`) and supports per-method Koa `middleware` arrays that run before `Post_Server`.

```javascript
const Koa = require("koa");
const Router = require("@koa/router");
const bodyParser = require("koa-bodyparser");
const RPC_Buddy = require("./RPC_Buddy");

const app = new Koa();
const router = new Router();

app.use(bodyParser());

async function Rate_Limit(ctx, next)
{
  // Custom Koa middleware executed only on routes that declare it
  await next();
}

class Reports
{
  static async Generate(year)
  {
    return { year, rows: 120 };
  }
}

new RPC_Buddy(
  router,
  "/rpc-server",
  "/rpc-client",
  [Reports],
  [
    {
      name: "Reports.Generate",
      middleware: [Rate_Limit]
    }
  ],
  RPC_Buddy.Koa,
  async (err, ctx) =>
  {
    console.error("Koa RPC error on", ctx.path, err);
  }
);

app.use(router.routes()).use(router.allowedMethods());
app.listen(3000);
```

### Express Request Interception (`On_Post_Server`)

While `middleware` is used by the Koa adapter, `RPC_Buddy.Express` supports an `On_Post_Server(req, res, next)` hook on individual method descriptors. Return `true` to continue executing the RPC method, or `false` to short-circuit (for example, after writing your own response or delegating to `next`).

```javascript
new RPC_Buddy(
  app,
  "/rpc-server",
  "/rpc-client",
  [ExportService],
  [
    {
      name: "ExportService.Download",
      On_Post_Server(req, res, next)
      {
        if (!req.headers["x-api-key"])
        {
          res.status(401).json({ error: "Missing API key" });
          return false; // Skip RPC_Buddy.Server
        }
        return true;
      }
    }
  ],
  RPC_Buddy.Express
);
```

### Centralized Error Handling (`on_error_fn`)

Pass an `on_error_fn` as the 7th constructor argument to log, alert, or report uncaught exceptions thrown inside backend methods.

- **Express signature**: `(error, req, res, next)`
- **Koa signature**: `async (error, ctx)`

```javascript
function On_RPC_Error(error, req, res, next)
{
  console.error(`[RPC ERROR] ${req.body?.method}:`, error.message);
  // Forward to Sentry, Cloud Logging, etc.
}

new RPC_Buddy(
  app,
  "/rpc-server",
  "/rpc-client",
  [Orders],
  [{ name: "Orders.Create" }],
  RPC_Buddy.Express,
  On_RPC_Error
);
```

### Client Script Caching (`client_cache_control`)

By default, the generated client script is served with `Cache-Control: max-age=3600` (1 hour). Override `client_cache_control` on the instance for longer production caching or to disable caching during local development:

```javascript
const rpc_buddy = new RPC_Buddy(
  app,
  "/rpc-server",
  "/rpc-client",
  [Server],
  [{ name: "Server.Status" }],
  RPC_Buddy.Express
);

// Production: cache generated client for 30 days
rpc_buddy.client_cache_control = "max-age=2592000";

// Development: always fetch latest generated client
// rpc_buddy.client_cache_control = "no-cache";
```

### Firebase Cloud Functions (v2) Example

RPC Buddy pairs cleanly with Firebase HTTPS Functions using Express and CORS:

```javascript
import * as functions from "firebase-functions/v2";
import express from "express";
import cors from "cors";
import RPC_Buddy from "rpc-buddy";

class Server
{
  static Status() { return "ok"; }
}

const app = express();
app.use(cors());
app.use(express.json());

const rpc_buddy = new RPC_Buddy(
  app,
  "/rpc-server",
  "/rpc-client",
  [Server],
  [{ name: "Server.Status" }],
  RPC_Buddy.Express
);
rpc_buddy.client_cache_control = "max-age=2592000";

export const api = functions.https.onRequest({ region: ["australia-southeast1"] }, app);
```

### Writing a Custom Framework Adapter

You can integrate RPC Buddy with any Node.js web framework (Fastify, Hapi, Polka, etc.) by passing a custom class as `client_type` that implements `Set_Client_Route(client_url)` and `Set_Server_Route(fn_url, fn_middleware)`:

```javascript
class CustomAdapter
{
  constructor(rpc_buddy, app)
  {
    this.rpc_buddy = rpc_buddy;
    this.app = app;
  }

  Set_Client_Route(client_url)
  {
    this.app.get(client_url, (req, reply) =>
    {
      const js = this.rpc_buddy.Client(req.query.serverHost, req.query.class, req.query.noexport);
      reply
        .header("Cache-Control", this.rpc_buddy.client_cache_control)
        .header("Content-Type", "text/javascript")
        .send(js);
    });
  }

  Set_Server_Route(fn_url, fn_middleware)
  {
    this.app.post(fn_url, async (req, reply) =>
    {
      const res_rpc = await this.rpc_buddy.Server(req);
      reply.send(res_rpc);
    });
  }
}
```

---

## Client-Side Features & Usage Scenarios

Every generated client class includes built-in static properties and hooks for authentication, observability, and error handling.

### Custom HTTP Headers (`headers`)

Attach additional headers (such as a Bearer token or tenant ID) to all RPC calls made by a class:

```javascript
import Party from "/rpc-client?class=Party";

Party.headers = {
  Authorization: `Bearer ${id_token}`,
  "X-App-Version": "1.2.0"
};

const list = await Party.Select();
```

### Lifecycle Hooks (`On_Pre_Fetch`, `On_Fetch`, `On_Error`)

- **`On_Pre_Fetch(url, options)`**: Runs right before `fetch(url, options)`. Use it to mutate request options (e.g., inject up-to-date headers, add `credentials: "include"` for cookies) or show a loading spinner.
- **`On_Fetch(url, options, http_res)`**: Runs right after `fetch()` resolves with the raw `Response`. Use it to hide spinners, check HTTP status codes, or read custom response headers.
- **`On_Error(url, options, http_json)`**: Runs when the JSON-RPC payload contains an `error` object. Overrides the default `console.error(...)` output.

```javascript
import Party from "/rpc-client?class=Party";

Party.On_Pre_Fetch = (url, options) =>
{
  options.credentials = "include";
  document.body.classList.add("loading");
};

Party.On_Fetch = (url, options, http_res) =>
{
  document.body.classList.remove("loading");
  if (!http_res.ok)
  {
    console.warn(`HTTP ${http_res.status} from ${url}`);
  }
};

Party.On_Error = (url, options, http_json) =>
{
  if (http_json.error.code === "RPC_ERROR_NO_AUTH")
  {
    window.location.href = "/login";
  }
  else
  {
    Show_Toast(`Request failed: ${http_json.error.message}`);
  }
};
```

### Runtime Host Switching (`server_host`)

Override the API host dynamically at runtime without changing your `import` URL (useful for staging/production toggles or multi-region endpoints):

```javascript
import Server from "/rpc-client?class=Server";

Server.server_host = "https://staging-api.example.com";
const status = await Server.Status();
```

### Inspecting Responses & Performance Telemetry

After each call, the generated client class stores diagnostics about the most recent invocation:

```javascript
import Party from "/rpc-client?class=Party";

const result = await Party.Select();

console.log("HTTP Status:", Party.last_rpc_status);   // e.g. 200
console.log("Raw Response:", Party.last_rpc_raw);     // JSON string
console.log("Parsed RPC:", Party.last_rpc);           // { jsonrpc, result, id, error, fntime, rpctime }
console.log("Method ms:", Party.last_rpc.fntime);     // Backend method execution time (ms)
console.log("Overhead ms:", Party.last_rpc.rpctime);  // Express adapter overhead time (ms)
```

---

## JSON-RPC 2.0 Wire Protocol

Each exposed method is mounted at:

```http
POST <server_url>/<ClassName>.<MethodName>
Content-Type: application/json
```

### Request Payload

Positional arguments from the client call are serialized as `p1`, `p2`, `p3`, ...:

```json
{
  "jsonrpc": "2.0",
  "method": "someClass.someFunction",
  "params": {
    "p1": "one",
    "p2": "two",
    "p3": "three"
  },
  "id": 1735435200000
}
```

### Success Response Payload

```json
{
  "jsonrpc": "2.0",
  "result": "one, two, three",
  "id": 1735435200000,
  "error": null,
  "fntime": 4,
  "rpctime": 1
}
```

### Error Response Payload

```json
{
  "jsonrpc": "2.0",
  "result": null,
  "id": 1735435200000,
  "error": {
    "code": "RPC_ERROR_NO_AUTH",
    "message": "The method Party.Save requires authorisation."
  },
  "fntime": null,
  "rpctime": 0
}
```

### Built-In Error Codes

| Error Code | Cause |
| :--- | :--- |
| `RPC_ERROR_NO_AUTH` | The method's `on_auth_fn(req)` returned a falsy value. |
| `RPC_ERROR_NOT_FOUND` | The resolved method was not found on the registered class. |
| `exception.code` / `exception.name` | The backend method threw an exception (`message` and `stack` are also included). |

---

## API & Configuration Reference

### `new RPC_Buddy(app, server_url, client_url, class_instances, fns, client_type, [on_error_fn])`

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `app` | `Object` | Express app/router, Koa router, or custom framework app instance. |
| `server_url` | `string` | Base route prefix for RPC POST endpoints (e.g. `"/rpc-server"`). |
| `client_url` | `string` | Route path for the client JS GET endpoint (e.g. `"/rpc-client"`). |
| `class_instances` | `Array<Function\|Object>` | Classes (or objects with a `.name` property) containing the methods to expose. |
| `fns` | `Array<RpcMethodConfig>` | Descriptors of the methods to expose. |
| `client_type` | `Function` | Adapter class: `RPC_Buddy.Express`, `RPC_Buddy.Koa`, or a custom adapter. |
| `on_error_fn` | `Function` *(optional)* | Callback invoked on unhandled backend method exceptions. |

### `fns` Method Descriptor Properties

| Property | Type | Adapter | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | All | Required `"ClassName.MethodName"` identifier. |
| `on_auth_fn` | `(req) => boolean \| Promise<boolean>` | All | Authorization predicate run before method execution. |
| `inject` | `Array<* \| ((req) => *)>` | All | Static values, classes (with `is_class = true`), or per-request factories prepended to method arguments. |
| `middleware` | `Array<Function>` | Koa | Koa middleware chain registered on the method's POST route. |
| `On_Post_Server` | `(req, res, next) => boolean` | Express | Pre-execution hook; return `false` to skip `RPC_Buddy.Server`. |

### Instance Properties

| Property | Default | Description |
| :--- | :--- | :--- |
| `client_cache_control` | `"max-age=3600"` | Value of the `Cache-Control` header returned by the client endpoint. |

---

## Production & Security Considerations

- **Body Parsing**: Always register JSON body parsing middleware (`express.json()` or `koa-bodyparser`) before mounting RPC Buddy routes so `req.body` is populated.
- **CORS**: When serving the client or RPC endpoints from a different origin (`serverHost`), configure CORS on your server to allow `POST` requests and any custom headers (such as `Authorization` and `Content-Type`).
- **Authorization**: Methods without `on_auth_fn` are publicly callable by default. Always attach `on_auth_fn` to any method that reads or mutates private data.
- **Stack Traces in Errors**: When a backend method throws, `RPC_Buddy.Server` includes `exception.stack` in the JSON-RPC `error` object. If you want to avoid exposing server stack traces in production responses, catch and sanitize errors inside your service methods or via middleware before sending responses.
- **Method Allowlisting**: Only methods explicitly listed in `fns` have POST routes registered and client stubs generated, ensuring internal helper methods on your classes remain unexposed.
