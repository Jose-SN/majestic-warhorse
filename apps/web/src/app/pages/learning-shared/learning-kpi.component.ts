import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type KpiTone = 'tile' | 'highlight' | 'ink' | 'green';

const ICON_TONES: Record<KpiTone, string> = {
  tile: 'bg-surface-alt border border-border',
  highlight: 'bg-highlight-soft',
  ink: 'bg-ink text-highlight',
  green: 'bg-cat-green-soft text-cat-green-fg',
};

/** One KPI card of a learning dashboard: icon tile, optional hint, value and label. */
@Component({
  selector: 'app-learning-kpi',
  template: `
    <div class="ds-card flex h-full flex-col justify-between gap-2 p-bento-sm">
      <div class="flex items-center justify-between gap-2">
        <span class="flex size-9 items-center justify-center rounded-icon" [class]="iconTone()" aria-hidden="true">
          <span class="material-symbols-outlined text-ui-md">{{ icon() }}</span>
        </span>
        @if (hint()) {
          <span class="text-ui-2xs font-semibold text-content-muted">{{ hint() }}</span>
        }
      </div>
      <div class="flex flex-col-reverse">
        <span class="text-ui-sm text-content-muted">{{ label() }}</span>
        <span class="font-display text-ui-lg font-bold tabular-nums">{{ value() }}</span>
      </div>
    </div>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearningKpiComponent {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly hint = input<string>('');
  readonly tone = input<KpiTone>('tile');

  protected readonly iconTone = computed(() => ICON_TONES[this.tone()]);
}
