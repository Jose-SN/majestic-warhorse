import { ICertificate } from '@web-app/services/api-service/certificates-api.service';

export const CERTIFICATES_FEATURE_KEY = 'certificates';

export interface CertificatesState {
  certificates: ICertificate[];
  /** Org admins: every certificate issued for the organization's courses. */
  orgCertificates: ICertificate[];
  /** Org admins: the courses a certificate can be awarded for. */
  orgCourses: { id: string; title: string }[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialCertificatesState: CertificatesState = {
  certificates: [],
  orgCertificates: [],
  orgCourses: [],
  loading: false,
  saving: false,
  error: null,
};
