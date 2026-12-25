import { pick, random } from '../../lib';
import { Ink } from '../config';
import { letter, mix, onBox, Size, type Shape } from './kit';

/** From the bottom up. */
const FLOORS: [name: string, ink: number][] = [
  ['SERVERS', Ink.type],
  ['DATABASES', Ink.function],
  ['QUEUES', Ink.keyword],
  ['API', Ink.string],
];
const height = (floor: number) => -0.78 + floor * 0.5;

const slab: Shape = () => {
  const floor = Math.floor(random() * FLOORS.length);
  const { at, edge, normal, light } = onBox([0, height(floor), 0], [0.8, 0.07, 0.62], 0.046);
  const groove = normal[1] > 0 && Math.abs(((at[0] + 4) % 0.32) - 0.16) < 0.02;
  return [...at, edge ? 0.95 : groove ? 0.45 : 0.1 + 0.08 * light, FLOORS[floor][1], 0, Size.half];
};

const name: Shape = () => {
  const floor = Math.floor(random() * FLOORS.length);
  const [text, ink] = FLOORS[floor];
  return letter(text, [-0.74, height(floor), 0.66], 0.115, ink);
};

/** Data rising through every layer. */
const stream: Shape = () => {
  const jitter = () => (random() - 0.5) * 0.03;
  const [x, z] = [pick([-0.5, 0, 0.5]), pick([-0.3, 0.25])];
  return [x + jitter(), random() * 2 - 1, z + jitter(), 1, Ink.flow, 0, Size.half];
};

/** The backend pulled apart, from the API down to the servers. */
export const layers = mix([70, slab], [10, name], [9, stream]);
