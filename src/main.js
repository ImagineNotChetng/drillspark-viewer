import { openFiles, ImportError } from './project.js';
import { t, translate } from './i18n.js';
import { icon, draw } from './diagram.js';
import { show } from './canvas.js';
import { initialProject, saveFile, setupDrop, webEntry } from './files.js';
import { change, History, blankPages } from './edit.js';
import { setupSheet, paintTable, highlightDiagram, focusName, translateMode } from './sheet.js';

const byId = id => document.getElementById(id);
let project, current, saved, timer, busy = false;
let history = new History();

function controls() {
  const dirty = saved !== project;
  byId('dirty').hidden = !dirty;
  byId('undo').disabled = !history.past.length;
  byId('redo').disabled = !history.future.length;
  window.onbeforeunload = dirty ? e => {
    e.preventDefault();
    e.returnValue = true;
  } : null;
}

function canReplace() {
  return saved === project || window.confirm(t('discard'));
}

function save(html) {
  try {
    saveFile(project, name(), html);
    saved = project;
    history.group = null;
    controls();
  } catch (err) { report(err); }
}

function paint(svg) {
  show(svg);
  highlightDiagram();
}

function replace(doc, id, typing = false) {
  project = doc;
  current = project.pages.get(id);
  byId('error').hidden = true;
  rebuild();
  refresh();
  controls();
  paintTable(project, current, typing);
  clearTimeout(timer);
  const target = current;
  timer = setTimeout(async () => {
    try {
      const svg = await draw(target, navigate);
      if (target === current) paint(svg);
    } catch (err) {
      if (target === current) report(err);
    }
  }, typing ? 110 : 0);
}

const snapshot = () => ({ project, id: current.id });

function edit(op, group) {
  if (busy || !project) return false;
  try {
    // Intermediate matches while typing a group must not merge unrelated IDs.
    const base = group && history.group === group ? history.past.at(-1).project : project;
    const { pages, pageId, rowId } = change(base.pages, current.id, op);
    history.record(snapshot(), group);
    replace({ name: name(), pages }, pageId, Boolean(group));
    if (op.kind === 'add') focusName(rowId);
    if (op.kind === 'child') focusName(current.items[0].id);
    return true;
  } catch (err) {
    report(err);
    return false;
  }
}

function move(redo) {
  if (busy || !project) return;
  const next = history.move(snapshot(), redo);
  if (next) replace(next.project, next.id);
}

function nameProject(isNew, label) {
  if (busy || !project || (isNew && !canReplace())) return false;
  togglePanel(false);
  if (isNew) {
    history = new History();
    replace({ name: label, pages: blankPages(t('first')) }, 'root');
  } else if (label !== name()) {
    history.record(snapshot());
    replace({ name: label, pages: project.pages }, current.id);
  }
  return true;
}

const name = () => project.name || t('sampleName');

function button(page, active, symbol) {
  const el = document.createElement('button');
  const span = document.createElement('span');
  span.textContent = page.label || t('root');
  el.title = span.textContent;
  if (symbol) el.append(icon(symbol));
  el.append(span);
  if (active) el.setAttribute('aria-current', 'page');
  el.onclick = () => {
    togglePanel(false);
    if (current.id !== page.id) navigate(page.id);
    else byId('canvas').focus();
  };
  return el;
}

function tree(id) {
  const page = project.pages.get(id);
  const row = document.createElement('li');
  const item = button(page, id === current.id, page.parent ? 'flow' : 'home');
  item.dataset.page = page.id;
  row.append(item);
  if (page.children.length) {
    const branch = document.createElement('ul');
    branch.append(...page.children.map(child => tree(child.id)));
    row.append(branch);
  }
  return row;
}

function refresh() {
  const path = [];
  for (let page = current; page; page = project.pages.get(page.parent)) path.unshift(page);
  byId('crumbs').replaceChildren();
  for (const page of path) {
    if (page.parent) byId('crumbs').append(icon('chevron'));
    byId('crumbs').append(button(page, current === page, page.parent ? null : 'home'));
  }
  byId('crumbs').scrollLeft = byId('crumbs').scrollWidth;
  byId('back').disabled = !current.parent;
  byId('level').textContent = t('level', path.length);
  byId('hint').hidden = !current.children.length;
  byId('tree').querySelector('[aria-current]')?.removeAttribute('aria-current');
  const active = byId('tree').querySelector('[data-page="' + current.id + '"]');
  active.setAttribute('aria-current', 'page');
  if (!byId('sidebar').inert) active.scrollIntoView({ block: 'nearest' });
  const label = current.label || t('root');
  document.title = label + ' · ' + name() + ' — DrillSpark Viewer';
  byId('announce').textContent = label;
}

function rebuild() {
  byId('title').textContent = name();
  byId('example').hidden = Boolean(project.name);
  byId('saved').hidden = !project.savedAt;
  if (project.savedAt) {
    const date = new Date(project.savedAt);
    byId('saved').dateTime = date.toISOString();
    const formatted = date.toLocaleString(document.documentElement.lang, { dateStyle: 'short', timeStyle: 'short' });
    byId('saved').textContent = t('saved') + ' · ' + formatted;
  }
  byId('count').textContent = project.pages.size;
  const list = document.createElement('ul');
  list.append(tree('root'));
  byId('tree').replaceChildren(list);
}

function report(err) {
  const msg = err instanceof ImportError ? t(err.message) + ' ' + err.file : t('failed');
  if (byId('connections').open) {
    byId('link-error').textContent = msg;
    byId('link-error').hidden = false;
    return;
  }
  byId('error').firstElementChild.textContent = msg;
  byId('error').hidden = false;
}

async function transition(getProject, id, focus = true) {
  if (busy) return;
  busy = true;
  byId('loading').hidden = false;
  byId('error').hidden = true;
  byId('canvas').setAttribute('aria-busy', 'true');
  try {
    const next = await getProject();
    const target = next.pages.get(id);
    const svg = await draw(target, navigate);
    const changed = next !== project;
    project = next;
    current = target;
    if (changed) {
      history = new History();
      saved = project;
      rebuild();
    }
    paintTable(project, current);
    controls();
    refresh();
    paint(svg);
    if (focus) byId('canvas').focus({ preventScroll: true });
  } catch (err) {
    report(err);
  } finally {
    busy = false;
    byId('loading').hidden = true;
    byId('canvas').removeAttribute('aria-busy');
  }
}

function navigate(id) {
  if (id) return transition(() => project, id);
}

function load(list) {
  const files = Array.from(list);
  if (!files.length || busy || !canReplace()) return;
  togglePanel(false);
  transition(async () => ({
    name: (files.length === 1 ? files[0].name.replace(/\.[^.]+$/, '') : 'Markdown') || 'Flowchart',
    pages: await openFiles(files),
  }), 'root');
}

const mobile = matchMedia('(max-width: 1199px)');
function togglePanel(open) {
  byId('sidebar').classList.toggle('expanded', open);
  byId('sidebar').inert = mobile.matches && !open;
  byId('shade').hidden = !open;
  byId('menu').setAttribute('aria-expanded', String(open));
  document.querySelector('main').inert = document.querySelector('header').inert = open;
  if (open) byId('close').focus();
}
mobile.addEventListener('change', () => togglePanel(false));
matchMedia('(max-width: 599px)').addEventListener('change', () => {
  if (current) transition(() => project, current.id, false);
});
byId('menu').onclick = () => togglePanel(true);
byId('shade').onclick = byId('close').onclick = () => {
  togglePanel(false);
  byId('menu').focus();
};
byId('back').onclick = () => navigate(current?.parent);
byId('error').lastElementChild.onclick = () => { byId('error').hidden = true; };
byId('open').onclick = () => byId('choose').click();
byId('choose').onchange = event => {
  load(event.target.files);
  event.target.value = '';
};
byId('save').onclick = () => {
  if (!project || busy) return;
  byId('share-info').textContent = t('share', project.pages.size);
  byId('confirm').returnValue = '';
  byId('confirm').showModal();
};
byId('confirm').onclose = event => {
  if (event.target.returnValue !== 'save') return;
  save(true);
};
byId('zip').onclick = () => {
  if (project && !busy) save(false);
};
byId('about').onclick = () => byId('info').showModal();
byId('language').onclick = () => {
  if (busy) return;
  translate(document.documentElement.lang === 'ja' ? 'en' : 'ja');
  translateMode();
  if (project) { rebuild(); transition(() => project, current.id, false); }
};

document.addEventListener('keydown', event => {
  if (event.isComposing || event.target.closest('input,select') || event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  if (!byId('shade').hidden) byId('close').click();
  else if (!byId('error').hidden) byId('error').hidden = true;
  else navigate(current?.parent);
});

async function start() {
  const blank = webEntry && location.hash === '#blank';
  const empty = () => ({ name: t('unnamed'), pages: blankPages(t('first')) });
  await transition(blank ? empty : initialProject, 'root', false);
  if (blank && current) focusName(current.items[0].id);
}

for (const el of document.querySelectorAll('[data-icon]')) el.prepend(icon(el.dataset.icon));
translate();
togglePanel(false);
setupDrop(load);
setupSheet({ edit, navigate, move, name: nameProject, report }, webEntry);
if (webEntry) window.addEventListener('hashchange', event => {
  if (location.hash && location.hash !== '#blank') return;
  if (busy || document.querySelector('dialog[open]') || !canReplace()) {
    return window.history.replaceState(null, '', event.oldURL);
  }
  togglePanel(false);
  byId('view-table').click();
  start();
});
start();
