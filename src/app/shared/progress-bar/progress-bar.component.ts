import { ChangeDetectionStrategy, Component, Input, input } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Pre-existing selector (used across templates as <progress-bar>); renaming is a separate change.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'progress-bar',
  standalone: true,
  styles: [
    `
      .progress-outer {
        width: 100%;
        margin: 10px 0;
        padding: 3px;
        background-color: #f4f4f4;
        border: 1px solid #dcdcdc;
        color: #fff;
        border-radius: 20px;
        text-align: center;
      }
      .progress-inner {
        // min-width: 15%;
        min-height: 18px;
        white-space: nowrap;
        overflow: hidden;
        padding: 0px;
        border-radius: 20px;
      }
    `,
  ],
  template: `<div class="progress-outer">
    <div
      class="progress-inner"
      [style.width]="whichProgress(progress()) + '%'"
      [style.background-color]="degraded() == null ? color : whichColor(progress())"
    >
      @if (!disabledP) {
        <ng-container> {{ whichProgress(progress()) }}% </ng-container>
      } @else {
        <ng-container>
          {{ whichProgress(progress()) }}
        </ng-container>
      }
    </div>
  </div> `,
})
export class ProgressBarComponent {
  /** Inputs **/
  readonly progress = input.required<string>();
  @Input() color: string;
  readonly degraded = input<any>(undefined, { alias: 'color-degraded' });
  @Input('disable-percentage') disabledP: boolean;

  constructor() {
    // Default color
    this.color = '#488aff';
    this.disabledP = false;
  }

  /**
   * Returns a color for a certain percent
   * @param percent The current progress
   */
  whichColor(percent: string) {
    // Get all entries index as an array
    let k: Array<any> = Object.keys(this.degraded());
    // Convert string to number
    k.forEach((e, i) => (k[i] = +e));
    // Sort them by value
    k = k.sort((a, b) => a - b);
    // Percent as number
    const p = +percent;
    // Set last by default as the first occurrence
    let last = k[0];
    // Foreach keys
    for (const val of k) {
      // if current val is < than percent
      if (val < p) {
        last = val;
      }
      // if val >= percent then the val that we could show has been reached
      else if (val >= p - 1) {
        return this.degraded()[last];
      }
    }
    // if its the last one return the last
    return this.degraded()[last];
  }

  whichProgress(progress: string) {
    try {
      return Math.round(+progress * 100) / 100;
    } catch {
      return progress;
    }
  }
}
