import { descendants, tableFor } from './edit.js';
import { t } from './i18n.js';

const el = id => document.getElementById(id);

export function setupRemoval(snapshot, edit) {
  const dialog = el('remove-step');
  const impact = el('remove-impact');
  const confirm = el('confirm-remove');
  dialog.onclose = () => {
    confirm.onclick = null;
    el('remove-name').textContent = '';
    impact.replaceChildren();
  };

  function detail(key, count) {
    const item = document.createElement('li');
    item.textContent = t(key, count);
    impact.append(item);
  }

  return id => {
    if (dialog.open) return;
    const { project, id: level } = snapshot();
    const page = project.pages.get(level);
    const sheet = tableFor(page);
    const row = sheet?.rows.find(item => item.id === id);
    if (!row || sheet.rows.length < 2) return;
    const nested = descendants(project.pages, id);
    const edges = sheet.rows.reduce((n, item) => n + item.links
      .filter(link => item.id === id || link.to === id).length, 0);
    el('remove-name').textContent = row.name;
    impact.replaceChildren();
    if (edges) detail('removeEdges', edges);
    if (page.work.has(id)) detail('removeWork');
    if (nested.length) detail('removeChildren', nested.length);

    confirm.onclick = () => {
      // A stale confirmation must never delete an identically named node in another flow.
      const current = snapshot();
      if (current.project !== project || current.id !== level) return dialog.close();
      if (!edit({kind:'delete', id})) return dialog.close();
      dialog.close();
      if (el('quick').open) el('quick').close();
      el('canvas').focus({preventScroll:true});
    };
    dialog.showModal();
  };
}
