import { pick, random } from '../../lib';
import { Ink } from '../config';
import { between, light, onBox, Size, snap, TAU, type Shape, type Vec } from './kit';

/** Devices spread evenly over a sphere, each linked to its three nearest neighbours. */
const NODES: Vec[] = Array.from({ length: 18 }, (_, i) => {
  const y = 1 - (i + 0.5) / 9;
  const r = Math.sqrt(1 - y * y);
  const angle = i * 2.39996;
  return [Math.cos(angle) * r, y, Math.sin(angle) * r];
});
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const LINKS = NODES.flatMap((node) =>
  NODES.filter((other) => other !== node)
    .sort((a, b) => dot(node, b) - dot(node, a))
    .slice(0, 3)
    .map((other) => [node, other]),
);

export const globe: Shape = () => {
  const part = random();
  if (part < 0.42) {
    const y = snap(random() * 1.7 - 0.85, 0.046);
    const r = Math.sqrt(Math.max(0.01, 0.74 - y * y));
    const around = Math.max(6, Math.round((TAU * r) / 0.034));
    const angle = (Math.floor(random() * around) / around) * TAU;
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    const onGrid = Math.abs(Math.sin(angle * 6)) < 0.12 || Math.abs(Math.sin(y * 11)) < 0.14;
    return [x * r, y, z * r, onGrid ? 0.52 : 0.13 + 0.12 * light(x, y, z), onGrid ? Ink.type : Ink.function];
  }
  if (part < 0.68) {
    const { at, edge, light: shade } = onBox(pick(NODES), [0.075, 0.075, 0.075], 0.036);
    return [...at, edge ? 1 : 0.35 + 0.4 * shade, Ink.type, 0, Size.half];
  }
  const link = Math.floor(random() * LINKS.length);
  const t = snap(random(), 0.03);
  const p = between(LINKS[link][0], LINKS[link][1], t);
  const lift = (1 + 0.18 * Math.sin(t * Math.PI)) / Math.hypot(...p);
  return [p[0] * lift, p[1] * lift, p[2] * lift, 0.85, link % 3 ? Ink.plain : Ink.string, 0, Size.half];
};
