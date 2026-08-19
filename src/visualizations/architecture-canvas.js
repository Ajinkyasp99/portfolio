/**
 * architecture-canvas.js — "Systems I've Built" renderer + orchestrator.
 *
 * Progressive enhancement, three tiers:
 *   1. Capable desktop  -> lazy-loads the WebGL scene (architecture-3d.js)
 *   2. Everything else  -> flat SVG diagram (no fake CSS tilt; it read as cheap)
 *   3. Either tier      -> keyboard-navigable node chips drive the detail panel,
 *                          since a <canvas> is invisible to keyboard and AT.
 *
 * The 3D scene mounts on first scroll-into-view and pauses when off-screen.
 */
import gsap from 'gsap';
import { architectureGraph } from '../data/architecture-graph.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const NODE_W = 168;
const NODE_H = 56;

function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key in attrs) node.setAttribute(key, attrs[key]);
  return node;
}

function supportsWebGL() {
  try {
    const probe = document.createElement('canvas');
    return !!(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch {
    return false;
  }
}

function renderDetail(panel, node) {
  if (!panel) return;
  panel.innerHTML = `
    <span class="architecture-canvas__detail-label">${node.label}</span>
    <p class="architecture-canvas__detail-desc">${node.description}</p>
    <div class="architecture-canvas__detail-tags">
      ${node.tags.map((t) => `<span>${t}</span>`).join('')}
    </div>
  `;
}

/**
 * Keyboard/AT-accessible control strip. Also doubles as the tap target on
 * touch devices, where hovering a 3D panel isn't possible.
 */
function renderChips(container, nodes, onSelect) {
  const list = document.createElement('div');
  list.className = 'architecture-canvas__chips';
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Pipeline stages');

  const buttons = nodes.map((node, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `architecture-canvas__chip architecture-canvas__chip--${node.accent}`;
    btn.textContent = node.label;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', 'false');
    btn.dataset.nodeId = node.id;
    btn.addEventListener('click', () => onSelect(node));
    btn.addEventListener('focus', () => onSelect(node));
    // Roving arrow-key navigation across the strip.
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      buttons[(i + dir + nodes.length) % nodes.length].focus();
    });
    list.appendChild(btn);
    return btn;
  });

  container.appendChild(list);

  return (activeId) => {
    buttons.forEach((btn) => {
      const isActive = btn.dataset.nodeId === activeId;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
  };
}

/** Flat SVG diagram — the fallback tier. */
function renderSVG(container, detail, syncChips) {
  const { viewBox, nodes, edges } = architectureGraph;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const svg = el('svg', { viewBox, class: 'architecture-canvas__svg', 'aria-hidden': 'true' });

  const edgeEls = edges.map(({ from, to }) => {
    const a = byId[from];
    const b = byId[to];
    const line = el('line', {
      x1: a.x + NODE_W / 2,
      y1: a.y,
      x2: b.x - NODE_W / 2,
      y2: b.y,
      class: 'architecture-canvas__edge',
    });
    svg.appendChild(line);
    return { line, a, b };
  });

  const nodeEls = {};
  nodes.forEach((n) => {
    const g = el('g', { class: `architecture-canvas__node architecture-canvas__node--${n.accent}` });
    const rect = el('rect', {
      x: n.x - NODE_W / 2,
      y: n.y - NODE_H / 2,
      width: NODE_W,
      height: NODE_H,
      rx: 10,
      class: 'architecture-canvas__rect',
    });
    const label = el('text', { x: n.x, y: n.y - 4, class: 'architecture-canvas__label' });
    label.textContent = n.label;
    const sub = el('text', { x: n.x, y: n.y + 16, class: 'architecture-canvas__sublabel' });
    sub.textContent = n.tags.join(' · ');

    g.appendChild(rect);
    g.appendChild(label);
    g.appendChild(sub);
    svg.appendChild(g);
    nodeEls[n.id] = g;

    g.addEventListener('mouseenter', () => activate(n));
  });

  function activate(node) {
    Object.values(nodeEls).forEach((g) => g.classList.remove('is-active'));
    edgeEls.forEach(({ line }) => line.classList.remove('is-active'));
    nodeEls[node.id].classList.add('is-active');
    edgeEls.forEach(({ line, a, b }) => {
      if (a.id === node.id || b.id === node.id) line.classList.add('is-active');
    });
    renderDetail(detail, node);
    syncChips(node.id);
  }

  container.appendChild(svg);

  if (!reduceMotion) {
    edgeEls.forEach(({ a, b }, i) => {
      const packet = el('circle', { r: 4, class: 'architecture-canvas__packet' });
      svg.appendChild(packet);
      const x1 = a.x + NODE_W / 2;
      const x2 = b.x - NODE_W / 2;
      const dist = Math.hypot(x2 - x1, b.y - a.y);
      gsap.set(packet, { attr: { cx: x1, cy: a.y } });
      gsap.to(packet, {
        attr: { cx: x2, cy: b.y },
        duration: Math.max(1.2, dist / 140),
        ease: 'none',
        repeat: -1,
        delay: i * 0.4,
        repeatDelay: 0.8,
      });
    });
  }

  return activate;
}

export function initArchitectureCanvas(containerSelector, detailSelector) {
  const container = document.querySelector(containerSelector);
  if (!container || container.dataset.mounted) return;
  container.dataset.mounted = 'true';

  const detail = document.querySelector(detailSelector);
  const { nodes } = architectureGraph;
  const hub = nodes.find((n) => n.hub) ?? nodes[0];

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const use3D = supportsWebGL() && !reduceMotion && window.innerWidth >= 768;

  // Chips render for every tier. `select` starts as a plain panel update and is
  // rebound below once the actual renderer (WebGL or SVG) is available.
  const syncChips = renderChips(container, nodes, (node) => select(node));
  let select = (node) => {
    renderDetail(detail, node);
    syncChips(node.id);
  };

  if (!use3D) {
    const stage = document.createElement('div');
    stage.className = 'architecture-canvas__stage architecture-canvas__stage--flat';
    container.insertBefore(stage, container.firstChild);
    const activate = renderSVG(stage, detail, syncChips);
    select = activate;
    activate(hub);
    return;
  }

  // ── WebGL tier ──
  const stage = document.createElement('div');
  stage.className = 'architecture-canvas__stage';
  const canvas = document.createElement('canvas');
  canvas.className = 'architecture-canvas__gl';
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);
  container.insertBefore(stage, container.firstChild);

  let controller = null;
  let loading = false;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(async (entry) => {
        if (entry.isIntersecting) {
          if (!controller && !loading) {
            loading = true;
            const { initArchitecture3D } = await import('./architecture-3d.js');
            controller = initArchitecture3D(canvas, stage, (node) => {
              renderDetail(detail, node);
              syncChips(node.id);
            });
            select = (node) => controller.setActive(node.id);
            controller.resize();
            loading = false;
          } else if (controller) {
            controller.start();
          }
        } else if (controller) {
          controller.stop();
        }
      });
    },
    { threshold: 0.05 }
  );

  observer.observe(stage);

  // Seed the panel before the scene finishes loading.
  renderDetail(detail, hub);
  syncChips(hub.id);
}
