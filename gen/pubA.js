const L = require('./lib');
const { ic, ph, pill, btn, av, pic, field, area, sel, chk, radio, consent, evrow, pub, hero, sec } = L;
const out = [];
const add = (file, title, group, active, body, w = 1280) => out.push({ file, title, group, page: 'public', w, kind: 'pub', body: pub(active, body) });

// ABOUT
add('About.dc.html', 'About', 'Start here', 'about', [
  hero('About us', 'A church built on Ephesians 4:12.', 'We exist to see believers equipped, matured and released into the work God has prepared for them.'),
  sec(`<div class="split"><div class="main col" style="gap: 20px"><h2 class="h2">Our story</h2><p>${ph('How the church began: year, place and the first people. The pastor supplies this.')}</p><p>${ph('A short paragraph on how the church has grown and what God has done.')}</p><p>${ph('Where the church meets today and who it serves.')}</p></div><div class="side">${pic('Photo of the church building or congregation', 'aspect-ratio: 4 / 3')}</div></div>`),
  sec(`<div class="row" style="justify-content: space-between; margin-bottom: 20px"><h2 class="h2">What we are about</h2>${pill('Draft wording, edit in the admin', 'gray')}</div><div class="g3">
<div class="card col-s"><span class="eyebrow">Mission</span><h3 class="h3">Perfect the saints</h3><p class="muted">Teach the Word and nurture the gifts of every believer so each one can serve.</p></div>
<div class="card col-s"><span class="eyebrow">Vision</span><h3 class="h3">A family sent out</h3><p class="muted">A multi-generational church that grows people in Christ and sends them into their homes, work and communities.</p></div>
<div class="card col-s"><span class="eyebrow">Values</span><h3 class="h3">Word, Spirit, family</h3><p class="muted">The Bible as our foundation, the Holy Spirit as our power, and one another as our calling.</p></div></div>`, 'sec sec-w'),
  sec(`<h2 class="h2" style="margin-bottom: 20px">What we believe</h2><div class="g2">${['The Bible', 'God', 'Salvation', 'The Holy Spirit', 'The Church', 'The return of Christ'].map((t) => `<div class="card col-s"><h3 class="h4">${t}</h3><p class="muted">${ph("Statement of faith for this point, from the pastor")}</p></div>`).join('')}</div>`),
  sec(`<div class="card-dark row" style="gap: 24px; justify-content: space-between"><div class="col-s" style="flex: 1 1 420px"><h2 class="h2">Meet the people who lead here</h2><p>Pastors, elders and ministry leaders.</p></div>${btn('Our leadership', 'Leadership.dc.html')}</div>`),
].join(''));

// LEADERSHIP
const leader = (r, big) => `<div class="card col" style="gap: 12px">${pic('Photo', `aspect-ratio: ${big ? '4 / 3' : '1 / 1'}`)}<div><h3 class="h4">${ph('Name')}</h3><p class="sm muted">${r}</p></div><p class="sm">${ph('Two-line biography')}</p></div>`;
add('Leadership.dc.html', 'Leadership', 'Start here', 'about', [
  hero('Leadership', 'Shepherds and servants.', 'The people who pray for, teach and care for this church family.'),
  sec(`<h2 class="h2" style="margin-bottom: 20px">Pastors</h2><div class="g3">${leader('Senior pastor', true)}${leader('Co-pastor', true)}${leader('Associate pastor', true)}</div>`),
  sec(`<h2 class="h2" style="margin-bottom: 20px">Elders and ministry leaders</h2><div class="g4">${['Elder', 'Elder', 'Elder', 'Youth leader', 'Women\'s ministry leader', 'Men\'s ministry leader', 'Worship leader', 'Children\'s ministry leader'].map((r) => leader(r)).join('')}</div>`, 'sec sec-w'),
  sec(`<div class="card row" style="gap: 24px; justify-content: space-between"><div><h3 class="h3">Need to speak to someone?</h3><p class="muted">Contact the church office or book a counselling slot.</p></div><div class="row-s">${btn('Contact the office', 'Contact.dc.html', 'ink')}${btn('Book counselling', 'Counselling.dc.html', 'ghost')}</div></div>`),
].join(''));

// MINISTRIES
const mins = [['Men\'s ministry', 'Fathers, sons and brothers growing together.', 'cal'], ['Women\'s ministry', 'Fellowship, prayer and teaching for women.', 'heart'], ['Youth', 'Teens and young adults finding their purpose.', 'star'], ['Children', 'Safe, joyful Sunday school and kids church.', 'users'], ['Choir and worship', 'Lead the church into God\'s presence.', 'mic'], ['Ushers and hospitality', 'Welcome every guest like family.', 'home'], ['Media and sound', 'Cameras, sound, livestream and the website.', 'play'], ['Intercessors', 'Stand in the gap in prayer.', 'heart'], ['Evangelism and outreach', 'Take the gospel into the community.', 'mega']];
add('Ministries.dc.html', 'Ministries', 'Start here', 'ministries', [
  hero('Ministries', 'Every believer has a part.', 'Find where you fit, grow in your gifts and serve with others.'),
  sec(`<div class="g3">${mins.map(([t, d, i]) => `<div class="card col" style="gap: 12px"><div class="row-s" style="gap: 12px">${ic(i, 28, '#2C3190')}<h3 class="h3">${t}</h3></div><p class="muted">${d}</p><hr class="hr"><div class="sm"><div><span class="b">Leader:</span> ${ph('Name')}</div><div><span class="b">Meets:</span> ${ph('Day and time')}</div></div><div class="row-s">${btn('Join this ministry', 'Volunteer.dc.html', 'ink', 'btn-sm')}${btn('Contact leader', 'Contact.dc.html', 'ghost', 'btn-sm')}</div></div>`).join('')}</div>`),
].join(''));

// EVENTS
const days = [];
for (let i = 0; i < 35; i++) { const d = new Date(Date.UTC(2026, 10, 30 + i)); days.push({ n: d.getUTCDate(), m: d.getUTCMonth(), dow: (d.getUTCDay() + 6) % 7 }); }
const evMap = { 6: 'Sunday Service', 13: 'Sunday Service', 20: 'Sunday Service', 27: 'Sunday Service', 3: 'Sunday Service' };
const calCell = (d, i) => {
  const mute = d.m !== 11; let ev = '';
  if (!mute) {
    if (d.dow === 6) ev += '<span class="evt">Sunday Service</span>';
    if (d.dow === 2) ev += '<span class="evt">Discipleship</span>';
    if (d.n === 25) ev += '<span class="evt f">Christmas Day</span>';
    if (d.n === 31) ev += '<span class="evt f">Watchnight</span>';
  }
  return `<div class="cd ${mute ? 'mute' : ''} ${!mute && d.n === 21 ? 'today' : ''}"><span class="b">${d.n}</span>${ev}</div>`;
};
add('Events.dc.html', 'Events', 'Worship and the Word', 'events', [
  hero('Events', 'What is coming up.', 'Services, conferences, camps and meetings. RSVP in a minute.'),
  sec(`<div class="split"><div class="main col" style="gap: 20px">
<div class="row" style="justify-content: space-between"><div class="seg"><a class="on" href="Events.dc.html">Calendar</a><a href="Events.dc.html">List</a></div><div class="seg"><a class="on" href="Events.dc.html">All</a><a href="Events.dc.html">Services</a><a href="Events.dc.html">Youth</a><a href="Events.dc.html">Conferences</a></div></div>
<div class="row" style="justify-content: space-between"><h2 class="h3">December 2026</h2><div class="row-s"><a class="btn btn-ghost btn-sm" href="Events.dc.html" aria-label="Previous month">${ic('back', 18)}</a><a class="btn btn-ghost btn-sm" href="Events.dc.html" aria-label="Next month">${ic('chev', 18)}</a></div></div>
<div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="dow">${d}</div>`).join('')}${days.map(calCell).join('')}</div>
<div class="row-s">${pill('Sample events', 'gray')}<span class="sm muted">Times show as placeholders until the church confirms them.</span></div>
</div><div class="side col" style="gap: 16px"><div class="card col" style="gap: 14px"><span class="pill flame" style="align-self: flex-start">Featured</span><h2 class="h3">Watchnight Service</h2><div class="sm muted">Thursday 31 December · ${ph('time')} · Main sanctuary</div><p class="sm">See the year out and the new year in, in prayer and worship.</p><hr class="hr"><h3 class="h4">RSVP</h3>${field('Full name', 'rsvp-name', 'text', 'Your name')}${field('Cell number', 'rsvp-cell', 'tel', '082 000 0000')}<div class="fgrid">${sel('Adults', 'rsvp-adults', ['1', '2', '3', '4', '5+'])}${sel('Children', 'rsvp-kids', ['0', '1', '2', '3', '4+'])}</div>${consent('rsvp-consent')}${btn('Confirm RSVP', '#', 'flame', 'btn-block')}<a class="btn btn-ghost btn-block" href="Events.dc.html">${ic('cal', 18)}Add to my phone calendar</a></div></div></div>`),
  sec(`<h2 class="h2" style="margin-bottom: 16px">Coming up</h2><div class="card" style="padding: 8px 24px">${evrow('27', 'Dec', 'Sunday Service', `${ph('time')} · Main sanctuary`)}${evrow('30', 'Dec', 'Discipleship Training', `${ph('time')} · Midweek`)}${evrow('31', 'Dec', 'Watchnight Service', `${ph('time')} · All welcome`, btn('RSVP', 'Events.dc.html', 'flame', 'btn-sm'))}${evrow('03', 'Jan', 'First Sunday of the Year', `${ph('time')} · Communion`)}</div>`, 'sec sec-w'),
].join(''));

// SERMONS
const sermon = (t, m, tag) => `<a href="Watch.dc.html" class="col-s" style="text-decoration: none; color: inherit">${pic(`${tag === 'Audio' ? 'Audio' : 'Video'} thumbnail`, 'aspect-ratio: 16 / 9; background: var(--ink); color: #fff')}<h3 class="h4">${t}</h3><p class="sm muted">${m}</p></a>`;
add('Sermons.dc.html', 'Sermons', 'Worship and the Word', 'sermons', [
  hero('Sermons', 'Hear the Word again.', 'Watch, listen or read the notes. Everything is free and works on low data.'),
  sec(`<div class="card row" style="gap: 16px"><div class="field" style="flex: 1 1 300px"><label class="lbl" for="sm-q">Search sermons</label><input class="in" id="sm-q" type="search" placeholder="Title, scripture or preacher"></div>${sel('Series', 'sm-series', ['All series', 'Perfected in love', 'The work of the ministry'])}${sel('Preacher', 'sm-pr', ['All preachers', 'Senior pastor', 'Guest speakers'])}${sel('Year', 'sm-yr', ['2026', '2025'])}</div>`, 'sec-s'),
  sec(`<div class="split"><div class="main col"><a href="Watch.dc.html" style="text-decoration: none; color: inherit" class="col-s">${pic('Featured sermon video', 'aspect-ratio: 16 / 9; background: var(--ink); color: #fff')}<span class="eyebrow">Latest · 20 Dec</span><h2 class="h2">Perfected in love</h2><p class="muted">${ph('Preacher')} · Series: ${ph('Series name')}</p></a></div><div class="side col"><h3 class="h3">Listen anywhere</h3><div class="card col" style="gap: 12px"><div class="li" style="padding-top: 0">${ic('mic', 22, '#2C3190')}<div class="sp"><div class="b">Podcast</div><div class="sm muted">Spotify, Apple Podcasts</div></div>${btn('Open', '#', 'ghost', 'btn-sm')}</div><div class="li">${ic('play', 22, '#2C3190')}<div class="sp"><div class="b">YouTube channel</div><div class="sm muted">${ph('Channel link')}</div></div>${btn('Open', '#', 'ghost', 'btn-sm')}</div><div class="li">${ic('wifi', 22, '#2C3190')}<div class="sp"><div class="b">Audio only</div><div class="sm muted">Uses much less data</div></div>${btn('On', '#', 'ink', 'btn-sm')}</div></div></div></div>`),
  sec(`<div class="row" style="justify-content: space-between; margin-bottom: 20px"><h2 class="h2">All sermons</h2>${pill('Sample titles', 'gray')}</div><div class="g3">${sermon('Walking in the Spirit', '20 Dec · Series: Perfected in love', 'Video')}${sermon('The work of the ministry', '13 Dec · Series: Perfected in love', 'Video')}${sermon('Built together', '6 Dec · Audio and notes', 'Audio')}${sermon('Gifts that serve', '29 Nov · Video and notes', 'Video')}${sermon('Grace that equips', '22 Nov · Video and notes', 'Video')}${sermon('Growing up in Christ', '15 Nov · Audio and notes', 'Audio')}</div><div class="row" style="justify-content: center; margin-top: 28px">${btn('Load more', '#', 'ghost')}</div>`, 'sec sec-w'),
].join(''));

// WATCH
add('Watch.dc.html', 'Watch sermon', 'Worship and the Word', 'sermons', [
  sec(`<div class="split" style="margin-top: 8px"><div class="main col" style="gap: 20px"><a href="Sermons.dc.html" class="sm" style="color: var(--indigo)">Back to sermons</a>${pic('Embedded video player (YouTube or Facebook)', 'aspect-ratio: 16 / 9; background: var(--ink); color: #fff')}<div class="row" style="justify-content: space-between"><div><h1 class="h2">Perfected in love</h1><p class="muted">20 December 2026 · ${ph('Preacher')} · Series: ${ph('Series name')}</p></div><div class="row-s">${btn(`${ic('share', 18)}Share on WhatsApp`, '#', 'flame', 'btn-sm')}${btn(`${ic('down', 18)}Notes (PDF)`, '#', 'ghost', 'btn-sm')}</div></div>
<div class="seg" style="align-self: flex-start"><a class="on" href="Watch.dc.html">Notes</a><a href="Watch.dc.html">Scriptures</a><a href="Watch.dc.html">Audio only</a></div>
<div class="card col" style="gap: 12px"><h3 class="h3">Sermon notes</h3><p>${ph('Outline and main points entered by the media team')}</p><ol class="col-s" style="margin: 0; padding-left: 20px"><li>${ph('Point one')}</li><li>${ph('Point two')}</li><li>${ph('Point three')}</li></ol><hr class="hr"><div class="field"><label class="lbl" for="w-note">My notes (saved in the app for members)</label><textarea class="ta" id="w-note" placeholder="Write what God is saying to you"></textarea></div></div></div>
<div class="side col" style="gap: 16px"><div class="card col-s"><h3 class="h4">Scriptures in this message</h3><div class="row-s"><a class="pill" href="Bible.dc.html">1 John 4:18</a><a class="pill" href="Bible.dc.html">Ephesians 4:12</a><a class="pill" href="Bible.dc.html">${ph('Reference')}</a></div></div><h3 class="h3">More in this series</h3>${[['The work of the ministry', '13 Dec'], ['Built together', '6 Dec'], ['Gifts that serve', '29 Nov']].map(([t, d]) => `<a class="li" href="Watch.dc.html" style="text-decoration: none; color: inherit">${pic('Video', 'width: 96px; height: 64px; padding: 0; background: var(--ink); color: #fff')}<div><div class="b">${t}</div><div class="sm muted">${d}</div></div></a>`).join('')}</div></div>`),
].join(''));

// LIVE
add('Live.dc.html', 'Live service', 'Worship and the Word', 'sermons', [
  sec(`<div class="split" style="margin-top: 8px"><div class="main col" style="gap: 16px"><div class="row-s" style="gap: 12px"><span class="pill bad" style="font-size: 14px">● LIVE NOW</span><h1 class="h2">Sunday Service</h1></div>${pic('Live stream player (YouTube or Facebook)', 'aspect-ratio: 16 / 9; background: var(--ink); color: #fff')}<div class="row" style="justify-content: space-between"><span class="muted">Streaming from ${ph('church name and location')}. Low data? Switch to audio only.</span><div class="row-s">${btn('Audio only', '#', 'ghost', 'btn-sm')}${btn(`${ic('share', 18)}Invite a friend`, '#', 'flame', 'btn-sm')}</div></div>
<div class="card col" style="gap: 12px"><h3 class="h3">Pray with us right now</h3><p class="muted">Send a request during the service. The prayer team sees it straight away.</p>${area('Your prayer request', 'live-req', 'Share what you would like us to pray about')}<div class="fgrid">${field('Name (optional)', 'live-name')}${chk('live-anon', 'Keep it anonymous')}</div>${btn('Send request', '#', 'ink', 'btn-sm')}</div></div>
<div class="side col" style="gap: 16px"><div class="card col-s"><span class="eyebrow">Between services</span><h3 class="h4">When we are not live</h3><p class="sm muted">This page shows a countdown and the last service replay.</p><div class="card card-s" style="background: var(--bg); text-align: center"><div class="h2">6 days 21 hours</div><div class="sm muted">until the next service</div></div></div><div class="card col-s"><h3 class="h4">Order of service</h3><ol style="margin: 0; padding-left: 20px" class="sm col-s"><li>Welcome and worship</li><li>Announcements</li><li>The Word</li><li>Altar call and prayer</li></ol></div></div></div>`),
].join(''));

// GALLERY
const ar = ['4 / 3', '3 / 4', '1 / 1', '16 / 9', '3 / 4', '4 / 3', '1 / 1', '4 / 3', '3 / 4', '16 / 9', '1 / 1', '4 / 3'];
add('Gallery.dc.html', 'Gallery', 'Worship and the Word', 'home', [
  hero('Gallery', 'Moments from church life.', 'Services, baptisms, youth camps and outreaches.'),
  sec(`<div class="row" style="justify-content: space-between; margin-bottom: 24px"><div class="seg"><a class="on" href="Gallery.dc.html">All</a><a href="Gallery.dc.html">Services</a><a href="Gallery.dc.html">Baptisms</a><a href="Gallery.dc.html">Youth</a><a href="Gallery.dc.html">Outreach</a><a href="Gallery.dc.html">Conferences</a></div>${pill('Photos added by the media team', 'gray')}</div><div style="columns: 4 220px; column-gap: 16px">${ar.map((a, i) => `<div style="break-inside: avoid; margin-bottom: 16px">${pic(`Photo ${i + 1}`, `aspect-ratio: ${a}`)}</div>`).join('')}</div><div class="row" style="justify-content: center; margin-top: 12px">${btn('Load more photos', '#', 'ghost')}</div>`),
].join(''));

module.exports = out;
