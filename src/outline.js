import { t } from './i18n.js';
import { icon } from './diagram.js';

const byId = id => document.getElementById(id);
export function renderOutline(project, current, title, select) {
  function button(page, active, symbol) {
    const el = document.createElement('button');
    const span = document.createElement('span');
    span.textContent = page.label || t('root');
    el.title = span.textContent;
    if (symbol) el.append(icon(symbol));
    el.append(span);
    if (active) el.setAttribute('aria-current', 'page');
    el.onclick = () => select(page.id);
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
    document.title = label + ' · ' + title + ' — DrillSpark Viewer';
    byId('announce').textContent = label;
  }

  function rebuild() {
    byId('title').textContent = title;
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
  rebuild();
  refresh();
}
