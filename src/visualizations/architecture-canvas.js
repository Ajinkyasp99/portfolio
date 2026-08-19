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

/* Narrow-screen node box — smaller, so two can sit side by side on a phone. */
const NODE_W_NARROW = 150;
const NODE_H_NARROW = 54;

/* Below this viewport width the left-to-right diagram can only be reached
   behind a horizontal scrollbar, so we stack it vertically instead. */
const NARROW_BREAKPOINT = 768;

function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key in attrs) node.setAttribute(key, attrs[key]);
  return node;
}

/**
 * Longest-path rank of every node — its row in the vertical layout. Small DAG,
 * so plain relaxation until nothing moves beats pulling in a topological sort.
 */
function computeRanks(nodes, edges) {
  const rank = Object.fromEntries(nodes.map((n) => [n.id, 0]));
  for (let pass = 0; pass < nodes.length; pass++) {
    let changed = false;
    for (const { from, to } of edges) {
      if (rank[to] < rank[from] + 1) {
        rank[to] = rank[from] + 1;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return rank;
}

/**
 * Layout descriptor consumed by renderSVG. Two orientations off one graph:
 *
 *   horizontal — the authored 1280x520 coordinates (wide screens)
 *   vertical   — rows derived from edge ranks, centred per row (phones)
 *
 * Keeping both behind one shape means the renderer, the packet animation and
 * the hit targets are written once.
 */
function buildLayout(graph, vertical) {
  if (!vertical) {
    return {
      vertical: false,
      viewBox: graph.viewBox,
      nodeW: NODE_W,
      nodeH: NODE_H,
      pos: Object.fromEntries(graph.nodes.map((n) => [n.id, { x: n.x, y: n.y }])),
    };
  }

  const { nodes, edges } = graph;
  const rank = computeRanks(nodes, edges);

  const rows = [];
  nodes.forEach((n) => {
    (rows[rank[n.id]] ??= []).push(n);
  });

  const colGap = 16;
  const rowGap = 42;
  const padX = 12;
  const padY = 14;
  const maxCols = Math.max(...rows.map((r) => r.length));
  const gridW = maxCols * NODE_W_NARROW + (maxCols - 1) * colGap;

  const pos = {};
  rows.forEach((row, r) => {
    const rowW = row.length * NODE_W_NARROW + (row.length - 1) * colGap;
    const startX = padX + (gridW - rowW) / 2 + NODE_W_NARROW / 2;
    row.forEach((n, c) => {
      pos[n.id] = {
        x: startX + c * (NODE_W_NARROW + colGap),
        y: padY + NODE_H_NARROW / 2 + r * (NODE_H_NARROW + rowGap),
      };
    });
  });

  const viewW = gridW + padX * 2;
  const viewH = rows.length * NODE_H_NARROW + (rows.length - 1) * rowGap + padY * 2;

  return {
    vertical: true,
    viewBox: `0 0 ${viewW} ${viewH}`,
    nodeW: NODE_W_NARROW,
    nodeH: NODE_H_NARROW,
    pos,
  };
}

/** Where an edge leaves `a` and meets `b`, given the layout's orientation. */
function edgeAnchors(layout, a, b) {
  const pa = layout.pos[a.id];
  const pb = layout.pos[b.id];
  return layout.vertical
    ? { x1: pa.x, y1: pa.y + layout.nodeH / 2, x2: pb.x, y2: pb.y - layout.nodeH / 2 }
    : { x1: pa.x + layout.nodeW / 2, y1: pa.y, x2: pb.x - layout.nodeW / 2, y2: pb.y };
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
function renderSVG(container, detail, syncChips, layout) {
  const { nodes, edges } = architectureGraph;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { nodeW, nodeH } = layout;

  const svg = el('svg', {
    viewBox: layout.viewBox,
    class: 'architecture-canvas__svg',
    'aria-hidden': 'true',
  });

  const edgeEls = edges.map(({ from, to }) => {
    const a = byId[from];
    const b = byId[to];
    const { x1, y1, x2, y2 } = edgeAnchors(layout, a, b);
    const line = el('line', { x1, y1, x2, y2, class: 'architecture-canvas__edge' });
    svg.appendChild(line);
    return { line, a, b, x1, y1, x2, y2 };
  });

  const nodeEls = {};
  nodes.forEach((n) => {
    const { x, y } = layout.pos[n.id];
    const g = el('g', {
      class: `architecture-canvas__node architecture-canvas__node--${n.accent}`,
    });
    const rect = el('rect', {
      x: x - nodeW / 2,
      y: y - nodeH / 2,
      width: nodeW,
      height: nodeH,
      rx: 10,
      class: 'architecture-canvas__rect',
    });
    const label = el('text', { x, y: y - 4, class: 'architecture-canvas__label' });
    label.textContent = n.label;
    const sub = el('text', { x, y: y + 16, class: 'architecture-canvas__sublabel' });
    sub.textContent = n.tags.join(' · ');

    g.appendChild(rect);
    g.appendChild(label);
    g.appendChild(sub);
    svg.appendChild(g);
    nodeEls[n.id] = g;

    g.addEventListener('mouseenter', () => activate(n));
    // Touch has no hover — tapping a node has to do the same thing.
    g.addEventListener('click', () => activate(n));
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
    edgeEls.forEach(({ x1, y1, x2, y2 }, i) => {
      const packet = el('circle', { r: 4, class: 'architecture-canvas__packet' });
      svg.appendChild(packet);
      const dist = Math.hypot(x2 - x1, y2 - y1);
      gsap.set(packet, { attr: { cx: x1, cy: y1 } });
      gsap.to(packet, {
        attr: { cx: x2, cy: y2 },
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
  const narrow = window.innerWidth < NARROW_BREAKPOINT;
  const use3D = supportsWebGL() && !reduceMotion && !narrow;

  // Chips render for every tier. `select` starts as a plain panel update and is
  // rebound below once the actual renderer (WebGL or SVG) is available.
  const syncChips = renderChips(container, nodes, (node) => select(node));
  let select = (node) => {
    renderDetail(detail, node);
    syncChips(node.id);
  };

  if (!use3D) {
    const layout = buildLayout(architectureGraph, narrow);
    const stage = document.createElement('div');
    stage.className = `architecture-canvas__stage architecture-canvas__stage--flat${
      layout.vertical ? ' architecture-canvas__stage--vertical' : ''
    }`;
    container.insertBefore(stage, container.firstChild);
    const activate = renderSVG(stage, detail, syncChips, layout);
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
