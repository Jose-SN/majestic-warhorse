import { DestroyRef, Injectable, InjectionToken, computed, inject, signal } from '@angular/core';

import { DEFAULT_FAILURE_MESSAGE, toMessageLines } from './activity-message.util';

export type ActivitySeverity = 'success' | 'error' | 'warn';
export type ActivityPresentation = 'stack' | 'banner';

export interface ActivityMessage {
  id: string;
  severity: ActivitySeverity;
  /** Short title. */
  summary: string;
  /** Body line; empty when the toast is just a title. */
  detail: string;
}

/** How long one toast stays up, per presentation. */
export const STACK_TOAST_DURATION_MS = 5000;
export const BANNER_TOAST_DURATION_MS = 2000;

/** Viewports at or below this width show one banner at a time instead of a stack. */
export const BANNER_MEDIA_QUERY = '(max-width: 767px)';

/** Overrides the presentation (tests, or an app shell that always wants one style). */
export const ACTIVITY_TOAST_PRESENTATION = new InjectionToken<ActivityPresentation | null>(
  'Activity toast presentation',
  { factory: () => null }
);

/**
 * The one app-wide channel for success, error and warning messages. Components and
 * effects call `success`, `error`, `warn` or `notifyFailure`; the root
 * `ActivityToastStackComponent` renders `activeToasts()`.
 */
@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly forcedPresentation = inject(ACTIVITY_TOAST_PRESENTATION);
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  private readonly queue = signal<ActivityMessage[]>([]);
  readonly presentation = signal<ActivityPresentation>(this.forcedPresentation ?? 'stack');

  /** Stack shows every queued toast; banner shows only the oldest. */
  readonly activeToasts = computed(() =>
    this.presentation() === 'banner' ? this.queue().slice(0, 1) : this.queue()
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.clearTimers());

    if (!this.forcedPresentation && typeof matchMedia === 'function') {
      const query = matchMedia(BANNER_MEDIA_QUERY);
      const apply = () => this.setPresentation(query.matches ? 'banner' : 'stack');
      apply();
      query.addEventListener?.('change', apply);
      destroyRef.onDestroy(() => query.removeEventListener?.('change', apply));
    }
  }

  success(summary: string, detail: string | string[] = ''): void {
    this.push('success', summary, detail);
  }

  /** An empty detail reads "An unexpected error occurred". */
  error(summary: string, detail: string | string[] = ''): void {
    const lines = this.lines(detail);
    this.push('error', summary, lines.length ? lines : DEFAULT_FAILURE_MESSAGE);
  }

  warn(summary: string, detail: string | string[] = ''): void {
    this.push('warn', summary, detail);
  }

  /** Alias for `warn`: there is no separate info style. */
  info(summary: string, detail: string | string[] = ''): void {
    this.warn(summary, detail);
  }

  /** Error toast for anything a failed call threw (string, `Error`, HTTP error, array). */
  notifyFailure(summary: string, source: unknown): void {
    this.error(summary, toMessageLines(source));
  }

  dismissToast(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.queue.update((queue) => queue.filter((toast) => toast.id !== id));
    this.syncTimers();
  }

  /** Drops every toast, e.g. when the signed-in user or organization changes. */
  clear(): void {
    this.clearTimers();
    this.queue.set([]);
  }

  private setPresentation(next: ActivityPresentation): void {
    if (this.presentation() === next) {
      return;
    }
    this.presentation.set(next);
    this.syncTimers();
  }

  private push(severity: ActivitySeverity, summary: string, detail: string | string[]): void {
    const lines = this.lines(detail);
    const added = (lines.length ? lines : ['']).map<ActivityMessage>((line) => ({
      id: crypto.randomUUID(),
      severity,
      summary,
      detail: line,
    }));
    this.queue.update((queue) => [...queue, ...added]);
    this.syncTimers();
  }

  private lines(detail: string | string[]): string[] {
    return (Array.isArray(detail) ? detail : [detail]).map((line) => line.trim()).filter(Boolean);
  }

  /** Every visible toast has exactly one timer; hidden banner toasts have none. */
  private syncTimers(): void {
    const visible = new Set(this.activeToasts().map((toast) => toast.id));
    for (const [id, timer] of this.timers) {
      if (!visible.has(id)) {
        clearTimeout(timer);
        this.timers.delete(id);
      }
    }
    const duration =
      this.presentation() === 'banner' ? BANNER_TOAST_DURATION_MS : STACK_TOAST_DURATION_MS;
    for (const id of visible) {
      if (!this.timers.has(id)) {
        this.timers.set(
          id,
          setTimeout(() => this.dismissToast(id), duration)
        );
      }
    }
  }

  private clearTimers(): void {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
  }
}
