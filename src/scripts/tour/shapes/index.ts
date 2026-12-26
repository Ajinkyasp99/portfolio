import type { SceneName } from '../config';
import { deck } from './deck';
import { gates } from './gates';
import { globe } from './globe';
import { gpu } from './gpu';
import type { Shape } from './kit';
import { laptop } from './laptop';
import { layers } from './layers';
import { portrait } from './portrait';
import { prompt } from './prompt';
import { reactor } from './reactor';
import { terminal } from './window';

export const SHAPES: Record<SceneName, Shape> = {
  laptop,
  portrait,
  layers,
  globe,
  gpu,
  gates,
  window: terminal,
  deck,
  reactor,
  prompt,
};
