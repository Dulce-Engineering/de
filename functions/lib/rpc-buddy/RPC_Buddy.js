/**
 * @file RPC_Buddy — Automatic JSON-RPC 2.0 bridge between Node.js backend classes
 * and dynamically generated browser client classes.
 *
 * Exposes static methods on server-side classes over HTTP POST endpoints and serves
 * matching ES module or classic script client wrappers over an HTTP GET endpoint.
 * Includes built-in adapters for Express (`RPC_Buddy.Express`) and Koa (`RPC_Buddy.Koa`).
 *
 * @module rpc-buddy
 */

const Utils_Mod = require("../Utils.js");
const Utils = Utils_Mod.default || Utils_Mod;

/**
 * Authorization predicate executed before an RPC method is invoked.
 *
 * @callback RpcAuthCallback
 * @param {Object} req - Incoming HTTP request object (Express `req` or Koa `ctx.request`).
 * @returns {boolean|Promise<boolean>} `true` to allow execution, or `false` to reject with `RPC_ERROR_NO_AUTH`.
 */

/**
 * Dynamic dependency-injection factory invoked per RPC call.
 * Note: To inject a class constructor itself without invoking it as a factory,
 * set `MyClass.is_class = true` on the class constructor.
 *
 * @callback RpcInjectFactory
 * @param {Object} req - Incoming HTTP request object (Express `req` or Koa `ctx.request`).
 * @returns {*|Promise<*>} Value to prepend to the target method's argument list.
 */

/**
 * Express-only hook invoked before `RPC_Buddy.Server` processes a request.
 *
 * @callback RpcPostServerHook
 * @param {Object} req - Express request object.
 * @param {Object} res - Express response object.
 * @param {Function} next - Express `next` middleware callback.
 * @returns {boolean} Truthy to continue executing the RPC method; falsy to short-circuit execution.
 */

/**
 * Error callback triggered when an exposed RPC method throws an exception.
 *
 * @callback RpcErrorCallback
 * @param {Error} error - The exception thrown by the backend method.
 * @param {...*} context - Framework context (`ctx` for Koa; `req, res, next` for Express).
 * @returns {void|Promise<void>}
 */

/**
 * Configuration descriptor for a single exposed backend method.
 *
 * @typedef {Object} RpcMethodConfig
 * @property {string} name - Fully qualified method identifier in `"ClassName.MethodName"` format.
 * @property {RpcAuthCallback} [on_auth_fn] - Optional authorization guard run before executing the method.
 * @property {Array<*|RpcInjectFactory>} [inject] - Optional values or factory functions whose resolved
 *   results are prepended (`unshift`) ahead of client-supplied parameters.
 * @property {Array<Function>} [middleware] - Optional array of Koa route middleware attached to the
 *   method's POST endpoint (used by `RPC_Buddy.Koa`).
 * @property {RpcPostServerHook} [On_Post_Server] - Optional Express pre-execution hook (used by `RPC_Buddy.Express`).
 */

/**
 * Serialized error payload included in a JSON-RPC 2.0 response when execution fails.
 *
 * @typedef {Object} RpcErrorObject
 * @property {string} code - Error code (e.g. `"RPC_ERROR_NOT_FOUND"`, `"RPC_ERROR_NO_AUTH"`, `exception.code`, or `exception.name`).
 * @property {string} message - Human-readable error message.
 * @property {string} [stack] - Stack trace captured from thrown server exceptions.
 */

/**
 * JSON-RPC 2.0 response envelope returned by `RPC_Buddy.Server`.
 *
 * @typedef {Object} RpcResponse
 * @property {"2.0"} jsonrpc - JSON-RPC protocol version.
 * @property {*} result - Return value of the invoked backend method, or `null` on error.
 * @property {number|string|null} id - Request identifier echoed from the client payload.
 * @property {RpcErrorObject|null} error - Error details if an error occurred, otherwise `null`.
 * @property {number|null} fntime - Execution duration of the backend method in milliseconds, or `null` if not executed.
 * @property {number} [rpctime] - RPC overhead duration in milliseconds excluding `fntime` (populated by `RPC_Buddy.Express`).
 */

/**
 * Constructor for an HTTP framework adapter (such as `RPC_Buddy.Express` or `RPC_Buddy.Koa`).
 * Must implement `Set_Client_Route(client_url)` and `Set_Server_Route(fn_url, fn_middleware)`.
 *
 * @typedef {new (rpc_buddy: RPC_Buddy, app: Object) => (Koa|Express|Object)} RpcAdapterConstructor
 */

/**
 * Core RPC coordinator that registers server/client routes, dynamically generates
 * browser client classes, and dispatches incoming JSON-RPC 2.0 calls to exposed
 * backend class methods.
 *
 * @class RPC_Buddy
 * @property {Array<Function|Object>} class_instances - Registered classes or objects whose methods can be called via RPC (each must expose a `.name` property).
 * @property {Array<RpcMethodConfig>} fns - List of method configuration descriptors exposed via RPC.
 * @property {RpcErrorCallback|undefined} on_error_fn - Optional global callback invoked whenever an RPC method throws.
 * @property {string} server_url - Base URL path prefix for RPC POST endpoints (e.g. `"/rpc-server"`).
 * @property {string} client_cache_control - HTTP `Cache-Control` header applied to generated client JS responses (defaults to `"max-age=3600"`).
 * @property {Error|null|undefined} error - Most recent uncaught exception from a server call, cleared by the adapter after invoking `on_error_fn`.
 *
 * @example
 * const express = require("express");
 * const RPC_Buddy = require("./RPC_Buddy");
 *
 * class MathService {
 *   static Add(a, b) { return a + b; }
 * }
 *
 * const app = express();
 * app.use(express.json());
 *
 * new RPC_Buddy(
 *   app,
 *   "/rpc-server",
 *   "/rpc-client",
 *   [MathService],
 *   [{ name: "MathService.Add" }],
 *   RPC_Buddy.Express
 * );
 */
class RPC_Buddy
{
  /**
   * Creates an `RPC_Buddy` instance and immediately registers both client and server
   * routes on the provided web application via `client_type`.
   *
   * @param {Object} app - Web framework application or router instance (e.g. an Express app or Koa router).
   * @param {string} server_url - Base URL path for RPC POST endpoints (methods mount at `${server_url}/${fn.name}`).
   * @param {string} client_url - URL path for the GET endpoint that serves dynamically generated client JavaScript.
   * @param {Array<Function|Object>} class_instances - Array of classes (or objects with `.name`) containing the static/bound methods to expose.
   * @param {Array<RpcMethodConfig>} fns - Array of method descriptors specifying which methods to expose along with auth, injection, and middleware options.
   * @param {RpcAdapterConstructor} client_type - Framework adapter class (`RPC_Buddy.Express`, `RPC_Buddy.Koa`, or a custom adapter).
   * @param {RpcErrorCallback} [on_error_fn] - Optional callback invoked when an exposed backend method throws an error.
   */
  constructor(app, server_url, client_url, class_instances, fns, client_type, on_error_fn)
  {
    this.class_instances = class_instances;
    this.fns = fns;
    this.on_error_fn = on_error_fn;
    this.server_url = server_url;
    this.client_cache_control = "max-age=3600";

    const app_handler = new client_type(this, app);
    app_handler.rpc_buddy = this;
    this.Set_Routes(app_handler, server_url, client_url);
  }

  /**
   * Registers the client JS GET route and a POST route for every exposed RPC method
   * using the given framework adapter.
   *
   * @param {Koa|Express|Object} app_handler - Instantiated framework adapter.
   * @param {string} server_url - Base URL path prefix for RPC POST endpoints.
   * @param {string} client_url - URL path for the generated client JS GET endpoint.
   * @returns {void}
   */
  Set_Routes(app_handler, server_url, client_url)
  {
    app_handler.Set_Client_Route(client_url);

    for (const fn of this.fns)
    {
      const fn_url = this.Get_Fn_URL(server_url, fn);
      const fn_middleware = fn.middleware;
      app_handler.Set_Server_Route(fn_url, fn_middleware);
    }
  }

  /**
   * Generates JavaScript source code defining browser-side proxy classes for either a
   * single requested class or all registered classes.
   *
   * - When `class_name` is provided and `noexport` is `undefined`, appends `export default <class_name>;`.
   * - When `class_name` is omitted and `noexport` is `undefined`, appends `export default {<Class1>, <Class2>, ...};`.
   * - When `noexport` is defined (any non-`undefined` value), omits ES module exports; if all classes are generated,
   *   declares `const rpc_classes = [...];`.
   *
   * @param {string} [server_host] - Optional host origin (e.g. `"https://api.example.com"`) prepended to RPC POST URLs.
   * @param {string} [class_name] - Optional name of a single registered class to generate; omit to generate all classes.
   * @param {string|boolean} [noexport] - If defined, omits `export default` statements so the script can be loaded without ES modules.
   * @returns {string} Generated JavaScript source code for the client proxy class(es).
   */
  Client(server_host, class_name, noexport)
  {
    let class_def;

    if (class_name)
    {
      class_def = this.Client_Class(class_name, server_host);
      if (noexport == undefined)
      {
        class_def += `export default ${class_name};`;
      }
    }
    else
    {
      const class_defs = this.class_instances.map(c => this.Client_Class(c.name, server_host));
      class_def = class_defs.join("");

      const class_names = this.class_instances.map(c => c.name);
      const class_names_str = class_names.join(", ");

      if (noexport == undefined)
      {
        class_def += `export default {${class_names_str}};`;
      }
      else
      {
        class_def += `const rpc_classes = [${class_names_str}];`;
      }
    }

    return class_def;
  }

  /**
   * Generates the JavaScript class definition string for a single registered backend class.
   *
   * Each exposed method is emitted as a `static` method that delegates to `Fetch_RPC`.
   * The generated client class supports the following runtime static properties and hooks:
   * - `server_host` (`string`): Overrides the default server host URL at runtime.
   * - `headers` (`Object`): Extra HTTP headers merged into every `fetch` request.
   * - `On_Pre_Fetch(url, options)`: Hook called right before `fetch()`.
   * - `On_Fetch(url, options, http_res)`: Hook called right after `fetch()` resolves.
   * - `On_Error(url, options, http_json)`: Hook called when the JSON-RPC payload contains an `error`.
   * - `last_rpc_status` (`number`): HTTP status code from the most recent RPC call.
   * - `last_rpc_raw` (`string`): Raw text body from the most recent RPC call.
   * - `last_rpc` (`RpcResponse`): Parsed JSON-RPC response object from the most recent call.
   *
   * @param {string} class_name - Name of the registered class to emit.
   * @param {string} [server_host=""] - Default host prefix prepended to endpoint URLs when `ClassName.server_host` is not set.
   * @returns {string} JavaScript source code defining the proxy class.
   */
  Client_Class(class_name, server_host)
  {
    const class_fns = this.fns.filter(fn => fn.name.split(".")[0] == class_name);
    if (!server_host)
    {
      server_host = "";
    }
    const fn_bodies = class_fns.map(fn => `
      static ${fn.name.split(".")[1]}()
      {
        const method = "${fn.name}";
        const server_host = ${class_name}.server_host || "${server_host}";
        const url = server_host + "${this.Get_Fn_URL(this.server_url, fn)}";
        return ${class_name}.Fetch_RPC(url, method, arguments);
      }
    `);

    const class_def = `
      class ${class_name}
      {
        ${fn_bodies.join("\n")}

        static async Fetch_RPC(url, method, method_params)
        {
          let params = {}, param_id = 1, res = null;
          for (const method_param of method_params)
          {
            params["p" + param_id] = method_param;
            param_id++;
          }

          const body =
          {
            jsonrpc: "2.0",
            method,
            params,
            id: Date.now()
          };

          const options =
          {
            method: "post", 
            headers: 
            {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
          };
          if (${class_name}.headers)
          {
            options.headers = {...options.headers, ...${class_name}.headers};
          }
          
          if (${class_name}.On_Pre_Fetch)
          {
            ${class_name}.On_Pre_Fetch(url, options);
          }
          const http_res = await fetch(url, options);
          ${class_name}.last_rpc_status = http_res.status;
          if (${class_name}.On_Fetch)
          {
            ${class_name}.On_Fetch(url, options, http_res);
          }
          const http_text = await http_res.text();
          if (http_text)
          {
            ${class_name}.last_rpc_raw = http_text;

            try 
            {
              const http_json = JSON.parse(http_text);
              ${class_name}.last_rpc = http_json;

              if (http_json.error)
              {
                if (${class_name}.On_Error)
                {
                  ${class_name}.On_Error(url, options, http_json);
                }
                else if (http_json.error.stack)
                {
                  console.error(http_json.error.stack);
                }
                else
                {
                  console.error(http_json.error.code + ": " + http_json.error.message);
                }
              }
              res = http_json.result;
            }
            catch(e) 
            {
              console.error(e);
            };
          }

          return res;
        }
      }
    `;

    return class_def;
  }

  /**
   * Builds the full server endpoint URL path for a given exposed method descriptor.
   *
   * @param {string} server_url - Base URL path prefix for RPC POST endpoints.
   * @param {RpcMethodConfig} fn - Exposed method configuration descriptor.
   * @returns {string} Route path in the format `${server_url}/${fn.name}`.
   */
  Get_Fn_URL(server_url, fn)
  {
    /*let res;

    res = server_url;
    if (!Utils.isEmpty(fn.middleware))
    {
      res += "/" + fn.name;
    }

    return res;*/
    return server_url + "/" + fn.name;
  }

  /**
   * Executes an incoming JSON-RPC 2.0 request against the registered backend methods.
   *
   * Runs authorization via {@link RPC_Buddy#Has_Auth}, resolves the target function via
   * {@link RPC_Buddy#Get_Fn}, assembles injected and client-supplied parameters via
   * {@link RPC_Buddy#Get_Params}, measures execution time (`fntime` in ms), and wraps
   * the outcome or error in a JSON-RPC 2.0 response envelope.
   *
   * @async
   * @param {Object} req - Incoming HTTP request containing a parsed JSON-RPC 2.0 `body` (`{ method, params, id }`).
   * @returns {Promise<RpcResponse>} JSON-RPC 2.0 response payload containing `result`, `error`, `id`, and `fntime`.
   */
  async Server(req)
  {
    const req_rpc = req.body;
    let res_fn = null, error = null, fntime = null;

    const has_auth = await this.Has_Auth(req);
    if (has_auth)
    {
    const fn = this.Get_Fn(req_rpc.method);
    const params_array = await this.Get_Params(req);

    if (fn)
    {
      const start_time = process.hrtime.bigint();
      try
      {
        res_fn = await fn(...params_array);
      }
      catch (exception)
      {
        this.error = exception;
        error = 
        {
          code: exception.code || exception.name,
          message: exception.message,
          stack: exception.stack
        }
      }
      const duration = process.hrtime.bigint() - start_time;
      fntime = Number(duration/1000000n);
    }
    else
    {
        error = 
        {
          code: "RPC_ERROR_NOT_FOUND",
          message: "The method " + req_rpc.method + " was not found.",
        }
      }
    }
    else
    {
      error = 
      {
        code: "RPC_ERROR_NO_AUTH",
        message: "The method " + req_rpc.method + " requires authorisation.",
      }
    }

    const res_rpc = 
    {
      jsonrpc: "2.0",
      result: res_fn,
      id: req_rpc.id,
      error,
      fntime
    };
    
    return res_rpc;
  }

  /**
   * Checks whether the incoming RPC request is authorized to invoke the requested method.
   *
   * If the matching method descriptor defines `on_auth_fn`, awaits and returns its result;
   * otherwise defaults to `true`.
   *
   * @async
   * @param {Object} req - Incoming HTTP request containing `body.method`.
   * @returns {Promise<boolean>} `true` if the call is authorized, `false` otherwise.
   */
  async Has_Auth(req)
  {
    let res = true;
    const req_rpc = req.body;
    const fn = this.fns.find(fn => fn.name == req_rpc.method);

    if (fn?.on_auth_fn)
    {
      res = await fn.on_auth_fn(req);
    }

    return res;
  }

  /**
   * Resolves a `"ClassName.MethodName"` namespace string to the corresponding method
   * function on the matching registered class in `this.class_instances`.
   *
   * @param {string} fn_namespace - Dot-delimited method identifier (e.g. `"UserService.Get_By_Id"`).
   * @returns {Function|undefined} The resolved backend method function, or `undefined` if not present on the class.
   */
  Get_Fn(fn_namespace)
  {
    const name_tokens = fn_namespace.split(".");
    const fn_class = name_tokens[0];
    const fn_name = name_tokens[1];

    const class_instance = this.class_instances.find(c => c.name == fn_class);
    const fn = class_instance[fn_name];

    return fn;
  }

  /**
   * Builds the final positional argument array for an RPC invocation by converting
   * `req.body.params` into an array and prepending any configured `fn.inject` values.
   *
   * Each entry in `fn.inject` that is a function without `is_class = true` is awaited
   * with `(req)` to compute a per-request dependency; all other entries (static values,
   * instances, or class constructors flagged with `is_class = true`) are injected as-is.
   *
   * @async
   * @param {Object} req - Incoming HTTP request containing `body.method` and `body.params`.
   * @returns {Promise<Array<*>>} Positional arguments array with injected values first, followed by client arguments.
   */
  async Get_Params(req)
  {
    const req_rpc = req.body;
    const res = RPC_Buddy.To_Array(req_rpc.params);

    const fn = this.fns.find(fn => fn.name == req_rpc.method);
    if (fn.inject)
    {
      const inject_values = [];
      for (const inject_param of fn.inject)
      {
        let inject_value = inject_param;

        if (typeof inject_param == "function" && !inject_param.is_class)
        {
          inject_value = await inject_param(req);
        }

        inject_values.push(inject_value);
      }
      res.unshift(...inject_values);
    }

    return res;
  }

  /**
   * Converts an object's enumerable property values into a positional array.
   * Used to unpack JSON-RPC parameter maps (`{ p1, p2, ... }`) into argument lists.
   *
   * @param {Object|null|undefined} obj - Parameter map object.
   * @returns {Array<*>} Array of property values in enumeration order.
   */
  static To_Array(obj)
  {
    const res = [];

    for (const key in obj)
    {
      res.push(obj[key]);
    }

    return res;
  }
}

/**
 * Koa framework adapter for {@link RPC_Buddy}.
 * Expects a Koa router instance (e.g. `@koa/router`) supporting `.get()` and `.post()`
 * and body-parsing middleware that populates `ctx.request.body`.
 *
 * Exposed on `RPC_Buddy` as `RPC_Buddy.Koa`.
 *
 * @class Koa
 * @memberof RPC_Buddy
 * @property {Object} app - Koa router instance used to register HTTP routes.
 * @property {RPC_Buddy} rpc_buddy - Parent `RPC_Buddy` coordinator instance.
 */
class Koa
{
  /**
   * Creates a Koa route adapter bound to the given `RPC_Buddy` instance and Koa router.
   *
   * @param {RPC_Buddy} rpc_buddy - Parent `RPC_Buddy` instance.
   * @param {Object} app - Koa router instance exposing `.get()` and `.post()`.
   */
  constructor(rpc_buddy, app)
  {
    this.app = app;
    this.rpc_buddy = rpc_buddy;
    this.Get_Client = this.Get_Client.bind(this);
    this.Post_Server = this.Post_Server.bind(this);
  }

  /**
   * Registers the HTTP GET route that serves the generated JavaScript client.
   *
   * @param {string} client_url - Route path for client script delivery.
   * @returns {void}
   */
  Set_Client_Route(client_url)
  {
    this.app.get(client_url, this.Get_Client);
  }

  /**
   * Registers an HTTP POST route for an exposed RPC method, prepending any
   * method-specific Koa middleware when `fn_middleware` is non-empty.
   *
   * @param {string} fn_url - Full route path for the RPC method.
   * @param {Array<Function>} [fn_middleware] - Optional Koa middleware functions to run before `Post_Server`.
   * @returns {void}
   */
  Set_Server_Route(fn_url, fn_middleware)
  {
    if (!Utils.isEmpty(fn_middleware))
    {
      this.app.post(fn_url, ...fn_middleware, this.Post_Server);
    }
    else
    {
      this.app.post(fn_url, this.Post_Server);
    }
  }

  /**
   * Koa route handler that generates and returns the JavaScript client code.
   * Reads `serverHost`, `class`, and `noexport` from `ctx.query`.
   *
   * @param {Object} ctx - Koa request context.
   * @returns {void}
   */
  Get_Client(ctx)
  {
    const class_def = this.rpc_buddy.Client
    (
      ctx.query.serverHost, 
      ctx.query.class, 
      ctx.query.noexport
    );

    ctx.set("Cache-Control", this.rpc_buddy.client_cache_control);
    ctx.set("Content-Type", "text/javascript");
    ctx.body = class_def;
  }

  /**
   * Koa route handler that dispatches an incoming JSON-RPC POST request through
   * {@link RPC_Buddy#Server}, writes the JSON response to `ctx.body`, and invokes
   * `rpc_buddy.on_error_fn(error, ctx)` if an exception occurred.
   *
   * @async
   * @param {Object} ctx - Koa request context.
   * @returns {Promise<void>}
   */
  async Post_Server(ctx)
  {
    const res_rpc = await this.rpc_buddy.Server(ctx.request);
    ctx.body = res_rpc;

    if (this.rpc_buddy.error)
    {
      if (this.rpc_buddy.on_error_fn)
      {
        await this.rpc_buddy.on_error_fn(this.rpc_buddy.error, ctx);
      }
      this.rpc_buddy.error = null;
    }
  }
}
RPC_Buddy.Koa = Koa;

/**
 * Express framework adapter for {@link RPC_Buddy}.
 * Expects an Express application or router with JSON body parsing enabled (e.g. `express.json()`).
 *
 * Exposed on `RPC_Buddy` as `RPC_Buddy.Express`.
 *
 * @class Express
 * @memberof RPC_Buddy
 * @property {Object} app - Express application or router instance.
 * @property {RPC_Buddy} rpc_buddy - Parent `RPC_Buddy` coordinator instance.
 */
class Express
{
  /**
   * Creates an Express route adapter bound to the given `RPC_Buddy` instance and Express app/router.
   *
   * @param {RPC_Buddy} rpc_buddy - Parent `RPC_Buddy` instance.
   * @param {Object} app - Express application or router exposing `.get()` and `.post()`.
   */
  constructor(rpc_buddy, app)
  {
    this.app = app;
    this.rpc_buddy = rpc_buddy;
    this.Get_Client = this.Get_Client.bind(this);
    this.Post_Server = this.Post_Server.bind(this);
  }

  /**
   * Registers the HTTP GET route that serves the generated JavaScript client.
   *
   * @param {string} client_url - Route path for client script delivery.
   * @returns {void}
   */
  Set_Client_Route(client_url)
  {
    this.app.get(client_url, this.Get_Client);
  }

  /**
   * Registers an HTTP POST route for an exposed RPC method on the Express app/router.
   *
   * @param {string} fn_url - Full route path for the RPC method.
   * @param {Array<Function>} [fn_middleware] - Reserved for adapter signature parity; Express
   *   per-method interception is supported via `fn.On_Post_Server`.
   * @returns {void}
   */
  Set_Server_Route(fn_url, fn_middleware)
  {
    this.app.post(fn_url, this.Post_Server);
  }

  /**
   * Express route handler that generates and sends the JavaScript client code.
   * Reads `serverHost`, `class`, and `noexport` from `req.query`.
   *
   * @param {Object} req - Express request object.
   * @param {Object} res - Express response object.
   * @returns {void}
   */
  Get_Client(req, res)
  {
    const class_def = this.rpc_buddy.Client
    (
      req.query.serverHost, 
      req.query.class, 
      req.query.noexport
    );

    res.set("Cache-Control", this.rpc_buddy.client_cache_control);
    res.set("Content-Type", "text/javascript");
    res.send(class_def);
  }

  /**
   * Express route handler that executes an optional `fn.On_Post_Server` hook, dispatches
   * the JSON-RPC request via {@link RPC_Buddy#Server}, appends RPC overhead timing (`rpctime`),
   * sends the JSON response, and invokes `rpc_buddy.on_error_fn(error, req, res, next)` on failure.
   *
   * @async
   * @param {Object} req - Express request object with parsed JSON-RPC `body`.
   * @param {Object} res - Express response object.
   * @param {Function} next - Express `next` middleware callback.
   * @returns {Promise<void>}
   */
  async Post_Server(req, res, next)
  {
    const start_time = process.hrtime.bigint();
    let exec_method = true;

    const fn = this.rpc_buddy.fns.find(fn => fn.name == req.body.method);
    if (fn.On_Post_Server)
    {
      exec_method = fn.On_Post_Server(req, res, next);
    }

    if (exec_method)
    {
      const res_rpc = await this.rpc_buddy.Server(req);

      const duration = process.hrtime.bigint() - start_time;
      res_rpc.rpctime = Number(duration/1000000n);
      if (res_rpc.fntime != null)
      {
        res_rpc.rpctime = res_rpc.rpctime - res_rpc.fntime;
      }

      res.json(res_rpc);

      if (this.rpc_buddy.error)
      {
        if (this.rpc_buddy.on_error_fn)
        {
          this.rpc_buddy.on_error_fn(this.rpc_buddy.error, req, res, next);
        }
        this.rpc_buddy.error = null;
      }
    }
  }
}
RPC_Buddy.Express = Express;

module.exports = RPC_Buddy;