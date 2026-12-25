import { clamp, lerp, random } from '../../lib';

/** x, y, z, shade 0 to 1, colour, character code (0 picks one by shade), size, motion (see `Motion`). */
export type Point = [number, number, number, number, number, number?, number?, number?];
export type Vec = [number, number, number];
/** Returns one random character of the object. Called once for every character on screen. */
export type Shape = () => Point;

/** Character sizes, as steps of the scene's cell: full, half and a third. */
export const Size = { full: 0, half: 1, third: 2 } as const;

/** Width of a character relative to its height. */
export const ASPECT = 0.66;
export const TAU = Math.PI * 2;

export const glyph = (character: string) => character.charCodeAt(0) - 32;
export const snap = (v: number, step: number) => (Math.floor(v / step) + 0.5) * step;
export const between = (a: Vec, b: Vec, t: number): Vec => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
export const side = () => (random() < 0.5 ? -1 : 1);

/** Light from the upper front left. */
export const light = (x: number, y: number, z: number) => clamp(0.42 + 0.58 * (x * -0.3 + y * 0.62 + z * 0.55));

export function onSphere(): Vec {
  const z = random() * 2 - 1;
  const angle = random() * TAU;
  const r = Math.sqrt(1 - z * z);
  return [Math.cos(angle) * r, z, Math.sin(angle) * r];
}

/** A point on the surface of a box, lined up in rows of characters. */
export function onBox([cx, cy, cz]: Vec, [hx, hy, hz]: Vec, cell: number, lid = 1) {
  // `lid` lowers the share of the top and bottom, for boxes that hide them.
  const areas = [hy * hz, hx * hz * lid, hx * hy];
  const roll = random() * (areas[0] + areas[1] + areas[2]);
  const s = random() < 0.3 ? -1 : 1;
  const u = random() * 2 - 1;
  const v = random() * 2 - 1;
  // Several characters share a cell. All but one sit just under the surface.
  const depth = random() * 0.02;
  const grid = (t: number, half: number, step: number) => clamp(snap(t * half, step), -half, half);
  const nearEdge = (t: number, half: number) => Math.abs(t) > half - cell * 0.6;

  let p: Vec;
  let normal: Vec;
  let edge: boolean;
  if (roll < areas[0]) {
    p = [s * (hx - depth), grid(u, hy, cell), grid(v, hz, cell * ASPECT)];
    normal = [s, 0, 0];
    edge = nearEdge(p[1], hy) || nearEdge(p[2], hz);
  } else if (roll < areas[0] + areas[1]) {
    p = [grid(u, hx, cell * ASPECT), s * (hy - depth), grid(v, hz, cell)];
    normal = [0, s, 0];
    edge = nearEdge(p[0], hx) || nearEdge(p[2], hz);
  } else {
    p = [grid(u, hx, cell * ASPECT), grid(v, hy, cell), s * (hz - depth)];
    normal = [0, 0, s];
    edge = nearEdge(p[0], hx) || nearEdge(p[1], hy);
  }
  return { at: [cx + p[0], cy + p[1], cz + p[2]] as Vec, light: light(...normal), edge, normal };
}

/** One letter of a line of readable text, starting at x. */
export function letter(text: string, [x, y, z]: Vec, cell: number, ink: number): Point {
  let i: number;
  do i = Math.floor(random() * text.length);
  while (text[i] === ' ');
  return [x + (i + 0.5) * cell * ASPECT, y, z - random() * 0.02, 1, ink, glyph(text[i])];
}

/** Picks one part of an object at random, by weight. */
export function mix(...parts: [weight: number, shape: Shape][]): Shape {
  const total = parts.reduce((sum, [weight]) => sum + weight, 0);
  return () => {
    let roll = random() * total;
    for (const [weight, shape] of parts) if ((roll -= weight) < 0) return shape();
    return parts[0][1]();
  };
}

/** A line of readable text, centred on x. */
export const words =
  (text: string, [x, y, z]: Vec, cell: number, ink: number): Shape =>
  () =>
    letter(text, [x - (text.length * cell * ASPECT) / 2, y, z], cell, ink);

/** A box with bright edges and dim faces. */
export const block =
  (at: Vec, half: Vec, ink: number, edge: number, face: number): Shape =>
  () => {
    const p = onBox(at, half, 0.046);
    return [...p.at, p.edge ? edge : face + face * p.light, ink, 0, Size.half];
  };

/** One of `count` evenly spaced angles around a circle. */
export const stepAngle = (count: number) => (Math.floor(random() * count) / count) * TAU;
