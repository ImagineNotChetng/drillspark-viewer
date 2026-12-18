import {test} from 'node:test';
import assert from 'node:assert/strict';
import {copyFileSync, linkSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, readdirSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve, dirname, basename} from 'node:path';
import {spawnSync} from 'node:child_process';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {run} from '../local/flows.mjs';
import {workspace} from '../local/storage.mjs';
import {commands} from '../local/schema.mjs';
import {archiveProject, readProject} from '../src/project.js';

const file = '受注 処理.zip';
const bytes = path => readFileSync(path);
function setup(t) {
  const temp = mkdtempSync(join(tmpdir(),'drillspark-test-'));
  t.after(() => {
    assert.equal(dirname(resolve(temp)),resolve(tmpdir()));
    assert.match(basename(temp),/^drillspark-test-[a-zA-Z0-9]{6}$/);
    rmSync(temp, {recursive:true, force:true});
  });
  const root = workspace(join(temp,'test flows'),true);
  const call = (command, params = {}) => run(root, command, {file,...params});
  return {root,temp,call};
}

test('CLI creates a ZIP, handles Unicode and JSON stdin, reports errors without touching the original',t => {
  const {root} = setup(t);
  const cli = (args,input) => spawnSync(process.execPath, ['bin/drillspark.mjs', ...args,'--root',root],
    {input, encoding:'utf8', timeout:15000});
  const made = cli(['create',file,'--name','見積受付','--duration','0']);
  assert.equal(made.status,0,made.stderr);
  const {id, revision} = JSON.parse(made.stdout);
  const updated = cli(['update','--json'],JSON.stringify({file,id,revision,cost:100,note:'1行目\n2行目'}));
  assert.equal(updated.status,0,updated.stderr);
  const conflict = cli(['add',file,'--id',id,'--name','Old','--revision',revision]);
  assert.notEqual(conflict.status,0);
  assert.match(conflict.stderr,/Revision changed/);
  const read = JSON.parse(cli(['read',file,'--id',id]).stdout);
  assert.equal(read.step.note, '1行目\n2行目');
  assert.equal(read.step.duration,0);
  assert.equal(read.step.cost,100);
});

test('edits, branch links, departments, missing values and ranking share the Viewer model',t => {
  const {call} = setup(t);
  const first = call('create',{name:'受注',group:'営業',shape:'stadium',duration:0});
  const second = call('add',{id:first.id,name:'確認',shape:'diamond',duration:10.5,label:'確認要',note:'社内用'});
  const other = call('add',{id:second.id,position:'parallel',name:'記録',cost:0});
  const review = call('add',{id:second.id,position:'before',name:'準備',group:'経理'});
  call('update',{id:other.id,links:[{to:review.id,label:'確定',arrow:'-.->'}]});
  const {rows,editable,normalized} = call('read');
  assert.ok(editable && normalized);
  assert.deepEqual(rows.map(r=>r.group),['営業','経理','営業','営業']);
  assert.equal(rows[0].links[0].to,review.id);
  assert.equal(rows[0].links[0].label,'確認要');
  assert.deepEqual(rows[3].links,[{to:review.id,label:'確定',arrow:'-.->'}]);
  const report = call('analyze');
  assert.equal(report.duration.missing,2);
  assert.deepEqual(report.duration.top.map(r=>r.duration),[10.5,0]);
  assert.equal(report.cost.missing,3);
  assert.doesNotMatch(JSON.stringify(report),/社内用/);
  assert.equal(call('read',{limit:2}).nextOffset,2);
  assert.equal(call('read',{offset:2}).rows[0].id,second.id);
  call('update',{id:second.id,note:'',duration:null,group:''});
  assert.equal(call('read',{id:second.id}).step.duration,null);
  assert.equal(call('read',{id:second.id}).step.group,'');
});

test('preview is read-only, scoped to one step and revision, and covers all nested levels',t => {
  const {call,root} = setup(t);
  const first = call('create',{name:'A'});
  const second = call('add',{id:first.id,name:'B',duration:12});
  const child = call('child',{id:second.id,name:'C'});
  const inner = call('child',{id:child.id,page:child.page,name:'D'});
  const original = bytes(join(root,file));
  const preview = call('delete',{id:second.id});
  assert.deepEqual(preview.childPages,[child.page,inner.page]);
  assert.equal(preview.connections,1);
  assert.equal(preview.childSteps,2);
  assert.equal(preview.hasWork,true);
  assert.equal(preview.deleted,false);
  assert.throws(()=>call('delete',{id:first.id,confirm:preview.confirm}),/confirmation/);
  assert.deepEqual(bytes(join(root,file)),original);
  call('update',{id:inner.id,page:inner.page,cost:2});
  assert.throws(()=>call('delete',{id:second.id,confirm:preview.confirm}),/confirmation/);
  const plan = call('delete',{id:second.id});
  const result = call('delete',{id:second.id,confirm:plan.confirm,revision:plan.revision});
  assert.equal(result.deleted,true);
  assert.equal(result.levels,1);
  assert.deepEqual(call('read').rows[0].links,[]);
  assert.throws(()=>call('delete',{id:first.id}),/Keep one/);
});

test('external sources normalize to a new file, preserving originals and unrecognized content',t => {
  const {root,call} = setup(t);
  const md = 'private text\n```mermaid\nflowchart TD\nA --> B\n%% note[A]: Check\n```';
  writeFileSync(join(root,'source.md'),md);
  call('import',{source:'source.md'});
  assert.equal(call('read').rows[0].note,'Check');
  assert.equal(readFileSync(join(root,'source.md'),'utf8'),md);
  const raw = archiveProject(readProject([['source.md',Buffer.from(md)]]));
  const copy = Buffer.from(raw);
  copy[10] ^= 1;
  writeFileSync(join(root,'external.zip'),copy);
  assert.equal(call('read',{file:'external.zip'}).normalized,false);
  assert.throws(()=>call('update',{file:'external.zip',id:'A',name:'New'}),/External ZIP/);
  call('import',{source:'external.zip',file:'clean.zip'});
  assert.deepEqual(bytes(join(root,'external.zip')),copy);
  assert.deepEqual(bytes(join(root,'clean.zip')),Buffer.from(raw));
});

test('reject invalid inputs, path escapes, links, stale writes, locks and overwrites',t => {
  const {call,root,temp} = setup(t);
  const {id} = call('create',{name:'A'});
  const original = bytes(join(root,file));
  for (const name of ['../secret.zip','..\\escape.zip','/tmp/other.zip','C:\\other.zip','bad:stream.zip',
    'LPT1.zip','bad.zip.txt','file.zip/other.zip','.hidden.zip','a\nb.zip']) {
    assert.throws(()=>call('create',{file:name,name:'A'}));
  }
  assert.throws(()=>call('create',{name:'B'}),{code:'EEXIST'});
  for (const fields of [{cost:-1},{name:''},{links:[{to:'unknown'}]},{extra:true},{shape:'bad'},{duration:'3x'}]) {
    assert.throws(()=>call('update',{id,...fields}));
  }
  assert.throws(()=>run(root,'read',{file,root:temp},true));
  const outside = join(temp,'outside.zip');
  writeFileSync(outside,original);
  linkSync(outside,join(root,'linked.zip'));
  assert.throws(()=>call('read',{file:'linked.zip'}),/regular files/);
  if (process.platform !== 'win32') {
    symlinkSync(outside,join(root,'link.zip'));
    assert.throws(()=>call('read',{file:'link.zip'}),/regular files/);
  }
  writeFileSync(join(root,file+'.lock'),'busy');
  assert.throws(()=>call('update',{id,cost:1}),/locked/);
  assert.deepEqual(run(root,'list',{}).files,[file]);
  assert.deepEqual(bytes(join(root,file)),original);
  assert.deepEqual(bytes(outside),original);
  assert.ok(!readdirSync(root).some(name=>name.endsWith('.tmp')));
});

test('real MCP stdio server lists tools and shares revisions with the local CLI', async t => {
  const {root,call} = setup(t);
  const client = new Client({name:'integration-test',version:'1'});
  const transport = new StdioClientTransport({command:process.execPath,
    args:[resolve('bin/drillspark.mjs'),'mcp','--root',root]});
  try {
    await client.connect(transport);
    const {tools} = await client.listTools();
    assert.deepEqual(tools.map(t=>t.name).sort(),Object.keys(commands).map(k=>'flow_'+k).sort());
    const invoke = (name,args) => client.callTool({name:'flow_'+name, arguments:args});
    const ok = async (name,args) => {
      const result = await invoke(name,args);
      assert.ok(!result.isError,result.content[0].text);
      return result.structuredContent;
    };
    const first = await ok('create',{file,name:'受注'});
    assert.deepEqual((await ok('list',{})).files,[file]);
    const second = await ok('add',{file,id:first.id,revision:first.revision,name:'確認',duration:5});
    const id = second.id;
    for (const args of [{file,id,name:'Old'}, {file,id,name:'Old',revision:first.revision},
      {file,id,revision:second.revision,cost:20,root:'..'}]) {
      assert.ok((await invoke('update',args)).isError);
    }
    const updated = await ok('update',{file,id,revision:second.revision,cost:10,note:'Project note'});
    assert.equal(call('read',{id}).step.cost,10);
    assert.equal((await ok('analyze',{file})).duration.top[0].duration,5);
    const child = await ok('child',{file,id,revision:updated.revision,name:'記録'});
    assert.equal((await ok('read',{file,page:id})).rows[0].name,'記録');
    const plan = await ok('delete',{file,id,revision:child.revision});
    const done = await ok('delete',{file,id,revision:plan.revision,confirm:plan.confirm});
    assert.equal(done.levels,1);
    assert.deepEqual(call('read').rows.map(r=>r.name),['受注']);
  } finally { await client.close(); }
});

test('both agent skills ship with the same local-only workflow', () => {
  assert.deepEqual(bytes('.agents/skills/drillspark-local/SKILL.md'),bytes('.claude/skills/drillspark-local/SKILL.md'));
});

test('project setup keeps existing client settings and writes only local paths', t => {
  const {root} = setup(t);
  const scripts = join(root,'scripts');
  mkdirSync(scripts);
  copyFileSync('scripts/setup.mjs',join(scripts,'setup.mjs'));
  const start = () => spawnSync(process.execPath,['scripts/setup.mjs'],{cwd:root,encoding:'utf8'});
  const first = start();
  assert.equal(first.status,0,first.stderr);
  assert.equal(start().status,0);
  const config = JSON.parse(readFileSync(join(root,'.mcp.json'),'utf8'));
  assert.equal(config.mcpServers['drillspark-local'].args.at(-1),join(root,'flows'));
  const custom = '[profiles.existing]\n';
  writeFileSync(join(root,'.codex/config.toml'),custom);
  assert.notEqual(start().status,0);
  assert.equal(readFileSync(join(root,'.codex/config.toml'),'utf8'),custom);
});
