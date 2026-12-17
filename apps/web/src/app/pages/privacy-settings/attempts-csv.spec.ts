import { attemptsToCsvRows } from './attempts-csv';

describe('attemptsToCsvRows', () => {
  it('returns only the header row when the export has no attempts', () => {
    expect(attemptsToCsvRows({ data: { assessmentAttempts: [] } })).toEqual([
      ['Assessment ID', 'Course ID', 'Attempt', 'Status', 'Started', 'Submitted', 'Score', 'Out of', 'Percent', 'Passed'],
    ]);
    expect(attemptsToCsvRows(null).length).toBe(1);
    expect(attemptsToCsvRows({ data: {} }).length).toBe(1);
  });

  it('maps each attempt to a row, blanking missing values and spelling out booleans', () => {
    const rows = attemptsToCsvRows({
      data: {
        assessmentAttempts: [
          {
            assessment_id: 'a1',
            course_id: 'c1',
            attempt_number: 2,
            status: 'graded',
            started_at: '2026-01-02T10:00:00Z',
            submitted_at: null,
            score_points: 8,
            max_points: 10,
            score_percent: '80.00',
            passed: true,
          },
          null,
          'junk',
        ],
      },
    });
    expect(rows.length).toBe(2);
    expect(rows[1]).toEqual(['a1', 'c1', 2, 'graded', '2026-01-02T10:00:00Z', '', 8, 10, '80.00', 'Yes']);
  });
});
