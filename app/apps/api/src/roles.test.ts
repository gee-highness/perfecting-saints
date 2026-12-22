import { describe, it, expect } from 'vitest';
import { requireRole, requireCareAccess, isStaff } from './middleware/auth.js';

function run(mw: (req: never, res: never, next: (e?: unknown) => void) => void, role?: string) {
  let passed: unknown;
  const req = { user: role ? { role } : undefined } as never;
  mw(req, {} as never, (e?: unknown) => { passed = e; });
  return passed;
}

describe('roles: requireRole', () => {
  it('lets an allowed role through', () => {
    expect(run(requireRole('pastor', 'admin'), 'pastor')).toBeUndefined();
    expect(run(requireRole('pastor', 'admin'), 'admin')).toBeUndefined();
  });
  it('blocks a member from staff routes with 403', () => {
    const err = run(requireRole('pastor', 'admin'), 'member') as { status: number; code: string };
    expect(err.status).toBe(403);
    expect(err.code).toBe('forbidden');
  });
  it('blocks an unauthenticated request with 401', () => {
    const err = run(requireRole('pastor'), undefined) as { status: number };
    expect(err.status).toBe(401);
  });
  it('treasurer and media cannot manage users (pastor/admin only)', () => {
    const managers = requireRole('pastor', 'admin');
    expect((run(managers, 'treasurer') as { status: number }).status).toBe(403);
    expect((run(managers, 'media') as { status: number }).status).toBe(403);
  });
});

describe('roles: care requests are pastor and care team only', () => {
  it('allows pastor, admin, leader and secretary', () => {
    for (const r of ['pastor', 'admin', 'leader', 'secretary']) {
      expect(run(requireCareAccess, r)).toBeUndefined();
    }
  });
  it('blocks member, visitor, media and treasurer', () => {
    for (const r of ['member', 'visitor', 'media', 'treasurer']) {
      const err = run(requireCareAccess, r) as { status: number; code: string };
      expect(err.status).toBe(403);
      expect(err.code).toBe('forbidden');
    }
  });
});

describe('roles: staff predicate', () => {
  it('treats member and visitor as non-staff', () => {
    expect(isStaff('member')).toBe(false);
    expect(isStaff('visitor')).toBe(false);
    expect(isStaff(undefined)).toBe(false);
  });
  it('treats the six staff roles as staff', () => {
    for (const r of ['pastor', 'admin', 'secretary', 'treasurer', 'leader', 'media']) expect(isStaff(r)).toBe(true);
  });
});
