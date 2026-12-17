import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const entry = 'https://editor.test/';
const getUrl = file => pathToFileURL('test-results/' + file).href;
const step = key => '[data-row="' + key + '"] .step-field';
const node = key => '#diagram .node[data-id="' + key + '"]';

async function launch(t, engine = chromium, width = 1380) {
  mkdirSync('test-results', { recursive: true });
  const browser = await engine.launch();
  const ctx = await browser.newContext({ viewport: { width, height: 860 } });
  const issues = [];
  await ctx.route('**/*', route => {
    const url = route.request().url().split('#')[0];
    if (url === entry) return route.fulfill({path:'dist/DrillSpark-Viewer.html', contentType:'text/html'});
    if (/^(file:|blob:)/.test(url)) return route.continue();
    issues.push(url);
    return route.abort();
  });
  ctx.on('page', page => page.on('pageerror', err => issues.push(err.message)));
  ctx.setDefaultTimeout(9000);
  t.after(async () => {
    await browser.close();
    assert.deepEqual(issues, []);
  });
  const p = await ctx.newPage();
  await p.goto(entry);
  await p.waitForSelector('#direct:enabled', { state: 'attached' });
  return p;
}

async function download(page, button, path) {
  const pending = page.waitForEvent('download');
  await page.click(button);
  await (await pending).saveAs('test-results/' + path);
}

test('edit in the diagram and connect another branch, preserving existing paths and undo', async t => {
  const p = await launch(t);
  await p.dblclick(node('review'));
  await p.fill('#source-label','Price');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#diagram text:text-is("Price")');
  assert.equal(await p.inputValue(step('review')), 'Price');
  await p.click('#direct');
  await p.click(node('quote'));
  await p.fill('#source-label','Estimate');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#diagram text:text-is("Estimate")');
  assert.equal(await p.textContent('#tree [data-page=quote]'),'Estimate');
  await p.click(node('review'));
  await p.click('#next-step');
  await p.fill('#new-label','Custom approval');
  await p.fill('#new-condition','Over limit');
  await p.click('#quick-submit');
  await p.waitForSelector('#diagram text:text-is("Over limit")');
  assert.equal(await p.inputValue(step('n1')),'Custom approval');
  assert.equal(await p.inputValue('[data-row=n1] .group-field'), await p.inputValue('[data-row=review] .group-field'));
  await p.click('[data-row=review] .destination');
  assert.equal(await p.locator('#link-rows select').count(),4);
  await p.keyboard.press('Escape');
  await p.click('#undo');
  await p.waitForSelector(node('n1'), {state:'detached'});
  assert.equal(await p.locator(step('n1')).count(),0);
  await p.press(step('quote'),'Control+ArrowDown');
  await p.waitForSelector('#new-label');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#rows tr').count(),9);
  await p.click('#direct');
  await p.click(node('quote'));
  await p.waitForSelector(node('q1'));
});

test('browser draft is opt-in, restores a subflow, stops on file changes and can be erased', async t => {
  const p = await launch(t);
  await p.fill(step('quote'), 'Local quote');
  assert.deepEqual(await p.evaluate(async () => await indexedDB.databases()), []);
  await p.click('#draft');
  await p.click('#enable-draft');
  await p.waitForSelector('#draft[data-status=savedDraft]');
  await p.click(node('quote'));
  await p.fill(step('q1'), 'Local detail');
  await p.waitForSelector('#dirty', { state: 'hidden' });
  await p.reload();
  await p.waitForSelector('#draft[data-status=restore]');
  assert.notEqual(await p.inputValue(step('quote')), 'Local quote');
  await p.click('#draft');
  await p.click('#restore-draft');
  await p.waitForSelector('#draft[data-status=savedDraft]');
  assert.equal(await p.inputValue(step('q1')), 'Local detail');
  await p.click('#back');
  await p.waitForSelector(step('quote'));
  assert.equal(await p.inputValue(step('quote')), 'Local quote');
  await p.setInputFiles('#choose', 'dist/sample.zip');
  await p.waitForFunction(() => document.querySelector('#title').textContent === 'sample');
  await p.waitForSelector('#draft[data-status=restore]');
  await p.click('#save');
  await download(p, '#confirm .primary', 'other-project.html');
  await p.click('#draft');
  p.once('dialog', d => d.accept());
  await p.click('#delete-draft');
  await p.waitForSelector('#draft[data-status=draft]');
  await p.goto(getUrl('other-project.html'));
  await p.waitForSelector(node('quote'));
  assert.equal(await p.isVisible('#draft'), false);
  assert.notEqual(await p.inputValue(step('quote')), 'Local quote');
});

test('a concurrent browser tab cannot overwrite a newer draft', async t => {
  const first = await launch(t);
  await first.click('#draft');
  await first.click('#enable-draft');
  await first.waitForSelector('#draft[data-status=savedDraft]');
  const second = await first.context().newPage();
  await second.goto(entry);
  await second.click('#draft');
  await second.click('#restore-draft');
  await second.waitForSelector('#draft[data-status=savedDraft]');
  await first.fill(step('review'),'First change');
  await first.waitForSelector('#draft[data-status=savedDraft]');
  await second.fill(step('review'),'Second change');
  await second.waitForSelector('#error');
  assert.match(await second.textContent('#error'), /別のタブ/);
  assert.equal(await second.inputValue(step('review')), 'Second change');
  assert.equal(await second.isVisible('#dirty'), true);
  await first.reload();
  await first.click('#draft');
  await first.click('#restore-draft');
  await first.waitForSelector('#draft[data-status=savedDraft]');
  assert.equal(await first.inputValue(step('review')), 'First change');
});

test('image exports include one level only, even when panned or zoomed', async t => {
  const p = await launch(t);
  await p.click(node('quote'));
  await p.fill(step('q1'), 'Child only');
  await p.click('#back');
  await p.waitForSelector(node('quote'));
  await p.fill(step('review'),'Price & rate');
  await p.click('#plus');
  await p.click('#export-image');
  await download(p, '#save-svg', 'level.svg');
  const svg = readFileSync('test-results/level.svg','utf8');
  assert.match(svg, /Price &amp; rate/);
  assert.doesNotMatch(svg, /Child only|<script|href=|data-id=|<metadata|<foreignObject|var\(--|class="selected"/i);
  await p.click('#export-image');
  await download(p, '#save-png', 'level.png');
  const png = readFileSync('test-results/level.png');
  assert.equal(png.subarray(1,4).toString(), 'PNG');
  assert.ok(png.readUInt32BE(16) >= 600 && png.readUInt32BE(20) > 600);
  assert.equal(await p.isVisible('#dirty'),true);
});

test('phone diagram editing works on WebKit and preserves the child tap action', async t => {
  const p = await launch(t, webkit, 390);
  await p.click('#view-graph');
  await p.click('#direct');
  await p.click(node('quote'));
  await p.fill('#source-label','Phone estimate');
  await p.click('#quick-submit');
  await p.waitForSelector('#diagram text:text-is("Phone estimate")');
  await p.click('#direct');
  await p.click(node('quote'));
  await p.waitForSelector(node('q1'));
  await p.click('#export-image');
  await download(p, '#save-png', 'phone-level.png');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
});
