import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const output = 'test-results';
const url = file => pathToFileURL(resolve(file)).href;
const viewer = url('dist/DrillSpark-Viewer.html');

test('offline workflow and transferable HTML', async t => {
  mkdirSync(output, { recursive: true });
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const ctx = await browser.newContext({ offline: true, viewport: { width: 1380, height: 860 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  const issues = [];
  page.on('request', req => { if (!req.url().startsWith('file:')) issues.push(req.url()); });
  page.on('pageerror', e => issues.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
  const open = async file => {
    await page.goto(file);
    await page.waitForSelector('#diagram, #error:not([hidden])', { state: 'attached' })
      .catch(err => assert.fail(issues.join('\n') || err.message));
    assert.equal(await page.isVisible('#error'), false, (await page.textContent('#error')) + issues.join('\n'));
  };
  await open(viewer);
  await page.screenshot({ path: output + '/desktop.png' });
  assert.equal(await page.locator('#diagram .child').count(), 3);
  await page.click('#diagram [data-id=approval]');
  await page.focus('#diagram [data-id=exception]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#diagram [data-id=x3]');
  assert.equal(await page.locator('#crumbs button').count(), 3);
  await page.click('#back');
  await page.waitForSelector('#diagram [data-id=exception]');
  await page.locator('#crumbs button').first().click();
  await page.waitForSelector('#diagram [data-id=quote]');
  await page.setInputFiles('#choose', 'dist/sample.zip');
  await page.waitForFunction(() => document.querySelector('h1').textContent === 'sample');
  await page.click('#save');
  const pending = page.waitForEvent('download');
  await page.click('#confirm .primary');
  const saved = output + '/copy.html';
  await (await pending).saveAs(saved);
  await open(url(saved));
  assert.equal(await page.textContent('h1'), 'sample');
  assert.match(await page.getAttribute('#saved', 'datetime'), /^\d{4}-/);
  await page.click('#tree [data-page=exception]');
  await page.waitForSelector('#diagram [data-id=x3]');
  await page.setInputFiles('#choose', { name: 'bad.zip', mimeType: 'application/zip', buffer: Buffer.from('bad') });
  await page.waitForSelector('#error');
  assert.equal(await page.locator('#diagram [data-id=x3]').count(), 1);
  await page.click('#error button');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#menu');
  await page.click('#tree [data-page=root]');
  await page.waitForSelector('#diagram [data-id=quote]');
  await page.screenshot({ path: output + '/mobile.png' });
  await page.click('#language');
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  assert.equal(await page.textContent('#open'), 'Open files');
  await page.click('#plus');
  const afterZoom = await page.textContent('#scale');
  await page.click('#fit');
  assert.notEqual(await page.textContent('#scale'), afterZoom);
  await page.click('#about');
  assert.match(await page.textContent('#info pre'), /Apache License/);
  await page.keyboard.press('Escape');
  assert.deepEqual(issues, []);
});

test('an exported copy only carries the selected project, including after a second save', async t => {
  mkdirSync(output, { recursive: true });
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true });
  page.setDefaultTimeout(5000);
  const traffic = [];
  page.on('request', req => { if (!req.url().startsWith('file:')) traffic.push(req.url()); });
  await page.goto(viewer);
  await page.waitForSelector('#diagram');
  const contents = 'flowchart LR\n3[["Only branch"]] --> 2\nclick 3 call ignored("3") "private note"';
  const file = (name, code) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(code) });
  await page.setInputFiles('#choose', [file('root.mmd', contents), file('3.mmd', 'graph TD\n3_1["Local step"]')]);
  await page.waitForSelector('#diagram .child[data-id="3"]');
  for (let i = 0; i < 2; i++) {
    await page.click('#save');
    const pending = page.waitForEvent('download');
    await page.click('#confirm .primary');
    const path = output + '/copy-' + i + '.html';
    const download = await pending;
    await download.saveAs(path);
    await page.goto(url(path));
    await page.waitForSelector('#diagram .child[data-id="3"]');
    assert.equal(await page.textContent('#count'), '2');
    await page.click('#diagram .child[data-id="3"]');
    await page.waitForSelector('#diagram [data-id="3_1"]');
    assert.equal(await page.locator('#diagram text').textContent(), 'Local step');
  }
  assert.deepEqual(traffic, []);
});

test('WebKit opens the bundled three-level example offline', async t => {
  const browser = await webkit.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true });
  page.setDefaultTimeout(5000);
  await page.goto(viewer);
  await page.click('#diagram [data-id=approval]');
  await page.click('#diagram [data-id=exception]');
  await page.waitForSelector('#diagram [data-id=x3]');
  assert.equal(await page.locator('#crumbs button').count(), 3);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#diagram [data-id=exception]');
});

test('English documentation opens the matching offline example and guide', async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 1380, height: 860 } });
  page.setDefaultTimeout(5000);
  await page.goto(url('dist/DrillSpark-Viewer-en.html'));
  await page.waitForSelector('#diagram .node[data-id=approval]');
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  assert.equal(await page.inputValue('[data-row=quote] .step-field'), 'Draft quote');
  assert.equal(await page.inputValue('[data-row=quote] .group-field'), 'Sales');
  assert.equal(await page.getAttribute('#save', 'aria-label'), 'Save as HTML');
  assert.match(await page.getAttribute('#info [data-key=localGuide]', 'href'), /\/LOCAL\.en\.md$/);
  assert.match(await page.getAttribute('#info [data-key=webViewer]', 'href'), /\/en\/$/);
  await page.click('#diagram .node[data-id=approval]');
  await page.waitForSelector('#diagram .node[data-id=exception]');
  assert.equal(await page.inputValue('[data-row=exception] .step-field'), 'Exception');
});
