/**
 * overview.js — Renders the "What I Engineer" bento grid from data/engineering-map.js.
 * Keeps content separate from markup so the capability list can change without touching HTML.
 */
import { engineeringMap } from '../data/engineering-map.js';

export function renderOverview(containerSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  container.innerHTML = engineeringMap
    .map(
      (block) => `
      <div class="overview-card overview-card--${block.size} overview-card--${block.accent} bento-item" data-tilt data-tilt-max="6">
        <div class="overview-card__glow-line"></div>
        <h3 class="overview-card__title">${block.title}</h3>
        <p class="overview-card__relation">${block.relation}</p>
        <div class="overview-card__tags">
          ${block.tags.map((t) => `<span>${t}</span>`).join('')}
        </div>
      </div>
    `
    )
    .join('');
}
