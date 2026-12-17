import { ILiveClass } from '@web-app/services/api-service/live-classes-api.service';

export interface FeaturedClass<T extends ILiveClass = ILiveClass> {
  liveClass: T;
  kind: 'live' | 'next';
}

const HOUR_MS = 3_600_000;

const normalise = (value: string | null | undefined): string => (value ?? '').trim().toLowerCase();

/** The earliest live class, else the next scheduled one. `live` counts whatever the clock says. */
export function pickFeatured<T extends ILiveClass>(classes: T[], now: number): FeaturedClass<T> | null {
  const byStart = [...classes].sort((a, b) => Date.parse(a.scheduledStart) - Date.parse(b.scheduledStart));
  const live = byStart.find((c) => c.status === 'live');
  if (live) return { liveClass: live, kind: 'live' };
  const next = byStart.find(
    (c) => c.status === 'scheduled' && Date.parse(c.scheduledEnd || c.scheduledStart) >= now
  );
  return next ? { liveClass: next, kind: 'next' } : null;
}

/** The standing programmes first, then any other course category in use. */
export function categoryPills(items: { courseCategory?: string | null }[], standing: string[] = []): string[] {
  const byKey = new Map<string, string>();
  for (const { courseCategory } of [...standing.map((name) => ({ courseCategory: name })), ...items]) {
    const key = normalise(courseCategory);
    if (key && !byKey.has(key)) byKey.set(key, courseCategory!.trim());
  }
  const extras = [...byKey.values()].slice(standing.length).sort((a, b) => a.localeCompare(b));
  return [...standing, ...extras];
}

export function matchesFilter(
  item: { title: string; courseTitle?: string | null; courseCategory?: string | null },
  hostName: string,
  search: string,
  category: string | null
): boolean {
  if (category && normalise(item.courseCategory) !== normalise(category)) return false;
  const needle = normalise(search);
  return !needle || [item.title, item.courseTitle, hostName].some((text) => normalise(text).includes(needle));
}

/** The seven local days of `anchor`'s week, Monday first. */
export function weekDays(anchor: Date): Date[] {
  const offset = (anchor.getDay() + 6) % 7;
  return Array.from(
    { length: 7 },
    (_, i) => new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - offset + i)
  );
}

/** Absolute http(s) links only; anything else is not safe to render. */
export function safeLink(url: string): string | null {
  try {
    return ['http:', 'https:'].includes(new URL(url).protocol) ? url : null;
  } catch {
    return null;
  }
}

const icsDate = (time: number): string =>
  new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const icsText = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r\n|\r|\n/g, '\\n');

export function buildIcs(classes: ILiveClass[], now: Date): string {
  const events = classes
    .filter((c) => (c.status === 'scheduled' || c.status === 'live') && !Number.isNaN(Date.parse(c.scheduledStart)))
    .flatMap((c) => {
      const start = Date.parse(c.scheduledStart);
      const end = Date.parse(c.scheduledEnd ?? '') || start + HOUR_MS;
      return [
        'BEGIN:VEVENT',
        `UID:${c.id}@majestic-warhorse`,
        `DTSTAMP:${icsDate(now.getTime())}`,
        `DTSTART:${icsDate(start)}`,
        `DTEND:${icsDate(end)}`,
        `SUMMARY:${icsText(c.title)}`,
        'END:VEVENT',
      ];
    });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PetaxAI Learning//Live classes//EN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
