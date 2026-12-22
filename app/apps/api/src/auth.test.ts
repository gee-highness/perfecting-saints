import { describe, it, expect } from 'vitest';
import {
  validatePassword, normaliseCell, E164, sha256, zErr, publicUser, HttpError,
  signAccess, verifyAccess, signRefresh, verifyRefresh, newCode, newId, BCRYPT_COST, toInt,
} from './lib/util.js';

describe('auth: password rules', () => {
  it('rejects short passwords', () => {
    expect(validatePassword('abc1')).toMatch(/8 characters/);
  });
  it('requires letters and a number', () => {
    expect(validatePassword('abcdefgh')).toMatch(/letters/i);
    expect(validatePassword('12345678')).toMatch(/letters/i);
  });
  it('accepts a reasonable password', () => {
    expect(validatePassword('Pastor#2026')).toBeNull();
  });
  it('uses bcrypt cost 12 per the spec', () => {
    expect(BCRYPT_COST).toBe(12);
  });
});

describe('auth: cell numbers are stored in E.164', () => {
  it('converts a South African local number', () => {
    expect(normaliseCell('082 000 0000')).toBe('+27820000000');
    expect(normaliseCell('0820000000')).toBe('+27820000000');
  });
  it('keeps a number already in international form', () => {
    expect(normaliseCell('+27 82 000 0000')).toBe('+27820000000');
    expect(normaliseCell('27820000000')).toBe('+27820000000');
  });
  it('produces a value matching the E.164 regex', () => {
    expect(E164.test(normaliseCell('082 123 4567'))).toBe(true);
  });
});

describe('auth: access and refresh tokens', () => {
  const payload = { sub: '507f1f77bcf86cd799439011', role: 'member' as const, name: 'Thandi Mokoena' };
  it('round-trips an access token', () => {
    const token = signAccess(payload);
    const decoded = verifyAccess(token);
    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.role).toBe('member');
  });
  it('round-trips a refresh token with its jti', () => {
    const jti = newId();
    const decoded = verifyRefresh(signRefresh(payload, jti));
    expect(decoded.jti).toBe(jti);
  });
  it('rejects a tampered access token', () => {
    const token = signAccess(payload);
    expect(() => verifyAccess(token.slice(0, -2) + 'xx')).toThrow();
  });
  it('hashes refresh tokens before storing (sha256)', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256('abc')).not.toBe('abc');
  });
  it('makes 6-digit codes for 2FA and keeps leading zeros', () => {
    const c = newCode(6);
    expect(c).toMatch(/^\d{6}$/);
  });
});

describe('auth: validation errors carry field names', () => {
  it('maps zod issues to field messages', () => {
    const err = zErr({ issues: [{ path: ['cell'], message: 'Please enter a valid cell number' }] });
    expect(err).toBeInstanceOf(HttpError);
    expect(err.status).toBe(400);
    expect((err.details as Record<string, string>)['cell']).toBe('Please enter a valid cell number');
  });
  it('never exposes the password hash in publicUser', () => {
    const u = publicUser({ _id: '1', name: 'A', cell: '+27820000000', passwordHash: 'secret', twoFA: { enabled: true, secret: 'x' } });
    expect(JSON.stringify(u)).not.toContain('passwordHash');
    expect(JSON.stringify(u)).not.toContain('"secret"');
    expect(u.twoFA).toEqual({ enabled: true });
  });
  it('toInt falls back on garbage', () => {
    expect(toInt('12')).toBe(12);
    expect(toInt('abc', 5)).toBe(5);
  });
});
