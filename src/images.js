import { download } from './files.js';

const el = id => document.getElementById(id);
const dialog = el('images');
const attributes = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity',
  'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'font-size', 'font-family',
  'font-weight', 'text-anchor', 'dominant-baseline', 'color', 'opacity', 'rx', 'ry'];

// Freeze the sanitized SVG's appearance in a neutral copy. Keep the viewBox,
// not the zoomed viewport, and discard transient selection and child actions.
function snapshot() {
  const svg = el('graph').querySelector('svg').cloneNode(true);
  const frame = document.createElement('div');
  frame.className = 'measure';
  for (const node of svg.querySelectorAll('.selected')) node.classList.remove('selected');
  for (const node of svg.querySelectorAll('.child .icon, title, desc, metadata')) node.remove();
  frame.append(svg);
  document.body.append(frame);
  try {
    const { x, y, width, height } = svg.viewBox.baseVal;
    const w = Math.ceil(width + 32), h = Math.ceil(height + 32);
    const nodes = [svg, ...svg.querySelectorAll('*')];
    const values = nodes.map(node => {
      const style = getComputedStyle(node);
      return attributes.map(key => style.getPropertyValue(key));
    });
    for (const [i, node] of nodes.entries()) {
      for (const attr of node.getAttributeNames()) {
        if (/^(?:data-|aria-|on|style$|class$|role$|filter$|tabindex$|id$)/i.test(attr)) node.removeAttribute(attr);
      }
      for (const [j, key] of attributes.entries()) {
        const val = values[i][j];
        if (val && val !== 'auto' && !/url\(/i.test(val)) node.setAttribute(key, val);
      }
    }
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', [x - 16, y - 16, w, h].join(' '));
    const source = new XMLSerializer().serializeToString(svg);
    return { w, h, source };
  } finally { frame.remove(); }
}

async function raster({ w, h, source }) {
  const scale = Math.min(2, 4096 / w, 4096 / h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w * scale));
  canvas.height = Math.max(1, Math.ceil(h * scale));
  const ctx = canvas.getContext('2d');
  const img = new Image();
  const uri = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml' }));
  try {
    img.src = uri;
    await img.decode();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG')), 'image/png'));
  } finally { URL.revokeObjectURL(uri); }
}

export function setupImages(getName) {
  el('export-image').onclick = () => {
    el('image-error').hidden = true;
    dialog.showModal();
  };
  const buttons = [el('save-png'), el('save-svg')];
  for (const button of buttons) button.onclick = async () => {
    for (const b of buttons) b.disabled = true;
    try {
      const image = snapshot();
      const filename = getName();
      if (button.id === 'save-png') download(filename, await raster(image), 'image/png', '.png');
      else download(filename, image.source, 'image/svg+xml', '.svg');
      dialog.close();
    } catch {
      el('image-error').hidden = false;
    } finally {
      for (const b of buttons) b.disabled = false;
    }
  };
}
