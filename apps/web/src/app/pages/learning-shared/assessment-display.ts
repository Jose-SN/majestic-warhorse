import { IAttemptQuestionResult } from '@web-app/services/api-service/assessments-api.service';

/** Text of a response or answer key: option ids become their option text; short answers are shown as typed. */
export function answerText(result: IAttemptQuestionResult, ids: string[] | undefined): string {
  const values = ids ?? [];
  if (!values.length) return '';
  if (result.type === 'short' || !result.options?.length) return values.join(', ');
  const byId = new Map(result.options.map((option) => [option.id, option.text]));
  return values.map((id) => byId.get(id) ?? id).join(', ');
}

/** Score as a whole-number-friendly percentage: 92, 87.5. */
export function percent(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : `${Math.round(value * 10) / 10}%`;
}

/** "Attempt #2 (latest)" style label. */
export function attemptLabel(attemptNumber: number, isLatest: boolean): string {
  return `Attempt #${attemptNumber}${isLatest ? ' (latest)' : ''}`;
}
