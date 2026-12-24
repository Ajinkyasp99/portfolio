import { pick, random } from '../../lib';
import { Ink } from '../config';
import { between, onBox, Size, snap, TAU, type Shape, type Vec } from './kit';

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
  const r = i % 2 ? 1.12 : 0.86;
  return { ...part, at: [Math.cos(angle) * r, i % 2 ? 0.2 : -0.2, Math.sin(angle) * r] as Vec };
});

export const stack: Shape = () => {
  const roll = random();
  if (roll < 0.34) {
    const { at, edge, light } = onBox([0, 0, 0], [0.31, 0.31, 0.31], 0.05);
    return [...at, edge ? 1 : 0.1 + 0.3 * light, Ink.plain];
  }
  const part = pick(PARTS);
  if (roll < 0.52) {
    return [...between([0, 0, 0], part.at, 0.3 + snap(random(), 0.045) * 0.62), 0.75, part.ink, 0, Size.half];
  }
  const { at, edge, light } = onBox(part.at, [0.145, 0.145, 0.145], 0.05);
  return [...at, edge ? 1 : 0.14 + 0.34 * light, part.ink];
};
