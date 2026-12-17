import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { Observable, of, throwError } from 'rxjs';
import { toArray } from 'rxjs/operators';
import { TeacherLinksApiService } from '@web-app/services/api-service/teacher-links-api.service';
import { TeacherLinksActions } from './teacher-links.actions';
import { TeacherLinksEffects } from './teacher-links.effects';

describe('TeacherLinksEffects', () => {
  let actions$: Observable<unknown>;
  let api: MockedObject<TeacherLinksApiService>;
  let effects: TeacherLinksEffects;

  beforeEach(() => {
    api = {
      getConnections: vi.fn().mockName('TeacherLinksApiService.getConnections'),
      discoverTeachers: vi.fn().mockName('TeacherLinksApiService.discoverTeachers'),
      requestLink: vi.fn().mockName('TeacherLinksApiService.requestLink'),
      approve: vi.fn().mockName('TeacherLinksApiService.approve'),
      reject: vi.fn().mockName('TeacherLinksApiService.reject'),
      removeLink: vi.fn().mockName('TeacherLinksApiService.removeLink'),
      getJoinCode: vi.fn().mockName('TeacherLinksApiService.getJoinCode'),
      rotateJoinCode: vi.fn().mockName('TeacherLinksApiService.rotateJoinCode'),
      resolveJoinCode: vi.fn().mockName('TeacherLinksApiService.resolveJoinCode'),
    } as unknown as typeof api;
    TestBed.configureTestingModule({
      providers: [
        TeacherLinksEffects,
        provideMockActions(() => actions$),
        { provide: TeacherLinksApiService, useValue: api },
      ],
    });
    effects = TestBed.inject(TeacherLinksEffects);
  });

  it('loads connections', async () => {
    const connections = { teachers: [], students: [] };
    api.getConnections.mockReturnValue(of(connections));
    actions$ = of(TeacherLinksActions.loadConnections());

    effects.loadConnections$.subscribe((action) => {
      expect(action).toEqual(TeacherLinksActions.loadConnectionsSuccess({ connections }));
    });
  });

  it('turns an API error into a failure action carrying its message', async () => {
    api.requestLink.mockReturnValue(throwError(() => ({ message: 'Join code not found' })));
    actions$ = of(TeacherLinksActions.requestLink({ target: { joinCode: 'NOPE' } }));

    effects.requestLink$.subscribe((action) => {
      expect(action.type).toBe(TeacherLinksActions.requestLinkFailure.type);
      expect(
        (
          action as {
            error: string;
          }
        ).error
      ).toContain('Join code not found');
    });
  });

  it('re-reads connections after a request is sent', async () => {
    actions$ = of(TeacherLinksActions.requestLinkSuccess({ created: true }));

    effects.reloadAfterRequest$.subscribe((action) => {
      expect(action).toEqual(TeacherLinksActions.loadConnections());
    });
  });

  it('approves and rejects through the matching endpoint', async () => {
    api.approve.mockReturnValue(of(undefined));
    api.reject.mockReturnValue(of(undefined));
    actions$ = of(
      TeacherLinksActions.decideRequest({ linkId: 'a', decision: 'approve' }),
      TeacherLinksActions.decideRequest({ linkId: 'b', decision: 'reject' })
    );

    effects.decideRequest$.pipe(toArray()).subscribe((actions) => {
      expect(api.approve).toHaveBeenCalledWith('a');
      expect(api.reject).toHaveBeenCalledWith('b');
      expect(actions).toEqual([
        TeacherLinksActions.decideRequestSuccess({ linkId: 'a', decision: 'approve' }),
        TeacherLinksActions.decideRequestSuccess({ linkId: 'b', decision: 'reject' }),
      ]);
    });
  });

  it('shares the join code from load and rotate alike', async () => {
    api.getJoinCode.mockReturnValue(of('ABCD2345'));
    api.rotateJoinCode.mockReturnValue(of('WXYZ6789'));

    actions$ = of(TeacherLinksActions.loadJoinCode());
    effects.loadJoinCode$.subscribe((a) => {
      expect(a).toEqual(TeacherLinksActions.joinCodeSuccess({ code: 'ABCD2345' }));

      actions$ = of(TeacherLinksActions.rotateJoinCode());
      effects.rotateJoinCode$.subscribe((b) => {
        expect(b).toEqual(TeacherLinksActions.joinCodeSuccess({ code: 'WXYZ6789' }));
      });
    });
  });
});
