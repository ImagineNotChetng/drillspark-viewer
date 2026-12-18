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
const result = await build({
  entryPoints: ['src/main.js'], bundle: true, write: false, minify: true,
  platform: 'browser', format: 'iife', target: 'es2022', metafile: true,
  legalComments: 'inline',
});
const js = result.outputFiles[0].text;
if (/<\/script/i.test(js)) throw Error('Unsafe script end');
const replacements = {
  STYLE: ['style', 'sheet', 'tools', 'work'].map(name => read('src/' + name + '.css')).join('\n'),
  VERSION: pkg.version,
  HASH: createHash('sha256').update(js).digest('base64'),
  SCRIPT: js,
  LICENSES: notices(Object.keys(result.metafile.inputs)),
};
const template = read('src/index.html');
mkdirSync('dist', { recursive: true });
for (const lang of ['ja', 'en']) {
  const english = lang === 'en';
  const suffix = english ? '-en' : '';
  const zip = zipSync(Object.fromEntries(examples.map(name =>
    [name, readFileSync('example' + suffix + '/' + name)])), { mtime: new Date(2026, 0, 1) });
  readProject([['sample.zip', zip]]);
  const values = {
    ...replacements,
    PROJECT: Buffer.from(zip).toString('base64'),
    LANG: lang,
    TITLE: english ? 'Workflow editor' : '業務フローエディタ',
    DESCRIPTION: english
      ? 'Create a hierarchical flowchart from a table. Edit it in your browser and share an editable HTML file. No account required.'
      : '工程表に入力して、階層のある業務フロー図を作成。登録不要で、図はブラウザ内で編集し、再編集できるHTMLとして保存できます。',
    GUIDE: english ? 'LOCAL.en.md' : 'LOCAL.md',
    SITE: english ? 'en/' : '',
  };
  const page = template.replace(/__([A-Z]+)__/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw Error('Unknown template field ' + key);
    return values[key];
  });
  const filename = product + suffix + '.html';
  writeFileSync('dist/' + filename, page);
  writeFileSync('dist/sample' + suffix + '.zip', zip);
  process.stdout.write(filename + ' · ' + Buffer.byteLength(page) + ' bytes\n');
}

// Only ship the public documentation assets. Keep local drafts out of the source archive.
const illustrations = [
  'tour.gif', 'tour-mobile.gif',
  'banner-light.png', 'demo-cover.png', 'local-workflow.png', 'mobile-diagram.png', 'mobile-table.png',
  'approval-export.png', 'inserted-step.png', 'edit-note.png', 'subflow.png', 'confirm-removal.png',
  'paste-and-insert.gif', 'work-details.gif', 'drill-down.gif', 'delete-and-undo.gif',
];
const sources = ['LICENSE', 'NOTICE', 'README.md', 'README.en.md', 'GUIDE.md', 'GUIDE.en.md', 'LOCAL.en.md',
  'CONTRIBUTING.md', 'CONTRIBUTING.en.md', 'media/mark.svg',
  '.github/ISSUE_TEMPLATE/feedback-ja.yml', '.github/ISSUE_TEMPLATE/feedback-en.yml',
  'preview.png', 'media/en/preview.png', '.gitignore', 'package.json', 'package-lock.json',
  ...illustrations.flatMap(file => ['media/' + file, 'media/en/' + file]),
  'LOCAL.md', 'bin/drillspark.mjs', 'local/storage.mjs', 'local/flows.mjs', 'local/schema.mjs', 'local/mcp.mjs',
  'scripts/setup.mjs', 'test/local.test.mjs', 'test/local-browser.mjs',
  '.agents/skills/drillspark-local/SKILL.md', '.claude/skills/drillspark-local/SKILL.md',
  'src/index.html', 'src/main.js', 'src/i18n.js', 'src/style.css', 'src/diagram.js', 'src/project.js',
  'src/sheet.css', 'src/sheet.js', 'src/edit.js', 'src/files.js', 'src/groups.js', 'test/edit.test.mjs', 'test/table-browser.mjs',
  'src/fields.js', 'src/canvas.js', 'scripts/build.mjs', 'test/project.test.mjs', 'test/browser.mjs',
  'src/outline.js', 'src/direct.js', 'src/images.js', 'src/drafts.js', 'src/tools.css', 'test/tools-browser.mjs',
  'src/handles.js', 'test/add-browser.mjs', 'src/removal.js', 'test/remove-browser.mjs',
  'src/work.js', 'src/work-fields.js', 'src/work.css', 'test/work.test.mjs', 'test/work-browser.mjs',
  ...examples.flatMap(file => ['example/' + file, 'example-en/' + file])];
writeFileSync('dist/' + product + '-source.zip', box(sources));
