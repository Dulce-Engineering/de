import { test } from 'node:test';
import assert from 'node:assert';
import Recurrence from '../../public/app/tempustoi/lib/Recurrence.js';

test('Recurrence.Normalize_Weekdays()', Test_Normalize_Weekdays);
test('Recurrence.Align_Start_Time()', Test_Align_Start_Time);
test('Recurrence.Next_Time()', Test_Next_Time);
test('Recurrence.Format()', Test_Format);

function Test_Normalize_Weekdays()
{
  assert.deepStrictEqual(Recurrence.Normalize_Weekdays(null), []);
  assert.deepStrictEqual(Recurrence.Normalize_Weekdays([]), []);

  assert.deepStrictEqual(
    Recurrence.Normalize_Weekdays(['WEEKDAYS_FRIDAY', 'WEEKDAYS_MONDAY', 'WEEKDAYS_FRIDAY']),
    ['WEEKDAYS_MONDAY', 'WEEKDAYS_FRIDAY']
  );

  assert.deepStrictEqual(
    Recurrence.Normalize_Weekdays('WEEKDAYS_SUNDAY, WEEKDAYS_WEDNESDAY, INVALID_DAY'),
    ['WEEKDAYS_WEDNESDAY', 'WEEKDAYS_SUNDAY']
  );
}

function Test_Align_Start_Time()
{
  // 2026-10-01 is a Thursday
  const thursday = new Date(2026, 9, 1, 9, 30, 0).getTime();

  // Already on a selected weekday -> unchanged
  const same_day = Recurrence.Align_Start_Time(thursday, {
    rate: 1,
    scale: 'SCALE_WEEK',
    weekdays: ['WEEKDAYS_TUESDAY', 'WEEKDAYS_THURSDAY']
  });
  assert.strictEqual(same_day, thursday);

  // Selected day later in the same week -> Friday 2026-10-02 09:30
  const later_same_week = Recurrence.Align_Start_Time(thursday, {
    rate: 1,
    scale: 'SCALE_WEEK',
    weekdays: ['WEEKDAYS_MONDAY', 'WEEKDAYS_FRIDAY']
  });
  assert.strictEqual(later_same_week, new Date(2026, 9, 2, 9, 30, 0).getTime());

  // Selected days earlier in the week -> wraps to next Monday 2026-10-05 09:30
  const wrap_next_week = Recurrence.Align_Start_Time(thursday, {
    rate: 1,
    scale: 'SCALE_WEEK',
    weekdays: ['WEEKDAYS_MONDAY', 'WEEKDAYS_WEDNESDAY']
  });
  assert.strictEqual(wrap_next_week, new Date(2026, 9, 5, 9, 30, 0).getTime());

  // Non-weekly or rate 0 -> unchanged
  assert.strictEqual(
    Recurrence.Align_Start_Time(thursday, { rate: 0, scale: 'SCALE_WEEK', weekdays: ['WEEKDAYS_MONDAY'] }),
    thursday
  );
  assert.strictEqual(
    Recurrence.Align_Start_Time(thursday, { rate: 1, scale: 'SCALE_DAY', weekdays: ['WEEKDAYS_MONDAY'] }),
    thursday
  );
}

function Test_Next_Time()
{
  // Non-recurring returns null
  const mon_w1 = new Date(2026, 9, 5, 9, 0, 0).getTime(); // Mon 2026-10-05 09:00
  assert.strictEqual(Recurrence.Next_Time(mon_w1, { rate: 0, scale: 'SCALE_WEEK' }, mon_w1), null);

  // Weekly multi-day (Mon & Fri, rate 1): Mon -> Fri same week
  const mon_fri = { rate: 1, scale: 'SCALE_WEEK', weekdays: ['WEEKDAYS_MONDAY', 'WEEKDAYS_FRIDAY'] };
  const fri_w1 = new Date(2026, 9, 9, 9, 0, 0).getTime();
  assert.strictEqual(Recurrence.Next_Time(mon_w1, mon_fri, mon_w1), fri_w1);

  // Weekly multi-day wrap (Mon & Fri, rate 1): Fri -> next Mon
  const mon_w2 = new Date(2026, 9, 12, 9, 0, 0).getTime();
  assert.strictEqual(Recurrence.Next_Time(fri_w1, mon_fri, fri_w1), mon_w2);

  // Biweekly multi-day (Mon & Wed, rate 2): Mon W1 -> Wed W1 -> Mon W3
  const biweekly = { rate: 2, scale: 'SCALE_WEEK', weekdays: ['WEEKDAYS_MONDAY', 'WEEKDAYS_WEDNESDAY'] };
  const wed_w1 = new Date(2026, 9, 7, 9, 0, 0).getTime();
  const mon_w3 = new Date(2026, 9, 19, 9, 0, 0).getTime();
  assert.strictEqual(Recurrence.Next_Time(mon_w1, biweekly, mon_w1), wed_w1);
  assert.strictEqual(Recurrence.Next_Time(wed_w1, biweekly, wed_w1), mon_w3);

  // Catch-up across multiple elapsed occurrences (now is Thu W2 -> next is Mon W3)
  const thu_w2 = new Date(2026, 9, 15, 12, 0, 0).getTime();
  assert.strictEqual(Recurrence.Next_Time(mon_w1, biweekly, thu_w2), mon_w3);

  // Single weekday Sunday, rate 2 -> +14 days
  const sun_w1 = new Date(2026, 9, 11, 18, 0, 0).getTime(); // Sun 2026-10-11
  const sun_w3 = new Date(2026, 9, 25, 18, 0, 0).getTime(); // Sun 2026-10-25
  const biweekly_sun = { rate: 2, scale: 'SCALE_WEEK', weekdays: ['WEEKDAYS_SUNDAY'] };
  assert.strictEqual(Recurrence.Next_Time(sun_w1, biweekly_sun, sun_w1), sun_w3);

  // Weekly with no weekdays selected -> falls back to rate * 7 days
  const no_days = { rate: 2, scale: 'SCALE_WEEK', weekdays: null };
  assert.strictEqual(Recurrence.Next_Time(mon_w1, no_days, mon_w1), mon_w3);

  // Daily recurrence
  const tue_w1 = new Date(2026, 9, 6, 9, 0, 0).getTime();
  assert.strictEqual(Recurrence.Next_Time(mon_w1, { rate: 1, scale: 'SCALE_DAY' }, mon_w1), tue_w1);

  // Already in the future -> returns original time unchanged
  const earlier_now = new Date(2026, 9, 4, 9, 0, 0).getTime();
  assert.strictEqual(Recurrence.Next_Time(mon_w1, mon_fri, earlier_now), mon_w1);
}

function Test_Format()
{
  assert.strictEqual(Recurrence.Format(null), null);
  assert.strictEqual(Recurrence.Format({ rate: 0, scale: 'SCALE_WEEK' }), null);

  assert.strictEqual(
    Recurrence.Format({ rate: 1, scale: 'SCALE_WEEK', weekdays: ['WEEKDAYS_MONDAY', 'WEEKDAYS_FRIDAY'] }),
    'Every week on Monday, Friday'
  );

  assert.strictEqual(
    Recurrence.Format({ rate: 2, scale: 'SCALE_WEEK', weekdays: 'WEEKDAYS_WEDNESDAY,WEEKDAYS_MONDAY' }),
    'Every 2 weeks on Monday, Wednesday'
  );

  assert.strictEqual(
    Recurrence.Format({ rate: 1, scale: 'SCALE_WEEK', weekdays: null }),
    'Every week'
  );

  assert.strictEqual(
    Recurrence.Format({ rate: 3, scale: 'SCALE_DAY' }),
    'Every 3 days'
  );
}
