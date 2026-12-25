import { lerp, pick, random } from '../../lib';
import { Ink } from '../config';
import { between, light, mix, onBox, Size, snap, stepAngle, TAU, type Shape, type Vec } from './kit';

/** What plugs into the backend core. Names are shown as labels. */
export const PARTS = [
  { name: 'Python and Django', ink: Ink.function },
  { name: 'Kafka and Redis', ink: Ink.keyword },
  { name: 'MQTT and IoT', ink: Ink.type },
  { name: 'PostgreSQL and InfluxDB', ink: Ink.string },
  { name: 'AWS and Docker', ink: Ink.function },
  { name: 'CI/CD', ink: Ink.number },
  { name: 'Local LLMs', ink: Ink.keyword },
  { name: 'React', ink: Ink.type },
].map((part, i, all) => {
  const angle = (i / all.length) * TAU;
  return { ...part, at: [Math.cos(angle) * 0.8, 0, Math.sin(angle) * 0.8] as Vec };
});

const CORE = { r: 0.17, half: 0.78 };
const core: Shape = () => {
  const angle = stepAngle(36);
  const [x, z] = [Math.cos(angle), Math.sin(angle)];
  if (random() < 0.1) {
    const r = snap(Math.sqrt(random()) * CORE.r, 0.04);
    return [x * r, CORE.half, z * r, 0.5, Ink.plain, 0, Size.half];
  }
  const y = snap(random() * 2 * CORE.half, 0.046) - CORE.half;
  const top = y > CORE.half - 0.05;
  return [x * CORE.r, y, z * CORE.r, top ? 0.95 : 0.7 * (0.3 + light(x, 0, z)), Ink.plain, 0, Size.half];
};

/** Eight streams of data rise around the core, between the rods. */
const stream: Shape = () => {
  const angle = stepAngle(8) + TAU / 16;
  return [Math.cos(angle) * 0.27, random() * 2 - 1, Math.sin(angle) * 0.27, 1, Ink.flow, 0, Size.half];
};

const rod: Shape = () => {
  const part = pick(PARTS);
  const { at, edge, light: lit } = onBox(part.at, [0.085, 0.4, 0.085], 0.046);
  return [...at, edge ? 0.95 : 0.14 + 0.25 * lit, part.ink, 0, Size.half];
};

const cable: Shape = () => {
  const { at, ink } = pick(PARTS);
  return [...between([0, 0, 0], at, lerp(0.24, 0.88, snap(random(), 1 / 14))), 1, ink, 0, Size.half];
};

const hoop: Shape = () => {
  const angle = stepAngle(140);
  return [Math.cos(angle) * 0.92, pick([-0.6, 0.6]), Math.sin(angle) * 0.92, 0.75, Ink.number, 0, Size.half];
};

/** Everything plugs into one bright column. */
export const reactor = mix([20, core], [6, stream], [44, rod], [8, cable], [10, hoop]);
