{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let paused = calm.matches;

/* ---------- the little app ---------- */
const people = {
  Mika: '#5b8def', Jo: '#ec6a8c', Sam: '#e8a33d', Ava: '#3fae86', Ben: '#5b8def', Finn: '#e0643f',
  Mum: '#c05ac8', Leo: '#e8a33d', Nina: '#3fae86', You: '#8585ff',
};
// Each script line is [who, text, reactions].
const places = [
  { id: 'NO', name: 'Night Owls', color: '#6464d8', chans: ['general', 'clips', 'patch-notes'], voice: ['Jo', 'Sam'], who: ['Mika', 'Jo', 'Sam'], log: [
    ['Sam', 'who had the clip of the bridge falling down'],
    ['Jo', 'which time', { '😂': 4 }],
    ['Mika', 'all of them, please'],
    ['Jo', 'server is back up, I moved it to the PC in the hallway'],
    ['Sam', 'so if your mum vacuums we all lose'],
    ['Mika', 'raid at nine?', { '👍': 2 }],
    ['Jo', "I'm in, hop into voice", { '🔥': 1 }],
    ['Sam', 'let me find my headset first'],
    ['Mika', 'found it on your head again?', { '😂': 3 }],
  ] },
  { id: 'RC', name: 'Rowing club', color: '#d97a26', chans: ['general', 'trip-reports', 'weather'], voice: [], who: ['Ava', 'Ben', 'Finn'], log: [
    ['Ben', 'Boat two is back in the water', { '🚣': 4 }],
    ['Finn', 'And it floats?'],
    ['Ben', 'Mostly'],
    ['Ava', 'Low tide is at 06:40 on Saturday'],
    ['Finn', 'Who has the key for the small shed?'],
    ['Ben', "It's on the hook. The new hook.", { '👀': 2 }],
    ['Ava', 'We have a new hook?', { '🎉': 3 }],
    ['Finn', 'Bringing biscuits to see the hook'],
  ] },
  { id: 'FA', name: 'Family', color: '#c05a86', chans: ['general', 'photos', 'recipes'], voice: ['Mum'], who: ['Mum', 'Leo', 'Nina'], log: [
    ['Leo', 'found the old photos from the lake'],
    ['Nina', 'please not the one with the duck', { '🦆': 2 }],
    ['Leo', 'especially the one with the duck'],
    ['Mum', 'Dinner on Thursday, everyone?', { '❤️': 2 }],
    ['Leo', 'yes!! can Nina bring the cake'],
    ['Nina', 'Nina can bring the cake', { '🍰': 3 }],
    ['Mum', 'Lovely. Bring a coat, the garden is cold'],
  ] },
];
places.forEach(p => { p.at = 5; p.mine = []; p.shown = p.log.slice(0, 5).map(x => ({ line: x })); });
let here = 0;
const face = (who, talk) => { const n = el('span', { className: 'av' + (talk ? ' talk' : ''), textContent: who.slice(0, 2).toUpperCase() }); n.style.setProperty('--c', people[who]); n.ariaHidden = 'true'; return n; };

function reaction(sym, n) {
  const b = el('button', { type: 'button' }); let on = false;
  const paint = () => { b.textContent = `${sym} ${n + on}`; b.setAttribute('aria-pressed', on); };
  b.onclick = () => { on = !on; paint(); }; paint(); return b;
}
function message([who, text, rx], fresh) {
  const name = el('b', { textContent: who }, el('small', { textContent: fresh ? 'just now' : 'today' })); name.style.setProperty('--c', people[who]);
  const row = el('div', { className: 'm' + (fresh ? ' in' : '') }, face(who), name, el('p', { textContent: text }));
  if (rx) row.append(el('div', { className: 'rx' }, ...Object.entries(rx).map(([s, n]) => reaction(s, n))));
  return row;
}
function add(i, line) {
  const p = places[i], item = { line, node: message(line, true) };
  p.shown.push(item); if (p.shown.length > 14) p.shown.shift();
  if (i === here) $('#msgs').append(item.node);
  while ($('#msgs').children.length > 14) $('#msgs').firstChild.remove();
}
function show(i) {
  here = i; const p = places[i]; p.unread = 0;
  $('#cname').textContent = p.name;
  $('#chans').replaceChildren(...p.chans.map((c, k) => el('span', { className: k ? '' : 'on', textContent: '# ' + c })), el('span', { textContent: 'Voice' }), ...p.voice.map((v, k) => el('small', {}, face(v, !k), v)));
  $('#members').replaceChildren('Online', ...p.who.map(w => el('div', {}, face(w), w)));
  $('#msgs').replaceChildren(...p.shown.map(s => s.node ||= message(s.line)));
  $('#typing').replaceChildren(); rail();
}
function rail() {
  $$('#rail button').forEach((b, k) => { b.setAttribute('aria-pressed', k === here); const n = places[k].unread || 0; b.classList.toggle('new', n > 0); b.dataset.n = n; b.ariaLabel = places[k].name + (n ? `, ${n} new` : ''); });
}
$('#rail').append(...places.map((p, i) => { const b = el('button', { type: 'button', textContent: p.id, onclick: () => show(i) }); b.style.setProperty('--c', p.color); return b; }));
show(0);

const wait = ms => new Promise(r => setTimeout(r, ms));
let onScreen = true;
const seen = new IntersectionObserver(([e]) => onScreen = e.isIntersecting); seen.observe($('#app'));
async function live() {
  for (let turn = 0; ; turn++) {
    await wait(1700);
    while (paused || !onScreen || document.hidden) await wait(400);
    // Every fourth line arrives somewhere else, so the other communities show new messages.
    const i = turn % 4 === 3 ? (here + 1 + (turn >> 2) % 2) % 3 : here, p = places[i];
    if (p.at >= p.log.length) { if (places.every(q => q.at >= q.log.length)) return; continue; }
    const line = p.log[p.at++];
    if (i === here) {
      $('#typing').replaceChildren(el('i'), el('i'), el('i'), `${line[0]} is typing`);
      await wait(1300); if (i === here) $('#typing').replaceChildren();
    }
    add(i, line);
    if (i !== here) { p.unread = (p.unread || 0) + 1; rail(); }
  }
}
if (paused) { places[0].shown = places[0].log.map(line => ({ line })); places[0].at = 99; show(0); }
live();

const answers = ['ha, welcome aboard', 'good point', 'writing that on the wall', 'someone pin this', 'agreed!'];
let said = 0;
$('#send').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('#msg'); let text = box.value.trim(); if (!text) return;
  const slash = { '/shrug': '¯\\_(ツ)_/¯', '/tableflip': '(╯°□°)╯︵ ┻━┻', '/unflip': '┬─┬ ノ( ゜-゜ノ)' }, cmd = text.split(' ')[0];
  if (slash[cmd]) text = `${text.slice(cmd.length).trim()} ${slash[cmd]}`.trim();
  box.value = ''; const i = here; add(i, ['You', text]);
  await wait(1500); add(i, [places[i].who[said % 3], answers[said++ % answers.length]]);
});

/* ---------- islands you can switch off ---------- */
const isles = $$('#isles li'), cables = $$('.cables path');
isles.forEach((li, i) => $('button', li).addEventListener('click', () => {
  const off = li.classList.toggle('off'); cables[i].classList.toggle('off', off);
  $('button', li).textContent = off ? 'Switch on' : 'Switch off';
  const names = f => isles.filter(f).map(x => $('h3', x).textContent), down = names(x => x.classList.contains('off')), up = names(x => !x.classList.contains('off'));
  $('#say').textContent = !down.length ? 'All three are online.' : !up.length ? 'All three are off. The app waits and reconnects by itself.' : `${down.join(' and ')} ${down.length > 1 ? 'are' : 'is'} offline. ${up.join(' and ')} ${up.length > 1 ? 'keep' : 'keeps'} working.`;
}));
isles.forEach(li => $('button', li).removeAttribute('aria-pressed'));
isles.forEach(li => $('button', li).setAttribute('aria-describedby', ($('h3', li).id = 'n' + isles.indexOf(li))));

/* ---------- what the server sees ---------- */
const noise = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
let timer;
$('#secret').addEventListener('input', e => {
  const text = e.target.value; $('#cipher').textContent = noise(24);
  clearTimeout(timer); timer = setTimeout(() => $('#plain').textContent = text || '…', 350);
});
$('#cipher').textContent = noise(24);
setInterval(() => { if (!paused && !document.hidden) $('#cipher').textContent = noise(24); }, 2400);

/* ---------- features ---------- */
const mini = $('#mini');
function choices(box, list, label, pick) {
  box.append(...list.map((x, i) => {
    const b = el('button', { type: 'button' }); b.setAttribute('aria-pressed', !i); label(b, x);
    b.onclick = () => { $$('button', box).forEach(o => o.setAttribute('aria-pressed', o === b)); pick(x); }; return b;
  }));
}
choices($('#themes'), ['Dark', 'Light', 'Midnight'], (b, x) => b.textContent = x, x => mini.dataset.t = x.toLowerCase());
choices($('#accents'), [['Veyra', '#8585ff'], ['Ocean', '#4f9cf5'], ['Mint', '#3fbf8f'], ['Amber', '#e8a33d'], ['Rose', '#ec6a8c'], ['Slate', '#8a93a8']],
  (b, x) => { b.ariaLabel = x[0]; b.style.setProperty('--c', x[1]); }, x => mini.style.setProperty('--a', x[1]));
$('#react').append(...[['🎉', 12], ['🦉', 8], ['🚣', 5], ['🍰', 21], ['🔥', 3]].map(([s, n]) => {
  const count = el('small', { textContent: n }), b = el('button', { type: 'button', ariaLabel: `React with ${s}` }, s, count);
  b.setAttribute('aria-pressed', false);
  b.onclick = () => {
    const on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on); count.textContent = n + on;
    if (on && !paused) for (let k = 0; k < 5; k++) { const f = el('span', { className: 'fly', textContent: s }); f.style.setProperty('--x', `${k * 26 - 52}px`); f.style.setProperty('--r', `${k * 24 - 48}deg`); f.onanimationend = () => f.remove(); b.append(f); }
  };
  return b;
}));

/* ---------- the rule ---------- */
$('#rule').addEventListener('change', () => {
  const send = $('#r-send').checked, out = $('#r-time').checked, admin = $('#r-admin').checked;
  const yes = admin || (send && !out);
  const why = admin ? 'Admins have every permission, and a timeout doesn\'t apply to them.' : out ? 'Timed-out members can\'t write until the time is up.' : send ? 'Jonah has the permission and isn\'t timed out.' : 'Without the permission, the answer is no.';
  $('#verdict').classList.toggle('no', !yes);
  $('#verdict').replaceChildren(el('b', { textContent: yes ? 'Yes' : 'No' }), el('span', { textContent: why }));
});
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
function sail() { at += (goal - at) * (paused ? 1 : .12); draw(); if (Math.abs(goal - at) > .5) requestAnimationFrame(sail); else moving = false; }
addEventListener('scroll', () => { steer(); if (!moving) { moving = true; requestAnimationFrame(sail); } }, { passive: true });
const resized = new ResizeObserver(chart); resized.observe(route);

/* ---------- pause ---------- */
const still = $('#still');
const setStill = v => { paused = v; document.documentElement.classList.toggle('still', v); still.setAttribute('aria-pressed', v); still.textContent = v ? 'Play animations' : 'Pause animations'; };
still.addEventListener('click', () => setStill(!paused));
if (calm.matches) still.hidden = true;
}
