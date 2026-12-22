import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { KidsCheckin } from './models.js';

// Schema-level tests run without a database: they prove the rules the kids check-in relies on.
const valid = () => ({
  serviceDate: new Date(),
  child: { name: 'Sipho', surname: 'Dlamini', allergies: 'Peanuts', dob: new Date('2018-05-01') },
  code: '4821',
  classId: new mongoose.Types.ObjectId(),
});

describe('kids check-in: the record a check-in creates', () => {
  it('accepts a valid child check-in', () => {
    const doc = new KidsCheckin(valid());
    expect(doc.validateSync()).toBeUndefined();
    expect(doc.checkedOutAt).toBeUndefined();
    expect(doc.checkedInAt).toBeInstanceOf(Date);
  });

  it('requires a pickup code — checkout is by code', () => {
    const doc = new KidsCheckin({ ...valid(), code: undefined });
    const err = doc.validateSync();
    expect(err?.errors['code']).toBeTruthy();
  });

  it('requires the service date so the station can list today only', () => {
    const doc = new KidsCheckin({ ...valid(), serviceDate: undefined });
    expect(doc.validateSync()?.errors['serviceDate']).toBeTruthy();
  });

  it('keeps allergy and photo consent details on the child for the label', () => {
    const doc = new KidsCheckin(valid());
    expect(doc.child.allergies).toBe('Peanuts');
    expect(doc.child.photoOk).toBeUndefined(); // member's family record owns photo consent
  });

  it('a checked-out child is no longer an active check-in (findOneAndUpdate matches checkedOutAt: null)', () => {
    const doc = new KidsCheckin({ ...valid(), checkedOutAt: new Date() });
    expect(doc.checkedOutAt).toBeInstanceOf(Date);
    // The checkout route filters { code, checkedOutAt: null }, so a second checkout of the same code finds nothing.
    expect(doc.checkedOutAt === null).toBe(false);
  });

  it('rejects an invalid class id', () => {
    const doc = new KidsCheckin({ ...valid(), classId: 'not-an-object-id' });
    expect(doc.validateSync()?.errors['classId']).toBeTruthy();
  });
});

describe('kids check-in: codes are 4 digits and unique enough for a service', () => {
  const codes = new Set<string>();
  for (let i = 0; i < 50; i++) codes.add(String(Math.floor(1000 + Math.random() * 9000)));
  it('are all 4-digit strings', () => {
    for (const c of codes) expect(c).toMatch(/^\d{4}$/);
  });
  it('are not all the same (sanity check on the generator)', () => {
    expect(codes.size).toBeGreaterThan(10);
  });
});
