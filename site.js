{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
// The German page brings its own words (de/words.js, written by tools/german.py). {0} is the first value.
// A text may end in |where, for a place that needs another German word. English doesn't show that part.
const t = (text, ...values) => (window.words?.[text] ?? text.replace(/\|\w+$/, '')).replace(/\{(\d)\}/g, (_, i) => values[i]);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let paused = calm.matches;

/* ---------- the little app ---------- */
const MUM = t('Mum'); // the one name that differs in German
const people = {
  Mika: '#bbb2ff', Jo: '#ffcf74', Sam: '#ff98b3', Ava: '#3fae86', Ben: '#5b8def', Finn: '#e0643f',
  [MUM]: '#c05ac8', Leo: '#e8a33d', Nina: '#3fae86', You: '#8585ff', Dice: '#5b5be4',
};
// Each message is [who, text, reactions, replay, time, image].
const places = [
  { name: t('Night Owls'), color: '#6464d8', chans: [t('general'), t('clips'), t('patch-notes')], voice: ['Jo', 'Sam'], who: ['Mika', 'Jo', 'Sam'], log: [
    ['Mika', t('Camping this weekend?'), null, null, '18:42'],
    ['Jo', t('Found the perfect spot!'), { '🔥': 4, '❤️': 2 }, null, '18:43', 'camp.svg'],
    ['Sam', t('I’ll bring the marshmallows!'), null, null, '18:45'],
  ] },
  { name: t('Rowing club'), color: '#26899e', chans: [t('general'), t('trip-reports'), t('weather')], voice: [], who: ['Ava', 'Ben', 'Finn'], log: [
    ['Ben', t('Boat two is back in the water'), { '🚣': 4 }],
    ['Finn', t('And it floats?')],
    ['Ben', t('Mostly')],
    ['Ava', t('Low tide is at 06:40 on Saturday')],
    ['Finn', t('Who has the key for the small shed?')],
    ['Ben', t('It\'s on the hook. The new hook.'), { '👀': 2 }],
    ['Ava', t('We have a new hook?'), { '🎉': 3 }],
    ['Finn', t('Bringing biscuits to see the hook')],
  ] },
  { name: t('Family'), color: '#de775d', chans: [t('general'), t('photos'), t('recipes')], voice: [MUM], who: [MUM, 'Leo', 'Nina'], log: [
    ['Leo', t('found the old photos from the lake')],
    ['Nina', t('please not the one with the duck'), { '🦆': 2 }],
    ['Leo', t('especially the one with the duck')],
    [MUM, t('Dinner on Thursday, everyone?'), { '❤️': 2 }],
    ['Leo', t('yes!! can Nina bring the cake')],
    ['Nina', t('Nina can bring the cake'), { '🍰': 3 }],
    [MUM, t('Lovely. Bring a coat, the garden is cold')],
  ] },
];
// Each channel has its own history, draft and pending replies.
const conversations = [
  [
    [['Sam', t('the bridge lasted a whole four seconds')], ['Jo', t('three more than last time'), {'😂': 2}]],
    [['Mika', t('Fixed the bridge!')], ['Sam', t('please see the clips channel'), {'👀': 3}]],
  ],
  [
    [['Ava', t('Saw an otter past the bend today')], ['Ben', t('It overtook us.'), {'🦦': 3}]],
    [['Finn', t('Wind from the west tomorrow')], ['Ava', t('Let’s stay on the sheltered side.'), {'👍': 2}]],
  ],
  [
    [['Leo', t('I found the negatives!')], [MUM, t('That little camera still works.'), {'📷': 1}]],
    [['Nina', t('Does anyone remember the secret ingredient?')], [MUM, t('A little lemon zest.'), {'🍋': 2}]],
  ],
];
places.forEach((p, i) => {
  p.active = 0;
  p.rooms = [p.log, ...conversations[i]].map(lines => ({
    shown: lines.map(line => ({ line })), draft: '', unread: 0, pending: [],
  }));
});
const cmds = $('#cmds'), box = $('#msg');
let selected = -1;
let here = 0;
const lock = () => { const n = el('span'); n.innerHTML = '<svg aria-hidden="true"><use href="#lock"/></svg>'; return n.firstChild; };
// True while a part of the page is on screen and animations may run, so nothing works for nobody.
const watch = node => { let near = false; new IntersectionObserver(([e]) => near = e.isIntersecting).observe(node); return () => near && !paused && !document.hidden; };
const portraits = $$('#talkers .tile');
const face = (who, talk) => {
  const n = el('span', { className: 'av' + (talk ? ' talk' : ''), ariaHidden: 'true' });
  const tile = portraits[places[0].who.indexOf(who)];
  if (tile) {
    n.style.background = tile.style.getPropertyValue('--c');
    n.append($('svg', tile).cloneNode(true));
  } else if (who === 'You') n.append($('.me img').cloneNode());
  else {
    n.style.setProperty('--c', people[who]);
    n.textContent = t(who).slice(0, 2).toUpperCase();
  }
  return n;
};

function reaction(sym, n) {
  const b = el('button', { type: 'button' }); let on = false;
  const paint = () => { b.textContent = `${sym} ${n + on}`; b.setAttribute('aria-pressed', on); };
  b.onclick = () => { on = !on; paint(); }; paint(); return b;
}
function message([who, text, rx, again, time, image], fresh) {
  const name = el('b', { textContent: t(who) }, ...(who === 'Dice' ? [el('span', { className: 'tag', textContent: t('BOT') })] : []), el('small', { textContent: time || (fresh ? t('just now') : t('today')) })); name.style.setProperty('--c', people[who]);
  const row = el('div', { className: 'm' + (fresh ? ' in' : '') }, face(who), name, el('p', { textContent: text }));
  if (image) $('p', row).append(el('img', {
    src: new URL(image, $('.brand img').src).href, width: 350, height: 134,
    alt: t('A tent and a campfire by a mountain lake at sunset'),
  }));
  if (rx) row.append(el('div', { className: 'rx' }, ...Object.entries(rx).map(([s, n]) => reaction(s, n))));
  if (again) row.append(el('button', { type: 'button', className: 'again', textContent: t('Roll again'), onclick: again }));
  return row;
}
function markUnread() {
  const p = places[here];
  p.rooms.forEach((room, k) => {
    const count = room.unread ? t(', {0} new', room.unread) : '';
    const button = $('#chans').children[k];
    button.classList.toggle('unread', !!count);
    button.ariaLabel = p.chans[k] + count;
    $('#chan').options[k].textContent = '# ' + p.chans[k] + count;
  });
  rail();
}
function add(i, line, channel = 0) {
  const room = places[i].rooms[channel], item = { line, node: message(line, true) };
  room.shown.push(item);
  if (room.shown.length > 14) room.shown.shift();
  if (i === here && channel === places[i].active) {
    const list = $('#msgs'), follow = list.scrollHeight - list.scrollTop - list.clientHeight < 24;
    list.append(item.node);
    if (list.children.length > 14) list.firstChild.remove();
    if (follow || line[0] === 'You' || line[0] === 'Dice') list.scrollTop = list.scrollHeight;
  } else {
    room.unread++;
    markUnread();
  }
}
function typing(room) {
  if (room !== places[here].rooms[places[here].active]) return;
  const indicator = $('#typing');
  indicator.replaceChildren();
  if (room.pending.length) indicator.append(el('i'), el('i'), el('i'), t('{0} is typing', t(room.pending[0])));
}
function show(i, channel = places[i].active) {
  if (i !== here && joined) call(false);
  const previous = places[here];
  if (i !== here || previous.active !== channel) {
    previous.rooms[previous.active].draft = box.value;
    dismissCommands();
    box.value = places[i].rooms[channel].draft;
  }
  here = i;
  selectIsland(i);
  const p = places[i], room = p.rooms[channel];
  p.active = channel;
  room.unread = 0;
  $('#cname').textContent = p.name;
  $('#chan').replaceChildren(...p.chans.map((c, k) => new Option('# ' + c, k)));
  $('#chan').value = channel;
  const channels = p.chans.map((c, k) => {
    const button = el('button', {className: 'channel', type: 'button', textContent: '# ' + c});
    button.setAttribute('aria-pressed', k === channel);
    button.onclick = () => {
      show(i, k);
      $('#chans').children[k].focus({preventScroll: true});
    };
    return button;
  });
  const voice = el('button', { type: 'button', className: 'vc', textContent: t('Lounge'), onclick: () => call(!joined) });
  $('#chans').replaceChildren(...channels, el('div', {className: 'group', textContent: t('Voice channels')}), voice, ...[...p.voice, ...(joined ? ['You'] : [])].map((v, k) => el('small', {}, face(v, !k), t(v))));
  $('#msgs').replaceChildren(...room.shown.map(s => s.node ||= message(s.line)));
  $('#msgs').scrollTop = $('#msgs').scrollHeight;
  typing(room);
  markUnread();
}
$('#chan').onchange = e => show(here, e.target.selectedIndex);
// Joining the voice channel opens a small call window over the chat.
let joined = false, muted = false;
function call(on) {
  joined = on; muted = false; const p = places[here], room = $('#room'), crew = [...new Set([...p.voice, ...p.who])].slice(0, 2);
  $('#app').classList.toggle('incall', on); $('#join').textContent = on ? t('Leave voice') : t('Join voice'); room.hidden = !on;
  if (on) {
    const tiles = [...crew, 'You'].map(w => el('li', {}, face(w), t(w))); tiles[0].classList.add('talks');
    const mic = el('button', { type: 'button', textContent: t('Mute|button'), onclick: () => { muted = !muted; mic.setAttribute('aria-pressed', muted); mic.textContent = muted ? t('Unmute|button') : t('Mute|button'); tiles[2].classList.remove('talks'); } });
    const wave = el('button', { type: 'button', textContent: t('Wave 👋'), onclick: () => { tiles[2].append(burst('👋')); setTimeout(() => tiles[0].append(burst('👋')), 700); } });
    room.replaceChildren(el('p', {}, lock(), t('Call encrypted end to end')), el('ul', {}, ...tiles), el('div', {}, mic, wave, el('button', { type: 'button', textContent: t('Leave'), onclick: () => { call(false); $('#join').focus(); } })));
  }
  show(here);
}
function burst(sym) { const f = el('span', { className: 'fly', textContent: sym }); f.style.setProperty('--x', '10px'); f.style.setProperty('--r', '14deg'); setTimeout(() => f.remove(), 900); return f; }
$('#join').onclick = () => call(!joined);
const appSeen = watch($('#app'));
setInterval(() => { if (!joined || !appSeen()) return; const all = $$('#room li'), k = Math.random() * (muted ? 2 : 3) | 0; all.forEach((n, i) => n.classList.toggle('talks', i === k)); }, 1500);
function rail() {
  $$('#rail button').forEach((b, k) => {
    b.setAttribute('aria-pressed', k === here);
    const n = places[k].rooms.reduce((sum, room) => sum + room.unread, 0);
    b.classList.toggle('new', n > 0);
    b.dataset.n = n;
    b.ariaLabel = places[k].name + (n ? t(', {0} new', n) : '');
  });
}
// Static inline artwork. Only the labels and unread counts change.
const badges = [
  '<path fill="#fff1ba" d="M14 4a13 13 0 1 0 14 16A12 12 0 0 1 14 4"/><path fill="white" d="m22 3 1.6 5.4L29 10l-5.4 1.6L22 17l-1.6-5.4L15 10l5.4-1.6Z"/>',
  '<use href="#boat"/>',
  '<path fill="#fff3dd" d="M5 15 16 5l11 10v12H19v-8h-6v8H5Z"/><path d="M3 16 16 4l13 12" stroke="#fff3dd" stroke-width="3" fill="none" stroke-linecap="round"/>',
];
$('#rail').append(...places.map((p, i) => {
  const b = el('button', { type: 'button', onclick: () => show(i), title: p.name });
  b.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true">' + badges[i] + '</svg>';
  b.style.setProperty('--c', p.color);
  return b;
}));
// Both the orbit controls and the app rail change the same community. Only show()
// touches drafts, active channels and unread counts.
const hero = $('.hero'), orbit = $('#orbit');
const islands = $$('.land'), points = $$('.points i');
const invitations = [
  ['Mika', t('Camping this weekend?')],
  ['Ben', t('Boat two is back in the water')],
  ['Leo', t('found the old photos from the lake')],
];
function selectIsland(i) {
  if (hero.dataset.world === String(i)) return;
  hero.dataset.world = i;
  islands.forEach((image, k) => {
    image.classList.toggle('active', k === i);
    points[k].classList.toggle('active', k === i);
  });
  $('.destination-name').textContent = places[i].name;
  $('.demo-label span').textContent = places[i].name;
  $('.demo-label img').src = islands[i].src;
  const [sender, message] = invitations[i];
  $('.message-ping .faces').replaceChildren(face(sender));
  $('.message-ping b').textContent = sender;
  $('.message-ping .snippet span').textContent = message;
  const voice = places[i].voice;
  $('.call-ping .faces').replaceChildren(...voice.map(who => face(who)));
  $('.call-ping .snippet span').textContent = voice.length ? t('In voice') : t('Join voice');
  window.veyraAmbience?.select(i);
}
function changeIsland(step) {
  show((here + step + places.length) % places.length);
}
$('.previous').onclick = () => changeIsland(-1);
$('.next-world').onclick = () => changeIsland(1);
$('.destinations').addEventListener('keydown', e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  changeIsland(e.key === 'ArrowRight' ? 1 : -1);
});
let swipe;
orbit.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.pointerType === 'mouse' || e.target.closest('button')) return;
  swipe = {id:e.pointerId, x:e.clientX, y:e.clientY};
  orbit.setPointerCapture(e.pointerId);
});
orbit.addEventListener('pointercancel', () => { swipe = null; });
orbit.addEventListener('pointerup', e => {
  if (swipe?.id !== e.pointerId) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > Math.max(42, Math.abs(dy)*1.4)) changeIsland(dx < 0 ? 1 : -1);
});
show(0);

function tryDemo(mode) {
  if (mode === 'voice') {
    if (!joined) call(true);
    $('#room button').focus({preventScroll: true});
  } else {
    if (joined) call(false);
    if (mode === 'roll') roll(here, places[here].active);
    box.focus({preventScroll: true});
  }
  $('#app').scrollIntoView({block: 'center'});
}
$('#try').onclick = event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  tryDemo('chat');
};
for (const button of $$('[data-mode]')) button.onclick = () => {
  if (button.matches('.message-ping')) show(here, 0);
  tryDemo(button.dataset.mode);
};

const wait = ms => new Promise(r => setTimeout(r, ms));
const answers = [t('ha, welcome aboard'), t('good point'), t('writing that on the wall'), t('someone pin this'), t('agreed!')];
let said = 0;
const roll = (i, channel) => add(i, ['Dice', t('rolled {0} and {1}', 1 + (Math.random() * 6 | 0), 1 + (Math.random() * 6 | 0)), null, () => roll(i, channel)], channel);
const demos = { '/ticket': 1, '/guide': 2 };
const slash = {
  '/ticket': t('Try Ticket Desk'), '/guide': t('Find suggestions'),
  '/roll': t('Two dice, from a bot'), '/shrug': '¯\\_(ツ)_/¯',
  '/tableflip': '(╯°□°)╯︵ ┻━┻', '/unflip': '┬─┬ ノ( ゜-゜ノ)'
};
function dismissCommands() {
  selected = -1;
  cmds.hidden = true;
  box.setAttribute('aria-expanded', 'false');
  box.removeAttribute('aria-activedescendant');
}
function suggest() {
  dismissCommands();
  const hits = /^\/\S*$/.test(box.value) ? Object.keys(slash).filter(k => k.startsWith(box.value) && k !== box.value) : [];
  if (!hits.length) return;
  cmds.replaceChildren(...hits.map((k, i) => {
    const option = el('button', {type: 'button', id: 'cmd-' + i, tabIndex: -1},
      el('b', {textContent: k}), el('span', {textContent: slash[k]}));
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.onmousedown = e => e.preventDefault();
    option.onclick = () => {
      box.value = k;
      box.focus({preventScroll: true});
      $('#send').requestSubmit();
    };
    return option;
  }));
  cmds.hidden = false;
  cmds.scrollTop = 0;
  box.setAttribute('aria-expanded', 'true');
}
box.addEventListener('input', suggest);
box.addEventListener('focus', suggest);
box.addEventListener('keydown', e => {
  if (e.isComposing || cmds.hidden) return;
  if (e.key === 'Escape' || e.key === 'Tab') return dismissCommands();
  if (e.key === 'Enter' && selected >= 0) {
    e.preventDefault();
    cmds.children[selected].click();
    return;
  }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  const count = cmds.children.length;
  const forward = e.key === 'ArrowDown';
  selected = selected < 0 ? (forward ? 0 : count - 1) : (selected + (forward ? 1 : -1) + count) % count;
  [...cmds.children].forEach((option, i) => option.setAttribute('aria-selected', i === selected));
  const active = cmds.children[selected];
  box.setAttribute('aria-activedescendant', active.id);
  active.scrollIntoView({block: 'nearest', behavior: 'instant'});
});
document.addEventListener('pointerdown', e => {
  if (!cmds.hidden && e.target !== box && !cmds.contains(e.target)) dismissCommands();
});
$('#send').addEventListener('submit', async e => {
  e.preventDefault();
  let text = box.value.trim(); if (!text) return;
  const cmd = text.split(' ')[0], i = here, channel = places[i].active; box.value = ''; dismissCommands();
  if (Object.hasOwn(demos, cmd)) {
    const mode = $$('.demo-options button')[demos[cmd]];
    mode.click();
    mode.focus({preventScroll: true});
    $('.bot-demo').scrollIntoView({block: 'center'});
    return;
  }
  if (cmd === '/roll') return roll(i, channel);
  if (Object.hasOwn(slash, cmd)) text = `${text.slice(cmd.length).trim()} ${slash[cmd]}`.trim();
  add(i, ['You', text], channel);
  const room = places[i].rooms[channel], who = places[i].who[said % 3], answer = answers[said++ % answers.length];
  room.pending.push(who);
  typing(room);
  await wait(1500);
  room.pending.shift();
  typing(room);
  add(i, [who, answer], channel);
});

/* ---------- day and night ---------- */
$('#lamp').onclick = () => { const dark = document.documentElement.classList.toggle('night'); $('#lamp').setAttribute('aria-pressed', dark); };

/* ---------- the other language ---------- */
// The other page opens at the same place.
const otherPage = $('.tongue a').href;
$('.tongue').addEventListener('click', e => {
  const near = $$('header[id],section[id]').findLast(x => x.getBoundingClientRect().top < innerHeight / 2);
  if (e.target.href) e.target.href = near && near.id !== 'top' ? `${otherPage}#${near.id}` : otherPage;
});
// Somebody whose browser speaks German is offered the German page, until they scroll.
if (document.documentElement.lang === 'en' && /^de\b/.test(navigator.language) && !document.referrer.startsWith(location.origin)) {
  const offer = el('a', { className: 'offer', href: otherPage, lang: 'de', textContent: 'Auf Deutsch lesen' });
  $('.tongue').append(offer);
  addEventListener('scroll', () => { offer.hidden = true; }, { once: true, passive: true });
}

/* ---------- the menu shows where you are ---------- */
const nav = $('.bar'), toggle = $('#nav-toggle'), small = matchMedia('(max-width: 1050px)');
const topEdge = new IntersectionObserver(([e]) => nav.classList.toggle('scrolled', !e.isIntersecting));
topEdge.observe($('#horizon'));
function menu(open) {
  toggle.setAttribute('aria-expanded', open);
  nav.classList.toggle('expanded', open);
}
function resizeMenu() {
  toggle.hidden = !small.matches;
  menu(false);
}
resizeMenu();
small.addEventListener('change', resizeMenu);
toggle.onclick = () => menu(!nav.classList.contains('expanded'));
document.addEventListener('click', e => {
  if (nav.classList.contains('expanded') && !toggle.contains(e.target)) menu(false);
});
document.addEventListener('focusin', e => {
  if (nav.classList.contains('expanded') && !nav.contains(e.target)) menu(false);
});
nav.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('expanded')) {
    menu(false);
    toggle.focus();
  }
});
const links = $$('.bar li a');
const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-45% 0px -50%' });
$$('header[id],section[id],.shore').forEach(x => spy.observe(x));

/* ---------- islands you can switch off ---------- */
const isles = $$('#isles li'), cables = $$('.cables path');
isles.forEach((li, i) => $('button', li).addEventListener('click', () => {
  const off = li.classList.toggle('off'); cables[i].classList.toggle('off', off);
  $('button', li).textContent = off ? t('Switch on') : t('Switch off');
  const names = f => isles.filter(f).map(x => $('h3', x).textContent), down = names(x => x.classList.contains('off')), up = names(x => !x.classList.contains('off'));
  $('#say').textContent = !down.length ? t('All three are online.') : !up.length ? t('All three are off. The app waits and reconnects by itself.') : `${down.length > 1 ? t('{0} and {1} are offline.', ...down) : t('{0} is offline.', ...down)} ${up.length > 1 ? t('{0} and {1} keep working.', ...up) : t('{0} keeps working.', ...up)}`;
}));
isles.forEach(li => $('button', li).removeAttribute('aria-pressed'));
isles.forEach(li => $('button', li).setAttribute('aria-describedby', ($('h3', li).id = 'n' + isles.indexOf(li))));

/* ---------- put up your own ---------- */
{
  const setup = $('#setup'), plot = $('#plot'), sign = $('#sign');
  let step = 0, name = t('Night Swimmers'), way = 0, voice = true, files = false, helps = true;
  const bars = [0, 1, 2, 3].map(() => el('i')), names = [t('Name'), t('Access'), t('Extras'), t('Ready')].map(word => el('span', { textContent: word })), page = el('div', { className: 'page' });
  const back = el('button', { type: 'button', textContent: t('Back'), onclick: () => go(step - 1) }), next = el('button', { type: 'button', className: 'main', onclick: () => go(step === 3 ? 0 : step + 1) });
  const option = (type, on, title, text, pick) => { const i = el('input', { type, name: type === 'radio' ? 'way' : '', checked: on, onchange: () => { pick(i.checked); build(); } }); return el('label', { className: 'pickme' }, i, el('span', {}, el('b', { textContent: title }), text)); };
  const pages = [
    () => { const i = el('input', { type: 'text', maxLength: 18, value: name, id: 'yours', autocomplete: 'off', oninput: () => { name = i.value.trim() || t('Night Swimmers'); build(); } }); return [el('h4', {}, el('label', { htmlFor: 'yours', textContent: t('What\'s your community called?') })), i, el('p', { textContent: t('The server is one program for Windows or Linux. The setup page asks four short things.') })]; },
    () => [el('h4', { textContent: t('How do people get in?') }),
      option('radio', way === 0, t('Automatic'), t('It asks your router to open the way.'), () => way = 0),
      option('radio', way === 1, t('With a domain name'), t('It gets a free certificate by itself.'), () => way = 1),
      option('radio', way === 2, t('I\'ll set it up myself'), t('For a VPN, a tunnel or your home network.'), () => way = 2)],
    () => [el('h4', { textContent: t('Voice and storage') }), option('checkbox', voice, t('Voice channels'), t('On from the start.'), v => voice = v), option('checkbox', files, t('Keep my own files here'), t('Share from this computer, take access back later.'), v => files = v), option('checkbox', helps, t('Help other servers'), t('Pass on connections for servers without open ports. Others can then see your server\'s address.'), v => helps = v)],
    () => {
      const link = `veyra://join/chat.example.org/invite/${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'home'}`;
      const copy = el('button', { type: 'button', textContent: t('Copy'), onclick: async () => { try { await navigator.clipboard.writeText(link); copy.textContent = t('Copied'); } catch { copy.textContent = t('Select it'); } } });
      const state = (on, text) => el('li', { className: on ? 'ok' : '', textContent: text });
      return [el('h4', { textContent: t('{0} is online', name) }), el('p', { textContent: t('Example invite for this demo') }), el('div', { className: 'invite' }, el('code', { textContent: link }), copy),
        el('ul', { className: 'states' }, state(true, t('Server running')), state(voice, voice ? t('Voice channels ready') : t('Voice channels off')), state(files, files ? t('Your files stay on this computer') : t('Personal file storage off'))),
        el('p', { textContent: t('An encrypted backup can run every night, and the same file moves the server to another computer.') })];
    },
  ];
  function build() {
    sign.textContent = name;
    // The board is as wide as the name on it.
    const w = Math.max(96, sign.getComputedTextLength() + 34); $$('rect', plot).forEach((r, i) => { r.setAttribute('width', w - i * 8); r.setAttribute('x', i * 4 - w / 2); });
    const away = (s, v) => $$(s, plot).forEach(n => n.classList.toggle('away', v));
    away('.p-light', step < 1); away('.p-voice', step < 2 || !voice); away('.p-files', step < 2 || !files); away('.p-boats', step < 3); away('.p-lamps', step < 1); plot.classList.toggle('dark', step < 3);
  }
  function go(n) { step = n; [bars, names].forEach(l => l.forEach((b, i) => b.classList.toggle('full', i <= n))); page.replaceChildren(...pages[n]()); back.hidden = !n; next.textContent = [t('Next'), t('Next'), t('Start my server'), t('Build another')][n]; build(); }
  setup.replaceChildren($('h3', setup), el('div', { className: 'steps', ariaHidden: 'true' }, ...bars), el('div', { className: 'names', ariaHidden: 'true' }, ...names), page, el('div', { className: 'turn' }, back, next)); go(0);
}

/* ---------- what the server sees ---------- */
const noise = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
let timer;
$('#secret').addEventListener('input', e => {
  const text = e.target.value; $('#cipher').textContent = noise(24);
  clearTimeout(timer); timer = setTimeout(() => $('#plain').textContent = text || '…', 350);
});
$('#cipher').textContent = noise(24);
const postSeen = watch($('.post'));
setInterval(() => { if (postSeen()) $('#cipher').textContent = noise(24); }, 2400);

$('#r-seal').addEventListener('change', e => { const on = e.target.checked; $('#seal').classList.toggle('on', on); $('#sealed').lastChild.textContent = on ? t('End-to-end encrypted') : t('Not encrypted'); });

/* ---------- features ---------- */
const talkers = $$('#talkers .tile'), talkSeen = watch($('#talkers'));
setInterval(() => { if (!talkSeen()) return; const k = Math.random() * 3 | 0; talkers.forEach((tile, i) => tile.classList.toggle('on', i === k)); }, 1900);

// The six sounds are made here, on the first press. No audio files.
let ear;
function tone(type, notes, len, vol = .16) {
  const o = ear.createOscillator(), g = ear.createGain(), now = ear.currentTime; o.type = type;
  notes.forEach(([at, hz, slide]) => slide ? o.frequency.exponentialRampToValueAtTime(hz, now + at) : o.frequency.setValueAtTime(hz, now + at));
  g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(.0001, now + len); o.connect(g).connect(ear.destination); o.start(); o.stop(now + len);
}
function hiss(at, len, hz, vol = .2) {
  const b = ear.createBuffer(1, ear.sampleRate * len, ear.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ear.createBufferSource(), f = ear.createBiquadFilter(), g = ear.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = hz; g.gain.value = vol; s.connect(f).connect(g).connect(ear.destination); s.start(ear.currentTime + at);
}
const sounds = [
  ['🦆', t('Quack'), () => { tone('sawtooth', [[0, 420], [.09, 240, 1]], .14, .12); setTimeout(() => tone('sawtooth', [[0, 400], [.1, 210, 1]], .16, .12), 190); }],
  ['🚢', t('Horn'), () => { tone('sawtooth', [[0, 98]], 1.3, .1); tone('sawtooth', [[0, 123]], 1.3, .07); }],
  ['🥁', t('Ba-dum tss'), () => { tone('sine', [[0, 170], [.12, 60, 1]], .2, .4); setTimeout(() => tone('sine', [[0, 130], [.12, 50, 1]], .2, .4), 170); hiss(.42, .5, 7000, .35); }],
  ['🔔', t('Bell'), () => { tone('sine', [[0, 880]], 1.4, .14); tone('sine', [[0, 2217]], .8, .06); }],
  ['🐸', t('Boing'), () => tone('triangle', [[0, 140], [.12, 520, 1], [.3, 180, 1], [.45, 400, 1]], .55, .22)],
  ['👏', t('Applause'), () => { for (let i = 0; i < 26; i++) hiss(i * .045 + Math.random() * .04, .07, 1100 + Math.random() * 1600, .3); }],
];
$('#pads').append(...sounds.map(([sym, name, play]) => el('button', { type: 'button', onclick: () => {
  try { ear ||= new AudioContext(); ear.resume(); play(); } catch { /* no sound here, the picture still shows */ }
  $('.you .pop')?.remove(); const n = el('i', { className: 'pop', textContent: sym }); $('.you').append(n); $('.you').classList.add('on'); clearTimeout(ear?.off); const off = setTimeout(() => { n.remove(); $('.you').classList.remove('on'); }, 1500); if (ear) ear.off = off;
} }, el('span', { textContent: sym }), name)));

// A made-up voice with clicks and hum around it. The switch leaves only the voice.
const bars = $('#bars'), quiet = $('#r-noise'), barSeen = watch(bars); let beat = 0;
bars.append(...Array.from({ length: 34 }, () => el('i')));
function hear() {
  beat++;
  [...bars.children].forEach((b, i) => {
    const x = i + beat, voice = Math.max(0, Math.sin(x / 5.5)) ** 1.4 * (.45 + .5 * Math.abs(Math.sin(x * 1.7))), noise = quiet.checked ? 0 : .16 + .5 * Math.abs(Math.sin(x * 12.9898) * 43758.5453 % 1) * (x % 7 < 2 ? 1 : .5);
    b.style.transform = `scaleY(${Math.min(1, Math.max(.05, voice * .85 + noise)).toFixed(3)})`;
  });
}
hear(); quiet.addEventListener('change', hear); setInterval(() => { if (barSeen()) hear(); }, 150);

const screen = $('#screen'), glass = $('svg', screen), zoom = $('#zoom');
const look = () => { glass.style.transform = `scale(${zoom.value})`; $('#times').textContent = `${+(+zoom.value).toFixed(1)}×`; screen.style.cursor = zoom.value > 1 ? 'zoom-out' : 'zoom-in'; };
glass.style.transformOrigin = '29.45% 56.7%'; // the note on the lighthouse door
zoom.addEventListener('input', look);
const aim = e => { const r = screen.getBoundingClientRect(); glass.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; };
screen.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && zoom.value > 1) aim(e); });
screen.addEventListener('click', e => { const near = zoom.value > 1; if (!near) aim(e); zoom.value = near ? 1 : 4; look(); });

$('#keen').onclick = () => { const on = $('#ticket').classList.toggle('set'); $('#keen').setAttribute('aria-pressed', on); $('#keen').textContent = on ? t('You\'ll get a reminder') : t('I\'m interested'); $('#going').textContent = t('{0} people are interested', 4 + on); };

// Picking your own roles.
{
  const mine = el('div', { className: 'you' }, t('You')), pick = el('div', { className: 'pick' });
  [[t('Rowing'), '#5b5be4'], [t('Cooking'), '#d9566f'], [t('Photos'), '#b06a10'], [t('Quiz nights'), '#1f7a54']].forEach(([role, color], i) => {
    const pill = el('span', { textContent: role }); pill.style.setProperty('--c', color);
    const b = el('button', { type: 'button', textContent: role, onclick: () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); on ? mine.append(pill) : pill.remove(); } });
    b.setAttribute('aria-pressed', !i); if (!i) mine.append(pill); pick.append(b);
  });
  $('#self').append(el('b', { textContent: t('What are you here for?') }), pick, mine);
}

const bot = $('#bot');
const card = (cmd, color, title, ...kids) => { const c = el('div', { className: 'slip' }, el('b', { textContent: title }), ...kids); c.style.setProperty('--c', color); bot.replaceChildren(el('div', { className: 'who2', textContent: t('You used {0}', cmd) }), c); };
const act = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
const die = n => { const s = el('span'), at = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }[n]; s.innerHTML = `<svg viewBox="0 0 56 56" aria-hidden="true"><rect width="56" height="56" rx="13" fill="#fff"/>${at.map(k => `<circle cx="${14 + (k - 1) % 3 * 14}" cy="${14 + ((k - 1) / 3 | 0) * 14}" r="5" fill="#17174d"/>`).join('')}</svg>`; return s.firstChild; };
const tricks = {
  '/tide': () => { const w = el('span'); w.innerHTML = '<svg class="tide" viewBox="0 0 400 58" preserveAspectRatio="none" aria-hidden="true"><path d="M4 40C50 0 90 0 134 30S220 60 266 26 350 4 396 36"/></svg>'; card('/tide', '#8fb9ff', t('Tides on Saturday'), w.firstChild, el('span', { textContent: t('Low at 06:40, high at 12:55.') })); },
  '/roll': () => { const a = 1 + (Math.random() * 6 | 0), b = 1 + (Math.random() * 6 | 0); card('/roll', '#ffc04a', t('You rolled {0}', a + b), el('div', { className: 'dice' }, die(a), die(b)), el('div', { className: 'acts' }, act(t('Roll again'), () => tricks['/roll']()))); },
  '/crew': (yes = 3, no = 1, mine) => card('/crew', '#4cc596', t('Who rows on Saturday?'), el('span', { textContent: t('{0} in, {1} out', yes, no) + (mine ? t('. Thanks, noted.') : '') }), el('div', { className: 'acts' }, act(t('I\'m in'), () => tricks['/crew'](4, 1, 1), 'yes'), act(t('Not this time'), () => tricks['/crew'](3, 2, 1)))),
};

/* ---------- interactive bot examples, entirely local ---------- */
{
  const box = $('#bot-example'), modes = $$('.demo-options button');
  const line = text => el('p', {textContent: text});
  const label = text => el('span', {className: 'sample-label', textContent: text});
  const title = text => el('h3', {textContent: text, tabIndex: -1});
  const primary = (text, click) => act(text, click, 'main-action');
  const actions = (...items) => el('div', {className: 'sample-actions'}, ...items);
  const row = (name, text) => el('div', {className: 'reply'}, el('b', {textContent: name}), line(text));
  // When the control itself disappears, keep keyboard users inside the conversation.
  function showExample(...items) {
    const moveFocus = box.contains(document.activeElement);
    box.replaceChildren(...items);
    if (moveFocus) $('h3', box).focus({preventScroll: true});
  }
  function tickets(step = 0) {
    const subject = t('I can’t see the voice channel');
    const question = () => row(t('Mika · Member'), t('I just joined. Where do we meet for game night?'));
    const reply = () => row(t('Jo · Team'), t('Pick the Games role in the welcome guide. You’ll see the voice channel under Games.'));
    const next = text => primary(text, () => tickets(step + 1));
    const reset = () => act(t('Start over'), () => tickets());
    const states = [
      () => [label(t('# support · Public panel')), title(t('Need a hand?')),
        line(t('Open a ticket to talk to the team. Your question stays out of the channel.')),
        actions(next(t('Open ticket')))],
      () => [label(t('Member · Sample request')), title(subject), question(),
        actions(next(t('Send ticket')), reset())],
      () => [label(t('Team · Needs reply')), title(t('Ticket #12 · Unassigned')), question(),
        actions(next(t('Claim')), reset())],
      () => [label(t('Team · Assigned to Jo')), title(t('Reply to Mika')), reply(),
        actions(next(t('Send reply')), reset())],
      () => [label(t('Member · Private reply')), title(t('Jo answered ticket #12')), reply(),
        actions(next(t('Transcript')), reset())],
      () => [label(t('Ticket #12 · Transcript')), title(subject), question(), reply(),
        actions(next(t('Close ticket')), reset())],
      () => [label(t('Team · Closed')), title(t('Ticket #12 is closed')),
        line(t('The conversation stays in the desk database until the operator removes it or a retention period expires.')),
        actions(reset())]
    ];
    showExample(...states[step]());
  }
  function guide() {
    const topics = [
      [t('Polls'), t('Run /poll to ask a question.'), 'polls'],
      [t('Tickets'), t('Use /ticket to ask the support team for help.'), 'tickets'],
      [t('Members'), t('Choose Member commands from a member’s menu.'), 'members']
    ];
    const input = el('input', {type: 'search', id: 'guide-query', maxLength: 48, autocomplete: 'off', placeholder: t('Try “pol”')});
    const list = actions(), status = el('span', {className:'vh', role:'status'});
    const update = () => {
      const query = input.value.trim().toLowerCase();
      const matches = topics.filter(([name, , original]) => name.toLowerCase().includes(query) || original.includes(query));
      list.replaceChildren(...matches.map(([name, answer]) => act(name, () =>
        showExample(label(t('Only you · /guide')), title(name), line(answer), actions(primary(t('Search again'), guide))))));
      if (!matches.length) list.append(line(t('No matches. Try a shorter search.')));
      status.textContent = t('Suggestions found: {0}', matches.length);
    };
    input.oninput = update;
    input.onkeydown = e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('button', list)?.click(); }
    };
    update();
    showExample(label(t('Python example · /guide')), title(t('Find suggestions')),
      el('label', {htmlFor: input.id, textContent: t('Search for a help topic')}), input, status, list);
  }
  function directory(query = '') {
    const search = el('input', {type: 'search', id: 'bot-query', value: query,
      placeholder: t('Try “support”'), maxLength: 80, autocomplete: 'off'});
    const results = el('div', {className: 'listings'});
    const status = el('span', {className: 'vh'});
    status.setAttribute('role', 'status');
    const bots = [
      ['Ticket Desk', t('A support queue for your team'), 'ticket-icon', 1],
      ['Guide', t('Find help with chat commands'), 'guide-icon', 2],
    ];
    function filter() {
      const term = search.value.trim().toLowerCase();
      const matches = bots.filter(([name, desc]) => (name + ' ' + desc).toLowerCase().includes(term));
      status.textContent = matches.length ? t('Results: {0}', matches.length) : t('No matching bots. Try a shorter search.');
      status.className = matches.length ? 'vh' : '';
      results.replaceChildren(...matches.map(([name, desc, icon, mode]) => {
        const badge = el('span', {className: 'bot-mark ' + icon, textContent: mode === 1 ? '#' : '/'});
        badge.setAttribute('aria-hidden', 'true');
        const button = act('', () => review(name, mode, search.value), 'listing');
        button.append(badge, el('span', {}, el('b', {textContent: name}), el('small', {textContent: desc})));
        return button;
      }));
    }
    search.oninput = filter;
    search.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) $('button', results)?.click();
    };
    filter();
    showExample(label(t('Public directory · harbour.example')), title(t('Choose a bot to review')),
      el('label', {htmlFor: search.id, className: 'vh', textContent: t('Search bots by name or description')}),
      search, status, results);
  }
  function review(name, mode, query) {
    const permissions = [t('View channels')];
    if (mode === 1) permissions.push(t('Send messages'));
    const choices = permissions.map(text =>
      el('label', {className: 'grant'}, el('input', {type: 'checkbox'}), text));
    const note = line('');
    note.setAttribute('role', 'status');
    const add = primary(t('Add to Night Owls'), () => {
      showExample(label(t('Night Owls · Demo')), title(t('{0} is ready', name)),
        line(t('You can now try the bot. General message access is still off.')),
        actions(primary(mode === 1 ? t('Try Ticket Desk') : t('Find suggestions'), () => {
          modes[mode].click();
        }), act(t('Start over'), () => directory())));
    });
    const update = () => {
      const [view, send = true] = choices.map(c => $('input', c).checked);
      add.disabled = !view || !send;
      note.textContent = !view ? t('Select View channels to let the bot see the support channel.') :
        !send ? t('Select Send messages so the bot can reply.') :
        t('General message access stays off.');
      note.classList.toggle('ready', !add.disabled);
    };
    choices.forEach(c => c.onchange = update);
    update();
    showExample(label(t('Publisher · harbour.example')), title(t('Review access for {0}', name)), ...choices, note,
      actions(add, act(t('Back to results'), () => directory(query))));
  }
  const examples = [directory, tickets, guide];
  modes.forEach((button, index) => button.onclick = () => {
    modes.forEach(b => b.setAttribute('aria-pressed', b === button));
    examples[index]();
  });
  $('.demo-options').hidden = false;
  directory();
}

const mini = $('#mini');
function choices(box, list, label, pick) {
  box.append(...list.map((x, i) => {
    const b = el('button', { type: 'button' }); b.setAttribute('aria-pressed', !i); label(b, x);
    b.onclick = () => { $$('button', box).forEach(o => o.setAttribute('aria-pressed', o === b)); pick(x); }; return b;
  }));
}
choices($('#tricks'), Object.keys(tricks), (b, x) => b.textContent = x, x => tricks[x]()); tricks['/tide']();
const themes = { Dark: t('Dark'), Dusk: t('Dusk'), Midnight: t('Midnight'), Light: t('Light'), Dawn: t('Dawn') };
choices($('#themes'), Object.keys(themes), (b, x) => b.textContent = themes[x], x => mini.dataset.t = x.toLowerCase());
choices($('#accents'), [['Veyra', '#8585ff'], [t('Ocean'), '#4f9cf5'], [t('Mint'), '#3fbf8f'], [t('Amber'), '#e8a33d'], [t('Rose'), '#ec6a8c'], [t('Slate'), '#8a93a8'], [t('Violet'), '#b070f0'], [t('Teal'), '#2bbcc4'], [t('Crimson'), '#e5545f']],
  (b, x) => { b.ariaLabel = x[0]; b.style.setProperty('--c', x[1]); }, x => mini.style.setProperty('--a', x[1]));
$('#react').append(...[['🎉', 12], ['🦉', 8], ['🚣', 5], ['🍰', 21], ['🔥', 3], ['🐋', 14], ['🫡', 6], ['🧀', 9]].map(([s, n]) => {
  const count = el('small', { textContent: n }), b = el('button', { type: 'button', ariaLabel: t('React with {0}', s) }, s, count);
  b.setAttribute('aria-pressed', false);
  b.onclick = () => {
    const on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on); count.textContent = n + on;
    if (on && !paused) for (let k = 0; k < 5; k++) { const f = el('span', { className: 'fly', textContent: s }); f.style.setProperty('--x', `${k * 26 - 52}px`); f.style.setProperty('--r', `${k * 24 - 48}deg`); f.onanimationend = () => f.remove(); b.append(f); }
  };
  return b;
}));

/* ---------- the rule ---------- */
// Three of Veyra's rules, copied by hand. Each has a question, three facts and an answer.
const rules = [
  [t('Writing a message'), t('May Jonah write in #general?'), [t('Jonah may send messages here'), t('Jonah is timed out'), t('Jonah is an admin')], [true, false, false],
    (send, out, admin) => [admin || (send && !out), admin ? t('Admins have every permission, and a timeout doesn\'t apply to them.') : out ? t('Timed-out members can\'t write until the time is up.') : send ? t('Jonah has the permission and isn\'t timed out.') : t('Without the permission, the answer is no.')]],
  [t('Adding a bot'), t('May Jo add a bot that manages channels?'), [t('Jo may add bots here'), t('Jo may manage channels'), t('The bot also wants to be an admin')], [true, true, false],
    (add, manage, admin) => [add && manage && !admin, admin ? t('No bot can be an admin. Not even the owner can allow it.') : !add ? t('Jo needs the permission to add bots.') : !manage ? t('Jo can\'t give a bot something Jo doesn\'t have.') : t('Jo may add bots, and gives this one nothing extra.')]],
  [t('Playing a sound'), t('May Sam play the duck sound?'), [t('Sam may talk and use the soundboard'), t('A moderator muted Sam'), t('Sam played one a second ago')], [true, false, false],
    (talk, mute, soon) => [talk && !mute && !soon, !talk ? t('The soundboard needs both permissions.') : mute ? t('Muted is muted, ducks included.') : soon ? t('There have to be two seconds between sounds.') : t('Quack.')]],
];
let rule = rules[0];
const facts = ['#r-send', '#r-time', '#r-admin'].map(s => $(s));
function judge() {
  const [yes, why] = rule[4](...facts.map(f => f.checked));
  $('#verdict').classList.toggle('no', !yes);
  $('#verdict').replaceChildren(el('b', { textContent: yes ? t('Yes') : t('No') }), el('span', { textContent: why }));
}
choices($('#asks'), rules, (b, r) => b.textContent = r[0], r => { rule = r; $('#ask').textContent = r[1]; facts.forEach((f, i) => { f.checked = r[3][i]; f.parentNode.lastChild.textContent = r[2][i]; }); judge(); });
$('#rule').addEventListener('change', judge);
$('#rule').addEventListener('submit', e => e.preventDefault());

/* ---------- the voyage ---------- */
const route = $('#route'), ship = $('#ship'), plan = $('.plan'), done = $('.done');
let stops = [], total = 0, limit = 0, at = 0, goal = 0, moving = false, face2 = 1;
const place = n => { let x = 0, y = 0, e = n; while (e && e !== route) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; };
function chart() {
  const narrow = innerWidth <= 900;
  // An SVG has no offsetLeft, so the row and the card tell where each island lies.
  stops = $$('ol > li', route).map((li, i) => {
    const [x, y] = place(li), [cx] = place($('.card', li)), w = li.offsetWidth, mid = y + li.offsetHeight / 2;
    if (narrow) return [x + 36 + (i % 2 ? 10 : -10), mid + 34];
    return [i % 2 ? cx + $('.card', li).offsetWidth + 80 : cx - 80, mid + 66];
  });
  let d = `M${stops[0]}`;
  for (let i = 1; i < stops.length; i++) { const [a, b] = stops[i - 1], [x, y] = stops[i], h = (y - b) / 2; d += `C${a} ${b + h} ${x} ${y - h} ${x} ${y}`; }
  plan.setAttribute('d', d); done.setAttribute('d', d); total = plan.getTotalLength();
  limit = lengthAt(stops[$$('ol > li', route).indexOf($('#now'))][1]);
  route.classList.add('sail'); steer(); at = goal; draw();
}
function lengthAt(y) { let a = 0, b = total; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; plan.getPointAtLength(m).y < y ? a = m : b = m; } return a; }
function steer() { goal = Math.min(limit, lengthAt(innerHeight * .58 - route.getBoundingClientRect().top)); }
function draw() {
  const p = plan.getPointAtLength(at), q = plan.getPointAtLength(Math.min(total, at + 6)), size = ship.clientWidth;
  if (Math.abs(q.x - p.x) > .6) face2 = q.x > p.x ? 1 : -1;
  const rock = paused ? 0 : Math.sin(at / 34) * 5;
  ship.style.transform = `translate(${p.x - size / 2}px,${p.y - size * .86}px) rotate(${rock}deg) scaleX(${face2})`;
  done.style.strokeDasharray = `${at} ${total}`;
}
// The same speed on every screen, however many frames it draws.
let last = 0;
function sail(now) { const gone = Math.min(now - last, 200); last = now; at += (goal - at) * (paused ? 1 : 1 - .88 ** (Math.max(gone, 1) / 16.7)); draw(); if (Math.abs(goal - at) > .5) requestAnimationFrame(sail); else moving = false; }
addEventListener('scroll', () => { if (!total) return; steer(); if (!moving) { moving = true; requestAnimationFrame(sail); } }, { passive: true });
$('.early').addEventListener('toggle', chart);
const resized = new ResizeObserver(chart); resized.observe(route);

/* ---------- pause ---------- */
const audio = $('#ambience');
audio.hidden = !(window.veyraAmbience && (window.AudioContext || window.webkitAudioContext));
audio.onclick = async () => {
  const on = audio.getAttribute('aria-pressed') !== 'true';
  audio.setAttribute('aria-pressed', on);
  $('span:last-child', audio).textContent = on ? t('Sound on') : t('Sound off');
  if (!on) return window.veyraAmbience.stop();
  try { await window.veyraAmbience.start(); }
  catch {
    audio.setAttribute('aria-pressed', false);
    $('span:last-child', audio).textContent = t('Retry sound');
  }
};

const still = $('#still'), motion = $('#motion');
const setStill = v => { paused = v; document.documentElement.classList.toggle('still', v); still.setAttribute('aria-pressed', v); still.textContent = v ? t('Play animations') : t('Pause animations'); };
let manualPause = false;
function syncMotion() {
  motion.hidden = still.hidden = calm.matches;
  // Resuming a paused scene must not replay the entrance and hide the headline.
  if (calm.matches || manualPause) document.documentElement.classList.add('arrived');
  setStill(calm.matches || manualPause);
  motion.ariaLabel = motion.title = still.textContent;
}
motion.onclick = still.onclick = () => { manualPause = !manualPause; syncMotion(); };
calm.addEventListener('change', syncMotion);
syncMotion();
}
