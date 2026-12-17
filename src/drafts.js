import { t } from './i18n.js';
import { readProject, archiveProject, ImportError } from './project.js';

const el = id => document.getElementById(id);
const dialog = el('drafts');
const dbName = 'drillspark-viewer-drafts-v1';
const key = location.pathname;
let connection;

function database() {
  connection ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('drafts');
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('blocked'));
    req.onsuccess = () => {
      req.result.onversionchange = () => { req.result.close(); connection = undefined; };
      resolve(req.result);
    };
  });
  return connection;
}

// Compare and write in a single transaction so two tabs cannot both advance
// the same version. Deletion follows the same rule, including for stale tabs.
async function store(expected, next) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('drafts', next === undefined ? 'readonly' : 'readwrite');
    const table = tx.objectStore('drafts');
    const req = table.get(key);
    let conflict = false;
    req.onsuccess = () => {
      if (next === undefined) return;
      if (req.result?.version !== expected) {
        conflict = true;
        tx.abort();
      } else if (next === null) table.delete(key);
      else table.put(next, key);
    };
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(new ImportError(conflict ? 'draftConflict' : 'draftFailed'));
  });
}

function pack({ project, id }) {
  const zip = archiveProject(project.pages);
  // A draft is useful only if the same reader can open it again.
  readProject([['draft.zip', zip]]);
  return {
    version: crypto.randomUUID(), timestamp: Date.now(), name: project.name || t('sampleName'),
    page: id, zip,
  };
}

function unpack(record) {
  if (!(record.zip instanceof Uint8Array) || record.zip.length > 5 * 1024 * 1024
    || typeof record.name !== 'string' || record.name.length > 1024) throw new ImportError('draftFailed');
  const pages = readProject([['draft.zip', record.zip]]);
  return { name: record.name, pages };
}

export function setupDrafts({ snapshot, controls, report, restore }) {
  const button = el('draft');
  const start = el('enable-draft');
  const resume = el('restore-draft');
  const erase = el('delete-draft');
  const stop = el('stop-draft');
  let session, record, working = false, available = false;
  button.hidden = false;

  function label() {
    const status = session ? (session.persisted === snapshot().project ? 'savedDraft' : 'savingDraft')
      : available ? 'restore' : 'draft';
    button.dataset.status = status;
    button.title = t(status);
    button.setAttribute('aria-label', t(status));
    button.querySelector('.label').textContent = t(status);
  }
  function update() {
    label();
    controls();
  }
  function show() {
    el('draft-copy').hidden = !record;
    el('draft-name').textContent = record?.name || '';
    el('draft-date').textContent = record ? new Date(record.timestamp).toLocaleString(document.documentElement.lang) : '';
    start.hidden = Boolean(session);
    stop.hidden = !session;
    resume.hidden = Boolean(session);
    for (const b of [start, stop, resume, erase]) b.disabled = working;
  }
  function failed(err) {
    const reason = err?.message === 'draftConflict' ? 'draftConflict' : 'draftFailed';
    session = undefined;
    update();
    if (dialog.open) {
      el('draft-error').hidden = false;
      el('draft-error').textContent = t(reason);
    } else report(new ImportError(reason));
  }
  async function flush(active) {
    if (active !== session || !active.next || active.writing) return;
    active.writing = true;
    try {
      while (session === active && active.next) {
        const job = active.next;
        active.next = null;
        const payload = pack(job);
        await store(active.version, payload);
        if (session !== active) return;
        active.version = payload.version;
        active.persisted = job.project;
        record = payload;
        available = true;
        update();
      }
    } catch (err) {
      if (session === active) failed(err);
    } finally {
      active.writing = false;
      if (session === active) update();
    }
  }
  function schedule() {
    if (!session) return;
    const active = session;
    active.next = snapshot();
    clearTimeout(active.timer);
    active.timer = setTimeout(() => { active.task = flush(active); }, 220);
    label();
  }
  function detach() {
    clearTimeout(session?.timer);
    session = undefined;
    label();
  }
  async function action(run) {
    if (working) return;
    working = true;
    show();
    el('draft-error').hidden = true;
    try { await run(); }
    catch (err) { failed(err); }
    finally { working = false; show(); }
  }

  button.onclick = () => {
    if (working || !snapshot().project) return;
    dialog.showModal();
    action(async () => {
      if (session) {
        clearTimeout(session.timer);
        await session.task;
        if (session) await flush(session);
      }
      record = await store();
      available = Boolean(record);
      if (session && session.version !== record?.version) throw new ImportError('draftConflict');
      label();
    });
  };
  start.onclick = () => action(async () => {
    if (record && !window.confirm(t('replaceDraft'))) return;
    const current = snapshot();
    const next = pack(current);
    await store(record?.version, next);
    record = next;
    available = true;
    session = { version: next.version, persisted: current.project };
    dialog.close();
    update();
  });
  resume.onclick = () => action(async () => {
    const doc = unpack(record);
    if (!await restore(doc, doc.pages.has(record.page) ? record.page : 'root')) return;
    session = { version: record.version, persisted: doc };
    dialog.close();
    update();
  });
  stop.onclick = () => { detach(); dialog.close(); update(); };
  erase.onclick = () => action(async () => {
    if (!window.confirm(t('removeDraft'))) return;
    await store(record.version, null);
    record = null;
    available = false;
    detach();
    dialog.close();
    update();
  });
  dialog.addEventListener('cancel', e => { if (working) e.preventDefault(); });
  dialog.querySelector('.cancel').addEventListener('click', e => {
    if (working) e.stopImmediatePropagation();
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session?.next && !session.writing) {
      clearTimeout(session.timer);
      session.task = flush(session);
    }
  });
  window.addEventListener('focus', async () => {
    const active = session;
    if (!active || working || active.next || active.writing) return;
    const version = active.version;
    try {
      const saved = await store();
      if (session !== active || active.writing || version !== active.version || working) return;
      available = Boolean(saved);
      if (version !== saved?.version) failed(new ImportError('draftConflict'));
    } catch (err) {
      if (session === active) failed(err);
    }
  });
  // Opening the example should not create storage on a fresh browser.
  (async () => {
    try {
      if (!(await indexedDB.databases()).some(db => db.name === dbName)) return;
      const db = await database();
      const req = db.transaction('drafts').objectStore('drafts').count(key);
      req.onsuccess = () => { if (!session && !dialog.open) { available = req.result > 0; label(); } };
    } catch { /* Storage is optional. Explicit requests surface errors. */ }
  })();
  return { schedule, detach, label, saved: doc => session && session.persisted === doc && !session.next && !session.writing };
}
