import { ICertificate } from 'src/app/services/api-service/certificates-api.service';

export const CERTIFICATES_FEATURE_KEY = 'certificates';

export interface CertificatesState {
  certificates: ICertificate[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialCertificatesState: CertificatesState = {
  certificates: [],
  loading: false,
  saving: false,
  error: null,
};
