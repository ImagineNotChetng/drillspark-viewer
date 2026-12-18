// Keep the controls outside the SVG. Their touch targets are independent
// of the diagram scale and never become part of an exported image.
const canvas = document.getElementById('canvas');
const graph = document.getElementById('graph');
const handles = document.getElementById('handles');
const trash = document.getElementById('remove-node');
const direct = document.getElementById('direct');
const tools = document.getElementById('tools');
const axes = { TB: [0,1], TD: [0,1], BT: [0,-1], LR: [1,0], RL: [-1,0] };
let active, pinned, direction, hover, leave;

export function positionHandles() {
  if (!active || !active.isConnected) return;
  const parent = canvas.getBoundingClientRect();
  const rect = active.getBoundingClientRect();
  const x = rect.left - parent.left + rect.width / 2;
  const y = rect.top - parent.top + rect.height / 2;
  handles.hidden = x < 0 || y < 0 || x > parent.width || y > parent.height;
  if (handles.hidden) return;
  const [dx, dy] = axes[direction] || axes.TB;
  const radius = handles.firstElementChild.offsetWidth / 2;
  const dock = tools.getBoundingClientRect();
  const gap = radius + 1;
  const clamp = (n, max) => Math.min(max - radius - 2, Math.max(radius + 2, n));
  // Nearby branches and labels can be closer than the fixed-size controls,
  // especially after zooming out. Shift along the side before hiding text.
  const obstacles = [];
  for (const item of graph.querySelectorAll('g.node, .edgeLabels text, g.cluster > text')) {
    const box = item.getBoundingClientRect();
    if (box.right < rect.left - 100 || box.left > rect.right + 100 ||
        box.bottom < rect.top - 100 || box.top > rect.bottom + 100) continue;
    obstacles.push({ left:box.left-parent.left, right:box.right-parent.left,
      top:box.top-parent.top, bottom:box.bottom-parent.top });
  }
  function place(vx, vy, offset) {
    const left = clamp(x + vx * (rect.width / 2 + gap) + offset * Math.abs(vy), parent.width);
    const overDock = parent.left + left > dock.left - radius && parent.left + left < dock.right + radius;
    const top = clamp(y + vy * (rect.height / 2 + gap) + offset * Math.abs(vx),
      overDock ? dock.top - parent.top : parent.height);
    const overlap = obstacles.reduce((sum, box) => {
      const w = Math.min(left + radius, box.right) - Math.max(left - radius, box.left);
      const h = Math.min(top + radius, box.bottom) - Math.max(top - radius, box.top);
      return sum + Math.max(w, 0) * Math.max(h, 0);
    }, 0);
    return {left, top, overlap};
  }
  let side = 1;
  for (const button of handles.children) {
    if (button.hidden) continue;
    const kind = button.dataset.quickAdd;
    const [vx, vy] = button === trash ? [-side * Math.abs(dy), -side * Math.abs(dx)]
      : kind === 'parallel' ? [Math.abs(dy), Math.abs(dx)]
      : kind === 'before' ? [-dx, -dy] : [dx, dy];
    let best = place(vx, vy, 0);
    if (best.overlap && kind === 'parallel') {
      const other = place(-vx, -vy, 0);
      if (other.overlap < best.overlap) { best = other; side = -1; }
    }
    for (const offset of [gap*2, -gap*2, gap*3, -gap*3]) {
      if (!best.overlap) break;
      const sign = kind === 'parallel' ? side : 1;
      const candidate = place(vx * sign, vy * sign, offset);
      if (candidate.overlap < best.overlap) best = candidate;
    }
    const { left, top } = best;
    obstacles.push({ left:left-radius, right:left+radius, top:top-radius, bottom:top+radius });
    button.style.left = left + 'px';
    button.style.top = top + 'px';
    button.classList.toggle('tip-below', top < 50);
    button.classList.toggle('tip-left', left > parent.width - 90);
    button.classList.toggle('tip-right', left < 90);
  }
}

function stopTimers() {
  clearTimeout(hover);
  clearTimeout(leave);
}

export function clearHandles() {
  stopTimers();
  active?.classList.remove('adding');
  active = null;
  pinned = false;
  handles.hidden = true;
}

export function selectForAdd(node, lock = true) {
  clearHandles();
  if (!node || direct.disabled || !node.isConnected) return;
  active = node;
  active.classList.add('adding');
  pinned = lock;
  trash.hidden = !lock || trash.disabled;
  positionHandles();
}

export function pinnedNode() {
  return pinned && active?.isConnected ? active : null;
}

export function showAddTargets(dir, addedId) {
  clearHandles();
  direction = dir;
  if (!addedId) return;
  const node = [...graph.querySelectorAll('.node')].find(n => n.dataset.id === addedId);
  selectForAdd(node);
  node?.focus({ preventScroll:true });
}

export function setupHandles(open, remove) {
  trash.onclick = () => {
    const node = pinnedNode();
    if (node && !direct.disabled) remove(node.dataset.id);
  };
  for (const button of handles.querySelectorAll('[data-quick-add]')) {
    button.onclick = () => {
      if (!active || direct.disabled) return;
      pinned = true;
      stopTimers();
      open(active.dataset.id, active, button.dataset.quickAdd);
    };
  }
  // Hover previews also work for purple nodes, where a click opens the child.
  canvas.addEventListener('pointerover', e => {
    if (pinned || e.pointerType !== 'mouse' || direct.disabled || e.buttons) return;
    stopTimers();
    const node = e.target.closest('#graph g.node');
    if (node && node !== active) hover = setTimeout(() => selectForAdd(node, false), 135);
    else if (!node && !handles.contains(e.target)) leave = setTimeout(clearHandles, 220);
  });
  canvas.addEventListener('pointerleave', () => { if (!pinned) clearHandles(); });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#graph .node, #handles, #tools, #quick, #remove-step')) clearHandles();
  }, true);
  document.addEventListener('keydown', e => {
    if (!active || e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (handles.contains(e.target) || active.contains(e.target)) canvas.focus({ preventScroll:true });
    clearHandles();
    e.stopImmediatePropagation();
  }, true);
}
