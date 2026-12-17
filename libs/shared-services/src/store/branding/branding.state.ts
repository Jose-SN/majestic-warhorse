import { OrganizationBrandingDto } from '../../api-service/branding-api.service';

export const BRANDING_FEATURE_KEY = 'branding';

export interface BrandingState {
  branding: OrganizationBrandingDto | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialBrandingState: BrandingState = {
  branding: null,
  loading: false,
  saving: false,
  error: null,
};
