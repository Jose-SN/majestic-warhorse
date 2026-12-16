import { TestBed } from '@angular/core/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { Observable, of, throwError } from 'rxjs';
import { toArray } from 'rxjs/operators';
import { TeacherLinksApiService } from 'src/app/services/api-service/teacher-links-api.service';
import { TeacherLinksActions } from './teacher-links.actions';
import { TeacherLinksEffects } from './teacher-links.effects';

describe('TeacherLinksEffects', () => {
  let actions$: Observable<unknown>;
  let api: jasmine.SpyObj<TeacherLinksApiService>;
  let effects: TeacherLinksEffects;

  beforeEach(() => {
    api = jasmine.createSpyObj<TeacherLinksApiService>('TeacherLinksApiService', [
      'getConnections',
      'discoverTeachers',
      'requestLink',
      'approve',
      'reject',
      'removeLink',
      'getJoinCode',
      'rotateJoinCode',
      'resolveJoinCode',
    ]);
    TestBed.configureTestingModule({
      providers: [
        TeacherLinksEffects,
        provideMockActions(() => actions$),
        { provide: TeacherLinksApiService, useValue: api },
      ],
    });
    effects = TestBed.inject(TeacherLinksEffects);
  });

  it('loads connections', (done) => {
    const connections = { teachers: [], students: [] };
    api.getConnections.and.returnValue(of(connections));
    actions$ = of(TeacherLinksActions.loadConnections());

    effects.loadConnections$.subscribe((action) => {
      expect(action).toEqual(TeacherLinksActions.loadConnectionsSuccess({ connections }));
      done();
    });
  });

  it('turns an API error into a failure action carrying its message', (done) => {
    api.requestLink.and.returnValue(throwError(() => ({ message: 'Join code not found' })));
    actions$ = of(TeacherLinksActions.requestLink({ target: { joinCode: 'NOPE' } }));

    effects.requestLink$.subscribe((action) => {
      expect(action.type).toBe(TeacherLinksActions.requestLinkFailure.type);
      expect((action as { error: string }).error).toContain('Join code not found');
      done();
    });
  });

  it('re-reads connections after a request is sent', (done) => {
    actions$ = of(TeacherLinksActions.requestLinkSuccess({ created: true }));

    effects.reloadAfterRequest$.subscribe((action) => {
      expect(action).toEqual(TeacherLinksActions.loadConnections());
      done();
    });
  });

  it('approves and rejects through the matching endpoint', (done) => {
    api.approve.and.returnValue(of(undefined));
    api.reject.and.returnValue(of(undefined));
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
      done();
    });
  });

  it('shares the join code from load and rotate alike', (done) => {
    api.getJoinCode.and.returnValue(of('ABCD2345'));
    api.rotateJoinCode.and.returnValue(of('WXYZ6789'));

    actions$ = of(TeacherLinksActions.loadJoinCode());
    effects.loadJoinCode$.subscribe((a) => {
      expect(a).toEqual(TeacherLinksActions.joinCodeSuccess({ code: 'ABCD2345' }));

      actions$ = of(TeacherLinksActions.rotateJoinCode());
      effects.rotateJoinCode$.subscribe((b) => {
        expect(b).toEqual(TeacherLinksActions.joinCodeSuccess({ code: 'WXYZ6789' }));
        done();
      });
    });
  });
});
