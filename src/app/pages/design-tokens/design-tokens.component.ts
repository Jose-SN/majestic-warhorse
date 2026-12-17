import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';

import { ALL_TOKEN_GROUPS, TokenGroup } from './design-tokens.data';

/**
 * Reference page for the design tokens. Every value shown is read from the
 * live CSS (getComputedStyle on <html>), so it follows the active theme and the
 * edits made in src/styles/_variables.scss. Nothing is duplicated here.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-design-tokens',
  templateUrl: './design-tokens.component.html',
})
export class DesignTokensComponent {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  readonly groups: readonly TokenGroup[] = ALL_TOKEN_GROUPS;
  private readonly values = signal<Record<string, string>>({});

  constructor() {
    afterNextRender(() => {
      this.refresh();
      const observer = new MutationObserver(() => this.refresh());
      observer.observe(this.document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-skin', 'style', 'class'],
      });
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Resolved value of a token, or a marker when the style files do not define it. */
  value(token: string): string {
    return this.values()[token] || 'not set';
  }

  /** `var(--token)` for style bindings, so the preview uses the real token. */
  cssVar(token: string): string {
    return `var(${token})`;
  }

  private refresh(): void {
    const view = this.document.defaultView;
    if (!view) return;
    const computed = view.getComputedStyle(this.document.documentElement);
    const next: Record<string, string> = {};
    for (const group of this.groups) {
      for (const row of group.rows) {
        next[row.token] = computed.getPropertyValue(row.token).trim();
      }
    }
    this.values.set(next);
  }
}
