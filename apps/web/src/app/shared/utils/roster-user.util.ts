import { RosterDisplayUser } from '@web-app/services/api-service/roster-display.service';

/** Display name of a roster user, or "Unknown" when none is set. */
export function rosterName(user: RosterDisplayUser): string {
  const first = user.firstName || user.first_name || '';
  const last = user.lastName || user.last_name || '';
  return `${first} ${last}`.trim() || user.name?.trim() || 'Unknown';
}

export function rosterEmail(user: RosterDisplayUser): string {
  return user.contact?.email || user.email || '';
}

const AVATAR_TONES = [
  'bg-ink text-highlight',
  'bg-highlight text-on-highlight',
  'bg-ink text-on-ink',
] as const;

/** Stable avatar colour for a name, so a person keeps the same tile everywhere. */
export function avatarTone(name: string): string {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

/** Case-insensitive match on name or email; an empty term matches everyone. */
export function matchesRosterSearch(user: RosterDisplayUser, term: string): boolean {
  const needle = term.trim().toLowerCase();
  if (!needle) return true;
  return rosterName(user).toLowerCase().includes(needle) || rosterEmail(user).toLowerCase().includes(needle);
}
