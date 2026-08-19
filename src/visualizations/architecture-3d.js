/**
 * architecture-3d.js — WebGL "Systems I've Built" scene.
 *
 * A real 3D volume rather than a flat diagram: each service is a glass panel
 * floating in space (branches staggered in Z toward/away from the camera),
 * connected by glowing conduits, with data packets travelling the curves.
 * The camera drifts slowly and parallaxes to the pointer, so depth reads as
 * depth instead of as a CSS tilt.
 *
 * Panels are drawn once into a 2D canvas and used as textures — one textured
 * plane per node keeps the scene at ~30 objects, cheap enough to hold 60fps
 * while looking like real UI rather than untextured geometry.
 *
 * Loaded only via dynamic import from architecture-canvas.js, and only when
 * the device is capable (see that module's gating). Exposes start/stop/destroy
 * so rendering pauses when the section is off-screen.
 */
import * as THREE from 'three';
import { architectureGraph, accentHex } from '../data/architecture-graph.js';

const CARD_W = 3.6;
const CARD_H = 1.6;
const TEX_W = 720;
const TEX_H = 320;
const FOV = 45;

/** Draws one node's panel into a canvas and returns it as a texture. */
function makeCardTexture(node, accent, active) {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d');

  const pad = 22;
  const w = TEX_W - pad * 2;
  const h = TEX_H - pad * 2;
  const r = 24;
  const hex = `#${accent.toString(16).padStart(6, '0')}`;

  ctx.clearRect(0, 0, TEX_W, TEX_H);

  // Panel body
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, r);
  const grad = ctx.createLinearGradient(0, pad, 0, pad + h);
  grad.addColorStop(0, active ? 'rgba(30,32,52,0.97)' : 'rgba(17,18,32,0.93)');
  grad.addColorStop(1, active ? 'rgba(14,15,28,0.97)' : 'rgba(10,11,20,0.93)');
  ctx.fillStyle = grad;
  ctx.shadowColor = hex;
  ctx.shadowBlur = active ? 46 : 18;
  ctx.fill();
  ctx.restore();

  // Border
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, r);
  ctx.strokeStyle = active ? hex : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = active ? 3 : 2;
  ctx.stroke();
  ctx.restore();

  // Accent bar along the top edge
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad + 28, pad + 1, w - 56, 4, 2);
  ctx.fillStyle = hex;
  ctx.globalAlpha = active ? 1 : 0.75;
  ctx.fill();
  ctx.restore();

  // Title
  ctx.fillStyle = active ? '#ffffff' : '#ececf5';
  ctx.font = '700 62px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(node.label, TEX_W / 2, TEX_H / 2 - 18, w - 34);

  // Tags
  ctx.fillStyle = active ? hex : 'rgba(168,168,192,0.95)';
  ctx.font = '500 32px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(node.tags.join(' · '), TEX_W / 2, TEX_H / 2 + 52, w - 34);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Where the line from `center` toward `dir` exits the panel's bounding box.
 * Keeps conduits pinned to panel edges instead of running underneath them.
 */
function boxExit(center, dir, scale) {
  const halfW = (CARD_W / 2) * scale;
  const halfH = (CARD_H / 2) * scale;
  const dx = Math.abs(dir.x);
  const dy = Math.abs(dir.y);
  // Smallest t that puts the point on a box face; guard against a zero component.
  const tx = dx > 1e-4 ? halfW / dx : Infinity;
  const ty = dy > 1e-4 ? halfH / dy : Infinity;
  const t = Math.min(tx, ty);
  return center.clone().addScaledVector(dir, t + 0.12);
}

/** Smooth arc between two panels — gentle swoop, edge to edge. */
function edgeCurve(a, b) {
  const from = new THREE.Vector3(...a.pos);
  const to = new THREE.Vector3(...b.pos);
  const dir = to.clone().sub(from).normalize();

  const start = boxExit(from, dir, a.hub ? 1.18 : 1);
  const end = boxExit(to, dir.clone().negate(), b.hub ? 1.18 : 1);

  const mid = start.clone().lerp(end, 0.5);
  // Bow the control point perpendicular to travel so parallel runs stay distinct.
  mid.z += 0.55 + (to.z - from.z) * 0.2;
  mid.y += (to.y - from.y) * 0.12;

  return new THREE.QuadraticBezierCurve3(start, mid, end);
}

export function initArchitecture3D(canvas, container, onActivate) {
  const { nodes, edges } = architectureGraph;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05050a, 0.022);

  const camera = new THREE.PerspectiveCamera(FOV, 2, 0.1, 200);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setClearAlpha(0);

  const graph = new THREE.Group();
  scene.add(graph);

  // ── Conduits ──
  const tubes = edges.map(({ from, to }) => {
    const curve = edgeCurve(byId[from], byId[to]);
    const geometry = new THREE.TubeGeometry(curve, 44, 0.028, 8, false);
    const material = new THREE.MeshBasicMaterial({
      color: 0x5a6480,
      transparent: true,
      opacity: 0.55,
    });
    const mesh = new THREE.Mesh(geometry, material);
    graph.add(mesh);
    return { mesh, material, curve, from, to };
  });

  // ── Packets ──
  const packetGeometry = new THREE.SphereGeometry(0.082, 12, 12);
  const packets = tubes.map((tube, i) => {
    const material = new THREE.MeshBasicMaterial({
      color: accentHex[byId[tube.to].accent] ?? 0x00f0ff,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(packetGeometry, material);
    graph.add(mesh);
    return { mesh, material, curve: tube.curve, offset: i * 0.17 };
  });

  // ── Node panels ──
  const cardGeometry = new THREE.PlaneGeometry(CARD_W, CARD_H);
  const cards = nodes.map((node) => {
    const accent = accentHex[node.accent] ?? 0x00f0ff;
    const idleTex = makeCardTexture(node, accent, false);
    const activeTex = makeCardTexture(node, accent, true);
    const material = new THREE.MeshBasicMaterial({
      map: idleTex,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(cardGeometry, material);
    mesh.position.set(...node.pos);
    const baseScale = node.hub ? 1.18 : 1;
    mesh.scale.setScalar(baseScale);
    mesh.userData = { node, idleTex, activeTex, material, baseScale, targetScale: baseScale };
    graph.add(mesh);
    return mesh;
  });

  // ── Camera framing: fit the whole graph regardless of container aspect ──
  // The zig-zag layout's vertical midpoint sits above the origin, so the camera
  // aims there — otherwise the graph hangs low in frame.
  const HALF_SPAN = 11.9;
  const FOCUS_Y = 0.8;
  function fitCamera(aspect) {
    const halfFov = THREE.MathUtils.degToRad(FOV) / 2;
    const distance = HALF_SPAN / (Math.tan(halfFov) * Math.max(aspect, 0.5));
    return THREE.MathUtils.clamp(distance, 12, 34);
  }

  let baseZ = 18;
  function resize() {
    const rect = container.getBoundingClientRect();
    const width = Math.max(rect.width, 1);
    const height = Math.max(rect.height, 1);
    const aspect = width / height;
    camera.aspect = aspect;
    baseZ = fitCamera(aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // ── Pointer: parallax + hover picking ──
  const pointer = new THREE.Vector2(-10, -10);
  const parallax = { x: 0, y: 0 };
  const parallaxTarget = { x: 0, y: 0 };
  const raycaster = new THREE.Raycaster();
  let activeId = null;

  function setActive(node) {
    if (!node || activeId === node.id) return;
    activeId = node.id;

    cards.forEach((card) => {
      const isActive = card.userData.node.id === node.id;
      card.userData.material.map = isActive ? card.userData.activeTex : card.userData.idleTex;
      card.userData.material.needsUpdate = true;
      card.userData.targetScale = card.userData.baseScale * (isActive ? 1.12 : 1);
    });

    tubes.forEach((tube) => {
      const touches = tube.from === node.id || tube.to === node.id;
      tube.material.color.setHex(touches ? (accentHex[node.accent] ?? 0x00f0ff) : 0x5a6480);
      tube.material.opacity = touches ? 0.95 : 0.55;
    });

    if (onActivate) onActivate(node);
  }

  function onPointerMove(e) {
    const rect = container.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    pointer.x = px * 2 - 1;
    pointer.y = -(py * 2) + 1;
    parallaxTarget.x = (px - 0.5) * 3.2;
    parallaxTarget.y = (py - 0.5) * 1.6;
  }

  function onPointerLeave() {
    pointer.set(-10, -10);
    parallaxTarget.x = 0;
    parallaxTarget.y = 0;
  }

  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('pointerleave', onPointerLeave, { passive: true });

  // ── Loop ──
  // performance.now() rather than THREE.Clock, which is deprecated in r183.
  const startedAt = performance.now();
  let rafId = null;
  let running = false;

  function tick() {
    if (!running) return;
    rafId = requestAnimationFrame(tick);

    const t = (performance.now() - startedAt) / 1000;

    // Packets ride their curves, staggered, looping.
    packets.forEach((packet) => {
      const u = (t * 0.16 + packet.offset) % 1;
      packet.curve.getPointAt(u, packet.mesh.position);
      // Fade in/out at the ends so they don't pop at the panels.
      packet.material.opacity = Math.min(1, Math.sin(u * Math.PI) * 2.2);
    });

    // Hover picking
    if (pointer.x > -5) {
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(cards, false)[0];
      if (hit) setActive(hit.object.userData.node);
    }

    // Panel scale easing
    cards.forEach((card) => {
      const current = card.scale.x;
      const next = current + (card.userData.targetScale - current) * 0.12;
      card.scale.setScalar(next);
    });

    // Camera drift + pointer parallax
    parallax.x += (parallaxTarget.x - parallax.x) * 0.045;
    parallax.y += (parallaxTarget.y - parallax.y) * 0.045;
    camera.position.set(
      Math.sin(t * 0.13) * 0.7 + parallax.x,
      Math.sin(t * 0.19) * 0.4 + parallax.y + FOCUS_Y,
      baseZ
    );
    camera.lookAt(0.4, FOCUS_Y, 0);

    // Whole graph breathes very slightly
    graph.rotation.y = Math.sin(t * 0.1) * 0.035;

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    tick();
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function destroy() {
    stop();
    window.removeEventListener('resize', resize);
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('pointerleave', onPointerLeave);
    cards.forEach((card) => {
      card.userData.idleTex.dispose();
      card.userData.activeTex.dispose();
      card.userData.material.dispose();
    });
    tubes.forEach((tube) => {
      tube.mesh.geometry.dispose();
      tube.material.dispose();
    });
    packets.forEach((packet) => packet.material.dispose());
    packetGeometry.dispose();
    cardGeometry.dispose();
    renderer.dispose();
  }

  // Seed the detail panel with the hub node.
  const hub = nodes.find((n) => n.hub) ?? nodes[0];
  setActive(hub);
  start();

  return { start, stop, destroy, setActive: (id) => setActive(byId[id]), resize };
}
