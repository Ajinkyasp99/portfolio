/**
 * case-studies.js — Renders the Projects section from data/projects.js.
 * Each card shows the headline of a project: title, tagline and tech stack.
 * The longer write-up still lives in the data file but is not rendered.
 */
import { projects } from '../data/projects.js';

function cardMarkup(project) {
  const c = project.case;
  return `
    <article class="project-card bento-item" data-tilt data-tilt-max="8">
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
    </article>
  `;
}

export function renderCaseStudies(containerSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  container.innerHTML = projects.map(cardMarkup).join('');
}
