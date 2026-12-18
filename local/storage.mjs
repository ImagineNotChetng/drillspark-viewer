import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync, constants, fstatSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync,
  readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { archiveProject, readProject } from '../src/project.js';

export const digest = data => createHash('sha256').update(data).digest('hex');

export function check(ok, reason) {
  if (!ok) throw new Error(reason);
}

export function validName(name, type = 'zip') {
  return typeof name === 'string' && name.length <= 160 &&
    /^[\p{L}\p{N}_][\p{L}\p{M}\p{N} _().-]*\.(zip|md|mmd|mermaid|html)$/iu.test(name) &&
    !/^(?:con|aux|prn|nul|com[0-9¹²³]|lpt[0-9¹²³])\s*\./i.test(name) &&
    !name.includes('..') && (type === 'source' ? !/\.html$/i.test(name) : name.toLowerCase().endsWith('.' + type));
}

// Connections fix the root at startup. Tool calls supply flat names only.
export function workspace(folder, create = false) {
  check(typeof folder === 'string' && folder.trim(), 'Specify a workspace with --root.');
  const dir = resolve(folder);
  if (create) mkdirSync(dir, {recursive:true, mode:0o700});
  check(lstatSync(dir).isDirectory(), 'Use a real workspace directory.');
  return realpathSync(dir);
}

function pathFor(root, file, type) {
  check(validName(file, type), 'Use a plain file name in the workspace with a supported extension.');
  check(lstatSync(root).isDirectory() && realpathSync(root) === root, 'Workspace changed.');
  return join(root, file);
}

const regular = stat => stat?.isFile() && Number(stat.nlink) === 1;
export function listFiles(root) {
  return readdirSync(root).filter(name => validName(name, 'source') &&
    regular(lstatSync(pathFor(root, name, 'source'), {throwIfNoEntry:false}))).sort();
}

function readBytes(path) {
  const stat = lstatSync(path, {bigint:true});
  check(regular(stat), 'Only regular files without links are supported.');
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const opened = fstatSync(fd, {bigint:true});
    // Node on Windows may only report the volume number for the open handle.
    const volume = opened.dev === stat.dev || (process.platform === 'win32' && stat.dev === 0n);
    check(regular(opened) && volume && opened.ino === stat.ino, 'File changed.');
    check(opened.size <= 4 * 1024 * 1024, 'Input exceeds 4 MiB.');
    return readFileSync(fd);
  } finally { closeSync(fd); }
}

export function load(root, file, type = 'zip') {
  const bytes = readBytes(pathFor(root, file, type));
  const pages = readProject([[file, bytes]]);
  return {pages, revision:digest(bytes), normalized:bytes.equals(archiveProject(pages))};
}

export function packageFlow(pages) {
  const bytes = Buffer.from(archiveProject(pages));
  check(bytes.length <= 4 * 1024 * 1024, 'ZIP exceeds 4 MiB.');
  const verified = readProject([['checked.zip', bytes]]);
  check(bytes.equals(archiveProject(verified)), 'The edited ZIP does not round-trip.');
  return bytes;
}

// Use exclusive creation for new names. For edits, recheck the original
// revision under a per-file lock and only publish fully written bytes.
export function commit(root, file, bytes, previous, type = 'zip') {
  const target = pathFor(root, file, type);
  const lock = target + '.lock';
  const temp = join(root, '.' + randomUUID() + '.tmp');
  let fd, owned = false;
  try {
    fd = openSync(lock, 'wx', 0o600);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('File is locked. Check for an active writer before retrying.');
    throw error;
  }
  try {
    const out = openSync(temp, 'wx', 0o600);
    owned = true;
    try {
      writeFileSync(out, bytes);
      fsyncSync(out);
    } finally { closeSync(out); }
    if (previous) {
      check(digest(readBytes(target)) === previous, 'Revision changed. Read the project again.');
      renameSync(temp, target);
      owned = false;
    } else {
      linkSync(temp, target);
    }
  } finally {
    closeSync(fd);
    try { if (owned) unlinkSync(temp); } finally { unlinkSync(lock); }
  }
}

export function exportHtml(root, file, output, pages) {
  const template = readFileSync(new URL('../dist/DrillSpark-Viewer.html', import.meta.url), 'utf8');
  const tag = /<meta name="project" content="[A-Za-z0-9+/=]+">/;
  check(tag.test(template), 'Build the viewer first with npm run build.');
  const name = encodeURIComponent(file.slice(0,-4));
  const data = packageFlow(pages).toString('base64');
  const meta = '<meta name="project" content="' + data + '" data-name="' + name +
    '" data-saved="' + new Date().toISOString() + '">';
  commit(root, output, template.replace(tag, () => meta), null, 'html');
}
