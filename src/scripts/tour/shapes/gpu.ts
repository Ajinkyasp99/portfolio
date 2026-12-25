import { pick, random } from '../../lib';
import { FANS, Ink, Motion } from '../config';
import { block, light, mix, onSphere, Size, snap, stepAngle, TAU, words, type Shape } from './kit';

const BLADES = 9;

const rim: Shape = () => {
  const angle = stepAngle(60);
  const r = random() < 0.65 ? 0.335 : 0.31;
  return [pick(FANS.x) + Math.cos(angle) * r, FANS.y + Math.sin(angle) * r, 0.16, 0.95, Ink.number, 0, Size.half];
};

/** Curved blades, three characters wide and brightest in front. The shader turns them. */
const blade: Shape = () => {
  const t = snap(random(), 1 / 9);
  const row = Math.floor(random() * 3) * 0.1;
  const angle = (Math.floor(random() * BLADES) / BLADES) * TAU + t * 0.85 + row;
  const r = 0.08 + t * 0.2;
  return [
    pick(FANS.x) + Math.cos(angle) * r,
    FANS.y + Math.sin(angle) * r,
    0.15,
    0.85 - row * 2.4,
    Ink.function,
    0,
    Size.half,
    Motion.fan,
  ];
};

const hub: Shape = () => {
  const [x, y, z] = onSphere();
  const r = 0.06;
  return [pick(FANS.x) + x * r, FANS.y + y * r, 0.16 + z * r, 0.08 + 0.9 * light(x, y, z), Ink.string, 0, Size.half];
};

/** A graphics card with spinning fans. */
export const gpu = mix(
  [48, block([0, 0, 0], [0.96, 0.46, 0.13], Ink.plain, 0.95, 0.06)],
  [10, rim],
  [17, blade],
  [3, hub],
  [4, words('LOCAL AI', [0.62, -0.36, 0.17], 0.1, Ink.string)],
  [3, words('no cloud needed', [-0.36, -0.36, 0.17], 0.082, Ink.plain)],
  // Bracket and connector.
  [8, block([-1.03, -0.03, 0], [0.025, 0.56, 0.17], Ink.plain, 0.8, 0.25)],
  [6, block([-0.2, -0.53, -0.02], [0.46, 0.06, 0.02], Ink.string, 1, 0.5)],
);
