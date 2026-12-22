import { Injectable, inject, signal } from '@angular/core';

export interface ApiError { error: string; message: string; fields?: Record<string, string>; }
export interface QueuedRequest { id: string; method: string; path: string; body?: unknown; at: number; label: string; }

const QUEUE_KEY = 'ps_offline_queue';
const QUEUEABLE = ['POST', 'PATCH', 'PUT', 'DELETE'];

/** Offline queue: writes made while offline are stored and replayed when the connection returns. */
@Injectable({ providedIn: 'root' })
export class OfflineQueueService {
  /** Set by ApiService after construction (avoids a circular DI dependency). */
  private sender: ((method: string, path: string, body: unknown) => Promise<unknown>) | null = null;
  setSender(fn: (method: string, path: string, body: unknown) => Promise<unknown>) { this.sender = fn; }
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
          if (!this.sender) break;
          await this.sender(item.method, item.path, item.body);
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
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private queue = inject(OfflineQueueService);
  /** Empty string = same origin (/api/v1). Dev server proxies to :4000, or override with window.__API__. */
  readonly base = (globalThis as { __API__?: string }).__API__ ?? '';
  private token: string | null = null;
  private refreshPromise: Promise<boolean> | null = null;
  readonly online = signal(typeof navigator !== 'undefined' ? navigator.onLine : true);

  constructor() {
    this.token = localStorage.getItem('ps_access');
    this.queue.setSender((method, path, body) => this.request(method, path, body, { skipQueue: true }));
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.online.set(true));
      window.addEventListener('offline', () => this.online.set(false));
    }
  }

  setToken(t: string | null) {
    this.token = t;
    if (t) localStorage.setItem('ps_access', t);
    else localStorage.removeItem('ps_access');
  }

  getToken() { return this.token; }

  url(path: string) { return `${this.base}/api/v1${path}`; }

  private headers(json = true): Record<string, string> {
    const h: Record<string, string> = {};
    if (json) h['Content-Type'] = 'application/json';
    if (this.token) h['Authorization'] = `Bearer ${this.token}`;
    return h;
  }

  /** GET/POST/etc with JSON, refresh-on-401 and typed errors. */
  async request<T = unknown>(method: string, path: string, body?: unknown, opts: { auth?: boolean; skipQueue?: boolean } = {}): Promise<T> {
    const doFetch = async (): Promise<Response> =>
      fetch(this.url(path), {
        method,
        headers: this.headers(body !== undefined),
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: 'include',
      });

    let res: Response;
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
    if (res.status === 401 && opts.auth !== false && !path.startsWith('/auth/')) {
      const refreshed = await this.refresh();
      if (refreshed) res = await doFetch();
    }
    if (res.status === 204) return undefined as T;
    let data: unknown = null;
    const text = await res.text();
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
    if (!res.ok) {
      const e = (data ?? {}) as ApiError;
      const err = new Error(e.message || `Request failed (${res.status})`) as Error & ApiError & { status: number };
      err.error = e.error ?? 'error';
      err.fields = e.fields;
      err.status = res.status;
      throw err;
    }
    return data as T;
  }

  get<T = unknown>(path: string) { return this.request<T>('GET', path); }
  post<T = unknown>(path: string, body?: unknown) { return this.request<T>('POST', path, body ?? {}); }
  patch<T = unknown>(path: string, body?: unknown) { return this.request<T>('PATCH', path, body ?? {}); }
  del<T = unknown>(path: string) { return this.request<T>('DELETE', path); }
  /** True when a write was stored offline instead of being sent. */
  static wasQueued(res: unknown): boolean { return !!res && typeof res === 'object' && (res as { queued?: boolean }).queued === true; }

  async refresh(): Promise<boolean> {
    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        try {
          const res = await fetch(this.url('/auth/refresh'), { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' });
          if (!res.ok) return false;
          const data = (await res.json()) as { accessToken?: string };
          if (data.accessToken) { this.setToken(data.accessToken); return true; }
          return false;
        } catch { return false; } finally {
          this.refreshPromise = null;
        }
      })();
    }
    return this.refreshPromise;
  }
}

export function isApiError(e: unknown): e is ApiError & Error & { status: number } {
  return e instanceof Error && typeof (e as { status?: unknown }).status === 'number';
}
