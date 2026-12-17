import { RosterDisplayService, RosterDisplayUser } from '@web-app/services/api-service/roster-display.service';
import { displayName } from './person.utils';

export interface RosterNames {
  teachers: Map<string, string>;
  students: Map<string, string>;
}

/**
 * Display names for an organization's teachers and students, keyed by user id.
 * Names are a nicety, so a failed lookup resolves to empty maps and callers
 * fall back to a generic label.
 */
export async function loadRosterNames(roster: RosterDisplayService, orgId: string): Promise<RosterNames> {
  const names: RosterNames = { teachers: new Map(), students: new Map() };
  if (!orgId) return names;
  try {
    const [teachers, students] = await Promise.all([roster.loadTeachers(orgId, ''), roster.loadStudents(orgId, '')]);
    const toMap = (users: RosterDisplayUser[]) =>
      new Map(users.map((u) => [u.id, displayName(u) || u.email || ''] as [string, string]));
    names.teachers = toMap(teachers);
    names.students = toMap(students);
  } catch {
    /* fall back to generic labels */
  }
  return names;
}
