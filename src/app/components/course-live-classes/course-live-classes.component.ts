import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import { ILiveClass } from 'src/app/services/api-service/live-classes-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { LiveClassManageComponent } from 'src/app/components/live-class-manage/live-class-manage.component';

/**
 * Live classes for one course: a list all viewers see (with Join), plus a
 * scheduling form shown only to those who can manage the course. Join and
 * scheduling are authorized server-side by the live-class feature.
 */
@Component({
  selector: 'app-course-live-classes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LiveClassManageComponent],
  templateUrl: './course-live-classes.component.html',
  styleUrl: './course-live-classes.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseLiveClassesComponent implements OnInit {
  private readonly facade = inject(LiveClassesFacade);
  private readonly commonService = inject(CommonService);
  private readonly destroyRef = inject(DestroyRef);

  readonly courseId = input.required<string>();
  readonly canManage = input<boolean>(false);

  readonly classes = signal<ILiveClass[]>([]);
  readonly loading = signal(true);
  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly joiningId = signal<string | null>(null);
  /** Class id whose management panel is expanded, or null. */
  readonly manageId = signal<string | null>(null);

  readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    scheduledStart: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    scheduledEnd: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.facade
      .loadByCourse(this.courseId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (classes) => {
          this.classes.set(classes);
          this.loading.set(false);
        },
        error: () => {
          this.classes.set([]);
          this.loading.set(false);
        },
      });
  }

  toggleForm(): void {
    this.showForm.update((v) => !v);
  }

  toggleManage(id: string): void {
    this.manageId.update((current) => (current === id ? null : id));
  }

  schedule(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.facade
      .schedule({
        courseId: this.courseId(),
        title: value.title.trim(),
        description: value.description.trim() || null,
        scheduledStart: new Date(value.scheduledStart).toISOString(),
        scheduledEnd: value.scheduledEnd ? new Date(value.scheduledEnd).toISOString() : null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.showForm.set(false);
          this.form.reset();
          this.classes.update((list) => [...list, created].sort(this.byStart));
          this.commonService.openToaster({
            message: 'Class scheduled',
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
        },
        error: (err) => {
          this.saving.set(false);
          this.commonService.openToaster({
            message: err?.message || 'Could not schedule the class',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  cancel(liveClass: ILiveClass): void {
    this.facade
      .setStatus(liveClass.id, 'canceled')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.classes.update((list) => list.filter((c) => c.id !== liveClass.id));
        },
        error: (err) => {
          this.commonService.openToaster({
            message: err?.message || 'Could not cancel the class',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  join(liveClass: ILiveClass): void {
    if (this.joiningId()) return;
    this.joiningId.set(liveClass.id);
    this.facade
      .join(liveClass.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (joined) => {
          this.joiningId.set(null);
          if (joined.joinUrl) {
            window.open(joined.joinUrl, '_blank', 'noopener,noreferrer');
          }
        },
        error: (err) => {
          this.joiningId.set(null);
          this.commonService.openToaster({
            message: err?.message || 'Could not join this class',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  canJoin(liveClass: ILiveClass): boolean {
    return liveClass.status === 'scheduled' || liveClass.status === 'live';
  }

  whenLabel(iso: string): string {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
  }

  private byStart = (a: ILiveClass, b: ILiveClass): number =>
    new Date(a.scheduledStart).getTime() - new Date(b.scheduledStart).getTime();
}
