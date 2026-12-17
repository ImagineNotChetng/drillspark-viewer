import { t } from './i18n.js';
import { ImportError } from './project.js';

function groupName(sheet, row) {
  return sheet.groups.find(g => g.id === row.group)?.name || '';
}

export function tint(element, index) {
  if (index === -1) delete element.dataset.tone;
  else element.dataset.tone = String(index % 6);
}

function paste(event, grouped, id, index, ui) {
  const raw = event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n').replace(/\n$/, '');
  if (!/[\n\t]/.test(raw)) return;
  event.preventDefault();
  const lines = raw.split('\n');
  if (grouped) {
    if (raw.includes('\t')) return ui.report(new ImportError('groupRows'));
    if (ui.edit({ kind: 'group', id, names: lines })) ui.focus(index + lines.length - 1, true);
    return;
  }
  const cells = lines.map(line => line.split('\t').map(s => s.trim()));
  const width = cells[0].length;
  if (width > 2 || cells.some(c => c.length !== width || !c[0])) {
    return ui.report(new ImportError('oneColumn'));
  }
  const names = cells.map(c => c[0]);
  const groups = width === 2 ? cells.map(c => c[1]) : undefined;
  if (ui.edit({ kind: 'paste', id, names, groups })) ui.focus(index + lines.length - 1, false);
}

export function field(index, grouped, ui) {
  const sheet = ui.sheet;
  const row = () => sheet().rows[index];
  const value = () => grouped ? groupName(sheet(), row()) : row().name;
  const id = row().id;
  const input = document.createElement('input');
  input.className = grouped ? 'group-field' : 'step-field';
  input.value = value();
  input.setAttribute('aria-label', t(grouped ? 'group' : 'step') + ' ' + (index + 1));
  input.autocomplete = 'off';
  if (grouped) {
    input.setAttribute('list', 'group-options');
    input.placeholder = t('noGroup');
  }
  let typing;
  input.onfocus = () => {
    typing = {};
    if (grouped) {
      const options = sheet().groups.map(g => new Option(g.name, g.name));
      document.getElementById('group-options').replaceChildren(...options);
    }
  };
  const apply = () => {
    if (!input.isConnected || value() === (input.value.trim() || (grouped ? '' : id))) return;
    const op = grouped ? { kind: 'group', id, names: [input.value] } : { kind: 'name', id, name: input.value };
    input.setAttribute('aria-invalid', String(!ui.edit(op, typing)));
  };
  input.oninput = e => { if (!e.isComposing) apply(); };
  input.oncompositionend = apply;
  input.onblur = () => {
    if (input.isConnected && sheet()?.rows[index]?.id === id) {
      input.value = value();
      input.removeAttribute('aria-invalid');
    }
  };
  input.onkeydown = e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key !== 'Enter' && (grouped || !['ArrowUp', 'ArrowDown'].includes(e.key))) return;
    e.preventDefault();
    const next = index + (e.key === 'ArrowUp' ? -1 : 1);
    if (sheet().rows[next]) ui.focus(next, grouped);
    else if (grouped) input.blur();
    else if (e.key === 'Enter') document.getElementById('add-row').click();
  };
  input.onpaste = e => paste(e, grouped, id, index, ui);
  return input;
}
