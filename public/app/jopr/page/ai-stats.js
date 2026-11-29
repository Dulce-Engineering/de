import New_Ctx from "../lib/ctx.js?v=2";

const STAT_METRICS =
[
  {
    key: "total_tokens",
    label: "Total Tokens",
    unit: "tokens",
    checkbox_id: "total_tokens_chk"
  },
  {
    key: "execution_time",
    label: "Execution Time",
    unit: "ms",
    checkbox_id: "execution_time_chk"
  },
  {
    key: "response_size",
    label: "Response Size",
    unit: "chars",
    checkbox_id: "response_size_chk"
  },
  {
    key: "call_count",
    label: "Call Count",
    unit: "calls",
    checkbox_id: "call_count_chk"
  }
];

let render_seq = 0;

Main();

/**
 * Initializes the AI Usage Statistics page, binds filter listeners, and renders the initial charts.
 *
 * @returns {Promise<void>}
 */
async function Main()
{
  const ctx = await New_Ctx();

  const filter_inputs =
  [
    start_date_input,
    end_date_input,
    total_tokens_chk,
    execution_time_chk,
    response_size_chk,
    call_count_chk
  ];

  for (const input_elem of filter_inputs)
  {
    input_elem.addEventListener("change", () => On_Change_Filter(ctx));
  }

  await Render_Stats(ctx);
}

/**
 * Event handler invoked when any date or metric filter option changes.
 *
 * @param {import("../lib/ctx.js").Context} ctx - Application context.
 * @returns {Promise<void>}
 */
async function On_Change_Filter(ctx)
{
  await Render_Stats(ctx);
}

/**
 * Queries unique usage tags and cumulative statistics for the active filters and renders the bar charts.
 *
 * @param {import("../lib/ctx.js").Context} ctx - Application context.
 * @returns {Promise<void>}
 */
async function Render_Stats(ctx)
{
  const curr_seq = ++render_seq;
  const start_date = start_date_input.value || null;
  const end_date = end_date_input.value || null;
  const selected_metrics = STAT_METRICS.filter(m => document.getElementById(m.checkbox_id)?.checked);

  const tags = await ctx.AI.Select_Tags(ctx);
  if (curr_seq !== render_seq) return;

  if (!tags || tags.length === 0)
  {
    stats_tbody.replaceChildren();
    stats_tfoot.replaceChildren();
    stats_table.classList.add("hidden");
    no_stats_elem.classList.remove("hidden");
    return;
  }

  const tag_stats = [];
  const max_by_metric =
  {
    total_tokens: 0,
    execution_time: 0,
    response_size: 0,
    call_count: 0
  };
  const combined_totals =
  {
    total_tokens: 0,
    execution_time: 0,
    response_size: 0,
    call_count: 0,
    expected_cost: 0
  };

  for (const tag of tags)
  {
    const values = {};
    for (const metric of selected_metrics)
    {
      const stat_val = await ctx.AI.Select_Stat(ctx, start_date, end_date, tag, metric.key);
      values[metric.key] = stat_val;
      combined_totals[metric.key] += stat_val;
      if (stat_val > max_by_metric[metric.key])
      {
        max_by_metric[metric.key] = stat_val;
      }

      if (metric.key === "total_tokens")
      {
        const cost_val = await ctx.AI.Select_Stat(ctx, start_date, end_date, tag, "cost");
        values.expected_cost = cost_val;
        combined_totals.expected_cost += cost_val;
      }
    }
    tag_stats.push({ tag, values });
  }

  if (curr_seq !== render_seq) return;

  stats_tbody.replaceChildren();
  stats_tfoot.replaceChildren();
  stats_table.classList.remove("hidden");
  no_stats_elem.classList.add("hidden");

  for (const item of tag_stats)
  {
    const row_elem = Render_Tag_Row(item, selected_metrics, max_by_metric);
    stats_tbody.appendChild(row_elem);
  }

  const footer_row = Render_Footer_Row(combined_totals, selected_metrics);
  stats_tfoot.appendChild(footer_row);
}

/**
 * Creates a table row element for a single usage tag with left-aligned bar charts and a separate labels column.
 *
 * @param {{ tag: string, values: Object.<string, number> }} item - Tag and calculated metric values.
 * @param {Array<{ key: string, label: string, unit: string }>} selected_metrics - Active metric definitions.
 * @param {Object.<string, number>} max_by_metric - Maximum value per metric across all tags for scaling.
 * @returns {HTMLTableRowElement}
 */
function Render_Tag_Row(item, selected_metrics, max_by_metric)
{
  const tr = document.createElement("tr");

  const tag_td = document.createElement("td");
  tag_td.className = "tag-cell";
  tag_td.textContent = item.tag;
  tr.appendChild(tag_td);

  const charts_td = document.createElement("td");
  charts_td.className = "charts-cell";

  const labels_td = document.createElement("td");
  labels_td.className = "labels-cell";

  const chart_list = document.createElement("div");
  chart_list.className = "bar-chart-list";

  const label_list = document.createElement("div");
  label_list.className = "bar-label-list";

  for (const metric of selected_metrics)
  {
    const val = item.values[metric.key] || 0;
    const max_val = max_by_metric[metric.key] || 0;
    const width_pct = max_val > 0 ? Math.max(1, Math.round((val / max_val) * 100)) : 0;

    const bar_row = document.createElement("div");
    bar_row.className = "bar-row";

    const bar_track = document.createElement("div");
    bar_track.className = "bar-track";

    const bar_fill = document.createElement("div");
    bar_fill.className = `bar-fill ${metric.key}`;
    bar_fill.style.width = `${width_pct}%`;

    const label_text = Format_Metric_Label(metric, val, item.values.expected_cost);
    bar_fill.title = label_text;
    bar_track.appendChild(bar_fill);

    bar_row.appendChild(bar_track);
    chart_list.appendChild(bar_row);

    const bar_label = document.createElement("span");
    bar_label.className = "bar-label";
    bar_label.textContent = label_text;
    label_list.appendChild(bar_label);
  }

  charts_td.appendChild(chart_list);
  labels_td.appendChild(label_list);
  tr.appendChild(charts_td);
  tr.appendChild(labels_td);

  return tr;
}

/**
 * Creates the footer table row displaying combined totals for all currently selected metrics.
 *
 * @param {Object.<string, number>} combined_totals - Combined sum per metric key across all tags.
 * @param {Array<{ key: string, label: string, unit: string }>} selected_metrics - Active metric definitions.
 * @returns {HTMLTableRowElement}
 */
function Render_Footer_Row(combined_totals, selected_metrics)
{
  const tr = document.createElement("tr");
  tr.className = "totals-row";

  const title_td = document.createElement("td");
  title_td.className = "tag-cell";
  title_td.textContent = "Totals";
  tr.appendChild(title_td);

  const empty_charts_td = document.createElement("td");
  empty_charts_td.className = "charts-cell";
  tr.appendChild(empty_charts_td);

  const totals_td = document.createElement("td");
  totals_td.className = "labels-cell";

  const label_list = document.createElement("div");
  label_list.className = "bar-label-list";

  for (const metric of selected_metrics)
  {
    const val = combined_totals[metric.key] || 0;
    const label_text = Format_Metric_Label(metric, val, combined_totals.expected_cost);

    const bar_label = document.createElement("span");
    bar_label.className = "bar-label";
    bar_label.textContent = label_text;
    label_list.appendChild(bar_label);
  }

  totals_td.appendChild(label_list);
  tr.appendChild(totals_td);

  return tr;
}

/**
 * Formats a metric's display label string (including expected cost when the metric is total_tokens).
 *
 * @param {{ key: string, label: string, unit: string }} metric - Metric definition.
 * @param {number} val - Numeric value for the metric.
 * @param {number} [expected_cost=0] - Expected USD cost (used for total_tokens).
 * @returns {string} Formatted metric label string.
 */
function Format_Metric_Label(metric, val, expected_cost = 0)
{
  let label_text = `${metric.label}: ${val.toLocaleString()} ${metric.unit}`;
  if (metric.key === "total_tokens")
  {
    const cost_str = Format_Cost(expected_cost || 0);
    label_text += ` (${cost_str})`;
  }
  return label_text;
}

/**
 * Formats an expected USD cost value for display next to token totals.
 *
 * @param {number} cost_usd - Cost in USD.
 * @returns {string} Formatted USD currency string.
 */
function Format_Cost(cost_usd)
{
  return "$" + Number(cost_usd || 0).toFixed(4);
}
