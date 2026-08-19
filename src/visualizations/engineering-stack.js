/**
 * engineering-stack.js — Hero "System Layers" diagram.
 *
 * An isometric stack of slabs, one per architectural layer, with a data packet
 * rising from the edge up to the interface. Each layer flares as the packet
 * passes through it, so the animation says something ("data moves up through
 * these layers") rather than just decorating.
 *
 * Layer names stay generic — the attributed, employer-specific pipeline lives
 * in the "Systems I've Built" section, not in the hero.
 *
 * Pure SVG + GSAP, no WebGL: this is above the fold and must not cost anything
 * at load. Replaces an earlier radar motif that read as thin and arbitrary.
 */
import gsap from 'gsap';

const SVG_NS = 'http://www.w3.org/2000/svg';

const CX = 150;
const HALF_W = 92;   // half-width of a slab's top face
const HALF_D = 46;   // half-depth (isometric foreshortening)
const THICK = 9;     // slab side-face height
const GAP = 54;      // vertical pitch between slabs
const BOTTOM_Y = 300;

/** Bottom-to-top: the direction data actually travels. */
const LAYERS = [
  { id: 'edge', label: 'Edge', accent: 'green', desc: 'Devices and sensors at the boundary of the system.' },
  { id: 'stream', label: 'Stream', accent: 'purple', desc: 'Events moving between services in real time.' },
  { id: 'compute', label: 'Compute', accent: 'cyan', desc: 'Business logic and background processing.' },
  { id: 'state', label: 'State', accent: 'orange', desc: 'Cache, storage, and persistence.' },
  { id: 'interface', label: 'Interface', accent: 'cyan', desc: 'APIs and the surface people touch.' },
];

const TOP_Y = BOTTOM_Y - (LAYERS.length - 1) * GAP;

function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key in attrs) node.setAttribute(key, attrs[key]);
  return node;
}

const pts = (points) => points.map(([x, y]) => `${x},${y}`).join(' ');

/** Top face, then the two side faces that give the slab its thickness. */
function slabFaces(cy) {
  return {
    top: pts([
      [CX, cy - HALF_D],
      [CX + HALF_W, cy],
      [CX, cy + HALF_D],
      [CX - HALF_W, cy],
    ]),
    left: pts([
      [CX - HALF_W, cy],
      [CX, cy + HALF_D],
      [CX, cy + HALF_D + THICK],
      [CX - HALF_W, cy + THICK],
    ]),
    right: pts([
      [CX + HALF_W, cy],
      [CX, cy + HALF_D],
      [CX, cy + HALF_D + THICK],
      [CX + HALF_W, cy + THICK],
    ]),
  };
}

export function initEngineeringStack(containerSelector) {
  const container = document.querySelector(containerSelector);
  if (!container || container.dataset.mounted) return;
  container.dataset.mounted = 'true';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const svg = el('svg', {
    viewBox: '0 0 300 372',
    class: 'engineering-stack__svg',
    role: 'img',
    'aria-label':
      'Isometric diagram of the layers I work across, from edge devices up through stream, compute, state, and interface',
  });

  // Painted bottom-up so higher slabs overlap lower ones correctly.
  const plates = LAYERS.map((layer, i) => {
    const cy = BOTTOM_Y - i * GAP;
    const faces = slabFaces(cy);

    const g = el('g', {
      class: `engineering-stack__plate engineering-stack__plate--${layer.accent}`,
      tabindex: '0',
      role: 'img',
      'aria-label': `${layer.label}: ${layer.desc}`,
    });

    g.appendChild(el('polygon', { points: faces.left, class: 'engineering-stack__face-side' }));
    g.appendChild(el('polygon', { points: faces.right, class: 'engineering-stack__face-side engineering-stack__face-side--right' }));
    g.appendChild(el('polygon', { points: faces.top, class: 'engineering-stack__face-top' }));

    // Flare overlay — opacity is driven by the packet timeline.
    const glow = el('polygon', { points: faces.top, class: 'engineering-stack__glow' });
    g.appendChild(glow);

    const label = el('text', { x: CX, y: cy + 4, class: 'engineering-stack__label' });
    label.textContent = layer.label;
    g.appendChild(label);

    svg.appendChild(g);
    return { g, glow, cy, layer };
  });

  container.appendChild(svg);

  if (reduceMotion) return;

  // Conduit the packet rides, drawn behind nothing in particular — it reads as
  // the column of data passing through the stack.
  const packet = el('circle', { cx: CX, cy: BOTTOM_Y, r: 5, class: 'engineering-stack__packet' });
  svg.appendChild(packet);

  const TRAVEL = 2.8;
  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.7 });

  tl.fromTo(
    packet,
    { attr: { cy: BOTTOM_Y }, opacity: 0 },
    { attr: { cy: TOP_Y }, opacity: 1, duration: TRAVEL, ease: 'none' },
    0
  );
  // Fade the packet out as it clears the top slab.
  tl.to(packet, { opacity: 0, duration: 0.45, ease: 'power2.in' }, TRAVEL - 0.45);

  // Each slab flares as the packet reaches it.
  plates.forEach((plate, i) => {
    const arrivesAt = (i / (LAYERS.length - 1)) * TRAVEL;
    tl.to(plate.glow, { opacity: 0.34, duration: 0.22, ease: 'power2.out' }, arrivesAt)
      .to(plate.glow, { opacity: 0, duration: 0.7, ease: 'power2.out' }, arrivesAt + 0.22);
  });
}
