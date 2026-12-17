import { ILiveClass } from '@web-app/services/api-service/live-classes-api.service';
import {
  buildIcs,
  categoryPills,
  matchesFilter,
  pickFeatured,
  safeLink,
  weekDays,
} from './live-classes.view-model';

const NOW = new Date(2026, 11, 10, 12, 0).getTime();
const at = (hours: number) => new Date(NOW + hours * 3600000).toISOString();
const cls = (over: Partial<ILiveClass>): ILiveClass => ({
  id: 'a',
  courseId: 'c',
  title: 'T',
  scheduledStart: at(1),
  status: 'scheduled',
  provider: 'demo',
  ...over,
});

describe('live classes view-model', () => {
  it('features the earliest live class', () => {
    const picked = pickFeatured(
      [
        cls({ id: 'late', status: 'live', scheduledStart: at(-1) }),
        cls({ id: 'early', status: 'live', scheduledStart: at(-2) }),
      ],
      NOW
    );
    expect(picked).toEqual(expect.objectContaining({ kind: 'live' }));
    expect(picked?.liveClass.id).toBe('early');
  });

  it('falls back to the next scheduled class as next', () => {
    const picked = pickFeatured(
      [cls({ id: 'past', scheduledStart: at(-30) }), cls({ id: 'soon', scheduledStart: at(2) })],
      NOW
    );
    expect(picked?.kind).toBe('next');
    expect(picked?.liveClass.id).toBe('soon');
  });

  it('returns null when only ended classes exist', () => {
    expect(pickFeatured([cls({ status: 'ended' })], NOW)).toBeNull();
  });

  it('merges categories ignoring case and spaces, skipping blanks', () => {
    const pills = categoryPills([
      { courseCategory: 'Maths' },
      { courseCategory: ' maths ' },
      { courseCategory: '  ' },
      {},
      { courseCategory: 'Art' },
    ]);
    expect(pills).toEqual(['Art', 'Maths']);
  });

  it('keeps the standing programmes first without repeating them', () => {
    const pills = categoryPills(
      [{ courseCategory: 'sunday school' }, { courseCategory: 'Art' }],
      ['Sunday School']
    );
    expect(pills).toEqual(['Sunday School', 'Art']);
  });

  it('matches title, course or host, ignoring case', () => {
    const item = { title: 'Fractions', courseTitle: 'Algebra', courseCategory: 'Maths' };
    expect(matchesFilter(item, 'Ada Lovelace', 'FRAC', null)).toBe(true);
    expect(matchesFilter(item, 'Ada Lovelace', 'algeb', null)).toBe(true);
    expect(matchesFilter(item, 'Ada Lovelace', 'lovelace', ' maths')).toBe(true);
    expect(matchesFilter(item, 'Ada Lovelace', 'zzz', null)).toBe(false);
    expect(matchesFilter(item, 'Ada Lovelace', '', 'Art')).toBe(false);
  });

  it('puts Sunday 13 Dec 2026 in the week starting Monday 7 Dec', () => {
    const days = weekDays(new Date(2026, 11, 13, 23, 0));
    expect(days.length).toBe(7);
    expect([days[0].getDate(), days[6].getDate()]).toEqual([7, 13]);
  });

  it('rejects javascript: and relative links', () => {
    expect(safeLink('javascript:alert(1)')).toBeNull();
    expect(safeLink('/live-class/1')).toBeNull();
    expect(safeLink('https://example.com/r')).toBe('https://example.com/r');
  });

  it('escapes commas, semicolons and newlines, with CRLF endings', () => {
    const ics = buildIcs([cls({ title: 'a,b;c\nd' })], new Date(NOW));
    expect(ics).toContain('SUMMARY:a\\,b\\;c\\nd\r\n');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  });

  it('omits canceled and ended classes and defaults a missing end to one hour', () => {
    const ics = buildIcs(
      [
        cls({ scheduledStart: '2026-12-10T10:00:00Z' }),
        cls({ id: 'x', status: 'canceled' }),
        cls({ id: 'y', status: 'ended' }),
      ],
      new Date(NOW)
    );
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(1);
    expect(ics).toContain('DTSTART:20261210T100000Z');
    expect(ics).toContain('DTEND:20261210T110000Z');
  });
});
