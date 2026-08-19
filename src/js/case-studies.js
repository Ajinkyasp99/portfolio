/**
 * case-studies.js — Renders Projects as case studies from data/projects.js
 * (Problem -> Constraints -> Architecture -> Decisions -> Tech -> Result),
 * with an accordion toggle for the full breakdown.
 */
import { projects } from '../data/projects.js';

function cardMarkup(project) {
  const c = project.case;
  return `
    <article class="project-card case-study bento-item" data-tilt data-tilt-max="8">
      <div class="project-card__number">${project.number}</div>
      <div class="project-card__glow"></div>
      <div class="project-card__header">
        <div class="project-card__icon project-card__icon--${project.accent}">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">${project.iconSvg}</svg>
        </div>
        <span class="project-card__badge project-card__badge--${project.accent}">${project.badge}</span>
      </div>
      <h3 class="project-card__title">${project.title}</h3>
      <p class="project-card__desc">${project.tagline}</p>
      <div class="project-card__tech">
        ${c.tech.map((t) => `<span>${t}</span>`).join('')}
      </div>
      <button class="case-study__toggle" type="button" aria-expanded="false" aria-controls="case-${project.id}">
        <span>View case study</span>
        <svg class="case-study__chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="case-study__body" id="case-${project.id}">
        <div class="case-study__body-inner">
          <dl class="case-study__list">
            <div><dt>Problem</dt><dd>${c.problem}</dd></div>
            <div><dt>Constraints</dt><dd>${c.constraints}</dd></div>
            <div><dt>Architecture</dt><dd>${c.architecture}</dd></div>
            <div><dt>Decisions</dt><dd>${c.decisions}</dd></div>
            <div><dt>Result</dt><dd>${c.result}</dd></div>
          </dl>
        </div>
      </div>
    </article>
  `;
}

export function renderCaseStudies(containerSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  container.innerHTML = projects.map(cardMarkup).join('');

  container.querySelectorAll('.case-study__toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const body = document.getElementById(btn.getAttribute('aria-controls'));
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!isOpen));
      body.classList.toggle('is-open', !isOpen);
    });
  });
}
