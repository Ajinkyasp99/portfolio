import { gsap } from 'gsap';

/**
 * @param {import('lenis').default} [lenis] Smooth-scroll instance. The mobile
 *   menu has to pause it while open — Lenis drives scrolling from wheel/touch
 *   events, so `body { overflow: hidden }` alone does not hold the page still
 *   behind the overlay on touch devices.
 */
export function initNavbar(lenis) {
  const navbar = document.getElementById('navbar');
  const burger = document.getElementById('nav-burger');
  const mobileMenu = document.getElementById('mobile-menu');
  const navLinks = document.querySelectorAll('.nav-link');
  const mobileLinks = document.querySelectorAll('.mobile-link');
  const sections = document.querySelectorAll('.section, .hero');

  // ── Scroll styling ──
  let lastScroll = 0;
  
  function handleScroll() {
    const currentScroll = window.scrollY;
    
    if (currentScroll > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    lastScroll = currentScroll;
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll(); // Init

  // ── Active link tracking ──
  const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -60% 0px',
    threshold: 0,
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
      }
    });
  }, observerOptions);

  sections.forEach((section) => observer.observe(section));

  // ── Mobile menu ──
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-controls', 'mobile-menu');
  mobileMenu.setAttribute('aria-hidden', 'true');

  function setMenu(open) {
    mobileMenu.classList.toggle('active', open);
    burger.classList.toggle('active', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) lenis?.stop();
    else lenis?.start();

    if (open) {
      // Entrance animation
      gsap.fromTo(
        '.mobile-link',
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'power3.out', delay: 0.2 }
      );
    } else {
      // Reset animation states
      gsap.set('.mobile-link', { opacity: 0, y: 30 });
    }
  }

  burger.addEventListener('click', () => {
    setMenu(!mobileMenu.classList.contains('active'));
  });

  mobileLinks.forEach((link) => {
    // The anchor handler in main.js scrolls; closing first means Lenis is
    // running again by the time it does.
    link.addEventListener('click', () => setMenu(false));
  });

  // ── Close mobile menu on Escape ──
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
      setMenu(false);
    }
  });

  // ── Close if the viewport grows past the burger breakpoint ──
  const wide = window.matchMedia('(min-width: 1025px)');
  wide.addEventListener('change', (e) => {
    if (e.matches && mobileMenu.classList.contains('active')) setMenu(false);
  });
}
