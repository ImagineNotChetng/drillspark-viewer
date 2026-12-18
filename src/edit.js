import { parseFlowchart } from '@mermaid-js/diagram-flowchart/language';
import { ImportError, reviseProject, labelText as text } from './project.js';
import { readGroups, writeGroups, assignGroups, pruneGroups } from './groups.js';
import { setWork, stepName, ordered } from './work.js';

const brackets = {
  square: ['[', ']'], diamond: ['{', '}'], stadium: ['([', '])'],
  round: ['(', ')'], cylinder: ['[(', ')]'], subroutine: ['[[', ']]'],
  lean_right: ['[/', '/]'], circle: ['((', '))'], hexagon: ['{{', '}}'],
  doc: ['@{ shape: doc, label: ', ' }'],
};
export const shapes = Object.keys(brackets);

function quoted(label) {
  const encoded = label.replace(/[&#"`%<>]/g, c => ({
    '&': '#amp;', '#': '#35;', '"': '#quot;', '`': '#96;', '%': '#37;', '<': '#lt;', '>': '#gt;',
  })[c]);
  return '"' + encoded.replace(/#lt;br\s*\/?#gt;/gi, '<br/>') + '"';
}

const arrows = {
  arrow_point: { normal: '-->', thick: '==>', dotted: '-.->' },
  arrow_open: { normal: '---', thick: '===', dotted: '-.-' },
  double_arrow_point: { normal: '<-->', thick: '<==>', dotted: '<-.->' },
};

const hasMarkup = s => /<\/?(?!br\s*\/?>)[a-z][^>]*>/i.test(s);
function supported(m) {
  if (m.accTitle || m.accDescr || m.links.length || m.callbacks.length) return false;
  return m.vertices.every(v => /^[a-zA-Z0-9_-]{1,200}$/.test(v.id)
    && shapes.includes(v.type || 'square') && v.labelType !== 'markdown' && !hasMarkup(v.text)
    && !v.classes.length && !Object.keys(v.props).length && !v.styles.length
    && (!v.metadata || (v.type === 'doc' && Object.keys(v.metadata).every(k => k === 'label' || k === 'shape'))))
    && m.edges.every(e => !e.isUserDefinedId && e.length === 1 && !e.classes.length
      && e.labelType !== 'markdown' && !hasMarkup(e.text) && arrows[e.type]?.[e.stroke]);
}

function fromModel(m, code, work) {
  const grouping = readGroups(m);
  if (!grouping) return null;
  const rows = m.vertices.map(v => ({
    id: v.id, name: stepName(text(v.text ?? v.id), work?.get(v.id)), shape: v.type || 'square', links: [],
    group: grouping.membership.get(v.id) || '',
  }));
  const index = new Map(rows.map(row => [row.id, row]));
  for (const e of m.edges) {
    index.get(e.start).links.push({ to: e.end, label: text(e.text || ''), arrow: arrows[e.type][e.stroke] });
  }
  return { direction: m.direction, rows: ordered(rows, code), groups: grouping.groups };
}

function serialize({ direction, rows, groups = [] }) {
  const lines = ['flowchart ' + (direction === 'TB' ? 'TD' : direction)];
  function define({ id, name, shape }) {
    const [left, right] = brackets[shape];
    const label = shape === 'doc' ? JSON.stringify(name) : name ? quoted(name) : ' ';
    return id + left + label + right;
  }
  for (const row of rows) if (!row.group) lines.push('  ' + define(row));
  writeGroups(lines, groups, rows, quoted, define);
  for (const row of rows) {
    for (const { to, label, arrow } of row.links) {
      const condition = label ? '|' + quoted(label) + '|' : '';
      lines.push('  ' + row.id + ' ' + arrow + condition + ' ' + to);
    }
  }
  return lines.join('\n');
}

function matches(sheet, code) {
  const { model, diagnostics } = parseFlowchart(code, { maxNodes: 500, maxEdges: 800 });
  return !diagnostics.some(d => d.severity === 'error') && supported(model)
    && JSON.stringify(sheet) === JSON.stringify(fromModel(model, code));
}

// A diagram is editable only if normalizing it preserves every row and link.
const sheets = new WeakMap();
export function tableFor(page) {
  if (!sheets.has(page)) {
    const { model } = parseFlowchart(page.code, { maxNodes: 500, maxEdges: 800 });
    const sheet = supported(model) ? fromModel(model, page.code, page.work) : null;
    sheets.set(page, sheet && matches(sheet, serialize(sheet)) ? sheet : null);
  }
  return sheets.get(page);
}

export function displayCode(page, summary) {
  if (!page.work.size) return page.code;
  const sheet = tableFor(page);
  if (!sheet) return page.code;
  const rows = sheet.rows.map(row => {
    const info = page.work.get(row.id);
    if (!info) return row;
    return { ...row, name: row.name + '<br/>' + summary(info) };
  });
  return serialize({ ...sheet, rows });
}

function idsFor(pages, groups = []) {
  const taken = new Set(['root', ...groups.map(g => g.id)]);
  for (const page of pages.values()) {
    for (const node of page.items) taken.add(node.id);
  }
  let i = 1;
  return () => {
    while (taken.has('n' + i)) i++;
    return 'n' + i++;
  };
}

function step(id, name) {
  return { id, name, shape: 'square', links: [], group: '' };
}

export function blankPages(firstLabel) {
  return reviseProject(new Map(), [['root', serialize({ direction: 'TB', rows: [step('n1', firstLabel)] })]]);
}

export function descendants(pages, id) {
  if (id === 'root' || !pages.has(id)) return [];
  return [id, ...pages.get(id).children.flatMap(child => descendants(pages, child.id))];
}

function replaceLinks(rows, row, links) {
  row.links = links.map(link => {
    if (!rows.some(item => item.id === link.to)) throw new ImportError('target');
    return { to: link.to, label: link.label.trim(), arrow: link.arrow || '-->' };
  });
}

function append(rows, nextId, name) {
  if (rows.length >= 500) throw new ImportError('limit');
  const last = rows.at(-1);
  const id = nextId();
  if (!last.links.length) last.links.push({ to: id, label: '', arrow: '-->' });
  rows.push(step(id, name));
  return id;
}

function insertStep(rows, index, id, op) {
  if (!op.name.trim() || (op.shape && !shapes.includes(op.shape))) throw new ImportError('syntax');
  if (rows.length >= 500) throw new ImportError('limit');
  const source = rows[index];
  if (op.sourceName) source.name = op.sourceName;
  const next = step(id, op.name.trim());
  next.shape = op.shape || 'square';
  next.group = source.group;
  const connect = parent => parent.links.push({ to: id, label: op.label?.trim() || '', arrow: '-->' });
  if (op.kind === 'before') {
    // Retarget every incoming edge, including multiple conditions from one parent.
    for (const parent of rows) {
      for (const link of parent.links) if (link.to === source.id) link.to = id;
    }
    next.links.push({ to: source.id, label: '', arrow: '-->' });
  } else if (op.kind === 'parallel') {
    for (const parent of rows) if (parent.links.some(link => link.to === source.id)) connect(parent);
  } else connect(source);
  rows.splice(op.kind === 'before' ? index : index + 1, 0, next);
  return id;
}

function apply(sheet, op, edits, pages) {
  const { rows } = sheet;
  const nextId = idsFor(pages, sheet.groups);
  if (op.kind === 'add') return append(rows, nextId, op.name);
  const index = rows.findIndex(row => row.id === op.id);
  const row = rows[index];
  if (!row) throw new ImportError('target');
  if (op.properties) {
    const { name, shape, group } = op.properties;
    if (!shapes.includes(shape)) throw new ImportError('syntax');
    row.name = name.trim() || row.id;
    row.shape = shape;
    assignGroups(sheet, index, [group]);
  }
  switch (op.kind) {
    case 'work':
      break;
    case 'before':
    case 'parallel':
    case 'successor':
      return insertStep(rows, index, nextId(), op);
    case 'name':
      row.name = op.name.trim() || row.id;
      break;
    case 'group':
      assignGroups(sheet, index, op.names);
      break;
    case 'shape':
      if (!shapes.includes(op.shape)) throw new ImportError('syntax');
      row.shape = op.shape;
      break;
    case 'links':
      replaceLinks(rows, row, op.links);
      break;
    case 'paste':
      op.names.forEach((name, offset) => {
        const item = rows[index + offset];
        if (item) item.name = name;
        else append(rows, nextId, name);
      });
      if (op.groups) assignGroups(sheet, index, op.groups);
      break;
    case 'delete':
      if (rows.length === 1) throw new ImportError('lastRow');
      rows.splice(index, 1);
      for (const item of rows) item.links = item.links.filter(link => link.to !== op.id);
      for (const id of descendants(pages, op.id)) edits.set(id, null);
      break;
    default: throw new ImportError('syntax');
  }
  return row.id;
}

export function change(pages, pageId, op) {
  const sheet = structuredClone(tableFor(pages.get(pageId)));
  if (!sheet) throw new ImportError('readOnly');
  if (op.kind === 'child') {
    if (!sheet.rows.some(r => r.id === op.id) || pages.has(op.id)) throw new ImportError('ambiguous');
    const code = serialize({ direction: 'TB', rows: [step(idsFor(pages)(), op.name)] });
    return { pages: reviseProject(pages, [[op.id, code]]), pageId: op.id };
  }
  const edits = new Map();
  const rowId = apply(sheet, op, edits, pages);
  pruneGroups(sheet);
  edits.set(pageId, serialize(sheet));
  const work = new Map(pages.get(pageId).work);
  if (op.work) setWork(work, op.id, op.work);
  if (op.kind === 'delete') work.delete(op.id);
  const next = reviseProject(pages, edits, new Map([[pageId, work]]));
  if (!matches(sheet, next.get(pageId).code)) throw new ImportError('unsupportedText');
  sheets.set(next.get(pageId), sheet);
  return { pages: next, pageId, rowId };
}

export class History {
  past = [];
  future = [];
  group = null;
  record(snapshot, group) {
    if (!group || group !== this.group) {
      this.past.push(snapshot);
      if (this.past.length > 60) this.past.shift();
    }
    this.group = group;
    this.future = [];
  }
  move(current, redo) {
    const [from, to] = redo ? [this.future, this.past] : [this.past, this.future];
    if (!from.length) return null;
    this.group = null;
    to.push(current);
    return from.pop();
  }
}
