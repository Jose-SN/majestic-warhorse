import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CategoryFacade } from 'src/app/store/category/category.facade';
import { ICategory } from 'src/app/services/api-service/category-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';

/**
 * Admin manager for the course-category catalog (platform settings, §6). Lists
 * the organization's categories and supports add / rename / delete through the
 * category facade (one-shot dispatches). Validation and conflicts surface as
 * toasts from the backend's typed errors.
 */
@Component({
  selector: 'app-category-manager',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './category-manager.component.html',
  styleUrl: './category-manager.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryManagerComponent implements OnInit {
  private readonly facade = inject(CategoryFacade);
  private readonly commonService = inject(CommonService);
  private readonly destroyRef = inject(DestroyRef);

  readonly categories = toSignal(this.facade.categories$, { initialValue: [] as ICategory[] });
  readonly loading = toSignal(this.facade.loading$, { initialValue: false });

  readonly newName = signal('');
  readonly busy = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly editName = signal('');
  readonly pendingDeleteId = signal<string | null>(null);

  readonly canAdd = computed(() => this.newName().trim().length > 0 && !this.busy());

  ngOnInit(): void {
    this.facade.load();
  }

  add(): void {
    const name = this.newName().trim();
    if (!name || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.facade
      .create(name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.newName.set('');
          this.toast('Category added', TOASTER_MESSAGE_TYPE.SUCCESS);
        },
        error: (err) => this.fail(err, 'Could not add the category'),
      });
  }

  startEdit(category: ICategory): void {
    this.pendingDeleteId.set(null);
    this.editingId.set(category.id);
    this.editName.set(category.name);
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.editName.set('');
  }

  saveEdit(category: ICategory): void {
    const name = this.editName().trim();
    if (!name || this.busy()) {
      return;
    }
    if (name === category.name) {
      this.cancelEdit();
      return;
    }
    this.busy.set(true);
    this.facade
      .update(category.id, name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.cancelEdit();
          this.toast('Category renamed', TOASTER_MESSAGE_TYPE.SUCCESS);
        },
        error: (err) => this.fail(err, 'Could not rename the category'),
      });
  }

  askDelete(category: ICategory): void {
    this.editingId.set(null);
    this.pendingDeleteId.set(category.id);
  }

  cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  confirmDelete(category: ICategory): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.facade
      .remove(category.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.pendingDeleteId.set(null);
          this.toast('Category deleted', TOASTER_MESSAGE_TYPE.SUCCESS);
        },
        error: (err) => this.fail(err, 'Could not delete the category'),
      });
  }

  private fail(err: unknown, fallback: string): void {
    this.busy.set(false);
    const message = (err as { message?: string })?.message || fallback;
    this.toast(message, TOASTER_MESSAGE_TYPE.ERROR);
  }

  private toast(message: string, messageType: string): void {
    this.commonService.openToaster({ message, messageType });
  }
}
