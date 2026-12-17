/** Shown when a failure has no usable message. */
export const DEFAULT_FAILURE_MESSAGE = 'An unexpected error occurred';

/**
 * Turns whatever a failed call threw (a string, an `Error`, an HTTP error response,
 * an array of those) into the readable lines a toast shows, one line per toast.
 */
export function toMessageLines(source: unknown): string[] {
  const lines = collect(source).map((line) => line.trim()).filter(Boolean);
  return lines.length ? lines : [DEFAULT_FAILURE_MESSAGE];
}

function collect(source: unknown, depth = 0): string[] {
  if (source == null || depth > 3) {
    return [];
  }
  if (typeof source === 'string') {
    return [source];
  }
  if (Array.isArray(source)) {
    return source.flatMap((item) => collect(item, depth + 1));
  }
  if (typeof source === 'object') {
    const record = source as Record<string, unknown>;
    // HttpErrorResponse keeps the backend body in `error`; its own `message` is generic.
    const fromBody = collect(record['error'], depth + 1);
    if (fromBody.length) {
      return fromBody;
    }
    return collect(record['message'], depth + 1);
  }
  return [];
}
