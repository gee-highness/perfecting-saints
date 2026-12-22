import { TestBed } from '@angular/core/testing';
import { CanActivateFn, Router, UrlTree, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { adminGuard, authGuard, careGuard, financeGuard, guestGuard, managerGuard, roleGuard, staffGuard } from './guards';
import { AuthService, User } from './auth.service';


function makeUser(role: string): User {
  return { id: 'u1', name: 'Test User', cell: '0820000000', role, status: 'active' };
}

function setup(u: User | null) {
  const auth = {
    user: () => u,
    isLoggedIn: () => !!u,
    homeFor: () => (u && (u.role === 'member' || u.role === 'visitor') ? '/app/member-home' : '/admin/admin-dash'),
  };
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
  });
  const router = TestBed.inject(Router);
  const run = (fn: CanActivateFn) => TestBed.runInInjectionContext(() => fn({} as never, { url: '/app/member-home' } as never));
  return { router, run };
}

function urlOf(router: Router, v: unknown): string {
  expect(v).toBeInstanceOf(UrlTree);
  return router.serializeUrl(v as UrlTree);
}

describe('authGuard', () => {
  it('lets a logged-in user through', () => {
    const { run } = setup(makeUser('member'));
    expect(run(authGuard)).toBe(true);
  });

  it('sends a guest to member-login with a next param', () => {
    const { router, run } = setup(null);
    const url = urlOf(router, run(authGuard));
    expect(url).toContain('/app/member-login');
    expect(url).toContain('next=%2Fapp%2Fmember-home');
  });
});

describe('guestGuard', () => {
  it('lets a guest through', () => {
    const { run } = setup(null);
    expect(run(guestGuard)).toBe(true);
  });

  it('redirects a logged-in member to their home', () => {
    const { router, run } = setup(makeUser('member'));
    expect(urlOf(router, run(guestGuard))).toBe('/app/member-home');
  });

  it('redirects a logged-in staff member to the admin dashboard', () => {
    const { router, run } = setup(makeUser('pastor'));
    expect(urlOf(router, run(guestGuard))).toBe('/admin/admin-dash');
  });
});

describe('roleGuard', () => {
  it('allows a user whose role is listed', () => {
    const { run } = setup(makeUser('pastor'));
    expect(run(roleGuard(['pastor', 'admin']))).toBe(true);
  });

  it('sends a wrong-role user to 403', () => {
    const { router, run } = setup(makeUser('member'));
    expect(urlOf(router, run(roleGuard(['pastor', 'admin'])))).toBe('/state403');
  });

  it('sends an anonymous user to member-login', () => {
    const { router, run } = setup(null);
    expect(urlOf(router, run(roleGuard(['pastor'])))).toContain('/app/member-login');
  });
});

describe('role presets', () => {
  const cases: Array<[string, CanActivateFn, string[], string[]]> = [
    ['staffGuard', staffGuard, ['pastor', 'admin', 'secretary', 'treasurer', 'leader', 'media'], ['member', 'visitor']],
    ['adminGuard', adminGuard, ['pastor', 'admin', 'secretary'], ['treasurer', 'leader', 'media', 'member']],
    ['managerGuard', managerGuard, ['pastor', 'admin'], ['secretary', 'treasurer', 'member']],
    ['financeGuard', financeGuard, ['pastor', 'admin', 'treasurer'], ['secretary', 'leader', 'member']],
    ['careGuard', careGuard, ['pastor', 'admin', 'leader', 'secretary'], ['treasurer', 'media', 'member']],
  ];

  for (const [name, guard, allowed, denied] of cases) {
    it(`${name} allows its roles`, () => {
      for (const role of allowed) {
        const { run } = setup(makeUser(role));
        expect(run(guard), `${name} should allow ${role}`).toBe(true);
      }
    });
    it(`${name} blocks other roles with 403`, () => {
      for (const role of denied) {
        const { router, run } = setup(makeUser(role));
        expect(urlOf(router, run(guard)), `${name} should block ${role}`).toBe('/state403');
      }
    });
  }
});
