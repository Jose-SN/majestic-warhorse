import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ActivitySeverity, ActivityService } from 'src/app/core/activity/activity.service';

const ICONS: Record<ActivitySeverity, string> = {
  success: 'check_circle',
  error: 'error',
  warn: 'warning',
};

// Full class names, so Tailwind can see them (it cannot read 'ds-toast-' + severity).
const TONES: Record<ActivitySeverity, string> = {
  success: 'ds-toast-success',
  error: 'ds-toast-error',
  warn: 'ds-toast-warn',
};

/** Root-mounted renderer for `ActivityService`: a bottom-right stack, or one top banner on phones. */
@Component({
  selector: 'app-activity-toast-stack',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div
      class="pointer-events-none fixed z-[13000] flex flex-col gap-2"
      [class]="
        banner
          ? 'inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] mx-auto w-[min(20rem,calc(100vw-1.5rem))]'
          : 'bottom-4 right-4 w-[min(22rem,calc(100vw-2rem))]'
      "
      [attr.role]="banner ? null : 'region'"
      [attr.aria-label]="banner ? null : 'Activity notifications'"
      aria-live="polite"
      data-testid="activity-toast-stack"
    >
      @for (toast of activity.activeToasts(); track toast.id) {
        <div
          class="ds-toast ds-toast-in pointer-events-auto flex min-h-12 items-start gap-3 border px-3.5 py-3 "
          [class]="
            tone(toast.severity) + (banner ? ' rounded-2xl' : ' rounded-card')
          "
          [attr.role]="banner ? null : toast.severity === 'error' ? 'alert' : 'status'"
          [attr.data-testid]="'activity-toast-' + toast.severity"
        >
          <span class="ds-toast-icon material-symbols-outlined shrink-0" aria-hidden="true">{{
            icon(toast.severity)
          }}</span>
          <div class="min-w-0 flex-1">
            <p class="text-ui-sm font-semibold" [class.line-clamp-2]="banner">{{ toast.summary }}</p>
            @if (toast.detail) {
              <p class="text-ui-xs opacity-90" [class.line-clamp-2]="banner">{{ toast.detail }}</p>
            }
          </div>
          <button
            type="button"
            class="ds-smooth -my-1 -mr-1.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-icon border-0 bg-transparent text-inherit opacity-70 hover:bg-black/5 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-primary"
            aria-label="Dismiss notification"
            (click)="activity.dismissToast(toast.id)"
          >
            <span class="material-symbols-outlined text-[1.125rem]" aria-hidden="true">close</span>
          </button>
        </div>
      }
    </div>
  `,
})
export class ActivityToastStackComponent {
  protected readonly activity = inject(ActivityService);

  protected get banner(): boolean {
    return this.activity.presentation() === 'banner';
  }

  protected tone(severity: ActivitySeverity): string {
    return TONES[severity];
  }

  protected icon(severity: ActivitySeverity): string {
    return ICONS[severity];
  }
}
