import { t } from './i18n.js';
import { shapes, tableFor } from './edit.js';
import { prepareProperties } from './work-fields.js';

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
    if (enabled()) {
      node.setAttribute('tabindex', '0');
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', t('direct') + ' · ' + node.textContent);
    } else if (node.classList.contains('child')) {
      node.setAttribute('aria-label', t('enter') + ' · ' + node.textContent);
    } else {
      for (const key of ['tabindex', 'role', 'aria-label']) node.removeAttribute(key);
    }
  }
}

export function readyForEdits(page) {
  toggle.disabled = !page || !tableFor(page);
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

export function setupDirect(getPage, edit) {
  toggle.onclick = () => {
    if (toggle.disabled) return;
    toggle.setAttribute('aria-pressed', String(!enabled()));
    updateNodes();
  };
  const source = el('source-label');
  const name = el('new-label');
  const condition = el('new-condition');
  function open(id, anchor, add) {
    const page = getPage();
    const sheet = tableFor(page);
    const row = sheet?.rows.find(r => r.id === id);
    if (!row || dialog.open) return;
    const properties = prepareProperties(sheet, row, page.work.get(id), shapes);
    source.value = row.name;
    source.setAttribute('aria-label', t('step'));
    name.value = condition.value = '';
    name.placeholder = t('newStep');
    condition.placeholder = t('condition');
    name.setAttribute('aria-label', name.placeholder);
    condition.setAttribute('aria-label', condition.placeholder);
    dialog.setAttribute('aria-label', t('direct'));
    function tab(next) {
      add = next;
      el('from-label').textContent = (source.value.trim() || row.name) + ' →';
      el('step-properties').hidden = next;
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
      const op = add ? {kind:'successor', id, name:value, label:condition.value, ...patch}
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
    open(node.dataset.id, node, add);
  }
  graph.addEventListener('click', e => {
    const node = e.target.closest('g.node');
    if (enabled() && node) select(e, node);
  }, true);
  graph.addEventListener('dblclick', e => {
    const node = e.target.closest('g.node:not(.child)');
    if (!toggle.disabled && node) select(e, node);
  });
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229 || document.querySelector('dialog[open]')) return;
    const node = e.target.closest('#graph g.node');
    const add = (e.ctrlKey || e.metaKey) && e.key === 'ArrowDown';
    if (node && enabled() && (add || e.key === 'Enter' || e.key === ' ')) select(e, node, add);
    if (add && e.target.matches('.step-field')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      open(e.target.closest('tr').dataset.row, e.target, true);
    }
  }, true);
}
