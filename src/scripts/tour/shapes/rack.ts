import { random } from '../../lib';
import { Ink } from '../config';
import { glyph, letter, onBox, side, Size, snap, type Shape } from './kit';

/** The pipeline from bottom to top. */
const UNITS: [name: string, ink: number][] = [
  ['DEVICES', Ink.plain],
  ['GATEWAY', Ink.function],
  ['MQTT + KAFKA', Ink.keyword],
  ['ALERTS', Ink.string],
  ['INFLUXDB', Ink.number],
  ['DASHBOARD', Ink.type],
];

export const rack: Shape = () => {
  const part = random();
  const unit = Math.floor(random() * UNITS.length);
  const [name, ink] = UNITS[unit];
  const y = -0.84 + unit * 0.335;

  // Cables on both sides, with data moving up them.
  if (part < 0.06) {
    const jitter = () => (random() - 0.5) * 0.02;
    return [side() * 0.93 + jitter(), random() * 2 - 1, 0.3 + jitter(), 1, Ink.flow, 0, Size.half];
  }
  // Posts.
  if (part < 0.15) {
    const z = random() < 0.6 ? 0.5 : -0.5;
    return [side() * 0.84, snap(random() * 2.1 - 1.05, 0.046), z, 0.42, Ink.plain, glyph('|'), Size.half];
  }
  if (part < 0.42) return letter(name, [-0.72, y, 0.545], 0.092, ink);
  // Status lights, three on and one off.
  if (part < 0.5) {
    const i = Math.floor(random() * 4);
    const on = i < 3;
    return [
      0.44 + i * 0.085,
      y + 0.045,
      0.54 - random() * 0.01,
      on ? 1 : 0.3,
      on ? Ink.type : Ink.plain,
      glyph('*'),
      Size.half,
    ];
  }
  // Vents.
  if (part < 0.58) {
    const i = Math.floor(random() * 8);
    return [0.41 + i * 0.042, y - 0.045, 0.54 - random() * 0.01, 0.5, ink, glyph('|'), Size.half];
  }
  const { at, edge, normal, light } = onBox([0, y, 0], [0.78, 0.13, 0.5], 0.046);
  return [...at, edge ? 0.85 : normal[2] > 0 ? 0.13 : 0.12 + 0.2 * light, ink, 0, Size.half];
};
