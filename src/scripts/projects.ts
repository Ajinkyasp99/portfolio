import { $$ } from './lib';
import { createDiagram } from './diagram';

/** The diagram beside a case study follows the paragraph being read. */
const narrow = matchMedia('(max-width: 900px)');

for (const project of $$('[data-project]')) {
  const host = project.querySelector<HTMLElement>('[data-diagram]');
  const steps = $$('[data-step]', project);
  const shots = $$('.shots img', project);
  const diagram = host && createDiagram(host);
  let active = -1;

  function read() {
    const box = project.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    // Reading line: just above the middle, or below the pinned diagram on a phone.
    const line = innerHeight * (narrow.matches ? 0.68 : 0.52);
    const step = Math.max(
      0,
      steps.findLastIndex((element) => element.getBoundingClientRect().top < line),
    );
    if (step === active) return;
    active = step;
    steps.forEach((element, i) => element.classList.toggle('on', i === step));
    diagram?.show(step);
    shots.forEach((shot, i) => shot.classList.toggle('on', i === step));
  }
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', read);
  read();
  if (active < 0) steps[0].classList.add('on');
}
