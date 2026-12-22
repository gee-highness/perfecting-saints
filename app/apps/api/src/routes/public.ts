import { Router } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import {
  Settings, Event, Sermon, Series, Group, Page, MediaItem, Announcement, Visitor, PrayerRequest,
  Testimony, CareRequest, VolunteerApplication, InboxMessage, Rsvp, FunctionRequest,
} from '../models.js';
import {
  asyncHandler, ok, bad, notFound, zErr, audit, E164, normaliseCell, publicEvent,
} from '../lib/util.js';
import { verifyTurnstile, honeypotTripped } from '../lib/turnstile.js';
import { notifyRole } from '../lib/push.js';

const r = Router();

/* limits for public POSTs */
const publicFormLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'rate_limited', message: 'Too many messages. Please try again in a few minutes.' },
});
const rsvpLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false });

async function guardBot(req: { body: Record<string, unknown>; ip?: string }) {
  if (honeypotTripped(req.body)) throw bad('Something went wrong. Please try again.');
  const okTs = await verifyTurnstile(req.body?.['turnstileToken'], req.ip ?? '');
  if (!okTs) throw bad('Please complete the human check and try again.');
}

/* ---------------- settings & content ---------------- */
r.get('/settings', asyncHandler(async (_req, res) => {
  const s = (await Settings.findOne({ key: 'church' }).lean()) ?? {};
  const { _id, __v, key, ...rest } = s as Record<string, unknown>;
  ok(res, { ...rest, publicKey: process.env['VAPID_PUBLIC_KEY'] ?? '' });
}));

r.get('/events', asyncHandler(async (req, res) => {
  const now = new Date();
  const q: Record<string, unknown> = { published: true };
  if (req.query['past'] !== '1') q['end'] = { $gte: now };
  const events = await Event.find(q).sort({ start: 1 }).limit(60).lean();
  const ids = events.map((e) => e._id);
  const counts = await Rsvp.aggregate([
    { $match: { eventId: { $in: ids }, status: { $in: ['going', 'checkedIn'] } } },
    { $group: { _id: '$eventId', n: { $sum: '$partySize' } } },
  ]);
  const map = new Map<string, number>(counts.map((c) => [String(c._id), Number(c.n)]));
  ok(res, events.map((e) => publicEvent(e as never, map.get(String(e._id)) ?? 0)));
}));

r.get('/events/:slug', asyncHandler(async (req, res) => {
  const e = await Event.findOne({ slug: req.params['slug'], published: true }).lean();
  if (!e) throw notFound('Event not found');
  const n = await Rsvp.aggregate([
    { $match: { eventId: e._id, status: { $in: ['going', 'checkedIn'] } } },
    { $group: { _id: null, n: { $sum: '$partySize' } } },
  ]);
  ok(res, publicEvent(e as never, n[0]?.n ?? 0));
}));

r.get('/sermons', asyncHandler(async (req, res) => {
  const q: Record<string, unknown> = { published: true };
  if (req.query['series']) q['series'] = req.query['series'];
  const list = await Sermon.find(q).sort({ date: -1 }).limit(100).lean();
  ok(res, list.map((s) => ({ id: String(s._id), title: s.title, date: s.date, preacher: s.preacher, series: s.series, videoUrl: s.videoUrl, audioUrl: s.audioUrl, notesPdf: s.notesPdf, scriptures: s.scriptures, summary: s.summary })));
}));

r.get('/sermons/:id', asyncHandler(async (req, res) => {
  const s = await Sermon.findById(req.params['id']).lean();
  if (!s || !s.published) throw notFound('Sermon not found');
  ok(res, { id: String(s._id), title: s.title, date: s.date, preacher: s.preacher, series: s.series, videoUrl: s.videoUrl, audioUrl: s.audioUrl, notesPdf: s.notesPdf, scriptures: s.scriptures, summary: s.summary });
}));

r.get('/series', asyncHandler(async (_req, res) => ok(res, await Series.find().lean())));
r.get('/ministries', asyncHandler(async (_req, res) => ok(res, await Group.find({ type: 'ministry' }).lean())));
r.get('/groups', asyncHandler(async (_req, res) => ok(res, await Group.find({ open: true }).select('name type description day time place capacity').lean())));
r.get('/gallery', asyncHandler(async (_req, res) => ok(res, await MediaItem.find({ photoConsentOk: true }).sort({ _id: -1 }).limit(200).lean())));
r.get('/news', asyncHandler(async (_req, res) => ok(res, await Announcement.find({ sentAt: { $ne: null } }).sort({ sentAt: -1 }).limit(60).lean())));
r.get('/news/:slug', asyncHandler(async (req, res) => {
  const doc = await Announcement.findOne({ slug: req.params['slug'], sentAt: { $ne: null } }).lean();
  if (!doc) throw notFound('Announcement not found');
  ok(res, doc);
}));
r.get('/pages/:slug', asyncHandler(async (req, res) => {
  const p = await Page.findOne({ slug: req.params['slug'], published: true }).lean();
  if (!p) throw notFound('Page not found');
  ok(res, p);
}));
r.get('/pages', asyncHandler(async (_req, res) => ok(res, await Page.find({ published: true }).select('slug title').lean())));

r.get('/search', asyncHandler(async (req, res) => {
  const q = String(req.query['q'] ?? '').trim();
  if (q.length < 2) return ok(res, { query: q, events: [], sermons: [], pages: [], news: [] });
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const [events, sermons, pages, news] = await Promise.all([
    Event.find({ published: true, $or: [{ title: rx }, { description: rx }, { place: rx }] }).limit(10).lean(),
    Sermon.find({ published: true, $or: [{ title: rx }, { summary: rx }, { preacher: rx }] }).limit(10).lean(),
    Page.find({ published: true, $or: [{ title: rx }, { slug: rx }] }).limit(10).lean(),
    Announcement.find({ sentAt: { $ne: null }, $or: [{ title: rx }, { body: rx }] }).limit(10).lean(),
  ]);
  ok(res, {
    query: q,
    events: events.map((e) => ({ id: String(e._id), title: e.title, slug: e.slug, start: e.start, place: e.place })),
    sermons: sermons.map((s) => ({ id: String(s._id), title: s.title, date: s.date, preacher: s.preacher })),
    pages: pages.map((p) => ({ slug: p.slug, title: p.title })),
    news: news.map((n) => ({ id: String(n._id), title: n.title, slug: n.slug, sentAt: n.sentAt })),
  });
}));

/* ---------------- public forms ---------------- */
r.get('/testimonies', asyncHandler(async (_req, res) => {
  const docs = await Testimony.find({ status: 'published' }).sort({ _id: -1 }).limit(100).lean();
  ok(res, docs.map((t) => ({
    _id: String(t._id),
    title: t.title,
    body: t.body,
    anonymous: !!t.anonymous,
    name: t.anonymous || t.consent?.name === false ? undefined : t.name,
  })));
}));

r.post('/visit-request', publicFormLimiter, asyncHandler(async (req, res) => {
  await guardBot(req);
  const parsed = z.object({
    name: z.string().trim().min(2, 'Please tell us your name'),
    cell: z.string().min(9, 'Please enter a cell number'),
    email: z.string().email().optional().or(z.literal('')),
    area: z.string().optional(),
    source: z.string().optional(),
    note: z.string().optional(),
  }).safeParse(req.body);
  if (!parsed.success) throw zErr(parsed.error);
  const d = parsed.data;
  const cell = normaliseCell(d.cell);
  if (!E164.test(cell)) throw bad('Enter a valid cell number', { cell: 'Use a number like 082 000 0000' });
  const v = await Visitor.create({ name: d.name, cell, email: d.email || undefined, area: d.area, source: d.source ?? 'website' });
  await audit(req, 'public.visit', 'Visitor', String(v._id));
  await notifyRole('pastor', 'New visitor request', `${d.name} would like a visit.`, 'visitor', '/admin/visitors');
  await notifyRole('admin', 'New visitor request', `${d.name} would like a visit.`, 'visitor', '/admin/visitors');
  ok(res, { ok: true, message: 'Thank you. Someone from the welcome team will be in touch.' }, 201);
}));

r.post('/contact', publicFormLimiter, asyncHandler(async (req, res) => {
  await guardBot(req);
  const parsed = z.object({
    name: z.string().trim().min(2, 'Please tell us your name'),
    email: z.string().email('Please enter a valid email').optional().or(z.literal('')),
    phone: z.string().optional(),
    subject: z.string().trim().min(2, 'Please add a subject'),
    message: z.string().trim().min(5, 'Please write a message'),
  }).safeParse(req.body);
  if (!parsed.success) throw zErr(parsed.error);
  const d = parsed.data;
  const doc = await InboxMessage.create({ name: d.name, email: d.email, phone: d.phone, subject: d.subject, body: d.message });
  await notifyRole('secretary', 'New website message', `${d.name}: ${d.subject}`, 'inbox', '/admin/inbox');
  await notifyRole('admin', 'New website message', `${d.name}: ${d.subject}`, 'inbox', '/admin/inbox');
  ok(res, { ok: true, message: 'Thanks. We will get back to you soon.', id: String(doc._id) }, 201);
}));

r.post('/prayer', publicFormLimiter, asyncHandler(async (req, res) => {
  await guardBot(req);
  const parsed = z.object({
    name: z.string().trim().optional(),
    text: z.string().trim().min(5, 'Please write your prayer request'),
    topic: z.string().optional(),
    visibility: z.enum(['private', 'wall-named', 'wall-anon']).default('private'),
    anonymous: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) throw zErr(parsed.error);
  const d = parsed.data;
  const doc = await PrayerRequest.create({
    name: d.anonymous ? undefined : d.name, anonymous: d.anonymous ?? d.visibility === 'wall-anon',
    text: d.text, topic: d.topic ?? 'general', visibility: d.visibility, status: 'review',
  });
  await notifyRole('pastor', 'New prayer request', d.visibility === 'private' ? 'A private prayer request was submitted.' : 'A prayer request is waiting for review.', 'prayer', '/admin/prayer-mod');
  ok(res, { ok: true, message: 'Thank you. Our prayer team will pray for you.', id: String(doc._id) }, 201);
}));

r.post('/testimony', publicFormLimiter, asyncHandler(async (req, res) => {
  await guardBot(req);
  const parsed = z.object({
    name: z.string().trim().optional(),
    title: z.string().trim().min(2, 'Please give your testimony a title'),
    body: z.string().trim().min(10, 'Please tell us a bit more'),
    consent: z.object({ name: z.boolean().optional(), photo: z.boolean().optional() }).optional(),
    anonymous: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) throw zErr(parsed.error);
  const d = parsed.data;
  const doc = await Testimony.create({ name: d.name, anonymous: d.anonymous ?? false, title: d.title, body: d.body, consent: d.consent ?? { name: false, photo: false }, status: 'review' });
  await notifyRole('pastor', 'New testimony to review', d.title, 'testimony', '/admin/testimony-mod');
  ok(res, { ok: true, message: 'Praise God! Your testimony has been sent for review.', id: String(doc._id) }, 201);
}));

r.post('/care-request', publicFormLimiter, asyncHandler(async (req, res) => {
  await guardBot(req);
  const parsed = z.object({
    name: z.string().trim().min(2, 'Please tell us your name'),
    cell: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    type: z.string().optional(),
    message: z.string().trim().min(5, 'Please tell us how we can help'),
    contactVia: z.string().optional(),
    urgency: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  }).safeParse(req.body);
  if (!parsed.success) throw zErr(parsed.error);
  const d = parsed.data;
  const doc = await CareRequest.create({ guest: { name: d.name, cell: d.cell, email: d.email }, type: d.type ?? 'general', message: d.message, contactVia: d.contactVia ?? 'phone', urgency: d.urgency });
  await notifyRole('pastor', 'Care request', `${d.name} asked for care (${d.urgency}).`, 'care', '/admin/care-requests');
  await audit(req, 'public.care', 'CareRequest', String(doc._id));
  ok(res, { ok: true, message: 'Thank you. Our care team will contact you soon.', id: String(doc._id) }, 201);
}));

r.post('/volunteer', publicFormLimiter, asyncHandler(async (req, res) => {
  await guardBot(req);
  const parsed = z.object({
    name: z.string().trim().min(2, 'Please tell us your name'),
    cell: z.string().min(9, 'Please enter a cell number'),
    email: z.string().email().optional().or(z.literal('')),
    teams: z.array(z.string()).default([]),
    availability: z.string().optional(),
    experience: z.string().optional(),
    safetyAck: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) throw zErr(parsed.error);
  const d = parsed.data;
  const cell = normaliseCell(d.cell);
  const doc = await VolunteerApplication.create({ name: d.name, cell, email: d.email || undefined, teams: d.teams, availability: d.availability, experience: d.experience, safetyCheck: 'pending' });
  await notifyRole('admin', 'New volunteer application', `${d.name} wants to serve.`, 'volunteer', '/admin/volunteers');
  ok(res, { ok: true, message: 'Thank you for offering to serve! We will be in touch.', id: String(doc._id) }, 201);
}));

r.post('/rsvp', rsvpLimiter, asyncHandler(async (req, res) => {
  await guardBot(req);
  const parsed = z.object({
    eventSlug: z.string().optional(), eventId: z.string().optional(),
    name: z.string().trim().min(2, 'Please tell us your name'),
    cell: z.string().min(9, 'Please enter a cell number'),
    partySize: z.coerce.number().int().min(1).max(20).default(1),
  }).safeParse(req.body);
  if (!parsed.success) throw zErr(parsed.error);
  const d = parsed.data;
  const event = d.eventId ? await Event.findById(d.eventId) : await Event.findOne({ slug: d.eventSlug });
  if (!event || !event.published) throw notFound('Event not found');
  if (!event.rsvpOpen) throw bad('RSVPs are closed for this event');
  const cell = normaliseCell(d.cell);
  const existing = await Rsvp.findOne({ eventId: event._id, 'guest.cell': cell });
  const going = await Rsvp.aggregate([{ $match: { eventId: event._id, status: { $in: ['going', 'checkedIn'] } } }, { $group: { _id: null, n: { $sum: '$partySize' } } }]);
  const count = going[0]?.n ?? 0;
  const waiting = !!event.capacity && count + d.partySize > event.capacity;
  if (existing) { existing.partySize = d.partySize; existing.guest = { name: d.name, cell }; existing.status = waiting ? 'waiting' : 'going'; await existing.save(); }
  else await Rsvp.create({ eventId: event._id, guest: { name: d.name, cell }, partySize: d.partySize, status: waiting ? 'waiting' : 'going' });
  ok(res, { ok: true, status: waiting ? 'waiting' : 'going', message: waiting ? 'The event is full, so you are on the waiting list.' : 'You are on the list. See you there!' });
}));

r.post('/requests', publicFormLimiter, asyncHandler(async (req, res) => {
  await guardBot(req);
  const parsed = z.object({
    type: z.enum(['baptism', 'dedication', 'marriage', 'membership', 'funeral', 'other']).default('other'),
    name: z.string().trim().min(2, 'Please tell us your name'),
    cell: z.string().optional(), email: z.string().email().optional().or(z.literal('')), details: z.string().optional(),
  }).safeParse(req.body);
  if (!parsed.success) throw zErr(parsed.error);
  const d = parsed.data;
  const doc = await FunctionRequest.create({ type: d.type, name: d.name, cell: d.cell, email: d.email, details: d.details });
  await notifyRole('secretary', 'New life event request', `${d.name}: ${d.type}`, 'request', '/admin/data-requests');
  ok(res, { ok: true, message: 'Thank you. The church office will contact you.', id: String(doc._id) }, 201);
}));

export default r;
