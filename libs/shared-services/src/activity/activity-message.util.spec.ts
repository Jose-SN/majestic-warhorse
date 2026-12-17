import { DEFAULT_FAILURE_MESSAGE, toMessageLines } from './activity-message.util';

describe('toMessageLines', () => {
  it('returns a string as one line', () => {
    expect(toMessageLines('Nope')).toEqual(['Nope']);
  });

  it('prefers the backend body of an HTTP error over its generic message', () => {
    const http = { message: 'Http failure response for /x: 400', error: { message: 'Email is invalid.' } };
    expect(toMessageLines(http)).toEqual(['Email is invalid.']);
  });

  it('reads an Error message and flattens arrays', () => {
    expect(toMessageLines([new Error('A'), 'B'])).toEqual(['A', 'B']);
  });

  it('falls back to the default for empty or unknown input', () => {
    expect(toMessageLines(undefined)).toEqual([DEFAULT_FAILURE_MESSAGE]);
    expect(toMessageLines({ code: 5 })).toEqual([DEFAULT_FAILURE_MESSAGE]);
    expect(toMessageLines('  ')).toEqual([DEFAULT_FAILURE_MESSAGE]);
  });
});
