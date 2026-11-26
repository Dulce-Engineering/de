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
    response_size_chk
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
    stats_table.classList.add("hidden");
    no_stats_elem.classList.remove("hidden");
    return;
  }

  const tag_stats = [];
  const max_by_metric =
  {
    total_tokens: 0,
    execution_time: 0,
    response_size: 0
  };

  for (const tag of tags)
  {
    const values = {};
    for (const metric of selected_metrics)
    {
      const stat_val = await ctx.AI.Select_Stat(ctx, start_date, end_date, tag, metric.key);
      values[metric.key] = stat_val;
      if (stat_val > max_by_metric[metric.key])
      {
        max_by_metric[metric.key] = stat_val;
      }
    }
    tag_stats.push({ tag, values });
  }

  if (curr_seq !== render_seq) return;

  stats_tbody.replaceChildren();
  stats_table.classList.remove("hidden");
  no_stats_elem.classList.add("hidden");

  for (const item of tag_stats)
  {
    const row_elem = Render_Tag_Row(item, selected_metrics, max_by_metric);
    stats_tbody.appendChild(row_elem);
  }
}

/**
 * Creates a table row element for a single usage tag with left-aligned bar charts for selected metrics.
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

  const chart_list = document.createElement("div");
  chart_list.className = "bar-chart-list";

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
    bar_fill.title = `${metric.label}: ${val.toLocaleString()} ${metric.unit}`;
    bar_track.appendChild(bar_fill);

    const bar_label = document.createElement("span");
    bar_label.className = "bar-label";
    bar_label.textContent = `${metric.label}: ${val.toLocaleString()} ${metric.unit}`;

    bar_row.appendChild(bar_track);
    bar_row.appendChild(bar_label);
    chart_list.appendChild(bar_row);
  }

  charts_td.appendChild(chart_list);
  tr.appendChild(charts_td);

  return tr;
}
