import { unzipSync, zipSync, strToU8 } from 'fflate';
import { parseFlowchart } from '@mermaid-js/diagram-flowchart/language';

const MiB = 1024 * 1024;
const maxText = 128 * 1024;
const maxFiles = 256;
const decoder = new TextDecoder('utf-8', { fatal: true });

export class ImportError extends Error {
  constructor(key, file = '') {
    super(key);
    this.file = file;
  }
}

function check(condition, key, file) {
  if (!condition) throw new ImportError(key, file);
}

// A project is flat. A wrapper folder is fine, but files from two
// different folders must never silently form a new hierarchy.
function readArchive(bytes) {
  let count = 0, total = 0;
  const seen = new Set();
  try {
    const entries = unzipSync(bytes, {
      filter({ name, originalSize, size, compression }) {
        check(++count <= 512 && name.length <= 512, 'limit');
        check(!name.startsWith('/') && !/[\\:\0]/.test(name) && !name.split('/').includes('..'), 'path');
        if (name.startsWith('__MACOSX/') || !/\.md$/i.test(name)) return false;
        check(!seen.has(name), 'duplicate', name);
        seen.add(name);
        check(compression !== 0 || size === originalSize, 'archive');
        total += originalSize;
        check(seen.size <= maxFiles && originalSize <= maxText && total <= 4 * MiB, 'limit');
        return true;
      },
    });
    return Object.entries(entries);
  } catch (err) {
    if (err instanceof ImportError) throw err;
    throw new ImportError('archive');
  }
}

const limits = { maxNodes: 500, maxEdges: 800, maxDepth: 32 };
const styling = new Set(['click', 'classDef', 'class', 'style', 'linkStyle']);

// Parser offsets distinguish semicolons inside quoted labels from multiple
// statements on one line. Keep the latter's diagram content intact.
function withoutPresentation(code, file) {
  const cuts = [];
  function collect(statements) {
    for (const stmt of statements) {
      if (styling.has(stmt.kind)) cuts.push(stmt);
      if (stmt.children) collect(stmt.children);
    }
  }
  try {
    const parsed = parseFlowchart(code, limits);
    check(!parsed.diagnostics.some(d => d.code.endsWith('_LIMIT')), 'limit', file);
    collect(parsed.statements);
  } catch (err) {
    if (err instanceof ImportError) throw err;
    throw new ImportError('syntax', file);
  }
  let cursor = 0, result = '';
  for (const { kind, range: { start, end } } of cuts) {
    result += code.slice(cursor, start);
    // Mermaid 13's callback span can stop just before the closing parenthesis.
    cursor = end + Number(kind === 'click' && code[end] === ')');
    if (code[cursor] === ';') cursor++;
  }
  return (result + code.slice(cursor)).trim();
}

function sourceOf(file, bytes) {
  let text;
  try {
    text = decoder.decode(bytes).replace(/\r(?=\\n)/g, '').replace(/\r\n?/g, '\n');
  } catch {
    throw new ImportError('encoding', file);
  }
  if (/\.md$/i.test(file)) {
    const blocks = [...text.matchAll(/^[ \t]*```mermaid[ \t]*\n([\s\S]*?)^[ \t]*```[ \t]*$/gim)];
    check(blocks.length === 1, 'block', file);
    text = blocks[0][1];
  }
  // Treat diagrams as data. Never use Markdown links, app callbacks or
  // document-supplied renderer settings. Restyle using the viewer palette.
  check(!/^\s*%%\{/m.test(text), 'directive', file);
  const body = text.split('\n').filter(line => !/^\s*%%/.test(line)).join('\n').trim();
  check(/^(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b/i.test(body), 'syntax', file);
  const code = withoutPresentation(body, file);
  const syntax = code.replace(/"(?:[^"\\]|\\.)*"/g, '""');
  check(!code.includes('%%{') && !code.includes('```'), 'directive', file);
  check(!/(?:^|;)\s*click\s|(?:url|expression)\s*\(|@import\b|(?:img|icon)\s*:/im.test(syntax), 'directive', file);
  return code;
}

function analyze(file, code) {
  try {
    const { model, diagnostics } = parseFlowchart(code, limits);
    check(!diagnostics.some(d => d.severity === 'error') && model.vertices.length, 'syntax', file);
    check(model.vertices.length <= 500 && model.edges.length <= 800, 'limit');
    const groups = new Set(model.subgraphs.map(group => group.id));
    const nodes = model.vertices.filter(node => !groups.has(node.id)).map(({ id, text, type }) => ({
      id, title: (text || id).replace(/<br\s*\/?>/gi, ' ').trim() || id, type,
    }));
    return { code, nodes };
  } catch (err) {
    if (err instanceof ImportError) throw err;
    throw new ImportError('syntax', file);
  }
}

function connect(sources) {
  const pages = new Map();
  const path = new Set();
  let nodes = 0;
  function visit(id, label, parent) {
    check(!path.has(id), 'cycle', id);
    check(!pages.has(id), 'ambiguous', id);
    check(path.size < 32, 'limit');
    const { code, nodes: items } = analyze(id + '.md', sources.get(id));
    nodes += items.length;
    check(nodes <= 5000, 'limit');
    // "root" names the entry file, never a child. The source of truth is
    // the parsed vertex set, including sources of edges and isolated nodes.
    const children = items.filter(item => item.id !== 'root' && sources.has(item.id));
    pages.set(id, { id, label, parent, children, items, code });
    path.add(id);
    for (const child of children) visit(child.id, child.title, id);
    path.delete(id);
  }
  check(sources.has('root'), 'missingRoot');
  visit('root', '', null);
  check(pages.size === sources.size, 'orphan');
  return pages;
}

export function readProject(input) {
  check(input.length && input.length <= maxFiles, 'limit');
  const archive = /\.zip$/i.test(input[0][0]);
  check(!archive || input.length === 1, 'format');
  const files = archive ? readArchive(input[0][1]) : input;
  const sources = new Map();
  let folder;
  for (const [name, bytes] of files) {
    const match = /^((?:[^/]+\/)*)([A-Za-z0-9_-]+)\.(?:md|mmd|mermaid)$/i.exec(name);
    const single = !archive && files.length === 1;
    check(single ? /\.(?:md|mmd|mermaid)$/i.test(name) : match, 'format', name);
    const id = single ? 'root' : match[2];
    folder ??= match?.[1];
    check(folder === match?.[1], 'path');
    check(!sources.has(id), 'duplicate', name);
    check(bytes.length <= maxText, 'limit');
    sources.set(id, sourceOf(name, bytes));
  }
  return connect(sources);
}

export async function openFiles(list) {
  const files = Array.from(list);
  check(files.length <= maxFiles && files.reduce((sum, f) => sum + f.size, 0) <= 4 * MiB, 'limit');
  const entries = await Promise.all(files.map(async f => [f.name, new Uint8Array(await f.arrayBuffer())]));
  return readProject(entries);
}

export function archiveProject(pages) {
  const entries = [...pages.values()].map(({ id, code }) =>
    [id + '.md', strToU8('# ' + id + '\n\n```mermaid\n' + code + '\n```\n')]);
  return zipSync(Object.fromEntries(entries), { level: 6, mtime: new Date(2026, 0, 1) });
}
