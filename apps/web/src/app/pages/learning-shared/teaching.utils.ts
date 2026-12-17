import { ITeacherCourse, ITeacherSession } from '@web-app/services/api-service/learning-history-api.service';
import { plural } from './person.utils';

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isUpcoming(session: ITeacherSession): boolean {
  return session.status === 'scheduled' || session.status === 'live';
}

/** "Dec 10, 2026 · Course · 74 attendees" (attendance is left out for upcoming classes). */
export function sessionMeta(session: ITeacherSession): string {
  return [
    formatDate(session.scheduledStart),
    session.courseTitle,
    isUpcoming(session) ? '' : plural(session.attendees, 'attendee'),
  ]
    .filter((part) => !!part)
    .join(' · ');
}

export function sessionChip(session: ITeacherSession): { label: string; tone: string } {
  if (session.status === 'live') return { label: 'Live now', tone: 'bg-live-soft text-live-strong' };
  if (session.status === 'scheduled') return { label: 'Scheduled', tone: 'bg-highlight-soft text-content' };
  return session.hasReplay
    ? { label: 'Replay published', tone: 'bg-cat-green-soft text-cat-green-fg' }
    : { label: 'No replay', tone: 'bg-surface-alt text-content-muted' };
}

export function courseSummary(course: ITeacherCourse): string {
  return `${plural(course.chapters, 'chapter')} · ${plural(course.lessons, 'lesson')} · ${plural(course.students, 'student')}`;
}
