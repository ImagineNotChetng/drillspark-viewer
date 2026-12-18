import { ImportError, labelText as decode } from './project.js';

// The table has one group per row. Refuse diagrams that need extra semantics.
export function readGroups(model) {
  const nodes = new Set(model.vertices.map(v => v.id));
  const membership = new Map(), titles = new Set(), ids = new Set();
  const groups = [];
  for (const g of model.subgraphs) {
    const name = decode(g.title ?? '');
    if (!/^[\p{L}\p{N}_ -]{1,200}$/u.test(g.id) || nodes.has(g.id) || ids.has(g.id)
      || !name.trim() || name !== name.trim() || titles.has(name) || /[\r\n\t]|<[^>]*>/.test(name)
      || g.labelType === 'markdown' || g.classes.length || !g.nodes.length || g.listed
      || (g.dir && !['LR', 'RL', 'BT', 'TD', 'TB'].includes(g.dir))) return null;
    for (const id of g.nodes) {
      if (!nodes.has(id) || membership.has(id)) return null;
      membership.set(id, g.id);
    }
    titles.add(name);
    ids.add(g.id);
    groups.push({ id: g.id, name, dir: g.dir || '' });
  }
  return { groups, membership };
}

// DrillSpark reads membership from node declarations inside each subgraph.
export function writeGroups(lines, groups, rows, quote, define) {
  if (groups.length) lines.push('  %% rowOrder: ' + rows.map(row => row.id).join(','));
  for (const group of groups) {
    lines.push('  subgraph ' + group.id + ' [' + quote(group.name) + ']');
    if (group.dir) lines.push('    direction ' + group.dir);
    for (const row of rows) {
      if (row.group === group.id) lines.push('    ' + define(row));
    }
    lines.push('  end');
  }
}

export function assignGroups({ groups, rows }, start, names) {
  if (!names.length || start + names.length > rows.length) throw new ImportError('groupRows');
  const existing = new Map(groups.map(g => [g.name, g]));
  const taken = new Set([...rows, ...groups].map(item => item.id));
  let next = 1;
  for (const [offset, value] of names.entries()) {
    const row = rows[start + offset];
    const name = value.trim();
    if (!name) { row.group = ''; continue; }
    let group = existing.get(name);
    if (!group) {
      // A single-member group can be renamed without losing its ID or direction.
      const old = names.length === 1 && row.group && groups.find(g => g.id === row.group);
      if (old && !rows.some(r => r !== row && r.group === old.id)) {
        old.name = name;
        continue;
      }
      while (taken.has('g' + next)) next++;
      group = { id: 'g' + next++, name, dir: '' };
      groups.push(group);
      existing.set(name, group);
    }
    row.group = group.id;
  }
}

export function pruneGroups(sheet) {
  const used = new Set(sheet.rows.map(row => row.group));
  sheet.groups = sheet.groups.filter(group => used.has(group.id));
}
