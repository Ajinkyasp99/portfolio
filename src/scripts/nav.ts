import { $, $$ } from './lib';

const bar = $('#nav');
const tour = $('#tour');
const menu = $<HTMLDetailsElement>('#menu');
const links = $$<HTMLAnchorElement>('#links a');
const sections = links.map((link) => $(link.hash));

function update() {
  // The bar is clear over the tour, and solid before the tour's own buttons slide under it.
  const overText = tour.classList.contains('on') ? tour.getBoundingClientRect().bottom < 160 : scrollY > 40;
  bar.classList.toggle('deep', overText);

  const current = sections.findLastIndex((section) => section.getBoundingClientRect().top < innerHeight * 0.45);
  links.forEach((link, i) => {
    link.classList.toggle('on', i === current);
    if (i === current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
document.addEventListener('click', ({ target }) => {
  const element = target as Element;
  if (!element.closest('#menu') || element.closest('a')) menu.open = false;
});
document.addEventListener('keydown', ({ key }) => {
  if (key !== 'Escape' || !menu.open) return;
  menu.open = false;
  $('summary', menu).focus();
});
update();
