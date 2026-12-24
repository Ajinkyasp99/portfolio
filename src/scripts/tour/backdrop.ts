import { calm, clamp } from '../lib';
import { narrow } from './config';
// The ground is this scene's own source code, laid flat.
import backdropSource from './backdrop.ts?raw';
import engineSource from './engine.ts?raw';

const ROWS = 36;
const ROW_HEIGHT = 30;
const ROW_WIDTH = 1800;
const KEYWORDS = /^(const|let|for|if|return|function|while|of|else|export|import|class|new|await)$/;

let sheet: HTMLCanvasElement | undefined;

/** Writes the source once into a sheet of rows. */
export function prepareGround() {
  const source = (backdropSource + engineSource).replace(/\s+/g, ' ');
  sheet = Object.assign(document.createElement('canvas'), { width: ROW_WIDTH, height: ROWS * ROW_HEIGHT });
  const ctx = sheet.getContext('2d')!;
  ctx.font = '500 19px "Geist Mono Variable", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < ROWS; row++) {
    const start = (row * 211) % (source.length - 160);
    let x = 0;
    for (const [token] of source.slice(start, start + 156).matchAll(/'[^']*'|\w+|\s+|./g)) {
      ctx.fillStyle =
        token[0] === "'" ? '#ffbd6b' : KEYWORDS.test(token) ? '#ff6e9c' : /^\d/.test(token) ? '#b79bff' : '#b9b9c4';
      ctx.fillText(token, x, row * ROW_HEIGHT + ROW_HEIGHT / 2);
      x += ctx.measureText(token).width;
    }
  }
}

const rgba = (rgb: number[], alpha: number) => `rgba(${rgb.map(Math.round)},${alpha})`;

/** Rows of source running to the horizon. `travel` moves them towards the viewer. */
function drawGround(ctx: CanvasRenderingContext2D, width: number, height: number, travel: number, glowX: number) {
  if (!sheet) return;
  const horizon = height * (narrow.matches ? 0.66 : 0.6);
  const moved = calm ? 0 : travel;
  const first = Math.floor(moved);
  for (let n = 16; n >= 0; n--) {
    const distance = 1 + (n - (moved - first)) * 0.3;
    if (distance < 0.72) continue;
    const scale = 1.15 / distance;
    const y = horizon + (height * 0.36) / distance;
    const h = ROW_HEIGHT * scale;
    const w = ROW_WIDTH * scale;
    if (y > height + h) continue;
    ctx.globalAlpha = 0.46 * Math.pow(clamp(1 - (distance - 0.7) / 5.2), 1.6);
    const row = ((first + n) * 5) % ROWS;
    let x = width / 2 - w / 2 - (((first + n) * 137) % 400) * scale;
    while (x > 0) x -= w;
    for (; x < width; x += w)
      ctx.drawImage(sheet, 0, row * ROW_HEIGHT, ROW_WIDTH, ROW_HEIGHT, x, y - h / 2, w, h * 0.8);
  }
  ctx.globalAlpha = 1;
  // Only the part under the object is lit.
  const shadow = ctx.createRadialGradient(glowX, height * 0.86, 0, glowX, height * 0.86, width * 0.62);
  shadow.addColorStop(0, 'rgba(0,0,0,0)');
  shadow.addColorStop(1, 'rgba(0,0,0,.93)');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, horizon - 20, width, height - horizon + 20);
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  { x, y, rgb, travel }: { x: number; y: number; rgb: number[]; travel: number },
) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  drawGround(ctx, width, height, travel, x);
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(x, y, 0, x, y, width * (narrow.matches ? 0.8 : 0.42));
  glow.addColorStop(0, rgba(rgb, 0.19));
  glow.addColorStop(0.5, rgba(rgb, 0.06));
  glow.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
}
