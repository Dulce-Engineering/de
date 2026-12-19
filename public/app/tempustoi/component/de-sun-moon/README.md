# `<de-sun-moon>`

![de-sun-moon preview](./preview.png)

A self-updating Web Component for the TempusToi PWA that renders a rotating 24-hour sun/moon celestial dial above a lower semicircular mask displaying the current local date (including year) and live 12-hour time (including seconds).

## Usage

### Import

```javascript
import "../component/de-sun-moon/index.js";
```

### HTML

```html
<de-sun-moon></de-sun-moon>
```

No attributes are required. When connected to the DOM, the component automatically renders and starts ticking once per second (`Utils.MILLIS_SECOND`), and cleans up its interval when disconnected.

## Behavior

- **Celestial Rotation**: Computes milliseconds elapsed since local midnight (`today_millis`) and applies:
  ```text
  deg_value = -(today_millis / 86400000) * 360 + 180
  ```
  - At **00:00 (midnight)**: `180°` — crescent moon and stars sit in the visible upper semicircle.
  - At **12:00 (noon)**: `0°` — sun sits in the visible upper semicircle.
- **Date Display (`.date`)**: Uses the browser's locale with `{ weekday: "short", day: "numeric", month: "short", year: "numeric" }` (e.g., `Sat, 19 Dec 2026`). Hovering shows the full localized date via the `title` attribute (`{ dateStyle: "full" }`).
- **Time Display (`.time`)**: Uses the browser's locale with `{ hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }` (e.g., `7:17:41 pm`), updated every second.

## Rendered DOM Structure

```html
<de-sun-moon>
  <svg cid="sun_moon_elem" viewBox="0 0 100 100" fill="#E39828">...</svg>
  <div class="mask">
    <div cid="date_elem" class="date">Sat, 19 Dec 2026</div>
    <div cid="time_elem" class="time">7:17:41 pm</div>
  </div>
</de-sun-moon>
```

## Properties & Methods

### Properties
| Property | Type | Description |
|---|---|---|
| `interval_id` | `number \| null` | Active `setInterval` ID driving the 1-second update loop, or `null` when stopped. |
| `sun_moon_elem` | `SVGSVGElement` | Rotating SVG dial element (`cid="sun_moon_elem"`). |
| `date_elem` | `HTMLDivElement` | Element displaying the formatted current date (`cid="date_elem"`). |
| `time_elem` | `HTMLDivElement` | Element displaying the live 12-hour time with seconds (`cid="time_elem"`). |

### Methods
| Method | Description |
|---|---|
| `render()` | Renders the inline SVG and `.mask` markup, binds `cid` element shortcuts, and calls `start()`. |
| `start()` | Runs `On_Update()` immediately and starts the 1-second `setInterval` if not already active. |
| `On_Update()` | Recalculates the sun/moon rotation angle and updates `date_elem` and `time_elem` from `new Date()`. |
| `connectedCallback()` | Lifecycle hook that calls `render()` when inserted into the DOM. |
| `disconnectedCallback()` | Lifecycle hook that clears `interval_id` when removed from the DOM. |

## Styling

The component uses Light DOM so host page stylesheets can theme its circular frame and `.mask` overlay directly:

```css
de-sun-moon {
  position: relative;
  width: 130px;
  height: 130px;
  border: 2px solid var(--orange);
  border-radius: 100%;
  overflow: hidden;
  padding: 8px;
}

de-sun-moon .mask {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  bottom: 0;
  background-color: var(--orange);
  color: var(--green);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  text-align: center;
}

de-sun-moon .mask .date {
  font-size: 0.7rem;
  font-weight: 600;
  white-space: nowrap;
}

de-sun-moon .mask .time {
  font-size: 1rem;
  font-weight: 700;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
```
