import { positionHandles } from './handles.js';

const canvas = document.getElementById('canvas');
const graph = document.getElementById('graph');
const display = document.getElementById('scale');
let zoom = 1, dx = 0, dy = 0, width = 1, height = 1;
let drag;
let fitting = true;
function update() {
  const limitX = (canvas.clientWidth + width * zoom) / 2 - 50;
  const limitY = (canvas.clientHeight + height * zoom) / 2 - 50;
  dx = Math.min(limitX, Math.max(-limitX, dx));
  dy = Math.min(limitY, Math.max(-limitY, dy));
  graph.style.transform = 'translate(' + dx + 'px,' + (dy - 22) + 'px) scale(' + zoom + ')';
  display.textContent = Math.round(zoom * 100) + '%';
  document.getElementById('minus').disabled = zoom <= 0.03;
  document.getElementById('plus').disabled = zoom >= 5;
  positionHandles();
}
function fit() {
  fitting = true;
  const message = matchMedia('(max-width:599px) and (min-height:760px)').matches;
  const room = message && !document.getElementById('hint').hidden ? 176 : 88;
  zoom = Math.max(0.01, Math.min(1.45, (canvas.clientWidth - 42) / width, (canvas.clientHeight - room) / height));
  dx = dy = 0;
  update();
}
function scale(factor, x = 0, y = 0) {
  fitting = false;
  const next = Math.min(5, Math.max(0.03, zoom * factor));
  dx = x - (x - dx) * next / zoom;
  dy = y - (y - dy) * next / zoom;
  zoom = next;
  update();
}

export function show(svg) {
  ({ width, height } = svg.viewBox.baseVal);
  graph.style.width = width + 'px';
  graph.style.height = height + 'px';
  graph.replaceChildren(svg);
  fit();
}

document.getElementById('fit').onclick = fit;
document.getElementById('minus').onclick = () => scale(0.8);
document.getElementById('plus').onclick = () => scale(1.25);
display.onclick = () => { dx = dy = 0; scale(1 / zoom); };
new ResizeObserver(() => fitting ? fit() : update()).observe(canvas);

canvas.addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey || e.target.closest('#tools')) return;
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  scale(Math.exp(-e.deltaY / 550), e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2 + 22);
}, { passive: false });

canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button || e.target.closest('button, .child, #tools')) return;
  // Capturing this press would redirect the subsequent click away from its row.
  if (e.target.closest('#diagram .node')) return;
  drag = { id: e.pointerId, x: e.clientX - dx, y: e.clientY - dy };
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('panning');
});
canvas.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  fitting = false;
  dx = e.clientX - drag.x;
  dy = e.clientY - drag.y;
  update();
});
canvas.addEventListener('lostpointercapture', () => {
  drag = null;
  canvas.classList.remove('panning');
});

document.addEventListener('keydown', e => {
  if (e.target.closest('input,select,textarea') || e.isComposing || document.querySelector('dialog[open]') || e.ctrlKey || e.altKey || e.metaKey) return;
  if (['=', '+', '-'].includes(e.key)) scale(e.key === '-' ? 0.8 : 1.25);
  if (e.key === '0') fit();
  if (!canvas.contains(e.target) || !e.key.startsWith('Arrow')) return;
  e.preventDefault();
  fitting = false;
  if (e.key === 'ArrowLeft') dx += 40;
  if (e.key === 'ArrowRight') dx -= 40;
  if (e.key === 'ArrowUp') dy += 40;
  if (e.key === 'ArrowDown') dy -= 40;
  update();
});
