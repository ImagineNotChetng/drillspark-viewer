import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanWork } from '../src/work.js';
import { readProject, archiveProject } from '../src/project.js';
import { blankPages, change, tableFor, displayCode, History } from '../src/edit.js';
import { unzipSync, strFromU8 } from 'fflate';

const file = (code, name = 'root.mmd') => [name, new TextEncoder().encode(code)];
const load = code => readProject([file(code)]);
const zipRoundtrip = p => readProject([['flow.zip', archiveProject(p)]]);
const get = (p, id) => p.get('root').work.get(id);
const update = (p, id, work) => change(p, 'root', {kind:'work', id, work}).pages;
const row = p => tableFor(p.get('root')).rows[0];

test('nonconsecutive grouped steps retain order, definitions, links and work in Markdown', () => {
  const p = load('flowchart TD\n  %% rowOrder: 1, 2, 3, missing, 2\n  subgraph sg_0 ["Sales"]\n    1["Start"]\n    3["Done"]\n  end\n  subgraph sg_1 ["Finance"]\n    2["Check"]\n  end\n  1 --> 2\n  2 --> 3\n  %% cost[2]: 15');
  assert.deepEqual(p.get('root').items.map(item => item.id), ['1','2','3']);
  assert.doesNotMatch(p.get('root').code, /missing/);
  const result = zipRoundtrip(update(p,'2',{note:'Verify'}));
  const { rows } = tableFor(result.get('root'));
  assert.deepEqual(rows.map(r => [r.id, r.group, r.links[0]?.to]), [
    ['1','sg_0','2'], ['2','sg_1','3'], ['3','sg_0',undefined],
  ]);
  assert.deepEqual(get(result,'2'),{cost:15, duration:null, note:'Verify'});
  const md = strFromU8(unzipSync(archiveProject(result))['root.md']);
  assert.ok(md.includes('%% rowOrder: 1,2,3\n'));
  assert.ok(md.includes('subgraph sg_1 ["Finance"]\n    2["Check"]\n  end'));
});

test('DrillSpark comments before and after grouped nodes survive without duplicating display suffixes', () => {
  const code = '%% duration[A]: 90\nflowchart TD\nsubgraph sg_0 ["Sales"]\n direction TB\n A["Review<br/>⏱ 1.5 hr<br/>💰 1,200 円"]\n %% cost[A]: 1200\n %% note[A]: Contract\\nConfirm date\n end\n A --> B\n %% note[absent]: unused';
  let p = readProject([file(code),file('```mermaid\nflowchart TD\nA1\n%% duration[A1]: 5 minutes\n```', 'A.md')]);
  assert.equal(p.get('A').label,'Review');
  assert.equal(p.get('A').work.get('A1').duration,5);
  assert.equal(p.get('root').work.size,1);
  assert.equal(row(p).name,'Review');
  p = change(p,'root',{kind:'group',id:'A',names:['Finance']}).pages;
  p = zipRoundtrip(change(p,'root',{kind:'name',id:'A',name:'Review 2'}).pages);
  assert.equal(p.get('A').label,'Review 2');
  assert.equal(get(p,'A').duration,90);
  assert.equal(get(p,'A').cost,1200);
  assert.equal(get(p,'A').note,'Contract\nConfirm date');
  assert.doesNotMatch(p.get('root').code, /⏱|💰|Confirm date|unused/);
  assert.equal(row(p).links[0].to,'B');
});

test('zero and unset differ, including after ZIP, undo and clearing the last field', () => {
  const initial = blankPages('One');
  const next = update(initial,'n1',{duration:'0',cost:'0.00',note:' two\nlines '});
  const history = new History();
  history.record(initial);
  assert.equal(get(initial,'n1'),undefined);
  assert.deepEqual(get(zipRoundtrip(next),'n1'),{duration:0,cost:0,note:'two\nlines'});
  const md = strFromU8(unzipSync(archiveProject(next))['root.md']);
  assert.ok(md.includes('%% duration[n1]: 0') && md.includes('%% cost[n1]: 0') && md.includes('%% note[n1]: two\\nlines'));
  assert.equal(get(history.move(next,false),'n1'),undefined);
  assert.deepEqual(get(history.move(initial,true),'n1'),get(next,'n1'));
  const noTime = update(next,'n1',{duration:''});
  assert.equal(get(noTime,'n1').duration,null);
  assert.equal(get(noTime,'n1').cost,0);
  assert.equal(get(zipRoundtrip(update(noTime,'n1',{note:'',cost:''})),'n1'), undefined);
});

test('deleting a step removes its details, including when a generated ID is reused', () => {
  let p = load('flowchart LR\nn1 --> n2\n%% note[n2]: old\n%% duration[n1]: 12');
  p = change(p,'root',{kind:'delete',id:'n2'}).pages;
  p = change(p,'root',{kind:'add',name:'Other'}).pages;
  assert.equal(get(p,'n2'),undefined);
  assert.equal(get(p,'n1').duration,12);
});

test('notes are data, never renderer settings, callbacks, markup or extra Markdown blocks', () => {
  const note = 'New\n%%{init: {}}%%\nclick A "ignored"\n<em>text</em>\nB --> C\nC:\\new\\path';
  const p = zipRoundtrip(update(blankPages('Check'),'n1',{note, duration:'1.25', cost:'1,250.50'}));
  assert.deepEqual(get(p,'n1'),{duration:1.25,cost:1250.5,note});
  assert.equal(p.get('root').items.length,1);
  assert.doesNotMatch(displayCode(p.get('root'), () => 'note'), /init|<em>|click |path/);
});

test('cleanWork reads Japanese and English minute suffixes', () => {
  for (const duration of [' 12.5 分 ', '12.5 MIN', '12.5 minutes']) {
    assert.equal(cleanWork({duration}).duration, 12.5, duration);
  }
});

test('cleanWork parses grouped yen amounts and rejects malformed grouping', () => {
  assert.equal(cleanWork({cost:'1,200 円'}).cost, 1200);
  assert.throws(() => cleanWork({cost:'12,00 円'}), {message:'badCost'});
});

test('invalid work values do not modify the valid state or accept partial updates', () => {
  const p = update(blankPages('Task'),'n1',{duration:20});
  for (const cost of ['-1', 'NaN','xyz','1e999', '12,34']) assert.throws(() => update(p,'n1',{cost}), /badCost/);
  assert.throws(() => update(p,'n1',{duration:'-2',note:'wrong'}), /badDuration/);
  assert.equal(get(p,'n1').duration,20);
  assert.equal(get(p,'n1').note,'');
  assert.throws(() => update(p,'n1',{note:'a'.repeat(131072)}), /limit/);
});
