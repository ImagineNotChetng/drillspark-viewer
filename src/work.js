export class ImportError extends Error {
  constructor(key, file = '') {
    super(key);
    this.file = file;
  }
}

export const emptyWork = Object.freeze({ duration: null, cost: null, note: '' });

// A group may contain nonconsecutive rows. Only keep known step IDs, never
// arbitrary comment content, when restoring the table's original order.
export function rowOrder(source) {
  const list = /^[ \t]*%%[ \t]*rowOrder:[ \t]*([a-zA-Z0-9_, \t-]+)$/m.exec(source);
  if (!list) return [];
  return [...new Set(list[1].split(',').map(id => id.trim()).filter(id => /^[\w-]{1,200}$/.test(id)))];
}

export function ordered(rows, source) {
  const order = new Map(rowOrder(source).map((id, i) => [id, i]));
  if (!order.size) return rows;
  const rank = row => order.get(row.id) ?? order.size;
  return rows.sort((a, b) => rank(a) - rank(b));
}

function amount(value, field) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  let source = String(value).trim();
  if (field === 'duration') source = source.replace(/\s*(?:分|min(?:utes?)?)$/i, '');
  if (field === 'cost') source = source.replace(/\s*円$/, '');
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(source)) source = source.replaceAll(',', '');
  const n = Number(source);
  if (!/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(source) ||
      !Number.isFinite(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) {
    throw new ImportError(field === 'duration' ? 'badDuration' : 'badCost');
  }
  return n;
}

export function cleanWork(values) {
  return {
    duration: amount(values.duration, 'duration'),
    cost: amount(values.cost, 'cost'),
    note: (values.note || '').replace(/\r\n?/g, '\n').trim(),
  };
}

export function setWork(map, id, patch) {
  const next = cleanWork({ ...map.get(id), ...patch });
  if (next.note || next.cost !== null || next.duration !== null) map.set(id, next);
  else map.delete(id);
}

// Only these three named comments carry step data. They never reach Mermaid.
export function readWork(source) {
  const data = new Map();
  for (const line of source.split('\n')) {
    const match = /^\s*%%\s*(duration|cost|note)\[([a-zA-Z0-9_-]{1,200})\]\s*:\s*(.*)$/i.exec(line);
    if (!match) continue;
    const [, type, id, raw] = match;
    const field = type.toLowerCase();
    const value = field === 'note' ? raw.replace(/\\(\\|n)/g, (_, c) => c === 'n' ? '\n' : '\\') : raw;
    setWork(data, id, { [field]: value });
  }
  return data;
}

export function writeWork(data) {
  const lines = [];
  for (const [id, work] of data || []) {
    for (const field of ['duration', 'cost', 'note']) {
      const value = work[field];
      if (value === null || value === '') continue;
      const raw = String(value).replaceAll('\\', '\\\\').replaceAll('\n', '\\n');
      lines.push('  %% ' + field + '[' + id + ']: ' + raw);
    }
  }
  return lines.length ? '\n' + lines.join('\n') : '';
}

// DrillSpark may append the values to the displayed name, in addition to
// its machine-readable comments. Never infer data from ordinary step text.
export function stepName(name, work) {
  if (!work) return name;
  let clean = name;
  if (work.cost !== null) clean = clean.replace(/<br\s*\/?>💰\s*[\d,.\s]+\s*(?:円|¥|USD|\$)$/i, '');
  if (work.duration !== null) clean = clean.replace(/<br\s*\/?>⏱\uFE0F?\s*[\d.]+\s*(?:min|hr|分|時間)$/i, '');
  return clean || name;
}
