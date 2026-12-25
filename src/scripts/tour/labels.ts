import { clamp, ease, lerp } from '../lib';
import { narrow } from './config';
import { PARTS } from './shapes/reactor';
import type { Vec } from './shapes/kit';

interface Label {
  element: HTMLElement;
  at: Vec;
  depth: number;
  width: number;
  shown: number;
}

/** Name tags that follow the blocks of the skills scene. */
export function createLabels(parent: HTMLElement) {
  const labels: Label[] = PARTS.map(({ name, at: [x, y, z] }) => {
    const element = Object.assign(document.createElement('span'), { className: 'tag', textContent: name });
    parent.append(element);
    return { element, at: [x, y + 0.52, z], depth: 0, width: 0, shown: 0 };
  });

  /** `project` turns a point of the object into a stage position and its depth. */
  return function update(
    visible: number,
    dt: number,
    project: (at: Vec) => Vec,
    stage: { width: number; height: number },
  ) {
    const taken: { x: number; y: number; width: number }[] = [];
    // The front label wins when two would overlap.
    labels.sort((a, b) => b.depth - a.depth);
    for (const label of labels) {
      if (visible < 0.01) {
        label.element.style.opacity = '0';
        continue;
      }
      label.width ||= label.element.offsetWidth;
      const [px, py, depth] = project(label.at);
      const { width } = label;
      const x = clamp(px - width / 2, narrow.matches ? 8 : stage.width * 0.4, stage.width - width - 8);
      const y = clamp(py - 14, 70, stage.height - 70);
      const covered = taken.some((t) => x < t.x + t.width + 6 && x + width + 6 > t.x && Math.abs(y - t.y) < 34);
      const show = depth > -0.25 && !covered;
      if (show) taken.push({ x, y, width });
      label.depth = depth;
      label.shown = lerp(label.shown, Number(show), dt ? ease(8, dt) : 1);
      label.element.style.opacity = String(visible * label.shown);
      label.element.style.transform = `translate(${x}px, ${y}px)`;
    }
  };
}
