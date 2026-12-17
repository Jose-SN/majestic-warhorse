import { addDays, dayKey, isSameDay, monthWeeks, startOfWeek, weekDays } from './calendar-grid';

describe('calendar-grid', () => {
  it('builds Monday-first weeks that cover December 2026', () => {
    const weeks = monthWeeks(2026, 11);
    expect(weeks.length).toBe(5);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    // 1 Dec 2026 is a Tuesday, so the grid starts on Monday 30 Nov.
    expect(dayKey(weeks[0][0])).toBe('2026-11-30');
    expect(dayKey(weeks[0][1])).toBe('2026-12-01');
    // 31 Dec is a Thursday; the last week ends on Sunday 3 Jan.
    expect(dayKey(weeks[4][6])).toBe('2027-01-03');
  });

  it('starts a month that begins on Monday with no leading days', () => {
    // 1 Feb 2027 is a Monday and the month is exactly four weeks.
    const weeks = monthWeeks(2027, 1);
    expect(weeks.length).toBe(4);
    expect(dayKey(weeks[0][0])).toBe('2027-02-01');
  });

  it('treats Sunday as the last day of its week', () => {
    expect(dayKey(startOfWeek(new Date(2026, 11, 13)))).toBe('2026-12-07');
    expect(dayKey(weekDays(new Date(2026, 11, 13))[6])).toBe('2026-12-13');
  });

  it('adds days across a month boundary without mutating the input', () => {
    const start = new Date(2026, 11, 30, 18, 30);
    expect(dayKey(addDays(start, 3))).toBe('2027-01-02');
    expect(start.getDate()).toBe(30);
  });

  it('compares days ignoring time', () => {
    expect(isSameDay(new Date(2026, 11, 15, 1), new Date(2026, 11, 15, 23))).toBe(true);
    expect(isSameDay(new Date(2026, 11, 15), new Date(2026, 11, 16))).toBe(false);
  });
});
