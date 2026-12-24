import { lerp, random } from '../../lib';
import { Ink } from '../config';
import { onBox, side, snap, type Shape } from './kit';

const DEPTH = 0.15;

/** A large ">_" with a blinking cursor. */
export const prompt: Shape = () => {
  const roll = random();
  const facing = random() < 0.62 ? 1 : side() > 0 ? -1 : 0;
  if (roll < 0.62) {
    const arm = side();
    const t = facing ? random() : snap(random(), 1 / 22);
    const across = facing ? (random() * 2 - 1) * 0.17 : side() * 0.17;
    let x = lerp(-0.92, -0.08, t) + across * 0.558 * arm;
    let y = arm * lerp(0.66, 0, t) + across * 0.78;
    if (facing) [x, y] = [snap(x, 0.04), snap(y, 0.06)];
    const z = facing ? facing * (DEPTH - random() * 0.02) : snap((random() * 2 - 1) * DEPTH, 0.04);
    return [x, y, z, facing > 0 ? 0.9 : facing ? 0.2 : 0.5, Ink.function];
  }
  const { at, normal } = onBox([0.56, -0.62, 0], [0.42, 0.1, DEPTH], 0.06);
  return [...at, normal[2] > 0 ? 1 : 0.45, Ink.cursor];
};
