import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {run} from '../local/flows.mjs';
import {workspace} from '../local/storage.mjs';

test('MCP imports a sample, revises it, and exports editable HTML for offline edits back into the CLI', async t => {
  mkdirSync('test-results',{recursive:true});
  const dir = workspace(mkdtempSync(resolve('test-results','agent-')));
  const source = 'sample.zip', file = '受注 管理.zip', output = '確認用.html';
  copyFileSync('dist/sample.zip',join(dir,source));
  const client = new Client({name:'viewer-test',version:'1'});
  const transport = new StdioClientTransport({command:process.execPath,
    args:[resolve('bin/drillspark.mjs'),'mcp','--root',dir]});
  t.after(async () => client.close());
  await client.connect(transport);
  async function call(name,args) {
    const result = await client.callTool({name:'flow_'+name,arguments:{file,...args}});
    assert.ok(!result.isError, result.content[0].text);
    return result.structuredContent;
  }
  const made = await call('import',{source});
  const note = 'Review\n</script> & 連絡する';
  const added = await call('add',{revision:made.revision,id:'submit',position:'before',
    name:'Validate',note,duration:10,cost:200});
  await call('html',{output});
  const html = readFileSync(join(dir,output),'utf8');
  assert.ok(!html.includes(note));
  assert.equal(made.levels,5);
  await assert.rejects(call('html',{output}), /already exists/);
  assert.equal(readFileSync(join(dir,output),'utf8'),html);
  const browser = await chromium.launch();
  const p = await browser.newPage({offline:true,viewport:{width:1380,height:860}});
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{ if (!/^(file|blob):/.test(r.url())) errors.push(r.url()); });
  t.after(async () => {
    await browser.close();
    assert.deepEqual(errors,[]);
  });
  p.setDefaultTimeout(8500);
  await p.goto(pathToFileURL(join(dir,output)).href);
  await p.waitForSelector('#diagram .node[data-id='+added.id+']');
  assert.equal(await p.textContent('#title'),'受注 管理');
  assert.equal(await p.textContent('#count'),'5');
  const selector = '[data-row='+added.id+'] .work-';
  assert.equal(await p.inputValue(selector+'note'),note);
  assert.equal(await p.inputValue(selector+'cost'),'200');
  await p.fill(selector+'duration','12.5');
  const save = p.waitForEvent('download');
  await p.click('#zip');
  await (await save).saveAs(join(dir,'reviewed.zip'));
  const result = run(dir,'read',{file:'reviewed.zip',id:added.id});
  assert.equal(result.normalized,true);
  assert.equal(result.step.duration,12.5);
  assert.equal(result.step.note,note);
  assert.equal(result.step.links[0].to,'submit');
  assert.equal(run(dir,'read',{file,id:added.id}).step.duration,10);
});
