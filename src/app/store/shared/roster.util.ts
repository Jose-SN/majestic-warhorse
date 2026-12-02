import { PaginatedResponse, RosterRow } from 'src/app/models/roster.model';

/** Extracts the roster-row array from a paginated or bare-array response. */
export function rosterRowsFrom(res: PaginatedResponse<RosterRow> | RosterRow[] | null): RosterRow[] {
  const data = (res as PaginatedResponse<RosterRow>)?.data ?? (res as RosterRow[]);
  return Array.isArray(data) ? data : [];
}
