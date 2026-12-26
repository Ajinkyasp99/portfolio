/** Syntax colours. Every character takes one of these. */
export const Ink = {
  plain: 0,
  keyword: 1,
  string: 2,
  function: 3,
  type: 4,
  number: 5,
  /** Moves upwards, like data through a cable. */
  flow: 6,
  /** Blinks, like a text cursor. */
  cursor: 7,
} as const;

/** How a character moves by itself while its object is whole. The shader does the moving. */
export const Motion = {
  none: 0,
  /** Turns around the nearer of the two `FANS`. */
  fan: 1,
  /** Travels through the `GATES`, resting between them. Placed as if at the first gate. */
  travel: 2,
  /** Moves away from `WAVES.from` and starts again there, like sound. */
  wave: 3,
  /** Slides up and away along the `SLOPE`, then comes back in at its lower end. */
  slide: 4,
} as const;

/** Centres of the graphics card's fans. */
export const FANS = { x: [-0.46, 0.36], y: 0.08 } as const;
/** Where the first review gate stands, and the step from each gate to the next. */
export const GATES = { first: [-0.6, -0.42, 0.6], step: [0.4, 0.28, -0.45], count: 4 } as const;
/** Where the sound starts, how far it carries, and how fast it goes, in units per second. */
export const WAVES = { from: [-0.5, 0, 0], reach: 1, speed: 0.3 } as const;
/** The far end and length of the slope, how much it falls per unit, and its speed in units per second. */
export const SLOPE = { from: -1.3, length: 2.3, drop: 0.24, speed: 0.75 } as const;

export const INK_RGB = ['#ececf0', '#ff6e9c', '#ffbd6b', '#6cb6ff', '#5be3b6', '#b79bff', '#5be3b6', '#ececf0'].map(
  (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
);

export interface Scene {
  /** Colour of the light behind the object. */
  glow: number;
  /** Height of one character, in object units. The object spans roughly -1 to 1. */
  cell: number;
  /** Centre x and y, then size, as shares of the stage on wide screens. */
  at: [number, number, number];
  /** Size on narrow screens, where the object sits under the caption. */
  narrow: number;
  /** Tilt and turn, in radians. */
  turn: [number, number];
  /** Radians per second. Scenes without it sway gently instead. */
  spin?: number;
  /** Brightness of the block behind each character. */
  fill?: number;
  /** Brightness of the characters. Scenes without it use `LIGHT`. */
  light?: number;
}

/** Makes the objects stand out from the server aisle behind them. 1 shows the colours as they are. */
export const LIGHT = 1.5;

export const SCENES = {
  laptop: { glow: Ink.function, cell: 0.084, at: [0.7, 0.5, 1], narrow: 0.92, turn: [0.3, -0.4] },
  portrait: { glow: Ink.plain, cell: 0.027, at: [0.71, 0.49, 1.1], narrow: 1, turn: [0, -0.14], fill: 0.5, light: 1.12 },
  layers: { glow: Ink.type, cell: 0.1, at: [0.7, 0.48, 0.9], narrow: 0.92, turn: [0.42, -0.5] },
  globe: { glow: Ink.type, cell: 0.048, at: [0.7, 0.5, 0.92], narrow: 0.92, turn: [0.25, 0.3], spin: 0.2 },
  gpu: { glow: Ink.number, cell: 0.092, at: [0.7, 0.5, 1.05], narrow: 0.92, turn: [0.2, -0.5] },
  gates: { glow: Ink.keyword, cell: 0.1, at: [0.7, 0.49, 0.93], narrow: 0.9, turn: [0.14, -0.2] },
  window: { glow: Ink.function, cell: 0.06, at: [0.67, 0.5, 0.86], narrow: 0.84, turn: [0.09, -0.3] },
  deck: { glow: Ink.string, cell: 0.092, at: [0.705, 0.48, 1.08], narrow: 0.98, turn: [0.2, -0.28] },
  waves: { glow: Ink.function, cell: 0.088, at: [0.7, 0.5, 1], narrow: 0.96, turn: [0.1, -0.3] },
  ice: { glow: Ink.number, cell: 0.084, at: [0.7, 0.46, 0.94], narrow: 0.8, turn: [0.1, -0.36], fill: 0.34 },
  reactor: { glow: Ink.number, cell: 0.092, at: [0.695, 0.5, 0.94], narrow: 0.88, turn: [0.4, 0.2], spin: 0.13 },
  prompt: { glow: Ink.function, cell: 0.06, at: [0.7, 0.5, 0.96], narrow: 0.92, turn: [0.12, -0.5] },
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;
export const sceneOf = (name: SceneName): Scene => SCENES[name];

/** Characters on screen. Phones get fewer. */
export const COUNT = Math.min(innerWidth, innerHeight) < 620 ? 5000 : 8000;

/** Same condition as tour.css: the caption goes above the object. */
export const narrow = matchMedia('(max-width: 800px), (max-aspect-ratio: 1/1)');
