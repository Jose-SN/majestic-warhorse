import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppService } from '@web-app/shared/services/app.service';

/**
 * Copyright line and app version, shown in the footer card at the bottom of the sidebar.
 */
@Component({
  selector: 'app-dashboard-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="flex flex-col gap-0.5 text-ui-xs text-content-muted">
      <span>
        <a
          class="text-inherit underline underline-offset-2 hover:text-content"
          href="https://petaxai.com"
          target="_blank"
          rel="noopener noreferrer"
        >PetaxAI</a>
        &copy; {{ currentYear }} All Rights Reserved
      </span>
      <span>App Version: {{ version }}</span>
    </footer>
  `,
})
export class DashboardFooterComponent {
  private readonly appService = inject(AppService);
  protected readonly currentYear = new Date().getFullYear();
  protected readonly version = this.appService.getAppVersion();
}
