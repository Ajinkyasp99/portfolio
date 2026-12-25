import { random } from '../../lib';
import { GATES, Ink, Motion } from '../config';
import { block, glyph, mix, onBox, side, Size, snap, words, type Point, type Shape, type Vec } from './kit';

/** The review workflow of the research paper platform. */
const STATES: [name: string, ink: number][] = [
  ['SUBMISSION', Ink.function],
  ['REVIEW', Ink.string],
  ['DECISION', Ink.keyword],
  ['PUBLISH', Ink.type],
];
/** A point on the way through the gates. Whole numbers are gates. */
const along = (gate: number): Vec => {
  const [x, y, z] = GATES.first.map((from, i) => from + GATES.step[i] * gate);
  return [x, y, z];
};
const anyGate = () => Math.floor(random() * GATES.count);

const frame: Shape = () => {
  const gate = anyGate();
  const [x, y, z] = along(gate);
  const { at, edge } =
    random() < 0.4
      ? onBox([x, y + 0.56, z], [0.45, 0.1, 0.05], 0.046)
      : onBox([x + side() * 0.4, y + 0.03, z], [0.05, 0.43, 0.05], 0.046);
  return [...at, edge ? 0.9 : 0.12, STATES[gate][1], 0, Size.half];
};

const signs = STATES.map(([name, ink], gate) => {
  const [x, y, z] = along(gate);
  return words(name, [x, y + 0.56, z + 0.09], 0.1, ink);
});

const track: Shape = () => {
  const [x, y, z] = along(-0.5 + snap(random(), 1 / 52) * 4.2);
  return [x, y - 0.42, z, 0.8, Ink.plain, 0, Size.half];
};

/** Half the width and height of the paper. It fits between the posts. */
const PAPER = [0.19, 0.25];
const [px, py, pz] = along(0);
const page = block([px, py + 0.02, pz], [PAPER[0], PAPER[1], 0.02], Ink.plain, 1, 0.09);
const print: Shape = () => {
  const row = Math.floor(random() * 5);
  const width = PAPER[0] * (row === 0 ? 0.8 : row === 4 ? 0.7 : 1.4);
  const x = px - PAPER[0] * 0.7 + snap(random() * width, 0.03);
  const y = py + 0.02 + PAPER[1] * (0.62 - row * 0.3);
  return [x, y, pz + 0.04, 0.85, row ? Ink.function : Ink.string, glyph(row ? '-' : '='), Size.half];
};
const paper = mix([3, page], [1, print]);

/** A paper on its way through the four stages of review. The shader moves it. */
export const gates = mix(
  [60, frame],
  [10, () => signs[anyGate()]()],
  [6, track],
  [
    14,
    () => {
      const [x, y, z, shade, ink, code, size] = paper();
      return [x, y, z, shade, ink, code, size, Motion.travel] satisfies Point;
    },
  ],
);
