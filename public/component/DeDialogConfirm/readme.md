# `<de-dialog-confirm>` (`DeDialogConfirm`)

An asynchronous modal confirmation dialog Web Component built on the native HTML `<dialog>` element. Calling `Confirm()` opens the dialog and returns a `Promise<boolean>` that resolves to `true` on OK or `false` on Cancel.

## Usage

### Import

```javascript
import "/component/DeDialogConfirm/index.js";
```

### HTML

```html
<de-dialog-confirm id="confirm_dlg" label-ok="Delete" label-cancel="Keep">
  <h2 slot="header">Delete Item</h2>
  <p slot="body">Are you sure you want to delete this item?</p>
</de-dialog-confirm>
```

### JavaScript

```javascript
const confirmed = await confirm_dlg.Confirm("Delete this record permanently?");
if (confirmed)
{
  // User clicked OK
}
```

## Slots

| Slot | Description |
| :--- | :--- |
| `header` | Optional content projected into the dialog `<header>`. |
| `body` | Optional content projected into the dialog `<main cid="main_elem">`. |
| `footer` | Optional extra footer content rendered before the action buttons. |
| `label-ok` | Slot placeholder inside `ok_btn` (note: `Render()` sets `ok_btn.textContent` from the `label-ok` attribute or `"OK"`). |
| `label-cancel` | Slot placeholder inside `cancel_btn` (note: `Render()` sets `cancel_btn.textContent` from the `label-cancel` attribute or `"Cancel"`). |

## Attributes

| Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `label-ok` | `string` | `"OK"` | Custom text label for the confirmation button. |
| `label-cancel` | `string` | `"Cancel"` | Custom text label for the cancellation button. |

## Rendered DOM Structure

```html
<de-dialog-confirm>
  <dialog cid="dlg">
    <header>
      <!-- slot="header" -->
    </header>
    <main cid="main_elem">
      <!-- slot="body" -->
    </main>
    <footer>
      <!-- slot="footer" -->
      <button cid="ok_btn">OK</button>
      <button cid="cancel_btn">Cancel</button>
    </footer>
  </dialog>
</de-dialog-confirm>
```

## Properties

| Property | Type | Description |
| :--- | :--- | :--- |
| `dlg` | `HTMLDialogElement` | Native `<dialog>` element (`cid="dlg"`). |
| `main_elem` | `HTMLElement` | Body `<main>` element updated by `Confirm(msg)` (`cid="main_elem"`). |
| `ok_btn` | `HTMLButtonElement` | Confirm button resolving the promise with `true` (`cid="ok_btn"`). |
| `cancel_btn` | `HTMLButtonElement` | Cancel button resolving the promise with `false` (`cid="cancel_btn"`). |
| `resolve` | `Function \| undefined` | Resolver for the active `Confirm()` promise. |
| `reject` | `Function \| undefined` | Rejecter for the active `Confirm()` promise. |

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Confirm(msg)` | `msg?: string` | `Promise<boolean>` | Sets `main_elem.innerText` if `msg` is truthy, opens `dlg.showModal()`, and returns a promise resolving to `true` (OK) or `false` (Cancel). |
| `Has_Text(inputString)` | `inputString: string` | `boolean` | Checks whether `inputString` contains at least one printable ASCII or emoji character. |
| `On_Click_OK_Btn()` | — | `void` | Closes `this.dlg` and calls `this.resolve(true)`. |
| `On_Click_Cancel_Btn()` | — | `void` | Closes `this.dlg` and calls `this.resolve(false)`. |
| `Render()` | — | `void` | Projects slots via `Utils.toDocument()`, binds `cid` shortcuts, applies `label-ok` and `label-cancel`, and attaches button listeners. |
| `connectedCallback()` | — | `void` | Lifecycle hook that calls `Render()`. |
