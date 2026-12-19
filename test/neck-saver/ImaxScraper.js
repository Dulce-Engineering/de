import assert from "node:assert/strict";
import { test } from "node:test";
import ImaxScraper from "../../functions/lib/ImaxScraper.js";

test("ImaxScraper.Parse_Session_Id()", Test_Parse_Session_Id);
test("ImaxScraper.Parse_Cinema_From_Html()", Test_Parse_Cinema_From_Html);
test("ImaxScraper.Extract_Months_From_Dates()", Test_Extract_Months_From_Dates);
test("ImaxScraper.Classify_Seat_Type()", Test_Classify_Seat_Type);
test("ImaxScraper.Is_Seat_Available()", Test_Is_Seat_Available);
test("ImaxScraper.Normalize_Sessions_Payload()", Test_Normalize_Sessions_Payload);
test("ImaxScraper.Build_Month_Payload()", Test_Build_Month_Payload);
test("ImaxScraper.Normalize_Seating_Payload()", Test_Normalize_Seating_Payload);

function Test_Parse_Session_Id()
{
  assert.strictEqual(ImaxScraper.Parse_Session_Id(15660554), 15660554);
  assert.strictEqual(ImaxScraper.Parse_Session_Id("15660554"), 15660554);
  assert.strictEqual(
    ImaxScraper.Parse_Session_Id("https://www.eventcinemas.com.au/orders/tickets#sessionId=15660554&bookingSource=www|cinemas"),
    15660554
  );
  assert.strictEqual(ImaxScraper.Parse_Session_Id(""), null);
  assert.strictEqual(ImaxScraper.Parse_Session_Id("not-a-session"), null);
  assert.strictEqual(ImaxScraper.Parse_Session_Id(-5), null);
}

function Test_Parse_Cinema_From_Html()
{
  const sample_html =
    '<div data-code="179" data-id="96" data-lat="-33.87" data-name="IMAX Sydney" data-url="/cinema/imax-sydney"></div>';
  const parsed = ImaxScraper.Parse_Cinema_From_Html(
    sample_html,
    "imax-sydney",
    "https://www.eventcinemas.com.au/cinema/imax-sydney"
  );

  assert.ok(parsed);
  assert.strictEqual(parsed.id, 96);
  assert.strictEqual(parsed.code, "179");
  assert.strictEqual(parsed.name, "IMAX Sydney");
  assert.strictEqual(parsed.slug, "imax-sydney");

  const missing = ImaxScraper.Parse_Cinema_From_Html("<div>other</div>", "imax-sydney", "https://example.com");
  assert.strictEqual(missing, null);
}

function Test_Extract_Months_From_Dates()
{
  const months = ImaxScraper.Extract_Months_From_Dates(
  [
    "2026-12-21",
    "2026-12-20",
    "2027-01-01",
    "2026-12-20",
    "invalid",
    "2027-01-02"
  ]);

  assert.strictEqual(months.length, 2);
  assert.strictEqual(months[0].month, "2026-12");
  assert.deepStrictEqual(months[0].dates, ["2026-12-20", "2026-12-21"]);
  assert.strictEqual(months[0].day_count, 2);
  assert.strictEqual(months[1].month, "2027-01");
  assert.deepStrictEqual(months[1].dates, ["2027-01-01", "2027-01-02"]);
  assert.strictEqual(months[1].day_count, 2);
}

function Test_Classify_Seat_Type()
{
  const area_map = new Map(
  [
    [1, { id: 1, code: "standard" }],
    [6, { id: 6, code: "club" }],
    [15, { id: 15, code: "doublerec" }],
    [16, { id: 16, code: "boxpod" }],
    [20, { id: 20, code: "StandardFront" }]
  ]);

  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Spacer", AreaId: 1 }, area_map), "spacer");
  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Available", AreaId: 1 }, area_map), "standard");
  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Booked", AreaId: 6 }, area_map), "club");
  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Booked", AreaId: 15, CoupleSeat: true, Attributes: ["ACCESS"] }, area_map), "doublerec");
  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Booked", AreaId: 16, CoupleSeat: true }, area_map), "boxpod");
  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Available", AreaId: 20 }, area_map), "standard_front");
  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Special", Wheelchair: true, AreaId: 20 }, area_map), "wheelchair");
  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Companion", AreaId: 20, Attributes: ["ACCESS"] }, area_map), "companion");
  assert.strictEqual(ImaxScraper.Classify_Seat_Type({ Status: "Booked", AreaId: 20, Attributes: ["ACCESS"] }, area_map), "companion");
}

function Test_Is_Seat_Available()
{
  assert.strictEqual(ImaxScraper.Is_Seat_Available({ Status: "Available" }), true);
  assert.strictEqual(ImaxScraper.Is_Seat_Available({ Status: "Special" }), true);
  assert.strictEqual(ImaxScraper.Is_Seat_Available({ Status: "Companion" }), true);
  assert.strictEqual(ImaxScraper.Is_Seat_Available({ Status: "Booked" }), false);
  assert.strictEqual(ImaxScraper.Is_Seat_Available({ Status: "House" }), false);
  assert.strictEqual(ImaxScraper.Is_Seat_Available({ Status: "Broken" }), false);
  assert.strictEqual(ImaxScraper.Is_Seat_Available({ Status: "Spacer" }), false);
}

function Test_Normalize_Sessions_Payload()
{
  const cinema = { id: 96, code: "179", name: "IMAX Sydney", slug: "imax-sydney", url: "https://www.eventcinemas.com.au/cinema/imax-sydney" };
  const raw_data =
  {
    SelectedDate: "2026-12-19",
    Dates: ["2026-12-19", "2026-12-20"],
    Movies:
    [
      {
        Id: 20179,
        Name: "Dune: Part Three",
        Rating: "M",
        RunningTime: 150,
        Genres: "science fiction",
        LargePosterUrl: "https://cdn.example/poster.jpg",
        MovieUrl: "/movie/dune-part-three",
        CinemaModels:
        [
          {
            Sessions:
            [
              {
                Id: 15660554,
                CinemaId: 96,
                StartTime: "2026-12-19T21:30",
                ScreenTypeName: "IMAX",
                SeatsAvailable: 36,
                SeatAllocation: true,
                Attributes:
                [
                  { Code: "Filmed For IMAX", DoNotDisplay: false },
                  { Code: "ACCESS", DoNotDisplay: true }
                ]
              }
            ]
          }
        ]
      }
    ]
  };

  const result = ImaxScraper.Normalize_Sessions_Payload(raw_data, cinema, "2026-12-19");
  assert.strictEqual(result.selected_date, "2026-12-19");
  assert.strictEqual(result.available_dates.length, 2);
  assert.strictEqual(result.movies.length, 1);
  assert.strictEqual(result.sessions.length, 1);
  assert.strictEqual(result.sessions[0].id, 15660554);
  assert.strictEqual(result.sessions[0].date, "2026-12-19");
  assert.strictEqual(result.sessions[0].movie_name, "Dune: Part Three");
  assert.deepStrictEqual(result.sessions[0].attributes, ["Filmed For IMAX"]);
}

function Test_Build_Month_Payload()
{
  const cinema = { id: 96, code: "179", name: "IMAX Sydney", slug: "imax-sydney", url: "https://www.eventcinemas.com.au/cinema/imax-sydney" };
  const available_dates = ["2026-12-20", "2026-12-21", "2027-01-01"];
  const available_months = ImaxScraper.Extract_Months_From_Dates(available_dates);
  const day_payloads =
  [
    {
      movies: [{ id: 1, name: "Dune: Part Three" }],
      sessions:
      [
        { id: 102, movie_id: 1, date: "2026-12-21", start_time: "2026-12-21T14:00" },
        { id: 101, movie_id: 1, date: "2026-12-20", start_time: "2026-12-20T09:30" }
      ]
    },
    {
      movies: [{ id: 1, name: "Dune: Part Three" }, { id: 2, name: "Avengers: Doomsday" }],
      sessions:
      [
        { id: 101, movie_id: 1, date: "2026-12-20", start_time: "2026-12-20T09:30" },
        { id: 201, movie_id: 2, date: "2027-01-01", start_time: "2027-01-01T18:00" }
      ]
    }
  ];

  const month_res = ImaxScraper.Build_Month_Payload(cinema, "2026-12", available_months, available_dates, day_payloads);
  assert.strictEqual(month_res.selected_month, "2026-12");
  assert.strictEqual(month_res.available_months.length, 2);
  assert.strictEqual(month_res.sessions.length, 2);
  assert.strictEqual(month_res.sessions[0].id, 101);
  assert.strictEqual(month_res.sessions[1].id, 102);
  assert.strictEqual(month_res.movies.length, 2);
}

function Test_Normalize_Seating_Payload()
{
  const raw_data =
  {
    Areas:
    [
      { Id: 1, Name: "Standard", Code: "standard" },
      { Id: 6, Name: "Full Recliner", Code: "club" },
      { Id: 15, Name: "Couples Seat", Code: "doublerec", TreatRelatedAsPackage: true },
      { Id: 16, Name: "Coca-Cola Private Box", Code: "boxpod", IsDoubleHeight: true, PackageSeatsCount: 4 },
      { Id: 20, Name: "Front Section View", Code: "StandardFront" }
    ],
    Seats:
    {
      SessionId: 15660554,
      SessionCode: 8160,
      Rows:
      [
        {
          RowName: "A",
          Seats:
          [
            { AreaId: 1, Status: "Spacer" },
            { AreaId: 20, Status: "Available", SeatName: "A1" },
            { AreaId: 20, Status: "Booked", SeatName: "A2" }
          ]
        },
        {
          Seats: []
        },
        {
          RowName: "D",
          Seats:
          [
            { AreaId: 20, Status: "Companion", SeatName: "D1", Attributes: ["ACCESS"] },
            { AreaId: 20, Status: "Special", Wheelchair: true, SeatName: "D3", Attributes: ["ACCESS"] },
            { AreaId: 15, Status: "Booked", CoupleSeat: true, RelatedSeats: ["D5"], SeatName: "D4" },
            { AreaId: 15, Status: "Booked", CoupleSeat: true, RelatedSeats: ["D4"], SeatName: "D5" }
          ]
        }
      ]
    }
  };

  const result = ImaxScraper.Normalize_Seating_Payload(raw_data, 15660554);
  assert.strictEqual(result.session_id, 15660554);
  assert.strictEqual(result.max_cols, 4);
  assert.strictEqual(result.rows.length, 3);
  assert.strictEqual(result.rows[1].is_aisle, true);
  assert.strictEqual(result.stats.total_seats, 6);
  assert.strictEqual(result.stats.available_seats, 3);
  assert.strictEqual(result.stats.booked_seats, 3);
  assert.strictEqual(result.stats.occupancy_pct, 50);
}
