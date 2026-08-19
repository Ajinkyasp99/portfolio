/**
 * main.js — Portfolio Entry Point
 * Imports all styles and initializes all interactive modules.
 */

// ── Styles ──
import './styles/variables.css';
import './styles/base.css';
import './styles/components.css';
import './styles/animations.css';
import './styles/responsive.css';

// ── Modules ──
import { initAnimations, initMagneticButtons } from './js/animations.js';
import { initNavbar } from './js/navbar.js';
import { initCursor } from './js/cursor.js';
import { initTyping } from './js/typing.js';
import { renderOverview } from './js/overview.js';
import { renderCaseStudies } from './js/case-studies.js';
import { initContactCopy } from './js/contact.js';
import { initSpotlight } from './js/spotlight.js';
import { yearsOfExperience, yearsLabel } from './data/profile.js';
import { initEngineeringStack } from './visualizations/engineering-stack.js';
import { initArchitectureCanvas } from './visualizations/architecture-canvas.js';
import Lenis from 'lenis';
import VanillaTilt from 'vanilla-tilt';

// ── Initialize Lenis Smooth Scroll ──
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: 'vertical',
  gestureOrientation: 'vertical',
  smoothWheel: true,
  wheelMultiplier: 1,
  touchMultiplier: 2,
});

function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// Handle anchor clicks with Lenis. Clearing the fixed navbar is handled by
// each section's `scroll-margin-top` (see base.css) — Lenis reads it, and so
// does a plain browser anchor jump, so there is one source of truth.
//
// Bound after initNavbar (see below) so the mobile menu's own click handler
// runs first: closing it calls lenis.start(), which resets Lenis and would
// cancel a scroll animation started before it.
function initAnchorLinks() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        lenis.scrollTo(target);
      }
    });
  });
}

// ── Initialize Vanilla Tilt (desktop only) ──
function initTilt() {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const tiltElements = document.querySelectorAll('[data-tilt]');
  VanillaTilt.init(Array.from(tiltElements), {
    max: 6,
    speed: 400,
    glare: true,
    'max-glare': 0.08,
    perspective: 1200,
  });
}

// ── Dynamic Experience Years ──
// Derived from the joining date (see data/profile.js) so it never goes stale.
// Every spot that mentions years is written here, and the stat counter is
// seeded with the real value up front — it only drops to 0 for the count-up
// animation once it actually scrolls into view, so it can never be left
// showing "0+" if that animation doesn't run.
function initDynamicExperience() {
  const years = yearsOfExperience();
  const label = yearsLabel();

  const statEl = document.getElementById('stat-years');
  if (statEl) {
    statEl.setAttribute('data-count', years);
    statEl.textContent = years;
  }

  document.querySelectorAll('[data-years-label]').forEach((el) => {
    el.textContent = label;
  });
}

// ── Initialize Everything When DOM is Ready ──
document.addEventListener('DOMContentLoaded', () => {
  // Content renders (must run before initAnimations/initTilt so their
  // target elements exist in the DOM)
  renderOverview('#overview-grid');
  renderCaseStudies('#projects-grid');
  initEngineeringStack('#engineering-stack');
  initArchitectureCanvas('#architecture-canvas', '#architecture-detail');

  // Core
  initNavbar(lenis);
  initAnchorLinks();
  initCursor();
  initTyping();
  initDynamicExperience();
  initScrollProgress();
  initContactCopy();

  // GSAP animations
  initAnimations();
  initMagneticButtons();

  // Tilt effect + cursor spotlight
  initTilt();
  initSpotlight();

  // Hero 3D constellation background — lazy, gated, pausable
  initHeroConstellation();
});

// ── Scroll Progress Bar ──
function initScrollProgress() {
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  progressBar.style.width = '0%';
  document.body.appendChild(progressBar);

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    progressBar.style.width = `${progress}%`;
  }, { passive: true });
}

// ── Hero 3D Constellation (lazy-loaded, gated, pausable) ──
// Only for desktop-class pointers, wide viewports, and users who don't
// prefer reduced motion. Mounts on first intersection, pauses when the
// hero scrolls out of view, and never blocks initial page render.
function initHeroConstellation() {
  const hero = document.getElementById('hero');
  const canvas = document.getElementById('hero-canvas');
  if (!hero || !canvas) return;

  const eligible =
    window.matchMedia('(pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    window.innerWidth >= 768;

  if (!eligible) return;

  let controller = null;
  let loading = false;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(async (entry) => {
        if (entry.isIntersecting) {
          if (!controller && !loading) {
            loading = true;
            const { initConstellation } = await import('./visualizations/constellation.js');
            controller = initConstellation(canvas, hero);
            loading = false;
          } else if (controller) {
            controller.start();
          }
        } else if (controller) {
          controller.stop();
        }
      });
    },
    { threshold: 0.1 }
  );

  observer.observe(hero);
}
