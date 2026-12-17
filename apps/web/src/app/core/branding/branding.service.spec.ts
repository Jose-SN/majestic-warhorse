import { TestBed } from '@angular/core/testing';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { BrandingFacade } from '@shared-services/store/branding/branding.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { DEFAULT_APP_BRANDING, DEFAULT_THEME_COLORS } from './branding.defaults';
import { BrandingService } from './branding.service';

describe('BrandingService', () => {
  let service: BrandingService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        BrandingService,
        { provide: SessionFacade, useValue: {} },
        { provide: BrandingFacade, useValue: {} },
        { provide: CommonService, useValue: {} },
      ],
    });
    service = TestBed.inject(BrandingService);
  });

  afterEach(() => service.previewLocal({ ...DEFAULT_APP_BRANDING }));

  it('defaults the accent to violet', () => {
    expect(DEFAULT_THEME_COLORS.primaryContainer).toBe('#6B4EFF');
    expect(service.branding.colors.primaryContainer).toBe('#6B4EFF');
  });

  it('keeps an org brand colour over the default', () => {
    const branding = service.previewLocal({
      colors: { ...DEFAULT_THEME_COLORS, primaryContainer: '#0F766E' },
    });

    expect(branding.colors.primaryContainer).toBe('#0F766E');
    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('#0F766E');
  });
});
