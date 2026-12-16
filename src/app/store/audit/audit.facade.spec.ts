import { TestBed } from '@angular/core/testing';
import { EffectsModule } from '@ngrx/effects';
import { StoreModule } from '@ngrx/store';
import { delay, firstValueFrom, of, throwError, timer, mergeMap } from 'rxjs';
import { AuditApiService, AuditLogRow } from 'src/app/services/api-service/audit-api.service';
import { AuditEffects } from './audit.effects';
import { AuditFacade } from './audit.facade';

describe('AuditFacade', () => {
  let api: jasmine.SpyObj<AuditApiService>;
  let facade: AuditFacade;

  beforeEach(() => {
    api = jasmine.createSpyObj<AuditApiService>('AuditApiService', ['list']);
    TestBed.configureTestingModule({
      imports: [StoreModule.forRoot({}), EffectsModule.forRoot([AuditEffects])],
      providers: [{ provide: AuditApiService, useValue: api }],
    });
    facade = TestBed.inject(AuditFacade);
  });

  it('loads the latest entries through the effect', async () => {
    const rows: AuditLogRow[] = [{ id: 'a1', action: 'role.changed' }];
    api.list.and.returnValue(of(rows).pipe(delay(0)));

    const result = await firstValueFrom(facade.logs('org-1', 20));

    expect(api.list).toHaveBeenCalledWith('org-1', 20);
    expect(result).toEqual(rows);
  });

  it('surfaces a failed request as an error', async () => {
    api.list.and.returnValue(timer(0).pipe(mergeMap(() => throwError(() => new Error('nope')))));

    await expectAsync(firstValueFrom(facade.logs('org-1'))).toBeRejected();
  });
});
