import "./dom-mock.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import DeLineChart from "../../public/component/DeLineChart/index.js";

test("DeLineChart.constructor()", Test_Constructor);
test("DeLineChart.connectedCallback()", Test_ConnectedCallback);
test("DeLineChart.disconnectedCallback()", Test_DisconnectedCallback);
test("DeLineChart.attributeChangedCallback()", Test_AttributeChangedCallback);
test("DeLineChart.Get_Chart_Type()", Test_Get_Chart_Type);
test("DeLineChart.Get_Series_Map()", Test_Get_Series_Map);
test("DeLineChart.Normalize_Point()", Test_Normalize_Point);
test("DeLineChart.Parse_X_Value()", Test_Parse_X_Value);
test("DeLineChart.Get_Normalized_Series()", Test_Get_Normalized_Series);
test("DeLineChart.Calc_Bar_Step()", Test_Calc_Bar_Step);
test("DeLineChart.Set_Bounds()", Test_Set_Bounds);
test("DeLineChart.Map_Data_To_SVG_Point()", Test_Map_Data_To_SVG_Point);
test("DeLineChart.Map_SVG_Point_To_Data()", Test_Map_SVG_Point_To_Data);
test("DeLineChart.Set_Highlight()", Test_Set_Highlight);
test("DeLineChart.Set_Data_Highlight()", Test_Set_Data_Highlight);
test("DeLineChart.Get_Highlight()", Test_Get_Highlight);
test("DeLineChart.Nearest_Y_For_X()", Test_Nearest_Y_For_X);
test("DeLineChart.Find_Bar_For_X()", Test_Find_Bar_For_X);
test("DeLineChart.Find_Span_For_X()", Test_Find_Span_For_X);
test("DeLineChart.Find_Nearest_Point()", Test_Find_Nearest_Point);
test("DeLineChart.Format_Date()", Test_Format_Date);
test("DeLineChart.Format_X_Value()", Test_Format_X_Value);
test("DeLineChart.Format_Y_Value()", Test_Format_Y_Value);
test("DeLineChart.Calc_View_Box()", Test_Calc_View_Box);
test("DeLineChart.Calc_Y_Tick_Values()", Test_Calc_Y_Tick_Values);
test("DeLineChart.Calc_X_Ticks()", Test_Calc_X_Ticks);
test("DeLineChart.On_SVG_Click()", Test_On_SVG_Click);
test("DeLineChart.Render()", Test_Render);
test("DeLineChart.Render_Chart()", Test_Render_Chart);
test("DeLineChart.Render_Bars()", Test_Render_Bars);
test("DeLineChart.Render_Spans()", Test_Render_Spans);

function Create_Mounted_Chart(attrs = {}, width = 600, height = 300)
{
  const chart = new DeLineChart();
  chart.isConnected = true;
  chart.clientWidth = width;
  chart.clientHeight = height;

  for (const key in attrs)
  {
    chart.setAttribute(key, attrs[key]);
  }

  chart.Render();
  if (chart.svg)
  {
    chart.svg.clientWidth = width;
    chart.svg.clientHeight = height;
  }

  return chart;
}

function Test_Constructor()
{
  const chart = new DeLineChart();
  assert.strictEqual(DeLineChart.tname, "de-line-chart");
  assert.strictEqual(customElements.get("de-line-chart"), DeLineChart);
  assert.strictEqual(typeof chart.On_SVG_Click, "function");
  assert.strictEqual(typeof chart.On_Resize, "function");
  assert.strictEqual(chart.data_bounds, null);
  assert.strictEqual(chart.items, null);
}

function Test_ConnectedCallback()
{
  const chart = new DeLineChart();
  let render_called = false;
  let observe_called = false;
  chart.Render = () => { render_called = true; };
  chart.Observe_Resize = () => { observe_called = true; };

  chart.connectedCallback();
  assert.strictEqual(render_called, true);
  assert.strictEqual(observe_called, true);
}

function Test_DisconnectedCallback()
{
  const chart = new DeLineChart();
  let disconnected = false;
  chart.resize_observer = { disconnect: () => { disconnected = true; } };

  chart.disconnectedCallback();
  assert.strictEqual(disconnected, true);
  assert.strictEqual(chart.resize_observer, null);
}

function Test_AttributeChangedCallback()
{
  const chart = Create_Mounted_Chart({ title: "Initial" });
  chart.attributeChangedCallback("title", "Initial", "Updated Title");
  assert.strictEqual(chart.title_elem.innerHTML, "Updated Title");

  let render_chart_calls = 0;
  chart.Render_Chart = () => { render_chart_calls++; };

  chart.attributeChangedCallback("chart-type", "smooth", "bar");
  assert.strictEqual(render_chart_calls, 1);

  // No re-render when value unchanged
  chart.attributeChangedCallback("chart-type", "bar", "bar");
  assert.strictEqual(render_chart_calls, 1);
}

function Test_Get_Chart_Type()
{
  const chart = new DeLineChart();
  assert.strictEqual(chart.Get_Chart_Type(), "smooth");

  chart.setAttribute("chart-type", "line");
  assert.strictEqual(chart.Get_Chart_Type(), "line");

  chart.setAttribute("chart-type", "bar");
  assert.strictEqual(chart.Get_Chart_Type(), "bar");

  chart.setAttribute("chart-type", "column");
  assert.strictEqual(chart.Get_Chart_Type(), "bar");

  chart.setAttribute("chart-type", "span");
  assert.strictEqual(chart.Get_Chart_Type(), "span");

  chart.setAttribute("chart-type", "unknown");
  assert.strictEqual(chart.Get_Chart_Type(), "smooth");
}

function Test_Get_Series_Map()
{
  const chart = new DeLineChart();

  // Empty / null
  assert.deepStrictEqual(chart.Get_Series_Map(), {});

  // Plain array wraps under "default"
  const arr = [{ x: 1, y: 10 }, { x: 2, y: 20 }];
  chart.data = arr;
  assert.deepStrictEqual(chart.Get_Series_Map(), { default: arr });

  // Keyed object preserved
  const obj = { views: arr };
  chart.data = obj;
  assert.strictEqual(chart.Get_Series_Map(), obj);

  // Empty array returns empty map
  chart.data = [];
  assert.deepStrictEqual(chart.Get_Series_Map(), {});
}

function Test_Normalize_Point()
{
  const chart = new DeLineChart();
  const pt1 = chart.Normalize_Point({ x: 10, y: 25 });
  assert.strictEqual(pt1.x, 10);
  assert.strictEqual(pt1.y, 25);

  // Custom field names with YYYY-MM-DD date string
  chart.setAttribute("name-x", "date");
  chart.setAttribute("name-y", "views");
  const pt2 = chart.Normalize_Point({ date: "2026-12-25", views: "42" });
  assert.strictEqual(Number.isFinite(pt2.x), true);
  assert.strictEqual(pt2.y, 42);

  // Invalid values return null
  assert.strictEqual(chart.Normalize_Point({ date: "not-a-date", views: 5 }), null);
  assert.strictEqual(chart.Normalize_Point(null), null);
}

function Test_Parse_X_Value()
{
  assert.strictEqual(DeLineChart.Parse_X_Value(12345), 12345);
  assert.strictEqual(DeLineChart.Parse_X_Value("987.5"), 987.5);

  const d = new Date(2026, 11, 30);
  assert.strictEqual(DeLineChart.Parse_X_Value(d), d.getTime());

  const local_day = DeLineChart.Parse_X_Value("2026-12-30");
  assert.strictEqual(new Date(local_day).getFullYear(), 2026);
  assert.strictEqual(new Date(local_day).getMonth(), 11);
  assert.strictEqual(new Date(local_day).getDate(), 30);

  assert.strictEqual(Number.isNaN(DeLineChart.Parse_X_Value("invalid")), true);
}

function Test_Get_Normalized_Series()
{
  const chart = new DeLineChart();
  chart.data =
  [
    { x: 30, y: 3 },
    { x: 10, y: 1 },
    { x: 20, y: 2 }
  ];

  const norm = chart.Get_Normalized_Series();
  assert.deepStrictEqual(norm.default.map(p => p.x), [10, 20, 30]);
  assert.deepStrictEqual(norm.default.map(p => p.y), [1, 2, 3]);
}

function Test_Calc_Bar_Step()
{
  const chart = new DeLineChart();

  // Inferred from minimum positive X difference
  const step_inferred = chart.Calc_Bar_Step([{ x: 100, y: 5 }, { x: 200, y: 8 }, { x: 400, y: 2 }]);
  assert.strictEqual(step_inferred, 100);

  // Single point falls back to 1
  assert.strictEqual(chart.Calc_Bar_Step([{ x: 100, y: 5 }]), 1);

  // Explicit timespan_millis overrides inference
  chart._timespan_millis = 86400000;
  assert.strictEqual(chart.Calc_Bar_Step([{ x: 100, y: 5 }, { x: 200, y: 8 }]), 86400000);
}

function Test_Set_Bounds()
{
  // Scenario 1: Line chart preserves data min/max
  const line_chart = Create_Mounted_Chart({ "chart-type": "line" });
  line_chart.data = { s1: [{ x: 10, y: 20 }, { x: 50, y: 80 }] };
  line_chart.Set_Bounds();
  assert.strictEqual(line_chart.data_bounds.min_x, 10);
  assert.strictEqual(line_chart.data_bounds.max_x, 50);
  assert.strictEqual(line_chart.data_bounds.min_y, 20);
  assert.strictEqual(line_chart.data_bounds.max_y, 80);

  // Scenario 2: Bar chart anchors min_y at 0 and pads max_x by step_x
  const bar_chart = Create_Mounted_Chart({ "chart-type": "bar" });
  bar_chart.data = [{ x: 10, y: 20 }, { x: 20, y: 50 }];
  bar_chart.Set_Bounds();
  assert.strictEqual(bar_chart.data_bounds.min_y, 0);
  assert.strictEqual(bar_chart.data_bounds.max_y, 50);
  assert.strictEqual(bar_chart.data_bounds.step_x, 10);
  assert.strictEqual(bar_chart.data_bounds.max_x, 30);

  // Scenario 3: Span chart extends max_x by duration y
  const span_chart = Create_Mounted_Chart({ "chart-type": "span" });
  span_chart.data = [{ x: 100, y: 40 }, { x: 120, y: 60 }];
  span_chart.Set_Bounds();
  assert.strictEqual(span_chart.data_bounds.min_x, 100);
  assert.strictEqual(span_chart.data_bounds.max_x, 180);

  // Scenario 4: Empty data sets bounds to null
  bar_chart.data = [];
  bar_chart.Set_Bounds();
  assert.strictEqual(bar_chart.data_bounds, null);
}

function Test_Map_Data_To_SVG_Point()
{
  const chart = Create_Mounted_Chart({ "chart-type": "line", "hide-labels": "" }, 420, 220);
  chart.data = { s1: [{ x: 0, y: 0 }, { x: 100, y: 50 }] };
  chart.Set_Bounds();

  const mid = chart.Map_Data_To_SVG_Point({ x: 50, y: 25 });
  assert.strictEqual(mid.x, chart.plot_width / 2);
  assert.strictEqual(mid.y, chart.plot_height / 2);

  // Zero-range guard (single point / flat values must not produce NaN)
  chart.data = { s1: [{ x: 42, y: 0 }] };
  chart.Set_Bounds();
  const flat_pt = chart.Map_Data_To_SVG_Point({ x: 42, y: 0 });
  assert.strictEqual(flat_pt.x, 0);
  assert.strictEqual(flat_pt.y, 0);
}

function Test_Map_SVG_Point_To_Data()
{
  const chart = Create_Mounted_Chart({ "chart-type": "line", "hide-labels": "" }, 420, 220);
  chart.data = { s1: [{ x: 10, y: 100 }, { x: 110, y: 200 }] };
  chart.Set_Bounds();

  const data_pt = chart.Map_SVG_Point_To_Data({ x: chart.plot_width / 2, y: chart.plot_height / 2 });
  assert.strictEqual(data_pt.x, 60);
  assert.strictEqual(data_pt.y, 150);
}

function Test_Set_Highlight()
{
  const chart = Create_Mounted_Chart({ "chart-type": "line" });
  chart.items = { s1: [{ x: 0, y: 10 }, { x: 100, y: 20 }] };

  chart.Set_Highlight({ x1: 10, x2: 60 });
  assert.strictEqual(chart.highlight.classList.contains("on"), true);
  assert.strictEqual(chart.highlight.getAttribute("x"), "10");
  assert.strictEqual(chart.highlight.getAttribute("width"), "50");

  chart.Set_Highlight(null);
  assert.strictEqual(chart.highlight.classList.contains("on"), false);
}

function Test_Set_Data_Highlight()
{
  const chart = Create_Mounted_Chart({ "chart-type": "line" });
  chart.items = { s1: [{ x: 0, y: 10 }, { x: 100, y: 20 }] };

  chart.Set_Data_Highlight({ x1: 25, x2: 75 });
  const h = chart.Get_Highlight();
  assert.ok(h);
  assert.strictEqual(Math.round(h.x1), Math.round(chart.plot_width * 0.25));
  assert.strictEqual(Math.round(h.x2), Math.round(chart.plot_width * 0.75));

  chart.Set_Data_Highlight(null);
  assert.strictEqual(chart.Get_Highlight(), null);
}

function Test_Get_Highlight()
{
  const chart = Create_Mounted_Chart({ "chart-type": "line" });
  chart.items = { s1: [{ x: 0, y: 10 }, { x: 100, y: 20 }] };

  assert.strictEqual(chart.Get_Highlight(), null);

  chart.highlight_start = 20;
  chart.highlight_end = 80;
  const h = chart.Get_Highlight();
  assert.ok(h);
  assert.strictEqual(Math.round(h.x1), Math.round(chart.plot_width * 0.2));
  assert.strictEqual(Math.round(h.x2), Math.round(chart.plot_width * 0.8));
}

function Test_Nearest_Y_For_X()
{
  const chart = new DeLineChart();
  const series = [{ x: 10, y: 1 }, { x: 30, y: 5 }, { x: 50, y: 9 }];

  assert.deepStrictEqual(chart.Nearest_Y_For_X(series, 26), { x: 30, y: 5 });
  assert.strictEqual(chart.Nearest_Y_For_X([], 26), null);
}

function Test_Find_Bar_For_X()
{
  const chart = Create_Mounted_Chart({ "chart-type": "bar" });
  chart.items = [{ x: 0, y: 10 }, { x: 10, y: 25 }, { x: 20, y: 15 }];
  const series = chart.Get_Normalized_Series().default;

  assert.deepStrictEqual(chart.Find_Bar_For_X(series, 14), { x: 10, y: 25 });
  assert.deepStrictEqual(chart.Find_Bar_For_X(series, 29), { x: 20, y: 15 });
  assert.deepStrictEqual(chart.Find_Bar_For_X(series, 50), { x: 20, y: 15 });
}

function Test_Find_Span_For_X()
{
  const chart = Create_Mounted_Chart({ "chart-type": "span" });
  chart.items = [{ x: 100, y: 30 }, { x: 200, y: 50 }];
  const series = chart.Get_Normalized_Series().default;

  assert.deepStrictEqual(chart.Find_Span_For_X(series, 225), { x: 200, y: 50 });
  assert.deepStrictEqual(chart.Find_Span_For_X(series, 110), { x: 100, y: 30 });
}

function Test_Find_Nearest_Point()
{
  const chart = new DeLineChart();
  chart.data =
  {
    a: [{ x: 0, y: 0 }, { x: 10, y: 10 }],
    b: [{ x: 5, y: 6 }]
  };

  assert.deepStrictEqual(chart.Find_Nearest_Point(5, 5), { x: 5, y: 6, series: "b" });
}

function Test_Format_Date()
{
  const chart = new DeLineChart();
  const ts = new Date(2026, 11, 25, 14, 30, 0).getTime();

  assert.ok(chart.Format_Date(ts, "year").includes("2026"));
  assert.ok(chart.Format_Date(ts, "month").includes("2026"));
  assert.ok(chart.Format_Date(ts, "day").includes("25"));
  assert.ok(chart.Format_Date(ts, "all").length > 0);
}

function Test_Format_X_Value()
{
  const chart = new DeLineChart();
  assert.strictEqual(chart.Format_X_Value(1200), (1200).toLocaleString());

  chart.date_format = "year";
  const ts = new Date(2026, 5, 1).getTime();
  assert.ok(chart.Format_X_Value(ts).includes("2026"));

  chart.x_format_fn = (val) => `X=${val}`;
  assert.strictEqual(chart.Format_X_Value(7), "X=7");
}

function Test_Format_Y_Value()
{
  const chart = new DeLineChart();
  assert.strictEqual(chart.Format_Y_Value(42.5), "42.5");

  chart.y_format_fn = (val) => `${val} views`;
  assert.strictEqual(chart.Format_Y_Value(10), "10 views");
}

function Test_Calc_View_Box()
{
  const chart = Create_Mounted_Chart({ "hide-labels": "" }, 500, 250);
  const vb_plain = chart.Calc_View_Box();
  assert.strictEqual(vb_plain.w, 500);
  assert.strictEqual(vb_plain.h, 250);
  assert.strictEqual(vb_plain.x, -20);
  assert.strictEqual(vb_plain.y, -20);

  // Enabling ticks reserves extra left/bottom padding
  chart.setAttribute("show-ticks", "");
  const vb_ticks = chart.Calc_View_Box();
  assert.ok(vb_ticks.x < vb_plain.x);
  assert.ok(vb_ticks.y < vb_plain.y);
}

function Test_Calc_Y_Tick_Values()
{
  const chart = Create_Mounted_Chart({ "chart-type": "bar", "show-ticks": "" });
  chart.items = [{ x: 1, y: 12 }, { x: 2, y: 95 }];

  const ticks = chart.Calc_Y_Tick_Values();
  assert.ok(ticks.length >= 2);
  assert.strictEqual(ticks[0], 0);
  assert.ok(ticks[ticks.length - 1] <= 100);
}

function Test_Calc_X_Ticks()
{
  const chart = Create_Mounted_Chart({ "chart-type": "bar", "x-ticks": "4" });
  const points = [];
  for (let i = 0; i < 14; i++)
  {
    points.push({ x: i * 10, y: i + 1 });
  }
  chart.items = points;

  const ticks = chart.Calc_X_Ticks(chart.Get_Normalized_Series());
  assert.ok(ticks.length > 0 && ticks.length <= 4);
}

function Test_On_SVG_Click()
{
  // Scenario 1: Bar chart resolves clicked bar bucket
  const chart = Create_Mounted_Chart({ "chart-type": "bar", "hide-labels": "" }, 420, 220);
  chart.items = [{ x: 0, y: 10 }, { x: 10, y: 40 }];

  let selected_detail = null;
  chart.addEventListener("point-selected", (e) => { selected_detail = e.detail; });

  const vb = chart.Calc_View_Box();
  const second_bar_svg_x = chart.plot_width * 0.75;
  const click_client_x = ((second_bar_svg_x - vb.x) / vb.w) * chart.clientWidth;

  chart.svg.dispatchEvent({ type: "click", clientX: click_client_x, clientY: 100 });
  assert.deepStrictEqual(selected_detail, { default: { x: 10, y: 40 } });

  // Scenario 2: Line chart resolves nearest point per series
  const line_chart = Create_Mounted_Chart({ "chart-type": "line", "hide-labels": "" }, 420, 220);
  line_chart.items = { s1: [{ x: 0, y: 5 }, { x: 100, y: 50 }] };

  let line_detail = null;
  line_chart.addEventListener("point-selected", (e) => { line_detail = e.detail; });

  const line_vb = line_chart.Calc_View_Box();
  const line_click_x = ((line_chart.plot_width - line_vb.x) / line_vb.w) * line_chart.clientWidth;
  line_chart.svg.dispatchEvent({ type: "click", clientX: line_click_x, clientY: 100 });
  assert.strictEqual(line_detail.s1.y, 50);

  // Scenario 3: Span chart resolves clicked span interval
  const span_chart = Create_Mounted_Chart({ "chart-type": "span", "hide-labels": "" }, 420, 220);
  span_chart.items = [{ x: 0, y: 40 }, { x: 60, y: 40 }];

  let span_detail = null;
  span_chart.addEventListener("point-selected", (e) => { span_detail = e.detail; });

  const span_vb = span_chart.Calc_View_Box();
  const span_click_x = ((span_chart.plot_width * 0.8 - span_vb.x) / span_vb.w) * span_chart.clientWidth;
  span_chart.svg.dispatchEvent({ type: "click", clientX: span_click_x, clientY: 100 });
  assert.deepStrictEqual(span_detail, { default: { x: 60, y: 40 } });
}

function Test_Render()
{
  const chart = Create_Mounted_Chart({ title: "Daily Views" });
  assert.ok(chart.svg);
  assert.ok(chart.chart_elems);
  assert.ok(chart.title_elem);
  assert.strictEqual(chart.title_elem.textContent, "Daily Views");
}

function Test_Render_Chart()
{
  // Scenario 1: Smooth line with data points
  const chart = Create_Mounted_Chart({ "chart-type": "smooth", "data-points": "" });
  chart.items = { s1: [{ x: 1, y: 10 }, { x: 2, y: 30 }, { x: 3, y: 20 }] };

  const paths = chart.chart_elems.querySelectorAll(".data-line");
  const circles = chart.chart_elems.querySelectorAll(".data-point");
  assert.strictEqual(paths.length, 1);
  assert.ok(paths[0].getAttribute("d").includes("C "));
  assert.strictEqual(circles.length, 3);

  // Scenario 2: Switch to bar mode with ticks and gridlines
  chart.setAttribute("chart-type", "bar");
  chart.setAttribute("show-ticks", "");
  chart.setAttribute("show-grid", "");
  chart.Render_Chart();

  assert.strictEqual(chart.chart_elems.querySelectorAll(".data-bar").length, 3);
  assert.ok(chart.chart_elems.querySelectorAll(".tick-x-label").length >= 1);
  assert.ok(chart.chart_elems.querySelectorAll(".tick-y-label").length >= 1);
  assert.ok(chart.chart_elems.querySelectorAll(".grid-line").length >= 1);

  // Scenario 3: Clearing data via value alias empties chart elements
  chart.value = null;
  assert.strictEqual(chart.chart_elems.children.length, 0);
  assert.strictEqual(chart.data_bounds, null);
}

function Test_Render_Bars()
{
  const chart = Create_Mounted_Chart({ "chart-type": "bar", "bar-gap": "0.2" });
  chart.items =
  {
    desktop: [{ x: 1, y: 40 }, { x: 2, y: 80 }],
    mobile: [{ x: 1, y: 20 }, { x: 2, y: 60 }]
  };

  const bars = chart.chart_elems.querySelectorAll(".data-bar");
  assert.strictEqual(bars.length, 4);

  // Grouped bars in the same bucket sit side-by-side without overlap
  const b0_x = Number(bars[0].getAttribute("x"));
  const b0_w = Number(bars[0].getAttribute("width"));
  const b2_x = Number(bars[2].getAttribute("x"));
  assert.ok(b2_x >= b0_x + b0_w - 1e-6);

  // Series colors use CSS variables --c0 and --c1
  assert.strictEqual(bars[0].style.fill, "var(--c0)");
  assert.strictEqual(bars[2].style.fill, "var(--c1)");

  // Tooltip <title> element attached to each bar
  const title_elem = bars[0].querySelector("title");
  assert.ok(title_elem && title_elem.textContent.includes("40"));
}

function Test_Render_Spans()
{
  const chart = Create_Mounted_Chart({ "chart-type": "span", "span-height": "30", "name-x": "date", "name-y": "duration_millis" });
  chart.value =
  [
    { date: 1000, duration_millis: 500 },
    { date: 2000, duration_millis: 1000 }
  ];

  const spans = chart.chart_elems.querySelectorAll(".data-span");
  assert.strictEqual(spans.length, 2);
  assert.strictEqual(Number(spans[0].getAttribute("height")), 30);
  assert.ok(Number(spans[1].getAttribute("width")) > Number(spans[0].getAttribute("width")));
  assert.strictEqual(spans[0].style.fill, "var(--c0)");
}
