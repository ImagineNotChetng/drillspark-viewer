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
  const s = 'flowchart LR\nsubgraph One\n A --> B\nend';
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
