import { PaginatedResponse, RosterRow } from 'src/app/models/roster.model';

/** Extracts the roster-row array from a paginated or bare-array response. */
export function rosterRowsFrom(res: PaginatedResponse<RosterRow> | RosterRow[] | null): RosterRow[] {
  const data = (res as PaginatedResponse<RosterRow>)?.data ?? (res as RosterRow[]);
  return Array.isArray(data) ? data : [];
}

/**
 * Cache key for a roster request. Keyed by organization and status so that, for
 * example, the active and pending sets for one org are stored separately and an
 * organization switch never returns another org's rows. Empty status → 'all'.
 */
export function rosterKey(
  organizationId: string | undefined | null,
  status: string | undefined | null
): string {
  return `${organizationId || 'none'}::${status || 'all'}`;
}
