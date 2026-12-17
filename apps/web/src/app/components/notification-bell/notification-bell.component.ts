import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { NotificationsFacade } from '@shared-services/store/notifications/notifications.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { INotification } from '@shared-services/api-service/notifications-api.service';

/**
 * Header notification bell: unread badge + dropdown of recent notifications.
 * Reads through the notifications facade; clicking an item marks it read and
 * follows its link. Self-contained — safe to drop into the app shell.
 */
@Component({
  selector: 'app-notification-bell',
  imports: [CommonModule],
  templateUrl: './notification-bell.component.html',
  styleUrl: './notification-bell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationBellComponent implements OnInit {
  private readonly facade = inject(NotificationsFacade);
  private readonly commonService = inject(CommonService);
  private readonly router = inject(Router);

  readonly notifications = toSignal(this.facade.notifications$, { initialValue: [] });
  readonly unreadCount = toSignal(this.facade.unreadCount$, { initialValue: 0 });
  readonly open = signal(false);

  readonly badgeLabel = computed(() => {
    const count = this.unreadCount();
    return count > 99 ? '99+' : String(count);
  });

  readonly menuRef = viewChild<ElementRef<HTMLElement>>('menu');

  private get userId(): string {
    return this.commonService.loginedUserInfo?.id ?? '';
  }

  ngOnInit(): void {
    if (this.userId) {
      this.facade.load(this.userId);
    }
  }

  toggle(event: Event): void {
    event.stopPropagation();
    const next = !this.open();
    this.open.set(next);
    if (next && this.userId) {
      this.facade.load(this.userId);
    }
  }

  close(): void {
    this.open.set(false);
  }

  onItemClick(item: INotification): void {
    if (!item.readAt && this.userId) {
      this.facade.markRead(item.id, this.userId);
    }
    this.close();
    if (item.link) {
      void this.router.navigateByUrl(item.link);
    }
  }

  markAllRead(event: Event): void {
    event.stopPropagation();
    if (this.userId) {
      this.facade.markAllRead(this.userId);
    }
  }

  /** Icon per notification type. */
  iconFor(type: string): string {
    switch (type) {
      case 'announcement':
        return 'campaign';
      case 'assessment_graded':
        return 'quiz';
      case 'certificate':
        return 'workspace_premium';
      default:
        return 'notifications';
    }
  }

  /** Short relative age, e.g. "2h", "3d". */
  relativeTime(iso?: string | null): string {
    if (!iso) return '';
    const then = new Date(iso).getTime();
    if (Number.isNaN(then)) return '';
    const diffMs = Date.now() - then;
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    return new Date(iso).toLocaleDateString();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    const menu = this.menuRef()?.nativeElement;
    if (menu && !menu.contains(event.target as Node)) {
      this.close();
    }
  }
}
