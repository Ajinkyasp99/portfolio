import { random } from '../../lib';
import { Ink } from '../config';
import { glyph, letter, onBox, Size, snap, type Point, type Shape } from './kit';

const BOARD = -0.42;
const TRACE_INKS = [Ink.string, Ink.function, Ink.number, Ink.keyword];
const BOLT = [
  [0.18, 1],
  [-0.62, -0.14],
  [-0.08, -0.14],
  [-0.24, -1],
  [0.66, 0.24],
  [0.12, 0.24],
  [0.5, 1],
];

function insideBolt(x: number, y: number) {
  let inside = false;
  for (let i = 0, j = BOLT.length - 1; i < BOLT.length; j = i++) {
    const [ax, ay] = BOLT[i];
    const [bx, by] = BOLT[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Pins along each edge, and traces that fan out from them. */
function trace(): Point {
  const edge = Math.floor(random() * 4);
  const offset = -0.5 + Math.floor(random() * 8) / 7;
  const t = snap(random(), 1 / 13);
  const out = 0.68 + t * 0.55;
  const along = offset + (t > 0.45 ? (t - 0.45) * offset * 0.9 : 0);
  const [x, z] = [
    [out, along],
    [-out, along],
    [along, out],
    [along, -out],
  ][edge];
  const pin = t < 0.12;
  return [x, BOARD - (pin ? 0.04 : 0.09), z, pin ? 1 : 0.85, pin ? Ink.string : TRACE_INKS[edge], 0, Size.half];
}

export const chip: Shape = () => {
  const part = random();
  if (part < 0.08) {
    const spot = () => snap(random() * 2.4 - 1.2, 0.11);
    return [spot(), BOARD - 0.1, spot(), 0.2, Ink.type, glyph('+'), Size.half];
  }
  if (part < 0.24) return trace();
  if (part < 0.58) {
    const { at, edge, light } = onBox([0, BOARD, 0], [0.64, 0.08, 0.64], 0.046);
    return [...at, edge ? 0.8 : 0.08 + 0.14 * light, Ink.plain, 0, Size.half];
  }
  if (part < 0.61) return letter('LOCAL AI', [-0.245, BOARD + 0.12, 0.47], 0.092, Ink.plain);
  if (part < 0.72) {
    const { at, edge, light } = onBox([0, BOARD + 0.12, -0.06], [0.34, 0.03, 0.34], 0.046);
    return [...at, edge ? 0.95 : 0.3 * light, Ink.number, 0, Size.half];
  }
  let x: number;
  let y: number;
  do {
    x = random() * 1.3 - 0.64;
    y = random() * 2 - 1;
  } while (!insideBolt(x, y));
  const front = random() < 0.75;
  const [bx, by] = [snap(x * 0.56, 0.03), snap(y * 0.56, 0.046)];
  const z = (front ? 0.09 : -0.09) - 0.06 - random() * 0.01;
  return [bx, BOARD + 0.8 + by, z, front ? 0.72 + by * 0.4 : 0.32, Ink.string, 0, Size.half];
};
