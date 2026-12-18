import mermaid from 'mermaid/slim';
import flowchart from '@mermaid-js/diagram-flowchart';
import DOMPurify from 'dompurify';
import { t } from './i18n.js';
import { displayCode } from './edit.js';

mermaid.registerPlugins([flowchart]);
const compact = matchMedia('(max-width: 599px)');

const ns = 'http://www.w3.org/2000/svg';

const icons = {
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  picture: 'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M16 8a1.5 1.5 0 1 0 .01 0Z',
  drive: 'M5 4h14l3 10v5H2v-5zM2 14h20M6 16.5H7M10 16.5h1',
  grid: 'M3 4h18v16H3zM3 10h18M3 15h18M10 4v16',
  split: 'M3 4h18v16H3zM12 4v16M3 10h9M3 15h9M16.5 9v6M15 9h3M15 15h3',
  undo: 'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12h-2',
  redo: 'm16 4 5 5-5 5m5-5H10a6 6 0 0 0 0 12h2',
  pen: 'm4 16 12-12 4 4L8 20H4zM14 6l4 4',
  paste: 'M8 5H5v16h14V5h-3M9 3h6v4H9zm0 9h6m-6 4h4',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  branch: 'M5 4v6q0 2 2 2h10M5 10v8M2 3h6v3H2zm0 15h6v3H2zm14-9 3 3-3 3',
  addChild: 'M4 5h8v6H4zm4 6v6h5m5-4v8m-4-4h8',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12.5 12 14M12 17v.1',
  folder: 'M3 17V5q0-1 1-1h5l2 3h9q1 0 1 1v2M3 19h16l3-8H6z',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  back: 'M20 12H4m7 7-7-7 7-7',
  close: 'M6 6l12 12M6 18 18 6',
  chevron: 'm9 6 6 6-6 6',
  archive: 'M3 4h18v5H3zM5 9v11h14V9m-9 4h4',
  shield: 'M12 2q5 3 9 3v6q0 7-9 11-9-4-9-11V5q4 0 9-3M8 12l3 3 5-6',
  menu: 'M3 5h18M3 12h18M3 19h18',
  minus: 'M5 12h14', plus: 'M5 12h14M12 5v14',
  fit: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5M9 9h6v6H9z',
  layers: 'm2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  flow: 'M8 3h8v5H8zM3 16h6v5H3zm12 0h6v5h-6zM6 16v-4h12v4M12 8v4',
  home: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
};

export function icon(name) {
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'icon');
  path.setAttribute('d', icons[name]);
  svg.append(path);
  return svg;
}

function markLink(group, child, go) {
  group.classList.add('child');
  group.setAttribute('role', 'button');
  group.setAttribute('tabindex', '0');
  group.setAttribute('aria-label', t('enter') + ' · ' + child.title);
  const enter = () => go(child.id);
  group.addEventListener('click', enter);
  group.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      enter();
    }
  });
  const badge = icon('layers');
  badge.setAttribute('width', 17);
  badge.setAttribute('height', 17);
  const bounds = group.getBBox();
  badge.setAttribute('x', bounds.x + bounds.width - 23);
  badge.setAttribute('y', -8.5);
  if (bounds.width > 110 && group.querySelector('text')?.getBBox().width < bounds.width - 54) {
    group.append(badge);
  }
}

function summary({ duration, cost, note }) {
  const parts = [];
  if (duration !== null) parts.push(t('minutes', duration));
  if (cost !== null) parts.push(t('costValue', cost.toLocaleString('en-US', { maximumFractionDigits: 12 })));
  if (note) parts.push(t('note'));
  return parts.join(' · ');
}

export async function draw(page, go) {
  mermaid.initialize({
    startOnLoad: false, securityLevel: 'strict', htmlLabels: false,
    maxTextSize: 131072, maxEdges: 800,
    flowchart: {
      nodeSpacing: compact.matches ? 16 : 72, minNodeWidth: compact.matches ? 60 : 120,
      padding: compact.matches ? 8 : 15, rankSpacing: 34, curve: 'basis',
    },
  });
  const { svg } = await mermaid.render('diagram', displayCode(page, summary));
  const fragment = DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true }, RETURN_DOM_FRAGMENT: true,
    FORBID_TAGS: ['a', 'style', 'foreignObject', 'image', 'use', 'animate', 'set'],
    FORBID_ATTR: ['href', 'xlink:href', 'style', 'tabindex'],
  });
  const result = fragment.querySelector('svg');
  if (!result?.viewBox.baseVal.width) throw new Error('svg');
  result.setAttribute('role', 'group');
  result.setAttribute('aria-label', page.label || t('root'));
  const nodes = new Map(page.items.map(item => [item.id, item]));
  const links = new Map(page.children.map(child => [child.id, child]));
  // SVG measurement needs a connected element, but the previous graph stays
  // visible until this one is ready.
  const scratch = document.createElement('div');
  scratch.className = 'measure';
  scratch.append(result);
  document.body.append(scratch);
  try {
    for (const group of result.querySelectorAll('g.node[data-id]')) {
      const id = group.dataset.id;
      group.setAttribute('class', 'node');
      group.dataset.kind = nodes.get(id)?.type || 'normal';
      if (links.has(id)) markLink(group, links.get(id), go);
      const info = page.work.get(id);
      if (info) {
        const title = document.createElementNS(ns, 'title');
        title.textContent = [summary(info), info.note].filter(Boolean).join('\n');
        group.append(title);
        group.classList.add('has-work');
      }
    }
    return result;
  } finally {
    scratch.remove();
  }
}
