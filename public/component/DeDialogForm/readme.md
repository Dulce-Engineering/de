# `<de-dialog-form>` (`DeDialogForm`)

A modal form dialog Web Component built on `<dialog>` and `<form method="dialog">`. Automatically maps object properties to and from slotted form inputs by matching each element's `name` attribute via `Utils.From_Obj_To_Elements()` and `Utils.From_Elements_To_Obj()`.

## Usage

### Import

```javascript
import "/component/DeDialogForm/index.js";
```

### HTML

```html
<de-dialog-form id="person_dlg" label-ok="Save" label-cancel="Close">
  <h1 slot="header">Person Details</h1>

  <label slot="fields">
    Fullname
    <input name="name" type="text">
  </label>

  <label slot="fields">
    Birthday
    <input name="birthday" type="date">
  </label>

  <label slot="fields">
    Height (cm)
    <input name="height" type="number">
  </label>
</de-dialog-form>
```

### JavaScript (Async Mode)

```javascript
const field_data =
{
  name: "Roger Ramjet",
  birthday: new Date(1971, 10, 13),
  height: 180
};

const result = await person_dlg.Show_Async(field_data);
if (result)
{
  console.log(result);
}
```

### JavaScript (Event Mode)

```javascript
person_dlg.addEventListener("ok", () =>
{
  console.log(person_dlg.value);
});

person_dlg.Show_Modal({ name: "Roger Ramjet" });
```

## Slots

| Slot | Description |
| :--- | :--- |
| `header` | Optional dialog header content rendered inside `<form><header>`. |
| `fields` | Form controls (inputs, textareas, selects, custom fields with `name` attributes) rendered inside `<main cid="main_elem">`. |
| `footer` | Optional extra footer content rendered before the action buttons. |

## Attributes

| Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `label-ok` | `string` | `"OK"` | Custom text label for the OK (`type="submit"`) button. |
| `label-cancel` | `string` | `"Cancel"` | Custom text label for the Cancel (`type="submit"`) button. |
| `label-clr` | `string` | `"Clear"` | Custom text label for the Clear (`type="reset"`) button. |
| `hide-clr` | `boolean` | `false` | When present, sets `clr_btn.hidden = true`. |
| `hide-cancel` | `boolean` | `false` | When present, sets `cancel_btn.hidden = true`. |

## Rendered DOM Structure

```html
<de-dialog-form>
  <dialog cid="dlg">
    <form method="dialog">
      <header>
        <!-- slot="header" -->
      </header>
      <main cid="main_elem">
        <!-- slot="fields" -->
      </main>
      <footer>
        <!-- slot="footer" -->
        <button cid="ok_btn" type="submit"><span class="text">OK</span></button>
        <button cid="clr_btn" type="reset"><span class="text">Clear</span></button>
        <button cid="cancel_btn" type="submit"><span class="text">Cancel</span></button>
      </footer>
    </form>
  </dialog>
</de-dialog-form>
```

## Properties

| Property | Type | Description |
| :--- | :--- | :--- |
| `value` | `Object \| null` | Getter collects named element values from `main_elem` into `this.obj`; setter populates named elements in `main_elem` from `obj`. |
| `obj` | `Object \| null` | Backing object passed into `set value(obj)`. |
| `dlg` | `HTMLDialogElement` | Native `<dialog>` element (`cid="dlg"`). |
| `main_elem` | `HTMLElement` | Form body `<main>` container (`cid="main_elem"`). |
| `ok_btn` | `HTMLButtonElement` | Submit/OK button (`cid="ok_btn"`). |
| `clr_btn` | `HTMLButtonElement` | Reset/Clear button (`cid="clr_btn"`). |
| `cancel_btn` | `HTMLButtonElement` | Cancel button (`cid="cancel_btn"`). |

## Events

| Event | Detail | Description |
| :--- | :--- | :--- |
| `ok` | None (`Event`) | Dispatched when `ok_btn` is clicked while opened in non-async mode (`Show_Modal()`, where `this.resolve` is `null`). |

## Methods

| Method | Parameters | Returns | Description |
| :--- | :--- | :--- | :--- |
| `Show_Async(value)` | `value?: Object \| null` | `Promise<Object \| null>` | Adds `"hydrated"`, populates fields from `value`, opens `dlg.showModal()`, and resolves to `this.value` on OK or `null` on Cancel. |
| `Show_Modal(value)` | `value?: Object \| null` | `void` | Adds `"hydrated"`, clears async resolvers, populates fields from `value`, and opens `dlg.showModal()` in event-driven mode. |
| `Close()` | — | `void` | Closes `this.dlg` and removes the `"hydrated"` class. |
| `HTML_Form()` | — | `string` | Returns the inner `<form method="dialog">` HTML template string. |
| `On_Click_OK_Btn()` | — | `void` | Resolves the active `Show_Async()` promise with `this.value`, or dispatches `"ok"` in modal mode. |
| `On_Click_Cancel_Btn()` | — | `void` | Resolves any active `Show_Async()` promise with `null`. |
| `On_KeyDown(event)` | `event: KeyboardEvent` | `void` | Prevents default and clicks `ok_btn` when `event.keyCode == 13`. |
| `Render()` | — | `void` | Projects slots via `Utils.toDocument()`, binds `cid` shortcuts, applies button label/hide attributes, and wires button listeners. |
| `connectedCallback()` | — | `void` | Lifecycle hook that calls `Render()`. |
