import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { EffectsModule } from '@ngrx/effects';
import { StoreModule } from '@ngrx/store';
import { delay, firstValueFrom, of, throwError, timer, mergeMap } from 'rxjs';
import {
  CertificatesApiService,
  ICertificateTemplate,
} from '@web-app/services/api-service/certificates-api.service';
import { CertificatesEffects } from './certificates.effects';
import { CertificatesFacade } from './certificates.facade';

describe('CertificatesFacade template calls', () => {
  let api: MockedObject<CertificatesApiService>;
  let facade: CertificatesFacade;
  const template = { organization_id: 'org-1', title: 'Certificate' } as ICertificateTemplate;

  beforeEach(() => {
    api = {
      getTemplate: vi.fn().mockName('CertificatesApiService.getTemplate'),
      saveTemplate: vi.fn().mockName('CertificatesApiService.saveTemplate'),
    } as unknown as typeof api;
    TestBed.configureTestingModule({
      imports: [StoreModule.forRoot({}), EffectsModule.forRoot([CertificatesEffects])],
      providers: [{ provide: CertificatesApiService, useValue: api }],
    });
    facade = TestBed.inject(CertificatesFacade);
  });

  it('loads the organization template', async () => {
    api.getTemplate.mockReturnValue(of(template).pipe(delay(0)));

    expect(await firstValueFrom(facade.template('org-1'))).toEqual(template);
    expect(api.getTemplate).toHaveBeenCalledWith('org-1');
  });

  it('saves the template and returns the stored copy', async () => {
    const saved = { ...template, title: 'Saved' };
    api.saveTemplate.mockReturnValue(of(saved).pipe(delay(0)));

    expect(await firstValueFrom(facade.saveTemplate(template))).toEqual(saved);
    expect(api.saveTemplate).toHaveBeenCalledWith(template);
  });

  it('surfaces a failed save as an error', async () => {
    api.saveTemplate.mockReturnValue(
      timer(0).pipe(mergeMap(() => throwError(() => new Error('forbidden'))))
    );

    await expect(firstValueFrom(facade.saveTemplate(template))).rejects.toThrow();
  });
});
