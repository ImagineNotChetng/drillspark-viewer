import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const viewer = pathToFileURL('dist/DrillSpark-Viewer.html').href;
const cell = (key, id = 'quote') => '[data-row="' + id + '"] .work-' + key;
const node = (id = 'quote') => '#diagram .node[data-id="' + id + '"]';
const saved = file => pathToFileURL('test-results/' + file).href;

async function start(t, mobile = false) {
  mkdirSync('test-results', {recursive:true});
  const browser = await (mobile ? webkit : chromium).launch();
  const p = await browser.newPage({offline:true,viewport:{width:mobile ? 390 : 1380,height:860}});
  p.setDefaultTimeout(8500);
  const issues = [];
  p.on('pageerror', err => issues.push(err.message));
  p.on('request', req => { if (!/^(file:|blob:)/.test(req.url())) issues.push(req.url()); });
  t.after(async () => {
    await browser.close();
    assert.deepEqual(issues,[]);
  });
  await p.goto(viewer);
  if (mobile) await p.click('#view-table');
  await p.click('#work-view');
  await p.waitForSelector(cell('duration'));
  return p;
}

async function download(p, selector, file) {
  const pending = p.waitForEvent('download');
  await p.click(selector);
  await (await pending).saveAs('test-results/' + file);
}

test('edit work in the table and diagram, then undo and restore the saved HTML', async t => {
  const p = await start(t);
  await p.fill(cell('duration'),'17.5');
  await p.fill(cell('cost'),'1,250');
  await p.fill(cell('note'),'Only for review\nOwner approval');
  await p.waitForSelector(node() + ' title', {state:'attached'});
  await p.waitForFunction(() => document.querySelector('g[data-id=quote] title')?.textContent.includes('Owner approval'));
  await p.click('#direct');
  await p.click(node());
  assert.equal(await p.inputValue('#quick-duration'),'17.5');
  assert.equal(await p.inputValue('#quick-cost'),'1250');
  assert.equal(await p.inputValue('#quick-note'),'Only for review\nOwner approval');
  await p.fill('#source-label', 'Offer');
  await p.fill('#quick-duration','25');
  await p.fill('#quick-cost','0');
  await p.fill('#quick-note','Read file\nAsk finance');
  await p.fill('#quick-group','Office');
  await p.selectOption('#quick-shape','round');
  await p.click('#quick-submit');
  await p.waitForSelector(node() + '[data-kind=round]');
  assert.equal(await p.inputValue(cell('duration')),'25');
  assert.equal(await p.inputValue(cell('cost')),'0');
  assert.equal(await p.inputValue(cell('note')),'Read file\nAsk finance');
  assert.equal(await p.textContent('#tree [data-page=quote]'),'Offer');
  assert.equal(await p.inputValue('[data-row=quote] .group-field'),'Office');
  await p.click('#undo');
  assert.equal(await p.inputValue(cell('duration')),'17.5');
  assert.equal(await p.inputValue(cell('note')),'Only for review\nOwner approval');
  await p.click('#redo');
  await p.click('#save');
  await download(p,'#confirm .primary','work-edited.html');
  await p.goto(saved('work-edited.html'));
  await p.click('#work-view');
  assert.equal(await p.inputValue(cell('cost')),'0');
  assert.equal(await p.inputValue(cell('note')),'Read file\nAsk finance');
  await p.click(node());
  await p.waitForSelector(cell('note','q1'));
  assert.equal(await p.inputValue(cell('note','q1')),'');
});

test('invalid numbers are rejected and image export never includes note contents', async t => {
  const p = await start(t);
  await p.fill(cell('note','standard'),'Private line <img> not for sharing');
  await p.dblclick(node('standard'));
  await p.fill('#quick-duration','-10');
  await p.click('#quick-submit');
  await p.waitForSelector('#quick-error');
  assert.equal(await p.inputValue(cell('duration','standard')),'10');
  await p.keyboard.press('Escape');
  await p.click('#export-image');
  await download(p,'#save-svg','work-image.svg');
  const svg = readFileSync('test-results/work-image.svg','utf8');
  assert.doesNotMatch(svg,/Private line|not for sharing|<title|aria-label/);
  assert.match(svg,/10分/);
  assert.match(svg,/500/);
});

test('mobile editing in both directions, clearing a field and reloading a ZIP', async t => {
  const p = await start(t,true);
  await p.fill(cell('duration'),'9');
  await p.fill(cell('note'),'Draft');
  await p.click('#view-graph');
  await p.click('#direct');
  await p.click(node());
  assert.equal(await p.inputValue('#quick-duration'),'9');
  await p.fill('#quick-duration','');
  await p.fill('#quick-cost','750.5');
  await p.fill('#quick-note','Verified\nReady');
  await p.click('#quick-submit');
  await p.click('#view-table');
  assert.equal(await p.inputValue(cell('duration')),'');
  assert.equal(await p.inputValue(cell('cost')),'750.5');
  assert.equal(await p.inputValue(cell('note')),'Verified\nReady');
  await p.click('#menu');
  await download(p,'#zip','work-mobile.zip');
  await p.click('#close');
  await p.setInputFiles('#choose','test-results/work-mobile.zip');
  await p.waitForFunction(() => document.getElementById('title').textContent === 'work-mobile');
  assert.equal(await p.inputValue(cell('duration')),'');
  assert.equal(await p.inputValue(cell('cost')),'750.5');
  assert.equal(await p.inputValue(cell('note')),'Verified\nReady');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth),390);
});
