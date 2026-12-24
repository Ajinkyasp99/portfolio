import { calm, clamp, lerp } from '../lib';
import { INK_RGB, narrow } from './config';

/**
 * The backdrop is an aisle of servers. Scrolling walks down it. The racks stay faint, most of all
 * behind the object, so the object is always the brightest thing on the stage.
 */
export interface Look {
  /** Centre of the object, in stage pixels. */
  x: number;
  y: number;
  /** Colour of the light behind the object. */
  rgb: readonly number[];
  /** How far the visitor has walked. Grows with the scroll. */
  travel: number;
  /** Seconds, for the blinking lights. Stands still with reduced motion. */
  time: number;
}

type Ctx = CanvasRenderingContext2D;
type Rgb = readonly number[];

const [WHITE, PINK, AMBER, BLUE, GREEN] = INK_RGB;
const EDGE: Rgb = [150, 152, 166];
const PANEL: Rgb = [20, 21, 27];

/**
 * Sizes of the aisle. One unit is one stage height at a distance of 1, and y points down from eye
 * level. On narrow screens it is slimmer and taller, so the racks reach up behind the caption.
 */
const WIDE = { wall: 0.68, top: -0.4, floor: 0.36, units: 12 };
const SLIM = { wall: 0.36, top: -0.72, floor: 0.36, units: 17 };
/** Racks in view on each side, the step from one to the next, and how deep each one is. */
const RACKS = 16;
const STEP = 0.5;
const DEPTH = 0.42;
/** Racks appear at FAR and are gone again by NEAR, before they get big. */
const NEAR = 0.6;
const FAR = 8;
/** Radius of the dark area behind the object, in stage heights, or stage widths on narrow screens. */
const HUSH = 0.62;
/** Beyond this distance the lines on a rack are too fine to see. */
const FINE = 4;
/** Units walked for each unit of travel. */
const PACE = 0.42;

const solid = (rgb: Rgb) => `rgb(${rgb.map(Math.round)})`;
const EDGE_INK = solid(EDGE);
const PANEL_INK = solid(PANEL);
const LAMPS = [GREEN, BLUE, AMBER, PINK].map(solid);
const rgba = (rgb: Rgb, alpha: number) => `rgba(${rgb.map(Math.round)},${alpha})`;
const black = (alpha: number) => `rgba(0,0,0,${alpha})`;
/** The same number from 0 to 1 every time, so a rack keeps its lights while it passes. */
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

interface Light {
  unit: number;
  /** Distance from the front of the rack. */
  along: number;
  ink: string;
  pace: number;
  phase: number;
}
const wired = new Map<number, Light[]>();

/** The lights on one side of a rack. Worked out once, then reused in every frame. */
function lightsOf(rack: number, side: number) {
  const key = rack * 2 + (side > 0 ? 1 : 0);
  let lights = wired.get(key);
  if (lights) return lights;
  lights = [];
  for (let unit = 0; unit < SLIM.units; unit++) {
    const kind = hash(rack * 3 + side, unit);
    // Some units have no lights, and some have them at the far end.
    if (kind < 0.18) continue;
    for (let i = 0; i < 4; i++) {
      const dice = hash(rack * 7 + side * 3 + i, unit + 40);
      if (dice < 0.3) continue;
      lights.push({
        unit,
        along: 0.07 + i * 0.04 + (kind > 0.7 ? 0.19 : 0),
        ink: LAMPS[dice > 0.94 ? 3 : dice > 0.82 ? 2 : dice > 0.6 ? 1 : 0],
        pace: 1.5 + dice * 7,
        phase: dice * 40,
      });
    }
  }
  wired.set(key, lights);
  return lights;
}

/*
 * Everything below is drawn with rectangles only. Slanted paths look the same, but they put the
 * canvas on a slower track in the browser, and one frame in seven came late.
 */

/** A line one pixel wide, as a turned rectangle. */
function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 0.5) return;
  const [cos, sin] = [(x2 - x1) / length, (y2 - y1) / length];
  ctx.setTransform(cos, sin, -sin, cos, x1, y1);
  ctx.fillRect(0, -0.5, length, 1);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawAisle(ctx: Ctx, width: number, height: number, { x, y, rgb, travel, time }: Look) {
  const { wall, top, floor, units } = narrow.matches ? SLIM : WIDE;
  // Wide screens centre the aisle on the stage, so it also runs behind the caption.
  const centre = narrow.matches ? x : width / 2;
  const lens = narrow.matches ? Math.min(height, width * 1.5) : height;

  // Whatever is this close to the object is too dark to see, so it is not drawn.
  const dark = ((narrow.matches ? width : height) * HUSH * 0.7) ** 2;
  const hidden = (px: number, py: number) => (px - x) ** 2 + (py - y) ** 2 < dark;

  const walked = calm ? 0 : travel * PACE;
  const first = Math.floor(walked / STEP);
  const lamp = solid(rgb.map((v, i) => lerp(v, WHITE[i], 0.4)));

  // From the far end to the viewer
  for (let n = RACKS - 1; n >= 0; n--) {
    const rack = first + n;
    const front = NEAR + rack * STEP - walked;
    const alpha = 0.62 * clamp((FAR - front) / (FAR * 0.8)) ** 1.6 * clamp((front - NEAR) / 0.28);
    if (alpha < 0.015) continue;
    // Pixels per unit at the front and at the back of the rack
    const near = lens / front;
    const far = lens / (front + DEPTH);

    // A seam in the floor
    ctx.globalAlpha = alpha * 0.3;
    ctx.fillStyle = EDGE_INK;
    ctx.fillRect(centre - wall * near, y + floor * near - 0.5, 2 * wall * near, 1);

    // The ceiling light and its reflection, in rows
    ctx.fillStyle = lamp;
    for (const [level, strength] of [
      [top - 0.08, 0.2],
      [floor, 0.05],
    ]) {
      if (hidden(centre, y + level * near) && hidden(centre, y + level * far)) continue;
      ctx.globalAlpha = alpha * strength;
      const from = Math.round(y + Math.min(level * near, level * far));
      const to = Math.round(y + Math.max(level * near, level * far));
      for (let row = from; row < to; row += 2) {
        const half = (0.05 * (row + 1 - y)) / level;
        ctx.fillRect(centre - half, row, half * 2, Math.min(2, to - row));
      }
    }

    for (const side of [-1, 1]) {
      const px = side * wall;
      const x1 = centre + px * near;
      const x2 = centre + px * far;
      if (x2 < 0 || x2 > width) continue;
      const [top1, top2, floor1, floor2] = [y + top * near, y + top * far, y + floor * near, y + floor * far];
      if (hidden(x1, top1) && hidden(x2, top2) && hidden(x2, floor2) && hidden(x1, floor1)) continue;

      // The side of the rack, in columns
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PANEL_INK;
      const from = Math.max(0, Math.round(Math.min(x1, x2)));
      const to = Math.min(width, Math.round(Math.max(x1, x2)));
      for (let column = from; column < to; column += 3) {
        const across = Math.min(3, to - column);
        const size = (column + across / 2 - centre) / px;
        ctx.fillRect(column, y + top * size, across, (floor - top) * size);
      }

      ctx.globalAlpha = alpha * 0.5;
      ctx.fillStyle = EDGE_INK;
      line(ctx, x1, top1, x2, top2);
      line(ctx, x1, floor1, x2, floor2);
      ctx.fillRect(x1 - 0.5, top1, 1, floor1 - top1);
      ctx.fillRect(x2 - 0.5, top2, 1, floor2 - top2);

      ctx.globalAlpha = alpha * 0.13;
      for (let unit = 1; front < FINE && unit < units; unit++) {
        const level = lerp(top, floor, unit / units);
        line(ctx, x1, y + level * near, x2, y + level * far);
      }

      for (const { unit, along, ink, pace, phase } of lightsOf(rack, side)) {
        if (unit >= units) break;
        const size = lens / (front + along);
        const lx = centre + px * size;
        const ly = y + lerp(top, floor, (unit + 0.5) / units) * size;
        if (lx < -20 || lx > width || hidden(lx, ly)) continue;
        ctx.globalAlpha = alpha * (Math.sin(time * pace + phase) > -0.35 ? 0.85 : 0.17);
        ctx.fillStyle = ink;
        ctx.fillRect(lx, ly, Math.max(1.2, 0.009 * size), Math.max(1.2, 0.011 * size));
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** Darkens the racks behind the object, the caption and the controls. */
function drawShade(ctx: Ctx, width: number, height: number, { x, y }: Look) {
  const radius = (narrow.matches ? width : height) * HUSH;
  const object = ctx.createRadialGradient(x, y, 0, x, y, radius);
  object.addColorStop(0, black(0.96));
  object.addColorStop(0.7, black(0.86));
  object.addColorStop(1, black(0));
  ctx.fillStyle = object;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

  if (!narrow.matches) {
    // The side with the object is fainter than the side with the caption.
    const side = ctx.createLinearGradient(width * 0.36, 0, width * 0.56, 0);
    side.addColorStop(0, black(0));
    side.addColorStop(1, black(0.6));
    ctx.fillStyle = side;
    ctx.fillRect(width * 0.36, 0, width * 0.64, height);
  }

  // Light enough to see the racks through, dark enough to read on.
  const [cx, cy, rx, ry] = narrow.matches ? [0.45, 0.2, 0.95, 0.29] : [0.13, 0.48, 0.4, 0.46];
  const caption = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  caption.addColorStop(0, black(0.34));
  caption.addColorStop(0.62, black(0.26));
  caption.addColorStop(1, black(0));
  ctx.save();
  ctx.translate(cx * width, cy * height);
  ctx.scale(rx * width, ry * height);
  ctx.fillStyle = caption;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  const controls = ctx.createLinearGradient(0, height * 0.78, 0, height);
  controls.addColorStop(0, black(0));
  controls.addColorStop(1, black(0.6));
  ctx.fillStyle = controls;
  ctx.fillRect(0, height * 0.78, width, height * 0.22);
}

export function drawBackdrop(ctx: Ctx, look: Look) {
  const { width, height } = ctx.canvas;
  const { x, y, rgb } = look;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  drawAisle(ctx, width, height, look);
  drawShade(ctx, width, height, look);
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(x, y, 0, x, y, width * (narrow.matches ? 0.8 : 0.42));
  glow.addColorStop(0, rgba(rgb, 0.17));
  glow.addColorStop(0.5, rgba(rgb, 0.05));
  glow.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
}
