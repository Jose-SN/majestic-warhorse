import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { AppBranding, BrandingThemeColors } from 'src/app/core/branding/branding.model';
import {
  BrandingSavePayload,
  OrganizationBrandingDto,
} from 'src/app/services/api-service/branding-api.service';
import { runAction } from 'src/app/store/shared/facade-runner';
import { BrandingActions } from './branding.actions';

/** Entry point for the branding slice. Mirrors the former `BrandingApiService`. */
@Injectable({ providedIn: 'root' })
export class BrandingFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  getBranding(organizationId: string): Observable<OrganizationBrandingDto | null> {
    return runAction(
      this.store,
      this.actions$,
      BrandingActions.loadBranding({ organizationId }),
      BrandingActions.loadBrandingSuccess.type,
      BrandingActions.loadBrandingFailure.type,
      (action) => (action['branding'] as OrganizationBrandingDto | null) ?? null
    );
  }

  saveBranding(payload: BrandingSavePayload): Observable<OrganizationBrandingDto> {
    return runAction(
      this.store,
      this.actions$,
      BrandingActions.saveBranding({ payload }),
      BrandingActions.saveBrandingSuccess.type,
      BrandingActions.saveBrandingFailure.type,
      (action) => action['branding'] as OrganizationBrandingDto
    );
  }

  deleteBranding(organizationId: string): Observable<{ deleted: boolean }> {
    return runAction(
      this.store,
      this.actions$,
      BrandingActions.deleteBranding({ organizationId }),
      BrandingActions.deleteBrandingSuccess.type,
      BrandingActions.deleteBrandingFailure.type,
      (action) => (action['result'] as { deleted: boolean }) ?? { deleted: false }
    );
  }

  /** Map API DTO → AppBranding (camelCase). Pure — no store round-trip. */
  toAppBranding(dto: OrganizationBrandingDto): Partial<AppBranding> {
    return {
      appName: dto.app_name,
      tagline: dto.tagline || '',
      logoUrl: dto.logo_url || '',
      faviconUrl: dto.favicon_url || '',
      colors: (dto.colors || {}) as BrandingThemeColors,
      updatedAt: dto.updated_at,
    };
  }

  /** Map AppBranding → save payload with mandatory organization_id. Pure. */
  toSavePayload(organizationId: string, branding: AppBranding): BrandingSavePayload {
    return {
      organization_id: organizationId,
      app_name: branding.appName,
      tagline: branding.tagline,
      logo_url: branding.logoUrl,
      favicon_url: branding.faviconUrl,
      colors: branding.colors,
    };
  }
}
