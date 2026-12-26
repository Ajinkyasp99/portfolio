import { clamp, pick, random } from '../../lib';
import { Ink, Motion, WAVES } from '../config';
import { block, glyph, mix, Size, snap, words, type Shape, type Vec } from './kit';

/** WhisperWave: one phone sings a message, and the sound crosses over to another that writes it down. */
const PHONE: Vec = [0.27, 0.52, 0.03];
const LEFT = -0.74;
const RIGHT = 0.74;
const FRONT = 0.06;
/** Height of the letters on the screens. */
const TEXT = 0.092;

/** Half-angle of the arcs. */
const SPREAD = 0.66;
/** Distances between the arcs, as shares of the way. They close up, like a chirp that rises. */
const ARCS = [0.02, 0.24, 0.44, 0.61, 0.76, 0.89];
/** Characters along an arc. Every arc grows to full length, so all have enough for that. */
const ALONG = 40;

/** Arcs of sound. The shader sends them across. */
const sound: Shape = () => {
  const r = pick(ARCS) * WAVES.reach;
  const angle = ((Math.floor(random() * (ALONG + 1)) / ALONG) * 2 - 1) * SPREAD;
  const [x, y, z] = WAVES.from;
  return [
    x + Math.cos(angle) * r,
    y + Math.sin(angle) * r,
    z + pick([-0.05, 0, 0.05]),
    1 - 0.35 * Math.abs(angle / SPREAD),
    Math.abs(angle) > SPREAD * 0.7 ? Ink.number : Ink.function,
    0,
    Size.half,
    Motion.wave,
  ];
};

/** What a chirp looks like to the receiver: a line that climbs through the band, again and again. */
const chirps: Shape = () => {
  const t = random();
  const climb = (t * 3) % 1;
  return [
    RIGHT - 0.2 + snap(t * 0.4, 0.02),
    -0.36 + snap(climb * 0.26, 0.03),
    FRONT - random() * 0.01,
    0.55 + 0.45 * climb,
    Ink.function,
    0,
    Size.half,
  ];
};

/** The band the chirps climb through. */
const band: Shape = () => [
  RIGHT + snap(random() * 0.42 - 0.21, 0.025),
  pick([-0.39, -0.07]),
  FRONT - 0.01,
  0.4,
  Ink.plain,
  glyph('-'),
  Size.half,
];

/** How loud the message is, on the phone that plays it. */
const LEVELS = [0.3, 0.55, 0.85, 0.6, 1, 0.7, 0.9, 0.45, 0.25];
const levels: Shape = () => {
  const i = Math.floor(random() * LEVELS.length);
  const y = snap(random() * 2 - 1, 0.2) * LEVELS[i];
  return [LEFT + (i - 4) * 0.046, -0.22 + clamp(y, -1, 1) * 0.13, FRONT, 0.95, Ink.type, 0, Size.half];
};

const phone = (x: number, ink: number) => block([x, 0, 0], PHONE, ink, 1, 0.05);

export const waves = mix(
  [21, phone(LEFT, Ink.type)],
  [21, phone(RIGHT, Ink.function)],
  [2, words('Send', [LEFT, 0.39, FRONT], TEXT, Ink.type)],
  [4, words('Meet at', [LEFT, 0.22, FRONT], TEXT, Ink.plain)],
  [4, words('gate 4', [LEFT, 0.11, FRONT], TEXT, Ink.plain)],
  [5, levels],
  [2, words('Heard', [RIGHT, 0.39, FRONT], TEXT, Ink.function)],
  [4, words('Meet at', [RIGHT, 0.22, FRONT], TEXT, Ink.plain)],
  [4, words('gate 4', [RIGHT, 0.11, FRONT], TEXT, Ink.plain)],
  [5, chirps],
  [3, band],
  [24, sound],
  [4, words('18.4 kHz', [0, -0.72, 0], 0.11, Ink.function)],
);
