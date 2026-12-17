import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  ICertificate,
  ICertificateEligibility,
  ICertificateTemplate,
} from '@web-app/services/api-service/certificates-api.service';

export const CertificatesActions = createActionGroup({
  source: 'Certificates',
  events: {
    'Load Mine': props<{ userId: string }>(),
    'Load Mine Success': props<{ certificates: ICertificate[] }>(),
    'Load Mine Failure': props<{ error: string }>(),

    'Check': props<{ userId: string; courseId: string }>(),
    'Check Success': props<{ eligibility: ICertificateEligibility }>(),
    'Check Failure': props<{ error: string }>(),

    'Load Org': emptyProps(),
    'Load Org Success': props<{ certificates: ICertificate[]; courses: { id: string; title: string }[] }>(),
    'Load Org Failure': props<{ error: string }>(),

    'Award': props<{ userId: string; courseId: string; issuedAt?: string }>(),
    'Award Success': props<{ certificate: ICertificate }>(),
    'Award Failure': props<{ error: string }>(),

    'Issue': props<{ userId: string; courseId: string }>(),
    'Issue Success': props<{ certificate: ICertificate }>(),
    'Issue Failure': props<{ error: string }>(),

    'Load Template': props<{ organizationId: string }>(),
    'Load Template Success': props<{ template: ICertificateTemplate }>(),
    'Load Template Failure': props<{ error: string }>(),

    'Save Template': props<{ template: ICertificateTemplate }>(),
    'Save Template Success': props<{ template: ICertificateTemplate }>(),
    'Save Template Failure': props<{ error: string }>(),
  },
});
