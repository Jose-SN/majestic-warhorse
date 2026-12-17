import { canManageBranding } from './session-role.util';

describe('canManageBranding', () => {
  it('allows organization, org_admin and admin roles', () => {
    expect(canManageBranding('organization', null)).toBe(true);
    expect(canManageBranding('org_admin', null)).toBe(true);
    expect(canManageBranding('admin', null)).toBe(true);
  });

  it('allows any user who logged in as an organization', () => {
    expect(canManageBranding('teacher', 'organization')).toBe(true);
  });

  it('denies teachers, students and missing roles', () => {
    expect(canManageBranding('teacher', 'user')).toBe(false);
    expect(canManageBranding('student', 'user')).toBe(false);
    expect(canManageBranding(undefined, undefined)).toBe(false);
  });
});
