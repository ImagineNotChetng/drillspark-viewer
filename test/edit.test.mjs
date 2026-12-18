import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { archiveProject, readProject } from '../src/project.js';
import { tableFor, change, blankPages, History, shapes } from '../src/edit.js';

const load = () => readProject(readdirSync('example').map(n => [n, readFileSync('example/' + n)]));
const decode = pages => readProject([['test.zip', archiveProject(pages)]]);
const raw = code => readProject([['flow.mmd', new TextEncoder().encode(code)]]);
const root = pages => tableFor(pages.get('root'));
const edit = (p, op) => change(p, 'root', op).pages;

test('every offered shape survives export and remains editable', () => {
  for (const shape of shapes) {
    const updated = edit(blankPages('登録'), { kind: 'shape', id: 'n1', shape });
    const next = edit(decode(updated), { kind: 'name', id: 'n1', name: '登録完了' });
    const [row] = root(decode(next)).rows;
    assert.equal(row.shape, shape);
    assert.equal(row.name, '登録完了');
  }
});

test('existing subgraphs retain direction, IDs, conditions, children and row order', () => {
  const code = 'flowchart LR\nsubgraph sales[営業部]\n direction TB\n A[受付] --> B[確認]\nend\nsubgraph ops[業務部]\n C[出荷]\nend\n B -->|承認| C';
  const input = readProject([['root.mmd', Buffer.from(code)], ['B.mmd', Buffer.from('flowchart TD\nX --> Y')]]);
  const renamed = edit(input, { kind: 'name', id: 'B', name: '決裁' });
  const moved = edit(renamed, { kind: 'group', id: 'B', names: ['業務部'] });
  const result = decode(moved);
  assert.deepEqual(root(result).groups, [
    { id: 'sales', name: '営業部', dir: 'TB' },
    { id: 'ops', name: '業務部', dir: '' },
  ]);
  assert.deepEqual(root(result).rows.map(r => r.group), ['sales', 'ops', 'ops']);
  assert.deepEqual(root(result).rows[1].links, [{ to: 'C', label: '承認', arrow: '-->' }]);
  assert.equal(result.get('B').label, '決裁');
  assert.equal(result.get('B').parent, 'root');
  assert.equal(root(result).direction, 'LR');
});

test('pasted departments group nonadjacent rows and can be dissolved without losing links', () => {
  const names = ['Input','Check','Resubmit','Record'];
  const title = 'Sales & "Support" #1';
  let p = edit(blankPages('Start'), { kind: 'paste', id: 'n1', names, groups: [title,'B',title,''] });
  const original = root(decode(p));
  assert.deepEqual(original.rows.map(r => r.name), names);
  assert.deepEqual(original.rows.map(r => r.group), ['g1','g2','g1','']);
  assert.equal(original.groups[0].name, title);
  assert.throws(() => edit(p, { kind: 'group', id: 'n4', names: ['X','Y'] }), /groupRows/);
  p = edit(p, { kind: 'group', id: 'n1', names: ['','B','',''] });
  assert.deepEqual(root(decode(p)).groups.map(g => g.name), ['B']);
  p = edit(p, { kind: 'group', id: 'n2', names: [''] });
  assert.equal(root(decode(p)).groups.length, 0);
  assert.deepEqual(root(p).rows.map(r => r.links), original.rows.map(r => r.links));
});

test('generated IDs never overwrite existing steps or groups and empty groups are pruned', () => {
  let p = raw('flowchart LR\nsubgraph n1[Dept]\n g1[Apply]\nend');
  p = edit(p, { kind: 'add', name: 'Inspect' });
  assert.equal(root(p).rows[1].id, 'n2');
  p = edit(p, { kind: 'group', id: 'n2', names: ['Dept 2'] });
  assert.equal(root(p).rows[1].group, 'g2');
  p = edit(p, { kind: 'delete', id: 'g1' });
  assert.deepEqual(root(decode(p)).groups.map(g => g.id), ['g2']);
});

test('unsupported group structures are not flattened or silently reassigned', () => {
  for (const body of [
    'subgraph Outer\nsubgraph Inner\nA --> B\nend\nend',
    'subgraph a[Team]\nA\nend\nsubgraph b[Team]\nB\nend',
    'subgraph a[Sales]\nA\nend\na --> B',
    'subgraph a\nA --> B\nend\nsubgraph b\nB --> C\nend',
  ]) {
    const p = raw('flowchart LR\n' + body);
    assert.equal(root(p), null);
    assert.equal(decode(p).get('root').code, 'flowchart LR\n' + body);
  }
});

test('an unrelated rename preserves empty labels, currency and branch conditions', () => {
  const pages = raw('flowchart TD\nA["#yen;100"] -->|#36;50| B[Start]\nC(( ))');
  const rows = root(decode(edit(pages, {kind:'name', id:'B', name:'Now'}))).rows;
  assert.equal(rows[0].name, '¥100');
  assert.equal(rows[0].links[0].label, '$50');
  assert.equal(rows[2].name, '');
  assert.equal(root(raw('flowchart TD\nA["<b>Bold</b>"] --> B')), null);
});

test('edits preserve parent IDs, conditional branches and untouched children', () => {
  const pages = load();
  const title = 'A "quoted" step & 10% < 20%';
  const next = edit(pages, { kind: 'name', id: 'approval', name: title });
  const reloaded = decode(next);
  assert.equal(reloaded.get('approval').label, title);
  assert.equal(reloaded.get('exception').parent, 'approval');
  assert.equal(reloaded.get('approval').code, pages.get('approval').code);
  assert.deepEqual(root(reloaded).rows[2], root(pages).rows[2]);
  assert.notEqual(pages.get('root').code, next.get('root').code);
});

test('add, choose shape, link multiple targets, delete and remove dangling links', () => {
  let pages = blankPages('First');
  pages = edit(pages, { kind: 'add', name: 'Second' });
  pages = edit(pages, { kind: 'add', name: 'Third' });
  assert.equal(root(pages).rows[1].links[0].to, 'n3');
  pages = edit(pages, { kind: 'shape', id: 'n1', shape: 'diamond' });
  const links = [{ to: 'n2', label: 'A | B' }, { to: 'n3', label: '"Other"' }];
  pages = edit(pages, { kind: 'links', id: 'n1', links });
  const row = root(decode(pages)).rows[0];
  assert.equal(row.shape, 'diamond');
  assert.deepEqual(row.links.map(({ to, label }) => ({ to, label })), links);
  assert.throws(() => edit(pages, {kind:'links', id:'n1', links:[{to:'x',label:''}]}), /target/);
  const result = edit(pages, { kind: 'delete', id: 'n2' });
  assert.deepEqual(root(result).rows[0].links.map(link => link.to), ['n3']);
});

test('new child has an independent unique ID and is editable after reload', () => {
  let pages = blankPages('Main');
  pages = edit(pages, {kind:'child', id:'n1', name:'Detail'});
  const { pages: next } = change(pages, 'n1', { kind: 'child', id: 'n2', name: 'Deeper' });
  const reloaded = decode(next);
  assert.deepEqual([...reloaded.keys()], ['root', 'n1', 'n2']);
  assert.equal(tableFor(reloaded.get('n2')).rows[0].id, 'n3');
  assert.throws(() => edit(pages, {kind:'delete', id:'n1'}), /lastRow/);
});

test('a single undo restores descendants and adjacent edges', () => {
  const pages = load();
  const history = new History();
  history.record(pages);
  const trimmed = edit(pages, {kind:'delete', id:'approval'});
  assert.deepEqual([...trimmed.keys()], ['root','quote','order']);
  const restored = history.move(trimmed, false);
  assert.deepEqual(restored, pages);
  assert.equal(restored.get('exception').parent, 'approval');
  assert.deepEqual(history.move(restored, true), trimmed);
});

test('a connected step is one edit and keeps the original group, branches and subflow', () => {
  const p = load();
  const old = root(p).rows.find(r => r.id === 'quote');
  const q = decode(edit(p, {kind:'successor', id:'quote', sourceName:'Estimate', name:'Check', label:'Optional'}));
  const rows = root(q).rows;
  const index = rows.findIndex(r => r.id === 'quote');
  const next = rows[index + 1];
  assert.equal(next.group, old.group);
  assert.equal(next.name, 'Check');
  assert.deepEqual(rows[index].links, [...old.links, {to:next.id, label:'Optional', arrow:'-->'}]);
  assert.equal(q.get('quote').label, 'Estimate');
  assert.equal(q.get('quote').code, p.get('quote').code);
  assert.equal(old.links.length, 1);
});

test('inserting before a step keeps every incoming edge label and style with the original source', () => {
  const p = raw('flowchart LR\nA["A"] -->|Yes| B["B"]\nA -.->|Maybe| B\nC ==>|Retry| B\nB --> D\n%% note[B]: Check this');
  const result = decode(edit(p, {kind:'before', id:'B', name:'New', shape:'doc'}));
  const rows = root(result).rows;
  const links = id => rows.find(r => r.id === id).links;
  assert.deepEqual(rows.map(r => r.id), ['A','n1','B','C','D']);
  assert.equal(rows[1].shape, 'doc');
  assert.deepEqual(links('A'), [
    {to:'n1',label:'Yes',arrow:'-->'}, {to:'n1',label:'Maybe',arrow:'-.->'},
  ]);
  assert.deepEqual(links('C'), [{to:'n1',label:'Retry',arrow:'==>'}]);
  assert.deepEqual(links('n1'), [{to:'B',label:'',arrow:'-->'}]);
  assert.equal(links('B')[0].to,'D');
  assert.equal(result.get('root').work.get('B').note, 'Check this');
  assert.equal(result.get('root').work.has('n1'),false);
});

test('a parallel step shares each incoming parent once and does not copy downstream paths', () => {
  const p = raw('flowchart TD\nA -->|Yes| B\nA -->|Later| B\nC --> B\nB --> D');
  const result = decode(edit(p,{kind:'parallel',id:'B',name:'Extra',label:'Also'}));
  const rows = root(result).rows;
  assert.deepEqual(rows.map(r => r.id), ['A','B','n1','C','D']);
  for (const id of ['A','C']) {
    const links = rows.find(r => r.id === id).links;
    assert.deepEqual(links.slice(0,-1), root(p).rows.find(r => r.id === id).links);
    assert.deepEqual(links.at(-1), {to:'n1',label:'Also',arrow:'-->'});
  }
  assert.deepEqual(rows[2].links,[]);
  const independent = edit(blankPages('First'),{kind:'parallel',id:'n1',name:'Second'});
  assert.deepEqual(root(decode(independent)).rows.map(r => r.links),[[],[]]);
});

test('history groups typing and clears abandoned redo states', () => {
  const history = new History();
  const focus = {};
  history.record('A',focus);
  history.record('AB',focus);
  assert.equal(history.move('ABC',false),'A');
  history.record('A',{});
  assert.equal(history.move('AX',true),null);
});

test('spreadsheet paste extends a flow and does not overwrite previous labels', () => {
  const pages = edit(blankPages('Start'), {kind:'add', name:'Temp'});
  const next = edit(pages, {kind:'paste',id:'n2',names:['Check','Ship','Done']});
  const rows = root(decode(next)).rows;
  assert.deepEqual(rows.map(r=>r.name), ['Start','Check','Ship','Done']);
  assert.deepEqual(rows.slice(0,-1).map(r=>r.links[0].to), ['n2','n3','n4']);
});

test('unrepresentable input is protected and the existing code stays intact', () => {
  const s = 'flowchart LR\nsubgraph One\nsubgraph Two\n A --> B\nend\nend';
  const pages = raw(s);
  assert.equal(root(pages), null);
  assert.throws(() => edit(pages, {kind:'name', id:'A', name:'Rename'}), /readOnly/);
  assert.equal(decode(pages).get('root').code,s);
});

test('edits respect size limits and treat diagram punctuation as one label', () => {
  const pages = blankPages('Sample');
  assert.throws(() => edit(pages, {kind:'name', id:'n1', name:'y'.repeat(140000)}), /limit/);
  const name = 'A["title"] --> Z; 25% off #1';
  const rows = root(decode(edit(pages,{kind:'name', id:'n1',name}))).rows;
  assert.equal(rows.length,1);
  assert.equal(rows[0].name,name);
});

test('preserve direction, styles of edges, and original IDs across a rename', () => {
  const pages = raw('flowchart LR\n3(["Start"]) -.-> 3_1[("Store")]\n3_1 ==> 3_2[["Review"]]');
  const row = root(decode(edit(pages,{kind:'name',id:'3_1',name:'Records'})));
  assert.equal(row.direction,'LR');
  assert.deepEqual(row.rows.map(r=>r.links[0]?.arrow),['-.->','==>',undefined]);
  assert.deepEqual(row.rows.map(r=>r.id),['3','3_1','3_2']);
});
