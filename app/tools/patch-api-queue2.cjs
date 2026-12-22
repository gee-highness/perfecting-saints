// Break the ApiService <-> OfflineQueueService DI cycle: the queue gets a sender callback set by ApiService.
const fs = require('fs');
const p = 'D:/Code/perfecting-saints/app/apps/web/src/app/core/api.service.ts';
let s = fs.readFileSync(p, 'utf8');
const must = (c, m) => { if (!c) { console.error('FAILED: ' + m); process.exit(1); } };

must(s.includes('private api = inject(ApiService);'), 'queue still injects ApiService');
s = s.replace(
  `export class OfflineQueueService {
  private api = inject(ApiService);
  readonly items`,
  `export class OfflineQueueService {
  /** Set by ApiService after construction (avoids a circular DI dependency). */
  private sender: ((method: string, path: string, body: unknown) => Promise<unknown>) | null = null;
  setSender(fn: (method: string, path: string, body: unknown) => Promise<unknown>) { this.sender = fn; }
  readonly items`,
);
must(s.includes('await this.api.request(item.method, item.path, item.body, { skipQueue: true });'), 'flush call not found');
s = s.replace(
  `await this.api.request(item.method, item.path, item.body, { skipQueue: true });`,
  `if (!this.sender) break;
          await this.sender(item.method, item.path, item.body);`,
);
must(s.includes(`    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.online.set(true));`), 'ApiService ctor anchor not found');
s = s.replace(
  `    this.token = localStorage.getItem('ps_access');
    if (typeof window !== 'undefined') {`,
  `    this.token = localStorage.getItem('ps_access');
    this.queue.setSender((method, path, body) => this.request(method, path, body, { skipQueue: true }));
    if (typeof window !== 'undefined') {`,
);
fs.writeFileSync(p, s);
console.log('cycle broken');
