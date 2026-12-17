import { TestBed } from '@angular/core/testing';

import {
  ACTIVITY_TOAST_PRESENTATION,
  ActivityPresentation,
  ActivityService,
  BANNER_TOAST_DURATION_MS,
  STACK_TOAST_DURATION_MS,
} from './activity.service';

describe('ActivityService', () => {
  function create(presentation: ActivityPresentation): ActivityService {
    TestBed.configureTestingModule({
      providers: [{ provide: ACTIVITY_TOAST_PRESENTATION, useValue: presentation }],
    });
    return TestBed.inject(ActivityService);
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('adds one toast per detail line', () => {
    const activity = create('stack');
    activity.error('Could not save', ['Name is required.', 'Email is invalid.']);
    expect(activity.activeToasts().map((t) => t.detail)).toEqual([
      'Name is required.',
      'Email is invalid.',
    ]);
    expect(activity.activeToasts().every((t) => t.severity === 'error')).toBe(true);
  });

  it('shows a title-only toast when there is no detail, and a default for errors', () => {
    const activity = create('stack');
    activity.success('Saved');
    activity.error('Failed');
    const [ok, bad] = activity.activeToasts();
    expect(ok.detail).toBe('');
    expect(bad.detail).toBe('An unexpected error occurred');
  });

  it('treats info as a warning', () => {
    const activity = create('stack');
    activity.info('Heads up', 'Slow connection');
    expect(activity.activeToasts()[0].severity).toBe('warn');
  });

  it('turns a failure into readable lines', () => {
    const activity = create('stack');
    activity.notifyFailure('Could not load', { error: { message: 'Server is down' } });
    expect(activity.activeToasts()[0].detail).toBe('Server is down');
  });

  it('stack: every toast dismisses on its own after 5s', () => {
    const activity = create('stack');
    activity.success('One');
    vi.advanceTimersByTime(2000);
    activity.success('Two');
    expect(activity.activeToasts()).toHaveLength(2);

    vi.advanceTimersByTime(STACK_TOAST_DURATION_MS - 2000);
    expect(activity.activeToasts().map((t) => t.summary)).toEqual(['Two']);
    vi.advanceTimersByTime(2000);
    expect(activity.activeToasts()).toHaveLength(0);
  });

  it('banner: shows one at a time, the next appears after the first times out', () => {
    const activity = create('banner');
    activity.success('One');
    activity.warn('Two');
    expect(activity.activeToasts().map((t) => t.summary)).toEqual(['One']);

    vi.advanceTimersByTime(BANNER_TOAST_DURATION_MS);
    expect(activity.activeToasts().map((t) => t.summary)).toEqual(['Two']);
    vi.advanceTimersByTime(BANNER_TOAST_DURATION_MS);
    expect(activity.activeToasts()).toHaveLength(0);
  });

  it('dismissToast removes the toast and clear drops everything', () => {
    const activity = create('stack');
    activity.success('One');
    activity.success('Two');
    activity.dismissToast(activity.activeToasts()[0].id);
    expect(activity.activeToasts().map((t) => t.summary)).toEqual(['Two']);

    activity.clear();
    expect(activity.activeToasts()).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
