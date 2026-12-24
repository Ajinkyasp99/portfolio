import { random } from '../../lib';
import { Ink } from '../config';
import { glyph, onBox, side, snap, type Shape } from './kit';

/** A terminal with split panes. Once it has settled, the real screenshot fades in over it. */
const LINES = Array.from({ length: 46 }, (_, i) => {
  const pane = i % 3;
  return {
    x: [-1.2, -0.72, 0.3][pane],
    y: 0.6 - Math.floor(i / 3) * 0.085,
    width: [0.34, 0.86, 0.86][pane] * (0.3 + 0.7 * random()),
    shade: 0.62 + 0.38 * random(),
    ink: [Ink.plain, Ink.type, Ink.string, Ink.function, Ink.keyword, Ink.plain, Ink.number][i % 7],
  };
});

export const terminal: Shape = () => {
  const part = random();
  if (part < 0.22) {
    const { at } = onBox([0, 0, -0.05], [1.25, 0.78, 0.02], 0.06);
    return [...at, 0.06, Ink.function];
  }
  if (part < 0.42) {
    return random() < 0.6
      ? [snap(random() * 2.5 - 1.25, 0.04), side() * 0.78, 0.01, 0.8, Ink.function]
      : [side() * 1.25, snap(random() * 1.56 - 0.78, 0.06), 0.01, 0.8, Ink.function];
  }
  if (part < 0.48) return [snap(random() * 2.5 - 1.25, 0.04), 0.7, 0.01, 0.5, Ink.plain, glyph('-')];
  if (part < 0.54) {
    return random() < 0.6
      ? [random() < 0.5 ? -0.78 : 0.24, snap(random() * 1.44 - 0.78, 0.06), 0.01, 0.5, Ink.plain, glyph('|')]
      : [0.24 + snap(random(), 0.04), -0.03, 0.01, 0.5, Ink.plain, glyph('-')];
  }
  const line = LINES[Math.floor(random() * LINES.length)];
  return [line.x + snap(random() * line.width, 0.04), line.y, 0.02 - random() * 0.01, line.shade, line.ink];
};
