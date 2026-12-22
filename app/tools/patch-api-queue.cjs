// One-off: adds the offline queue to ApiService (network failure on a write stores it and returns {queued:true}).
const fs = require('fs');
const p = 'D:/Code/perfecting-saints/app/apps/web/src/app/core/api.service.ts';
let s = fs.readFileSync(p, 'utf8');
const must = (c, m) => { if (!c) { console.error('FAILED: ' + m); process.exit(1); } };

must(!s.includes('OfflineQueueService'), 'already patched');
s = s.replace(
  "import { Injectable, signal } from '@angular/core';",
  "import { Injectable, inject, signal } from '@angular/core';",
);

s = s.replace(
  `export interface ApiError { error: string; message: string; fields?: Record<string, string>; }`,
  `export interface ApiError { error: string; message: string; fields?: Record<string, string>; }
export interface QueuedRequest { id: string; method: string; path: string; body?: unknown; at: number; label: string; }

const QUEUE_KEY = 'ps_offline_queue';
const QUEUEABLE = ['POST', 'PATCH', 'PUT', 'DELETE'];

/** Offline queue: writes made while offline are stored and replayed when the connection returns. */
@Injectable({ providedIn: 'root' })
export class OfflineQueueService {
  private api = inject(ApiService);
  readonly items = signal<QueuedRequest[]>(this.load());
  readonly syncing = signal(false);

  constructor() {
    if (typeof window !== 'undefined') window.addEventListener('online', () => { void this.flush(); });
  }
  private load(): QueuedRequest[] {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]') as QueuedRequest[]; } catch { return []; }
  }
  private save(items: QueuedRequest[]) {
    this.items.set(items);
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(items)); } catch { /* storage full: keep in memory */ }
  }
  enqueue(method: string, path: string, body: unknown, label = ''): QueuedRequest {
    const req: QueuedRequest = { id: Math.random().toString(36).slice(2) + Date.now().toString(36), method: method.toUpperCase(), path, body, at: Date.now(), label: label || method.toUpperCase() + ' ' + path };
    this.save([...this.items(), req]);
    return req;
  }
  remove(id: string) { this.save(this.items().filter((i) => i.id !== id)); }
  clear() { this.save([]); }

  /** Replay queued writes in order. Drops ones the server rejects with 4xx (except 401/429); stops on network errors. */
  async flush(): Promise<{ sent: number; failed: number }> {
    if (this.syncing() || !this.items().length) return { sent: 0, failed: 0 };
    if (typeof navigator !== 'undefined' && !navigator.onLine) return { sent: 0, failed: 0 };
    this.syncing.set(true);
    let sent = 0; let failed = 0;
    try {
      for (const item of [...this.items()]) {
        try {
          await this.api.request(item.method, item.path, item.body, { skipQueue: true });
          this.remove(item.id); sent++;
        } catch (err) {
          const status = (err as { status?: number }).status;
          if (status && status >= 400 && status < 500 && status !== 401 && status !== 429) { this.remove(item.id); failed++; }
          else break;
        }
      }
    } finally { this.syncing.set(false); }
    return { sent, failed };
  }
}`,
);

s = s.replace(
  `export class ApiService {`,
  `export class ApiService {
  private queue = inject(OfflineQueueService);`,
);

s = s.replace(
  `  async request<T = unknown>(method: string, path: string, body?: unknown, opts: { auth?: boolean } = {}): Promise<T> {`,
  `  async request<T = unknown>(method: string, path: string, body?: unknown, opts: { auth?: boolean; skipQueue?: boolean } = {}): Promise<T> {`,
);

s = s.replace(
  `    let res = await doFetch();
    if (res.status === 401`,
  `    let res: Response;
    try {
      res = await doFetch();
    } catch (networkErr) {
      // Fetch itself failed: offline or server unreachable. Keep member writes and sync them later.
      const m = method.toUpperCase();
      if (!opts.skipQueue && QUEUEABLE.includes(m) && !path.startsWith('/auth/')) {
        this.queue.enqueue(m, path, body);
        this.online.set(false);
        return { queued: true, offline: true } as unknown as T;
      }
      throw networkErr;
    }
    if (res.status === 401`,
);

s = s.replace(
  `  del<T = unknown>(path: string) { return this.request<T>('DELETE', path); }`,
  `  del<T = unknown>(path: string) { return this.request<T>('DELETE', path); }
  /** True when a write was stored offline instead of being sent. */
  static wasQueued(res: unknown): boolean { return !!res && typeof res === 'object' && (res as { queued?: boolean }).queued === true; }`,
);

fs.writeFileSync(p, s);
console.log('api.service.ts patched with offline queue');
