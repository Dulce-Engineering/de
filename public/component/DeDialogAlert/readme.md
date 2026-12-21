# `<de-dialog-alert>` (`DeDialogAlert`)

A lightweight modal alert dialog Web Component built on the native HTML `<dialog>` element. Supports static slotted content or dynamic runtime messages with a customizable OK button.

## Usage

### Import

```javascript
import "/component/DeDialogAlert/index.js";
```

### HTML

```html
<de-dialog-alert id="alert_dlg" label-ok="Got it">
  <h2 slot="header">Notice</h2>
  <p slot="body">Your changes have been saved.</p>
</de-dialog-alert>
```

### JavaScript

```javascript
// Display slotted body content
alert_dlg.Show();

// Or override the body text dynamically
alert_dlg.Alert("Unable to connect to the server.");
```

## Slots

| Slot | Description |
| :--- | :--- |
| `header` | Optional content projected into the dialog `<header>`. |
| `body` | Optional content projected into the dialog `<main cid="main_elem">`. |

## Attributes

| Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `label-ok` | `string` | `"OK"` | Custom text label for the OK button. |

## Rendered DOM Structure

```html
<de-dialog-alert>
  <dialog cid="dlg">
    <header>
      <!-- slot="header" -->
    </header>
    <main cid="main_elem">
      <!-- slot="body" -->
    </main>
    <footer>
      <button cid="ok_btn">OK</button>
    </footer>
  </dialog>
</de-dialog-alert>
```

## Properties

| Property | Type | Description |
| :--- | :--- | :--- |
| `dlg` | `HTMLDialogElement` | Native `<dialog>` element (`cid="dlg"`). |
| `main_elem` | `HTMLElement` | Body `<main>` element whose `innerText` is updated by `Alert(msg)` (`cid="main_elem"`). |
| `ok_btn` | `HTMLButtonElement` | Action button that closes the dialog on click (`cid="ok_btn"`). |

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Show()` | — | `void` | Opens the modal dialog using its slotted body content (alias for `Alert()`). |
| `Alert(msg)` | `msg?: string` | `void` | Opens the modal dialog. When `msg` is truthy, sets `this.main_elem.innerText = msg` before calling `this.dlg.showModal()`. |
| `On_Click_OK_Btn()` | — | `void` | Click handler for `ok_btn`; closes `this.dlg`. |
| `Render()` | — | `void` | Projects slots via `Utils.toDocument()`, binds `cid` shortcuts, applies `label-ok`, and attaches the click listener. |
| `connectedCallback()` | — | `void` | Lifecycle hook that calls `Render()`. |
