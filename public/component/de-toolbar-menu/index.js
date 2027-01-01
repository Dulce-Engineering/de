/**
 * @file index.js — `DeToolbarMenu` (`<de-toolbar-menu>`) and `DeToolbarBtn`
 * (`<de-toolbar-btn>`) global reusable Web Components for rendering configurable
 * action toolbars and compact popover dropdown menus.
 *
 * @module component/de-toolbar-menu
 */

import Utils from "../../lib/Utils.js";

/**
 * Default base path for built-in toolbar SVG icons.
 *
 * @type {string}
 */
export const DEFAULT_IMG_BASE = "/component/de-toolbar-menu/image";

/**
 * Built-in toolbar action definitions mapping action IDs (`show-<id>`, `label-<id>`)
 * to their bundled SVG filenames.
 *
 * @type {Array<{id: string, img: string}>}
 */
export const BUILTIN_ACTIONS =
[
  { id: "list",      img: "list.svg" },
  { id: "status",    img: "note-add.svg" },
  { id: "download",  img: "download.svg" },
  { id: "upload",    img: "upload.svg" },
  { id: "ai",        img: "robot.svg" },
  { id: "attach",    img: "attach.svg" },
  { id: "gencv",     img: "guide.svg" },
  { id: "genletter", img: "mail.svg" },
  { id: "filter",    img: "filter-1.svg" },
  { id: "sort",      img: "sort.svg" },
  { id: "remove",    img: "remove.svg" },
  { id: "view",      img: "zoom.svg" },
  { id: "edit",      img: "edit.svg" },
  { id: "copy",      img: "copy.svg" },
  { id: "add",       img: "add.svg" },
  { id: "delete",    img: "delete.svg" }
];

/**
 * `DeToolbarMenu` is a reusable action toolbar and popover menu Web Component.
 * It renders configurable built-in icon action buttons (controlled via `show-<id>`
 * and optional `label-<id>` attributes) alongside any custom `<de-toolbar-btn>`,
 * `<de-btn-check>`, or slotted child elements, either inline or inside a native
 * HTML Popover `<dialog popover>` when the `compact` attribute is present.
 *
 * Clicking any built-in action button or `<de-toolbar-btn>` closes the popover
 * (if in `compact` mode) and dispatches a bubbling `CustomEvent` named after the
 * action ID (e.g., `"add"`, `"edit"`, `"delete"`) with `event.detail` set to
 * `this.event_data`. Toggling a child `<de-btn-check>` keeps the popover open
 * and dispatches `change` plus any optional `event-id` event carrying
 * `{ checked, value, data: this.event_data }`.
 *
 * @customElement de-toolbar-menu
 * @extends HTMLElement
 * @attribute {boolean} [compact] - When present, renders a menu trigger button and places unpinned actions inside a `<dialog popover>`. Child elements with `pin` (and built-in actions with `pin-<id>`) stay visible on the toolbar bar before the menu button.
 * @attribute {string} [img-base="/component/de-toolbar-menu/image"] - Base URL path used to resolve built-in SVG icon files.
 * @attribute {boolean} [show-list] - Renders the `list` action button.
 * @attribute {boolean} [pin-*] - Keeps the matching built-in action button pinned on the toolbar bar even in `compact` mode (e.g., `pin-add`, `pin-edit`).
 * @attribute {boolean} [show-status] - Renders the `status` action button.
 * @attribute {boolean} [show-download] - Renders the `download` action button.
 * @attribute {boolean} [show-upload] - Renders the `upload` action button.
 * @attribute {boolean} [show-ai] - Renders the `ai` action button.
 * @attribute {boolean} [show-attach] - Renders the `attach` action button.
 * @attribute {boolean} [show-gencv] - Renders the `gencv` action button.
 * @attribute {boolean} [show-genletter] - Renders the `genletter` action button.
 * @attribute {boolean} [show-filter] - Renders the `filter` action button.
 * @attribute {boolean} [show-sort] - Renders the `sort` action button.
 * @attribute {boolean} [show-remove] - Renders the `remove` action button.
 * @attribute {boolean} [show-view] - Renders the `view` action button.
 * @attribute {boolean} [show-edit] - Renders the `edit` action button.
 * @attribute {boolean} [show-copy] - Renders the `copy` action button.
 * @attribute {boolean} [show-add] - Renders the `add` action button.
 * @attribute {boolean} [show-delete] - Renders the `delete` action button.
 * @attribute {string} [label-*] - Optional visible text label and tooltip for any matching `show-<id>` button (e.g., `label-edit="Edit Item"`).
 * @property {string|null} singular_title - Optional singular entity name appended by `Render_Title`.
 * @property {string|null} plural_title - Optional plural entity name appended by `Render_Title`.
 * @property {*} event_data - Arbitrary payload delivered via `event.detail` when an action button is clicked.
 * @property {boolean} rendered - Whether `Render()` has already completed for this element instance.
 * @property {HTMLButtonElement} [menu_btn] - Compact mode trigger button (`cid="menu_btn"`).
 * @property {HTMLDialogElement} [menu_elem] - Compact mode popover `<dialog>` container (`cid="menu_elem"`).
 * @property {HTMLElement} [menu_header_elem] - Compact mode `<header>` holding optional `slot="header"` content and `close_btn`.
 * @property {HTMLButtonElement} [close_btn] - Compact mode close button (`cid="close_btn"`).
 * @fires CustomEvent#<action-id> - Dispatched (bubbling, composed) when a built-in button is clicked; `event.detail` is `this.event_data`.
 *
 * @example
 * <link rel="stylesheet" href="/component/de-toolbar-menu/style.css">
 * <de-toolbar-menu id="item_menu" show-edit label-edit="Edit" show-delete label-delete="Delete"></de-toolbar-menu>
 *
 * @example
 * item_menu.event_data = { id: 42 };
 * item_menu.addEventListener("edit", (e) => console.log("Edit:", e.detail));
 */
class DeToolbarMenu extends HTMLElement
{
  /**
   * Custom element tag name registered via `Utils.Register_Element`.
   *
   * @type {string}
   */
  static tname = "de-toolbar-menu";

  singular_title = null;
  plural_title = null;
  event_data = null;
  rendered = false;

  /**
   * Initializes the `DeToolbarMenu` instance and binds `On_*` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   * Renders the toolbar once per element lifecycle.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    if (!this.rendered)
    {
      this.Render();
    }
  }

  // methods ==================================================================

  /**
   * Resolves a full icon URL for a built-in SVG filename using the optional
   * `img-base` attribute or `DEFAULT_IMG_BASE`.
   *
   * @param {string} filename - SVG filename (e.g. `"edit.svg"`).
   * @returns {string} Resolved URL string for the icon image.
   */
  Get_Img_Url(filename)
  {
    let base = DEFAULT_IMG_BASE;
    if (typeof this.getAttribute === "function")
    {
      const custom_base = this.getAttribute("img-base");
      if (custom_base)
      {
        base = custom_base.replace(/\/+$/, "");
      }
    }
    const res = `${base}/${filename}`;
    return res;
  }

  /**
   * Opens the popover menu when operating in `compact` mode.
   *
   * @returns {void}
   */
  Open()
  {
    if (this.menu_elem && typeof this.menu_elem.showPopover === "function")
    {
      this.menu_elem.showPopover();
    }
  }

  /**
   * Closes the popover menu when operating in `compact` mode.
   *
   * @returns {void}
   */
  Close()
  {
    if (this.menu_elem && typeof this.menu_elem.hidePopover === "function")
    {
      this.menu_elem.hidePopover();
    }
  }

  /**
   * Combines a base action verb with the configured `singular_title` or
   * `plural_title` when available.
   *
   * @param {string} title - Base action label (e.g. `"Edit"`, `"List"`).
   * @param {"singular"|"plural"} title_type - Which entity title form to append.
   * @returns {string} Formatted title string.
   */
  Render_Title(title, title_type)
  {
    let res = title;

    if (title_type === "singular" && this.singular_title)
    {
      res += " " + this.singular_title;
    }
    else if (title_type === "plural" && this.plural_title)
    {
      res += " " + this.plural_title;
    }

    return res;
  }

  // events ===================================================================

  /**
   * Handles clicks on built-in action buttons (or direct invocation with an action name).
   * Closes any open compact popover and dispatches a bubbling `CustomEvent` named
   * after the action with `this.event_data` as `event.detail`.
   *
   * @param {MouseEvent|string} event_or_name - Click event from a button carrying `data-action`, or an action name string.
   * @returns {void}
   */
  On_Click_Btn(event_or_name)
  {
    let event_name = null;
    if (typeof event_or_name === "string")
    {
      event_name = event_or_name;
    }
    else if (event_or_name?.currentTarget?.getAttribute)
    {
      event_name = event_or_name.currentTarget.getAttribute("data-action");
    }
    else if (event_or_name?.target?.getAttribute)
    {
      event_name = event_or_name.target.getAttribute("data-action");
    }

    this.Close();
    if (event_name)
    {
      this.dispatchEvent(new CustomEvent(event_name, {
        detail: this.event_data,
        bubbles: true,
        composed: true
      }));
    }
  }

  // rendering ================================================================

  /**
   * Renders a single built-in action button into `dst_elem` when the host
   * carries the corresponding `show-<id>` or `pin-<id>` attribute.
   *
   * @param {string} id - Built-in action identifier (e.g. `"edit"`, `"delete"`).
   * @param {string} img_src - Image URL for the button icon.
   * @param {HTMLElement} dst_elem - Destination container element.
   * @param {Node|null} [before_elem=null] - Optional reference child to insert before.
   * @returns {HTMLButtonElement|null} The appended button element, or `null` when hidden.
   */
  Render_Btn(id, img_src, dst_elem, before_elem = null)
  {
    let res = null;
    const is_pinned = this.hasAttribute("pin-" + id);
    const show = this.hasAttribute("show-" + id) || is_pinned;
    if (show)
    {
      const has_label = this.hasAttribute("label-" + id);
      const label = has_label ? (this.getAttribute("label-" + id) || "") : "";
      const title_attr = has_label ? ` title="${label}"` : "";
      const pin_attr = is_pinned ? ` data-pinned=""` : "";
      const show_label_attr = this.hasAttribute("show-label-" + id) ? ` show-label=""` : "";
      const alt_text = has_label ? "" : id;

      const html = `
        <button cid="${id}_btn" data-action="${id}" class="img" type="button"${title_attr}${pin_attr}${show_label_attr}>
          <img src="${img_src}" alt="${alt_text}">
          <span class="label">${label}</span>
        </button>
      `;
      const btn_elem = Utils.To_Element(html);
      btn_elem.addEventListener("click", this.On_Click_Btn);

      if (before_elem && typeof dst_elem.insertBefore === "function")
      {
        dst_elem.insertBefore(btn_elem, before_elem);
      }
      else
      {
        dst_elem.append(btn_elem);
      }
      res = btn_elem;
    }
    return res;
  }

  /**
   * Builds and renders the compact popover scaffold (trigger button + `<dialog popover>`)
   * or returns the host element directly for inline rendering, keeping pinned items
   * (`pin` on child elements or `pin-<id>` on built-in actions) on the outer toolbar bar
   * before `menu_btn`, then binds `cid` shortcuts.
   *
   * @returns {void}
   */
  Render()
  {
    let dst_elem = this;
    let menu_btn_ref = null;
    let overflow_count = 0;

    const render_compact = this.hasAttribute("compact");
    if (render_compact)
    {
      const menu_id = "menu_" + crypto.randomUUID();
      const menu_img = this.Get_Img_Url("menu.svg");
      const close_img = this.Get_Img_Url("close.svg");

      const dlg_html = `
        <button cid="menu_btn" type="button" popovertarget="${menu_id}" title="Menu" class="img">
          <img src="${menu_img}" alt="Menu">
        </button>
        <dialog popover cid="menu_elem" id="${menu_id}">
          <main cid="menu_main_elem" id="${menu_id}_main">
            <header cid="menu_header_elem" class="menu-header">
              <button cid="close_btn" type="button" popovertarget="${menu_id}" popovertargetaction="hide" class="img" title="Close Menu">
                <img src="${close_img}" alt="Close Menu">
              </button>
            </header>
          </main>
        </dialog>
      `;
      const dlg_frag = Utils.To_Document(dlg_html);
      menu_btn_ref = dlg_frag.querySelector('[cid="menu_btn"]');
      const main_elem = dlg_frag.querySelector("#" + menu_id + "_main");
      const header_elem = dlg_frag.querySelector('[cid="menu_header_elem"]');
      const close_btn_ref = dlg_frag.querySelector('[cid="close_btn"]');
      if (main_elem)
      {
        dst_elem = main_elem;
        if (this.childNodes && this.childNodes.length > 0)
        {
          const header_nodes = [];
          const unpinned_nodes = [];
          for (const node of Array.from(this.childNodes))
          {
            const is_pinned = typeof node.hasAttribute === "function" && node.hasAttribute("pin");
            const is_header = typeof node.getAttribute === "function" && node.getAttribute("slot") === "header";
            if (is_header)
            {
              header_nodes.push(node);
            }
            else if (!is_pinned)
            {
              unpinned_nodes.push(node);
              if (node.nodeType === 1 || node.tagName)
              {
                overflow_count += 1;
              }
            }
          }
          if (header_elem && header_nodes.length > 0)
          {
            for (const hnode of header_nodes)
            {
              if (close_btn_ref && typeof header_elem.insertBefore === "function")
              {
                header_elem.insertBefore(hnode, close_btn_ref);
              }
              else
              {
                header_elem.append(hnode);
              }
            }
          }
          if (unpinned_nodes.length > 0)
          {
            dst_elem.append(...unpinned_nodes);
          }
        }
      }
      this.append(dlg_frag);
    }

    for (const action of BUILTIN_ACTIONS)
    {
      const is_pinned = render_compact && this.hasAttribute("pin-" + action.id);
      const target = is_pinned ? this : dst_elem;
      const before = is_pinned ? menu_btn_ref : null;
      const rendered_btn = this.Render_Btn(action.id, this.Get_Img_Url(action.img), target, before);
      if (render_compact && rendered_btn && !is_pinned)
      {
        overflow_count += 1;
      }
    }

    Utils.Set_Id_Shortcuts(this, this, "cid");
    if (render_compact && this.menu_btn && overflow_count === 0)
    {
      this.menu_btn.hidden = true;
    }
    this.rendered = true;
  }
}

Utils.Register_Element(DeToolbarMenu);
export default DeToolbarMenu;

/**
 * `DeToolbarBtn` is a companion custom button Web Component for defining custom
 * action items inside a `<de-toolbar-menu>` (both inline and `compact` popover modes).
 *
 * Clicking the button closes any enclosing `<de-toolbar-menu>` popover and dispatches
 * a bubbling `CustomEvent` whose type is the `event-id` attribute value and whose
 * `detail` inherits the parent menu's `event_data` (or `null` if standalone).
 *
 * @customElement de-toolbar-btn
 * @extends HTMLElement
 * @attribute {string} event-id - CustomEvent name dispatched on click and prefix for the button's `cid` shortcut (`<event-id>_btn`).
 * @attribute {string} [btn-label] - Visible label text and tooltip `title`.
 * @attribute {string} [btn-img] - Optional URL for the button's icon `<img>`.
 * @attribute {boolean} [pin] - When inside `<de-toolbar-menu compact>`, keeps this button visible on the outer toolbar bar (icon-only by default when `btn-img` is set).
 * @attribute {boolean} [show-label] - When pinned with `btn-img`, displays `btn-label` next to the icon on the outer toolbar bar.
 * @fires CustomEvent#<event-id> - Dispatched (bubbling, composed) on click; `event.detail` is the enclosing menu's `event_data` or `null`.
 *
 * @example
 * <de-toolbar-menu compact>
 *   <de-toolbar-btn event-id="export" btn-label="Export CSV" btn-img="/component/de-toolbar-menu/image/download.svg"></de-toolbar-btn>
 * </de-toolbar-menu>
 */
export class DeToolbarBtn extends HTMLElement
{
  /**
   * Custom element tag name registered via `Utils.Register_Element`.
   *
   * @type {string}
   */
  static tname = "de-toolbar-btn";

  /**
   * Initializes the `DeToolbarBtn` instance and binds `On_*` event handlers.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
  }

  /**
   * Lifecycle callback invoked when the element is connected to the DOM.
   *
   * @returns {void}
   */
  connectedCallback()
  {
    this.Render();
  }

  // events ===================================================================

  /**
   * Handles clicks on the inner button, closes any enclosing `<de-toolbar-menu>`
   * popover, and dispatches a bubbling `CustomEvent` for `event-id`.
   *
   * @returns {void}
   */
  On_Click_Btn()
  {
    const event_id = this.getAttribute("event-id");
    const parent_menu = typeof this.closest === "function"
      ? this.closest("de-toolbar-menu")
      : null;
    const detail = parent_menu ? parent_menu.event_data : null;

    if (parent_menu && typeof parent_menu.Close === "function")
    {
      parent_menu.Close();
    }

    if (event_id)
    {
      this.dispatchEvent(new CustomEvent(event_id, {
        detail,
        bubbles: true,
        composed: true
      }));
    }
  }

  // rendering ================================================================

  /**
   * Renders the inner `<button>` with optional `<img>` and `<span class="label">`,
   * binds its `cid` shortcut, and attaches the click listener.
   *
   * @returns {void}
   */
  Render()
  {
    const event_id = this.getAttribute("event-id") || "action";
    const btn_img = this.getAttribute("btn-img") || "";
    const btn_label = this.getAttribute("btn-label") || "";
    const title_attr = btn_label ? ` title="${btn_label}"` : "";
    const img_html = btn_img
      ? `<img src="${btn_img}" alt="${btn_label ? "" : event_id}">`
      : "";

    const html = `
      <button cid="${event_id}_btn" class="img" type="button"${title_attr}>
        ${img_html}
        <span class="label">${btn_label}</span>
      </button>
    `;
    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    const btn_elem = this[event_id + "_btn"];
    if (btn_elem)
    {
      btn_elem.addEventListener("click", this.On_Click_Btn);
    }
  }
}

Utils.Register_Element(DeToolbarBtn);
