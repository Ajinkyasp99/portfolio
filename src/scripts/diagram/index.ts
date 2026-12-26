import { calm, clamp, ease, lerp, smooth } from '../lib';
import { SCENES, type Colour, type Flow, type Part } from './scenes';

const SHEET = { width: 100, height: 60 };
const FONT = "'Geist Mono Variable', ui-monospace, monospace";
type Rgb = [number, number, number];
const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const css = (rgb: Rgb, alpha = 1) => `rgba(${rgb.map(Math.round).join()},${alpha})`;

/** A part on its way to the shape it has in the current step. */
interface Piece {
  now: number[];
  goal: Part;
  rgb: Rgb;
  /** 0 when absent, 1 when fully there. */
  shown: number;
  fill: number;
  leaving: boolean;
  /** Seconds before it starts to move, so that parts travel one after another. */
  wait: number;
}

/** Draws one diagram and rebuilds it when the step changes. */
export function createDiagram(host: HTMLElement) {
  const steps = SCENES[host.dataset.diagram!];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  host.append(canvas);
  const accent = getComputedStyle(host).getPropertyValue('--accent').trim() || '#6cb6ff';
  const colours: Record<Colour, Rgb> = {
    plain: toRgb('#d5d5dc'),
    quiet: toRgb('#85858f'),
    bad: toRgb('#ff6e9c'),
    accent: toRgb(accent),
  };

  const pieces = new Map<string, Piece>();
  let flows: Flow[] = [];
  /** 0 to 1: the lines come back once the parts have arrived. */
  let linked = 0;
  let current = -1;
  let time = 0;
  let unit = 1;
  let left = 0;
  let top = 0;
  let frame = 0;
  let before = 0;

  function show(step: number) {
    step = clamp(step, 0, steps.length - 1);
    if (step === current) return;
    current = step;
    const { parts, flows: next } = steps[step];
    flows = next;
    linked = 0;
    let order = 0;
    for (const [name, goal] of Object.entries(parts)) {
      const rgb = colours[goal.colour ?? 'plain'];
      const wait = order++ * 0.035;
      const old = pieces.get(name);
      if (old) Object.assign(old, { goal, wait, leaving: false });
      else {
        const [x, y, w, h] = goal.box;
        pieces.set(name, {
          now: [x, y, w * 0.6, h * 0.6],
          goal,
          rgb: [...rgb],
          shown: 0,
          fill: Number(!!goal.solid),
          leaving: false,
          wait,
        });
      }
    }
    for (const [name, piece] of pieces) if (!(name in parts)) piece.leaving = true;
    if (calm) {
      settle();
      draw();
    }
  }

  function advance(dt: number) {
    time += dt;
    for (const [name, piece] of pieces) {
      if ((piece.wait -= dt) > 0) continue;
      const t = ease(7, dt);
      const rgb = colours[piece.goal.colour ?? 'plain'];
      piece.goal.box.forEach((v, i) => (piece.now[i] = lerp(piece.now[i], v, t)));
      piece.rgb = piece.rgb.map((v, i) => lerp(v, rgb[i], t)) as Rgb;
      piece.fill = lerp(piece.fill, Number(!!piece.goal.solid), t);
      piece.shown = lerp(piece.shown, piece.leaving ? 0 : 1, ease(piece.leaving ? 12 : 7, dt));
      if (piece.leaving && piece.shown < 0.02) pieces.delete(name);
    }
    linked = Math.min(1, linked + dt / 0.9);
  }

  /** Jumps to the end of the movement, for visitors who asked for less motion. */
  function settle() {
    for (const piece of pieces.values()) piece.wait = 0;
    advance(100);
    time = 0.62;
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const { clientWidth: width, clientHeight: height } = host;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    unit = Math.min((width - 24) / SHEET.width, (height - 24) / SHEET.height);
    left = (width - SHEET.width * unit) / 2;
    top = (height - SHEET.height * unit) / 2;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  const px = (x: number) => left + x * unit;
  const py = (y: number) => top + y * unit;

  function drawFlow({ from, to, colour = 'plain', blocked, bend = 0 }: Flow, index: number) {
    const [a, b] = [pieces.get(from), pieces.get(to)];
    const strength = smooth((linked - 0.35) / 0.65);
    if (!a || !b || strength <= 0) return;
    const [x0, y0, x1, y1] = [px(a.now[0]), py(a.now[1]), px(b.now[0]), py(b.now[1])];
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    const cx = (x0 + x1) / 2 - ((y1 - y0) / length) * bend * unit * 2;
    const cy = (y0 + y1) / 2 + ((x1 - x0) / length) * bend * unit * 2;
    ctx.strokeStyle = css(colours[colour], 0.3 * strength);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    ctx.fillStyle = css(colours[colour], strength);
    const size = Math.max(4, unit * 1.1);
    const count = Math.max(2, Math.round(length / 90));
    for (let i = 0; i < count; i++) {
      let t = (time * (70 / length) + i / count + index * 0.37) % 1;
      // A blocked message gets as far as the obstacle and comes back.
      if (blocked) t = (t < 0.5 ? t : 1 - t) * 0.98;
      const v = 1 - t;
      const x = v * v * x0 + 2 * v * t * cx + t * t * x1;
      const y = v * v * y0 + 2 * v * t * cy + t * t * y1;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }

  /** Boundaries go behind the lines; other boxes cover the ends of theirs. */
  const isBack = ({ goal }: Piece) => goal.holds || goal.box[2] * goal.box[3] > 1000;

  function drawPiece(piece: Piece) {
    const { now, goal, rgb, shown, fill } = piece;
    const [w, h] = [now[2] * unit, now[3] * unit];
    const [x, y] = [px(now[0]) - w / 2, py(now[1]) - h / 2];
    ctx.globalAlpha = shown;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(7, w / 2, h / 2));
    if (!isBack(piece)) {
      ctx.fillStyle = '#101013';
      ctx.fill();
    }
    ctx.fillStyle = css(rgb, goal.dashed ? 0.05 : 0.08 + 0.92 * fill);
    ctx.fill();
    ctx.setLineDash(goal.dashed ? [6, 5] : []);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = css(rgb, goal.dashed ? 0.6 : 0.75);
    ctx.stroke();
    ctx.setLineDash([]);
    if (goal.label) {
      const size = clamp(unit * 3, 11, 17);
      ctx.font = `550 ${size}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = fill > 0.5 ? '#08090b' : css(rgb);
      ctx.fillText(goal.label, x + w / 2, goal.holds ? y + size * 1.2 : y + h / 2 + 0.5);
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    // Clear in the canvas's own pixels: zoomed out, a scaled clear would miss the right and bottom.
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    // Boundaries first, then lines, then the boxes the lines run between.
    const all = [...pieces.values()];
    all.filter(isBack).forEach(drawPiece);
    flows.forEach(drawFlow);
    all.filter((piece) => !isBack(piece)).forEach(drawPiece);
  }

  function loop(at: number) {
    frame = requestAnimationFrame(loop);
    advance(before ? Math.min(0.05, (at - before) / 1000) : 0);
    before = at;
    draw();
  }

  new ResizeObserver(resize).observe(host);
  new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    before = 0;
    if (entries.at(-1)!.isIntersecting && !calm) frame = requestAnimationFrame(loop);
  }).observe(host);
  document.fonts.ready.then(draw);

  show(0);
  return { show, count: steps.length, step: () => current };
}
