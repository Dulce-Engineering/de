/**
 * SeatingImageRenderer generates high-resolution PNG images of Event Cinemas
 * IMAX Sydney seating availability modeled on Event Cinemas' seating chart.
 */
class SeatingImageRenderer
{
  static CANVAS_WIDTH = 1080;
  static DEVICE_SCALE = 2;

  static COLOR_BG = "#ffffff";
  static COLOR_BANNER_START = "#141821";
  static COLOR_BANNER_END = "#0b2545";
  static COLOR_IMAX_BLUE = "#0072ce";
  static COLOR_AVAIL = "#c8c8c8";
  static COLOR_AVAIL_LIGHT = "#d6d6d6";
  static COLOR_BOOKED = "#d71920";
  static COLOR_BOOKED_SOFT = "#eb7a7e";
  static COLOR_ICON_DARK = "#4a4a4a";
  static COLOR_ICON_LIGHT = "#ffffff";
  static COLOR_TEXT_DARK = "#222222";
  static COLOR_TEXT_MUTED = "#666666";
  static COLOR_BORDER_LIGHT = "#e2e5ea";

  /**
   * Formats an Event Cinemas ISO local timestamp (e.g. "2026-12-19T21:30") into a readable label.
   * @param {string} start_time_str - ISO local datetime string.
   * @returns {string} Formatted date and time (e.g. "Sat 19 Dec, 9:30 PM").
   */
  static Format_Session_Time(start_time_str)
  {
    let res = start_time_str || "";

    if (typeof start_time_str === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(start_time_str))
    {
      const parts = start_time_str.split("T");
      const [year, month, day] = parts[0].split("-").map(Number);
      const [hour, minute] = parts[1].split(":").map(Number);
      const dt = new Date(year, month - 1, day, hour, minute);

      const day_names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const h12 = hour % 12 === 0 ? 12 : hour % 12;
      const ampm = hour >= 12 ? "PM" : "AM";
      const min_str = String(minute).padStart(2, "0");

      res = `${day_names[dt.getDay()]} ${day} ${month_names[month - 1]}, ${h12}:${min_str} ${ampm}`;
    }

    return res;
  }

  /**
   * Groups consecutive multi-seat packages (Couples Seat = 2 cols, Private Box = 4 cols) into render units.
   * @param {Array<object>} seats - Normalized row seat list.
   * @returns {Array<object>} Grouped render items with column index and span.
   */
  static Group_Row_Seats(seats)
  {
    const items = [];
    let col = 0;

    while (col < seats.length)
    {
      const seat = seats[col];
      if (!seat || seat.kind === "spacer")
      {
        col += 1;
      }
      else if (seat.kind === "boxpod")
      {
        let span = 1;
        while (
          col + span < seats.length
          && span < 4
          && seats[col + span].kind === "boxpod"
        )
        {
          span += 1;
        }
        const group_seats = seats.slice(col, col + span);
        const any_available = group_seats.some(s => s.is_available);
        items.push(
        {
          col,
          span,
          kind: "boxpod",
          is_available: any_available,
          is_double_height: true,
          seats: group_seats
        });
        col += span;
      }
      else if (seat.kind === "doublerec")
      {
        let span = 1;
        const next_seat = seats[col + 1];
        if (next_seat && next_seat.kind === "doublerec")
        {
          const is_related = Array.isArray(seat.related_seats)
            && seat.related_seats.includes(next_seat.seat_name);
          if (is_related || !Array.isArray(seat.related_seats) || seat.related_seats.length === 0)
          {
            span = 2;
          }
        }
        const group_seats = seats.slice(col, col + span);
        const any_available = group_seats.some(s => s.is_available);
        items.push(
        {
          col,
          span,
          kind: "doublerec",
          is_available: any_available,
          is_double_height: false,
          seats: group_seats
        });
        col += span;
      }
      else
      {
        items.push(
        {
          col,
          span: 1,
          kind: seat.kind,
          is_available: seat.is_available,
          is_double_height: seat.is_double_height,
          seats: [seat]
        });
        col += 1;
      }
    }

    return items;
  }

  /**
   * Computes the vertical layout metrics for the seating map canvas.
   * @param {object} seating - Normalized seating payload.
   * @returns {object} Layout metric coordinates and total height.
   */
  static Compute_Layout(seating)
  {
    const width = SeatingImageRenderer.CANVAS_WIDTH;
    const banner_h = 114;
    const screen_section_h = 94;
    const cell_w = 24;
    const cell_h = 24;
    const gap_x = 4;
    const gap_y = 5;
    const aisle_h = 20;
    const double_row_h = 40;
    const max_cols = Math.max(seating.max_cols || 34, 10);
    const grid_w = max_cols * cell_w + (max_cols - 1) * gap_x;
    const label_col_w = 34;
    const grid_left = Math.round((width - grid_w) / 2) + 10;
    const label_x = grid_left - label_col_w;

    const rows = Array.isArray(seating.rows) ? seating.rows : [];
    const row_layouts = [];
    let curr_y = banner_h + screen_section_h;

    for (const row of rows)
    {
      if (row.is_aisle)
      {
        row_layouts.push({ row, y: curr_y, height: aisle_h, is_aisle: true, items: [] });
        curr_y += aisle_h;
      }
      else
      {
        const items = SeatingImageRenderer.Group_Row_Seats(row.seats || []);
        const has_double = items.some(item => item.is_double_height);
        const row_h = has_double ? double_row_h : cell_h;
        row_layouts.push({ row, y: curr_y, height: row_h, is_aisle: false, items });
        curr_y += row_h + gap_y;
      }
    }

    const legend_y = curr_y + 18;
    const legend_h = 74;
    const footer_h = 34;
    const total_h = legend_y + legend_h + footer_h;

    const res =
    {
      width,
      height: total_h,
      banner_h,
      screen_section_h,
      cell_w,
      cell_h,
      gap_x,
      gap_y,
      grid_left,
      grid_w,
      label_x,
      row_layouts,
      legend_y,
      legend_h,
      footer_h
    };
    return res;
  }

  /**
   * Renders a session seating map onto an HTMLCanvasElement and returns PNG outputs.
   * @param {object} session - Session metadata (movie_name, start_time, rating, attributes, id, cinema_name).
   * @param {object} seating - Normalized seating payload from ImaxScraper.
   * @returns {{canvas: HTMLCanvasElement, data_url: string, width: number, height: number}} Rendered image outputs.
   */
  static Render_To_Canvas(session, seating)
  {
    const layout = SeatingImageRenderer.Compute_Layout(seating);
    const scale = SeatingImageRenderer.DEVICE_SCALE;
    const canvas = document.createElement("canvas");
    canvas.width = layout.width * scale;
    canvas.height = layout.height * scale;

    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = SeatingImageRenderer.COLOR_BG;
    ctx.fillRect(0, 0, layout.width, layout.height);

    SeatingImageRenderer.Draw_Header_Banner(ctx, layout, session, seating);
    SeatingImageRenderer.Draw_Screen_Section(ctx, layout);
    SeatingImageRenderer.Draw_Seating_Grid(ctx, layout);
    SeatingImageRenderer.Draw_Legend(ctx, layout);
    SeatingImageRenderer.Draw_Footer(ctx, layout, session, seating);

    const data_url = canvas.toDataURL("image/png");
    const res =
    {
      canvas,
      data_url,
      width: layout.width,
      height: layout.height
    };
    return res;
  }

  /**
   * Draws a rounded rectangle path.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width.
   * @param {number} h - Height.
   * @param {number} r - Corner radius.
   */
  static Path_Rounded_Rect(ctx, x, y, w, h, r)
  {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /**
   * Draws the Event Cinemas IMAX Sydney session header banner at the top of the image.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {object} layout - Layout metrics.
   * @param {object} session - Session metadata.
   * @param {object} seating - Normalized seating payload.
   */
  static Draw_Header_Banner(ctx, layout, session, seating)
  {
    const grad = ctx.createLinearGradient(0, 0, layout.width, layout.banner_h);
    grad.addColorStop(0, SeatingImageRenderer.COLOR_BANNER_START);
    grad.addColorStop(1, SeatingImageRenderer.COLOR_BANNER_END);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, layout.width, layout.banner_h);

    const pad_x = 32;
    const movie_title = (session && session.movie_name) || `IMAX Sydney Session #${seating.session_id}`;
    const rating = (session && session.rating) || "";
    const time_label = session && session.start_time
      ? SeatingImageRenderer.Format_Session_Time(session.start_time)
      : `Session #${seating.session_id}`;
    const cinema_name = (session && session.cinema_name) || "IMAX Sydney";

    ctx.font = "700 24px 'Segoe UI', system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const max_title_w = layout.width - 340;
    let display_title = movie_title;
    while (ctx.measureText(display_title).width > max_title_w && display_title.length > 8)
    {
      display_title = `${display_title.slice(0, -2)}…`;
    }
    ctx.fillText(display_title, pad_x, 32);

    if (rating)
    {
      const title_w = ctx.measureText(display_title).width;
      const badge_x = pad_x + title_w + 10;
      const badge_w = Math.max(24, ctx.measureText(rating).width * 0.55 + 14);
      SeatingImageRenderer.Path_Rounded_Rect(ctx, badge_x, 21, badge_w, 22, 4);
      ctx.fillStyle = "#0088cc";
      ctx.fill();
      ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(rating, badge_x + badge_w / 2, 32.5);
      ctx.textAlign = "left";
    }

    ctx.font = "500 14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText(`${time_label}   •   ${cinema_name}`, pad_x, 58);

    const strip_y = 76;
    const strip_h = 24;
    const strip_w = layout.width - 320;
    SeatingImageRenderer.Path_Rounded_Rect(ctx, pad_x, strip_y, strip_w, strip_h, 4);
    ctx.fillStyle = SeatingImageRenderer.COLOR_IMAX_BLUE;
    ctx.fill();

    ctx.font = "900 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("I M A X", pad_x + 12, strip_y + strip_h / 2 + 0.5);

    const attrs = (session && Array.isArray(session.attributes) && session.attributes.length > 0)
      ? session.attributes
      : ["PRIVATE BOX", "COUPLES", "RECLINER"];
    let pill_x = pad_x + 84;
    ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
    for (const raw_attr of attrs.slice(0, 6))
    {
      const label = String(raw_attr).toUpperCase();
      const text_w = ctx.measureText(label).width;
      const pill_w = text_w + 14;
      if (pill_x + pill_w < pad_x + strip_w - 8)
      {
        SeatingImageRenderer.Path_Rounded_Rect(ctx, pill_x, strip_y + 4, pill_w, 16, 3);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(label, pill_x + pill_w / 2, strip_y + 12.5);
        ctx.textAlign = "left";
        pill_x += pill_w + 6;
      }
    }

    const stats = seating.stats || { available_seats: 0, total_seats: 0, occupancy_pct: 0 };
    const card_w = 224;
    const card_h = 74;
    const card_x = layout.width - pad_x - card_w;
    const card_y = 20;
    SeatingImageRenderer.Path_Rounded_Rect(ctx, card_x, card_y, card_w, card_h, 8);
    ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const avail_color = stats.available_seats > 40
      ? "#4ade80"
      : (stats.available_seats > 0 ? "#fbbf24" : "#f87171");

    ctx.textAlign = "right";
    ctx.font = "800 26px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = avail_color;
    ctx.fillText(`${stats.available_seats}`, card_x + card_w - 16, card_y + 28);

    ctx.textAlign = "left";
    ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("SEATS AVAILABLE", card_x + 14, card_y + 24);

    ctx.font = "500 12px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`of ${stats.total_seats} total (${100 - stats.occupancy_pct}% open)`, card_x + 14, card_y + 46);

    const bar_x = card_x + 14;
    const bar_y = card_y + 58;
    const bar_w = card_w - 28;
    SeatingImageRenderer.Path_Rounded_Rect(ctx, bar_x, bar_y, bar_w, 6, 3);
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    ctx.fill();

    const booked_ratio = stats.total_seats > 0 ? stats.booked_seats / stats.total_seats : 0;
    const fill_w = Math.max(4, Math.round(bar_w * booked_ratio));
    SeatingImageRenderer.Path_Rounded_Rect(ctx, bar_x, bar_y, fill_w, 6, 3);
    ctx.fillStyle = SeatingImageRenderer.COLOR_BOOKED;
    ctx.fill();
  }

  /**
   * Draws the "SELECT YOUR SEATS" heading and trapezoidal cinema screen graphic.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {object} layout - Layout metrics.
   */
  static Draw_Screen_Section(ctx, layout)
  {
    const top_y = layout.banner_h;
    const center_x = layout.width / 2;

    ctx.font = "400 20px 'Segoe UI', 'Arial Narrow', system-ui, sans-serif";
    ctx.fillStyle = SeatingImageRenderer.COLOR_TEXT_DARK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("S E L E C T   Y O U R   S E A T S", center_x, top_y + 24);

    const trap_top_w = 720;
    const trap_bot_w = 646;
    const trap_y = top_y + 42;
    const trap_h = 38;

    const screen_grad = ctx.createLinearGradient(0, trap_y, 0, trap_y + trap_h);
    screen_grad.addColorStop(0, "#d2d4d8");
    screen_grad.addColorStop(0.55, "#eaecf0");
    screen_grad.addColorStop(1, "#ffffff");

    ctx.beginPath();
    ctx.moveTo(center_x - trap_top_w / 2, trap_y);
    ctx.lineTo(center_x + trap_top_w / 2, trap_y);
    ctx.lineTo(center_x + trap_bot_w / 2, trap_y + trap_h);
    ctx.lineTo(center_x - trap_bot_w / 2, trap_y + trap_h);
    ctx.closePath();
    ctx.fillStyle = screen_grad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(center_x - trap_top_w / 2, trap_y);
    ctx.lineTo(center_x + trap_top_w / 2, trap_y);
    ctx.strokeStyle = "#c0c3c8";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#8a8f98";
    ctx.fillText("I M A X   S C R E E N", center_x, trap_y + 16);
  }

  /**
   * Draws all seating rows, row letters, and individual / grouped seats.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {object} layout - Layout metrics.
   */
  static Draw_Seating_Grid(ctx, layout)
  {
    const step_x = layout.cell_w + layout.gap_x;

    for (const row_layout of layout.row_layouts)
    {
      if (!row_layout.is_aisle)
      {
        const row_name = row_layout.row.row_name || "";
        const row_mid_y = row_layout.y + row_layout.height / 2;

        if (row_name)
        {
          ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
          ctx.fillStyle = "#444444";
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(row_name, layout.label_x, row_mid_y);
        }

        for (const item of row_layout.items)
        {
          const x = layout.grid_left + item.col * step_x;
          const y = row_layout.y;
          const w = item.span * layout.cell_w + (item.span - 1) * layout.gap_x;
          const h = row_layout.height;

          SeatingImageRenderer.Draw_Seat_Item(ctx, item, x, y, w, h);
        }
      }
    }
  }

  /**
   * Dispatches drawing for a single seat or grouped package seat.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {object} item - Grouped seat render item.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width.
   * @param {number} h - Height.
   */
  static Draw_Seat_Item(ctx, item, x, y, w, h)
  {
    const is_avail = item.is_available;

    if (item.kind === "boxpod")
    {
      SeatingImageRenderer.Draw_Private_Box(ctx, x, y, w, h, is_avail);
    }
    else if (item.kind === "doublerec")
    {
      SeatingImageRenderer.Draw_Couples_Seat(ctx, x + 2, y, w - 4, h, is_avail);
    }
    else if (item.kind === "club")
    {
      SeatingImageRenderer.Draw_Recliner_Seat(ctx, x, y, w, h, is_avail);
    }
    else if (item.kind === "standard_front")
    {
      SeatingImageRenderer.Draw_Front_View_Seat(ctx, x, y, w, h, is_avail);
    }
    else if (item.kind === "wheelchair")
    {
      SeatingImageRenderer.Draw_Wheelchair_Seat(ctx, x, y, w, h, is_avail);
    }
    else if (item.kind === "companion")
    {
      SeatingImageRenderer.Draw_Companion_Seat(ctx, x, y, w, h, is_avail);
    }
    else
    {
      SeatingImageRenderer.Draw_Standard_Seat(ctx, x, y, w, h, is_avail);
    }
  }

  /**
   * Draws a Standard seat (plain gray when available, crimson red with white X when reserved).
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width.
   * @param {number} h - Height.
   * @param {boolean} is_avail - Whether seat is available.
   */
  static Draw_Standard_Seat(ctx, x, y, w, h, is_avail)
  {
    SeatingImageRenderer.Path_Rounded_Rect(ctx, x, y, w, h, 3.5);
    ctx.fillStyle = is_avail ? SeatingImageRenderer.COLOR_AVAIL : SeatingImageRenderer.COLOR_BOOKED;
    ctx.fill();

    if (!is_avail)
    {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const arm = Math.min(w, h) * 0.19;
      ctx.strokeStyle = SeatingImageRenderer.COLOR_ICON_LIGHT;
      ctx.lineWidth = 1.9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy - arm);
      ctx.lineTo(cx + arm, cy + arm);
      ctx.moveTo(cx + arm, cy - arm);
      ctx.lineTo(cx - arm, cy + arm);
      ctx.stroke();
    }
  }

  /**
   * Draws an eye-with-slash icon used by Front Section View and restricted Couples seats.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} cx - Center X.
   * @param {number} cy - Center Y.
   * @param {number} size - Icon diameter scale.
   * @param {string} stroke_color - Icon stroke/fill color.
   */
  static Draw_Eye_Slash_Icon(ctx, cx, cy, size, stroke_color)
  {
    const rx = size * 0.5;
    const ry = size * 0.3;

    ctx.save();
    ctx.strokeStyle = stroke_color;
    ctx.fillStyle = stroke_color;
    ctx.lineWidth = 1.45;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(cx - rx, cy);
    ctx.quadraticCurveTo(cx, cy - ry * 1.45, cx + rx, cy);
    ctx.quadraticCurveTo(cx, cy + ry * 1.45, cx - rx, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.9, cy - ry * 1.35);
    ctx.lineTo(cx + rx * 0.9, cy + ry * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a Front Section View seat (gray/red rounded square with eye-slash icon).
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width.
   * @param {number} h - Height.
   * @param {boolean} is_avail - Whether seat is available.
   */
  static Draw_Front_View_Seat(ctx, x, y, w, h, is_avail)
  {
    SeatingImageRenderer.Path_Rounded_Rect(ctx, x, y, w, h, 3.5);
    ctx.fillStyle = is_avail ? SeatingImageRenderer.COLOR_AVAIL : SeatingImageRenderer.COLOR_BOOKED;
    ctx.fill();

    const icon_color = is_avail ? SeatingImageRenderer.COLOR_ICON_DARK : SeatingImageRenderer.COLOR_ICON_LIGHT;
    SeatingImageRenderer.Draw_Eye_Slash_Icon(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.62, icon_color);
  }

  /**
   * Draws a Wheelchair accessible seat.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width.
   * @param {number} h - Height.
   * @param {boolean} is_avail - Whether seat is available.
   */
  static Draw_Wheelchair_Seat(ctx, x, y, w, h, is_avail)
  {
    SeatingImageRenderer.Path_Rounded_Rect(ctx, x, y, w, h, 3.5);
    ctx.fillStyle = is_avail ? SeatingImageRenderer.COLOR_AVAIL_LIGHT : SeatingImageRenderer.COLOR_BOOKED;
    ctx.fill();

    const color = is_avail ? "#333333" : SeatingImageRenderer.COLOR_ICON_LIGHT;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const s = Math.min(w, h) / 24;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.6 * s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.arc(cx - 0.8 * s, cy - 5.8 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - 0.8 * s, cy - 3.2 * s);
    ctx.lineTo(cx - 0.8 * s, cy + 1.4 * s);
    ctx.lineTo(cx + 3.8 * s, cy + 1.4 * s);
    ctx.lineTo(cx + 5.2 * s, cy + 5.8 * s);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - 1.2 * s, cy + 2.8 * s, 4.1 * s, 0.25 * Math.PI, 1.55 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a Companion seat (standing companion + wheelchair glyph).
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width.
   * @param {number} h - Height.
   * @param {boolean} is_avail - Whether seat is available.
   */
  static Draw_Companion_Seat(ctx, x, y, w, h, is_avail)
  {
    SeatingImageRenderer.Path_Rounded_Rect(ctx, x, y, w, h, 3.5);
    ctx.fillStyle = is_avail ? SeatingImageRenderer.COLOR_AVAIL_LIGHT : SeatingImageRenderer.COLOR_BOOKED;
    ctx.fill();

    const color = is_avail ? "#333333" : SeatingImageRenderer.COLOR_ICON_LIGHT;
    const muted = is_avail ? "#888888" : "rgba(255, 255, 255, 0.55)";
    const cx = x + w / 2;
    const cy = y + h / 2;
    const s = Math.min(w, h) / 24;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.arc(cx - 4.4 * s, cy - 5.5 * s, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 4.4 * s, cy - 3.2 * s);
    ctx.lineTo(cx - 4.4 * s, cy + 1.8 * s);
    ctx.moveTo(cx - 6.2 * s, cy - 1.2 * s);
    ctx.lineTo(cx - 2.6 * s, cy - 1.2 * s);
    ctx.moveTo(cx - 4.4 * s, cy + 1.8 * s);
    ctx.lineTo(cx - 5.8 * s, cy + 6.0 * s);
    ctx.moveTo(cx - 4.4 * s, cy + 1.8 * s);
    ctx.lineTo(cx - 3.0 * s, cy + 6.0 * s);
    ctx.stroke();

    ctx.fillStyle = muted;
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.arc(cx + 2.6 * s, cy - 4.2 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 2.6 * s, cy - 2.2 * s);
    ctx.lineTo(cx + 2.6 * s, cy + 1.6 * s);
    ctx.lineTo(cx + 5.6 * s, cy + 1.6 * s);
    ctx.lineTo(cx + 6.4 * s, cy + 5.2 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 2.2 * s, cy + 2.8 * s, 3.0 * s, 0.25 * Math.PI, 1.55 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a Full Recliner seat (Rows M & P center, reclined lounge chair icon).
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width.
   * @param {number} h - Height.
   * @param {boolean} is_avail - Whether seat is available.
   */
  static Draw_Recliner_Seat(ctx, x, y, w, h, is_avail)
  {
    SeatingImageRenderer.Path_Rounded_Rect(ctx, x, y, w, h, 3.5);
    ctx.fillStyle = is_avail ? SeatingImageRenderer.COLOR_AVAIL : SeatingImageRenderer.COLOR_BOOKED;
    ctx.fill();

    const color = is_avail ? "#3c3c3c" : SeatingImageRenderer.COLOR_ICON_LIGHT;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const s = Math.min(w, h) / 24;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.0 * s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(cx - 6.2 * s, cy - 5.2 * s);
    ctx.lineTo(cx - 2.6 * s, cy + 2.0 * s);
    ctx.lineTo(cx + 3.2 * s, cy + 2.0 * s);
    ctx.lineTo(cx + 6.4 * s, cy + 4.8 * s);
    ctx.stroke();

    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 3.6 * s, cy + 5.4 * s);
    ctx.lineTo(cx + 3.4 * s, cy + 5.4 * s);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a 2-column-wide Couples Seat loveseat graphic (Row D).
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width (2 seat columns).
   * @param {number} h - Height.
   * @param {boolean} is_avail - Whether seat is available.
   */
  static Draw_Couples_Seat(ctx, x, y, w, h, is_avail)
  {
    const outer_fill = is_avail ? SeatingImageRenderer.COLOR_AVAIL_LIGHT : SeatingImageRenderer.COLOR_BOOKED;
    const inner_fill = is_avail ? "#bdbdbd" : "#e35b60";
    const line_color = is_avail ? "#555555" : "#ffffff";

    SeatingImageRenderer.Path_Rounded_Rect(ctx, x, y, w, h, 4.5);
    ctx.fillStyle = outer_fill;
    ctx.fill();

    const pad = 3.5;
    const arm_w = 4.5;
    const inner_x = x + arm_w;
    const inner_w = w - arm_w * 2;
    const cushion_gap = 2;
    const cushion_w = (inner_w - cushion_gap) / 2;
    const back_h = h * 0.34;
    const seat_y = y + back_h + 2;
    const seat_h = h - back_h - pad - 1.5;

    ctx.fillStyle = inner_fill;
    SeatingImageRenderer.Path_Rounded_Rect(ctx, inner_x, y + 2.5, cushion_w, back_h - 1, 2);
    ctx.fill();
    SeatingImageRenderer.Path_Rounded_Rect(ctx, inner_x + cushion_w + cushion_gap, y + 2.5, cushion_w, back_h - 1, 2);
    ctx.fill();

    SeatingImageRenderer.Path_Rounded_Rect(ctx, inner_x, seat_y, cushion_w, seat_h, 2);
    ctx.fill();
    SeatingImageRenderer.Path_Rounded_Rect(ctx, inner_x + cushion_w + cushion_gap, seat_y, cushion_w, seat_h, 2);
    ctx.fill();

    ctx.strokeStyle = line_color;
    ctx.lineWidth = 1.1;
    SeatingImageRenderer.Path_Rounded_Rect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 3.5);
    ctx.stroke();

    SeatingImageRenderer.Draw_Eye_Slash_Icon(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.56, line_color);
  }

  /**
   * Draws a 4-column-wide, double-height Coca-Cola Private Box (Row R).
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {number} x - Left coordinate.
   * @param {number} y - Top coordinate.
   * @param {number} w - Width (4 seat columns).
   * @param {number} h - Height (double height).
   * @param {boolean} is_avail - Whether box is available.
   */
  static Draw_Private_Box(ctx, x, y, w, h, is_avail)
  {
    const outer_fill = is_avail ? SeatingImageRenderer.COLOR_AVAIL_LIGHT : SeatingImageRenderer.COLOR_BOOKED;
    const sofa_fill = is_avail ? "#b5b5b5" : "#e56368";
    const stroke_color = is_avail ? "#555555" : "#ffffff";

    SeatingImageRenderer.Path_Rounded_Rect(ctx, x, y, w, h, 5);
    ctx.fillStyle = outer_fill;
    ctx.fill();

    const pod_gap = 4;
    const pad = 4;
    const pod_w = (w - pad * 2 - pod_gap) / 2;
    const pod_h = h - pad * 2;

    for (let idx = 0; idx < 2; idx++)
    {
      const px = x + pad + idx * (pod_w + pod_gap);
      const py = y + pad;
      const arm = 4;
      const cush_gap = 2;
      const cush_w = (pod_w - arm * 2 - cush_gap) / 2;
      const back_h = pod_h * 0.36;
      const seat_y = py + back_h + 2;
      const seat_h = pod_h - back_h - 3;

      SeatingImageRenderer.Path_Rounded_Rect(ctx, px, py, pod_w, pod_h, 3.5);
      ctx.strokeStyle = stroke_color;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.fillStyle = sofa_fill;
      SeatingImageRenderer.Path_Rounded_Rect(ctx, px + arm, py + 2, cush_w, back_h - 1, 2);
      ctx.fill();
      SeatingImageRenderer.Path_Rounded_Rect(ctx, px + arm + cush_w + cush_gap, py + 2, cush_w, back_h - 1, 2);
      ctx.fill();

      SeatingImageRenderer.Path_Rounded_Rect(ctx, px + arm, seat_y, cush_w, seat_h - 1, 2);
      ctx.fill();
      SeatingImageRenderer.Path_Rounded_Rect(ctx, px + arm + cush_w + cush_gap, seat_y, cush_w, seat_h - 1, 2);
      ctx.fill();
    }
  }

  /**
   * Draws the Event Cinemas legend strip at the bottom of the seating image.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {object} layout - Layout metrics.
   */
  static Draw_Legend(ctx, layout)
  {
    const box_w = 920;
    const box_x = Math.round((layout.width - box_w) / 2);
    const box_y = layout.legend_y;
    const box_h = layout.legend_h;

    SeatingImageRenderer.Path_Rounded_Rect(ctx, box_x, box_y, box_w, box_h, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = SeatingImageRenderer.COLOR_BORDER_LIGHT;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const legend_items =
    [
      { label: "Available", kind: "avail", w: 22, h: 22 },
      { label: "Reserved", kind: "reserved", w: 22, h: 22 },
      { label: "Wheelchair", kind: "wheelchair", w: 22, h: 22 },
      { label: "Companion", kind: "companion", w: 22, h: 22 },
      { label: "Coca-Cola Private Box", kind: "boxpod", w: 68, h: 24 },
      { label: "Full Recliner", kind: "club", w: 22, h: 22 },
      { label: "Couples Seat", kind: "doublerec", w: 38, h: 22 },
      { label: "Standard", kind: "avail", w: 22, h: 22 },
      { label: "Front Section View", kind: "standard_front", w: 22, h: 22 }
    ];

    const col_widths = [78, 78, 84, 86, 152, 92, 102, 78, 134];
    const total_col_w = col_widths.reduce((acc, v) => acc + v, 0);
    let curr_x = box_x + Math.round((box_w - total_col_w) / 2);
    const icon_mid_y = box_y + 26;
    const text_y = box_y + 54;

    for (let i = 0; i < legend_items.length; i++)
    {
      const item = legend_items[i];
      const cw = col_widths[i];
      const cx = curr_x + cw / 2;
      const ix = cx - item.w / 2;
      const iy = icon_mid_y - item.h / 2;

      if (item.kind === "avail")
      {
        SeatingImageRenderer.Draw_Standard_Seat(ctx, ix, iy, item.w, item.h, true);
      }
      else if (item.kind === "reserved")
      {
        SeatingImageRenderer.Draw_Standard_Seat(ctx, ix, iy, item.w, item.h, false);
      }
      else if (item.kind === "wheelchair")
      {
        SeatingImageRenderer.Draw_Wheelchair_Seat(ctx, ix, iy, item.w, item.h, true);
      }
      else if (item.kind === "companion")
      {
        SeatingImageRenderer.Draw_Companion_Seat(ctx, ix, iy, item.w, item.h, true);
      }
      else if (item.kind === "boxpod")
      {
        SeatingImageRenderer.Draw_Private_Box(ctx, ix, iy, item.w, item.h, true);
      }
      else if (item.kind === "club")
      {
        SeatingImageRenderer.Draw_Recliner_Seat(ctx, ix, iy, item.w, item.h, true);
      }
      else if (item.kind === "doublerec")
      {
        SeatingImageRenderer.Draw_Couples_Seat(ctx, ix, iy, item.w, item.h, true);
      }
      else if (item.kind === "standard_front")
      {
        SeatingImageRenderer.Draw_Front_View_Seat(ctx, ix, iy, item.w, item.h, true);
      }

      ctx.font = "500 11px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = "#333333";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.label, cx, text_y);

      curr_x += cw;
    }
  }

  /**
   * Draws a subtle attribution and timestamp footer at the bottom of the seating image.
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
   * @param {object} layout - Layout metrics.
   * @param {object} session - Session metadata.
   * @param {object} seating - Normalized seating payload.
   */
  static Draw_Footer(ctx, layout, session, seating)
  {
    const y = layout.height - 14;
    const ts = seating.scraped_at
      ? new Date(seating.scraped_at).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" })
      : new Date().toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" });
    const session_id = (session && session.id) || seating.session_id || "";

    ctx.font = "500 10.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#8a94a6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `Neck Saver  •  Event Cinemas IMAX Sydney  •  Session #${session_id}  •  Snapshot: ${ts}`,
      layout.width / 2,
      y
    );
  }

  /**
   * Builds a clean PNG download filename for a session seating image.
   * @param {object} session - Session metadata.
   * @param {object} seating - Normalized seating payload.
   * @returns {string} Safe filename ending in .png.
   */
  static Build_Filename(session, seating)
  {
    const raw_title = (session && session.movie_name) || "imax-sydney";
    const slug_title = raw_title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    const raw_time = (session && session.start_time) || "session";
    const slug_time = raw_time.replace(/[^0-9a-zA-Z]+/g, "-").replace(/^-|-$/g, "");
    const sid = (session && session.id) || (seating && seating.session_id) || "map";
    const filename = `neck-saver-${slug_title}-${slug_time}-${sid}.png`;
    return filename;
  }
}

export default SeatingImageRenderer;
