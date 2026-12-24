import { inTurn, random } from '../../lib';
import { Ink } from '../config';
import { ASPECT, glyph, onBox, side, Size, snap, type Point, type Shape, type Vec } from './kit';

/** What the screen says. "_" is the blinking cursor. */
const CODE = `const ajinkya = {
  role: "SDE 2",
  company: "CarbonMinus",
  base: "Pune, India",
  builds: [
    "event pipelines",
    "distributed systems",
    "industrial IoT",
  ],
  learning: "local AI",
  openToWork: true,
};

ship(ajinkya);_`.split('\n');

function inkFor(token: string, following: string) {
  if (token[0] === '"') return Ink.string;
  if (token === 'const') return Ink.keyword;
  if (token === 'true') return Ink.number;
  if (token === 'ship') return Ink.function;
  if (token === '_') return Ink.cursor;
  return following === ':' ? Ink.type : Ink.plain;
}

const letters = CODE.flatMap((line, row) =>
  [...line.matchAll(/"[^"]*"|\w+|[^\s\w]/g)].flatMap(({ 0: token, index }) => {
    const ink = inkFor(token, line[index + token.length]);
    const shade = /^[^\w"]/.test(token) ? 0.62 : 1;
    return [...token].flatMap((ch, i) => (ch === ' ' ? [] : [{ column: index + i, row, ink, shade, code: glyph(ch) }]));
  }),
);

const keys = ['`1234567890-=', 'QWERTYUIOP[]\\', "ASDFGHJKL;'", 'ZXCVBNM,./'].flatMap((row, r) =>
  [...row].map((ch, i) => ({ x: -0.84 + r * 0.05 + i * 0.138, z: 0.14 + r * 0.13, code: glyph(ch) })),
);
for (let i = 0; i < 9; i++) keys.push({ x: -0.32 + i * 0.08, z: 0.66, code: glyph('_') });

const nextLetter = inTurn(() => letters);
const nextKey = inTurn(() => keys);

/** A point on the open lid: across, up from the hinge, and out from the glass. */
const onLid = (x: number, up: number, out = 0): Vec => [
  x,
  -0.46 + up * 0.975 + out * 0.22,
  -0.12 - up * 0.22 + out * 0.975,
];

function frame(): Point {
  const x = random() * 2 - 1;
  const up = random() * 1.3;
  const roll = random();
  const [px, py] = roll < 0.3 ? [x, 1.3] : roll < 0.6 ? [x, 0] : [side(), up];
  return [...onLid(snap(px, 0.03), snap(py, 0.04)), 0.8, Ink.plain, 0, Size.third];
}

function trackpad(): Point {
  const x = random() * 0.5 - 0.25;
  const z = random() * 0.16 + 0.76;
  return random() < 0.6
    ? [snap(x, 0.03), -0.455, random() < 0.5 ? 0.76 : 0.92, 0.45, Ink.plain, glyph('-'), Size.third]
    : [side() * 0.25, -0.455, z, 0.45, Ink.plain, glyph('|'), Size.third];
}

export const laptop: Shape = () => {
  const part = random();
  if (part < 0.1) {
    const { column, row, ink, shade, code } = nextLetter();
    return [
      ...onLid(-0.92 + (column + 0.5) * 0.0835 * ASPECT, 1.19 - row * 0.0845, 0.02 - random() * 0.02),
      shade,
      ink,
      code,
    ];
  }
  if (part < 0.24) return frame();
  if (part < 0.38) {
    const dim = onLid(snap(random() * 1.96 - 0.98, 0.05), snap(random() * 1.26 + 0.02, 0.07), -0.04);
    return [...dim, 0.05, Ink.plain, glyph('.'), Size.half];
  }
  if (part < 0.44) {
    const { x, z, code } = nextKey();
    return [x, -0.425 - random() * 0.005, z + 0.01, 1, Ink.plain, code, Size.half];
  }
  if (part < 0.95) {
    const { at, edge } = onBox([0, -0.5, 0.42], [1, 0.035, 0.54], 0.05);
    return [...at, edge ? 0.62 : 0.03, Ink.plain, 0, Size.half];
  }
  return trackpad();
};
