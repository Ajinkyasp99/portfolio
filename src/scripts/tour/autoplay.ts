import { $, calm, clamp, lerp } from '../lib';

/** Seconds a finished object stays before it breaks into the next one. */
const HOLD = 6;
/** Seconds without input before an object left half built finishes by itself. */
const FINISH = 0.8;
/** Seconds a full trip from one scene to the next takes. */
const TRIP = 5;
/** Closer to a stop than this, in scenes, the object is whole. */
export const WHOLE = 0.12;

/** Share of a trip spent speeding up, and again slowing down. The rest has an even pace. */
const RAMP = 0.24;
const glide = (t: number): number => {
  if (t > 0.5) return 1 - glide(1 - t);
  const pace = 1 / (1 - RAMP);
  // The integral of a smooth step, so there is no jolt where the even pace begins.
  if (t < RAMP) return pace * RAMP * ((t / RAMP) ** 3 - (t / RAMP) ** 4 / 2);
  return pace * (t - RAMP / 2);
};

interface Tour {
  stage: HTMLElement;
  last: number;
  /** Where the page is, counted in scenes. */
  place: () => number;
  scrollFor: (place: number) => number;
  /** Something is still moving because of the visitor. */
  busy: () => boolean;
}

/**
 * Carries the tour on when the visitor stops scrolling. It moves the real scroll position, so
 * everything else works as if they had scrolled, and it lets go at the first sign of input.
 */
export function createAutoplay({ stage, last, place, scrollFor, busy }: Tour) {
  const button = $<HTMLButtonElement>('#auto');
  const canHover = matchMedia('(hover: hover)').matches;
  let playing = !calm;
  let idle = 0;
  let forward = true;
  let touching = false;
  let before = scrollY;
  let trip: { from: number; to: number; time: number; length: number; at: number } | null = null;

  const letGo = () => {
    trip = null;
    idle = 0;
  };

  function label() {
    button.classList.toggle('paused', !playing);
    button.setAttribute('aria-label', playing ? 'Pause the automatic tour' : 'Play the tour automatically');
  }
  button.addEventListener('click', () => {
    playing = !playing;
    letGo();
    label();
  });
  label();
  button.hidden = calm;

  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    addEventListener(type, letGo, { passive: true });
  }
  addEventListener('touchstart', () => (touching = true), { passive: true });
  for (const type of ['touchend', 'touchcancel']) {
    addEventListener(type, (event) => (touching = (event as TouchEvent).touches.length > 0), { passive: true });
  }
  addEventListener('pointermove', () => (idle = 0), { passive: true });
  addEventListener(
    'scroll',
    () => {
      if (!trip) {
        if (scrollY !== before) forward = scrollY > before;
        idle = 0;
      }
      before = scrollY;
    },
    { passive: true },
  );

  /** The visitor is about to use a link or button here, so it must not move away. */
  const inUse = () =>
    (canHover && stage.querySelector('a:hover, button:not(#auto):hover') !== null) ||
    stage.querySelector('a:focus-visible, button:not(#auto):focus-visible') !== null;

  /** Call once per frame. Returns how much of the wait is over, 0 to 1. */
  return function tick(dt: number) {
    if (!playing) return 0;
    if (trip) {
      // Moved by something else, such as the scroll bar.
      if (Math.abs(scrollY - trip.at) > 3) {
        letGo();
        return 0;
      }
      trip.time += dt;
      const part = clamp(trip.time / trip.length);
      scrollTo({ top: lerp(trip.from, trip.to, glide(part)), behavior: 'instant' });
      trip.at = scrollY;
      if (part === 1) letGo();
      return 0;
    }
    const now = place();
    const whole = Math.abs(now - Math.round(now)) < WHOLE;
    if (touching || busy() || inUse()) idle = 0;
    // The tour ends with the last object; the page below is for reading.
    if (whole && Math.round(now) >= last) return 0;
    idle += dt;
    if (idle > (whole ? HOLD : FINISH)) {
      const next = whole ? Math.round(now) + 1 : forward ? Math.ceil(now) : Math.floor(now);
      const length = Math.max(1.8, TRIP * Math.sqrt(Math.abs(next - now)));
      trip = { from: scrollY, to: scrollFor(next), time: 0, length, at: scrollY };
      return 0;
    }
    return whole ? clamp(idle / HOLD) : 0;
  };
}
