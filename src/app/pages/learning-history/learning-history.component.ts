import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { LearningHistoryFacade } from 'src/app/store/learning-history/learning-history.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { ILearningTimelineEvent } from 'src/app/services/api-service/learning-history-api.service';

/**
 * A learner's own progress across the platform: enrolled courses with
 * completion, assessment attempts, certificates, and a merged activity
 * timeline. Read-only; data comes through the learning-history facade.
 */
@Component({
  selector: 'app-learning-history',
  imports: [CommonModule, RouterModule],
  templateUrl: './learning-history.component.html',
  styleUrl: './learning-history.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearningHistoryComponent implements OnInit {
  private readonly facade = inject(LearningHistoryFacade);
  private readonly commonService = inject(CommonService);

  readonly history = toSignal(this.facade.history$, { initialValue: null });
  readonly loading = toSignal(this.facade.loading$, { initialValue: false });
  readonly error = toSignal(this.facade.error$, { initialValue: null });

  ngOnInit(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    if (userId) {
      this.facade.load(userId);
    }
  }

  timelineIcon(type: ILearningTimelineEvent['type']): string {
    switch (type) {
      case 'enrolled':
        return 'school';
      case 'assessment':
        return 'quiz';
      case 'certificate':
        return 'workspace_premium';
      default:
        return 'event';
    }
  }

  formatDate(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString();
  }
}
