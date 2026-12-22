import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe, NgClass } from '@angular/common';
import { ApiService } from '../core/api.service';
import { IconComponent } from '../core/icons';
import { ToastService } from '../core/toast.service';
import { LoadingComponent, EmptyComponent } from '../ui/shared';
import { AdminHeadComponent, AdminFormComponent } from './admin-kit';

/* =================== Events admin =================== */
interface EventRow { _id: string; title: string; start: string; place?: string; category?: string; capacity?: number; published: boolean; rsvpOpen: boolean }

@Component({
selector: 'app-admin-events',
standalone: true,
imports: [RouterLink, FormsModule, LoadingComponent, EmptyComponent, AdminHeadComponent, IconComponent, AdminFormComponent, DatePipe, NgClass],
template: `
    <app-adm-head title="Manage events"><button class="btn btn-flame btn-sm" type="button" (click)="editing.set(editing() ? null : blank())"><app-icon name="plus" [size]="16"></app-icon>{{ editing() ? 'Close form' : 'New event' }}</button></app-adm-head>
    @if (editing(); as e) {
      <app-adm-form [submitLabel]="e._id ? 'Save event' : 'Create event'" [endpoint]="e._id ? '/admin/events/' + e._id : '/admin/events'" [method]="e._id ? 'PATCH' : 'POST'" [payload]="payload" [afterSave]="afterSave">
        <h3 class="h4">{{ e._id ? 'Edit event' : 'New event' }}</h3>
        <div class="fgrid">
          <div class="field"><label class="lbl" for="ae-title">Title</label><input class="in" id="ae-title" [(ngModel)]="e.title" name="title"></div>
          <div class="field"><label class="lbl" for="ae-start">Start</label><input class="in" id="ae-start" type="datetime-local" [(ngModel)]="e.start" name="start"></div>
          <div class="field"><label class="lbl" for="ae-end">End (optional)</label><input class="in" id="ae-end" type="datetime-local" [(ngModel)]="e.end" name="end"></div>
          <div class="field"><label class="lbl" for="ae-place">Place</label><input class="in" id="ae-place" [(ngModel)]="e.place" name="place"></div>
          <div class="field"><label class="lbl" for="ae-cat">Category</label><input class="in" id="ae-cat" [(ngModel)]="e.category" name="category" placeholder="service, youth, camp..."></div>
          <div class="field"><label class="lbl" for="ae-cap">Capacity (optional)</label><input class="in" id="ae-cap" type="number" min="0" [(ngModel)]="e.capacity" name="capacity"></div>
        </div>
        <div class="field"><label class="lbl" for="ae-desc">Description</label><textarea class="ta" id="ae-desc" [(ngModel)]="e.description" name="description"></textarea></div>
        <div class="row">
          <label class="chk" for="ae-pub"><input type="checkbox" id="ae-pub" [(ngModel)]="e.published" name="published"><span>Published on the website</span></label>
          <label class="chk" for="ae-rsvp"><input type="checkbox" id="ae-rsvp" [(ngModel)]="e.rsvpOpen" name="rsvpOpen"><span>RSVPs open</span></label>
        </div>
      </app-adm-form>
    }
    @if (loading()) { <app-loading></app-loading> } @else if (rows().length === 0) { <app-empty icon="cal" title="No events yet" text="Create your first event."></app-empty> } @else {
      <div class="card" style="padding:18px"><div class="tblwrap"><table class="tbl"><thead><tr><th>Title</th><th>Start</th><th>Place</th><th>Category</th><th>Capacity</th><th>Status</th><th></th></tr></thead><tbody>
        @for (r of rows(); track r._id) { <tr><td class="b">{{ r.title }}</td><td>{{ r.start | date:'d MMM yyyy, HH:mm' }}</td><td>{{ r.place || '-' }}</td><td>{{ r.category || '-' }}</td><td>{{ r.capacity || '-' }}</td><td><span class="pill" [class.ok]="r.published" [class.gray]="!r.published">{{ r.published ? 'Published' : 'Draft' }}</span></td><td><div class="row-s"><button class="btn btn-ghost btn-sm" type="button" (click)="edit(r)">Edit</button><a class="btn btn-ghost btn-sm" routerLink="/admin/event-detail" [queryParams]="{ id: r._id }">RSVPs</a><button class="btn btn-ghost btn-sm" type="button" (click)="remove(r)">Delete</button></div></td></tr> }
      </tbody></table></div></div>
    }`,
})
export class AdminEventsPage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly rows = signal<EventRow[]>([]);
readonly loading = signal(true);
readonly editing = signal<(EventRow & { end?: string; description?: string }) | null>(null);
blank = () => ({ _id: '', title: '', start: '', end: '', place: '', description: '', category: 'service', capacity: undefined as number | undefined, published: true, rsvpOpen: true });
payload = () => { const e = this.editing()!; return { title: e.title, start: new Date(e.start).toISOString(), end: e.end ? new Date(e.end).toISOString() : undefined, place: e.place, description: e.description, category: e.category, capacity: e.capacity ? Number(e.capacity) : undefined, published: e.published, rsvpOpen: e.rsvpOpen }; };
ngOnInit() { void this.load(); }
async load() { this.loading.set(true); try { const r = await this.api.get<{ items: EventRow[] }>('/admin/events'); this.rows.set(r.items); } finally { this.loading.set(false); } }
afterSave = () => { this.editing.set(null); void this.load(); };
edit(r: EventRow) { const d = new Date(r.start); const pad = (n: number) => String(n).padStart(2, '0'); this.editing.set({ ...r, start: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`, end: '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
async remove(r: EventRow) { if (!confirm(`Delete "${r.title}" and its RSVPs?`)) return; await this.api.del('/admin/events/' + r._id); this.toast.info('Event deleted'); await this.load(); }
}

@Component({
selector: 'app-event-detail',
standalone: true,
imports: [RouterLink, FormsModule, LoadingComponent, EmptyComponent, AdminHeadComponent, NgClass],
template: `
    <app-adm-head title="Event RSVPs" [sample]="false"><a class="btn btn-ghost btn-sm" routerLink="/admin/admin-events">Back to events</a></app-adm-head>
    @if (loading()) { <app-loading></app-loading> } @else if (items().length === 0) { <app-empty icon="users" title="No RSVPs yet" text="RSVPs will appear here."></app-empty> } @else {
      <div class="card" style="padding:18px"><div class="tblwrap"><table class="tbl"><thead><tr><th>Name</th><th>Cell</th><th>Party</th><th>Status</th><th>Move</th></tr></thead><tbody>
        @for (x of items(); track x.id) { <tr><td class="b">{{ x.name }}</td><td>{{ x.cell }}</td><td>{{ x.partySize }}</td><td><span class="pill" [class.ok]="x.status === 'going' || x.status === 'checkedIn'" [class.warn]="x.status === 'waiting'" [class.gray]="x.status === 'cancelled'">{{ x.status }}</span></td><td><div class="row-s"><button class="btn btn-ghost btn-sm" type="button" (click)="set(x, 'checkedIn')">Checked in</button><button class="btn btn-ghost btn-sm" type="button" (click)="set(x, 'going')">Going</button><button class="btn btn-ghost btn-sm" type="button" (click)="set(x, 'cancelled')">Cancel</button></div></td></tr> }
      </tbody></table></div></div>
    }`,
})
export class EventDetailPage implements OnInit {
private api = inject(ApiService);
private route = inject(ActivatedRoute);
readonly items = signal<{ id: string; name?: string; cell?: string; partySize: number; status: string }[]>([]);
readonly loading = signal(true);
async ngOnInit() { await this.load(); }
async load() { this.loading.set(true); try { this.items.set(await this.api.get(`/admin/events/${this.route.snapshot.queryParamMap.get('id')}/rsvps`)); } finally { this.loading.set(false); } }
async set(x: { id: string }, status: string) { await this.api.patch('/admin/rsvps/' + x.id, { status }); await this.load(); }
}

/* =================== Sermons admin =================== */
@Component({
selector: 'app-admin-sermons',
standalone: true,
imports: [FormsModule, LoadingComponent, EmptyComponent, AdminHeadComponent, AdminFormComponent, IconComponent, DatePipe],
template: `
    <app-adm-head title="Manage sermons"><button class="btn btn-flame btn-sm" type="button" (click)="showForm.set(!showForm())"><app-icon name="plus" [size]="16"></app-icon>New sermon</button></app-adm-head>
    @if (showForm()) {
      <app-adm-form submitLabel="Save sermon" endpoint="/admin/sermons" [payload]="payload" [afterSave]="afterSave">
        <div class="fgrid">
          <div class="field"><label class="lbl" for="as-title">Title</label><input class="in" id="as-title" [(ngModel)]="form.title" name="title"></div>
          <div class="field"><label class="lbl" for="as-date">Date</label><input class="in" id="as-date" type="date" [(ngModel)]="form.date" name="date"></div>
          <div class="field"><label class="lbl" for="as-preacher">Preacher</label><input class="in" id="as-preacher" [(ngModel)]="form.preacher" name="preacher"></div>
          <div class="field"><label class="lbl" for="as-series">Series</label><input class="in" id="as-series" [(ngModel)]="form.series" name="series"></div>
          <div class="field"><label class="lbl" for="as-video">Video URL</label><input class="in" id="as-video" [(ngModel)]="form.videoUrl" name="videoUrl" placeholder="YouTube or Facebook link"></div>
          <div class="field"><label class="lbl" for="as-audio">Audio URL</label><input class="in" id="as-audio" [(ngModel)]="form.audioUrl" name="audioUrl"></div>
          <div class="field"><label class="lbl" for="as-notes">Notes PDF URL</label><input class="in" id="as-notes" [(ngModel)]="form.notesPdf" name="notesPdf"></div>
          <div class="field"><label class="lbl" for="as-scrip">Scriptures (comma separated)</label><input class="in" id="as-scrip" [(ngModel)]="form.scriptures" name="scriptures" placeholder="PSA.23.1-6, JHN.10.11"></div>
        </div>
        <div class="field"><label class="lbl" for="as-sum">Summary</label><textarea class="ta" id="as-sum" [(ngModel)]="form.summary" name="summary"></textarea></div>
      </app-adm-form>
    }
    @if (loading()) { <app-loading></app-loading> } @else if (rows().length === 0) { <app-empty icon="play" title="No sermons yet" text="Add the first sermon."></app-empty> } @else {
      <div class="card" style="padding:18px"><div class="tblwrap"><table class="tbl"><thead><tr><th>Title</th><th>Date</th><th>Preacher</th><th>Series</th><th>Scriptures</th><th></th></tr></thead><tbody>
        @for (s of rows(); track s._id) { <tr><td class="b">{{ s.title }}</td><td>{{ s.date | date:'d MMM yyyy' }}</td><td>{{ s.preacher || '-' }}</td><td>{{ s.series || '-' }}</td><td>{{ s.scriptures?.join(', ') || '-' }}</td><td><button class="btn btn-ghost btn-sm" type="button" (click)="remove(s)">Delete</button></td></tr> }
      </tbody></table></div></div>
    }`,
})
export class AdminSermonsPage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly rows = signal<{ _id: string; title: string; date: string; preacher?: string; series?: string; scriptures?: string[] }[]>([]);
readonly loading = signal(true);
readonly showForm = signal(false);
form = { title: '', date: new Date().toISOString().slice(0, 10), preacher: '', series: '', videoUrl: '', audioUrl: '', notesPdf: '', scriptures: '', summary: '' };
payload = () => ({ ...this.form, scriptures: this.form.scriptures.split(',').map((s) => s.trim()).filter(Boolean), published: true });
ngOnInit() { void this.load(); }
async load() { this.loading.set(true); try { const r = await this.api.get<{ items: { _id: string; title: string; date: string; preacher?: string; series?: string; scriptures?: string[] }[] }>('/admin/sermons'); this.rows.set(r.items); } finally { this.loading.set(false); } }
afterSave = () => { this.showForm.set(false); this.form = { ...this.form, title: '', summary: '' }; this.toast.ok('Sermon saved'); void this.load(); };
async remove(s: { _id: string; title: string }) { if (!confirm(`Delete "${s.title}"?`)) return; await this.api.del('/admin/sermons/' + s._id); await this.load(); }
}

/* =================== Announcements =================== */
@Component({
selector: 'app-announce',
standalone: true,
imports: [FormsModule, LoadingComponent, EmptyComponent, AdminHeadComponent, AdminFormComponent, IconComponent, DatePipe, NgClass],
template: `
    <app-adm-head title="Announcements and push"><button class="btn btn-flame btn-sm" type="button" (click)="showForm.set(!showForm())"><app-icon name="mega" [size]="16"></app-icon>New announcement</button></app-adm-head>
    @if (showForm()) {
      <app-adm-form submitLabel="Save announcement" endpoint="/admin/announcements" [payload]="payload" [afterSave]="afterSave">
        <div class="fgrid">
          <div class="field"><label class="lbl" for="an-title">Title</label><input class="in" id="an-title" [(ngModel)]="form.title" name="title"></div>
          <div class="field"><label class="lbl" for="an-cat">Category</label><input class="in" id="an-cat" [(ngModel)]="form.category" name="category" placeholder="general, urgent, youth..."></div>
        </div>
        <div class="field"><label class="lbl" for="an-body">Message</label><textarea class="ta" id="an-body" [(ngModel)]="form.body" name="body"></textarea></div>
        <div class="row"><label class="chk" for="an-send"><input type="checkbox" id="an-send" [(ngModel)]="form.sendNow" name="sendNow"><span>Send push now</span></label><label class="chk" for="an-urg"><input type="checkbox" id="an-urg" [(ngModel)]="form.urgent" name="urgent"><span>Mark as urgent</span></label></div>
      </app-adm-form>
    }
    @if (loading()) { <app-loading></app-loading> } @else if (rows().length === 0) { <app-empty icon="mega" title="No announcements yet" text="Post the first notice."></app-empty> } @else {
      <div class="card" style="padding:18px"><div class="tblwrap"><table class="tbl"><thead><tr><th>Title</th><th>Category</th><th>Sent</th><th>Reached</th><th></th></tr></thead><tbody>
        @for (a of rows(); track a._id) { <tr><td class="b">{{ a.title }}</td><td><span class="pill" [class.flame]="a.urgent">{{ a.category || 'general' }}</span></td><td>{{ a.sentAt ? (a.sentAt | date:'d MMM, HH:mm') : 'Draft' }}</td><td>{{ a.stats?.sent || 0 }}</td><td><button class="btn btn-ghost btn-sm" type="button" (click)="remove(a)">Delete</button></td></tr> }
      </tbody></table></div></div>
    }`,
})
export class AnnouncePage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly rows = signal<{ _id: string; title: string; category?: string; urgent?: boolean; sentAt?: string; stats?: { sent?: number } }[]>([]);
readonly loading = signal(true);
readonly showForm = signal(false);
form = { title: '', body: '', category: 'general', sendNow: true, urgent: false };
payload = () => ({ ...this.form, channels: ['push'] });
ngOnInit() { void this.load(); }
async load() { this.loading.set(true); try { this.rows.set(await this.api.get('/admin/announcements')); } finally { this.loading.set(false); } }
afterSave = () => { this.showForm.set(false); this.form = { ...this.form, title: '', body: '' }; this.toast.ok('Announcement saved'); void this.load(); };
async remove(a: { _id: string; title: string }) { if (!confirm(`Delete "${a.title}"?`)) return; await this.api.del('/admin/announcements/' + a._id); await this.load(); }
}

/* =================== Compose (messages) =================== */
@Component({
selector: 'app-compose',
standalone: true,
imports: [FormsModule, LoadingComponent, AdminHeadComponent, IconComponent, NgClass],
template: `
    <app-adm-head title="Messages" [sample]="false"><span class="pill gray">Email, push and WhatsApp links</span></app-adm-head>
    <div class="split">
      <div class="main card col">
        <h3 class="h4">Write a message</h3>
        <div class="fgrid">
          <div class="field"><label class="lbl" for="co-subj">Subject</label><input class="in" id="co-subj" [(ngModel)]="form.subject" name="subject"></div>
          <div class="field"><label class="lbl" for="co-chan">Channel</label><select class="sel" id="co-chan" [(ngModel)]="form.channel" name="channel"><option value="email">Email</option><option value="push">Push notification</option><option value="whatsapp">WhatsApp share links</option></select></div>
          <div class="field"><label class="lbl" for="co-aud">Audience</label><select class="sel" id="co-aud" [(ngModel)]="form.audience" name="audience"><option value="all">All members</option><option value="members">Members only</option><option value="leaders">Leaders and staff</option><option value="visitors">New visitors</option></select></div>
          <div class="field"><label class="lbl" for="co-test">Send a test to (email)</label><input class="in" id="co-test" type="email" [(ngModel)]="form.testTo" name="testTo" placeholder="you@example.com"></div>
        </div>
        <div class="field"><label class="lbl" for="co-body">Message</label><textarea class="ta" id="co-body" [(ngModel)]="form.body" name="body"></textarea></div>
        <div class="row-s">
          <button class="btn btn-flame" type="button" (click)="send(true)" [disabled]="busy()">{{ busy() ? 'Sending...' : 'Send now' }}</button>
          <button class="btn btn-ghost" type="button" (click)="send(false)" [disabled]="busy()">Save draft</button>
        </div>
        @if (lastStats(); as s) { <div class="card-s" style="background:var(--okbg);color:var(--ok)">Sent: {{ s.sent }} · skipped (opted out): {{ s.skipped }} · failed: {{ s.failed }}</div> }
      </div>
      <aside class="side card col-s">
        <h3 class="h4">Recent messages</h3>
        @if (loading()) { <app-loading></app-loading> }
        @for (m of rows(); track m._id) { <div class="li" style="padding:8px 0"><span class="sp"><span class="b">{{ m.subject }}</span> <span class="sm muted">· {{ m.channel }}</span></span><span class="pill" [class.ok]="m.status === 'sent'">{{ m.status }}</span></div> }
        @if (!loading() && !rows().length) { <p class="sm muted">No messages yet.</p> }
        <p class="sm muted">Users who opted out are skipped. WhatsApp is only a wa.me share link; nothing is sent automatically.</p>
      </aside>
    </div>`,
})
export class ComposePage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly rows = signal<{ _id: string; subject: string; channel: string; status: string }[]>([]);
readonly loading = signal(true);
readonly busy = signal(false);
readonly lastStats = signal<{ sent: number; skipped: number; failed: number } | null>(null);
form = { subject: '', body: '', channel: 'email', audience: 'all', testTo: '' };
ngOnInit() { void this.load(); }
async load() { this.loading.set(true); try { this.rows.set(await this.api.get('/admin/messages')); } finally { this.loading.set(false); } }
async send(now: boolean) {
this.busy.set(true);
try {
const r = await this.api.post<{ stats?: { sent: number; skipped: number; failed: number }; status?: string }>('/admin/messages', { ...this.form, testTo: this.form.testTo || undefined, sendNow: now });
if (r.stats) this.lastStats.set(r.stats);
this.toast.ok(now ? 'Message sent' : 'Draft saved');
await this.load();
} catch (err) { this.toast.bad(err instanceof Error ? err.message : 'Could not send'); } finally { this.busy.set(false); }
}
}

/* =================== Inbox =================== */
@Component({
selector: 'app-inbox',
standalone: true,
imports: [FormsModule, LoadingComponent, EmptyComponent, AdminHeadComponent, DatePipe, NgClass],
template: `
    <app-adm-head title="Inbox"></app-adm-head>
    @if (loading()) { <app-loading></app-loading> } @else if (items().length === 0) { <app-empty icon="mail" title="Inbox is empty" text="Messages from the website appear here."></app-empty> } @else {
      <div class="col">
        @for (m of items(); track m._id) {
          <div class="card card-s col-s">
            <div class="row" style="justify-content:space-between"><span class="b">{{ m.subject }}</span><span class="pill" [class.warn]="m.status === 'new'" [class.ok]="m.status === 'replied'">{{ m.status }}</span></div>
            <span class="sm muted">{{ m.name }} · {{ m.email || m.phone }} · {{ m.createdAt | date:'d MMM, HH:mm' }}</span>
            <p class="sm">{{ m.body }}</p>
            @for (r of m.replies || []; track $index) { <div class="card-s" style="background:var(--infobg)"><span class="sm">{{ r.text }}</span></div> }
            @if (openId() === m._id) {
              <div class="row-s"><input class="in" [(ngModel)]="reply" name="reply" placeholder="Write a reply"><button class="btn btn-flame btn-sm" type="button" (click)="sendReply(m._id)">Send reply</button><button class="btn btn-ghost btn-sm" type="button" (click)="archive(m._id)">Archive</button></div>
            } @else { <div class="row-s"><button class="btn btn-ghost btn-sm" type="button" (click)="openId.set(m._id); reply = ''">Reply</button><button class="btn btn-ghost btn-sm" type="button" (click)="archive(m._id)">Archive</button></div> }
          </div>
        }
      </div>
    }`,
})
export class InboxPage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly items = signal<{ _id: string; name?: string; email?: string; phone?: string; subject?: string; body?: string; status: string; createdAt: string; replies?: { text: string }[] }[]>([]);
readonly loading = signal(true);
readonly openId = signal('');
reply = '';
ngOnInit() { void this.load(); }
async load() { this.loading.set(true); try { this.items.set(await this.api.get('/admin/inbox')); } finally { this.loading.set(false); } }
async sendReply(id: string) {
if (!this.reply.trim()) return;
try { await this.api.post(`/admin/inbox/${id}/reply`, { text: this.reply.trim() }); this.toast.ok('Reply sent'); this.openId.set(''); await this.load(); } catch (err) { this.toast.bad(err instanceof Error ? err.message : 'Could not send'); }
}
async archive(id: string) { await this.api.patch('/admin/inbox/' + id, { status: 'archived' }); await this.load(); }
}

/* =================== Media =================== */
@Component({
selector: 'app-media',
standalone: true,
imports: [FormsModule, LoadingComponent, EmptyComponent, AdminHeadComponent, AdminFormComponent],
template: `
    <app-adm-head title="Media library"></app-adm-head>
    <app-adm-form submitLabel="Add media" endpoint="/admin/media" [payload]="payload" [afterSave]="afterAdd">
      <h3 class="h4">Add a photo</h3>
      <div class="fgrid">
        <div class="field"><label class="lbl" for="me-title">Title</label><input class="in" id="me-title" [(ngModel)]="form.title" name="title"></div>
        <div class="field"><label class="lbl" for="me-album">Album</label><input class="in" id="me-album" [(ngModel)]="form.album" name="album" placeholder="general, services, youth"></div>
        <div class="field"><label class="lbl" for="me-url">Image URL</label><input class="in" id="me-url" [(ngModel)]="form.url" name="url"></div>
        <div class="field"><label class="lbl" for="me-thumb">Thumbnail URL (optional)</label><input class="in" id="me-thumb" [(ngModel)]="form.thumbUrl" name="thumbUrl"></div>
      </div>
      <label class="chk" for="me-consent"><input type="checkbox" id="me-consent" [(ngModel)]="form.photoConsentOk" name="photoConsentOk"><span>Everyone in the photo has given consent for it to be published</span></label>
    </app-adm-form>
    @if (loading()) { <app-loading></app-loading> } @else if (items().length === 0) { <app-empty icon="image" title="No media yet" text="Add a photo above."></app-empty> } @else {
      <div class="g4">@for (m of items(); track m._id) { <figure class="card" style="padding:0;overflow:hidden;margin:0"><img [src]="m.thumbUrl || m.url" [alt]="m.title || 'Church media'" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover;display:block"><figcaption class="row" style="padding:10px;justify-content:space-between"><span class="sm muted">{{ m.title }} · {{ m.album }}</span><button class="btn btn-ghost btn-sm" type="button" (click)="remove(m)">Delete</button></figcaption></figure> }</div>
    }`,
})
export class MediaPage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly items = signal<{ _id: string; url: string; thumbUrl?: string; title?: string; album?: string }[]>([]);
readonly loading = signal(true);
form = { album: 'general', url: '', thumbUrl: '', title: '', photoConsentOk: false };
payload = () => ({ ...this.form, thumbUrl: this.form.thumbUrl || undefined });
ngOnInit() { void this.load(); }
async load() { this.loading.set(true); try { this.items.set(await this.api.get('/admin/media')); } finally { this.loading.set(false); } }
afterAdd = () => { this.toast.ok('Media added'); this.form = { ...this.form, url: '', thumbUrl: '', title: '' }; void this.load(); };
async remove(m: { _id: string }) { if (!confirm('Delete this photo?')) return; await this.api.del('/admin/media/' + m._id); await this.load(); }
}

/* =================== Pages (CMS) =================== */
@Component({
selector: 'app-content',
standalone: true,
imports: [FormsModule, LoadingComponent, AdminHeadComponent],
template: `
    <app-adm-head title="Page editor"><span class="pill gray">Simple text pages</span></app-adm-head>
    <div class="split">
      <div class="main card col">
        <div class="fgrid">
          <div class="field"><label class="lbl" for="pg-slug">Page slug</label><input class="in" id="pg-slug" [(ngModel)]="form.slug" name="slug" placeholder="e.g. about"></div>
          <div class="field"><label class="lbl" for="pg-title">Title</label><input class="in" id="pg-title" [(ngModel)]="form.title" name="title"></div>
        </div>
        <div class="field"><label class="lbl" for="pg-h">Heading</label><input class="in" id="pg-h" [(ngModel)]="form.heading" name="heading"></div>
        <div class="field"><label class="lbl" for="pg-b">Body</label><textarea class="ta" style="min-height:200px" id="pg-b" [(ngModel)]="form.body" name="body"></textarea></div>
        <div class="row-s"><button class="btn btn-flame" type="button" (click)="save()" [disabled]="busy()">Save page</button></div>
      </div>
      <aside class="side card col-s">
        <h3 class="h4">Pages</h3>
        @if (loading()) { <app-loading></app-loading> }
        @for (p of pages(); track p._id) { <button class="li" type="button" (click)="open(p)" style="background:none;border:0;width:100%;text-align:left;cursor:pointer;padding:10px 0;border-bottom:1px solid var(--line)"><span class="sp"><span class="b">{{ p.title }}</span> <span class="sm muted">/{{ p.slug }}</span></span></button> }
      </aside>
    </div>`,
})
export class ContentPage implements OnInit {
private api = inject(ApiService);
private toast = inject(ToastService);
readonly pages = signal<{ _id: string; slug: string; title?: string; sections?: { data?: { heading?: string; body?: string } }[] }[]>([]);
readonly loading = signal(true);
readonly busy = signal(false);
form = { _id: '', slug: '', title: '', heading: '', body: '' };
ngOnInit() { void this.load(); }
async load() { this.loading.set(true); try { this.pages.set(await this.api.get('/admin/pages')); } finally { this.loading.set(false); } }
open(p: { _id: string; slug: string; title?: string; sections?: { data?: { heading?: string; body?: string } }[] }) { this.form = { _id: p._id, slug: p.slug, title: p.title ?? '', heading: p.sections?.[0]?.data?.heading ?? '', body: p.sections?.[0]?.data?.body ?? '' }; }
async save() {
this.busy.set(true);
try {
const body = { slug: this.form.slug, title: this.form.title, published: true, sections: [{ type: 'text', visible: true, data: { heading: this.form.heading, body: this.form.body } }] };
if (this.form._id) await this.api.patch('/admin/pages/' + this.form._id, body);
else await this.api.post('/admin/pages', body);
this.toast.ok('Page saved'); await this.load();
} catch (err) { this.toast.bad(err instanceof Error ? err.message : 'Could not save'); } finally { this.busy.set(false); }
}
}
