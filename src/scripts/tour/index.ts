import { $, $$, calm, clamp, ease, follow, lerp, smooth } from '../lib';
import { createAutoplay, WHOLE } from './autoplay';
import { drawBackdrop } from './backdrop';
import { COUNT, INK_RGB, LIGHT, narrow, sceneOf, type SceneName } from './config';
import { Engine } from './engine';
import { createLabels } from './labels';
import { SHAPES } from './shapes';
import { retype } from './shapes/laptop';
import type { Vec } from './shapes/kit';
import { readPortrait } from './shapes/portrait';

/**
 * The scroll tour. Scroll position picks two neighbouring scenes and how far between them we
 * are; the engine draws every character at that point of its journey.
 */
const tour = $('#tour');
const stage = $('.stage', tour);
const steps = $$('.step', tour);
const names = steps.map((step) => step.dataset.scene as SceneName);
const last = steps.length - 1;

/** Seconds a click blast takes to settle. */
const BLAST = 3.2;
/** Distance of the camera, in half stage heights. Same number as in the shader. */
const CAMERA = 3.4;
/** Seconds the scene lags behind the scroll position. Takes the steps out of a mouse wheel. */
const LAG = 0.34;
/** Pixels to one unit of an object, for the real things drawn with CSS. Same number as in tour.css. */
const UNIT = 576;

let engine: Engine | null = null;
let backdrop: CanvasRenderingContext2D;
/** The real thing, which takes over from the characters of its scene. */
interface Real {
  scene: SceneName;
  element: HTMLElement;
  shown: number;
}
let reals: Real[] = [];
let marks: HTMLElement[] = [];
let autoplay: ReturnType<typeof createAutoplay>;
let updateLabels: ReturnType<typeof createLabels>;
let width = 1;
let height = 1;
let captionEnds: number[] = [];
/** Lowered on slow devices until the scene keeps up. */
let quality = 1;

let goal = 0;
let position = 0;
let speedOfPosition = 0;
let time = 0;
let intro = calm ? 0 : 1;
let blast = -1;
let blastAt = [0, 0];
let ready = false;
let labelsShown = 0;
let current = 0;
const pointer = { x: 0, y: 0, over: false, strength: 0, tiltX: 0, tiltY: 0 };
let turn = 0;
/** Radians per second. */
let turnSpeed = 0;

const isOn = () => engine !== null && tour.classList.contains('on');
const scrollFor = (step: number) => tour.offsetTop + (step / last) * (tour.offsetHeight - height);

/** Scrolls to a scene. Returns false when the scene is not running. */
export function jumpTo(name: string) {
  const step = names.indexOf(name as SceneName);
  if (!isOn() || step < 0) return false;
  scrollTo({ top: scrollFor(step), behavior: calm ? 'auto' : 'smooth' });
  return true;
}

function resize() {
  if (!isOn()) return;
  width = stage.clientWidth;
  height = stage.clientHeight;
  backdrop.canvas.width = width;
  backdrop.canvas.height = height;
  const ratio = Math.min(devicePixelRatio || 1, 2) * quality;
  engine!.resize(Math.round(width * ratio), Math.round(height * ratio));
  captionEnds = steps.map((step) => {
    const copy = $('.copy', step);
    return copy.offsetTop + copy.offsetHeight;
  });
}

function readScroll() {
  const travel = tour.offsetHeight - height;
  goal = travel > 0 ? clamp(-tour.getBoundingClientRect().top / travel) : 0;
}

/** Centre and size of an object, in stage pixels. */
function pose(step: number): Vec {
  const scene = sceneOf(names[step]);
  if (!narrow.matches) {
    return [scene.at[0] * width, scene.at[1] * height, Math.min(height * 0.36, width * 0.235) * scene.at[2]];
  }
  const top = captionEnds[step] + 8;
  const bottom = height - (width <= 520 ? 100 : 64);
  const size = Math.min(width * 0.39, (bottom - top) / 2.15) * scene.narrow;
  return [width / 2, Math.max(top + size * 1.05, (top + bottom) / 2), size];
}

function rotation(step: number): [number, number] {
  const { turn: rest, spin } = sceneOf(names[step]);
  const drift = spin ? time * spin : Math.sin(time * 0.5) * 0.1;
  return [rest[0] + pointer.tiltY * 0.2, rest[1] + drift + pointer.tiltX * 0.36 + turn];
}

function paint(dt: number) {
  const place = position * last;
  const i = Math.min(last - 1, Math.floor(place));
  const part = place - i;
  // Objects hold still around each stop. With reduced motion they swap without flying.
  const progress = calm ? Number(part > 0.5) : clamp((part - WHOLE) / (1 - 2 * WHOLE));
  const blend = smooth(progress);
  const from = sceneOf(names[i]);
  const to = sceneOf(names[i + 1]);
  /** How much of a scene is showing, 0 to 1. */
  const presence = (name: SceneName) => (names[i] === name ? 1 - blend : 0) + (names[i + 1] === name ? blend : 0);

  const poses = [pose(i), pose(i + 1)];
  const turns = [rotation(i), rotation(i + 1)];
  const [fromInk, toInk] = [INK_RGB[from.glow], INK_RGB[to.glow]];
  drawBackdrop(backdrop, {
    x: lerp(poses[0][0], poses[1][0], blend),
    y: lerp(poses[0][1], poses[1][1], blend),
    rgb: fromInk.map((v, n) => lerp(v, toInk[n], blend)),
    travel: place * 5,
    time,
  });

  // Units in the scene: half the stage height, origin in the centre.
  const aspect = width / height;
  const inScene = ([x, y, size]: Vec): Vec => [
    ((x / width) * 2 - 1) * aspect,
    1 - (y / height) * 2,
    (size / height) * 2,
  ];
  const placed = poses.map(inScene);
  // The layers pull apart as they arrive.
  const stretch = (name: SceneName) => (name === 'layers' ? lerp(0.6, 1, smooth((presence(name) - 0.55) / 0.45)) : 1);

  engine!.clear();
  if (ready || (engine!.has(names[i]) && engine!.has(names[i + 1]))) {
    const { canvas } = engine!;
    engine!.draw(names[i], names[i + 1], {
      poseA: [...placed[0], stretch(names[i])],
      poseB: [...placed[1], stretch(names[i + 1])],
      turnA: turns[0],
      turnB: turns[1],
      progress,
      time: time % 4000,
      blast,
      blastAt,
      aspect,
      cell: (canvas.height / 2) * (progress > 0.5 ? to.cell : from.cell),
      ratio: canvas.height / height,
      fill: lerp(from.fill ?? 0.12, to.fill ?? 0.12, blend),
      light: lerp(from.light ?? LIGHT, to.light ?? LIGHT, blend),
      intro: intro ** 3,
      opacity: 1 - Math.max(...reals.map(({ shown }) => shown)),
      navTop: 1 - 140 / height,
      caption: narrow.matches ? [0, 1, 0] : [-1, 0, -0.08],
      mouse: [((pointer.x / width) * 2 - 1) * aspect, 1 - (pointer.y / height) * 2, pointer.strength],
    });
  }

  const nearest = (name: SceneName) => (names[i] === name ? 0 : 1);
  const settled = blast < 0 && ready;

  // The real OxiShell window and OxiDeck devices take over once their characters have settled.
  for (const real of reals) {
    const { scene, element } = real;
    const show = settled ? smooth((presence(scene) - 0.86) / 0.14) : 0;
    real.shown = lerp(real.shown, show, dt ? ease(7, dt) : 1);
    element.style.visibility = real.shown > 0.01 ? 'visible' : 'hidden';
    if (real.shown <= 0.01) continue;
    const [x, y, size] = poses[nearest(scene)];
    const [rx, ry] = turns[nearest(scene)];
    const scale = size / UNIT;
    element.style.setProperty('--shown', String(real.shown));
    element.style.transform = `translate(${x}px, ${y}px) scale3d(${scale}, ${scale}, ${scale}) rotateX(${-rx}rad) rotateY(${ry}rad)`;
  }

  const showLabels = settled ? smooth((presence('reactor') - 0.8) / 0.2) : 0;
  labelsShown = lerp(labelsShown, showLabels, dt ? ease(9, dt) : 1);
  const [cx, cy, size] = placed[nearest('reactor')];
  const [rx, ry] = turns[nearest('reactor')];
  updateLabels(
    labelsShown,
    dt,
    ([x, y, z]) => {
      const [x1, z1] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
      const [y1, z2] = [y * Math.cos(rx) - z1 * Math.sin(rx), y * Math.sin(rx) + z1 * Math.cos(rx)];
      const near = CAMERA / (CAMERA - z2 * size);
      const sx = (cx + x1 * size) * near;
      const sy = (cy + y1 * size) * near;
      return [((sx / aspect + 1) / 2) * width, ((1 - sy) / 2) * height, z2];
    },
    { width, height },
  );

  marks.forEach((mark, n) => (mark.style.transform = `scaleX(${clamp(place - n + 1)})`));
  const now = Math.round(place);
  if (now !== current) steps[current].classList.remove('now');
  current = now;
  // Captions leave while everything is in the air.
  steps[now].classList.toggle('now', Math.abs(place - now) < 0.25);
  $('#hint').style.opacity = place < 0.4 && blast < 0 && !calm ? '1' : '0';
}

/** Lowers the resolution after a run of slow frames, and shows the honest numbers. */
const speed = { frames: 0, seconds: 0, slow: 0 };
function measure(seconds: number) {
  speed.frames++;
  speed.seconds += seconds;
  if (speed.seconds > 0.6) {
    const fps = Math.round(speed.frames / speed.seconds);
    $('#stat').textContent = `${COUNT.toLocaleString('en')} characters, ${fps} fps`;
    speed.frames = speed.seconds = 0;
  }
  const slow = seconds > 0.027 && seconds < 0.3;
  speed.slow = Math.max(0, speed.slow + (slow ? 1 : -1));
  if (speed.slow > 50 && quality > 0.5) {
    quality *= 0.75;
    speed.slow = 0;
    resize();
  }
}

let frame = 0;
let before = 0;
function loop(now: number) {
  frame = requestAnimationFrame(loop);
  const seconds = before ? (now - before) / 1000 : 0;
  const dt = Math.min(0.05, seconds);
  before = now;

  if (!calm) time += dt;
  // The next mark fills up while the tour waits to move on.
  const waited = autoplay(dt);
  marks.forEach((mark, n) => mark.parentElement!.style.setProperty('--wait', String(n === current + 1 ? waited : 0)));
  const gap = goal - position;
  if (calm) position = goal;
  else if (Math.abs(gap) > 0.45) {
    // A long jump: the object there gathers itself instead of cutting in.
    position = goal;
    speedOfPosition = turn = turnSpeed = 0;
    if (ready) intro = Math.max(intro, 0.72);
  } else [position, speedOfPosition] = follow(position, goal, speedOfPosition, LAG, dt);
  if (intro > 0 && engine!.has(names[0]) && engine!.has(names[1])) intro = Math.max(0, intro - dt / 1.7);
  if (blast >= 0 && (blast += dt) > BLAST) blast = -1;

  const over = pointer.over && !calm;
  pointer.strength = lerp(pointer.strength, Number(over), ease(5, dt));
  pointer.tiltX = lerp(pointer.tiltX, over ? pointer.x / width - 0.5 : 0, ease(4, dt));
  pointer.tiltY = lerp(pointer.tiltY, over ? pointer.y / height - 0.5 : 0, ease(4, dt));
  turn += turnSpeed * dt;
  turnSpeed *= Math.exp(-dt * 5);
  if (!dragging) {
    // Unwind the short way round, and be done with it before the next object lands.
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const place = position * last;
    const flying = Math.abs(place - Math.round(place)) > WHOLE;
    turn *= Math.exp(-dt * (flying ? 6 : 0.5));
  }

  // Only while the laptop is in view.
  if (!calm && ready && position * last < 1) engine!.change('laptop', retype(time));

  paint(calm ? 0 : dt);
  measure(seconds);
}

let dragging = false;
function listen() {
  autoplay = createAutoplay({
    stage,
    last,
    place: () => goal * last,
    scrollFor,
    busy: () => !ready || intro > 0 || blast >= 0 || dragging,
  });
  let dragX = 0;
  let dragged = 0;
  stage.addEventListener('pointerdown', (event) => {
    dragging = true;
    dragX = event.clientX;
    dragged = 0;
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => (dragging = false));
  addEventListener(
    'pointermove',
    (event) => {
      if (dragging) {
        const moved = event.clientX - dragX;
        dragX = event.clientX;
        dragged += Math.abs(moved);
        turnSpeed += moved * 0.045;
      }
      if (event.pointerType === 'touch') return;
      Object.assign(pointer, { x: event.clientX, y: event.clientY, over: true });
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => (pointer.over = false));

  stage.addEventListener('click', (event) => {
    // The end of a drag is not a click.
    if (calm || dragged > 8 || (event.target as Element).closest('a, button, .copy')) return;
    const y = event.clientY - stage.getBoundingClientRect().top;
    blastAt = [((event.clientX / width) * 2 - 1) * (width / height), 1 - (y / height) * 2];
    blast = 0;
  });

  addEventListener('scroll', readScroll, { passive: true });
  new ResizeObserver(() => {
    resize();
    readScroll();
  }).observe(stage);

  // Draw only while the tour is on screen.
  new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    before = 0;
    if (entries.at(-1)!.isIntersecting && isOn()) frame = requestAnimationFrame(loop);
  }).observe(stage);

  // Links to a step, such as #about, lead to its scene.
  const followHash = () => {
    const step = steps.find((s) => s.id && `#${s.id}` === location.hash);
    if (step) jumpTo(step.dataset.scene!);
  };
  addEventListener('hashchange', followHash);
  followHash();
}

function build() {
  const art = $('#art');
  const back = document.createElement('canvas');
  backdrop = back.getContext('2d')!;
  const world = Object.assign(document.createElement('div'), { id: 'world' });
  const shot = Object.assign(document.createElement('img'), { id: 'win', alt: '' });
  const devices = Object.assign(document.createElement('div'), {
    id: 'deck',
    innerHTML: '<i class="base"></i><img class="laptop" alt=""><img class="tablet" alt=""><img class="phone" alt="">',
  });
  world.append(shot, devices);
  reals = [
    { scene: 'window', element: shot, shown: 0 },
    { scene: 'deck', element: devices, shown: 0 },
  ];
  art.append(back, engine!.canvas, world);
  updateLabels = createLabels(art);
  marks = names.map((name, i) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', innerHTML: '<i><b></b></i>' });
    button.setAttribute('aria-label', `Go to scene ${i + 1} of ${names.length}`);
    button.addEventListener('click', () => jumpTo(name));
    $('#rail').append(button);
    return $('b', button);
  });
}

/** Gives up on the scene and leaves the plain, readable list of steps. */
function turnOff() {
  cancelAnimationFrame(frame);
  engine = null;
  tour.classList.remove('on');
}

export async function start() {
  engine = Engine.create();
  if (!engine) return turnOff();
  engine.canvas.addEventListener('webglcontextlost', turnOff);
  tour.classList.add('on');
  tour.dataset.ready = 'true';
  try {
    build();
    resize();
    readScroll();
    position = goal;
    paint(0);
    listen();
    await engine.prepare();
    await readPortrait(tour.dataset.face!);
    // The scenes around the visitor come first.
    const here = Math.round(goal * last);
    const order = [...names].sort((a, b) => Math.abs(names.indexOf(a) - here) - Math.abs(names.indexOf(b) - here));
    for (const name of order) await engine?.add(name, SHAPES[name]);
    $<HTMLImageElement>('#win').src = tour.dataset.window!;
    const screens = tour.dataset.deck!.split(' ');
    $$<HTMLImageElement>('#deck img').forEach((screen, i) => (screen.src = screens[i]));
    ready = true;
  } catch (error) {
    console.error(error);
    turnOff();
  }
}
