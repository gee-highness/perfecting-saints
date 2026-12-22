const fs=require('fs');
const boards=[...require('./pubA'),...require('./pubB'),...require('./mem'),...require('./adm'),...require('./pub2'),...require('./mem2'),...require('./adm2'),...require('./states'),...require('./flows')];
const kebab=s=>s.replace(/\.dc\.html$/,'').replace(/([a-z0-9])([A-Z])/g,'$1-$2').toLowerCase();
const area={public:['','Public (no login)'],member:['/app','Member app (login)'],admin:['/admin','Admin (staff login)'],states:['','Shared states'],flows:['','Design reference only']};
let idx='';
for(const p of ['public','member','admin','states']){
  idx+=`\n### ${area[p][1]}\n\n| Design file | Title | Angular route | Component |\n|---|---|---|---|\n`;
  for(const b of boards.filter(b=>b.page===p)){const n=b.file.replace('.dc.html','');idx+=`| ${b.file} | ${b.title} | \`${area[p][0]}/${kebab(b.file)}\` | ${n}Component |\n`;}
}
idx=idx.replace('`/main`','`/`');
const spec=`# Perfecting Saints: Implementation Spec

Read this first. Every screen in project/*.dc.html is the visual truth. Match layout, copy, spacing and classes in assets/ui.css. Do not invent features. Anything marked [placeholder] stays configurable in Settings.

## 1. Stack and rules
- Angular (standalone components, signals, lazy routes), PWA via @angular/service-worker. No UI library: port assets/ui.css as global styles; icons are inline SVG from gen/lib.js (IC object).
- Express.js REST API under /api/v1, MongoDB Atlas (free tier) via Mongoose, JWT access (15 min) + refresh (30 days, httpOnly cookie, rotated), bcrypt (cost 12), helmet, express-rate-limit (login 5/min), zod validation on every body, CORS only to the site origin.
- Everything free: Web Push (web-push, VAPID), email via SMTP (nodemailer, any free SMTP), WhatsApp via wa.me share links only, video via YouTube/Facebook embeds, Bible text KJV/WEB bundled JSON. No payment code anywhere.
- POPIA: consent stored with timestamp, export and delete per person, audit log for sensitive reads.
- Accessibility: real buttons and links, 44px targets, labels on all inputs, visible focus, aria-live on toasts.
- Offline: service worker caches app shell, Bible, reading plan, member card QR; queue RSVPs and journal entries and sync later.
- Languages: i18n files for en first; keys ready for zu, ss, xh, st, af.

## 2. Roles (see FlowRoles board)
pastor, admin, secretary, treasurer, leader, media, member, visitor. Enforce in Angular route guards AND Express middleware \`requireRole(...)\`. Pastoral notes and care requests: pastor and assigned care team only; every read writes an AuditLog row.

## 3. Data models (Mongoose)
- User: name, cell (unique, E.164), email, passwordHash, role, status(visitor|new|member|leader|inactive), dob, gender, suburb, address, memberSince, baptismDate, ministries[], groupIds[], familyId, invitedBy, consent{privacyAt,directory,photos}, pushSubs[], notifyPrefs{events,announcements,devotional,birthdays}, language, twoFA{enabled,secret}, lastLoginAt.
- Family: members[{userId,relation}], children[{name,surname,dob,allergies,photoOk,classId,authorisedPickup}].
- Visitor: name, cell, email, area, source, stage(new|contacted|visited|joined), ownerId, contacts[{at,how,outcome,notes,by}], nextFollowUp, convertedUserId.
- Event: title, slug, start, end, place, description, category, image, capacity, rsvpOpen, reminder, published, series.
- Rsvp: eventId, userId|guest{name,cell}, partySize, status(going|maybe|waiting|cancelled|checkedIn).
- Sermon: title, date, preacher, series, videoUrl, audioUrl, notesPdf, scriptures[], summary, published, scheduledFor.
- Series: title, image. 
- Announcement: title, body, category, audience, channels[], sendAt, sentAt, stats{sent,opened}.
- Message: subject, body, channel(email|push|whatsapp), audience, templateId, sendAt, status.
- PrayerRequest: userId|anonymous, text, topic, visibility(private|wall-named|wall-anon), status(review|open|answered|hidden), prayedBy[], assignedTo.
- Testimony: userId|anonymous, title, body, consent{name,photo}, status(review|published|hidden).
- CareRequest: userId|guest, type, message, contactVia, urgency, assignedTo, appointmentAt, status(open|scheduled|closed), notes[].
- Group: name, leaderId, day, time, place, capacity, open, members[{userId,role,joinedAt}], requests[{userId,note,status}], meetings[{date,attended[]}].
- VolunteerApplication: userId, teams[], availability, experience, status, safetyCheck.
- Roster: team, date, userId, status(pending|confirmed|swap), swapWith.
- Attendance: serviceId/date, userId|visitor, type(adult|child|visitor), at, by.
- KidsCheckin: serviceDate, childRef, parentId, classId, code, checkedInAt, checkedOutAt, notes.
- KidsClass: name, ages, room, teachers[], ratio.
- FinanceRecord: date, type(income|expense), category, amount, description, by. Records only.
- InboxMessage: name, email, subject, body, status(new|replied|archived), repliesCount.
- MediaItem: album, url, thumbUrl, title, photoConsentOk, size.
- Page: slug, title, sections[{type,visible,data}].
- Settings: church{name,pastor,phone,whatsapp,email,address,logo,colours}, serviceTimes[], bankDetails, languages[], privacy{officer,retentionYears}.
- DataRequest: userId, type(export|delete|correct), receivedAt, dueAt, status.
- AuditLog: at, userId, action, targetType, targetId, ip.
- Notification: userId, type, title, body, link, readAt.
- ReadingPlan, PlanProgress(userId, planId, day, streak), JournalEntry(userId, date, title, body, refs, private).

## 4. API (all JSON; * = auth; roles in brackets)
Auth: POST /auth/register, /auth/login, /auth/refresh, /auth/logout, /auth/forgot, /auth/verify-code, /auth/reset, /auth/2fa/setup, /auth/2fa/verify.
Public: GET /public/{settings,events,events/:slug,sermons,sermons/:id,series,ministries,leaders,gallery,news,news/:slug,pages/:slug,search?q=}. POST /public/{visit-request,contact,prayer,rsvp,testimony,care-request,volunteer,requests}.
Member*: GET/PATCH /me; GET /me/{events,notifications,family,serving}; POST /me/children; POST /events/:id/rsvp; DELETE /events/:id/rsvp; GET /plans, /plans/:id/today; POST /plans/:id/progress; CRUD /me/journal; GET /prayer/wall; POST /prayer; POST /prayer/:id/pray; POST /testimonies; GET /groups; POST /groups/:id/join; GET/POST /threads; POST /kids/checkin; GET /me/card; POST /push/subscribe; POST /me/data-request; POST /care-request.
Admin* [roles]: CRUD /admin/{users,visitors,events,sermons,series,announcements,pages,media,rosters,groups,kids-classes,finance[treasurer,pastor],testimonies,prayer,care[pastor,care],volunteers,inbox}; GET /admin/{dashboard,reports,audit-log[pastor,admin],data-requests}; POST /admin/{messages,attendance,kids/checkin,kids/checkout,backup[pastor,admin]}; GET /admin/export/users.csv; PATCH /admin/settings.

## 5. Behaviour rules
- New register creates User(status=new) and sends welcome email/push. Visitor form creates Visitor(stage=new) and notifies welcome team.
- Prayer wall shows only approved items. Private requests visible to prayer team and pastors.
- RSVP over capacity goes to waiting list; promote manually or auto when someone cancels.
- Kids checkout needs the matching code; allergy notes print on label; ratio warning at class limit.
- Sending a Message skips users who opted out; log counts in stats.
- Delete request: remove User, notes, prayer requests, journal; keep anonymised attendance counts; write AuditLog.
- Backups: nightly mongodump (Atlas free tier may need a scheduled script) kept 30 days.
- Rate limit public POSTs; add honeypot field and optional free Cloudflare Turnstile.

## 6. Build order (do one phase at a time, commit after each)
1. Repo: apps/web (Angular) and apps/api (Express). Port ui.css, build layout shells (public header/footer, member phone shell with tabs, admin sidebar shell from gen/lib.js).
2. Auth, roles, guards, settings, seed script with the sample names in the designs.
3. Public pages and their forms, then admin content tools (events, sermons, news, pages, media).
4. Member app: home, events, RSVP, plan, Bible, journal, prayer, community, profile, card, notifications, push.
5. Care and operations: visitors, groups, attendance, kids, rosters, volunteers, care, inbox, birthdays, messages.
6. Reports, finance records, audit log, data requests, backups, setup wizard, states and dialogs.
7. PWA polish, offline, i18n, dark mode, performance, Lighthouse above 90, automated tests for auth, roles and kids checkout.

## 7. Definition of done per screen
Matches the board at 390 / 1280 / 1440 widths; all links in the board work; empty, loading, error and offline states exist (see States page); form validation messages match StateFormErrors; role guard applied; keyboard usable; no console errors.

## 8. Screen index (route and component names)
${idx}

## 9. Flows
See project/Flow*.dc.html, Sitemap.dc.html and FlowRoles.dc.html. Each flow lists the exact screens in order.
`;
fs.mkdirSync('/home/claude/church/docs',{recursive:true});
fs.writeFileSync('/home/claude/church/docs/IMPLEMENTATION_SPEC.md',spec);
console.log(spec.length);
