import { t } from './i18n.js';
import { emptyWork } from './work.js';

const fields = ['duration', 'cost', 'note'];
const el = id => document.getElementById(id);

function inputFor(key, work, index) {
  const note = key === 'note';
  const input = document.createElement(note ? 'textarea' : 'input');
  input.className = 'work-' + key;
  input.setAttribute('aria-label', t(key) + (index === undefined ? '' : ' ' + (index + 1)));
  input.autocomplete = 'off';
  if (note) input.rows = 2;
  else input.inputMode = 'decimal';
  input.value = work?.[key] ?? '';
  input.placeholder = note ? t('noNote') : '—';
  return input;
}

export function addWorkCells(cells, index, id, current, edit) {
  fields.forEach((key, i) => {
    const cell = cells[i];
    cell.className = 'work-cell';
    const input = inputFor(key, current(), index);
    let group;
    input.onfocus = () => { group = {}; };
    const apply = () => {
      if (!input.isConnected) return;
      const ok = edit({ kind: 'work', id, work: { [key]: input.value } }, group);
      input.setAttribute('aria-invalid', String(!ok));
    };
    input.oninput = event => { if (!event.isComposing) apply(); };
    input.oncompositionend = apply;
    input.onblur = () => {
      if (!input.isConnected) return;
      input.value = current()?.[key] ?? '';
      input.removeAttribute('aria-invalid');
    };
    input.onkeydown = event => {
      if (event.isComposing || event.keyCode === 229 || event.key !== 'Enter') return;
      if (key === 'note' && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const next = el('rows').children[index + 1]?.querySelector('.work-' + key);
      if (next) { next.focus(); next.select(); }
      else input.blur();
    };
    cell.append(input);
  });
}

export function workView(active) {
  el('sheet').classList.toggle('work-view', active);
  el('flow-view').setAttribute('aria-pressed', String(!active));
  el('work-view').setAttribute('aria-pressed', String(active));
  el('work-hint').hidden = !active;
  el('sheet').querySelector('[data-key=pasteHint]').hidden = active;
}

export function prepareProperties(sheet, row, data, shapes) {
  const work = data || emptyWork;
  const group = sheet.groups.find(g => g.id === row.group)?.name || '';
  el('quick-group').value = group;
  el('quick-group').placeholder = t('noGroup');
  el('quick-groups').replaceChildren(...sheet.groups.map(g => new Option(g.name, g.name)));
  el('quick-shape').replaceChildren(...shapes.map(type => new Option(t(type), type)));
  el('quick-shape').value = row.shape;
  const inputs = {};
  el('quick-work').replaceChildren(...fields.map(key => {
    const label = document.createElement('label');
    label.textContent = t(key);
    const input = inputFor(key, work);
    input.id = 'quick-' + key;
    inputs[key] = input;
    label.append(input);
    return label;
  }));
  return () => {
    const name = el('source-label').value.trim();
    const shape = el('quick-shape').value;
    const selected = el('quick-group').value.trim();
    const patch = {};
    if (name !== row.name || shape !== row.shape || selected !== group) {
      patch.properties = {name: name || row.name, shape, group: selected};
    }
    for (const key of fields) {
      const value = inputs[key].value.trim();
      if (value !== String(work[key] ?? '')) (patch.work ??= {})[key] = value;
    }
    return patch;
  };
}
