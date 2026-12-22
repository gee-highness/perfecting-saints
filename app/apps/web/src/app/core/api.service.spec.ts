import { beforeEach, describe, expect, it } from 'vitest';
import { ApiService, OfflineQueueService, isApiError } from './api.service';

describe('OfflineQueueService', () => {
  let q: OfflineQueueService;
  beforeEach(() => { q = new OfflineQueueService(); q.clear(); });

  it('enqueues a write with method upper-cased and a label', () => {
    const r = q.enqueue('post', '/me/journal', { body: 'x' });
    expect(r.method).toBe('POST');
    expect(r.path).toBe('/me/journal');
    expect(r.label).toBe('POST /me/journal');
    expect(q.items().length).toBe(1);
  });

  it('remove() drops one item, clear() drops all', () => {
    const a = q.enqueue('POST', '/a', {});
    q.enqueue('POST', '/b', {});
    q.remove(a.id);
    expect(q.items().length).toBe(1);
    q.clear();
    expect(q.items().length).toBe(0);
  });

  it('flush() does nothing without a sender', async () => {
    q.enqueue('POST', '/a', {});
    await expect(q.flush()).resolves.toEqual({ sent: 0, failed: 0 });
    expect(q.items().length).toBe(1);
  });

  it('flush() replays queued writes and removes them on success', async () => {
    const sent: string[] = [];
    q.setSender(async (m, p) => { sent.push(`${m} ${p}`); });
    q.enqueue('POST', '/a', {});
    q.enqueue('PATCH', '/b', {});
    await expect(q.flush()).resolves.toEqual({ sent: 2, failed: 0 });
    expect(sent).toEqual(['POST /a', 'PATCH /b']);
    expect(q.items().length).toBe(0);
  });

  it('flush() drops items the server rejects with 4xx (except 401/429) and stops on network errors', async () => {
    q.setSender(async () => { throw Object.assign(new Error('bad'), { status: 400 }); });
    q.enqueue('POST', '/a', {});
    await expect(q.flush()).resolves.toEqual({ sent: 0, failed: 1 });
    expect(q.items().length).toBe(0);

    q.setSender(async () => { throw new Error('network down'); });
    q.enqueue('POST', '/b', {});
    await expect(q.flush()).resolves.toEqual({ sent: 0, failed: 0 });
    expect(q.items().length).toBe(1); // kept for a later retry
  });

  it('flush() keeps the item when the server answers 401', async () => {
    q.setSender(async () => { throw Object.assign(new Error('unauthorized'), { status: 401 }); });
    q.enqueue('POST', '/a', {});
    await expect(q.flush()).resolves.toEqual({ sent: 0, failed: 0 });
    expect(q.items().length).toBe(1);
  });
});

describe('ApiService helpers', () => {
  it('wasQueued() detects the offline-queue marker', () => {
    expect(ApiService.wasQueued({ queued: true, offline: true })).toBe(true);
    expect(ApiService.wasQueued({ queued: false })).toBe(false);
    expect(ApiService.wasQueued(null)).toBe(false);
    expect(ApiService.wasQueued('nope')).toBe(false);
  });

  it('isApiError() checks for Error + numeric status', () => {
    const e = Object.assign(new Error('x'), { status: 404 });
    expect(isApiError(e)).toBe(true);
    expect(isApiError(new Error('plain'))).toBe(false);
    expect(isApiError(null)).toBe(false);
    expect(isApiError('x')).toBe(false);
  });
});
