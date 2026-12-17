import { ConnectionLink } from '@web-app/services/api-service/teacher-links-api.service';
import { SessionActions } from '@web-app/store/session/session.actions';
import { TeacherLinksActions } from './teacher-links.actions';
import { teacherLinksReducer } from './teacher-links.reducer';
import { initialTeacherLinksState, TeacherLinksState } from './teacher-links.state';
import {
  selectApprovedStudents,
  selectApprovedTeachers,
  selectPendingTeacherRequests,
  selectStudentRequests,
} from './teacher-links.selectors';

const link = (over: Partial<ConnectionLink>): ConnectionLink => ({
  id: 'l1',
  teacher_id: 't1',
  student_id: 's1',
  status: 'pending',
  requested_by: 'student',
  created_at: '2026-01-01',
  updated_at: '2026-01-01',
  person: { user_id: 'p1' },
  ...over,
});

describe('teacherLinksReducer', () => {
  const withLinks = (over: Partial<TeacherLinksState>): TeacherLinksState => ({
    ...initialTeacherLinksState,
    ...over,
  });

  it('stores the connections once loaded', () => {
    const teachers = [link({ id: 'a' })];
    const students = [link({ id: 'b' })];
    const state = teacherLinksReducer(
      initialTeacherLinksState,
      TeacherLinksActions.loadConnectionsSuccess({ connections: { teachers, students } })
    );

    expect(state.teachers).toEqual(teachers);
    expect(state.students).toEqual(students);
    expect(state.loaded).toBe(true);
  });

  it('marks a student active when approved and drops the request when rejected', () => {
    const start = withLinks({ students: [link({ id: 'a' }), link({ id: 'b' })] });

    const approved = teacherLinksReducer(
      start,
      TeacherLinksActions.decideRequestSuccess({ linkId: 'a', decision: 'approve' })
    );
    expect(approved.students.find((l) => l.id === 'a')?.status).toBe('active');

    const rejected = teacherLinksReducer(
      approved,
      TeacherLinksActions.decideRequestSuccess({ linkId: 'b', decision: 'reject' })
    );
    expect(rejected.students.map((l) => l.id)).toEqual(['a']);
  });

  it('removes a link from whichever side holds it', () => {
    const start = withLinks({ teachers: [link({ id: 'a' })], students: [link({ id: 'b' })] });
    const state = teacherLinksReducer(
      start,
      TeacherLinksActions.removeLinkSuccess({ linkId: 'a' })
    );
    expect(state.teachers).toEqual([]);
    expect(state.students.length).toBe(1);
  });

  it('stops submitting and keeps the error when a request fails', () => {
    const submitting = teacherLinksReducer(
      initialTeacherLinksState,
      TeacherLinksActions.requestLink({ target: { joinCode: 'ABC' } })
    );
    expect(submitting.submitting).toBe(true);

    const failed = teacherLinksReducer(
      submitting,
      TeacherLinksActions.requestLinkFailure({ error: 'Join code not found' })
    );
    expect(failed.submitting).toBe(false);
    expect(failed.error).toBe('Join code not found');
  });

  it('forgets everything on logout', () => {
    const start = withLinks({ teachers: [link({})], joinCode: 'ABCD2345', loaded: true });
    expect(teacherLinksReducer(start, SessionActions.clear())).toEqual(initialTeacherLinksState);
  });

  it('only counts approved teachers as unlocking private courses', () => {
    const state = {
      teachers: [
        link({ id: 'a', status: 'active' }),
        link({ id: 'b', status: 'pending' }),
        link({ id: 'c', status: 'rejected' }),
      ],
      students: [link({ id: 'd', status: 'pending' }), link({ id: 'e', status: 'active' })],
    };
    const root = { teacherLinks: withLinks(state) };

    expect(selectApprovedTeachers(root).map((l) => l.id)).toEqual(['a']);
    expect(selectPendingTeacherRequests(root).map((l) => l.id)).toEqual(['b']);
    expect(selectStudentRequests(root).map((l) => l.id)).toEqual(['d']);
    expect(selectApprovedStudents(root).map((l) => l.id)).toEqual(['e']);
  });
});
