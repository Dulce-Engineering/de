import Utils from "../../lib/Utils.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const DEFAULT_BAR_GAP = 0.15;
const DEFAULT_SPAN_HEIGHT = 50;
const DEFAULT_X_TICKS = 7;
const DEFAULT_Y_TICKS = 5;

/**
 * DeLineChart is a custom HTML element that renders interactive SVG charts.
 * It supports line, smooth curve, vertical bar/column, and horizontal time-span charts
 * with one or more data series, axis labels, optional ticks and gridlines, highlight ranges,
 * custom field mapping, date formatting, and click interaction events.
 *
 * @customElement de-line-chart
 * @extends HTMLElement
 * @slot title - Custom title content (optional, overrides title attribute text)
 * @slot svg - Optional custom SVG definitions/elements injected into the chart SVG
 * @attr {string} [title="Title"] - Chart title text
 * @attr {string} [x-label="X Axis"] - X-axis label text
 * @attr {string} [y-label="Y Axis"] - Y-axis label text
 * @attr {boolean} [hide-labels] - When present, hides X and Y axis labels
 * @attr {boolean} [data-points] - When present, draws circle markers at each data point (line/smooth modes)
 * @attr {string} [chart-type="smooth"] - Chart rendering mode: "smooth", "line", "bar" (or "column"), or "span"
 * @attr {string} [name-x="x"] - Property name used to read X values from data objects
 * @attr {string} [name-y="y"] - Property name used to read Y values from data objects
 * @attr {number} [timespan-millis] - Bucket width in X units (e.g. milliseconds per day) for bars and ticks
 * @attr {string} [date-format] - Date format preset for X tick labels: "day", "week", "month", "year", or "all"
 * @attr {boolean} [show-ticks] - When present, renders both X and Y axis ticks and tick labels
 * @attr {boolean|number} [x-ticks] - Enables X-axis ticks (optional numeric value sets max tick count)
 * @attr {boolean|number} [y-ticks] - Enables Y-axis ticks (optional numeric value sets target tick count)
 * @attr {boolean} [show-grid] - When present, renders horizontal gridlines aligned with Y ticks
 * @attr {number} [bar-gap=0.15] - Gap ratio between bars in "bar" mode (0 to 0.9)
 * @attr {number} [span-height=50] - Bar height in SVG units for "span" mode
 * @property {Array<Object>|Object<string, Array<Object>>} items - Data series to render
 * @property {Array<Object>|Object<string, Array<Object>>} value - Alias for `items`
 * @property {number|null} timespan_millis - Bucket width in X units
 * @property {string|null} date_format - Date format preset for X tick labels
 * @property {Function|null} x_format_fn - Custom formatter `(value) => string` for X tick labels
 * @property {Function|null} y_format_fn - Custom formatter `(value) => string` for Y tick labels
 * @property {number} highlight_start - Highlight range start as percentage of chart width (0-100)
 * @property {number} highlight_end - Highlight range end as percentage of chart width (0-100)
 * @fires point-selected - Fired when the user clicks the chart; event detail contains nearest/matched data points per series
 */
class DeLineChart extends HTMLElement
{
  static tname = "de-line-chart";

  static get observedAttributes()
  {
    const attrs =
    [
      "title",
      "chart-type",
      "x-label",
      "y-label",
      "hide-labels",
      "data-points",
      "name-x",
      "name-y",
      "timespan-millis",
      "date-format",
      "show-ticks",
      "x-ticks",
      "y-ticks",
      "show-grid",
      "bar-gap",
      "span-height"
    ];

    return attrs;
  }

  padding_top = 10; // top spacing from plot area

  padding_axis = 10; // space between data plot area and x/y axis lines
  overhang_axis = 10; // extra distance past origin so axes cross

  data_bounds = null;
  data = null;
  _timespan_millis = null;
  _date_format = null;
  x_format_fn = null;
  y_format_fn = null;
  resize_observer = null;

  /**
   * Creates a new DeLineChart instance and binds `On_` event handlers.
   */
  constructor()
  {
    super();

    Utils.Bind(this, "On_");
  }

  /**
   * Lifecycle hook invoked when the component is added to the DOM.
   */
  connectedCallback()
  {
    this.Render();
    this.Observe_Resize();
  }

  /**
   * Lifecycle hook invoked when the component is removed from the DOM.
   */
  disconnectedCallback()
  {
    if (this.resize_observer)
    {
      this.resize_observer.disconnect();
      this.resize_observer = null;
    }
  }

  // properties ===============================================================

  /**
   * Computed width of the inner data plot area in SVG units.
   *
   * @returns {number}
   */
  get plot_width()
  {
    const width = Math.max(0, this.clientWidth - this.padding_left - this.padding_right - this.padding_axis);

    return width;
  }

  /**
   * Computed height of the inner data plot area in SVG units.
   *
   * @returns {number}
   */
  get plot_height()
  {
    const height = Math.max(0, this.clientHeight - this.padding_top - this.padding_bottom - this.padding_axis);

    return height;
  }

  /**
   * Sets the data series to be displayed in the chart and re-renders.
   * Accepts either an array of points or an object keyed by series name.
   *
   * @param {Array<Object>|Object<string, Array<Object>>|null} data - Chart dataset
   */
  set items(data)
  {
    this.data = data;
    this.Render_Chart();
  }

  /**
   * Gets the currently assigned chart dataset.
   *
   * @returns {Array<Object>|Object<string, Array<Object>>|null}
   */
  get items()
  {
    return this.data;
  }

  /**
   * Alias setter for `items` (compatibility with `ChartTime` consumers).
   *
   * @param {Array<Object>|Object<string, Array<Object>>|null} data - Chart dataset
   */
  set value(data)
  {
    this.items = data;
  }

  /**
   * Alias getter for `items`.
   *
   * @returns {Array<Object>|Object<string, Array<Object>>|null}
   */
  get value()
  {
    return this.data;
  }

  /**
   * Sets the bucket timespan (in X units) used by bar charts and time ticks.
   *
   * @param {number|null} val - Bucket span value
   */
  set timespan_millis(val)
  {
    const num = val == null ? null : Number(val);
    this._timespan_millis = Number.isFinite(num) && num > 0 ? num : null;
    this.Render_Chart();
  }

  /**
   * Gets the bucket timespan from JS property or `timespan-millis` attribute.
   *
   * @returns {number|null}
   */
  get timespan_millis()
  {
    let res = this._timespan_millis;
    if (res == null && this.hasAttribute("timespan-millis"))
    {
      const attr_num = Number(this.getAttribute("timespan-millis"));
      if (Number.isFinite(attr_num) && attr_num > 0)
      {
        res = attr_num;
      }
    }

    return res;
  }

  /**
   * Sets the X-axis date formatting preset (`"day"`, `"week"`, `"month"`, `"year"`, `"all"`).
   *
   * @param {string|null} val - Preset name
   */
  set date_format(val)
  {
    this._date_format = val || null;
    this.Render_Chart();
  }

  /**
   * Gets the active X-axis date formatting preset.
   *
   * @returns {string|null}
   */
  get date_format()
  {
    const res = this._date_format || this.getAttribute("date-format") || null;

    return res;
  }

  /**
   * Sets the start position of the highlight range as a percentage (0-100).
   *
   * @param {number} value - Start position as percentage (0-100)
   */
  set highlight_start(value)
  {
    if (this.highlight)
    {
      const h = this.Get_Highlight() || { x1: 0, x2: this.plot_width };
      h.x1 = (value / 100) * this.plot_width;
      this.Set_Highlight(h);
    }
  }

  /**
   * Sets the end position of the highlight range as a percentage (0-100).
   *
   * @param {number} value - End position as percentage (0-100)
   */
  set highlight_end(value)
  {
    if (this.highlight)
    {
      const h = this.Get_Highlight() || { x1: 0, x2: this.plot_width };
      h.x2 = (value / 100) * this.plot_width;
      this.Set_Highlight(h);
    }
  }

  /**
   * Whether axis title labels should be shown.
   *
   * @returns {boolean}
   */
  get show_label()
  {
    const res = !this.hasAttribute("hide-labels");

    return res;
  }

  /**
   * Whether X-axis ticks and tick labels are enabled.
   *
   * @returns {boolean}
   */
  get show_x_ticks()
  {
    const res = this.hasAttribute("show-ticks") || this.hasAttribute("x-ticks");

    return res;
  }

  /**
   * Whether Y-axis ticks and tick labels are enabled.
   *
   * @returns {boolean}
   */
  get show_y_ticks()
  {
    const is_span = this.Get_Chart_Type() === "span";
    const res = !is_span && (this.hasAttribute("show-ticks") || this.hasAttribute("y-ticks"));

    return res;
  }

  /**
   * Right padding reserved so rightmost X tick labels are not clipped.
   *
   * @returns {number}
   */
  get padding_right()
  {
    const pad = this.show_x_ticks ? 12 : 0;

    return pad;
  }

  /**
   * Left padding reserved for the Y-axis label and optional Y tick labels.
   *
   * @returns {number}
   */
  get padding_left()
  {
    let pad = this.show_label ? 30 : this.overhang_axis;
    if (this.show_y_ticks)
    {
      pad = this.show_label ? 64 : 44;
    }

    return pad;
  }

  /**
   * Bottom padding reserved for the X-axis label and optional X tick labels.
   *
   * @returns {number}
   */
  get padding_bottom()
  {
    let pad = this.show_label ? 30 : this.overhang_axis;
    if (this.show_x_ticks)
    {
      pad = this.show_label ? 52 : 32;
    }

    return pad;
  }

  // attributes ===============================================================

  /**
   * Handles changes to observed attributes.
   *
   * @param {string} name - Attribute name
   * @param {string|null} old_value - Previous value
   * @param {string|null} new_value - New value
   */
  attributeChangedCallback(name, old_value, new_value)
  {
    if (this.isConnected && old_value !== new_value)
    {
      if (name === "title" && this.title_elem)
      {
        this.title_elem.innerHTML = new_value || "";
      }
      else
      {
        this.Render_Chart();
      }
    }
  }

  // methods ==================================================================

  /**
   * Returns the normalized chart rendering mode: `"smooth"`, `"line"`, `"bar"`, or `"span"`.
   *
   * @returns {string}
   */
  Get_Chart_Type()
  {
    const raw = (this.getAttribute("chart-type") || "smooth").toLowerCase();
    let res = "smooth";
    if (raw === "line")
    {
      res = "line";
    }
    else if (raw === "bar" || raw === "column")
    {
      res = "bar";
    }
    else if (raw === "span")
    {
      res = "span";
    }

    return res;
  }

  /**
   * Normalizes `this.data` into an object mapping series keys to arrays of raw items.
   *
   * @returns {Object<string, Array<Object>>}
   */
  Get_Series_Map()
  {
    let series_map = {};
    if (Array.isArray(this.data))
    {
      if (this.data.length > 0)
      {
        series_map = { default: this.data };
      }
    }
    else if (this.data && typeof this.data === "object")
    {
      series_map = this.data;
    }

    return series_map;
  }

  /**
   * Converts a raw data item into a normalized `{ x, y, raw }` point using `name-x` and `name-y`.
   *
   * @param {Object} item - Raw data point object
   * @returns {{ x: number, y: number, raw: Object }|null}
   */
  Normalize_Point(item)
  {
    let res = null;
    if (item && typeof item === "object")
    {
      const x_field = this.getAttribute("name-x") || "x";
      const y_field = this.getAttribute("name-y") || "y";
      const x_val = DeLineChart.Parse_X_Value(item[x_field]);
      const y_val = Number(item[y_field]);

      if (Number.isFinite(x_val) && Number.isFinite(y_val))
      {
        res = { x: x_val, y: y_val, raw: item };
      }
    }

    return res;
  }

  /**
   * Parses a raw X value (number, Date, YYYY-MM-DD date string, or ISO date string) to a finite number.
   *
   * @param {number|string|Date} raw_val - Raw X coordinate value
   * @returns {number}
   */
  static Parse_X_Value(raw_val)
  {
    let res = NaN;
    if (typeof raw_val === "number")
    {
      res = raw_val;
    }
    else if (raw_val instanceof Date)
    {
      res = raw_val.getTime();
    }
    else if (typeof raw_val === "string")
    {
      const trimmed = raw_val.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed))
      {
        res = Utils.toDateOnly(trimmed).getTime();
      }
      else if (trimmed !== "" && Number.isFinite(Number(trimmed)))
      {
        res = Number(trimmed);
      }
      else
      {
        res = Date.parse(trimmed);
      }
    }

    return res;
  }

  /**
   * Returns all series normalized into sorted `{ x, y, raw }` point arrays.
   *
   * @returns {Object<string, Array<{ x: number, y: number, raw: Object }>>}
   */
  Get_Normalized_Series()
  {
    const raw_map = this.Get_Series_Map();
    const norm_map = {};

    for (const key in raw_map)
    {
      const raw_series = raw_map[key];
      if (Array.isArray(raw_series))
      {
        const pts = [];
        for (const item of raw_series)
        {
          const pt = this.Normalize_Point(item);
          if (pt)
          {
            pts.push(pt);
          }
        }
        pts.sort(Compare_Points_By_X);
        if (pts.length > 0)
        {
          norm_map[key] = pts;
        }
      }
    }

    return norm_map;
  }

  /**
   * Determines the X-axis bucket width for bar/column charts.
   *
   * @param {Array<{ x: number, y: number }>} all_points - All normalized points across series
   * @returns {number}
   */
  Calc_Bar_Step(all_points)
  {
    let step = this.timespan_millis;
    if (!step)
    {
      const unique_x = Array.from(new Set(all_points.map(Get_Point_X))).sort(Compare_Numbers);
      let min_diff = Infinity;
      for (let i = 1; i < unique_x.length; i++)
      {
        const diff = unique_x[i] - unique_x[i - 1];
        if (diff > 0 && diff < min_diff)
        {
          min_diff = diff;
        }
      }
      step = Number.isFinite(min_diff) ? min_diff : 1;
    }

    return step;
  }

  /**
   * Updates the visual highlight overlay on the chart.
   *
   * @param {{ x1: number, x2: number }|null} svg_range - Range in SVG coordinates, or null to hide
   */
  Set_Highlight(svg_range)
  {
    if (this.highlight)
    {
      const range_valid =
        svg_range && svg_range.x1 >= 0 && svg_range.x2 <= this.plot_width &&
        svg_range.x1 <= svg_range.x2;
      if (range_valid)
      {
        this.highlight.setAttribute("x", svg_range.x1);
        const range_width = svg_range.x2 - svg_range.x1;
        this.highlight.setAttribute("width", range_width);
      }

      const has_range = svg_range != null;
      this.highlight.classList.toggle("on", has_range);
    }
  }

  /**
   * Sets the visual highlight range using data-space X coordinates.
   *
   * @param {{ x1: number, x2: number }|null} data_range - Range in data coordinates
   */
  Set_Data_Highlight(data_range)
  {
    if (!this.data_bounds || !data_range)
    {
      this.Set_Highlight(null);
    }
    else
    {
      const pt1 = this.Map_Data_To_SVG_Point({ x: data_range.x1, y: this.data_bounds.min_y });
      const pt2 = this.Map_Data_To_SVG_Point({ x: data_range.x2, y: this.data_bounds.min_y });
      this.Set_Highlight({ x1: pt1.x, x2: pt2.x });
    }
  }

  /**
   * Gets the current highlight range from the visual highlight element.
   *
   * @returns {{ x1: number, x2: number }|null}
   */
  Get_Highlight()
  {
    let res = null;

    if (this.highlight && this.highlight.classList.contains("on"))
    {
      const x1 = parseFloat(this.highlight.getAttribute("x"));
      const w = parseFloat(this.highlight.getAttribute("width"));
      const x2 = x1 + w;
      res = { x1, x2 };
    }

    return res;
  }

  /**
   * Calculates and stores data bounds across all normalized series for the active chart mode.
   *
   * @param {Object<string, Array<{ x: number, y: number }>>} [series_map] - Optional pre-normalized series map
   */
  Set_Bounds(series_map)
  {
    const norm_map = series_map || this.Get_Normalized_Series();
    const all_points = Object.values(norm_map).flat();

    if (all_points.length === 0)
    {
      this.data_bounds = null;
    }
    else
    {
      const all_x_values = all_points.map(Get_Point_X);
      const all_y_values = all_points.map(Get_Point_Y);
      const chart_type = this.Get_Chart_Type();

      let min_x = Math.min(...all_x_values);
      let max_x = Math.max(...all_x_values);
      let min_y = Math.min(...all_y_values);
      let max_y = Math.max(...all_y_values);
      let step_x = null;

      if (chart_type === "bar")
      {
        min_y = Math.min(0, min_y);
        max_y = Math.max(0, max_y);
        step_x = this.Calc_Bar_Step(all_points);
        max_x = max_x + step_x;
      }
      else if (chart_type === "span")
      {
        min_y = Math.min(0, min_y);
        for (const pt of all_points)
        {
          const end_x = pt.x + Math.max(0, pt.y);
          if (end_x > max_x)
          {
            max_x = end_x;
          }
        }
      }

      this.data_bounds =
      {
        min_x,
        min_y,
        max_x,
        max_y,
        width: max_x - min_x,
        height: max_y - min_y,
        step_x
      };
    }
  }

  /**
   * Maps a data point to SVG coordinates within the chart viewport.
   *
   * @param {{ x: number, y: number }} data - Point in data space
   * @returns {{ x: number, y: number }} Point in SVG space
   */
  Map_Data_To_SVG_Point(data)
  {
    const dx = data.x - this.data_bounds.min_x;
    const rx = this.data_bounds.width === 0 ? 0 : dx / this.data_bounds.width;
    const x = rx * this.plot_width;

    const dy = data.y - this.data_bounds.min_y;
    const ry = this.data_bounds.height === 0 ? 0 : dy / this.data_bounds.height;
    const y = ry * this.plot_height;

    const res = { x, y };

    return res;
  }

  /**
   * Maps an SVG point back to data coordinates.
   *
   * @param {{ x: number, y: number }} svg_pt - Point in SVG space
   * @returns {{ x: number, y: number }} Point in data space
   */
  Map_SVG_Point_To_Data(svg_pt)
  {
    const rx = this.plot_width === 0 ? 0 : svg_pt.x / this.plot_width;
    const ry = this.plot_height === 0 ? 0 : svg_pt.y / this.plot_height;
    const x = rx * this.data_bounds.width + this.data_bounds.min_x;
    const y = ry * this.data_bounds.height + this.data_bounds.min_y;

    const res = { x, y };

    return res;
  }

  /**
   * Finds the data point in a series whose X coordinate is closest to `x`.
   *
   * @param {Array<{ x: number, y: number }>} series - Normalized series points
   * @param {number} x - Target X coordinate in data space
   * @returns {{ x: number, y: number }|null}
   */
  Nearest_Y_For_X(series, x)
  {
    let res = null;

    if (series && series.length > 0)
    {
      let best = series[0];
      let best_dist = Math.abs(best.x - x);
      for (let i = 1; i < series.length; i++)
      {
        const pt = series[i];
        const dist = Math.abs(pt.x - x);
        if (dist < best_dist)
        {
          best_dist = dist;
          best = pt;
        }
      }
      res = { x: best.x, y: best.y };
    }

    return res;
  }

  /**
   * Finds the bar point matching a data-space X coordinate in `"bar"` mode.
   *
   * @param {Array<{ x: number, y: number }>} series - Normalized series points
   * @param {number} x - Clicked X coordinate in data space
   * @returns {{ x: number, y: number }|null}
   */
  Find_Bar_For_X(series, x)
  {
    let res = null;

    if (series && series.length > 0)
    {
      const step_x = this.data_bounds?.step_x || 1;
      for (const pt of series)
      {
        if (x >= pt.x && x < pt.x + step_x)
        {
          res = { x: pt.x, y: pt.y };
          break;
        }
      }

      if (!res)
      {
        let best = series[0];
        let best_dist = Math.abs((best.x + step_x / 2) - x);
        for (let i = 1; i < series.length; i++)
        {
          const pt = series[i];
          const dist = Math.abs((pt.x + step_x / 2) - x);
          if (dist < best_dist)
          {
            best_dist = dist;
            best = pt;
          }
        }
        res = { x: best.x, y: best.y };
      }
    }

    return res;
  }

  /**
   * Finds the span interval containing or nearest to a data-space X coordinate in `"span"` mode.
   *
   * @param {Array<{ x: number, y: number }>} series - Normalized series points
   * @param {number} x - Clicked X coordinate in data space
   * @returns {{ x: number, y: number }|null}
   */
  Find_Span_For_X(series, x)
  {
    let res = null;

    if (series && series.length > 0)
    {
      for (const pt of series)
      {
        if (x >= pt.x && x <= pt.x + Math.max(0, pt.y))
        {
          res = { x: pt.x, y: pt.y };
          break;
        }
      }

      if (!res)
      {
        res = this.Nearest_Y_For_X(series, x);
      }
    }

    return res;
  }

  /**
   * Finds the nearest data point across all series to the given data-space coordinates.
   *
   * @param {number} click_x - X coordinate in data space
   * @param {number} click_y - Y coordinate in data space
   * @returns {{ x: number, y: number, series: string }|null}
   */
  Find_Nearest_Point(click_x, click_y)
  {
    let nearest_point = null;
    let min_distance = Infinity;
    const norm_map = this.Get_Normalized_Series();

    for (const series_key in norm_map)
    {
      const series = norm_map[series_key];
      for (const point of series)
      {
        const distance = Math.sqrt((point.x - click_x) ** 2 + (point.y - click_y) ** 2);
        if (distance < min_distance)
        {
          min_distance = distance;
          nearest_point =
          {
            x: point.x,
            y: point.y,
            series: series_key
          };
        }
      }
    }

    return nearest_point;
  }

  /**
   * Formats a timestamp in milliseconds using a date preset (ported from `ChartTime`).
   *
   * @param {number} date_millis - Epoch timestamp in milliseconds
   * @param {string|null} [view] - Preset: `"day"`, `"week"`, `"month"`, `"year"`, or `"all"`
   * @returns {string}
   */
  Format_Date(date_millis, view = null)
  {
    const active_view = view || this.date_format;
    let date_options = null;

    if (active_view === "day" || active_view === "week")
    {
      date_options =
      {
        day: "numeric",
        month: "short"
      };
    }
    else if (active_view === "month")
    {
      date_options =
      {
        month: "short",
        year: "numeric"
      };
    }
    else if (active_view === "year")
    {
      date_options =
      {
        year: "numeric"
      };
    }
    else
    {
      date_options =
      {
        hour12: true,
        weekday: "short",
        day: "numeric",
        month: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric"
      };
    }

    const date = new Date(date_millis);
    const date_format = new Intl.DateTimeFormat(undefined, date_options);
    const date_str = date_format.format(date);

    return date_str;
  }

  /**
   * Formats an X-axis tick value using `x_format_fn`, `date_format`, or compact numeric formatting.
   *
   * @param {number} val - X-axis value in data space
   * @returns {string}
   */
  Format_X_Value(val)
  {
    let res = "";
    if (typeof this.x_format_fn === "function")
    {
      res = String(this.x_format_fn(val));
    }
    else if (this.date_format)
    {
      res = this.Format_Date(val, this.date_format);
    }
    else
    {
      res = Format_Number(val);
    }

    return res;
  }

  /**
   * Formats a Y-axis tick value using `y_format_fn` or compact numeric formatting.
   *
   * @param {number} val - Y-axis value in data space
   * @returns {string}
   */
  Format_Y_Value(val)
  {
    let res = "";
    if (typeof this.y_format_fn === "function")
    {
      res = String(this.y_format_fn(val));
    }
    else
    {
      res = Format_Number(val);
    }

    return res;
  }

  /**
   * Computes the SVG viewBox bounds from current element dimensions and padding.
   *
   * @returns {{ x: number, y: number, w: number, h: number }}
   */
  Calc_View_Box()
  {
    const x = 0 - this.padding_axis - this.padding_left;
    const y = 0 - this.padding_axis - this.padding_bottom;
    const w = this.clientWidth;
    const h = this.clientHeight;

    const res = { x, y, w, h };

    return res;
  }

  /**
   * Synchronizes the `<svg>` `viewBox` attribute with current dimensions and padding.
   */
  Update_View_Box()
  {
    if (this.svg)
    {
      const vb = this.Calc_View_Box();
      this.svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    }
  }

  /**
   * Starts observing container resizes so the SVG viewBox and chart elements stay crisp.
   */
  Observe_Resize()
  {
    if (typeof ResizeObserver !== "undefined" && !this.resize_observer)
    {
      this.resize_observer = new ResizeObserver(this.On_Resize);
      this.resize_observer.observe(this);
    }
  }

  // events ===================================================================

  /**
   * Re-renders the chart when the host element resizes.
   */
  On_Resize()
  {
    if (this.isConnected && this.clientWidth > 0 && this.clientHeight > 0)
    {
      this.Render_Chart();
    }
  }

  /**
   * Handles click events on the SVG chart area.
   * Maps click coordinates to data space and dispatches `point-selected`.
   *
   * @param {MouseEvent} event - Click event
   * @fires point-selected
   */
  On_SVG_Click(event)
  {
    if (this.data_bounds && this.svg)
    {
      const rect = this.svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0)
      {
        const elem_x = event.clientX - rect.left;
        const elem_y = (rect.top + rect.height) - event.clientY;

        const vb = this.Calc_View_Box();
        const svg_x = (elem_x / rect.width * vb.w) + vb.x;
        const svg_y = (elem_y / rect.height * vb.h) + vb.y;
        const data_pt = this.Map_SVG_Point_To_Data({ x: svg_x, y: svg_y });

        const norm_map = this.Get_Normalized_Series();
        const chart_type = this.Get_Chart_Type();
        const nearest_data_pts = {};

        for (const key in norm_map)
        {
          const series = norm_map[key];
          if (chart_type === "bar")
          {
            const hit = this.Find_Bar_For_X(series, data_pt.x);
            if (hit)
            {
              nearest_data_pts[key] = hit;
            }
          }
          else if (chart_type === "span")
          {
            const hit = this.Find_Span_For_X(series, data_pt.x);
            if (hit)
            {
              nearest_data_pts[key] = hit;
            }
          }
          else
          {
            const nearest = this.Nearest_Y_For_X(series, data_pt.x);
            if (nearest)
            {
              nearest_data_pts[key] = { x: Math.trunc(data_pt.x), y: nearest.y };
            }
          }
        }

        this.dispatchEvent(new CustomEvent("point-selected", { detail: nearest_data_pts }));
      }
    }
  }

  // rendering ================================================================

  /**
   * Renders the outer component structure (title and SVG host) and initial chart contents.
   */
  Render()
  {
    if (this.isConnected)
    {
      const vb = this.Calc_View_Box();
      const title = this.getAttribute("title") || "Title";
      const slot_svg_elem = this.querySelector("[slot='svg']");
      const slot_svg_html = slot_svg_elem ? slot_svg_elem.outerHTML : "";

      const html = `
        <h1 class="title">
          <span cid="title_elem">${title}</span>
          <slot name="title"></slot>
        </h1>
        <svg 
          cid="svg" 
          viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" 
          style="transform: scale(1, -1);"
          preserveAspectRatio="none"
        >
          ${slot_svg_html}
          <g cid="chart_elems"></g>
        </svg>
      `;
      const elems = Utils.toDocument(html, this);
      this.replaceChildren(elems);
      Utils.Set_Id_Shortcuts(this, this, "cid");

      this.svg.addEventListener("click", this.On_SVG_Click);

      this.Render_Chart();
    }
  }

  /**
   * Renders all chart SVG elements (gridlines, data series, axes, ticks, highlight, and input mask).
   */
  Render_Chart()
  {
    if (this.isConnected && this.chart_elems)
    {
      this.Update_View_Box();
      this.chart_elems.replaceChildren();
      this.highlight = null;
      this.mask = null;

      const norm_map = this.Get_Normalized_Series();
      const series_keys = Object.keys(norm_map);

      if (series_keys.length > 0)
      {
        this.Set_Bounds(norm_map);

        if (this.hasAttribute("show-grid") && this.show_y_ticks)
        {
          this.chart_elems.append(...this.Render_Grid());
        }

        this.mask = this.Render_Input_Mask();
        if (this.mask)
        {
          this.chart_elems.appendChild(this.mask);
        }

        this.chart_elems.append(...this.Render_Data(norm_map));

        const x_axis = this.Render_X_Axis();
        this.chart_elems.append(...x_axis.filter(Boolean));

        const y_axis = this.Render_Y_Axis();
        this.chart_elems.append(...y_axis.filter(Boolean));

        if (this.show_x_ticks)
        {
          this.chart_elems.append(...this.Render_X_Ticks(norm_map));
        }

        if (this.show_y_ticks)
        {
          this.chart_elems.append(...this.Render_Y_Ticks());
        }

        this.highlight = this.Render_Highlight();
        if (this.highlight)
        {
          this.chart_elems.appendChild(this.highlight);
        }
      }
      else
      {
        this.data_bounds = null;
      }
    }
  }

  /**
   * Renders all data series according to the active `chart-type`.
   *
   * @param {Object<string, Array<{ x: number, y: number, raw: Object }>>} [series_map] - Normalized series map
   * @returns {Array<SVGElement>}
   */
  Render_Data(series_map)
  {
    const norm_map = series_map || this.Get_Normalized_Series();
    const chart_type = this.Get_Chart_Type();
    const series_keys = Object.keys(norm_map);
    const series_count = series_keys.length;

    let elems = [];
    this.color = 0;

    for (let s_idx = 0; s_idx < series_count; s_idx++)
    {
      const key = series_keys[s_idx];
      const series_pts = norm_map[key];

      if (chart_type === "bar")
      {
        const bars = this.Render_Bars(key, series_pts, s_idx, series_count);
        elems = elems.concat(bars);
      }
      else if (chart_type === "span")
      {
        const spans = this.Render_Spans(key, series_pts, s_idx, series_count);
        elems = elems.concat(spans);
      }
      else
      {
        const path = this.Render_Line(series_pts);
        path.setAttribute("data-series", key);
        elems.push(path);

        if (this.hasAttribute("data-points"))
        {
          const circles = this.Render_Data_Points(key, series_pts);
          elems = elems.concat(circles);
        }
      }

      this.color++;
    }

    return elems;
  }

  /**
   * Renders data points as SVG circles for line/smooth series.
   *
   * @param {string} key - Series key
   * @param {Array<{ x: number, y: number }>} data - Normalized series points
   * @returns {Array<SVGCircleElement>}
   */
  Render_Data_Points(key, data)
  {
    const elements = [];
    for (const data_point of data)
    {
      const point = this.Map_Data_To_SVG_Point(data_point);
      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", point.x);
      circle.setAttribute("cy", point.y);
      circle.setAttribute("r", "4");
      circle.setAttribute("data-series", key);
      circle.classList.add("data-point");
      elements.push(circle);
    }

    return elements;
  }

  /**
   * Renders a data series as an SVG path (smooth monotone cubic curve or straight segments).
   *
   * @param {Array<{ x: number, y: number }>} data - Sorted series points
   * @returns {SVGPathElement}
   */
  Render_Line(data)
  {
    const sorted = data.slice().sort(Compare_Points_By_X);
    const points = sorted.map(pt => this.Map_Data_To_SVG_Point(pt));

    const path = document.createElementNS(SVG_NS, "path");
    let path_data = "";
    const chart_type = this.Get_Chart_Type();

    if (points.length > 1)
    {
      if (chart_type === "line")
      {
        path_data = `M ${points[0].x},${points[0].y}`;
        for (let i = 1; i < points.length; i++)
        {
          path_data += ` L ${points[i].x},${points[i].y}`;
        }
      }
      else
      {
        // Monotone Cubic Interpolation
        const slopes = [];
        for (let i = 0; i < points.length - 1; i++)
        {
          const dx = points[i + 1].x - points[i].x;
          const dy = points[i + 1].y - points[i].y;
          slopes.push(dx === 0 ? Infinity : dy / dx);
        }

        const tangents = [slopes[0]];
        for (let i = 0; i < slopes.length - 1; i++)
        {
          tangents.push((slopes[i] + slopes[i + 1]) / 2);
        }
        tangents.push(slopes[slopes.length - 1]);

        for (let i = 0; i < slopes.length; i++)
        {
          const s = slopes[i];
          if (s === 0 || !Number.isFinite(s))
          {
            tangents[i] = 0;
            tangents[i + 1] = 0;
          }
          else
          {
            const alpha = tangents[i] / s;
            const beta = tangents[i + 1] / s;
            const mag_sq = alpha * alpha + beta * beta;
            if (mag_sq > 9)
            {
              const tau = 3 / Math.sqrt(mag_sq);
              tangents[i] = tau * alpha * s;
              tangents[i + 1] = tau * beta * s;
            }
          }
        }

        path_data = `M ${points[0].x},${points[0].y}`;
        for (let i = 0; i < points.length - 1; i++)
        {
          const p0 = points[i];
          const p1 = points[i + 1];
          const m0 = tangents[i];
          const m1 = tangents[i + 1];
          const dx = (p1.x - p0.x) / 3;
          path_data += ` C ${p0.x + dx},${p0.y + dx * m0} ${p1.x - dx},${p1.y - dx * m1} ${p1.x},${p1.y}`;
        }
      }
    }

    if (path_data)
    {
      path.setAttribute("d", path_data);
    }
    path.classList.add("data-line");
    path.style.stroke = `var(--c${this.color})`;

    return path;
  }

  /**
   * Renders a data series as vertical SVG `<rect>` bars/columns.
   *
   * @param {string} key - Series key
   * @param {Array<{ x: number, y: number }>} data - Normalized series points
   * @param {number} series_index - Zero-based index of this series
   * @param {number} series_count - Total number of rendered series
   * @returns {Array<SVGRectElement>}
   */
  Render_Bars(key, data, series_index, series_count)
  {
    const elements = [];
    const step_x = this.data_bounds.step_x || 1;
    const raw_gap = this.hasAttribute("bar-gap") ? Number(this.getAttribute("bar-gap")) : DEFAULT_BAR_GAP;
    const gap = Number.isFinite(raw_gap) ? Math.min(0.9, Math.max(0, raw_gap)) : DEFAULT_BAR_GAP;
    const base_y = this.Map_Data_To_SVG_Point({ x: this.data_bounds.min_x, y: 0 }).y;

    for (const pt of data)
    {
      const x0 = this.Map_Data_To_SVG_Point({ x: pt.x, y: 0 }).x;
      const x1 = this.Map_Data_To_SVG_Point({ x: pt.x + step_x, y: 0 }).x;
      const bucket_w = Math.max(1, x1 - x0);
      const usable_w = bucket_w * (1 - gap);
      const group_offset = (bucket_w - usable_w) / 2;
      const bar_w = Math.max(1, usable_w / series_count);
      const bar_x = x0 + group_offset + (series_index * bar_w);

      const val_y = this.Map_Data_To_SVG_Point(pt).y;
      const rect_y = Math.min(base_y, val_y);
      const rect_h = Math.abs(val_y - base_y);

      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", bar_x);
      rect.setAttribute("y", rect_y);
      rect.setAttribute("width", bar_w);
      rect.setAttribute("height", rect_h);
      rect.setAttribute("data-series", key);
      rect.setAttribute("data-x", pt.x);
      rect.setAttribute("data-y", pt.y);
      rect.classList.add("data-bar");
      rect.style.fill = `var(--c${this.color})`;

      const title_elem = document.createElementNS(SVG_NS, "title");
      title_elem.textContent = `${this.Format_X_Value(pt.x)}: ${this.Format_Y_Value(pt.y)}`;
      rect.appendChild(title_elem);

      elements.push(rect);
    }

    return elements;
  }

  /**
   * Renders a data series as horizontal timeline span bars (start = `x`, duration = `y`).
   *
   * @param {string} key - Series key
   * @param {Array<{ x: number, y: number }>} data - Normalized series points
   * @param {number} series_index - Zero-based index of this series
   * @param {number} series_count - Total number of rendered series
   * @returns {Array<SVGRectElement>}
   */
  Render_Spans(key, data, series_index, series_count)
  {
    const elements = [];
    const attr_h = this.hasAttribute("span-height") ? Number(this.getAttribute("span-height")) : DEFAULT_SPAN_HEIGHT;
    const requested_h = Number.isFinite(attr_h) && attr_h > 0 ? attr_h : DEFAULT_SPAN_HEIGHT;
    const slot_h = series_count > 0 ? this.plot_height / series_count : this.plot_height;
    const bar_h = Math.min(requested_h, Math.max(1, slot_h));
    const bar_y = series_index * slot_h;

    for (const pt of data)
    {
      const x0 = this.Map_Data_To_SVG_Point({ x: pt.x, y: 0 }).x;
      const x1 = this.Map_Data_To_SVG_Point({ x: pt.x + Math.max(0, pt.y), y: 0 }).x;
      const bar_w = Math.max(1, x1 - x0);

      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", x0);
      rect.setAttribute("y", bar_y);
      rect.setAttribute("width", bar_w);
      rect.setAttribute("height", bar_h);
      rect.setAttribute("data-series", key);
      rect.setAttribute("data-x", pt.x);
      rect.setAttribute("data-y", pt.y);
      rect.classList.add("data-span");
      rect.style.fill = `var(--c${this.color})`;

      const title_elem = document.createElementNS(SVG_NS, "title");
      title_elem.textContent = `${this.Format_X_Value(pt.x)} (+${this.Format_Y_Value(pt.y)})`;
      rect.appendChild(title_elem);

      elements.push(rect);
    }

    return elements;
  }

  /**
   * Renders the X-axis line and optional axis title label.
   *
   * @returns {Array<SVGElement|null>}
   */
  Render_X_Axis()
  {
    const x1 = -this.padding_axis - this.overhang_axis;
    const y1 = -this.padding_axis;
    const x2 = this.plot_width;
    const y2 = y1;
    const x_axis = document.createElementNS(SVG_NS, "line");
    x_axis.setAttribute("x1", x1);
    x_axis.setAttribute("y1", y1);
    x_axis.setAttribute("x2", x2);
    x_axis.setAttribute("y2", y2);
    x_axis.classList.add("axis-line");
    x_axis.classList.add("axis-x");

    let label_elem = null;
    if (this.show_label)
    {
      const x = x1 + 20;
      const y = this.show_x_ticks ? y1 - 30 : y1 - 10;
      label_elem = document.createElementNS(SVG_NS, "text");
      label_elem.setAttribute("x", x);
      label_elem.setAttribute("y", y);
      label_elem.setAttribute("alignment-baseline", "hanging");
      label_elem.setAttribute("transform-origin", `${x} ${y}`);
      label_elem.setAttribute("transform", "scale(1, -1)");
      label_elem.classList.add("axis-label");
      label_elem.classList.add("axis-x");
      label_elem.textContent = this.getAttribute("x-label") || "X Axis";
    }

    const res = [x_axis, label_elem];

    return res;
  }

  /**
   * Renders the Y-axis line and optional rotated axis title label.
   *
   * @returns {Array<SVGElement|null>}
   */
  Render_Y_Axis()
  {
    const x1 = -this.padding_axis;
    const y1 = -this.padding_axis - this.overhang_axis;
    const x2 = x1;
    const y2 = this.plot_height;
    const y_axis = document.createElementNS(SVG_NS, "line");
    y_axis.setAttribute("x1", x1);
    y_axis.setAttribute("y1", y1);
    y_axis.setAttribute("x2", x2);
    y_axis.setAttribute("y2", y2);
    y_axis.classList.add("axis-line");
    y_axis.classList.add("axis-y");

    let label_elem = null;
    if (this.show_label)
    {
      const x = this.show_y_ticks ? x1 - 44 : x1 - 10;
      const y = y1 + 20;
      label_elem = document.createElementNS(SVG_NS, "text");
      label_elem.setAttribute("x", x);
      label_elem.setAttribute("y", y);
      label_elem.setAttribute("transform-origin", `${x} ${y}`);
      label_elem.setAttribute("transform", "scale(1, -1), rotate(-90)");
      label_elem.classList.add("axis-label");
      label_elem.classList.add("axis-y");
      label_elem.textContent = this.getAttribute("y-label") || "Y Axis";
    }

    const res = [y_axis, label_elem];

    return res;
  }

  /**
   * Computes Y-axis tick values using clean rounded intervals.
   *
   * @returns {Array<number>}
   */
  Calc_Y_Tick_Values()
  {
    const ticks = [];
    if (this.data_bounds)
    {
      const target_count = Parse_Positive_Int(this.getAttribute("y-ticks"), DEFAULT_Y_TICKS);
      const min_y = this.data_bounds.min_y;
      const max_y = this.data_bounds.max_y;
      const range = max_y - min_y;

      if (range === 0)
      {
        ticks.push(min_y);
      }
      else
      {
        const step = Calc_Nice_Step(range, Math.max(2, target_count));
        const start = Math.ceil(min_y / step) * step;
        const max_iters = target_count * 4;
        let count = 0;

        for (let v = start; v <= max_y + step * 1e-6 && count < max_iters; v += step)
        {
          const clean_v = Math.abs(v) < 1e-9 ? 0 : Number(v.toPrecision(12));
          ticks.push(clean_v);
          count++;
        }

        if (ticks.length === 0)
        {
          ticks.push(min_y, max_y);
        }
      }
    }

    return ticks;
  }

  /**
   * Computes X-axis tick entries (`{ value, svg_x }`) for the active chart mode.
   *
   * @param {Object<string, Array<{ x: number, y: number }>>} series_map - Normalized series map
   * @returns {Array<{ value: number, svg_x: number }>}
   */
  Calc_X_Ticks(series_map)
  {
    const ticks = [];
    if (this.data_bounds)
    {
      const max_ticks = Parse_Positive_Int(this.getAttribute("x-ticks"), DEFAULT_X_TICKS);
      const chart_type = this.Get_Chart_Type();

      if (chart_type === "bar")
      {
        const all_x = Array.from(new Set(Object.values(series_map).flat().map(Get_Point_X))).sort(Compare_Numbers);
        const step_x = this.data_bounds.step_x || 1;
        const stride = Math.max(1, Math.ceil(all_x.length / max_ticks));

        for (let i = 0; i < all_x.length; i += stride)
        {
          const val = all_x[i];
          const center_pt = this.Map_Data_To_SVG_Point({ x: val + step_x / 2, y: 0 });
          ticks.push({ value: val, svg_x: center_pt.x });
        }
      }
      else if (this.timespan_millis && this.data_bounds.width > 0)
      {
        const raw_count = Math.floor(this.data_bounds.width / this.timespan_millis) + 1;
        const stride = Math.max(1, Math.ceil(raw_count / max_ticks));
        const step = this.timespan_millis * stride;

        for (let t = this.data_bounds.min_x; t <= this.data_bounds.max_x + 1e-6; t += step)
        {
          const pt = this.Map_Data_To_SVG_Point({ x: t, y: 0 });
          ticks.push({ value: t, svg_x: pt.x });
        }
      }
      else if (this.data_bounds.width === 0)
      {
        const pt = this.Map_Data_To_SVG_Point({ x: this.data_bounds.min_x, y: 0 });
        ticks.push({ value: this.data_bounds.min_x, svg_x: pt.x });
      }
      else
      {
        const count = Math.max(2, max_ticks);
        for (let i = 0; i < count; i++)
        {
          const ratio = i / (count - 1);
          const val = this.data_bounds.min_x + ratio * this.data_bounds.width;
          const pt = this.Map_Data_To_SVG_Point({ x: val, y: 0 });
          ticks.push({ value: val, svg_x: pt.x });
        }
      }
    }

    return ticks;
  }

  /**
   * Renders X-axis tick marks and formatted tick labels.
   *
   * @param {Object<string, Array<{ x: number, y: number }>>} series_map - Normalized series map
   * @returns {Array<SVGElement>}
   */
  Render_X_Ticks(series_map)
  {
    const elements = [];
    const axis_y = -this.padding_axis;
    const ticks = this.Calc_X_Ticks(series_map);

    for (const tick of ticks)
    {
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", tick.svg_x);
      line.setAttribute("y1", axis_y);
      line.setAttribute("x2", tick.svg_x);
      line.setAttribute("y2", axis_y - 5);
      line.classList.add("axis-tick");
      line.classList.add("axis-x-tick");
      elements.push(line);

      const label_y = axis_y - 8;
      const text = document.createElementNS(SVG_NS, "text");
      text.setAttribute("x", tick.svg_x);
      text.setAttribute("y", label_y);
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("alignment-baseline", "hanging");
      text.setAttribute("transform-origin", `${tick.svg_x} ${label_y}`);
      text.setAttribute("transform", "scale(1, -1)");
      text.classList.add("tick-label");
      text.classList.add("tick-x-label");
      text.textContent = this.Format_X_Value(tick.value);
      elements.push(text);
    }

    return elements;
  }

  /**
   * Renders Y-axis tick marks and formatted numeric labels.
   *
   * @returns {Array<SVGElement>}
   */
  Render_Y_Ticks()
  {
    const elements = [];
    const axis_x = -this.padding_axis;
    const tick_values = this.Calc_Y_Tick_Values();

    for (const val of tick_values)
    {
      const pt = this.Map_Data_To_SVG_Point({ x: this.data_bounds.min_x, y: val });
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", axis_x);
      line.setAttribute("y1", pt.y);
      line.setAttribute("x2", axis_x - 5);
      line.setAttribute("y2", pt.y);
      line.classList.add("axis-tick");
      line.classList.add("axis-y-tick");
      elements.push(line);

      const label_x = axis_x - 8;
      const text = document.createElementNS(SVG_NS, "text");
      text.setAttribute("x", label_x);
      text.setAttribute("y", pt.y);
      text.setAttribute("text-anchor", "end");
      text.setAttribute("dominant-baseline", "middle");
      text.setAttribute("transform-origin", `${label_x} ${pt.y}`);
      text.setAttribute("transform", "scale(1, -1)");
      text.classList.add("tick-label");
      text.classList.add("tick-y-label");
      text.textContent = this.Format_Y_Value(val);
      elements.push(text);
    }

    return elements;
  }

  /**
   * Renders horizontal background gridlines aligned with Y-axis ticks.
   *
   * @returns {Array<SVGLineElement>}
   */
  Render_Grid()
  {
    const elements = [];
    const tick_values = this.Calc_Y_Tick_Values();

    for (const val of tick_values)
    {
      const pt = this.Map_Data_To_SVG_Point({ x: this.data_bounds.min_x, y: val });
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", 0);
      line.setAttribute("y1", pt.y);
      line.setAttribute("x2", this.plot_width);
      line.setAttribute("y2", pt.y);
      line.classList.add("grid-line");
      elements.push(line);
    }

    return elements;
  }

  /**
   * Renders the highlight overlay rectangle covering the plot area.
   *
   * @returns {SVGRectElement|null}
   */
  Render_Highlight()
  {
    let rect = null;

    const x = 0;
    const y = 0 - this.padding_axis - this.overhang_axis;
    const w = this.plot_width;
    const h = this.plot_height + this.padding_axis + this.overhang_axis;
    if (w > 0 && h > 0)
    {
      rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", x);
      rect.setAttribute("y", y);
      rect.setAttribute("width", w);
      rect.setAttribute("height", h);
      rect.classList.add("highlight");
    }

    return rect;
  }

  /**
   * Renders an invisible input mask rectangle over the plot area to capture clicks.
   *
   * @returns {SVGRectElement|null}
   */
  Render_Input_Mask()
  {
    let rect = null;

    const x = 0;
    const y = 0;
    const w = this.plot_width;
    const h = this.plot_height;
    if (w > 0 && h > 0)
    {
      rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", x);
      rect.setAttribute("y", y);
      rect.setAttribute("width", w);
      rect.setAttribute("height", h);
      rect.classList.add("input-mask");
    }

    return rect;
  }
}

/**
 * Extracts the `x` coordinate from a normalized point.
 *
 * @param {{ x: number }} pt
 * @returns {number}
 */
function Get_Point_X(pt)
{
  return pt.x;
}

/**
 * Extracts the `y` coordinate from a normalized point.
 *
 * @param {{ y: number }} pt
 * @returns {number}
 */
function Get_Point_Y(pt)
{
  return pt.y;
}

/**
 * Numeric comparator for ascending sort.
 *
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
function Compare_Numbers(a, b)
{
  return a - b;
}

/**
 * Comparator sorting normalized points in ascending order of `x`.
 *
 * @param {{ x: number }} a
 * @param {{ x: number }} b
 * @returns {number}
 */
function Compare_Points_By_X(a, b)
{
  return a.x - b.x;
}

/**
 * Parses a positive integer attribute value, returning `fallback` when empty or invalid.
 *
 * @param {string|null} val
 * @param {number} fallback
 * @returns {number}
 */
function Parse_Positive_Int(val, fallback)
{
  let res = fallback;
  if (val !== null && val !== "")
  {
    const parsed = parseInt(val, 10);
    if (Number.isFinite(parsed) && parsed > 0)
    {
      res = parsed;
    }
  }

  return res;
}

/**
 * Computes a clean human-readable tick step (1, 2, 5 × 10^n) for an axis range.
 *
 * @param {number} range - Span of values
 * @param {number} target_ticks - Desired number of intervals
 * @returns {number}
 */
function Calc_Nice_Step(range, target_ticks)
{
  const rough = range / Math.max(1, target_ticks - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalized = rough / magnitude;

  let nice = 10;
  if (normalized <= 1)
  {
    nice = 1;
  }
  else if (normalized <= 2)
  {
    nice = 2;
  }
  else if (normalized <= 5)
  {
    nice = 5;
  }

  const res = nice * magnitude;

  return res;
}

/**
 * Formats a numeric axis label concisely without floating-point noise.
 *
 * @param {number} val
 * @returns {string}
 */
function Format_Number(val)
{
  let res = String(val);
  if (Number.isInteger(val))
  {
    res = val.toLocaleString();
  }
  else if (Number.isFinite(val))
  {
    res = Number(val.toFixed(2)).toString();
  }

  return res;
}

Utils.Register_Element(DeLineChart);
export default DeLineChart;
