import { t } from './i18n.js';
import { shapes, tableFor } from './edit.js';
import { prepareProperties } from './work-fields.js';
import { clearHandles, setupHandles, selectForAdd, showAddTargets, pinnedNode } from './handles.js';
import { revealRow } from './sheet.js';

const el = id => document.getElementById(id);
const canvas = el('canvas');
const graph = el('graph');
const toggle = el('direct');
const dialog = el('quick');

function enabled() {
  return !toggle.disabled && toggle.getAttribute('aria-pressed') === 'true';
}

function updateNodes() {
  canvas.classList.toggle('direct', enabled());
  for (const node of graph.querySelectorAll('g.node')) {
    if (enabled() || (!toggle.disabled && !node.classList.contains('child'))) {
      node.setAttribute('tabindex', '0');
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', t(enabled() ? 'direct' : 'selectStep') + ' · ' + node.textContent);
    } else if (node.classList.contains('child')) {
      node.setAttribute('aria-label', t('enter') + ' · ' + node.textContent);
    } else {
      for (const key of ['tabindex', 'role', 'aria-label']) node.removeAttribute(key);
    }
  }
}

export function readyForEdits(page, addedId) {
  const sheet = page && tableFor(page);
  toggle.disabled = !sheet;
  el('remove-node').disabled = !sheet || sheet.rows.length < 2;
  if (addedId) revealRow(addedId);
  showAddTargets(sheet?.direction, addedId);
  if (page && toggle.disabled) toggle.setAttribute('aria-pressed', 'false');
  updateNodes();
}

function place(anchor) {
  const box = anchor.getBoundingClientRect();
  const left = box.left + (box.width - dialog.offsetWidth) / 2;
  const top = box.top + box.height / 2 - 76;
  dialog.style.left = Math.max(8, Math.min(left, innerWidth - dialog.offsetWidth - 8)) + 'px';
  dialog.style.top = Math.max(8, Math.min(top, innerHeight - dialog.offsetHeight - 8)) + 'px';
}

export function setupDirect(getPage, edit, remove) {
  toggle.onclick = () => {
    if (toggle.disabled) return;
    clearHandles();
    toggle.setAttribute('aria-pressed', String(!enabled()));
    updateNodes();
  };
  const source = el('source-label');
  const name = el('new-label');
  const condition = el('new-condition');
  const position = el('new-position');
  const shape = el('new-shape');
  function open(id, anchor, placement) {
    let add = Boolean(placement);
    const page = getPage();
    const sheet = tableFor(page);
    const row = sheet?.rows.find(r => r.id === id);
    if (!row || dialog.open) return;
    const trash = el('quick-remove');
    trash.disabled = sheet.rows.length < 2;
    trash.title = t(trash.disabled ? 'lastRow' : 'deleteStep');
    trash.onclick = () => remove(id);
    const properties = prepareProperties(sheet, row, page.work.get(id), shapes);
    source.value = row.name;
    source.setAttribute('aria-label', t('step'));
    name.value = condition.value = '';
    name.placeholder = t('newStep');
    condition.placeholder = t('condition');
    name.setAttribute('aria-label', name.placeholder);
    condition.setAttribute('aria-label', condition.placeholder);
    dialog.setAttribute('aria-label', t('direct'));
    shape.replaceChildren(...shapes.map(type => new Option(t(type), type)));
    position.replaceChildren(new Option(t('after'), 'after'), new Option(t('before'), 'before'),
      new Option(t('alongside'), 'parallel'));
    position.value = placement || 'after';
    const parent = sheet.rows.some(item => item.links.some(link => link.to === id));
    function describe() {
      const title = source.value.trim() || row.name;
      const mode = position.value;
      condition.hidden = mode === 'before' || (mode === 'parallel' && !parent);
      el('from-label').textContent = mode === 'parallel' ? t(parent ? 'sameSource' : 'noSource', title)
        : mode === 'before' ? t('newStep') + ' → ' + title : title + ' → ' + t('newStep');
    }
    position.onchange = () => { describe(); place(anchor); };
    function tab(next) {
      add = next;
      describe();
      el('step-properties').hidden = next;
      trash.hidden = next;
      source.required = !next;
      el('successor-fields').hidden = !next;
      name.required = next;
      el('change-step').setAttribute('aria-pressed', String(!next));
      el('next-step').setAttribute('aria-pressed', String(next));
      el('quick-error').hidden = true;
      const input = next ? name : source;
      place(anchor);
      input.focus();
      input.select();
    }
    el('change-step').onclick = () => tab(false);
    el('next-step').onclick = () => tab(true);
    dialog.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const value = (add ? name : source).value.trim();
      if (!value) return;
      const patch = properties();
      const kind = position.value === 'after' ? 'successor' : position.value;
      const op = add ? {kind, id, name:value, label:condition.hidden ? '' : condition.value, shape:shape.value, ...patch}
        : {kind:'work', id, ...patch};
      if ((!add && !Object.keys(patch).length) || edit(op)) dialog.close();
      else place(anchor);
    };
    dialog.querySelector('form').onkeydown = e => {
      if (!e.isComposing && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        el('quick-submit').click();
      }
    };
    dialog.showModal();
    tab(add);
  }
  function select(event, node, add = false) {
    event.preventDefault();
    event.stopImmediatePropagation();
    clearHandles();
    revealRow(node.dataset.id);
    open(node.dataset.id, node, add ? 'after' : null);
  }
  setupHandles(open, remove);
  graph.addEventListener('click', e => {
    const node = e.target.closest('g.node');
    if (enabled() && node) select(e, node);
    else if (node && !toggle.disabled && !node.classList.contains('child')) {
      selectForAdd(node);
      revealRow(node.dataset.id);
      node.focus({preventScroll:true});
    }
  }, true);
  graph.addEventListener('contextmenu', e => {
    const node = e.target.closest('g.node');
    if (node && !toggle.disabled) select(e, node);
  });
  graph.addEventListener('dblclick', e => {
    const node = e.target.closest('g.node:not(.child)');
    if (!toggle.disabled && node) select(e, node);
  });
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229 || document.querySelector('dialog[open]')) return;
    const node = e.target.closest('#graph g.node');
    const target = e.target.closest('#handles button') ? pinnedNode() : node;
    if (target && !toggle.disabled && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (!e.repeat && !el('remove-node').disabled) remove(target.dataset.id);
        return;
      }
      if (e.key === 'F2') return select(e, target);
    }
    const add = (e.ctrlKey || e.metaKey) && e.key === 'ArrowDown';
    if (node && !toggle.disabled && (add || e.key === 'Enter' || e.key === ' ')) {
      if (enabled() || add) select(e, node, add);
      else if (!node.classList.contains('child')) {
        e.preventDefault();
        revealRow(node.dataset.id);
        selectForAdd(node);
        el('handles').firstElementChild.focus({preventScroll:true});
      }
    }
    if (add && e.target.matches('.step-field')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      open(e.target.closest('tr').dataset.row, e.target, 'after');
    }
  }, true);
}
