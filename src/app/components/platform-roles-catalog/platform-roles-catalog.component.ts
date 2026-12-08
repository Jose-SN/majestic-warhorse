import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { UserRoleApiService } from 'src/app/services/api-service/user-role-api.service';

@Component({
  selector: 'app-platform-roles-catalog',
  standalone: true,
  templateUrl: './platform-roles-catalog.component.html',
  styleUrl: './platform-roles-catalog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlatformRolesCatalogComponent implements OnInit {
  private readonly api = inject(UserRoleApiService);

  readonly loading = signal(true);
  readonly roles = signal<unknown[]>([]);
  readonly permissions = signal<unknown[]>([]);

  ngOnInit(): void {
    let pending = 2;
    const done = () => {
      pending -= 1;
      if (pending <= 0) {
        this.loading.set(false);
      }
    };
    this.api.listRoles().subscribe({
      next: (r) => {
        this.roles.set(r);
        done();
      },
      error: () => done(),
    });
    this.api.listPermissionCatalog().subscribe({
      next: (p) => {
        this.permissions.set(p);
        done();
      },
      error: () => done(),
    });
  }

  label(item: unknown): string {
    if (!item || typeof item !== 'object') {
      return String(item ?? '');
    }
    const o = item as Record<string, unknown>;
    return String(
      o['name'] || o['code'] || o['permission_code'] || o['role_code'] || o['id'] || JSON.stringify(item)
    );
  }
}