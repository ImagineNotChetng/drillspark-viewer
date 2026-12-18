import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { zipSync } from 'fflate';
import { readProject } from '../src/project.js';

const read = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const pkg = JSON.parse(read('package.json'));
const product = 'DrillSpark-Viewer';

function notices(inputs) {
  const roots = new Set();
  for (const path of inputs) {
    const root = path.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0];
    if (root) roots.add(root);
  }
  const texts = [read('NOTICE'), read('LICENSE')];
  for (const dir of [...roots].sort()) {
    const dep = JSON.parse(read(dir + '/package.json'));
    const files = readdirSync(dir).filter(f => /^(LICENSE|THIRD_PARTY_NOTICES|NOTICE)(\.(txt|md))?$/i.test(f));
    if (!files.some(f => /^LICENSE/i.test(f))) throw Error('Missing license for ' + dep.name);
    texts.push(dep.name + ' ' + dep.version, ...files.map(f => read(dir + '/' + f)));
  }
  return texts.join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;');
}

const box = paths => zipSync(Object.fromEntries(paths.map(path =>
  [path, readFileSync(path)])), { mtime: new Date(2026, 0, 1), level: 9 });
const examples = readdirSync('example').filter(name => name.endsWith('.md')).sort();
const zip = zipSync(Object.fromEntries(examples.map(name =>
  [name, readFileSync('example/' + name)])), { mtime: new Date(2026, 0, 1) });
readProject([['sample.zip', zip]]);
const result = await build({
  entryPoints: ['src/main.js'], bundle: true, write: false, minify: true,
  platform: 'browser', format: 'iife', target: 'es2022', metafile: true,
  legalComments: 'inline',
});
const js = result.outputFiles[0].text;
if (/<\/script/i.test(js)) throw Error('Unsafe script end');
const replacements = {
  STYLE: ['style', 'sheet', 'tools', 'work'].map(name => read('src/' + name + '.css')).join('\n'),
  PROJECT: Buffer.from(zip).toString('base64'),
  VERSION: pkg.version,
  HASH: createHash('sha256').update(js).digest('base64'),
  SCRIPT: js,
  LICENSES: notices(Object.keys(result.metafile.inputs)),
};
const page = read('src/index.html').replace(/__([A-Z]+)__/g, (_, key) => replacements[key]);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/' + product + '.html', page);
writeFileSync('dist/sample.zip', zip);

const sources = ['LICENSE', 'NOTICE', 'README.md', 'preview.png', '.gitignore', 'package.json', 'package-lock.json',
  // Keep the README and local guide readable offline in the source archive.
  'media/demo-cover.png', 'media/local-workflow.png', 'media/mobile-diagram.png',
  'media/mobile-table.png', 'media/approval-export.png', 'media/inserted-step.png',
  'media/edit-note.png', 'media/subflow.png', 'media/confirm-removal.png',
  'media/paste-and-insert.gif', 'media/work-details.gif', 'media/drill-down.gif',
  'media/delete-and-undo.gif',
  'LOCAL.md', 'bin/drillspark.mjs', 'local/storage.mjs', 'local/flows.mjs', 'local/schema.mjs', 'local/mcp.mjs',
  'scripts/setup.mjs', 'test/local.test.mjs', 'test/local-browser.mjs',
  '.agents/skills/drillspark-local/SKILL.md', '.claude/skills/drillspark-local/SKILL.md',
  'src/index.html', 'src/main.js', 'src/i18n.js', 'src/style.css', 'src/diagram.js', 'src/project.js',
  'src/sheet.css', 'src/sheet.js', 'src/edit.js', 'src/files.js', 'src/groups.js', 'test/edit.test.mjs', 'test/table-browser.mjs',
  'src/fields.js', 'src/canvas.js', 'scripts/build.mjs', 'test/project.test.mjs', 'test/browser.mjs',
  'src/outline.js', 'src/direct.js', 'src/images.js', 'src/drafts.js', 'src/tools.css', 'test/tools-browser.mjs',
  'src/handles.js', 'test/add-browser.mjs', 'src/removal.js', 'test/remove-browser.mjs',
  'src/work.js', 'src/work-fields.js', 'src/work.css', 'test/work.test.mjs', 'test/work-browser.mjs',
  ...examples.map(file => 'example/' + file)];
writeFileSync('dist/' + product + '-source.zip', box(sources));
process.stdout.write(product + '.html · ' + Buffer.byteLength(page) + ' bytes\n');
