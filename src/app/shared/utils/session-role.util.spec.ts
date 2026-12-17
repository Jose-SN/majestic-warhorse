import { canManageBranding } from './session-role.util';

describe('canManageBranding', () => {
  it('allows organization, org_admin and admin roles', () => {
    expect(canManageBranding('organization', null)).toBeTrue();
    expect(canManageBranding('org_admin', null)).toBeTrue();
    expect(canManageBranding('admin', null)).toBeTrue();
  });

  it('allows any user who logged in as an organization', () => {
    expect(canManageBranding('teacher', 'organization')).toBeTrue();
  });

  it('denies teachers, students and missing roles', () => {
    expect(canManageBranding('teacher', 'user')).toBeFalse();
    expect(canManageBranding('student', 'user')).toBeFalse();
    expect(canManageBranding(undefined, undefined)).toBeFalse();
  });
});
