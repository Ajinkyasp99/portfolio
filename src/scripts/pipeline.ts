import { $, $$, calm, clamp, lerp, random } from './lib';

/**
 * A simplified run of the monitoring pipeline. Readings travel between stations; Kafka keeps
 * one queue for alerts and one for storage, so either side can stop without hurting the other.
 */
interface Reading {
  from: string;
  to: string;
  /** Progress along the link, 0 to 1. */
  at: number;
  overThreshold: boolean;
}

const box = $('#pipe');
const canvas = $<HTMLCanvasElement>('canvas', box);
const ctx = canvas.getContext('2d')!;
const stations = $$<HTMLButtonElement>('button', box);
const next = Object.fromEntries(stations.map((s) => [s.dataset.id!, s.dataset.to!.split(' ').filter(Boolean)]));
const meters = { alerts: $('[data-queue=alerts]'), storage: $('[data-queue=storage]') };
const info = $('#info');
const say = $('#say');
const stopButton = $<HTMLButtonElement>('#stop');
const STORAGE = ['telegraf', 'influxdb'];

let readings: Reading[] = [];
const queue: { alerts: boolean[]; storage: boolean[] } = { alerts: [], storage: [] };
const due = { reading: 0, alerts: 0, storage: 0 };
let spikeLeft = 0;
let stopped = false;
let place: Record<string, [number, number]> = {};
let width = 0;
let height = 0;

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  width = box.clientWidth;
  height = box.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  // Buttons are centred on their position, so the offset is the centre.
  place = Object.fromEntries(stations.map((s) => [s.dataset.id!, [s.offsetLeft, s.offsetTop]]));
  draw();
}

/** A point on the curve between two stations. */
function along(from: string, to: string, t: number): [number, number] {
  const [x0, y0] = place[from];
  const [x1, y1] = place[to];
  const sideways = width >= 900;
  const [cx0, cy0, cx1, cy1] = sideways
    ? [lerp(x0, x1, 0.5), y0, lerp(x0, x1, 0.5), y1]
    : [x0, lerp(y0, y1, 0.5), x1, lerp(y0, y1, 0.5)];
  const v = 1 - t;
  const mix = (a: number, b: number, c: number, d: number) =>
    v * v * v * a + 3 * v * v * t * b + 3 * v * t * t * c + t * t * t * d;
  return [mix(x0, cx0, cx1, x1), mix(y0, cy0, cy1, y1)];
}

const send = (from: string, to: string, overThreshold: boolean) => readings.push({ from, to, at: 0, overThreshold });

function arrive({ to, overThreshold }: Reading) {
  if (to === 'kafka') {
    if (queue.alerts.length < 240) queue.alerts.push(overThreshold);
    if (queue.storage.length < 240) queue.storage.push(overThreshold);
  } else if (to === 'alerts') {
    // Only readings over a threshold become alerts.
    if (overThreshold) send('alerts', 'realtime', true);
  } else {
    for (const station of next[to]) send(to, station, overThreshold);
  }
}

function step(dt: number) {
  spikeLeft = Math.max(0, spikeLeft - dt);
  due.reading += dt * (spikeLeft ? 46 : 9);
  while (due.reading > 1) {
    due.reading--;
    send('devices', 'edge', random() < (spikeLeft ? 0.4 : 0.05));
  }
  due.alerts = Math.min(due.alerts + dt * 19, 6);
  while (due.alerts > 1) {
    due.alerts--;
    if (queue.alerts.length) send('kafka', 'alerts', queue.alerts.shift()!);
  }
  if (!stopped) {
    // Storage catches up faster when it is far behind.
    due.storage = Math.min(due.storage + dt * (queue.storage.length > 90 ? 34 : 19), 6);
    while (due.storage > 1) {
      due.storage--;
      if (queue.storage.length) send('kafka', 'telegraf', queue.storage.shift()!);
    }
  }
  const moving = readings;
  readings = [];
  for (const reading of moving) {
    reading.at += dt * 0.95;
    if (reading.at >= 1) arrive(reading);
    else readings.push(reading);
  }
}

function draw() {
  if (!width) return;
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#3c3c45';
  for (const from in next) {
    for (const to of next[from]) {
      ctx.setLineDash(stopped && (STORAGE.includes(from) || STORAGE.includes(to)) ? [4, 7] : []);
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) ctx.lineTo(...along(from, to, i / 24));
      ctx.stroke();
    }
  }
  for (const { from, to, at, overThreshold } of readings) {
    ctx.fillStyle = overThreshold ? '#ff6e9c' : '#8cc6ff';
    ctx.beginPath();
    ctx.arc(...along(from, to, at), overThreshold ? 4.6 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  meters.alerts.style.setProperty('--v', String(clamp(queue.alerts.length / 150)));
  meters.storage.style.setProperty('--v', String(clamp(queue.storage.length / 150)));
}

export function spike() {
  if (calm) {
    say.textContent =
      'Motion is off, so here is what happens: a burst of readings queues in Kafka, and the alert and storage sides drain it at their own pace.';
    return;
  }
  spikeLeft = 4;
  say.textContent =
    'A burst is on its way. Kafka absorbs it while both sides keep working at their own pace. Larger pink dots are readings over a threshold.';
}

function toggleStorage() {
  stopped = !stopped;
  stopButton.textContent = stopped ? 'Restart storage' : 'Stop storage';
  stopButton.setAttribute('aria-pressed', String(stopped));
  for (const station of stations) {
    if (STORAGE.includes(station.dataset.id!)) station.classList.toggle('off', stopped);
  }
  say.textContent = stopped
    ? 'Storage is down, so its queue grows in Kafka. Alerts still reach the dashboard.'
    : 'Storage is back and working through what it missed. Nothing was lost.';
  draw();
}

function describe(station: HTMLButtonElement) {
  for (const other of stations) other.setAttribute('aria-pressed', String(other === station));
  const line = (tag: string, text: string, className = '') =>
    Object.assign(document.createElement(tag), { textContent: text, className });
  info.replaceChildren(line('h3', station.textContent!.trim()), line('p', station.dataset.text!, 'lead'));
  if (station.dataset.with) info.append(line('p', `Built with ${station.dataset.with}`, 'soft'));
}

for (const station of stations) station.addEventListener('click', () => describe(station));
$('#spike').addEventListener('click', spike);
stopButton.addEventListener('click', toggleStorage);
new ResizeObserver(resize).observe(box);

// The simulation only runs while it can be seen.
let frame = 0;
let before = 0;
function loop(now: number) {
  step(Math.min(0.05, (now - before) / 1000));
  before = now;
  draw();
  frame = requestAnimationFrame(loop);
}
if (!calm) {
  new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    if (!entries.at(-1)!.isIntersecting) return;
    before = performance.now();
    frame = requestAnimationFrame(loop);
  }).observe(box);
}
