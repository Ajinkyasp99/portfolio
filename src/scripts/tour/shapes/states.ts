import { lerp, pick, random } from '../../lib';
import { Ink } from '../config';
import { ASPECT, letter, onBox, side, Size, snap, type Point, type Shape, type Vec } from './kit';

/** The review workflow of the research paper platform. */
const STATES: { name: string; ink: number; at: Vec }[] = [
  { name: 'SUBMISSION', ink: Ink.function, at: [-0.55, 0.74, 0.12] },
  { name: 'REVIEW', ink: Ink.string, at: [0.5, 0.25, -0.12] },
  { name: 'DECISION', ink: Ink.keyword, at: [-0.5, -0.25, 0.12] },
  { name: 'PUBLISH', ink: Ink.type, at: [0.55, -0.74, -0.12] },
];
const CELL = 0.098;

/** A curve that leaves one box sideways and lands on top of the next. */
function arrow(): Point {
  const i = Math.floor(random() * (STATES.length - 1));
  const a = STATES[i].at;
  const b = STATES[i + 1].at;
  const start: Vec = [a[0] + Math.sign(b[0] - a[0]) * 0.46, a[1], a[2]];
  const end: Vec = [b[0], b[1] + 0.2, b[2]];
  if (random() < 0.25) {
    const spread = Math.floor(random() * 4) * 0.036;
    return [end[0] + side() * spread, end[1] + spread * 0.95, end[2], 1, Ink.plain, 0, Size.half];
  }
  const bend: Vec = [end[0], start[1], lerp(start[2], end[2], 0.5)];
  const t = snap(random(), 1 / 17);
  const v = 1 - t;
  const at = (k: number) => v * v * start[k] + 2 * t * v * bend[k] + t * t * end[k];
  return [at(0), at(1), at(2), 0.9, Ink.plain, 0, Size.half];
}

export const states: Shape = () => {
  const part = random();
  const { name, ink, at: centre } = pick(STATES);
  if (part < 0.26) {
    const [x, y, z] = centre;
    return letter(name, [x - (name.length * CELL * ASPECT) / 2, y, z + 0.115], CELL, ink);
  }
  if (part < 0.48) return arrow();
  const { at, edge, light } = onBox(centre, [0.46, 0.165, 0.09], CELL / 2);
  return [...at, edge ? 0.95 : 0.07 + 0.12 * light, ink, 0, Size.half];
};
