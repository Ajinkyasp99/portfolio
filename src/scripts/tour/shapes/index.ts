import type { SceneName } from '../config';
import { chip } from './chip';
import { globe } from './globe';
import type { Shape } from './kit';
import { laptop } from './laptop';
import { portrait } from './portrait';
import { prompt } from './prompt';
import { rack } from './rack';
import { stack } from './stack';
import { states } from './states';
import { terminal } from './window';

export const SHAPES: Record<SceneName, Shape> = {
  laptop,
  portrait,
  rack,
  globe,
  chip,
  states,
  window: terminal,
  stack,
  prompt,
};
