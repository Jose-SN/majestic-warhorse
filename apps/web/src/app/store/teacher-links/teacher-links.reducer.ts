import { createReducer, on } from '@ngrx/store';
import { SessionActions } from '@web-app/store/session/session.actions';
import { TeacherLinksActions } from './teacher-links.actions';
import { initialTeacherLinksState } from './teacher-links.state';

export const teacherLinksReducer = createReducer(
  initialTeacherLinksState,

  on(TeacherLinksActions.loadConnections, (state) => ({ ...state, loading: true, error: null })),
  on(TeacherLinksActions.loadConnectionsSuccess, (state, { connections }) => ({
    ...state,
    teachers: connections.teachers,
    students: connections.students,
    loaded: true,
    loading: false,
  })),
  on(TeacherLinksActions.loadConnectionsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(TeacherLinksActions.discoverTeachers, (state) => ({ ...state, discovering: true })),
  on(TeacherLinksActions.discoverTeachersSuccess, (state, { teachers }) => ({
    ...state,
    discoverable: teachers,
    discovering: false,
  })),
  on(TeacherLinksActions.discoverTeachersFailure, (state, { error }) => ({
    ...state,
    discovering: false,
    error,
  })),

  on(
    TeacherLinksActions.requestLink,
    TeacherLinksActions.decideRequest,
    TeacherLinksActions.removeLink,
    TeacherLinksActions.rotateJoinCode,
    (state) => ({ ...state, submitting: true, error: null })
  ),
  on(TeacherLinksActions.requestLinkSuccess, (state) => ({ ...state, submitting: false })),

  // Approving keeps the student in the list as active; rejecting drops the request.
  on(TeacherLinksActions.decideRequestSuccess, (state, { linkId, decision }) => ({
    ...state,
    submitting: false,
    students:
      decision === 'approve'
        ? state.students.map((l) => (l.id === linkId ? { ...l, status: 'active' as const } : l))
        : state.students.filter((l) => l.id !== linkId),
  })),
  on(TeacherLinksActions.removeLinkSuccess, (state, { linkId }) => ({
    ...state,
    submitting: false,
    teachers: state.teachers.filter((l) => l.id !== linkId),
    students: state.students.filter((l) => l.id !== linkId),
  })),

  on(TeacherLinksActions.joinCodeSuccess, (state, { code }) => ({
    ...state,
    joinCode: code,
    submitting: false,
  })),

  on(
    TeacherLinksActions.requestLinkFailure,
    TeacherLinksActions.decideRequestFailure,
    TeacherLinksActions.removeLinkFailure,
    TeacherLinksActions.joinCodeFailure,
    (state, { error }) => ({ ...state, submitting: false, error })
  ),

  // Another account must never see the previous one's connections.
  on(TeacherLinksActions.reset, SessionActions.clear, () => ({ ...initialTeacherLinksState }))
);
