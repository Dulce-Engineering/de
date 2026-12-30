const registered_elements = new Map();
const VOID_TAGS = new Set(["input", "img", "br", "hr", "meta", "link"]);

/**
 * Lightweight recursive DOM node mock supporting HTML parsing, slot projection,
 * `<dialog>` modal state, `cid` shortcuts, and form input bindings for Node unit tests.
 */
class Mock_Element
{
  constructor(tag = "div")
  {
    this.tagName = (this.constructor?.tname || tag).toUpperCase();
    this.attributes = {};
    this.listeners = {};
    this.children = [];
    this.parentElement = null;
    this.hidden = false;
    this.open = false;
    this.show_modal_calls = 0;
    this.close_calls = 0;
    this._value = "";
    this.checked = false;
    this._text = "";
    this.style = {};
    this.isConnected = false;
    this.clientWidth = 0;
    this.clientHeight = 0;
    this.classList = Create_Class_List();
  }

  get innerHTML()
  {
    const res = this._text;

    return res;
  }

  set innerHTML(val)
  {
    this.children = [];
    this._text = String(val ?? "");
  }

  getBoundingClientRect()
  {
    const rect =
    {
      left: 0,
      top: 0,
      width: this.clientWidth,
      height: this.clientHeight,
      right: this.clientWidth,
      bottom: this.clientHeight
    };

    return rect;
  }

  get value()
  {
    return this._value;
  }

  set value(val)
  {
    this._value = val;
  }

  get valueAsNumber()
  {
    const res = Number(this._value);

    return res;
  }

  get textContent()
  {
    let res = this._text;
    if (this.children.length > 0)
    {
      res = this.children.map(child => child.textContent).join("");
    }

    return res;
  }

  set textContent(val)
  {
    this.children = [];
    this._text = String(val ?? "");
  }

  get innerText()
  {
    const res = this.textContent;

    return res;
  }

  set innerText(val)
  {
    this.textContent = val;
  }

  get name()
  {
    const res = this.getAttribute("name");

    return res;
  }

  getAttribute(name)
  {
    const res = Object.prototype.hasOwnProperty.call(this.attributes, name)
      ? this.attributes[name]
      : null;

    return res;
  }

  setAttribute(name, value)
  {
    const str_val = String(value);
    this.attributes[name] = str_val;
    if (name === "class")
    {
      for (const cls of str_val.split(/\s+/))
      {
        if (cls)
        {
          this.classList.add(cls);
        }
      }
    }
  }

  hasAttribute(name)
  {
    const res = Object.prototype.hasOwnProperty.call(this.attributes, name);

    return res;
  }

  removeAttribute(name)
  {
    delete this.attributes[name];
  }

  showModal()
  {
    this.open = true;
    this.show_modal_calls++;
  }

  close()
  {
    this.open = false;
    this.close_calls++;
  }

  addEventListener(type, callback)
  {
    if (!this.listeners[type])
    {
      this.listeners[type] = [];
    }
    this.listeners[type].push(callback);
  }

  removeEventListener(type, callback)
  {
    if (this.listeners[type])
    {
      this.listeners[type] = this.listeners[type].filter(cb => cb !== callback);
    }
  }

  dispatchEvent(event)
  {
    const list = this.listeners[event.type];
    if (list)
    {
      for (const cb of list)
      {
        cb(event);
      }
    }

    return true;
  }

  click()
  {
    this.dispatchEvent(new globalThis.Event("click"));
  }

  append(...nodes)
  {
    for (const node of nodes)
    {
      if (node instanceof Mock_Fragment)
      {
        this.append(...node.children);
      }
      else if (node)
      {
        node.parentElement = this;
        this.children.push(node);
      }
    }
  }

  appendChild(node)
  {
    this.append(node);

    return node;
  }

  replaceChildren(...nodes)
  {
    this.children = [];
    this._text = "";
    this.append(...nodes);
  }

  replaceWith(...nodes)
  {
    if (this.parentElement)
    {
      const siblings = this.parentElement.children;
      const idx = siblings.indexOf(this);
      if (idx >= 0)
      {
        const flat = [];
        for (const node of nodes)
        {
          if (node instanceof Mock_Fragment)
          {
            flat.push(...node.children);
          }
          else if (node)
          {
            flat.push(node);
          }
        }
        for (const node of flat)
        {
          node.parentElement = this.parentElement;
        }
        siblings.splice(idx, 1, ...flat);
        this.parentElement = null;
      }
    }
  }

  remove()
  {
    if (this.parentElement)
    {
      this.parentElement.children = this.parentElement.children.filter(c => c !== this);
      this.parentElement = null;
    }
  }

  querySelectorAll(selector)
  {
    const results = [];
    Collect_Matches(this, selector, results);

    return results;
  }

  querySelector(selector)
  {
    const matches = this.querySelectorAll(selector);
    const res = matches.length > 0 ? matches[0] : null;

    return res;
  }
}

class Mock_Fragment extends Mock_Element
{
  constructor()
  {
    super("#document-fragment");
  }
}

class Mock_Template extends Mock_Element
{
  constructor()
  {
    super("template");
    this.content = new Mock_Fragment();
    this._html = "";
  }

  get innerHTML()
  {
    return this._html;
  }

  set innerHTML(html)
  {
    this._html = String(html || "");
    this.content = Parse_Html_To_Fragment(this._html);
  }
}

function Create_Class_List()
{
  const classes = new Set();
  const list =
  {
    add: (name) => { classes.add(name); },
    remove: (name) => { classes.delete(name); },
    contains: (name) => classes.has(name),
    toggle: (name, force) =>
    {
      let next_state = false;
      if (force === true)
      {
        classes.add(name);
        next_state = true;
      }
      else if (force === false)
      {
        classes.delete(name);
        next_state = false;
      }
      else if (classes.has(name))
      {
        classes.delete(name);
        next_state = false;
      }
      else
      {
        classes.add(name);
        next_state = true;
      }

      return next_state;
    }
  };

  return list;
}

function Matches_Selector(node, selector)
{
  let matched = false;
  if (node && node.tagName && !node.tagName.startsWith("#"))
  {
    const attr_eq = selector.match(/^\[([a-zA-Z0-9_-]+)=['"]?([^'"\]]+)['"]?\]$/);
    const attr_has = selector.match(/^\[([a-zA-Z0-9_-]+)\]$/);

    if (attr_eq)
    {
      matched = node.getAttribute(attr_eq[1]) === attr_eq[2];
    }
    else if (attr_has)
    {
      matched = node.hasAttribute(attr_has[1]);
    }
    else if (selector.startsWith("."))
    {
      matched = node.classList.contains(selector.slice(1));
    }
    else
    {
      matched = node.tagName.toLowerCase() === selector.toLowerCase();
    }
  }

  return matched;
}

function Collect_Matches(root, selector, out)
{
  for (const child of root.children)
  {
    if (Matches_Selector(child, selector))
    {
      out.push(child);
    }
    if (child.children && child.children.length > 0)
    {
      Collect_Matches(child, selector, out);
    }
  }
}

function Parse_Attrs(attr_str, elem)
{
  const attr_re = /([a-zA-Z0-9_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match = attr_re.exec(attr_str);
  while (match !== null)
  {
    const key = match[1];
    const val = match[2] ?? match[3] ?? match[4] ?? "";
    elem.setAttribute(key, val);
    match = attr_re.exec(attr_str);
  }
}

function Parse_Html_To_Fragment(html)
{
  const root = new Mock_Fragment();
  const stack = [root];
  const token_re = /(<\/?[a-zA-Z0-9-]+(?:\s+[^>]*)?\/?>)|([^<]+)/g;
  let match = token_re.exec(html);

  while (match !== null)
  {
    const tag_token = match[1];
    const text_token = match[2];

    if (tag_token)
    {
      if (tag_token.startsWith("</"))
      {
        if (stack.length > 1)
        {
          stack.pop();
        }
      }
      else
      {
        const self_closing = tag_token.endsWith("/>");
        const inner = tag_token.slice(1, self_closing ? -2 : -1).trim();
        const space_idx = inner.search(/\s/);
        const tag_name = (space_idx === -1 ? inner : inner.slice(0, space_idx)).toLowerCase();
        const attr_str = space_idx === -1 ? "" : inner.slice(space_idx + 1);

        const elem = new Mock_Element(tag_name);
        Parse_Attrs(attr_str, elem);
        stack[stack.length - 1].appendChild(elem);

        if (!self_closing && !VOID_TAGS.has(tag_name))
        {
          stack.push(elem);
        }
      }
    }
    else if (text_token && text_token.trim().length > 0)
    {
      const text_node = new Mock_Element("#text");
      text_node._text = text_token;
      stack[stack.length - 1].appendChild(text_node);
    }

    match = token_re.exec(html);
  }

  return root;
}

globalThis.HTMLElement = Mock_Element;

globalThis.customElements =
{
  get: (tag) => registered_elements.get(tag),
  define: (tag, cls) => { registered_elements.set(tag, cls); }
};

globalThis.document =
{
  querySelectorAll: () => [],
  createElementNS: (_ns, tag) => new Mock_Element(tag),
  createElement: (tag) =>
  {
    let elem = null;
    if (tag === "template")
    {
      elem = new Mock_Template();
    }
    else
    {
      const Cls = registered_elements.get(tag);
      elem = Cls ? new Cls() : new Mock_Element(tag);
    }

    return elem;
  }
};

export { Mock_Element };
