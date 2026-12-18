import { unzipSync, zipSync, strToU8 } from 'fflate';
import { parseFlowchart } from '@mermaid-js/diagram-flowchart/language';
import { decodeEntities } from '@mermaid-js/core/text';
import { ImportError, readWork, writeWork, stepName, rowOrder, ordered } from './work.js';
export { ImportError };

const MiB = 1024 * 1024;
const maxText = 128 * 1024;
const maxFiles = 256;
const decoder = new TextDecoder('utf-8', { fatal: true });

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
function withoutPresentation(code, file, order) {
  const cuts = [];
  let suffix = '';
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
    if (order.length) {
      const ids = new Set(parsed.model.vertices.map(node => node.id));
      const known = order.filter(id => ids.has(id));
      if (known.length) suffix = '\n  %% rowOrder: ' + known.join(',');
    }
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
  return (result + code.slice(cursor)).trim() + suffix;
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
  const code = withoutPresentation(body, file, rowOrder(text));
  const syntax = code.replace(/"(?:[^"\\]|\\.)*"/g, '""');
  check(!code.includes('%%{') && !code.includes('```'), 'directive', file);
  check(!/(?:^|;)\s*click\s|(?:url|expression)\s*\(|@import\b|(?:img|icon)\s*:/im.test(syntax), 'directive', file);
  return { code, work: readWork(text) };
}

export const labelText = decodeEntities;

function analyze(file, code, work) {
  try {
    const { model, diagnostics } = parseFlowchart(code, limits);
    check(!diagnostics.some(d => d.severity === 'error') && model.vertices.length, 'syntax', file);
    check(model.vertices.length <= 500 && model.edges.length <= 800, 'limit');
    const groups = new Set(model.subgraphs.map(group => group.id));
    const nodes = model.vertices.filter(node => !groups.has(node.id)).map(({ id, text, type }) => ({
      id, title: stepName(labelText(text || id), work.get(id)).replace(/<br\s*\/?>/gi, ' ').trim() || id, type,
    }));
    return { code, nodes: ordered(nodes, code) };
  } catch (err) {
    if (err instanceof ImportError) throw err;
    throw new ImportError('syntax', file);
  }
}

function connect(sources, previous = new Map()) {
  const pages = new Map();
  const path = new Set();
  let nodes = 0;
  function visit(id, label, parent) {
    check(!path.has(id), 'cycle', id);
    check(!pages.has(id), 'ambiguous', id);
    check(path.size < 32, 'limit');
    const { code, work } = sources.get(id);
    const old = previous.get(id);
    const items = old?.code === code ? old.items : analyze(id + '.md', code, work).nodes;
    nodes += items.length;
    check(nodes <= 5000, 'limit');
    // "root" names the entry file, never a child. The source of truth is
    // the parsed vertex set, including sources of edges and isolated nodes.
    const children = items.filter(item => item.id !== 'root' && sources.has(item.id));
    const attached = new Map();
    for (const item of items) if (work.has(item.id)) attached.set(item.id, work.get(item.id));
    pages.set(id, { id, label, parent, children, items, code, work: attached });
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

function markdown(id, code, work) {
  return strToU8('# ' + id + '\n\n```mermaid\n' + code + writeWork(work) + '\n```\n');
}

// Apply a transaction, including any new or removed child pages. A document
// that does not fit in a new ZIP must not replace the last exportable state.
export function reviseProject(previous, edits, updatedWork = new Map()) {
  const sources = new Map(previous);
  for (const [id, code] of edits) {
    if (code === null) sources.delete(id);
    else {
      check(/^[A-Za-z0-9_-]{1,200}$/.test(id), 'format');
      const work = updatedWork.get(id) ?? previous.get(id)?.work;
      sources.set(id, sourceOf(id + '.md', markdown(id, code, work)));
    }
  }
  check(sources.size <= maxFiles, 'limit');
  let bytes = 0;
  for (const [id, {code, work}] of sources) {
    const size = markdown(id, code, work).length;
    bytes += size;
    check(size <= maxText && bytes <= 4 * MiB, 'limit');
  }
  return connect(sources, previous);
}

export function archiveProject(pages) {
  const entries = [...pages.values()].map(({ id, code, work }) => [id + '.md', markdown(id, code, work)]);
  return zipSync(Object.fromEntries(entries), { level: 6, mtime: new Date(2026, 0, 1) });
}
