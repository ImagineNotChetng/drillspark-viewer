import { t } from './i18n.js';
import { icon } from './diagram.js';
import { descendants, shapes, tableFor } from './edit.js';
import { field, tint } from './fields.js';
import { addWorkCells } from './work-fields.js';

const el = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 959px)');
let api, sheet, project, page, selectedId;

function button(symbol, label, action) {
  const node = document.createElement('button');
  node.className = 'symbol';
  node.type = 'button';
  node.setAttribute('aria-label', label);
  node.title = label;
  node.append(icon(symbol));
  node.onclick = action;
  return node;
}

function setMode(open, wide = false) {
  document.body.classList.toggle('editing', open);
  document.body.classList.toggle('wide', wide);
  el('view-wide').setAttribute('aria-pressed', String(wide));
  const table = el('view-table');
  const label = t(narrow.matches ? 'table' : 'split');
  table.querySelector('.label').textContent = label;
  table.title = label;
  table.setAttribute('aria-label', label);
  table.setAttribute('aria-pressed', String(open && !wide));
  el('view-graph').setAttribute('aria-pressed', String(!open));
}

function linksDialog(row) {
  const dialog = el('connections');
  const list = el('link-rows');
  el('from-step').textContent = row.name;
  el('link-error').hidden = true;
  list.replaceChildren();
  function add(link) {
    const group = document.createElement('div');
    const target = document.createElement('select');
    target.setAttribute('aria-label', t('next'));
    for (const [i, item] of sheet.rows.entries()) target.add(new Option((i + 1) + ' · ' + item.name, item.id));
    const chosen = Array.from(list.querySelectorAll('select'), item => item.value);
    const other = sheet.rows.find(item => item.id !== row.id && !chosen.includes(item.id));
    target.value = link?.to ?? other?.id ?? row.id;
    target.dataset.arrow = link?.arrow || '-->';
    const condition = document.createElement('input');
    condition.setAttribute('aria-label', t('condition'));
    condition.value = link?.label || '';
    group.append(target, condition, button('trash', t('removeLink'), () => group.remove()));
    list.append(group);
    return target;
  }
  for (const link of row.links) add(link);
  if (!row.links.length) add();
  el('add-link').onclick = () => add().focus();
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const links = [...list.children].map(group => {
      const [target, label] = group.children;
      return { to: target.value, label: label.value, arrow: target.dataset.arrow };
    });
    if (api.edit({ kind: 'links', id: row.id, links })) {
      dialog.close();
      rowElement(row.id)?.querySelector('.destination').focus();
    }
  };
  dialog.showModal();
}

function rowElement(id) {
  return [...el('rows').children].find(tr => tr.dataset.row === id);
}

function highlight(id) {
  selectedId = id;
  el('rows').querySelector('.selected')?.classList.remove('selected');
  rowElement(id)?.classList.add('selected');
  highlightDiagram();
}

export function revealRow(id) {
  highlight(id);
  rowElement(id)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function highlightDiagram() {
  for (const group of document.querySelectorAll('#diagram g.cluster')) {
    tint(group, sheet?.groups.findIndex(g => g.id === group.dataset.id) ?? -1);
  }
  for (const node of document.querySelectorAll('#diagram g.node')) {
    node.classList.toggle('selected', node.dataset.id === selectedId);
  }
}

export function focusName(id, grouped = false) {
  const input = rowElement(id)?.querySelector(grouped ? '.group-field' : '.step-field');
  if (!input) return;
  input.focus({ preventScroll: true });
  input.select();
  input.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

const fields = {
  sheet: () => sheet,
  edit: (...args) => api.edit(...args),
  report: err => api.report(err),
  focus: (index, grouped) => focusName(sheet.rows[index].id, grouped),
};

function shapeSelect(row, index) {
  const select = document.createElement('select');
  for (const type of shapes) select.add(new Option(t(type), type));
  select.value = row.shape;
  select.dataset.kind = row.shape;
  select.setAttribute('aria-label', t('shape') + ' ' + (index + 1));
  select.onchange = () => {
    if (api.edit({ kind: 'shape', id: row.id, shape: select.value })) {
      rowElement(row.id).querySelector('select').focus({ preventScroll: true });
    } else select.value = row.shape;
  };
  return select;
}

function syncDestinations() {
  const titles = new Map(sheet.rows.map(r => [r.id, r.name]));
  for (const [index, tr] of [...el('rows').children].entries()) {
    const { links, name, group } = sheet.rows[index];
    const cell = tr.querySelector('.group-field');
    const position = sheet.groups.findIndex(g => g.id === group);
    tint(cell, position);
    cell.title = sheet.groups[position]?.name || t('groupHint');
    const target = tr.querySelector('.destination');
    const texts = links.map(link => [link.label, titles.get(link.to)].filter(Boolean).join(' → '));
    const line = document.createElement('span');
    line.textContent = texts[0] || t('connect');
    target.title = texts.join('\n') || t('connect');
    target.setAttribute('aria-label', [t('next'), name, target.title].join(' · '));
    target.classList.toggle('empty', !links.length);
    target.replaceChildren(line);
    if (links.length > 1) {
      const more = document.createElement('small');
      more.textContent = '+' + (links.length - 1);
      target.append(more);
    }
    target.append(icon('chevron'));
  }
}

function makeRow(row, index) {
  const tr = document.createElement('tr');
  tr.dataset.row = row.id;
  const cells = Array.from({ length: 9 }, () => document.createElement('td'));
  cells[0].textContent = index + 1;
  cells[0].title = 'ID · ' + row.id;
  cells[1].append(field(index, false, fields));
  cells[2].append(field(index, true, fields));
  cells[3].append(shapeSelect(row, index));
  const next = button('chevron', t('next'), () => linksDialog(sheet.rows[index]));
  next.className = 'destination';
  cells[4].append(next);
  const nested = descendants(project.pages, row.id);
  const child = button(nested.length ? 'layers' : 'addChild', nested.length ? t('enter') : t('child'), () => {
    if (nested.length) api.navigate(row.id);
    else api.edit({ kind: 'child', id: row.id, name: t('first') });
  });
  child.disabled = row.id === 'root';
  child.classList.toggle('nested', Boolean(nested.length));
  const remove = button('trash', t('remove'), () => {
    if (nested.length && !window.confirm(t('confirmDelete', nested.length))) return;
    if (api.edit({ kind: 'delete', id: row.id })) focusName(sheet.rows[Math.min(index, sheet.rows.length - 1)].id);
  });
  remove.disabled = sheet.rows.length === 1;
  const actions = document.createElement('div');
  actions.append(child, remove);
  addWorkCells(cells.slice(5, 8), index, row.id, () => page.work.get(row.id), api.edit);
  cells[8].append(actions);
  tr.append(...cells);
  tr.addEventListener('focusin', () => highlight(row.id));
  return tr;
}

export function paintTable(doc, current, typing = false) {
  if (!typing && page?.id !== current.id) {
    selectedId = null;
    el('scroll-table').scrollTop = 0;
  }
  project = doc;
  page = current;
  sheet = tableFor(page);
  if (!typing) {
    el('read-only').hidden = Boolean(sheet);
    el('scroll-table').hidden = !sheet;
    el('rows-count').textContent = current.items.length;
    el('rows').replaceChildren(...(sheet?.rows.map(makeRow) || []));
    el('add-row').disabled = current.items.length >= 500;
    if (selectedId) rowElement(selectedId)?.classList.add('selected');
  }
  if (sheet) syncDestinations();
  const split = document.body.classList.contains('editing');
  if (!sheet && narrow.matches && split) setMode(false);
}

export function setupSheet(actions, openTable) {
  api = actions;
  el('view-wide').onclick = () => setMode(true, true);
  el('view-table').onclick = () => setMode(true);
  el('view-graph').onclick = () => setMode(false);
  setMode(openTable || !narrow.matches);
  narrow.addEventListener('change', () => setMode(!narrow.matches));
  el('add-row').onclick = () => api.edit({ kind: 'add', name: t('newStep') });
  el('undo').onclick = () => api.move(false);
  el('redo').onclick = () => api.move(true);
  el('graph').addEventListener('click', event => {
    if (!document.body.classList.contains('editing')) return;
    const node = event.target.closest('g.node:not(.child)');
    if (node) focusName(node.dataset.id);
  });
  function nameDialog(isNew) {
    const dialog = el('document-name');
    const input = el('project-input');
    const title = t(isNew ? 'new' : 'rename');
    el('name-title').textContent = title;
    el('name-apply').textContent = t(isNew ? 'create' : 'apply');
    input.value = isNew ? t('unnamed') : el('title').textContent;
    dialog.querySelector('form').onsubmit = e => {
      e.preventDefault();
      if (input.value.trim() && api.name(isNew, input.value.trim())) {
        dialog.close();
        if (isNew) {
          setMode(true);
          focusName(sheet.rows[0].id);
        }
      }
    };
    dialog.showModal();
    input.select();
  }
  el('new').onclick = () => nameDialog(true);
  el('rename').onclick = () => nameDialog(false);
  for (const close of document.querySelectorAll('.cancel')) close.onclick = () => close.closest('dialog').close();
  document.addEventListener('keydown', event => {
    if (event.isComposing || !(event.ctrlKey || event.metaKey) || document.querySelector('dialog[open]')) return;
    const key = event.key.toLowerCase();
    if (key === 's') { event.preventDefault(); el('save').click(); }
    if (key === 'z' || key === 'y') {
      event.preventDefault();
      api.move(key === 'y' || event.shiftKey);
    }
  });
}

export function translateMode() {
  setMode(document.body.classList.contains('editing'), document.body.classList.contains('wide'));
}
