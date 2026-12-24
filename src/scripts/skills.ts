import { $, $$ } from './lib';

/** Lights up a tool everywhere it appears and joins the places with a line. */
const map = $('#map');
const board = map.parentElement!;
const svg = $<SVGSVGElement>('svg', map);
const where = $('#where');
const buttons = $$<HTMLButtonElement>('button', map);
let active = '';

function drawLines() {
  const frame = map.getBoundingClientRect();
  const points = buttons
    .filter((button) => button.dataset.tool === active)
    .map((button) => {
      const box = button.getBoundingClientRect();
      return [box.left - frame.left + box.width / 2, box.top - frame.top];
    });
  svg.innerHTML = points
    .slice(1)
    .map(([x, y], i) => {
      const [px, py] = points[i];
      return `<path d="M${px},${py}C${px},${py - 30} ${x},${y - 30} ${x},${y}"/>`;
    })
    .join('');
}

function show(button: HTMLButtonElement) {
  active = button.dataset.tool!;
  for (const other of buttons) other.classList.toggle('hot', other.dataset.tool === active);
  where.textContent = button.dataset.where!;
  board.style.setProperty('--lit', getComputedStyle(button).getPropertyValue('--key'));
  drawLines();
}

for (const button of buttons) {
  for (const event of ['pointerenter', 'focus', 'click']) button.addEventListener(event, () => show(button));
}
new ResizeObserver(drawLines).observe(map);
