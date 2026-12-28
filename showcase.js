// Upgrade the static feature list in place so each demo keeps its state and listeners.
(() => {
  const grid = document.querySelector('#features .bento');
  const title = document.querySelector('#features h2');
  if (!grid || !title) return;
  const t = text => window.words?.[text] ?? text;
  const sections = [
    ['calls', t('Calls'), 'stage', ['call', 'board', 'noise']],
    ['sharing', t('Sharing'), 'light', ['share', 'files']],
    ['style', t('Style'), 'camp', ['look', 'emoji']],
    ['groups', t('Groups'), 'club', ['event', 'run', 'bots']],
    ['more', t('More'), 'owls', ['more']]
  ];
  const strip = document.createElement('div');
  strip.className = 'worlds';
  title.id ||= 'showcase-heading';
  strip.setAttribute('role', 'tablist');
  strip.setAttribute('aria-labelledby', title.id);

  const worlds = sections.map(([id, label, island, examples]) => {
    const tab = document.createElement('button');
    const panel = document.createElement('div');
    tab.type = 'button';
    tab.id = 'tab-' + id;
    tab.setAttribute('role', 'tab');
    tab.innerHTML = `<svg viewBox="0 0 240 200" aria-hidden="true"><use href="#isle-${island}"/></svg>`;
    tab.append(label);
    panel.id = 'show-' + id;
    panel.className = 'exhibit';
    panel.tabIndex = 0;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.setAttribute('aria-controls', panel.id);
    for (const name of examples) {
      const article = grid.querySelector('.t-' + name);
      if (article) panel.append(article);
    }
    strip.append(tab);
    grid.append(panel);
    return {tab, panel};
  });
  grid.before(strip);
  grid.classList.add('showcase');

  function activate(world) {
    for (const {tab, panel} of worlds) {
      const selected = tab === world.tab;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    }
  }
  worlds.forEach((world, index) => {
    world.tab.addEventListener('click', () => activate(world));
    world.tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const next = {ArrowRight:index + 1, ArrowLeft:index - 1, Home:0, End:worlds.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const target = worlds[(next + worlds.length) % worlds.length];
      activate(target);
      target.tab.focus();
    });
  });

  // Fragment navigation can land on a slider or toggle inside an inactive tab.
  function revealTarget(scroll = false) {
    // During initial parsing the browser hasn't assigned :target yet.
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (!id) return;
    const target = document.getElementById(id);
    const world = worlds.find(({panel, tab}) => panel.contains(target) || target === tab);
    if (!world) return;
    const hidden = world.panel.hidden && target !== world.tab;
    activate(world);
    if (scroll && hidden) target.scrollIntoView({block:'center', behavior:'instant'});
  }
  activate(worlds[0]);
  window.addEventListener('hashchange', () => revealTarget(true));

  const list = grid.querySelector('.wall');
  if (!list) { revealTarget(); return; }
  const field = document.createElement('input');
  const count = document.createElement('span');
  const search = document.createElement('div');
  field.type = 'search';
  field.id = 'feature-search';
  field.placeholder = t('Find a feature');
  field.setAttribute('aria-label', field.placeholder);
  count.setAttribute('role', 'status');
  search.className = 'feature-finder';
  search.append(field, count);
  list.before(search);
  function filter() {
    const term = field.value.trim().toLocaleLowerCase();
    let total = 0;
    for (const item of list.children) {
      item.hidden = !item.textContent.toLocaleLowerCase().includes(term);
      if (!item.hidden) total++;
    }
    if (!total) count.textContent = t('No matching features');
    else count.textContent = total === 1 ? t('1 feature') : t('{0} features').replace('{0}', total);
  }
  field.addEventListener('input', filter);
  filter();
  revealTarget();
})();
