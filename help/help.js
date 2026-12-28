{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const root = document.documentElement, find = $('#find'), q = $('#q'), hits = $('#hits');
// The German page brings its own words (de/help/words.js, written by tools/german.py). {0} is the first value.
const t = (text, ...values) => (window.words?.[text] ?? text).replace(/\{(\d)\}/g, (_, i) => values[i]);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- pages ---------- */
// The list at the side is the order of the pages. A page or any heading in it can be linked with #its-id.
const links = $$('#topics a'), pages = links.map(a => ({ id: a.hash.slice(1), title: a.textContent, link: a, group: a.closest('ul').previousElementSibling.textContent, node: $(a.hash) }));

for (const { node } of pages) for (const h of $$('h2', node)) {
  const a = el('a', { className: 'hash', href: '#' + h.id, textContent: '#', ariaLabel: t('Link to "{0}"', h.textContent) });
  a.addEventListener('click', async () => { try { await navigator.clipboard.writeText(a.href); a.textContent = '✓'; a.classList.add('done'); setTimeout(() => { a.textContent = '#'; a.classList.remove('done'); }, 1400); } catch { /* the address bar has it too */ } });
  h.append(a);
}
$$('pre').forEach(pre => {
  const b = el('button', { type: 'button', className: 'copy', textContent: t('Copy') });
  b.onclick = async () => { try { await navigator.clipboard.writeText($('code', pre).textContent); b.textContent = t('Copied'); } catch { getSelection().selectAllChildren($('code', pre)); b.textContent = t('Selected'); } setTimeout(() => b.textContent = t('Copy'), 1600); };
  pre.append(b);
});

let shown = null, spy;
function show() {
  let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* not one of ours */ }
  const target = id && document.getElementById(id), page = target && pages.find(p => p.node.contains(target));
  root.classList.toggle('reading', !!page);
  // The search box is big on the front page and small in the bar everywhere else.
  if (page) $('.top').insertBefore(find, $('.tongue')); else $('#slot').append(find);
  hide(); $('#menu').setAttribute('aria-expanded', false);
  if (!page) { shown = null; document.title = t('Veyra Help'); if (!id) scrollTo({ top: 0, behavior: 'instant' }); return; }
  const at = pages.indexOf(page);
  if (page !== shown) {
    pages.forEach(p => { p.node.classList.toggle('open', p === page); p === page ? p.link.setAttribute('aria-current', 'page') : p.link.removeAttribute('aria-current'); });
    $('#crumbs').replaceChildren(el('a', { href: './', textContent: t('Help') }), ` / ${page.group}`);
    const heads = $$('h2', page.node);
    $('#toc').replaceChildren(...(heads.length > 1 ? [el('b', { textContent: t('On this page') }), ...heads.map(h => el('a', { href: '#' + h.id, textContent: h.firstChild.textContent }))] : []));
    const go = (p, name, word) => p ? [el('a', { className: name, href: '#' + p.id }, el('small', { textContent: word }), p.title)] : [];
    $('#turn').replaceChildren(...go(pages[at - 1], 'prev', t('Previous')), ...go(pages[at + 1], 'next', t('Next')));
    spy?.disconnect(); spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('#toc a').forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id)); }), { rootMargin: '-90px 0px -65%' }); heads.forEach(h => spy.observe(h));
  }
  document.title = `${page.title} · ${t('Veyra Help')}`;
  if (target === page.node) scrollTo({ top: 0, behavior: 'instant' });
  else {
    if (target.tagName === 'DETAILS') target.open = true;
    target.scrollIntoView({ behavior: page === shown && !calm.matches ? 'smooth' : 'instant', block: 'start' });
    target.classList.remove('flash'); void target.offsetWidth; target.classList.add('flash');
  }
  if (page !== shown) { const s = $('#side'), top = page.link.offsetTop; if (top < s.scrollTop || top > s.scrollTop + s.clientHeight - 60) s.scrollTop = top - 120; }
  if (shown !== null || q === document.activeElement) $('#content').focus({ preventScroll: true });
  shown = page;
}
addEventListener('hashchange', () => {
  if (!document.startViewTransition || calm.matches) return show();
  // A second link can skip the animation. The browser still runs show().
  document.startViewTransition(show).ready.catch(error => {
    if (error.name !== 'AbortError') throw error;
  });
});
// "Help" goes to the front page without loading everything again.
document.addEventListener('click', e => { const a = e.target.closest('a[href="./"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (location.hash) { history.pushState(null, '', location.pathname); } show(); });
addEventListener('popstate', () => { if (!location.hash) show(); });
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', $('#menu').getAttribute('aria-expanded') !== 'true');

/* ---------- search ---------- */
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '');
// One entry for each heading, question and word, with the text that belongs to it.
const index = pages.flatMap(p => {
  const list = []; let now = { id: p.id, page: p, title: p.title, keys: p.node.dataset.keys || '', text: '' }; list.push(now);
  for (const n of p.node.children) {
    if (n.tagName === 'H1' || n.classList.contains('mock')) continue;
    if (n.tagName === 'H2') list.push(now = { id: n.id, page: p, title: n.firstChild.textContent, keys: n.dataset.keys || '', text: '' });
    else if (n.tagName === 'DETAILS') list.push({ id: n.id, page: p, title: $('summary', n).textContent, keys: '', text: $('div', n).textContent });
    else if (n.className === 'words') $$('div', n).forEach(d => list.push({ id: d.id, page: p, title: $('dt', d).textContent, keys: '', text: $('dd', d).textContent }));
    else if (n.matches('pre')) now.text += ' ' + $('code', n).textContent;
    else if (n.matches('p')) now.text += ' ' + n.textContent;
    else now.text += ' ' + $$('li,td,dd,dt', n).map(x => x.textContent).join(' ');
  }
  return list;
}).map(e => ({ ...e, text: e.text.replace(/\s+/g, ' ').trim() })).map(e => ({ ...e, h: ' ' + plain(e.title), k: ' ' + plain(e.keys), b: ' ' + plain(e.text), top: e.id === e.page.id }));
// One letter wrong, missing or swapped still finds a word.
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const r = (x, y) => a.slice(x) === b.slice(y);
  return r(i + 1, i + 1) || r(i + 1, i) || r(i, i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && r(i + 2, i + 2));
}
const vocabulary = [...new Set(index.flatMap(e => (e.h + e.k + e.b).match(/[\p{L}\p{N}]{4,}/gu) || []))];
const filler = new Set(t('a an the to of in on is are be i my me do does how can what why it and or for with you your someone something get have this that when from').split(' '));
const endings = root.lang === 'de' ? /(ungen|ung|en|er|es|em|e|n|s|t)$/ : /(ing|ed|es|s)$/;
function search(text) {
  const query = plain(text).trim();
  let words = query.match(/[\p{L}\p{N}]+/gu) || []; const useful = words.filter(w => !filler.has(w)); if (useful.length) words = useful;
  if (!words.length) return [];
  const forms = [...new Set(words)].map(w => {
    const stem = w.length > 4 ? w.replace(endings, '') : w, own = [w, stem.length > 2 ? stem : w];
    if (w.length > 3 && !index.some(e => (e.h + e.k + e.b).includes(own[1]))) own.push(...vocabulary.filter(v => near(w, v)));
    return [...new Set(own)];
  });
  return index.map(e => {
    let score = 0, missed = 0;
    for (const f of forms) {
      let best = 0;
      for (const w of f) best = Math.max(best, e.h.includes(' ' + w) ? 12 : 0, e.h.includes(w) ? 7 : 0, e.k.includes(' ' + w) ? 8 : 0, e.b.includes(' ' + w) ? 3 : 0, w.length > 4 && e.b.includes(w) ? 1 : 0);
      // With three words or more, one may be missing.
      if (!best && (forms.length < 3 || missed++)) return null;
      score += best || -4;
    }
    // Preserve punctuation in literal setting names such as mailbox.on.
    if (e.h.trim() === query) score += 10;
    if (e.k.split(' ').includes(query)) score += 6;
    return { e, score: score + (e.top ? 2 : 0), forms: forms.flat() };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8);
}
function lit(text, forms) {
  const out = [], low = text.toLowerCase(), re = new RegExp('(' + [...forms].sort((a, b) => b.length - a.length).map(f => f.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).join('|') + ')', 'gu');
  let last = 0; for (const m of low.matchAll(re)) { if (m[0].length < 2) continue; out.push(text.slice(last, m.index), el('mark', { textContent: text.slice(m.index, m.index + m[0].length) })); last = m.index + m[0].length; }
  out.push(text.slice(last)); return out;
}
function snippet(e, forms) {
  const low = e.text.toLowerCase(), at = Math.min(...forms.map(f => low.indexOf(f)).filter(i => i >= 0), 1e6), from = at > 1e5 ? 0 : low.lastIndexOf(' ', Math.max(0, at - 45)) + 1;
  const cut = e.text.slice(from, from + 120); return (from ? '… ' : '') + (e.text.length > from + 120 ? cut.replace(/\s\S*$/, '') + ' …' : cut);
}
let pick = 0;
function hide() { hits.hidden = true; q.setAttribute('aria-expanded', false); q.removeAttribute('aria-activedescendant'); }
function choose(i) { const all = $$('[role=option]', hits); if (!all.length) return; pick = (i + all.length) % all.length; all.forEach((a, k) => a.setAttribute('aria-selected', k === pick)); q.setAttribute('aria-activedescendant', all[pick].id); all[pick].scrollIntoView({ block: 'nearest' }); }
function look() {
  if (!q.value.trim()) return hide();
  const found = search(q.value);
  hits.replaceChildren(...(found.length ? found.map(({ e, forms }, i) => { const a = el('a', { href: '#' + e.id, id: 'hit' + i, tabIndex: -1 }, el('small', { textContent: e.top ? e.page.group : e.page.title }), el('b', {}, ...lit(e.title, forms)), ...(e.text ? [el('span', {}, ...lit(snippet(e, forms), forms))] : [])); a.setAttribute('role', 'option'); return a; })
    : [el('p', {}, `${t('Nothing found for that. Try a shorter word, or look at')} `, el('a', { href: '#fix', textContent: t('Solve a problem'), style: 'display:inline;padding:0;color:var(--link)' }), '.')]));
  hits.hidden = false; q.setAttribute('aria-expanded', true); q.removeAttribute('aria-activedescendant'); if (found.length) choose(0);
}
q.addEventListener('input', look); q.addEventListener('focus', look);
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.hidden) look(); else choose(pick + (e.key === 'ArrowDown' ? 1 : -1)); }
  if (e.key === 'Escape') { if (hits.hidden) q.blur(); else hide(); }
});
find.addEventListener('submit', e => { e.preventDefault(); if (hits.hidden) look(); $$('[role=option]', hits)[pick]?.click(); });
hits.addEventListener('click', e => { if (e.target.closest('a')) { hide(); const a = e.target.closest('a'); if (a.hash === location.hash) { e.preventDefault(); show(); } q.value = ''; } });
document.addEventListener('pointerdown', e => { if (!find.contains(e.target)) hide(); });
addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); q.select(); } });

/* ---------- the other language ---------- */
// The other page opens at the same topic.
const otherPage = $('.tongue a').href;
$('.tongue').addEventListener('click', e => { if (e.target.href) e.target.href = otherPage + location.hash; });
// Somebody whose browser speaks German is offered the German page, until they scroll.
if (document.documentElement.lang === 'en' && /^de\b/.test(navigator.language) && !document.referrer.startsWith(location.origin)) {
  const offer = el('a', { className: 'offer', href: otherPage, lang: 'de', textContent: 'Auf Deutsch lesen' });
  $('.tongue').append(offer);
  addEventListener('scroll', () => { offer.hidden = true; }, { once: true, passive: true });
}

/* ---------- day and night ---------- */
const lamp = $('#lamp'), night = on => { root.classList.toggle('night', on); lamp.setAttribute('aria-pressed', on); };
night(root.classList.contains('night')); lamp.onclick = () => night(!root.classList.contains('night'));

show();
}
