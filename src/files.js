import { readProject, archiveProject } from './project.js';
// Capture the pristine shell before inserting any file name, user SVG or UI state.
const shell = document.documentElement.cloneNode(true);
const metadata = shell.querySelector('meta[name="project"]');
const savedName = metadata.dataset.name;
const savedAt = metadata.dataset.saved;
const example = !savedName;
// A saved document always opens its embedded project, even on a web server.
export const webEntry = example && ['https:', 'http:'].includes(location.protocol);
const embedded = Uint8Array.from(atob(metadata.content), c => c.charCodeAt(0));
document.querySelector('meta[name="project"]').remove();

export function initialProject() {
  return {
    name: example ? '' : decodeURIComponent(savedName),
    savedAt,
    pages: readProject([['embedded.zip', embedded]]),
  };
}

export function setupDrop(load) {
  const drop = document.getElementById('drop');
  document.addEventListener('dragover', event => {
    event.preventDefault();
    if (event.dataTransfer.types.includes('Files') && !document.querySelector('dialog[open]')) {
      drop.hidden = false;
    }
  });
  document.addEventListener('dragleave', event => {
    if (!event.relatedTarget) drop.hidden = true;
  });
  document.addEventListener('drop', event => {
    event.preventDefault();
    drop.hidden = true;
    if (!document.querySelector('dialog[open]')) load(event.dataTransfer.files);
  });
}

function base64(bytes) {
  let raw = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(raw);
}

export function download(name, data, type, extension) {
  const link = document.createElement('a');
  link.download = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 100) + extension;
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function saveFile(project, name, html) {
  const zip = archiveProject(project.pages);
  // Verify the final payload with the same reader the recipient will use.
  readProject([['export.zip', zip]]);
  if (!html) return download(name, zip, 'application/zip', '.zip');
  metadata.content = base64(zip);
  metadata.dataset.name = encodeURIComponent(name);
  metadata.dataset.saved = new Date().toISOString();
  shell.lang = document.documentElement.lang;
  download(name, '<!doctype html>\n' + shell.outerHTML, 'text/html;charset=utf-8', '.html');
}
