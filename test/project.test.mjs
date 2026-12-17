import test from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { readdirSync, readFileSync } from 'node:fs';
import { archiveProject, readProject, openFiles } from '../src/project.js';

const md = code => strToU8('# title\r\n```mermaid\r\nflowchart TD\r\n' + code + '\r\n```\r\n');
const load = files => readProject([['project.zip', zipSync(files)]]);
const sample = () => readProject(readdirSync('example').map(name => [name, readFileSync('example/' + name)]));

test('example survives a ZIP round trip including the third level', () => {
  const pages = sample();
  assert.equal(pages.size, 5);
  assert.equal(pages.get('exception').parent, 'approval');
  assert.deepEqual(readProject([['demo.zip', archiveProject(pages)]]), pages);
});

test('works with ZIP STORE, numeric IDs, a source-only child, and no Markdown link', () => {
  const entries = {
    'export/root.md': md('3[["Child"]] --> 2["Other"]'),
    'export/3.md': md('3_2(["Leaf"]) --> 3_1'),
    'export/3_2.md': md('3_2_1["Inside"]'),
    'export/readme.txt': strToU8('ignored'),
  };
  const pages = readProject([['demo.ZIP', zipSync(entries, { level: 0 })]]);
  assert.equal(pages.get('3').label, 'Child');
  assert.equal(pages.get('3_2').parent, '3');
});

test('only exact vertex IDs count, including disconnected nodes and hyphens', () => {
  const pages = load({
    'root.md': md('11["1"] -->|leaf| 2\nA-x["OK"]'),
    'A-x.md': md('3 --> 4'),
  });
  assert.deepEqual(pages.get('root').children.map(c => c.id), ['A-x']);
  assert.throws(() => load({ 'root.md': md('11["1"] --> 2'), '1.md': md('x') }), /orphan/);
});

test('single file input, non-ASCII file names and multi-file projects', async () => {
  const standalone = await openFiles([new File(['graph LR\n A --> B'], '図.mmd')]);
  assert.equal(standalone.get('root').items.length, 2);
  const pages = readProject([['root.md', md('A')], ['A.md', md('B')]]);
  assert.equal(pages.get('A').parent, 'root');
});

test('strip generated callbacks, comments and diagram styles', () => {
  const pages = load({ 'root.md': md('%% note[1]: internal\n1["Start"] --> 2\n  click 1 call onMermaidClick("1")\n  class 1 drillDown;\nstyle 1 fill:red;') });
  assert.equal(pages.get('root').code, 'flowchart TD\n1["Start"] --> 2');
});

test('a cycle or ambiguous parent is rejected', () => {
  assert.throws(() => load({ 'root.md': md('A'), 'A.md': md('B'), 'B.md': md('A') }), /cycle/);
  assert.throws(() => load({ 'root.md': md('A --> B'), 'A.md': md('B'), 'B.md': md('C') }), /ambiguous/);
});

test('invalid archives, folders, or duplicate identifiers are rejected', () => {
  assert.throws(() => readProject([['bad.zip', strToU8('broken')]]), /archive/);
  assert.throws(() => load({ 'x.md': md('A') }), /missingRoot/);
  assert.throws(() => load({ 'root.md': md('A'), '../A.md': md('B') }), /path/);
  assert.throws(() => load({ 'root.md': md('A'), 'd/A.md': md('B') }), /path/);
  assert.throws(() => readProject([['root.md', md('A')], ['root.md', md('B')]]), /duplicate/);
});

test('bound input before loading and decompression', async () => {
  await assert.rejects(openFiles([{ size: 5 * 1024 * 1024 }]), /limit/);
  assert.throws(() => load({ 'root.md': new Uint8Array(140000) }), /limit/);
  assert.throws(() => load(Object.fromEntries(Array.from({ length: 257 }, (_, i) => [i + '.md', md('A')]))), /limit/);
});

test('reject empty, unsupported, ambiguous and malformed diagrams', () => {
  for (const source of ['A[', '', 'A --> B\n%%{init: {}}%%']) {
    assert.throws(() => load({ 'root.md': md(source) }), /syntax|directive/);
  }
  assert.throws(() => load({ 'root.md': strToU8('plain text') }), /block/);
  assert.throws(() => load({ 'root.md': new Uint8Array([...md('A'), ...md('B')]) }), /block/);
  assert.throws(() => load({ 'root.md': Uint8Array.of(0xff) }), /encoding/);
});

test('ordinary labels and discarded comments are not configuration', () => {
  const pages = load({ 'root.md': md('1["URL (Client)"] --> 2["icon: update"]\n%% note[1]: example %%{init}%%') });
  assert.equal(pages.get('root').items.length, 2);
  assert.throws(() => load({ 'root.md': md('1@{ img: "ref" }') }), /directive/);
});

test('preserve adjacent statements and semicolons in labels when removing styles', () => {
  const pages = load({
    'root.md': md('A["Quote; send"]\nstyle A fill:green; B["Ship"]; classDef custom fill:red; class B custom;'),
    'B.md': md('B1'),
  });
  assert.equal(pages.get('B').label, 'Ship');
  assert.doesNotMatch(pages.get('root').code, /custom|green/);
  assert.match(pages.get('root').code, /Quote; send/);
});

test('normalize escaped line breaks in exported Windows notes', () => {
  const note = 'first\r\\nsecond';
  const pages = load({ 'root.md': md('A["Ship"]\n %% note[A]: ' + note + '\n click A call onMermaidClick("A") "' + note + '"') });
  assert.equal(pages.get('root').code, 'flowchart TD\nA["Ship"]');
});

test('a subgraph ID is not a step even when it connects to another node', () => {
  assert.throws(() => load({
    'root.md': md('subgraph sg_0 ["Sales"]\n A --> B\n end\n sg_0 --> C'),
    'sg_0.md': md('X --> Y'),
  }), /orphan/);
});

test('report Mermaid node and edge limits separately from syntax errors', () => {
  const nodes = n => md(Array.from({length:n}, (_, i) => 'N' + i).join('\n'));
  assert.equal(load({ 'root.md': nodes(500) }).get('root').items.length, 500);
  assert.throws(() => load({ 'root.md': nodes(501) }), /limit/);
  assert.throws(() => load({ 'root.md': md('A --> B\n'.repeat(801)) }), /limit/);
});
