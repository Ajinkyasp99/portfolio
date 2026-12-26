import { pick, random } from '../../lib';
import { Ink, Motion, SLOPE } from '../config';
import { ASPECT, glyph, light, mix, onBox, side, Size, snap, stepAngle, TAU, type Point, type Shape, type Vec } from './kit';

/** Ice Suffering: Pip the fox on a wooden sled. He stays put while the shader pulls the slope past him. */
const STEP = 0.042;
/** Height of the snow where the sled is. */
const GROUND = -0.68;
type Paint = (normal: Vec) => [shade: number, ink: number];

/** Leans something that stands on flat ground onto the slope. */
const lean = ([x, y, z]: Vec): Vec => [x, y - z * SLOPE.drop, z];
const plain =
  (ink: number, strength = 1): Paint =>
  (n) => [(0.25 + 0.75 * light(...n)) * strength, ink];

/** An egg, in rows of characters. Three in four are on the side that faces the visitor. */
const ball =
  ([cx, cy, cz]: Vec, [rx, ry, rz]: Vec, paint: Paint): Shape =>
  () => {
    const y = Math.max(-0.98, Math.min(0.98, snap(random() * 2 - 1, STEP / ry)));
    const ring = Math.sqrt(1 - y * y);
    const angle = stepAngle(Math.max(5, Math.round((TAU * ring * Math.max(rx, rz)) / (STEP * ASPECT))));
    const back = random() < 0.25 ? -1 : 1;
    const n: Vec = [Math.cos(angle) * ring, y, Math.abs(Math.sin(angle)) * ring * back];
    const [shade, ink] = paint(n);
    const deep = 1 - random() * 0.02;
    return [...lean([cx + n[0] * rx * deep, cy + y * ry * deep, cz + n[2] * rz * deep]), shade, ink, 0, Size.half];
  };

/** A cone that stands on its base. `paint` gets the height, 0 to 1. */
const cone = (
  [cx, cy, cz]: Vec,
  radius: number,
  height: number,
  paint: (up: number, shade: number) => [number, number],
): Point => {
  const up = snap(1 - Math.sqrt(random()), STEP / height);
  const r = radius * Math.max(0, 1 - up);
  const angle = stepAngle(Math.max(4, Math.round((TAU * r) / (STEP * ASPECT))));
  const [x, z] = [Math.cos(angle), Math.sin(angle)];
  const [shade, ink] = paint(up, 0.2 + 0.8 * light(x * 0.9, 0.4, z * 0.9));
  return [...lean([cx + x * r, cy + up * height, cz + z * r]), shade, ink, 0, Size.half];
};

const box =
  (at: Vec, half: Vec, ink: number, strength = 1): Shape =>
  () => {
    const p = onBox(at, half, STEP);
    return [...lean(p.at), (p.edge ? 0.95 : 0.35 + 0.4 * p.light) * strength, ink, 0, Size.half];
  };

const close = (n: Vec, x: number, y: number, size: number) => n[2] > 0 && Math.hypot(Math.abs(n[0]) - x, n[1] - y) < size;
/** Orange fur, white cheeks and two dark eyes with a glint. */
const face: Paint = (n) => {
  if (close(n, 0.37, 0.13, 0.075)) return [1, Ink.plain];
  if (close(n, 0.41, 0.03, 0.2)) return [0, Ink.plain];
  if (n[2] > 0 && n[1] < -0.2) return plain(Ink.plain)(n);
  return plain(Ink.string)(n);
};
/** A green coat, open over a white belly. */
const coat: Paint = (n) => (n[2] > 0.3 && Math.hypot(n[0], n[1] + 0.15) < 0.5 ? plain(Ink.plain)(n) : plain(Ink.type)(n));

const Z = 0.08;
const ears: Shape = () =>
  cone([side() * 0.21, 0.4, Z], 0.14, 0.32, (up, shade) => (up > 0.7 ? [0.32, Ink.plain] : [shade, Ink.string]));

const fox = mix(
  [30, ball([0, 0.24, Z + 0.02], [0.35, 0.3, 0.29], face)],
  [4, ball([0, 0.13, Z + 0.28], [0.12, 0.085, 0.13], plain(Ink.plain))],
  [1.2, ball([0, 0.17, Z + 0.41], [0.045, 0.035, 0.03], () => [0, Ink.plain])],
  [8, ears],
  [17, ball([0, -0.25, Z], [0.25, 0.27, 0.22], coat)],
  [5, ball([0, -0.045, Z + 0.02], [0.23, 0.06, 0.22], plain(Ink.keyword))],
  [3, ball([-0.36, -0.13, Z + 0.04], [0.17, 0.075, 0.08], plain(Ink.type))],
  [3, ball([0.36, -0.13, Z + 0.04], [0.17, 0.075, 0.08], plain(Ink.type))],
  [1.5, ball([-0.53, -0.12, Z + 0.05], [0.07, 0.075, 0.07], plain(Ink.string))],
  [1.5, ball([0.53, -0.12, Z + 0.05], [0.07, 0.075, 0.07], plain(Ink.string))],
  [2.5, ball([-0.14, -0.46, Z + 0.26], [0.085, 0.09, 0.13], plain(Ink.string))],
  [2.5, ball([0.14, -0.46, Z + 0.26], [0.085, 0.09, 0.13], plain(Ink.string))],
  [6, ball([0.24, -0.22, Z - 0.34], [0.14, 0.16, 0.24], (n) => plain(n[2] < -0.45 ? Ink.plain : Ink.string)(n))],
);

const sled = mix(
  [3, box([-0.2, -0.545, Z], [0.055, 0.018, 0.4], Ink.string)],
  [3, box([0, -0.545, Z], [0.055, 0.018, 0.4], Ink.string)],
  [3, box([0.2, -0.545, Z], [0.055, 0.018, 0.4], Ink.string)],
  [3, box([-0.27, -0.64, Z + 0.03], [0.02, 0.022, 0.48], Ink.keyword)],
  [3, box([0.27, -0.64, Z + 0.03], [0.02, 0.022, 0.48], Ink.keyword)],
  [3, box([0, -0.5, Z + 0.47], [0.29, 0.03, 0.025], Ink.keyword)],
);

/** Lets the slope carry something along. */
const slides =
  (shape: Shape): Shape =>
  () => {
    const [x, y, z, shade, ink, code, size] = shape();
    return [x, y, z, shade, ink, code, size, Motion.slide];
  };
const alongSlope = () => SLOPE.from + random() * SLOPE.length;

/** Half the width of the ice at a place on the slope. */
const ICE = 0.4;
const ice: Shape = () => {
  const [x, z] = [snap((random() * 2 - 1) * ICE, STEP * ASPECT), snap(alongSlope(), STEP)];
  const rim = Math.abs(x) > ICE - 0.04;
  // Cracks that wander across, and repeat where the slope starts again.
  const turns = (z / SLOPE.length) * TAU;
  const crack = Math.abs(Math.sin(turns * 3 + Math.sin(x * 9) * 1.6)) < 0.13;
  return [...lean([x, GROUND, z]), rim ? 0.95 : crack ? 0.85 : 0.3, rim || crack ? Ink.plain : Ink.function, 0, Size.half];
};
const snow: Shape = () => {
  const x = side() * (ICE + Math.sqrt(random()) * 0.62);
  return [...lean([x, GROUND + (Math.abs(x) - ICE) * 0.12, alongSlope()]), 0.28 + 0.3 * random(), Ink.plain, glyph(pick(['.', '.', ':', '*'])), Size.half];
};

/** Places on the slope: sideways, along (as a share of its length) and size. */
const TREES: Vec[] = [
  [-0.8, 0.05, 1],
  [0.82, 0.2, 0.85],
  [-0.86, 0.4, 0.75],
  [0.8, 0.55, 1],
  [-0.78, 0.72, 0.9],
  [0.88, 0.88, 0.8],
];
const CRYSTALS: Vec[] = [
  [0.62, 0.38, 1],
  [-0.62, 0.57, 0.8],
];
const spot = ([x, along]: Vec): Vec => [x, GROUND, SLOPE.from + along * SLOPE.length];

/** Three tiers, each with snow on its lower edge. */
const tree: Shape = () => {
  const place = pick(TREES);
  const [x, y, z] = spot(place);
  const size = place[2];
  const tier = pick([0, 0, 0, 1, 1, 2]);
  return cone([x, y + (0.06 + tier * 0.17) * size, z], (0.21 - tier * 0.05) * size, 0.3 * size, (up, shade) =>
    up < 0.2 ? [0.55 + 0.45 * shade, Ink.plain] : [shade * 0.85, Ink.type],
  );
};
const crystal: Shape = () => {
  const place = pick(CRYSTALS);
  const [x, y, z] = spot(place);
  const lump = pick([-1, 0, 0, 1]);
  return cone([x + lump * 0.07, y, z + lump * 0.03], 0.06, (lump ? 0.2 : 0.34) * place[2], (up, shade) => [0.3 + 0.7 * shade + up * 0.1, Ink.number]);
};
const COINS = 5;
const coin: Shape = () => {
  const i = Math.floor(random() * COINS);
  const angle = stepAngle(12);
  const r = random() < 0.65 ? 0.055 : 0.02;
  const z = SLOPE.from + (0.1 + i * 0.13) * SLOPE.length;
  return [...lean([-0.56 + Math.cos(angle) * r, GROUND + 0.13 + Math.sin(angle) * r, z]), 1, Ink.string, r > 0.05 ? 0 : glyph('$'), Size.half];
};

export const downhill = mix(
  [46, fox],
  [9, sled],
  [17, slides(ice)],
  [8, slides(snow)],
  [19, slides(tree)],
  [3, slides(crystal)],
  [4, slides(coin)],
);
