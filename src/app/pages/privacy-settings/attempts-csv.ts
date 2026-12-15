/** Assessment attempt columns written to the export, in order: [export key, header]. */
const COLUMNS: readonly (readonly [string, string])[] = [
  ['assessment_id', 'Assessment ID'],
  ['course_id', 'Course ID'],
  ['attempt_number', 'Attempt'],
  ['status', 'Status'],
  ['started_at', 'Started'],
  ['submitted_at', 'Submitted'],
  ['score_points', 'Score'],
  ['max_points', 'Out of'],
  ['score_percent', 'Percent'],
  ['passed', 'Passed'],
];

/**
 * Rows for the assessment-responses CSV, built from the attempts in the personal
 * data export. Returns the header row alone when there are no attempts, and
 * ignores anything in the payload that is not a record.
 */
export function attemptsToCsvRows(exportData: unknown): (string | number)[][] {
  const attempts = (exportData as { data?: { assessmentAttempts?: unknown } } | null)?.data?.assessmentAttempts;
  const rows: (string | number)[][] = [COLUMNS.map(([, header]) => header)];
  if (!Array.isArray(attempts)) return rows;

  for (const attempt of attempts) {
    if (!attempt || typeof attempt !== 'object') continue;
    const record = attempt as Record<string, unknown>;
    rows.push(COLUMNS.map(([key]) => cellValue(record[key])));
  }
  return rows;
}

function cellValue(value: unknown): string | number {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}
