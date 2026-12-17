import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { TeacherStudentRelationship } from './teacher-student-map.state';

export const TeacherStudentMapActions = createActionGroup({
  source: 'Teacher Student Map',
  events: {
    'Load Relationships': emptyProps(),
    'Load Relationships Success': props<{ relationships: TeacherStudentRelationship[] }>(),
    'Load Relationships Failure': props<{ error: string }>(),
    // Dispatch after an assign/unassign so the next read re-fetches the mapping.
    Invalidate: emptyProps(),
  },
});
