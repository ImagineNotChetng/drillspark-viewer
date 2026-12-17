import { openFiles, readProject, archiveProject, ImportError } from './project.js';
import { t, translate } from './i18n.js';
import { icon, draw } from './diagram.js';
import { show } from './canvas.js';

const byId = id => document.getElementById(id);
// Capture the pristine shell before inserting any file name, user SVG or UI state.
const shell = document.documentElement.cloneNode(true);
const metadata = shell.querySelector('meta[name="project"]');
const savedName = metadata.dataset.name;
const savedAt = metadata.dataset.saved;
const example = !savedName;
const embedded = Uint8Array.from(atob(metadata.content), c => c.charCodeAt(0));
document.querySelector('meta[name="project"]').remove();
let project;
let current;
let busy = false;

function base64(bytes) {
  let raw = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(raw);
}

function name() {
  return project.name || t('sampleName');
}

function download(data, type, extension) {
  const link = document.createElement('a');
  link.download = name().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 100) + extension;
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function share() {
  const zip = archiveProject(project.pages);
  // Verify the final payload with the same reader the recipient will use.
  readProject([['export.zip', zip]]);
  metadata.content = base64(zip);
  metadata.dataset.name = encodeURIComponent(name());
  metadata.dataset.saved = new Date().toISOString();
  shell.lang = document.documentElement.lang;
  download('<!doctype html>\n' + shell.outerHTML, 'text/html;charset=utf-8', '.html');
}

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
    if (changed) rebuild();
    refresh();
    show(svg);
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
  if (!files.length) return;
  togglePanel(false);
  transition(async () => ({
    name: (files.length === 1 ? files[0].name.replace(/\.[^.]+$/, '') : 'Markdown') || 'Flowchart',
    pages: await openFiles(files),
  }), 'root');
}

const mobile = matchMedia('(max-width: 759px)');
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
  try { share(); } catch (err) { report(err); }
};
byId('zip').onclick = () => {
  if (project) download(archiveProject(project.pages), 'application/zip', '.zip');
};
byId('about').onclick = () => byId('info').showModal();
byId('language').onclick = () => {
  if (busy) return;
  translate(document.documentElement.lang === 'ja' ? 'en' : 'ja');
  if (project) { rebuild(); transition(() => project, current.id, false); }
};

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  if (!byId('shade').hidden) byId('close').click();
  else if (!byId('error').hidden) byId('error').hidden = true;
  else navigate(current?.parent);
});
document.addEventListener('dragover', event => {
  event.preventDefault();
  if (event.dataTransfer.types.includes('Files') && !document.querySelector('dialog[open]')) {
    byId('drop').hidden = false;
  }
});
document.addEventListener('dragleave', event => {
  if (!event.relatedTarget) byId('drop').hidden = true;
});
document.addEventListener('drop', event => {
  event.preventDefault();
  byId('drop').hidden = true;
  if (!document.querySelector('dialog[open]')) load(event.dataTransfer.files);
});

for (const el of document.querySelectorAll('[data-icon]')) el.prepend(icon(el.dataset.icon));
translate();
togglePanel(false);
transition(() => ({
  name: example ? '' : decodeURIComponent(savedName),
  savedAt,
  pages: readProject([['embedded.zip', embedded]]),
}), 'root', false);
