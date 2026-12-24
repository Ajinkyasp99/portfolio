/** Small helpers shared by the page's scripts. */
export const $ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
export const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(selector),
];

/** The visitor asked their system for less motion. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const smooth = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};
/** How far to move towards a target in `dt` seconds, the same on 60, 120 and 144 Hz screens. */
export const ease = (rate: number, dt: number) => 1 - Math.exp(-dt * rate);

/** Seeded, so every visit builds the same objects. */
let seed = 7;
export const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];

/** Runs `load` once, shortly before the element scrolls into view. */
export function whenNear(selector: string, load: () => void) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      load();
    },
    { rootMargin: '600px 0px' },
  );
  observer.observe($(selector));
}
