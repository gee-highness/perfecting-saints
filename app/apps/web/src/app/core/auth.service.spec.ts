import { describe, expect, it } from 'vitest';
import { AuthService, STAFF_ROLES, type User } from './auth.service';

const u = (role: string): User => ({ id: '1', name: 'T', cell: '+27820000000', role, status: 'active' });

describe('STAFF_ROLES', () => {
  it('lists exactly the six staff roles', () => {
    expect([...STAFF_ROLES].sort()).toEqual(['admin', 'leader', 'media', 'pastor', 'secretary', 'treasurer']);
  });
});

describe('AuthService.homeFor', () => {
  // homeFor(user) only touches `this` for its default argument, so it can be
  // called unbound as long as a user is passed explicitly.
  const homeFor = (user: User | null) => AuthService.prototype.homeFor.call({}, user);

  it('sends staff roles to the admin dashboard', () => {
    for (const role of STAFF_ROLES) expect(homeFor(u(role))).toBe('/admin/admin-dash');
  });

  it('sends members and visitors to the member home', () => {
    expect(homeFor(u('member'))).toBe('/app/member-home');
    expect(homeFor(u('visitor'))).toBe('/app/member-home');
  });

  it('falls back to member home for an unknown role', () => {
    expect(homeFor(u('mystery'))).toBe('/app/member-home');
  });

  it('returns "/" when there is no user', () => {
    expect(homeFor(null)).toBe('/');
  });
});
