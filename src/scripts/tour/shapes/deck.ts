import { Ink } from '../config';
import { block, mix, Size, words, type Point, type Shape, type Vec } from './kit';

/**
 * OxiDeck: a laptop, a tablet and a phone, each showing its part of the same
 * question. Once they have settled, the real devices fade in over them (`#deck` in tour.css).
 */
const small =
  (text: string, at: Vec, ink: number): Shape =>
  () => {
    const [x, y, z, shade, , code] = words(text, at, 0.062, ink)();
    return [x, y, z, shade, ink, code, Size.half] satisfies Point;
  };

const laptop = mix(
  [30, block([-0.1, 0.3, -0.3], [0.86, 0.55, 0.025], Ink.plain, 0.9, 0.04)],
  [16, block([-0.1, -0.27, 0.06], [0.9, 0.03, 0.36], Ink.plain, 0.7, 0.05)],
  [3, words('$ deck claude', [-0.36, 0.62, -0.24], 0.092, Ink.type)],
  [3, words('Claude needs you', [-0.27, 0.46, -0.24], 0.092, Ink.string)],
);

const tablet = mix(
  [18, block([0.52, -0.2, 0.52], [0.44, 0.283, 0.025], Ink.function, 0.95, 0.05)],
  [2, small('Shared shelf', [0.36, -0.01, 0.57], Ink.plain)],
  [2, small('checkout-bug.png', [0.44, -0.13, 0.57], Ink.function)],
  [2, small('release-notes.md', [0.44, -0.23, 0.57], Ink.function)],
  [2, small('cargo test', [0.32, -0.33, 0.57], Ink.function)],
);

const phone = mix(
  [14, block([-0.7, -0.24, 0.56], [0.2, 0.43, 0.025], Ink.string, 1, 0.05)],
  [2, small('Run this?', [-0.7, 0.04, 0.61], Ink.plain)],
  [5, block([-0.7, -0.24, 0.6], [0.15, 0.07, 0.015], Ink.type, 0.95, 0.1)],
  [2, small('Allow', [-0.7, -0.24, 0.64], Ink.type)],
  [5, block([-0.7, -0.45, 0.6], [0.15, 0.07, 0.015], Ink.keyword, 0.95, 0.1)],
  [2, small('Deny', [-0.7, -0.45, 0.64], Ink.keyword)],
);

export const deck = mix([52, laptop], [26, tablet], [30, phone]);
