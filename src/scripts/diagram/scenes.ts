/**
 * What each diagram shows at each step, on a sheet 100 wide and 60 high.
 * A part that keeps its name from one step to the next moves and changes shape, so the
 * diagram rebuilds itself instead of being replaced.
 */
export type Colour = 'plain' | 'quiet' | 'bad' | 'accent';

export interface Part {
  /** Centre x, centre y, width, height. */
  box: [number, number, number, number];
  label?: string;
  colour?: Colour;
  /** A dashed outline: a boundary, or something not there yet. */
  dashed?: boolean;
  /** Filled with its colour. */
  solid?: boolean;
  /** Label at the top edge instead of the middle, for boxes that hold other boxes. */
  holds?: boolean;
}

export interface Flow {
  from: string;
  to: string;
  colour?: Colour;
  /** Turned back half way. */
  blocked?: boolean;
  /** How far the line bows sideways. */
  bend?: number;
}

export interface Step {
  parts: Record<string, Part>;
  flows: Flow[];
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const parts = (entries: [string, Part][]) => Object.fromEntries(entries);

// P2P overlay network
const devices = range(4).map((i) => `device${i}`);
const row = (label: (i: number) => string, extra: Partial<Part> = {}) =>
  parts(devices.map((name, i) => [name, { box: [83, 9 + i * 14, 28, 10], label: label(i), ...extra }]));
const ring: [number, number][] = [
  [21, 15],
  [79, 15],
  [21, 47],
  [79, 47],
];

const p2p: Step[] = [
  {
    parts: {
      control: { box: [16, 30, 26, 12], label: 'control' },
      wall: { box: [47, 30, 3, 56], colour: 'bad', solid: true },
      ...row(() => 'device'),
    },
    flows: devices.map((to) => ({ from: 'control', to, blocked: true, colour: 'bad' })),
  },
  {
    parts: {
      control: { box: [16, 30, 26, 12], label: 'control' },
      wall: { box: [56, 30, 12, 56], label: 'NAT', colour: 'bad', dashed: true, holds: true },
      ...row((i) => (i % 2 ? 'offline' : 'device')),
      device1: { box: [83, 23, 28, 10], label: 'offline', colour: 'quiet', dashed: true },
      device3: { box: [83, 51, 28, 10], label: 'offline', colour: 'quiet', dashed: true },
    },
    flows: [
      { from: 'device0', to: 'control' },
      { from: 'device2', to: 'control' },
    ],
  },
  {
    parts: {
      wall: { box: [50, 31, 98, 57], colour: 'accent', dashed: true },
      control: { box: [50, 31, 26, 12], label: 'control', colour: 'accent', solid: true },
      ...parts(devices.map((name, i) => [name, { box: [...ring[i], 30, 11], label: `10.0.0.${i + 2}` }])),
    },
    flows: [
      ...devices.map((to): Flow => ({ from: 'control', to, colour: 'accent' })),
      { from: 'device0', to: 'device1', colour: 'accent' },
      { from: 'device2', to: 'device3', colour: 'accent' },
      { from: 'device0', to: 'device2', colour: 'accent' },
      { from: 'device3', to: 'device1', colour: 'accent' },
    ],
  },
  {
    parts: {
      control: { box: [50, 8, 26, 11], label: 'control', colour: 'accent', solid: true },
      bus: { box: [28, 29, 44, 11], label: 'NATS / RabbitMQ', colour: 'accent' },
      setup: { box: [78, 29, 30, 11], label: 'Ansible', colour: 'accent' },
      ...parts(devices.map((name, i) => [name, { box: [13.5 + i * 24.4, 52, 22, 10], label: 'device' }])),
    },
    flows: [
      { from: 'control', to: 'bus', colour: 'accent' },
      { from: 'control', to: 'setup', colour: 'accent' },
      ...devices.flatMap((to): Flow[] => [
        { from: 'bus', to },
        { from: 'setup', to, colour: 'accent' },
      ]),
    ],
  },
  {
    parts: {
      device0: { box: [25, 10, 44, 11], label: 'overlay', colour: 'accent', solid: true },
      device1: { box: [25, 30, 44, 11], label: 'IP allocation', colour: 'accent', solid: true },
      device2: { box: [25, 50, 44, 11], label: 'identification', colour: 'accent', solid: true },
      control: { box: [80, 30, 34, 15], label: 'field rollout', dashed: true },
    },
    flows: ['device0', 'device1', 'device2'].map((from) => ({ from, to: 'control', colour: 'accent' })),
  },
];

// Energy management AI agent
const filters = ['site', 'meter', 'line', 'shift', 'from', 'to', 'unit', 'tariff', 'group'];
const bars = [15, 22, 18, 27, 31, 24, 29, 19, 12];

const agent: Step[] = [
  {
    parts: {
      person: { box: [15, 30, 26, 12], label: 'engineer' },
      ...parts(
        filters.map((label, i) => [
          `f${i}`,
          { box: [49 + (i % 3) * 20, 12 + Math.floor(i / 3) * 18, 17.5, 11], label, colour: i % 2 ? 'quiet' : 'plain' },
        ]),
      ),
    },
    flows: [0, 3, 6].map((i) => ({ from: 'person', to: `f${i}`, colour: 'bad', blocked: true })),
  },
  {
    parts: {
      site: { box: [50, 30, 92, 34], label: 'VRAM on one machine', holds: true, dashed: true },
      model: { box: [32, 34, 48, 16], label: 'model', colour: 'accent', solid: true },
      person: { box: [66, 34, 18, 16], label: 'context', colour: 'accent' },
      f0: { box: [84, 34, 15, 16], label: 'free', colour: 'quiet', dashed: true },
    },
    flows: [],
  },
  {
    parts: {
      person: { box: [16, 30, 28, 12], label: 'question' },
      model: { box: [50, 30, 22, 14], label: 'agent', colour: 'accent', solid: true },
      site: { box: [82, 31, 34, 56], label: 'Django', holds: true, dashed: true },
      f0: { box: [82, 24, 26, 11], label: 'data' },
      f1: { box: [82, 44, 26, 11], label: 'dashboard' },
    },
    flows: [
      { from: 'person', to: 'model', colour: 'accent' },
      { from: 'model', to: 'f0', colour: 'accent' },
      { from: 'model', to: 'f1', colour: 'accent' },
    ],
  },
  {
    parts: {
      site: { box: [35, 31, 66, 57], label: 'on-premise', holds: true, colour: 'accent', dashed: true },
      f0: { box: [35, 22, 34, 11], label: 'plant data' },
      model: { box: [35, 45, 50, 12], label: 'Ollama + models', colour: 'accent', solid: true },
      f1: { box: [86, 31, 24, 12], label: 'cloud API', colour: 'quiet', dashed: true },
    },
    flows: [
      { from: 'f0', to: 'model', colour: 'accent', bend: 6 },
      { from: 'model', to: 'f0', colour: 'accent', bend: 6 },
      { from: 'f0', to: 'f1', colour: 'bad', blocked: true },
    ],
  },
  {
    parts: {
      person: { box: [37, 8, 72, 11], label: 'energy use by hour?' },
      model: { box: [88, 8, 20, 11], label: 'agent', colour: 'accent', solid: true },
      ...parts(
        bars.map((height, i) => [
          `f${i}`,
          { box: [10 + i * 10, 56 - height * 0.62, 7, height * 1.24], colour: 'accent', solid: i === 4 },
        ]),
      ),
    },
    flows: [{ from: 'person', to: 'model', colour: 'accent' }],
  },
];

// Research paper platform
const papers: Step[] = [
  {
    parts: {
      a: { box: [18, 12, 26, 11], label: 'author' },
      b: { box: [80, 16, 28, 11], label: 'editor' },
      c: { box: [24, 49, 28, 11], label: 'reviewer' },
      d: { box: [76, 47, 28, 11], label: 'reviewer' },
      e: { box: [50, 31, 20, 10], label: 'inbox', colour: 'bad', dashed: true },
    },
    flows: [
      { from: 'a', to: 'e', colour: 'bad' },
      { from: 'e', to: 'b', colour: 'bad' },
      { from: 'a', to: 'c', colour: 'bad', bend: 7 },
      { from: 'b', to: 'd', colour: 'bad', bend: 7 },
      { from: 'd', to: 'c', colour: 'bad', bend: 7 },
      { from: 'c', to: 'e', colour: 'bad', blocked: true },
    ],
  },
  {
    parts: {
      a: { box: [15, 18, 25, 12], label: 'stage 1' },
      b: { box: [50, 18, 25, 12], label: 'stage 2' },
      c: { box: [85, 18, 25, 12], label: 'stage 3' },
      e: { box: [50, 47, 64, 13], label: 'formatting checks', colour: 'accent', dashed: true },
    },
    flows: [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'c' },
      { from: 'a', to: 'e', colour: 'accent' },
      { from: 'e', to: 'b', colour: 'accent' },
    ],
  },
  {
    parts: {
      a: { box: [16, 18, 28, 12], label: 'REST API' },
      b: { box: [55, 18, 24, 12], label: 'Django', colour: 'accent', solid: true },
      c: { box: [55, 49, 34, 12], label: 'PostgreSQL' },
      e: { box: [87, 18, 22, 12], label: 'Celery' },
    },
    flows: [
      { from: 'a', to: 'b', colour: 'accent' },
      { from: 'b', to: 'c', colour: 'accent' },
      { from: 'b', to: 'e', bend: 5 },
      { from: 'e', to: 'b', bend: 5 },
    ],
  },
  {
    parts: {
      a: { box: [22, 14, 34, 12], label: 'submitted', colour: 'accent' },
      b: { box: [76, 14, 34, 12], label: 'in review', colour: 'accent', solid: true },
      c: { box: [76, 47, 34, 12], label: 'decided', colour: 'accent' },
      e: { box: [22, 47, 34, 12], label: 'published', colour: 'accent' },
    },
    flows: [
      { from: 'a', to: 'b', colour: 'accent' },
      { from: 'b', to: 'c', colour: 'accent', bend: 7 },
      { from: 'c', to: 'b', bend: 7 },
      { from: 'c', to: 'e', colour: 'accent' },
    ],
  },
  {
    parts: {
      a: { box: [26, 12, 46, 12], label: 'submission', colour: 'accent', solid: true },
      b: { box: [50, 31, 46, 12], label: 'review', colour: 'accent', solid: true },
      c: { box: [74, 50, 46, 12], label: 'roadmap tools', colour: 'accent', solid: true },
    },
    flows: [
      { from: 'a', to: 'b', colour: 'accent' },
      { from: 'b', to: 'c', colour: 'accent' },
    ],
  },
];

/** Contact: one server becomes many as the traffic grows. */
const scale: Step[] = [1, 2, 4, 8, 16].map((count) => {
  const columns = count < 8 ? 1 : count / 4;
  const rows = count / columns;
  const width = count < 8 ? 26 : columns === 2 ? 22 : 12;
  const height = Math.min(12, 48 / rows);
  const servers = range(count).map((i): [string, Part] => [
    `s${i}`,
    {
      box: [
        74 + (Math.floor(i / rows) - (columns - 1) / 2) * (width + 2),
        30 + ((i % rows) - (rows - 1) / 2) * (height + 2.5),
        width,
        height,
      ],
      label: count < 8 ? 'server' : undefined,
      colour: 'accent',
      solid: i === 0,
    },
  ]);
  return {
    parts: { ...parts(servers), door: { box: [15, 30, 26, 12], label: 'traffic' } },
    flows: range(rows).map((i) => ({ from: 'door', to: `s${i}`, colour: 'accent' })),
  };
});

export const SCENES: Record<string, Step[]> = { p2p, agent, papers, scale };
