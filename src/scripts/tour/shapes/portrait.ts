import { clamp, inTurn, random } from '../../lib';
import { Ink } from '../config';
import type { Shape } from './kit';

const SIZE = 210;
const ROW = 0.027;
const COLUMN = 0.0178;
let cells: [x: number, y: number, shade: number][] = [];

/** Reads the photo once into a grid of characters, leaving out its white background. */
export async function readPortrait(src: string) {
  const image = Object.assign(new Image(), { src });
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, SIZE, SIZE);
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  const luma = (x: number, y: number) => {
    const i = (y * SIZE + x) * 4;
    return (data[i] * 0.35 + data[i + 1] * 0.5 + data[i + 2] * 0.15) / 255;
  };

  // Flood in from the top and sides, so bright skin inside the outline is kept.
  const outside = new Uint8Array(SIZE * SIZE);
  const open: [number, number][] = [];
  for (let i = 0; i < SIZE; i++) open.push([i, 0], [0, i], [SIZE - 1, i]);
  while (open.length) {
    const [x, y] = open.pop()!;
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE || outside[y * SIZE + x] || luma(x, y) < 0.9) continue;
    outside[y * SIZE + x] = 1;
    open.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }

  cells = [];
  for (let y = -1 + ROW / 2; y < 1; y += ROW) {
    for (let x = -1 + COLUMN / 2; x < 1; x += COLUMN) {
      const px = Math.min(SIZE - 2, Math.floor(((x + 1) * SIZE) / 2));
      const py = Math.min(SIZE - 2, Math.floor(((1 - y) * SIZE) / 2));
      if (outside[py * SIZE + px]) continue;
      const shade = (luma(px, py) + luma(px + 1, py) + luma(px, py + 1) + luma(px + 1, py + 1)) / 4;
      cells.push([x * 0.98, y * 0.98, shade]);
    }
  }

  // Stretch the photo's own range from black to white.
  const sorted = cells.map((cell) => cell[2]).sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.04)];
  const high = sorted[Math.floor(sorted.length * 0.97)];
  for (const cell of cells) {
    const q = clamp((cell[2] - low) / (high - low));
    cell[2] = 0.05 + 0.94 * Math.pow(q * q * (3 - 2 * q), 0.92);
  }
}

const nextCell = inTurn(() => cells);

export const portrait: Shape = () => {
  const [x, y, shade] = nextCell();
  const relief = 0.34 * Math.max(0, 0.9 - x * x - (y - 0.2) ** 2 * 0.8);
  return [x, y, relief - random() * 0.02, shade, Ink.plain];
};
