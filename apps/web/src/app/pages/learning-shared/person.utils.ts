import { RosterDisplayUser } from '@web-app/services/api-service/roster-display.service';

/** Best available display name for a roster user, or '' when none is set. */
export function displayName(user: RosterDisplayUser): string {
  const first = user.firstName || user.first_name || '';
  const last = user.lastName || user.last_name || '';
  return `${first} ${last}`.trim() || user.name?.trim() || '';
}

/** Up to two initials for an avatar; '?' for an empty name. */
export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?'
  );
}

/** "1 course" / "2 courses". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
