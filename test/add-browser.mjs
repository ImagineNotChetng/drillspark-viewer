import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { pathToFileURL } from 'node:url';

const node = id => '#diagram .node[data-id="' + id + '"]';
const handle = kind => '[data-quick-add=' + kind + ']';
const cell = (id, selector) => '[data-row="' + id + '"] ' + selector;
async function launch(t, width, engine = chromium) {
  const browser = await engine.launch();
  const p = await browser.newPage({offline:true,viewport:{width,height:860},hasTouch:width < 500});
  const errors = [];
  p.on('pageerror',e => errors.push(e.message));
  p.setDefaultTimeout(7000);
  t.after(async () => {
    await browser.close();
    assert.deepEqual(errors, []);
  });
  await p.goto(pathToFileURL('dist/DrillSpark-Viewer.html').href);
  await p.waitForSelector('#direct:enabled');
  return p;
}

async function checkTable(p) {
  const row = p.locator('[data-row=contract]');
  assert.equal(await row.locator('td:visible').count(), 9);
  const bounds = await p.locator('#scroll-table').evaluate(el => [el.clientWidth,el.scrollWidth]);
  assert.equal(bounds[1], bounds[0]);
  assert.equal(await row.locator('.work-duration').inputValue(),'15');
  assert.equal(await row.locator('.group-field').inputValue(),'価格管理');
  assert.match(await row.locator('.work-note').inputValue(),/有効期限/);
}

test('one editable step table in split and full width modes with language switching',async t => {
  const p = await launch(t,1380);
  await checkTable(p);
  await p.fill(cell('contract','.work-cost'),'175');
  await p.click('#view-wide');
  await checkTable(p);
  assert.equal(await p.isVisible('#canvas'),false);
  await p.click('#language');
  await p.waitForSelector('th[data-key=duration] .label:text-is("Time (min)")');
  assert.equal(await p.getAttribute('#view-wide','aria-pressed'),'true');
  await p.click('#view-table');
  await p.waitForSelector(node('contract'));
  assert.equal(await p.inputValue(cell('contract','.work-cost')),'175');
});

test('click a node to insert before, add a branch and continue from the new node', async t => {
  const p = await launch(t,1380);
  await p.click(node('contract'));
  await p.click(handle('before'));
  assert.equal(await p.inputValue('#new-position'),'before');
  assert.equal(await p.isVisible('#new-condition'),false);
  await p.selectOption('#new-shape','diamond');
  await p.fill('#new-label','Test terms');
  await p.click('#quick-submit');
  await p.waitForSelector(node('n1') + '[data-kind=diamond]');
  assert.match(await p.getAttribute(cell('review','.destination'),'title'),/個別契約 → Test terms/);
  assert.equal(await p.inputValue(cell('n1','.group-field')),'価格管理');
  assert.equal(await p.inputValue(cell('n1','.work-duration')),'');
  assert.equal(await p.inputValue(cell('contract','.work-duration')),'15');
  await p.click(handle('parallel'));
  await p.fill('#new-label','Discount');
  await p.fill('#new-condition','Special');
  await p.click('#quick-submit');
  await p.waitForSelector(node('n2'));
  assert.match(await p.getAttribute(cell('review','.destination'),'title'),/Special → Discount/);
  await p.click(handle('after'));
  await p.fill('#new-label','Review');
  await p.keyboard.press('Enter');
  await p.waitForSelector(node('n3'));
  assert.equal(await p.getAttribute(cell('n2','.destination'),'title'),'Review');
  await p.click('#undo');
  await p.waitForSelector(node('n3'), {state:'detached'});
  await p.click('#redo');
  await p.waitForSelector(node('n3'));
});

test('touch the diagram, add next and edit in the combined mobile table',async t => {
  const p = await launch(t,390,webkit);
  await p.tap(node('review'));
  await p.tap(handle('after'));
  await p.fill('#new-label','Phone test');
  await p.tap('#quick-submit');
  await p.waitForSelector(node('n1'));
  await p.tap('#view-table');
  await checkTable(p);
  assert.equal(await p.inputValue(cell('n1','.step-field')),'Phone test');
  await p.fill(cell('n1','.work-duration'),'14');
  await p.tap('#view-graph');
  await p.waitForFunction(()=>document.querySelector('g[data-id=n1] title')?.textContent.includes('14分'));
});

test('horizontal handles track the flow direction and zoom, keyboard and read-only state',async t => {
  const p = await launch(t,1280);
  const load = async (name,source) => {
    await p.setInputFiles('#choose',{name:name+'.mmd', mimeType:'text/plain',buffer:Buffer.from(source)});
    await p.waitForFunction(title => document.getElementById('title').textContent === title,name);
  };
  for (const dir of ['LR','RL']) {
    await load(dir,'flowchart ' + dir + '\nA[First] --> B[Middle] --> C[Last]');
    await p.focus(node('B'));
    await p.keyboard.press('Enter');
    await p.waitForSelector(handle('after')+':focus');
    const check = async () => {
      const before = await p.locator(handle('before')).boundingBox();
      const after = await p.locator(handle('after')).boundingBox();
      const box = await p.locator(node('B')).boundingBox();
      const [left,right] = dir === 'LR' ? [before,after] : [after,before];
      assert.ok(left.x < box.x && right.x > box.x + box.width/2);
      return after.width;
    };
    const size = await check();
    await p.click('#minus');
    assert.equal(await check(),size);
    await p.keyboard.press('Escape');
    assert.equal(await p.isVisible('#handles'),false);
  }
  await load('nested','flowchart TD\nsubgraph Outer\nsubgraph Inner\nA --> B\nend\nend');
  await p.click(node('A'));
  assert.equal(await p.isVisible('#handles'),false);
  assert.equal(await p.isDisabled('#direct'),true);
});
