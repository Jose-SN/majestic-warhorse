import { createActionGroup, props } from '@ngrx/store';
import {
  BrandingSavePayload,
  OrganizationBrandingDto,
} from '@web-app/services/api-service/branding-api.service';

export const BrandingActions = createActionGroup({
  source: 'Branding',
  events: {
    'Load Branding': props<{ organizationId: string }>(),
    'Load Branding Success': props<{ branding: OrganizationBrandingDto | null }>(),
    'Load Branding Failure': props<{ error: string }>(),

    'Save Branding': props<{ payload: BrandingSavePayload }>(),
    'Save Branding Success': props<{ branding: OrganizationBrandingDto }>(),
    'Save Branding Failure': props<{ error: string }>(),

    'Delete Branding': props<{ organizationId: string }>(),
    'Delete Branding Success': props<{ result: { deleted: boolean } }>(),
    'Delete Branding Failure': props<{ error: string }>(),
  },
});
