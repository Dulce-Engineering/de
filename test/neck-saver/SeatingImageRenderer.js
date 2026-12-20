import assert from "node:assert/strict";
import { test } from "node:test";
import SeatingImageRenderer from "../../public/app/neck-saver/lib/SeatingImageRenderer.js";

test("SeatingImageRenderer.Format_Session_Time()", Test_Format_Session_Time);
test("SeatingImageRenderer.Group_Row_Seats()", Test_Group_Row_Seats);
test("SeatingImageRenderer.Compute_Layout()", Test_Compute_Layout);
test("SeatingImageRenderer.Build_Filename()", Test_Build_Filename);

function Test_Format_Session_Time()
{
  assert.strictEqual(
    SeatingImageRenderer.Format_Session_Time("2026-12-19T21:30"),
    "Sat 19 Dec, 9:30 PM"
  );
  assert.strictEqual(
    SeatingImageRenderer.Format_Session_Time("2026-12-20T09:05"),
    "Sun 20 Dec, 9:05 AM"
  );
  assert.strictEqual(
    SeatingImageRenderer.Format_Session_Time("2026-12-20T12:00"),
    "Sun 20 Dec, 12:00 PM"
  );
  assert.strictEqual(SeatingImageRenderer.Format_Session_Time(""), "");
}

function Test_Group_Row_Seats()
{
  // Scenario 1: Couples seats pair into span=2 items
  {
    const row_d =
    [
      { kind: "spacer" },
      { kind: "companion", seat_name: "D1", is_available: true },
      { kind: "doublerec", seat_name: "D4", related_seats: ["D5"], is_available: false },
      { kind: "doublerec", seat_name: "D5", related_seats: ["D4"], is_available: false },
      { kind: "doublerec", seat_name: "D6", related_seats: ["D7"], is_available: true },
      { kind: "doublerec", seat_name: "D7", related_seats: ["D6"], is_available: true }
    ];

    const grouped = SeatingImageRenderer.Group_Row_Seats(row_d);
    assert.strictEqual(grouped.length, 3);
    assert.strictEqual(grouped[0].kind, "companion");
    assert.strictEqual(grouped[0].span, 1);
    assert.strictEqual(grouped[1].kind, "doublerec");
    assert.strictEqual(grouped[1].span, 2);
    assert.strictEqual(grouped[1].is_available, false);
    assert.strictEqual(grouped[2].kind, "doublerec");
    assert.strictEqual(grouped[2].span, 2);
    assert.strictEqual(grouped[2].is_available, true);
  }

  // Scenario 2: Private Box groups 4 seats into one double-height span=4 item
  {
    const row_r =
    [
      { kind: "boxpod", seat_name: "R1", is_available: false },
      { kind: "boxpod", seat_name: "R2", is_available: false },
      { kind: "boxpod", seat_name: "R3", is_available: false },
      { kind: "boxpod", seat_name: "R4", is_available: false }
    ];

    const grouped = SeatingImageRenderer.Group_Row_Seats(row_r);
    assert.strictEqual(grouped.length, 1);
    assert.strictEqual(grouped[0].kind, "boxpod");
    assert.strictEqual(grouped[0].span, 4);
    assert.strictEqual(grouped[0].is_double_height, true);
  }
}

function Test_Compute_Layout()
{
  const seating =
  {
    max_cols: 34,
    rows:
    [
      { row_name: "A", is_aisle: false, seats: [{ kind: "standard_front", is_available: true }] },
      { row_name: "", is_aisle: true, seats: [] },
      {
        row_name: "R",
        is_aisle: false,
        seats:
        [
          { kind: "boxpod", is_available: false, is_double_height: true },
          { kind: "boxpod", is_available: false, is_double_height: true },
          { kind: "boxpod", is_available: false, is_double_height: true },
          { kind: "boxpod", is_available: false, is_double_height: true }
        ]
      }
    ]
  };

  const layout = SeatingImageRenderer.Compute_Layout(seating);
  assert.strictEqual(layout.width, 1080);
  assert.strictEqual(layout.row_layouts.length, 3);
  assert.strictEqual(layout.row_layouts[1].is_aisle, true);
  assert.strictEqual(layout.row_layouts[2].height, 40);
  assert.ok(layout.height > layout.legend_y);
}

function Test_Build_Filename()
{
  const filename = SeatingImageRenderer.Build_Filename(
    { id: 15660554, movie_name: "Dune: Part Three", start_time: "2026-12-19T21:30" },
    { session_id: 15660554 }
  );
  assert.strictEqual(filename, "neck-saver-dune-part-three-2026-12-19T21-30-15660554.png");
}
