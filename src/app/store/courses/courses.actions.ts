import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  CourseListParams,
  CourseStatusListParams,
} from 'src/app/services/api-service/courses-api.service';
import { ICourseStatus } from 'src/app/pages/course-details/model/course-status';
import { ICourseList } from 'src/app/pages/courses/modal/course-list';

export const CoursesActions = createActionGroup({
  source: 'Courses',
  events: {
    'Load Courses': props<{ params: CourseListParams }>(),
    'Load Courses Success': props<{ courses: ICourseList[] }>(),
    'Load Courses Failure': props<{ error: string }>(),

    'Load Student Courses': props<{ studentId: string; organizationId: string }>(),
    'Load Student Courses Success': props<{ courses: ICourseList[] }>(),
    'Load Student Courses Failure': props<{ error: string }>(),

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    'Save Course': props<{ payload: any }>(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    'Save Course Success': props<{ course: any }>(),
    'Save Course Failure': props<{ error: string }>(),

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    'Update Course': props<{ payload: any }>(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    'Update Course Success': props<{ course: any }>(),
    'Update Course Failure': props<{ error: string }>(),

    'Set Course Lifecycle': props<{ payload: { id: string; status: 'draft' | 'published' | 'archived' } }>(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    'Set Course Lifecycle Success': props<{ course: any }>(),
    'Set Course Lifecycle Failure': props<{ error: string }>(),

    'Delete Course': props<{ courseId: string }>(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    'Delete Course Success': props<{ response: any }>(),
    'Delete Course Failure': props<{ error: string }>(),

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    'Save Course Status': props<{ payload: any }>(),
    'Save Course Status Success': props<{ status: ICourseStatus }>(),
    'Save Course Status Failure': props<{ error: string }>(),

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    'Update Course Status': props<{ payload: any }>(),
    'Update Course Status Success': props<{ status: ICourseStatus }>(),
    'Update Course Status Failure': props<{ error: string }>(),

    'Load Course Status List': props<{ params: CourseStatusListParams }>(),
    'Load Course Status List Success': props<{ statuses: ICourseStatus[] }>(),
    'Load Course Status List Failure': props<{ error: string }>(),
  },
});
