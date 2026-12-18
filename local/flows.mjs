import { blankPages, change, descendants, tableFor } from '../src/edit.js';
import { emptyWork } from '../src/work.js';
import { schema, edits } from './schema.mjs';
import { check, listFiles, load, packageFlow, digest, commit, exportHtml } from './storage.mjs';

function inspect(pages, pageId) {
  const page = pages.get(pageId);
  check(page, 'Unknown level. Use read on root to list levels.');
  const sheet = tableFor(page);
  const groups = new Map(sheet?.groups.map(g => [g.id, g.name]));
  const data = sheet?.rows || page.items.map(item => ({id:item.id, name:item.title}));
  const rows = data.map(row => ({
    ...row, ...(sheet && {group:groups.get(row.group) || ''}),
    ...(page.work.get(row.id) ?? emptyWork),
    child:row.id !== 'root' && pages.has(row.id) ? row.id : null,
  }));
  return {rows, editable:Boolean(sheet), direction:sheet?.direction};
}

function getRow(rows, id) {
  const row = rows.find(r => r.id === id);
  check(row, 'Unknown step on this level. Use read first.');
  return row;
}

function read(pages, view, args) {
  const {rows, ...meta} = view;
  const levels = [...pages.values()].map(p => ({page:p.id, parent:p.parent, name:p.label, count:p.items.length}));
  if (args.id) return {...meta, step:getRow(rows, args.id)};
  const {offset = 0, limit = 50} = args;
  const next = offset + limit;
  return {...meta, levels, count:rows.length, rows:rows.slice(offset, next),
    nextOffset:next < rows.length ? next : null};
}

function analyze(rows, limit = 5) {
  function rank(key) {
    const known = rows.filter(row => row[key] !== null);
    const top = known.sort((a,b) => b[key] - a[key]).slice(0, limit)
      .map(row => ({id:row.id, name:row.name, [key]:row[key]}));
    return {missing:rows.length - known.length, top};
  }
  return {steps:rows.length, duration:rank('duration'), cost:rank('cost')};
}

function patch(pages, page, id, args) {
  const row = getRow(inspect(pages, page).rows, id);
  const work = Object.fromEntries(['duration','cost','note'].filter(k => k in args).map(k => [k,args[k]]));
  const name = args.name ?? row.name, group = args.group ?? row.group, shape = args.shape ?? row.shape;
  const properties = {name, group, shape};
  if (args.links) {
    const links = args.links.map(link => ({...link, label:link.label || ''}));
    return change(pages, page, {kind:'links', id, links, properties, work}).pages;
  }
  return change(pages, page, {kind:'work', id, properties, work}).pages;
}

function removePlan(pages, rows, page, row, file, revision) {
  check(rows.length > 1, 'Keep one step in each flow.');
  const childPages = descendants(pages, row.id);
  const connections = rows.reduce((n, r) =>
    n + r.links.filter(link => r === row || link.to === row.id).length, 0);
  return {name:row.name, connections, childPages, childSteps:childPages.reduce((n, id) =>
    n + pages.get(id).items.length, 0), hasWork:pages.get(page).work.has(row.id),
    confirm:digest(JSON.stringify([file, revision, page, row.id]))};
}

function save(root, file, pages, page, id, previous) {
  const bytes = packageFlow(pages);
  commit(root, file, bytes, previous);
  return {file, revision:digest(bytes), page, id, levels:pages.size, steps:pages.get(page).items.length};
}

export function run(root, command, input, mcp = false) {
  const args = schema(command, mcp).parse(input);
  const {file, page = 'root', id, name} = args;
  if (command === 'list') return {files:listFiles(root)};
  if (command === 'import') return save(root, file, load(root, args.source, 'source').pages, 'root');
  if (command === 'create') {
    const pages = patch(blankPages(name), 'root', 'n1', args);
    return save(root, file, pages, 'root', 'n1');
  }
  const {pages, revision, normalized} = load(root, file);
  const meta = {file, revision, page, normalized};
  if (command === 'html') {
    exportHtml(root, file, args.output, pages);
    return {...meta, output:args.output, levels:pages.size};
  }
  const view = inspect(pages, page);
  if (command === 'read') return {...meta, ...read(pages, view, args)};
  if (command === 'analyze') return {...meta, ...analyze(view.rows, args.limit)};
  check(edits.has(command) && view.editable, 'View-only level.');
  check(normalized, 'External ZIP. Use import to create a normalized copy before editing.');
  check(!args.revision || revision === args.revision, 'Revision changed. Read the project again.');
  const row = getRow(view.rows, id);
  if (command === 'delete') {
    const plan = removePlan(pages, view.rows, page, row, file, revision);
    if (args.confirm === undefined) return {...meta, id, deleted:false, ...plan};
    check(args.confirm === plan.confirm, 'Invalid or stale confirmation. Preview deletion again.');
    const next = change(pages, page, {kind:'delete', id}).pages;
    return {...save(root, file, next, page, id, revision), deleted:true};
  }
  if (command === 'child') {
    const next = change(pages, page, {kind:'child', id, name});
    const first = next.pages.get(next.pageId).items[0].id;
    return save(root, file, next.pages, next.pageId, first, revision);
  }
  if (command === 'update') {
    check(Object.keys(args).some(k => !['file','page','id','revision'].includes(k)), 'Supply a field to update.');
    return save(root, file, patch(pages, page, id, args), page, id, revision);
  }
  const {position = 'after', label, shape} = args;
  const parent = view.rows.some(r => r.links.some(link => link.to === id));
  check(!label || position === 'after' || (position === 'parallel' && parent), 'No branch to label here.');
  const kind = position === 'after' ? 'successor' : position;
  const next = change(pages, page, {kind, id, name, label, shape});
  const result = patch(next.pages, page, next.rowId, args);
  return save(root, file, result, page, next.rowId, revision);
}
