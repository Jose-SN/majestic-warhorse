import { ICertificate } from '@web-app/services/api-service/certificates-api.service';
import { CertificatesActions } from './certificates.actions';
import { certificatesReducer } from './certificates.reducer';
import { initialCertificatesState } from './certificates.state';

const cert = (id: string, courseId: string, issuedAt: string): ICertificate => ({
  id,
  userId: 'stu1',
  courseId,
  serial: `CERT-${id}`,
  issuedAt,
});

describe('certificatesReducer (organization)', () => {
  it('starts with no organization certificates or courses', () => {
    expect(initialCertificatesState.orgCertificates).toEqual([]);
    expect(initialCertificatesState.orgCourses).toEqual([]);
  });

  it('marks loading while the organization overview loads', () => {
    const state = certificatesReducer(initialCertificatesState, CertificatesActions.loadOrg());
    expect(state.loading).toBe(true);
  });

  it('stores the organization certificates and courses', () => {
    const certificates = [cert('a', 'c1', '2026-12-08T00:00:00Z')];
    const courses = [{ id: 'c1', title: 'Everyday Digital Skills' }];
    const state = certificatesReducer(
      { ...initialCertificatesState, loading: true },
      CertificatesActions.loadOrgSuccess({ certificates, courses })
    );
    expect(state.orgCertificates).toEqual(certificates);
    expect(state.orgCourses).toEqual(courses);
    expect(state.loading).toBe(false);
  });

  it('keeps the error when the overview fails', () => {
    const state = certificatesReducer(
      { ...initialCertificatesState, loading: true },
      CertificatesActions.loadOrgFailure({ error: 'Forbidden' })
    );
    expect(state.error).toBe('Forbidden');
    expect(state.loading).toBe(false);
  });

  it('marks saving while a certificate is awarded', () => {
    const state = certificatesReducer(
      initialCertificatesState,
      CertificatesActions.award({ userId: 'stu1', courseId: 'c1' })
    );
    expect(state.saving).toBe(true);
  });

  it('puts an awarded certificate first, without touching the learner list', () => {
    const older = cert('a', 'c1', '2026-12-01T00:00:00Z');
    const awarded = cert('b', 'c2', '2026-12-12T00:00:00Z');
    const state = certificatesReducer(
      { ...initialCertificatesState, orgCertificates: [older], saving: true },
      CertificatesActions.awardSuccess({ certificate: awarded })
    );
    expect(state.orgCertificates.map((c) => c.id)).toEqual(['b', 'a']);
    expect(state.certificates).toEqual([]);
    expect(state.saving).toBe(false);
  });

  it('keeps the list in date order when the award is back-dated', () => {
    const recent = cert('a', 'c1', '2026-12-10T00:00:00Z');
    const backdated = cert('b', 'c2', '2026-11-01T00:00:00Z');
    const state = certificatesReducer(
      { ...initialCertificatesState, orgCertificates: [recent] },
      CertificatesActions.awardSuccess({ certificate: backdated })
    );
    expect(state.orgCertificates.map((c) => c.id)).toEqual(['a', 'b']);
  });

  it('stops saving on an award failure without replacing the page error', () => {
    const state = certificatesReducer(
      { ...initialCertificatesState, saving: true },
      CertificatesActions.awardFailure({
        error: 'This student already has a certificate for the course',
      })
    );
    expect(state.saving).toBe(false);
    expect(state.error).toBeNull();
  });
});
