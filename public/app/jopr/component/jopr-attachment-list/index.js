import Utils from "../../../../lib/Utils.js";

/**
 * Attachment item record rendered inside `<jopr-attachment-list>`.
 * @typedef {Object} AttachmentItem
 * @property {number|string} [id] - Unique identifier for the attachment.
 * @property {string} [filename] - Display filename for the attachment.
 * @property {number} [size] - File size in bytes.
 * @property {File|Blob|Object} [file] - Underlying File/Blob object (may provide `name` and `size`).
 */

/**
 * JOPRAttachmentList is an event-driven custom Web Component that renders a list
 * of file attachments with Open, Download, and Delete actions.
 * It automatically hides itself when no attachments are present.
 *
 * @customElement jopr-attachment-list
 * @property {AttachmentItem[]} value - Current list of attachments.
 * @property {HTMLElement} list_elem - Internal `<de-input-list>` container bound via `cid`.
 * @fires CustomEvent#open - Dispatched (bubbling) with `{ attachment }` when Open is clicked.
 * @fires CustomEvent#download - Dispatched (bubbling) with `{ attachment }` when Download is clicked.
 * @fires CustomEvent#delete - Dispatched (bubbling) with `{ attachment }` when Delete is clicked.
 */
class JOPRAttachmentList extends HTMLElement
{
  static tname = "jopr-attachment-list";

  constructor()
  {
    super();
    Utils.Bind(this, "On_");

    this.rendered = false;
    this.pending_value = undefined;
  }

  connectedCallback()
  {
    this.Render();
  }

  // properties ===============================================================

  /**
   * Sets the list of attachments to display and updates component visibility.
   *
   * @param {AttachmentItem[]|null|undefined} attachments - Attachments to display.
   */
  set value(attachments)
  {
    if (this.rendered)
    {
      this.list_elem.value = attachments || [];
      this.Update_Visibility(attachments);
    }
    else
    {
      this.pending_value = attachments;
    }
  }

  /**
   * Gets the current list of attachments.
   *
   * @returns {AttachmentItem[]} Current attachment records.
   */
  get value()
  {
    return this.rendered ? this.list_elem.value : (this.pending_value || []);
  }

  // methods ==================================================================

  /**
   * Formats an attachment's display label with its filename and rounded KB size.
   *
   * @param {AttachmentItem|null|undefined} attachment - Attachment record.
   * @returns {string} Formatted label string.
   */
  static Format_Label(attachment)
  {
    const name = attachment?.filename || attachment?.file?.name || "Unnamed file";
    const size = attachment?.size || attachment?.file?.size || 0;
    const size_text = size ? ` (${Math.round(size / 1024)} KB)` : "";
    return name + size_text;
  }

  /**
   * Adds a single attachment to the list and updates visibility.
   *
   * @param {AttachmentItem} attachment - Attachment record to add.
   */
  Add(attachment)
  {
    if (!this.rendered) return;
    this.list_elem.Add(attachment);
    this.Update_Visibility(this.list_elem.value);
  }

  /**
   * Removes an attachment by ID from the list and updates visibility.
   *
   * @param {number|string} attachment_id - ID of the attachment to remove.
   */
  Remove(attachment_id)
  {
    if (!this.rendered) return;
    this.list_elem.Remove(attachment_id);
    this.Update_Visibility(this.list_elem.value);
  }

  /**
   * Updates element visibility based on whether any attachments are present.
   *
   * @param {AttachmentItem[]|null|undefined} attachments - Current attachment array.
   */
  Update_Visibility(attachments)
  {
    const has_items = Array.isArray(attachments) && attachments.length > 0;
    this.style.display = has_items ? null : "none";
  }

  // events ===================================================================

  /**
   * Handles the internal `de-input-list` render event for each attachment row.
   *
   * @param {CustomEvent} event - Render event containing `{ obj, item_elem }`.
   */
  On_Render_Item(event)
  {
    const item_elem = event.detail.item_elem;
    const attachment = event.detail.obj || item_elem.item_obj;

    item_elem.name_elem.textContent = JOPRAttachmentList.Format_Label(attachment);

    item_elem.open_btn.attachment = attachment;
    item_elem.download_btn.attachment = attachment;
    item_elem.del_btn.attachment = attachment;

    item_elem.open_btn.addEventListener("click", this.On_Click_Open);
    item_elem.download_btn.addEventListener("click", this.On_Click_Download);
    item_elem.del_btn.addEventListener("click", this.On_Click_Delete);
  }

  /**
   * Dispatches a bubbling `open` event for the clicked attachment.
   *
   * @param {MouseEvent} event - Button click event.
   */
  On_Click_Open(event)
  {
    const attachment = event.currentTarget?.attachment || event.target?.attachment;
    this.dispatchEvent(new CustomEvent("open", { detail: { attachment }, bubbles: true }));
  }

  /**
   * Dispatches a bubbling `download` event for the clicked attachment.
   *
   * @param {MouseEvent} event - Button click event.
   */
  On_Click_Download(event)
  {
    const attachment = event.currentTarget?.attachment || event.target?.attachment;
    this.dispatchEvent(new CustomEvent("download", { detail: { attachment }, bubbles: true }));
  }

  /**
   * Dispatches a bubbling `delete` event for the clicked attachment.
   *
   * @param {MouseEvent} event - Button click event.
   */
  On_Click_Delete(event)
  {
    const attachment = event.currentTarget?.attachment || event.target?.attachment;
    this.dispatchEvent(new CustomEvent("delete", { detail: { attachment }, bubbles: true }));
  }

  // rendering ================================================================

  /**
   * Returns the component's inline HTML template string.
   *
   * @returns {string} HTML markup for the component.
   */
  Layout_HTML()
  {
    return `
      <de-input-list cid="list_elem">
        <h3 slot="header">Attachments</h3>
        <div slot="item">
          <span cid="name_elem" class="xlink"></span>
          <button cid="del_btn" type="button" class="img-sml">
            <img src="./image/delete.svg" title="Delete Attachment">
          </button>
          <button cid="download_btn" type="button" class="img-sml">
            <img src="./image/download.svg" title="Download Attachment">
          </button>
          <button cid="open_btn" type="button" class="img-sml">
            <img src="./image/open_in_new.svg" title="Open Attachment">
          </button>
        </div>
      </de-input-list>
    `;
  }

  /**
   * Renders the component template synchronously, binds `cid` shortcuts, and attaches listeners.
   */
  Render()
  {
    const html = this.Layout_HTML();
    this.innerHTML = html;
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.list_elem.addEventListener("render", this.On_Render_Item);

    this.rendered = true;
    if (this.pending_value !== undefined)
    {
      const pending = this.pending_value;
      this.pending_value = undefined;
      this.value = pending;
    }
    else
    {
      this.Update_Visibility([]);
    }
  }
}

Utils.Register_Element(JOPRAttachmentList);
export default JOPRAttachmentList;
