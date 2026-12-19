/**
 * ImaxScraper scrapes viewing sessions and real-time seating layouts
 * from Event Cinemas Australia (defaulting to IMAX Sydney).
 */
class ImaxScraper
{
  static BASE_URL = "https://www.eventcinemas.com.au";
  static DEFAULT_CINEMA_SLUG = "imax-sydney";
  static DEFAULT_CINEMA_ID = 96;
  static DEFAULT_CINEMA_CODE = "179";
  static DEFAULT_CINEMA_NAME = "IMAX Sydney";
  static USER_AGENT =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  static CINEMA_CACHE_TTL_MS = 60 * 60 * 1000;
  static SESSIONS_CACHE_TTL_MS = 2 * 60 * 1000;
  static MONTH_CACHE_TTL_MS = 2 * 60 * 1000;
  static SEATING_CACHE_TTL_MS = 30 * 1000;

  static cinema_cache = new Map();
  static sessions_cache = new Map();
  static month_cache = new Map();
  static seating_cache = new Map();

  /**
   * Builds default HTTP headers that mimic a standard desktop browser request.
   * @param {string} [referer_url] - Optional referer URL.
   * @returns {Record<string, string>} Request headers object.
   */
  static Build_Headers(referer_url)
  {
    const headers =
    {
      "User-Agent": ImaxScraper.USER_AGENT,
      "Accept": "application/json, text/javascript, */*; q=0.01",
      "Accept-Language": "en-AU,en;q=0.9",
      "X-Requested-With": "XMLHttpRequest",
      "Referer": referer_url || `${ImaxScraper.BASE_URL}/cinema/${ImaxScraper.DEFAULT_CINEMA_SLUG}`
    };
    return headers;
  }

  /**
   * Returns today's date formatted as YYYY-MM-DD in Australia/Sydney local time.
   * @returns {string} ISO date string (YYYY-MM-DD).
   */
  static Get_Sydney_Date_Str()
  {
    const formatter = new Intl.DateTimeFormat("en-CA",
    {
      timeZone: "Australia/Sydney",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
    const date_str = formatter.format(new Date());
    return date_str;
  }

  /**
   * Returns the current month formatted as YYYY-MM in Australia/Sydney local time.
   * @returns {string} ISO year-month string (YYYY-MM).
   */
  static Get_Sydney_Month_Str()
  {
    const month_str = ImaxScraper.Get_Sydney_Date_Str().slice(0, 7);
    return month_str;
  }

  /**
   * Groups an array of YYYY-MM-DD date strings into sorted month descriptors.
   * @param {Array<string>} dates - ISO date strings from Event Cinemas.
   * @returns {Array<{month: string, dates: Array<string>, day_count: number}>} Sorted list of months.
   */
  static Extract_Months_From_Dates(dates)
  {
    const by_month = new Map();
    const safe_dates = Array.isArray(dates) ? dates : [];

    for (const date_str of safe_dates)
    {
      if (typeof date_str === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date_str))
      {
        const month_key = date_str.slice(0, 7);
        if (!by_month.has(month_key))
        {
          by_month.set(month_key, []);
        }
        const list = by_month.get(month_key);
        if (!list.includes(date_str))
        {
          list.push(date_str);
        }
      }
    }

    const res = [...by_month.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, month_dates]) =>
      {
        const sorted_dates = [...month_dates].sort((a, b) => a.localeCompare(b));
        return {
          month,
          dates: sorted_dates,
          day_count: sorted_dates.length
        };
      });

    return res;
  }

  /**
   * Extracts a numeric Event Cinemas session ID from either a raw ID or a booking URL.
   * @param {string | number} raw_input - Session ID or full Event Cinemas ticket URL.
   * @returns {number | null} Parsed positive integer session ID, or null if invalid.
   */
  static Parse_Session_Id(raw_input)
  {
    let res = null;

    if (typeof raw_input === "number" && Number.isInteger(raw_input) && raw_input > 0)
    {
      res = raw_input;
    }
    else if (typeof raw_input === "string")
    {
      const trimmed_str = raw_input.trim();
      const param_match = trimmed_str.match(/sessionId=(\d+)/i);
      if (param_match)
      {
        res = Number.parseInt(param_match[1], 10);
      }
      else if (/^\d+$/.test(trimmed_str))
      {
        const parsed_num = Number.parseInt(trimmed_str, 10);
        if (parsed_num > 0)
        {
          res = parsed_num;
        }
      }
    }

    return res;
  }

  /**
   * Scrapes the Event Cinemas cinema page HTML to resolve the cinema ID, code, and display name.
   * @param {string} [cinema_slug] - Cinema URL slug (e.g. "imax-sydney").
   * @param {typeof fetch} [fetch_fn] - Optional fetch implementation for testing.
   * @returns {Promise<{id: number, code: string, name: string, slug: string, url: string}>} Cinema metadata.
   */
  static async Resolve_Cinema_Info(cinema_slug, fetch_fn)
  {
    const slug = (cinema_slug || ImaxScraper.DEFAULT_CINEMA_SLUG).trim().toLowerCase();
    const cached = ImaxScraper.cinema_cache.get(slug);
    const now_ms = Date.now();
    let res = null;

    if (cached && (now_ms - cached.ts) < ImaxScraper.CINEMA_CACHE_TTL_MS)
    {
      res = cached.data;
    }
    else
    {
      const page_url = `${ImaxScraper.BASE_URL}/cinema/${slug}`;
      const do_fetch = fetch_fn || fetch;
      let cinema_info =
      {
        id: ImaxScraper.DEFAULT_CINEMA_ID,
        code: ImaxScraper.DEFAULT_CINEMA_CODE,
        name: ImaxScraper.DEFAULT_CINEMA_NAME,
        slug,
        url: page_url
      };

      try
      {
        const response = await do_fetch(page_url,
        {
          headers:
          {
            "User-Agent": ImaxScraper.USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-AU,en;q=0.9"
          }
        });

        if (response.ok)
        {
          const html = await response.text();
          const parsed = ImaxScraper.Parse_Cinema_From_Html(html, slug, page_url);
          if (parsed)
          {
            cinema_info = parsed;
          }
        }
      }
      catch (err)
      {
        if (slug !== ImaxScraper.DEFAULT_CINEMA_SLUG)
        {
          throw err;
        }
      }

      ImaxScraper.cinema_cache.set(slug, { ts: now_ms, data: cinema_info });
      res = cinema_info;
    }

    return res;
  }

  /**
   * Parses cinema metadata attributes out of Event Cinemas page HTML.
   * @param {string} html - Raw HTML from an Event Cinemas cinema page.
   * @param {string} slug - Cinema slug (e.g. "imax-sydney").
   * @param {string} page_url - Canonical cinema page URL.
   * @returns {{id: number, code: string, name: string, slug: string, url: string} | null} Parsed cinema metadata or null.
   */
  static Parse_Cinema_From_Html(html, slug, page_url)
  {
    let res = null;

    if (typeof html === "string" && html.length > 0)
    {
      const escaped_slug = slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(
        `data-code="([^"]*)"[^>]*data-id="(\\d+)"[^>]*data-name="([^"]*)"[^>]*data-url="/cinema/${escaped_slug}"`,
        "i"
      );
      const match = html.match(pattern);
      if (match)
      {
        res =
        {
          id: Number.parseInt(match[2], 10),
          code: match[1],
          name: match[3],
          slug,
          url: page_url
        };
      }
      else
      {
        const alt_pattern = new RegExp(
          `data-id="(\\d+)"[^>]*data-name="([^"]*)"[^>]*data-url="/cinema/${escaped_slug}"`,
          "i"
        );
        const alt_match = html.match(alt_pattern);
        if (alt_match)
        {
          res =
          {
            id: Number.parseInt(alt_match[1], 10),
            code: "",
            name: alt_match[2],
            slug,
            url: page_url
          };
        }
      }
    }

    return res;
  }

  /**
   * Scrapes all viewing sessions for a given date at the specified Event Cinemas location.
   * @param {string | null} [date_str] - Date string in YYYY-MM-DD format (defaults to Sydney today).
   * @param {string} [cinema_slug] - Cinema slug (defaults to "imax-sydney").
   * @param {boolean} [force_refresh] - Bypass in-memory cache when true.
   * @param {typeof fetch} [fetch_fn] - Optional fetch implementation for testing.
   * @returns {Promise<object>} Normalized sessions response payload.
   */
  static async Fetch_Sessions(date_str, cinema_slug, force_refresh, fetch_fn)
  {
    const target_date = (date_str && /^\d{4}-\d{2}-\d{2}$/.test(date_str))
      ? date_str
      : ImaxScraper.Get_Sydney_Date_Str();
    const cinema = await ImaxScraper.Resolve_Cinema_Info(cinema_slug, fetch_fn);
    const cache_key = `${cinema.id}:${target_date}`;
    const cached = ImaxScraper.sessions_cache.get(cache_key);
    const now_ms = Date.now();
    let res = null;

    if (!force_refresh && cached && (now_ms - cached.ts) < ImaxScraper.SESSIONS_CACHE_TTL_MS)
    {
      res = cached.data;
    }
    else
    {
      const do_fetch = fetch_fn || fetch;
      const api_url =
        `${ImaxScraper.BASE_URL}/Cinemas/GetSessions?cinemaIds=${encodeURIComponent(cinema.id)}&date=${encodeURIComponent(target_date)}`;
      const response = await do_fetch(api_url,
      {
        headers: ImaxScraper.Build_Headers(cinema.url)
      });

      if (!response.ok)
      {
        throw new Error(`Event Cinemas GetSessions failed with HTTP ${response.status}`);
      }

      const raw_json = await response.json();
      if (!raw_json || !raw_json.Success || !raw_json.Data)
      {
        throw new Error("Event Cinemas GetSessions returned an unsuccessful response");
      }

      res = ImaxScraper.Normalize_Sessions_Payload(raw_json.Data, cinema, target_date);
      ImaxScraper.sessions_cache.set(cache_key, { ts: now_ms, data: res });
    }

    return res;
  }

  /**
   * Normalizes raw Event Cinemas GetSessions JSON into a clean structure for the web app.
   * @param {object} data - Raw `Data` object from Event Cinemas GetSessions.
   * @param {object} cinema - Resolved cinema metadata.
   * @param {string} requested_date - Requested YYYY-MM-DD date string.
   * @returns {object} Normalized sessions payload.
   */
  static Normalize_Sessions_Payload(data, cinema, requested_date)
  {
    const raw_movies = Array.isArray(data.Movies) ? data.Movies : [];
    const available_dates = Array.isArray(data.Dates) ? data.Dates : [];
    const movies = [];
    const sessions = [];

    for (const movie of raw_movies)
    {
      const movie_obj =
      {
        id: movie.Id,
        name: movie.Name || "Untitled Movie",
        rating: movie.Rating || "",
        running_time: movie.RunningTime || null,
        genres: movie.Genres || "",
        poster_url: movie.LargePosterUrl || movie.PosterUrl || "",
        banner_url: movie.PosterBannerUrl || "",
        movie_url: movie.MovieUrl ? `${ImaxScraper.BASE_URL}${movie.MovieUrl}` : ""
      };
      movies.push(movie_obj);

      const cinema_models = Array.isArray(movie.CinemaModels) ? movie.CinemaModels : [];
      for (const cinema_model of cinema_models)
      {
        const raw_sessions = Array.isArray(cinema_model.Sessions) ? cinema_model.Sessions : [];
        for (const sess of raw_sessions)
        {
          const visible_attrs = Array.isArray(sess.Attributes)
            ? sess.Attributes
              .filter(attr => !attr.DoNotDisplay && attr.Code)
              .map(attr => attr.Code)
            : [];

          const booking_url =
            `${ImaxScraper.BASE_URL}/orders/tickets#sessionId=${sess.Id}&bookingSource=www|cinemas`;
          const session_date = (sess.StartTime && sess.StartTime.length >= 10)
            ? sess.StartTime.slice(0, 10)
            : requested_date;

          sessions.push(
          {
            id: sess.Id,
            code: sess.Code || null,
            movie_id: movie_obj.id,
            movie_name: movie_obj.name,
            rating: movie_obj.rating,
            running_time: movie_obj.running_time,
            poster_url: movie_obj.poster_url,
            banner_url: movie_obj.banner_url,
            cinema_id: sess.CinemaId || cinema.id,
            cinema_name: cinema.name,
            date: session_date,
            start_time: sess.StartTime || "",
            screen_type: sess.ScreenTypeName || sess.ScreenType || "IMAX",
            seats_available: typeof sess.SeatsAvailable === "number" ? sess.SeatsAvailable : null,
            seat_allocation: Boolean(sess.SeatAllocation),
            attributes: visible_attrs,
            booking_url
          });
        }
      }
    }

    sessions.sort((a, b) => (a.start_time || "").localeCompare(b.start_time || ""));

    const res =
    {
      cinema,
      selected_date: data.SelectedDate || requested_date,
      available_dates,
      movies,
      sessions,
      scraped_at: new Date().toISOString()
    };
    return res;
  }

  /**
   * Scrapes the live seat map for a single Event Cinemas session ID.
   * @param {number | string} session_id - Event Cinemas session ID or ticket URL.
   * @param {boolean} [force_refresh] - Bypass in-memory cache when true.
   * @param {typeof fetch} [fetch_fn] - Optional fetch implementation for testing.
   * @returns {Promise<object>} Normalized seating plan with statistics.
   */
  static async Fetch_Seating(session_id, force_refresh, fetch_fn)
  {
    const parsed_id = ImaxScraper.Parse_Session_Id(session_id);
    if (!parsed_id)
    {
      throw new Error(`Invalid session ID: ${session_id}`);
    }

    const cache_key = String(parsed_id);
    const cached = ImaxScraper.seating_cache.get(cache_key);
    const now_ms = Date.now();
    let res = null;

    if (!force_refresh && cached && (now_ms - cached.ts) < ImaxScraper.SEATING_CACHE_TTL_MS)
    {
      res = cached.data;
    }
    else
    {
      const do_fetch = fetch_fn || fetch;
      const api_url = `${ImaxScraper.BASE_URL}/Ticketing/Order/GetSeating?sessionId=${encodeURIComponent(parsed_id)}`;
      const response = await do_fetch(api_url,
      {
        headers: ImaxScraper.Build_Headers(`${ImaxScraper.BASE_URL}/orders/tickets`)
      });

      if (!response.ok)
      {
        throw new Error(`Event Cinemas GetSeating(${parsed_id}) failed with HTTP ${response.status}`);
      }

      const raw_json = await response.json();
      if (!raw_json || !raw_json.Success || !raw_json.Data || !raw_json.Data.Seats)
      {
        throw new Error(`Event Cinemas GetSeating(${parsed_id}) returned no seating data`);
      }

      res = ImaxScraper.Normalize_Seating_Payload(raw_json.Data, parsed_id);
      ImaxScraper.seating_cache.set(cache_key, { ts: now_ms, data: res });
    }

    return res;
  }

  /**
   * Determines whether a seat status counts as available for booking.
   * @param {object} seat - Raw seat object from Event Cinemas.
   * @returns {boolean} True if seat is available.
   */
  static Is_Seat_Available(seat)
  {
    let res = false;

    if (seat && seat.Status)
    {
      res = seat.Status === "Available"
        || seat.Status === "Special"
        || seat.Status === "Companion";
    }

    return res;
  }

  /**
   * Classifies a seat into its canonical visual/functional category.
   * @param {object} seat - Raw seat object from Event Cinemas.
   * @param {Map<number, object>} area_map - Lookup map of AreaId to area metadata.
   * @returns {string} Category key: spacer | wheelchair | companion | boxpod | doublerec | club | standard_front | standard.
   */
  static Classify_Seat_Type(seat, area_map)
  {
    let res = "standard";

    if (!seat || seat.Status === "Spacer")
    {
      res = "spacer";
    }
    else if (seat.Wheelchair || seat.Status === "Special")
    {
      res = "wheelchair";
    }
    else if (seat.Status === "Companion")
    {
      res = "companion";
    }
    else
    {
      const area = area_map.get(seat.AreaId);
      const area_code = area ? String(area.Code || "").toLowerCase() : "";

      if (area_code === "boxpod" || seat.AreaId === 16)
      {
        res = "boxpod";
      }
      else if (area_code === "doublerec" || seat.AreaId === 15)
      {
        res = "doublerec";
      }
      else if (area_code === "club" || seat.AreaId === 6)
      {
        res = "club";
      }
      else if (Array.isArray(seat.Attributes) && seat.Attributes.includes("ACCESS"))
      {
        res = "companion";
      }
      else if (area_code === "standardfront" || seat.AreaId === 20)
      {
        res = "standard_front";
      }
    }

    return res;
  }

  /**
   * Normalizes raw Event Cinemas GetSeating Data into rows, grouped multi-column seats, areas, and summary statistics.
   * @param {object} data - Raw `Data` object from Event Cinemas GetSeating.
   * @param {number} session_id - Session ID.
   * @returns {object} Normalized seating plan.
   */
  static Normalize_Seating_Payload(data, session_id)
  {
    const raw_areas = Array.isArray(data.Areas) ? data.Areas : [];
    const area_map = new Map();
    const areas = [];

    for (const area of raw_areas)
    {
      const area_obj =
      {
        id: area.Id,
        name: area.Name || "",
        code: area.Code || "",
        seat_colour: area.SeatColour || "#cccccc",
        is_double_height: Boolean(area.IsDoubleHeight),
        treat_related_as_package: Boolean(area.TreatRelatedAsPackage),
        package_seats_count: area.PackageSeatsCount || null,
        sort_order: area.SortOrder || 0
      };
      area_map.set(area_obj.id, area_obj);
      areas.push(area_obj);
    }

    const raw_rows = Array.isArray(data.Seats?.Rows) ? data.Seats.Rows : [];
    const rows = [];
    let max_cols = 0;
    let total_seats = 0;
    let available_seats = 0;
    let booked_seats = 0;

    const category_counts =
    {
      standard: { label: "Standard", total: 0, available: 0 },
      club: { label: "Full Recliner", total: 0, available: 0 },
      doublerec: { label: "Couples Seat", total: 0, available: 0 },
      boxpod: { label: "Coca-Cola Private Box", total: 0, available: 0 },
      standard_front: { label: "Front Section View", total: 0, available: 0 },
      wheelchair: { label: "Wheelchair", total: 0, available: 0 },
      companion: { label: "Companion", total: 0, available: 0 }
    };

    for (const raw_row of raw_rows)
    {
      const raw_seats = Array.isArray(raw_row.Seats) ? raw_row.Seats : [];
      if (raw_seats.length > max_cols)
      {
        max_cols = raw_seats.length;
      }

      const norm_seats = [];
      for (let col_idx = 0; col_idx < raw_seats.length; col_idx++)
      {
        const s = raw_seats[col_idx];
        const kind = ImaxScraper.Classify_Seat_Type(s, area_map);
        const is_available = kind !== "spacer" && ImaxScraper.Is_Seat_Available(s);
        const area = area_map.get(s.AreaId);

        if (kind !== "spacer")
        {
          total_seats++;
          if (is_available)
          {
            available_seats++;
          }
          else
          {
            booked_seats++;
          }

          if (category_counts[kind])
          {
            category_counts[kind].total++;
            if (is_available)
            {
              category_counts[kind].available++;
            }
          }
        }

        norm_seats.push(
        {
          col: col_idx,
          seat_id: s.SeatId || "",
          seat_name: s.SeatName || "",
          area_id: s.AreaId || 1,
          area_code: area ? area.code : "standard",
          status: s.Status || "Spacer",
          kind,
          is_available,
          is_wheelchair: Boolean(s.Wheelchair || s.Status === "Special"),
          is_couple: Boolean(s.CoupleSeat),
          is_double_height: Boolean(area && area.is_double_height),
          related_seats: Array.isArray(s.RelatedSeats) ? s.RelatedSeats : []
        });
      }

      rows.push(
      {
        row_name: raw_row.RowName || "",
        is_aisle: raw_seats.length === 0,
        seats: norm_seats
      });
    }

    const occupancy_pct = total_seats > 0
      ? Math.round((booked_seats / total_seats) * 100)
      : 0;

    const breakdown = Object.entries(category_counts)
      .filter(([, counts]) => counts.total > 0)
      .map(([key, counts]) => (
      {
        key,
        label: counts.label,
        total: counts.total,
        available: counts.available,
        booked: counts.total - counts.available
      }));

    const res =
    {
      session_id: data.Seats?.SessionId || session_id,
      session_code: data.Seats?.SessionCode || null,
      booking_url: `${ImaxScraper.BASE_URL}/orders/tickets#sessionId=${session_id}&bookingSource=www|cinemas`,
      max_cols,
      rows,
      areas,
      stats:
      {
        total_seats,
        available_seats,
        booked_seats,
        occupancy_pct,
        breakdown
      },
      scraped_at: new Date().toISOString()
    };
    return res;
  }

  /**
   * Scrapes all sessions for a given date together with their live seating maps.
   * @param {string | null} [date_str] - Date string in YYYY-MM-DD format.
   * @param {string} [cinema_slug] - Cinema slug (defaults to "imax-sydney").
   * @param {boolean} [force_refresh] - Bypass in-memory cache when true.
   * @param {typeof fetch} [fetch_fn] - Optional fetch implementation for testing.
   * @returns {Promise<object>} Sessions payload with embedded `seating` per session.
   */
  static async Fetch_Day_With_Seating(date_str, cinema_slug, force_refresh, fetch_fn)
  {
    const sessions_payload = await ImaxScraper.Fetch_Sessions(date_str, cinema_slug, force_refresh, fetch_fn);
    const enriched_sessions = [];
    const batch_size = 4;

    for (let i = 0; i < sessions_payload.sessions.length; i += batch_size)
    {
      const batch = sessions_payload.sessions.slice(i, i + batch_size);
      const batch_results = await Promise.all(
        batch.map(async (session) =>
        {
          let seating = null;
          let seating_error = null;
          try
          {
            seating = await ImaxScraper.Fetch_Seating(session.id, force_refresh, fetch_fn);
          }
          catch (err)
          {
            seating_error = err.message || "Failed to load seating map";
          }

          const enriched =
          {
            ...session,
            seating,
            seating_error
          };
          return enriched;
        })
      );
      enriched_sessions.push(...batch_results);
    }

    const res =
    {
      ...sessions_payload,
      sessions: enriched_sessions
    };
    return res;
  }

  /**
   * Aggregates multiple per-day session payloads into a single chronological month payload.
   * @param {object} cinema - Resolved cinema metadata.
   * @param {string} selected_month - Active YYYY-MM month key.
   * @param {Array<{month: string, dates: Array<string>, day_count: number}>} available_months - All months with screenings.
   * @param {Array<string>} available_dates - All available YYYY-MM-DD screening dates.
   * @param {Array<object>} day_payloads - Scraped per-day session payloads for the active month.
   * @returns {object} Combined month sessions payload.
   */
  static Build_Month_Payload(cinema, selected_month, available_months, available_dates, day_payloads)
  {
    const movies_by_id = new Map();
    const sessions_by_id = new Map();

    for (const day_payload of day_payloads)
    {
      const day_movies = Array.isArray(day_payload?.movies) ? day_payload.movies : [];
      for (const movie of day_movies)
      {
        if (!movies_by_id.has(movie.id))
        {
          movies_by_id.set(movie.id, movie);
        }
      }

      const day_sessions = Array.isArray(day_payload?.sessions) ? day_payload.sessions : [];
      for (const session of day_sessions)
      {
        const session_month = (session.date || session.start_time || "").slice(0, 7);
        if (session_month === selected_month && !sessions_by_id.has(session.id))
        {
          sessions_by_id.set(session.id, session);
        }
      }
    }

    const sessions = [...sessions_by_id.values()].sort((a, b) =>
    {
      const time_cmp = (a.start_time || "").localeCompare(b.start_time || "");
      return time_cmp !== 0 ? time_cmp : (a.id - b.id);
    });

    const movies = [...movies_by_id.values()].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    const active_month_info = available_months.find(m => m.month === selected_month);
    const month_dates = active_month_info ? active_month_info.dates : [];

    const res =
    {
      cinema,
      selected_month,
      available_months,
      month_dates,
      available_dates,
      movies,
      sessions,
      scraped_at: new Date().toISOString()
    };
    return res;
  }

  /**
   * Scrapes all viewing sessions across every available screening date in the specified month.
   * @param {string | null} [month_str] - Target month in YYYY-MM format (defaults to first available month).
   * @param {string} [cinema_slug] - Cinema slug (defaults to "imax-sydney").
   * @param {boolean} [force_refresh] - Bypass in-memory caches when true.
   * @param {typeof fetch} [fetch_fn] - Optional fetch implementation for testing.
   * @returns {Promise<object>} Normalized month sessions payload.
   */
  static async Fetch_Month_Sessions(month_str, cinema_slug, force_refresh, fetch_fn)
  {
    const cinema = await ImaxScraper.Resolve_Cinema_Info(cinema_slug, fetch_fn);
    const requested_month = (month_str && /^\d{4}-\d{2}$/.test(month_str)) ? month_str : "";
    const now_ms = Date.now();
    let res = null;

    if (!force_refresh && requested_month)
    {
      const cached = ImaxScraper.month_cache.get(`${cinema.id}:${requested_month}`);
      if (cached && (now_ms - cached.ts) < ImaxScraper.MONTH_CACHE_TTL_MS)
      {
        res = cached.data;
      }
    }

    if (!res)
    {
      const probe_date = requested_month ? `${requested_month}-01` : ImaxScraper.Get_Sydney_Date_Str();
      const probe_payload = await ImaxScraper.Fetch_Sessions(probe_date, cinema_slug, force_refresh, fetch_fn);
      const available_dates = Array.isArray(probe_payload.available_dates) ? probe_payload.available_dates : [];
      const available_months = ImaxScraper.Extract_Months_From_Dates(available_dates);

      let target_month = requested_month;
      if (!target_month)
      {
        target_month = available_months.length > 0
          ? available_months[0].month
          : ImaxScraper.Get_Sydney_Month_Str();
      }

      const cache_key = `${cinema.id}:${target_month}`;
      const cached_target = !force_refresh ? ImaxScraper.month_cache.get(cache_key) : null;
      if (cached_target && (now_ms - cached_target.ts) < ImaxScraper.MONTH_CACHE_TTL_MS)
      {
        res = cached_target.data;
      }
      else
      {
        const target_month_info = available_months.find(m => m.month === target_month);
        const dates_to_fetch = target_month_info ? target_month_info.dates : [];
        const day_payloads = [];
        const batch_size = 6;

        for (let i = 0; i < dates_to_fetch.length; i += batch_size)
        {
          const batch = dates_to_fetch.slice(i, i + batch_size);
          const batch_results = await Promise.all(
            batch.map(async (date_item) =>
            {
              let day_data = null;
              if (date_item === probe_payload.selected_date && !force_refresh)
              {
                day_data = probe_payload;
              }
              else
              {
                day_data = await ImaxScraper.Fetch_Sessions(date_item, cinema_slug, force_refresh, fetch_fn);
              }
              return day_data;
            })
          );
          day_payloads.push(...batch_results);
        }

        res = ImaxScraper.Build_Month_Payload(
          cinema,
          target_month,
          available_months,
          available_dates,
          day_payloads
        );
        ImaxScraper.month_cache.set(cache_key, { ts: Date.now(), data: res });
      }
    }

    return res;
  }
}

export default ImaxScraper;
