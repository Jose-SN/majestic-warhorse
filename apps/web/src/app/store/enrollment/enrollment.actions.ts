import { createActionGroup, props } from '@ngrx/store';
import {
  IBulkEnrollResult,
  IEnrollment,
  IEnrollmentAccess,
} from '@web-app/services/api-service/enrollment-api.service';

export const EnrollmentActions = createActionGroup({
  source: 'Enrollment',
  events: {
    'Load My Enrollments': props<{ userId: string }>(),
    'Load My Enrollments Success': props<{ enrollments: IEnrollment[] }>(),
    'Load My Enrollments Failure': props<{ error: string }>(),

    'Check Access': props<{ userId: string; courseId: string }>(),
    'Check Access Success': props<{ access: IEnrollmentAccess }>(),
    'Check Access Failure': props<{ error: string }>(),

    'Enroll': props<{ userId: string; courseId: string; organizationId?: string }>(),
    'Enroll Success': props<{ enrollment: IEnrollment }>(),
    'Enroll Failure': props<{ error: string }>(),

    'Purchase': props<{
      userId: string;
      courseId: string;
      paymentReference?: string;
      organizationId?: string;
    }>(),
    'Purchase Success': props<{ enrollment: IEnrollment }>(),
    'Purchase Failure': props<{ error: string }>(),

    'Bulk Enroll': props<{ courseId: string; userIds: string[]; organizationId?: string }>(),
    'Bulk Enroll Success': props<{ result: IBulkEnrollResult }>(),
    'Bulk Enroll Failure': props<{ error: string }>(),

    'Unenroll': props<{ userId: string; courseId: string }>(),
    'Unenroll Success': props<{ courseId: string }>(),
    'Unenroll Failure': props<{ error: string }>(),
  },
});
