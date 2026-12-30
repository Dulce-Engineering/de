# DeLineChart

`DeLineChart` (`<de-line-chart>`) is a custom HTML element that renders interactive SVG charts.
It supports:
- **Chart types**: smooth curves (`smooth`), straight lines (`line`), vertical bar/column charts (`bar` / `column`), and horizontal timeline span charts (`span`)
- **Single or multiple data series** (plain array or keyed object, with grouped side-by-side bars in `bar` mode)
- **Custom field mapping** (`name-x`, `name-y`) and automatic ISO / `YYYY-MM-DD` / `Date` parsing on X values
- **Optional axis ticks, gridlines, and date formatting** (`show-ticks`, `x-ticks`, `y-ticks`, `show-grid`, `date-format`, `timespan-millis`)
- **Highlight ranges**, optional point markers (`data-points`), native SVG hover tooltips, and `point-selected` click events

## Usage

### Multi-series Line Chart

```html
<de-line-chart title="Sales Data" x-label="Time" y-label="Revenue" data-points></de-line-chart>

<script type="module">
  import "../../component/DeLineChart/index.js";

  const chart = document.querySelector("de-line-chart");
  chart.items = {
    seriesA: [
      { x: 1000, y: 50 },
      { x: 2000, y: 75 },
      { x: 3000, y: 60 }
    ],
    seriesB: [
      { x: 1000, y: 40 },
      { x: 2000, y: 60 },
      { x: 3000, y: 90 }
    ]
  };
  chart.highlight_start = 10;
  chart.highlight_end = 40;

  chart.addEventListener("point-selected", event => {
    console.log("Point selected:", event.detail);
  });
</script>
```

### Daily Bar Chart (Analytics / Dashboard)

```html
<de-line-chart
  title="Page Views"
  chart-type="bar"
  name-x="date"
  name-y="views"
  date-format="day"
  show-ticks
  show-grid
  x-label="Date"
  y-label="Views"
></de-line-chart>

<script type="module">
  import "../../component/DeLineChart/index.js";

  const chart = document.querySelector("de-line-chart");
  chart.items = [
    { date: "2026-12-24", views: 42 },
    { date: "2026-12-25", views: 18 },
    { date: "2026-12-26", views: 67 }
  ];
</script>
```

### Horizontal Time-Span Chart

```html
<de-line-chart
  title="Activity Spans"
  chart-type="span"
  name-x="date"
  name-y="duration_millis"
  date-format="day"
  x-ticks
></de-line-chart>
```

## Slots

- `title` — optional custom title content displayed inside the header alongside the title text.
- `svg` — optional custom SVG elements (e.g. `<defs>` gradients) injected into the root `<svg>`.

## Attributes

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `title` | string | `Title` | Chart title text |
| `x-label` | string | `X Axis` | Label text for the X axis |
| `y-label` | string | `Y Axis` | Label text for the Y axis |
| `hide-labels` | boolean | `false` | When present, hides X and Y axis title labels |
| `data-points` | boolean | `false` | When present, renders circle markers for each point in `smooth` / `line` modes |
| `chart-type` | string | `smooth` | Rendering mode: `smooth`, `line`, `bar` (or `column`), or `span` |
| `name-x` | string | `x` | Property name used to read X values from each data item |
| `name-y` | string | `y` | Property name used to read Y values from each data item |
| `timespan-millis` | number | `null` | Bucket width in X units (e.g. `86400000` for daily bars/ticks) |
| `date-format` | string | `null` | X-axis date formatting preset: `day`, `week`, `month`, `year`, or `all` |
| `show-ticks` | boolean | `false` | Renders both X and Y axis ticks and tick labels |
| `x-ticks` | boolean \| number | `false` | Enables X-axis ticks (optional numeric value sets max tick count, default `7`) |
| `y-ticks` | boolean \| number | `false` | Enables Y-axis ticks (optional numeric value sets target tick count, default `5`) |
| `show-grid` | boolean | `false` | Renders horizontal gridlines aligned with Y ticks (requires `show-ticks` or `y-ticks`) |
| `bar-gap` | number | `0.15` | Gap ratio between adjacent bars in `bar` mode (`0` to `0.9`) |
| `span-height` | number | `50` | Bar height in SVG units for `span` mode |

## Properties

| Name | Type | Description |
|------|------|-------------|
| `items` | `Array<Object>` \| `Object<string, Array<Object>>` | Data series to render. Accepts a plain array (auto-wrapped as `default`) or an object keyed by series name. |
| `value` | `Array<Object>` \| `Object<string, Array<Object>>` | Alias for `items`. |
| `timespan_millis` | `number \| null` | Bucket width in X units (overrides `timespan-millis` attribute when set). |
| `date_format` | `string \| null` | Date format preset (overrides `date-format` attribute when set). |
| `x_format_fn` | `(value: number) => string` | Optional custom formatter for X-axis tick labels and tooltips. |
| `y_format_fn` | `(value: number) => string` | Optional custom formatter for Y-axis tick labels and tooltips. |
| `highlight_start` | `number` | Start position of the highlight range as a percentage of chart width (0-100). |
| `highlight_end` | `number` | End position of the highlight range as a percentage of chart width (0-100). |

## Events

### `point-selected`

Fired when the user clicks on the chart. Event `detail` contains matched points keyed by series name:

```js
{
  seriesA: { x: 2000, y: 75 },
  seriesB: { x: 2000, y: 60 }
}
```

## Public Methods

- `Set_Highlight(svg_range)` — Sets the visible highlight overlay range (`{ x1, x2 }` in SVG coordinates) or `null` to hide.
- `Set_Data_Highlight(data_range)` — Sets the highlight range using data-space `{ x1, x2 }` coordinates.
- `Get_Highlight()` — Returns the active highlight `{ x1, x2 }` in SVG coordinates, or `null`.
- `Map_Data_To_SVG_Point(data)` — Converts a data-space `{ x, y }` point to SVG plot coordinates.
- `Map_SVG_Point_To_Data(svg_pt)` — Converts an SVG point back to data coordinates.
- `Format_Date(date_millis, view)` — Formats an epoch millisecond timestamp using a `day` / `week` / `month` / `year` / `all` preset.
- `Render_Chart()` — Re-renders all chart elements from current `data` and attributes.

## Styling

Include `public/component/DeLineChart/styles.css` or style custom CSS variables (`--c0` through `--c5`) and classes:
- `.data-line`, `.data-point`, `.data-bar`, `.data-span`
- `.axis-line`, `.axis-label`, `.axis-tick`, `.tick-label`, `.grid-line`
- `.highlight`, `.highlight.on`, `.input-mask`
