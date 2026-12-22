import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe, NgClass } from '@angular/common';
import { ApiService, isApiError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { IconComponent } from '../core/icons';
import { ToastService } from '../core/toast.service';
import { LoadingComponent, EmptyComponent, ErrorComponent } from '../ui/shared';

/* =================== Member home =================== */
@Component({
selector: 'app-member-home',
standalone: true,
imports: [RouterLink, IconComponent, LoadingComponent, DatePipe, NgClass],
template: `
    <div class="ph-top"><h1 class="sp">{{ greeting() }}, {{ firstName() }}</h1><a routerLink="/app/notifications" class="av" aria-label="Notifications" style="text-decoration:none"><app-icon name="bell" [size]="20"></app-icon></a></div>
    <div class="card-dark col" style="gap:10px;padding:18px">
      <div class="row" style="justify-content:space-between"><span class="eyebrow">Next service</span>@if (nextEvent(); as e) { <span class="pill flame">{{ daysTo(e.start) }}</span> }</div>
      @if (nextEvent(); as e) {
        <h2 class="h3">{{ e.title }}</h2>
        <p class="sm">{{ e.start | date:'EEEE d MMM' }} · {{ e.start | date:'HH:mm' }} · {{ e.place }}</p>
        <div class="row-s"><a class="btn btn-flame btn-sm" routerLink="/app/my-events">RSVP</a><a class="btn btn-ghost-w btn-sm" routerLink="/app/kids-checkin">Check in kids</a></div>
      } @else { <h2 class="h3">No upcoming service</h2><p class="sm">Check the events page for what's next.</p> }
    </div>
    <div class="g4" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:10px">
      @for (q of quick; track q[0]) {
        <a class="card card-s" [routerLink]="q[0]" style="padding:12px 4px;text-decoration:none;color:var(--indigo);display:flex;flex-direction:column;align-items:center;gap:6px;min-height:76px"><app-icon [name]="q[1]" [size]="24"></app-icon><span class="xs b" style="color:var(--text)">{{ q[2] }}</span></a>
      }
    </div>
    <div class="card card-s">
      <span class="eyebrow">Today's word</span>
      <p class="verse" style="color:var(--text);font-size:17px;margin:6px 0">“The Lord is my shepherd; I shall not want.”</p>
      <div class="row" style="justify-content:space-between"><span class="sm muted">Psalm 23:1 · {{ streak() }} day streak</span><a class="btn btn-ink btn-sm" routerLink="/app/plan">Read</a></div>
    </div>
    <div class="card card-s">
      <div class="row" style="justify-content:space-between"><span class="b">Announcements</span><a class="sm b" routerLink="/app/notifications" style="color:var(--indigo)">All</a></div>
      @for (n of notices(); track n.id) { <a class="li" [routerLink]="n.link || '/app/notifications'" style="padding:10px 0;text-decoration:none;color:inherit"><span class="pill" [class.flame]="n.type === 'urgent'">{{ n.type }}</span><span class="sm sp">{{ n.title }}</span></a> }
      @if (!notices().length) { <p class="sm muted" style="padding:8px 0">No new announcements.</p> }
    </div>
    <a class="row-s sm b" routerLink="/app/install" style="color:var(--indigo);min-height:44px;text-decoration:none"><app-icon name="down" [size]="18"></app-icon>Add this app to your home screen</a>`,
})
export class MemberHomePage implements OnInit {
private api = inject(ApiService);
private auth = inject(AuthService);
readonly nextEvent = signal<{ id: string; title: string; start: string; place?: string } | null>(null);
readonly notices = signal<{ id: string; type: string; title: string; link?: string }[]>([]);
readonly streak = signal(0);
readonly quick = [['/app/member-card', 'qr', 'My card'], ['/app/prayer-wall', 'heart', 'Pray'], ['/app/journal', 'edit', 'Journal'], ['/app/notifications', 'bell', 'Alerts']] as const;
readonly firstName = () => this.auth.user()?.name?.split(' ')[0] ?? 'friend';
greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
daysTo(d: string) { const n = Math.ceil((new Date(d).getTime() - Date.now()) / 86400000); return n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`; }
async ngOnInit() {
try {
const [ev, notes, plans] = await Promise.all([
this.api.get<{ id: string; title: string; start: string; place?: string }[]>('/me/events'),
this.api.get<{ items: { id: string; type: string; title: string; link?: string }[] }>('/me/notifications'),
this.api.get<{ streak: number }[]>('/plans').catch(() => []),
]);
this.nextEvent.set(ev[0] ?? null);
this.notices.set((notes.items ?? []).slice(0, 3));
this.streak.set(plans.reduce((m, p) => Math.max(m, p.streak ?? 0), 0));
} catch { /* ignore */ }
}
}

/* =================== My events =================== */
interface MyEvent { id: string; title: string; start: string; end?: string; place?: string; description?: string; category?: string; capacity?: number; goingCount?: number; rsvpOpen?: boolean; myRsvp?: { status: string; partySize: number } | null }

@Component({
selector: 'app-my-events',
standalone: true,
imports: [RouterLink, FormsModule, LoadingComponent, EmptyComponent, DatePipe, NgClass],
template: `
    <div class="ph-top"><h1 class="sp">Events</h1></div>
    <div class="seg" style="align-self:flex-start">
      <button type="button" [class.on]="tab() === 'upcoming'" (click)="tab.set('upcoming')">Upcoming</button>
      <button type="button" [class.on]="tab() === 'going'" (click)="tab.set('going')">Going</button>
      <button type="button" [class.on]="tab() === 'past'" (click)="tab.set('past')">Past</button>
    </div>
    @if (loading()) { <app-loading></app-loading> }
    @else if (filtered().length === 0) { <app-empty icon="cal" title="Nothing here yet" text="Check back soon for upcoming events."></app-empty> }
    @else {
      @for (e of filtered(); track e.id) {
        <div class="card card-s col-s">
          <div class="row" style="flex-wrap:nowrap;gap:12px">
            <span class="datebox" style="width:56px"><b style="font-size:22px">{{ e.start | date:'d' }}</b><span>{{ e.start | date:'MMM' }}</span></span>
            <div class="sp"><div class="b">{{ e.title }}</div><div class="sm muted">{{ e.start | date:'HH:mm' }} · {{ e.place }}</div></div>
            @if (e.myRsvp?.status === 'going' || e.myRsvp?.status === 'checkedIn') { <span class="pill ok">Going</span> }
            @else if (e.myRsvp?.status === 'waiting') { <span class="pill warn">Waiting list</span> }
            @else if (e.myRsvp?.status === 'cancelled') { <span class="pill gray">Cancelled</span> }
            @else { <span class="pill warn">Not yet RSVP'd</span> }
          </div>
          @if (e.capacity) { <div class="bar"><i [style.width.%]="Math.min(100, ((e.goingCount || 0) / e.capacity) * 100)"></i></div><span class="xs muted">{{ e.goingCount || 0 }} of {{ e.capacity }} going</span> }
          <div class="row-s">
            <a class="btn btn-ghost btn-sm" routerLink="/app/member-event-detail" [queryParams]="{ id: e.id }">Details</a>
            @if (e.rsvpOpen) {
              @if (e.myRsvp && e.myRsvp.status !== 'cancelled') {
                <button class="btn btn-ghost btn-sm" type="button" (click)="cancel(e)">Cancel RSVP</button>
              } @else {
                <button class="btn btn-flame btn-sm" type="button" (click)="rsvp(e)" [disabled]="busy() === e.id">RSVP</button>
              }
            }
          </div>
        </div>
      }
    }
    <div class="card card-s">
      <label class="li" for="me-rem" style="min-height:56px;border:0;padding:0"><span class="sp"><span class="b" style="display:block">Event reminders</span><span class="sm muted">Get a reminder the day before</span></span><input class="sw" type="checkbox" role="switch" id="me-rem" [checked]="reminders()" (change)="toggleReminders($any($event.target).checked)"></label>
    </div>`,
})
export class MyEventsPage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly Math = Math;
readonly items = signal<MyEvent[]>([]);
readonly loading = signal(true);
readonly tab = signal<'upcoming' | 'going' | 'past'>('upcoming');
readonly busy = signal('');
readonly reminders = signal(localStorage.getItem('ps_event_reminders') !== '0');
readonly filtered = () => {
const now = Date.now();
if (this.tab() === 'past') return this.items().filter((e) => new Date(e.start).getTime() < now);
if (this.tab() === 'going') return this.items().filter((e) => e.myRsvp && ['going', 'checkedIn', 'waiting'].includes(e.myRsvp.status));
return this.items();
};
ngOnInit() { void this.load(); }
async load() {
this.loading.set(true);
try { this.items.set(await this.api.get<MyEvent[]>('/me/events')); } finally { this.loading.set(false); }
}
async rsvp(e: MyEvent) {
this.busy.set(e.id);
try {
const res = await this.api.post<{ status: string; message: string }>(`/me/events/${e.id}/rsvp`, { status: 'going', partySize: 1 });
this.toast.ok(res.message);
await this.load();
} catch (err) { this.toast.bad(err instanceof Error ? err.message : 'Could not RSVP'); } finally { this.busy.set(''); }
}
async cancel(e: MyEvent) {
try {
await this.api.post(`/me/events/${e.id}/rsvp`, { status: 'cancelled' });
this.toast.info('RSVP cancelled');
await this.load();
} catch (err) { this.toast.bad(err instanceof Error ? err.message : 'Could not cancel'); }
}
toggleReminders(on: boolean) { this.reminders.set(on); localStorage.setItem('ps_event_reminders', on ? '1' : '0'); }
}

/* =================== Member event detail + RSVP done =================== */
@Component({
selector: 'app-member-event-detail',
standalone: true,
imports: [RouterLink, FormsModule, LoadingComponent, IconComponent, DatePipe],
template: `
    <div class="ph-top"><a routerLink="/app/my-events" aria-label="Back" style="color:var(--text);display:flex;min-height:44px;align-items:center"><app-icon name="back" [size]="24"></app-icon></a><h1 class="sp">{{ e()?.title || 'Event' }}</h1></div>
    @if (loading()) { <app-loading></app-loading> } @else if (e(); as ev) {
      <div class="card card-s col-s">
        <div class="row-s"><span class="pill flame"><app-icon name="cal" [size]="14"></app-icon>{{ ev.start | date:'EEE d MMM, HH:mm' }}</span>@if (ev.place) { <span class="pill gray">{{ ev.place }}</span> }</div>
        <p class="sm">{{ ev.description }}</p>
        @if (ev.capacity) { <p class="sm muted">{{ ev.goingCount || 0 }} going · capacity {{ ev.capacity }}</p> }
      </div>
      <div class="card card-s col-s">
        <label class="lbl" for="med-party">How many are you bringing?</label>
        <input class="in" id="med-party" type="number" min="1" max="20" [(ngModel)]="partySize" name="partySize">
        <div class="row-s">
          @if (ev.myRsvp?.status === 'going') { <span class="pill ok">You are going</span><button class="btn btn-ghost btn-sm" type="button" (click)="cancel()">Cancel</button> }
          @else if (ev.myRsvp?.status === 'waiting') { <span class="pill warn">On the waiting list</span> }
          @else { <button class="btn btn-flame btn-sm" type="button" (click)="rsvp()" [disabled]="busy()">RSVP</button> }
          <button class="btn btn-ghost btn-sm" type="button" (click)="addToCalendar()">Add to calendar</button>
        </div>
      </div>
    }`,
})
export class MemberEventDetailPage implements OnInit {
private api = inject(ApiService);
private route = inject(ActivatedRoute);
private router = inject(Router);
private toast = inject(ToastService);
readonly e = signal<MyEvent | null>(null);
readonly loading = signal(true);
readonly busy = signal(false);
partySize = 1;
async ngOnInit() {
const id = this.route.snapshot.queryParamMap.get('id');
try {
const all = await this.api.get<MyEvent[]>('/me/events');
this.e.set(all.find((x) => x.id === id) ?? null);
} finally { this.loading.set(false); }
}
async rsvp() {
const ev = this.e(); if (!ev) return;
this.busy.set(true);
try {
const res = await this.api.post<{ status: string; message: string }>(`/me/events/${ev.id}/rsvp`, { status: 'going', partySize: Number(this.partySize) || 1 });
this.toast.ok(res.message);
await this.router.navigate(['/app/rsvp-done'], { queryParams: { status: res.status } });
} catch (err) { this.toast.bad(err instanceof Error ? err.message : 'Could not RSVP'); } finally { this.busy.set(false); }
}
async cancel() {
const ev = this.e(); if (!ev) return;
await this.api.post(`/me/events/${ev.id}/rsvp`, { status: 'cancelled' });
this.toast.info('RSVP cancelled');
this.e.set({ ...ev, myRsvp: { status: 'cancelled', partySize: 1 } });
}
addToCalendar() {
const ev = this.e(); if (!ev) return;
const start = new Date(ev.start).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
const end = new Date(ev.end ?? new Date(new Date(ev.start).getTime() + 3600000)).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
const ics = `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:${ev.title}\nLOCATION:${ev.place ?? ''}\nDTSTART:${start}\nDTEND:${end}\nEND:VEVENT\nEND:VCALENDAR`;
const a = document.createElement('a');
a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
a.download = 'event.ics';
a.click();
}
}

@Component({
selector: 'app-rsvp-done',
standalone: true,
imports: [RouterLink, IconComponent],
template: `
    <div class="ph-top"><h1 class="sp">You are on the list</h1></div>
    <div class="card card-s col" style="align-items:center;text-align:center">
      <span class="av av-l" style="background:var(--okbg);color:var(--ok)"><app-icon name="check" [size]="30"></app-icon></span>
      <h2 class="h3">{{ status() === 'waiting' ? 'You are on the waiting list' : 'See you there!' }}</h2>
      <p class="sm muted">{{ status() === 'waiting' ? 'The event is full right now. We will let you know if a place opens up.' : 'Your RSVP is saved. A reminder will be sent the day before.' }}</p>
      <a class="btn btn-ink btn-block" routerLink="/app/my-events">Back to my events</a>
    </div>`,
})
export class RsvpDonePage {
private route = inject(ActivatedRoute);
status = () => this.route.snapshot.queryParamMap.get('status') ?? 'going';
}

/* =================== Plan =================== */
interface PlanItem { id: string; title: string; description?: string; days: number; done: number; percent: number; streak: number }
interface PlanDay { day: number; refs: string[]; title: string; verse: string; verseText: string }

@Component({
selector: 'app-plan',
standalone: true,
imports: [RouterLink, LoadingComponent, EmptyComponent, IconComponent],
template: `
    <div class="ph-top"><h1 class="sp">Today's reading</h1></div>
    @if (loading()) { <app-loading></app-loading> }
    @else if (plans().length === 0) { <app-empty icon="book" title="No reading plans yet" text="Plans will appear here soon."></app-empty> }
    @else {
      <div class="card-dark col" style="gap:10px;padding:18px">
        <span class="eyebrow">{{ current()?.title }} · Day {{ today()?.day ?? 1 }}</span>
        <h2 class="h3">{{ today()?.title }}</h2>
        @if (today()?.verseText) { <p class="verse" style="font-size:16px">“{{ today()!.verseText }}”</p> }
        <div class="row-s">
          <a class="btn btn-flame btn-sm" routerLink="/app/bible-reader" [queryParams]="{ ref: today()?.refs?.[0] }">Read the chapter</a>
          <a class="btn btn-ghost-w btn-sm" routerLink="/devotional">Devotional</a>
        </div>
      </div>
      <div class="card card-s">
        <div class="row" style="justify-content:space-between"><span class="b">This week</span><span class="pill ok">{{ streak() }} day streak</span></div>
        <div class="row" style="justify-content:space-between;margin-top:12px">
          @for (d of week; track $index) { <div class="col-s" style="align-items:center;gap:4px"><span class="xs muted">{{ d }}</span><span style="width:32px;height:32px;border-radius:50%;display:grid;place-items:center" [style.background]="$index < streak() ? '#F29A2E' : 'transparent'" [style.border]="$index < streak() ? 'none' : '2px solid #C7C9E0'"><app-icon name="check" [size]="16"></app-icon></span></div> }
        </div>
      </div>
      <div class="card card-s">
        <div class="row" style="justify-content:space-between"><span class="b">{{ current()?.title }}</span><span class="sm muted">{{ current()?.percent }}%</span></div>
        <div class="bar" style="margin-top:8px"><i [style.width.%]="current()?.percent || 0"></i></div>
      </div>
      <div class="row-s"><button class="btn btn-ink btn-sm" type="button" (click)="markDone()" [disabled]="busy() || !today()">Mark today as read</button></div>
      <h3 class="h4">More plans</h3>
      @for (p of others(); track p.id) {
        <a class="card card-s row" [routerLink]="'/app/plan'" [queryParams]="{ plan: p.id }" style="text-decoration:none;color:inherit;flex-wrap:nowrap"><div class="sp"><div class="b">{{ p.title }}</div><div class="sm muted">{{ p.percent }}% done</div></div><app-icon name="chev" [size]="20"></app-icon></a>
      }
    }`,
})
export class PlanPage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
private route = inject(ActivatedRoute);
readonly plans = signal<PlanItem[]>([]);
readonly loading = signal(true);
readonly today = signal<PlanDay | null>(null);
readonly streak = signal(0);
readonly busy = signal(false);
readonly current = signal<PlanItem | null>(null);
readonly week = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
readonly others = () => this.plans().filter((p) => p.id !== this.current()?.id);
async ngOnInit() {
try {
const plans = await this.api.get<PlanItem[]>('/plans');
this.plans.set(plans);
const wanted = this.route.snapshot.queryParamMap.get('plan');
const first = plans.find((p) => p.id === wanted) ?? plans[0];
if (first) {
this.current.set(first);
const t = await this.api.get<{ today: PlanDay | null; streak: number }>(`/plans/${first.id}/today`);
this.today.set(t.today);
this.streak.set(t.streak);
}
} finally { this.loading.set(false); }
}
async markDone() {
const p = this.current(), d = this.today();
if (!p || !d) return;
this.busy.set(true);
try {
const res = await this.api.post<{ streak: number }>(`/plans/${p.id}/progress`, { day: d.day, done: true });
this.streak.set(res.streak);
this.toast.ok('Well done! Day marked as read.');
const t = await this.api.get<{ today: PlanDay | null; streak: number }>(`/plans/${p.id}/today`);
this.today.set(t.today);
const plans = await this.api.get<PlanItem[]>('/plans');
this.plans.set(plans);
this.current.set(plans.find((x) => x.id === p.id) ?? p);
} catch (err) { this.toast.bad(err instanceof Error ? err.message : 'Could not save'); } finally { this.busy.set(false); }
}
}

/* =================== Journal =================== */
interface JournalItem { id: string; date: string; title?: string; body: string; refs?: string[]; tags?: string[] }

@Component({
selector: 'app-journal',
standalone: true,
imports: [FormsModule, LoadingComponent, EmptyComponent],
template: `
    <div class="ph-top"><h1 class="sp">My journal</h1></div>
    <span class="pill gray" style="align-self:flex-start">Private. Only you can see this</span>
    <div class="card card-s col-s">
      <label class="lbl" for="j-new">New entry</label>
      <textarea class="ta" id="j-new" style="min-height:92px" placeholder="What is God saying to you today?" [(ngModel)]="body" name="body"></textarea>
      <div class="row" style="justify-content:space-between">
        <div class="row-s"><span class="pill">Private</span></div>
        <button class="btn btn-ink btn-sm" type="button" (click)="save()" [disabled]="busy() || !body.trim()">Save</button>
      </div>
    </div>
    @if (loading()) { <app-loading></app-loading> }
    @else if (items().length === 0) { <app-empty icon="edit" title="No entries yet" text="Write your first journal entry above."></app-empty> }
    @else {
      @for (j of items(); track j.id) {
        <div class="card card-s col-s">
          <div class="row" style="justify-content:space-between"><span class="b">{{ j.title || 'Journal entry' }}</span><span class="xs muted">{{ j.date }}</span></div>
          <p class="sm muted" style="margin:0;white-space:pre-wrap">{{ j.body }}</p>
          <div class="row-s"><button class="btn btn-ghost btn-sm" type="button" (click)="remove(j)">Delete</button></div>
        </div>
      }
    }`,
})
export class JournalPage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly items = signal<JournalItem[]>([]);
readonly loading = signal(true);
readonly busy = signal(false);
body = '';
async ngOnInit() { try { this.items.set(await this.api.get<JournalItem[]>('/me/journal')); } finally { this.loading.set(false); } }
async save() {
this.busy.set(true);
try {
const j = await this.api.post<JournalItem>('/me/journal', { body: this.body.trim() });
this.items.set([j, ...this.items()]);
this.body = '';
this.toast.ok('Saved');
} catch (err) { this.toast.bad(err instanceof Error ? err.message : 'Could not save'); } finally { this.busy.set(false); }
}
async remove(j: JournalItem) {
if (!confirm('Delete this journal entry? This cannot be undone.')) return;
await this.api.del(`/me/journal/${j.id}`);
this.items.set(this.items().filter((x) => x.id !== j.id));
this.toast.info('Entry deleted');
}
}
