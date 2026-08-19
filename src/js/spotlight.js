/**
 * spotlight.js — Cursor-tracked highlight on cards.
 *
 * Writes the pointer's position into --mx/--my on the hovered card; the CSS
 * paints a soft radial highlight there, so the surface catches light as the
 * cursor moves across it. Reads as depth without moving or tilting anything.
 *
 * One delegated pointermove on the document rather than a listener per card,
 * and writes are batched into rAF so we never touch style during the event.
 * Desktop pointers only.
 */
// Kept in sync with the spotlight block in styles/animations.css.
const SELECTOR = '.about__card, .overview-card, .project-card, .timeline__content';

export function initSpotlight() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let pending = null;
  let frame = null;

  function flush() {
    frame = null;
    if (!pending) return;
    const { card, x, y } = pending;
    card.style.setProperty('--mx', `${x}px`);
    card.style.setProperty('--my', `${y}px`);
    pending = null;
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      const card = e.target.closest(SELECTOR);
      if (!card) return;
      const rect = card.getBoundingClientRect();
      pending = { card, x: e.clientX - rect.left, y: e.clientY - rect.top };
      if (!frame) frame = requestAnimationFrame(flush);
    },
    { passive: true }
  );
}
