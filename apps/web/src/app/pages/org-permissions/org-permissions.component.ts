import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ICapability, ICapabilityMatrix } from '@shared-services/api-service/user-role-api.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { UserRoleFacade } from '@shared-services/store/user-role/user-role.facade';
import { decodeText } from '@web-app/shared/utils/utils';

/** Left to right in the matrix; any other role the platform adds follows alphabetically. */
const ROLE_ORDER = ['org_admin', 'teacher', 'student'];

/**
 * Settings > Org permissions. Shows which capabilities each role holds, read
 * from the platform's role catalog. The catalog is fixed by the platform, so
 * the matrix is read-only; roles are assigned to people on the People screen.
 */
@Component({
  selector: 'app-org-permissions',
  templateUrl: './org-permissions.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrgPermissionsComponent implements OnInit {
  private readonly facade = inject(UserRoleFacade);
  private readonly session = inject(SessionFacade);
  private readonly destroyRef = inject(DestroyRef);

  readonly matrix = signal<ICapabilityMatrix | null>(null);
  readonly error = signal<string | null>(null);

  readonly organizationName = computed(
    () => decodeText(this.session.activeOrganizationName() || this.session.organizationName() || '') || 'Your organization'
  );

  readonly roles = computed(() =>
    [...(this.matrix()?.roles ?? [])].sort((a, b) => rank(a.code) - rank(b.code) || a.code.localeCompare(b.code))
  );

  ngOnInit(): void {
    this.facade
      .capabilityMatrix()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (matrix) => this.matrix.set(matrix),
        error: (err) => this.error.set(err?.message ?? 'Could not load the role capabilities.'),
      });
  }

  holds(capability: ICapability, roleCode: string): boolean {
    return capability.roleCodes.includes(roleCode);
  }
}

function rank(code: string): number {
  const index = ROLE_ORDER.indexOf(code);
  return index === -1 ? ROLE_ORDER.length : index;
}
