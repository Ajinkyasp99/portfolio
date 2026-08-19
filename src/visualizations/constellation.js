/**
 * constellation.js — Subtle 3D network/constellation background for the hero.
 * Adapted from the previously-orphaned src/js/particles.js (never wired into
 * the page). Sized to its container rather than the full viewport, kept
 * deliberately subtle (low particle count + low opacity), and exposes
 * start()/stop() so the caller can pause rendering when the hero scrolls
 * out of view. Only ever imported via dynamic import from main.js, gated
 * behind pointer:fine, prefers-reduced-motion, and a minimum viewport width.
 */
import * as THREE from 'three';

export function initConstellation(canvas, container) {
  const rect = container.getBoundingClientRect();
  const isTablet = window.innerWidth < 1280;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, rect.width / rect.height, 0.1, 1000);
  camera.position.z = 50;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'low-power',
  });
  renderer.setSize(rect.width, rect.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

  const particleCount = isTablet ? 90 : 140;
  const positions = new Float32Array(particleCount * 3);
  const velocities = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 100;
    positions[i3 + 1] = (Math.random() - 0.5) * 100;
    positions[i3 + 2] = (Math.random() - 0.5) * 60;
    velocities[i3] = (Math.random() - 0.5) * 0.015;
    velocities[i3 + 1] = (Math.random() - 0.5) * 0.015;
    velocities[i3 + 2] = (Math.random() - 0.5) * 0.008;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0x00f0ff,
    size: 1.4,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  const lineCount = 60;
  const lineGeometry = new THREE.BufferGeometry();
  const linePositions = new Float32Array(lineCount * 6);
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));

  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x7b2ff7,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
  });

  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  scene.add(lines);

  function onResize() {
    const r = container.getBoundingClientRect();
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    renderer.setSize(r.width, r.height);
  }
  window.addEventListener('resize', onResize, { passive: true });

  // Subtle camera parallax toward the cursor — the scene reacts to the
  // viewer without needing hover targets on individual particles.
  const mouseTarget = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0 };
  function onMouseMove(e) {
    const r = container.getBoundingClientRect();
    mouseTarget.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouseTarget.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  }
  window.addEventListener('mousemove', onMouseMove, { passive: true });

  let rafId = null;
  let running = false;
  let frame = 0;
  // performance.now() rather than THREE.Clock, which is deprecated in r183.
  const startedAt = performance.now();

  function tick() {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    frame++;

    const posArray = geometry.attributes.position.array;
    const elapsed = (performance.now() - startedAt) / 1000;

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      posArray[i3] += velocities[i3] + Math.sin(elapsed * 0.2 + i) * 0.004;
      posArray[i3 + 1] += velocities[i3 + 1] + Math.cos(elapsed * 0.2 + i) * 0.004;
      posArray[i3 + 2] += velocities[i3 + 2];

      if (Math.abs(posArray[i3]) > 55) posArray[i3] *= -0.98;
      if (Math.abs(posArray[i3 + 1]) > 55) posArray[i3 + 1] *= -0.98;
      if (Math.abs(posArray[i3 + 2]) > 35) posArray[i3 + 2] *= -0.98;
    }
    geometry.attributes.position.needsUpdate = true;

    if (frame % 4 === 0) {
      const linePosArray = lineGeometry.attributes.position.array;
      let idx = 0;
      const maxDist = 16;
      const sampleCount = Math.min(particleCount, 90);

      for (let i = 0; i < sampleCount && idx < lineCount * 6; i++) {
        for (let j = i + 1; j < sampleCount && idx < lineCount * 6; j++) {
          const i3 = i * 3;
          const j3 = j * 3;
          const dx = posArray[i3] - posArray[j3];
          const dy = posArray[i3 + 1] - posArray[j3 + 1];
          const dz = posArray[i3 + 2] - posArray[j3 + 2];
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dist < maxDist) {
            linePosArray[idx++] = posArray[i3];
            linePosArray[idx++] = posArray[i3 + 1];
            linePosArray[idx++] = posArray[i3 + 2];
            linePosArray[idx++] = posArray[j3];
            linePosArray[idx++] = posArray[j3 + 1];
            linePosArray[idx++] = posArray[j3 + 2];
          }
        }
      }
      for (let i = idx; i < lineCount * 6; i++) linePosArray[i] = 0;
      lineGeometry.attributes.position.needsUpdate = true;
    }

    mouse.x += (mouseTarget.x - mouse.x) * 0.04;
    mouse.y += (mouseTarget.y - mouse.y) * 0.04;
    camera.position.x = mouse.x * 6;
    camera.position.y = mouse.y * 4;
    camera.lookAt(0, 0, 0);

    points.rotation.y = elapsed * 0.02;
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
    window.removeEventListener('resize', onResize);
    window.removeEventListener('mousemove', onMouseMove);
    renderer.dispose();
    geometry.dispose();
    material.dispose();
    lineGeometry.dispose();
    lineMaterial.dispose();
  }

  start();

  return { start, stop, destroy };
}
