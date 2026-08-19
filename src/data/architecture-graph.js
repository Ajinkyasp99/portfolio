/**
 * architecture-graph.js — "Systems I've Built" signature diagram.
 * Models the real pipeline built at CarbonMinus: field devices -> edge gateway ->
 * MQTT -> Kafka -> (alerting via WebSockets) + (Telegraf -> InfluxDB) -> dashboard.
 * Matches the technologies actually implemented (confirmed: MQTT, Kafka, Telegraf,
 * InfluxDB, Celery, WebSockets) rather than guessed ones. Described at the pattern
 * level rather than by exact hardware.
 *
 * Each node carries BOTH coordinate systems, so the WebGL renderer and the SVG
 * fallback stay in sync from one source of truth:
 *   x / y   — 2D, in the 1280x520 viewBox (SVG fallback)
 *   pos     — 3D [x, y, z] in world units (WebGL scene).
 *
 * The 3D layout zig-zags vertically rather than running as one long line: nine
 * nodes laid end-to-end would force the camera so far back that the panel text
 * became unreadable. Alternating rows halve the horizontal span, and the z
 * offsets stagger panels toward/away from the camera so it reads as a volume.
 */
export const architectureGraph = {
  viewBox: '0 0 1280 520',
  nodes: [
    {
      id: 'devices',
      label: 'Field Devices',
      x: 90,
      y: 260,
      pos: [-9.0, 2.4, -0.6],
      accent: 'green',
      description: 'Field devices reporting telemetry into the pipeline.',
      tags: ['Telemetry'],
    },
    {
      id: 'edge-gateway',
      label: 'Edge Gateway',
      x: 270,
      y: 260,
      pos: [-6.4, -1.8, 0.7],
      accent: 'orange',
      description: 'An on-site gateway aggregating device data before it leaves the network.',
      tags: ['Edge Computing'],
    },
    {
      id: 'mqtt',
      label: 'MQTT',
      x: 450,
      y: 260,
      pos: [-3.8, 2.4, -0.3],
      accent: 'purple',
      description: 'Lightweight pub/sub transport getting readings off the edge reliably.',
      tags: ['MQTT'],
    },
    {
      id: 'kafka',
      label: 'Kafka',
      x: 630,
      y: 260,
      pos: [-1.2, -1.8, 0.0],
      accent: 'purple',
      description: 'Central event stream decoupling ingestion from alerting and time-series storage.',
      tags: ['Kafka'],
      hub: true,
    },
    {
      id: 'alert-engine',
      label: 'Alert Engine',
      x: 820,
      y: 140,
      pos: [2.7, 3.7, -1.0],
      accent: 'pink',
      description: 'Celery workers evaluating thresholds on incoming readings and raising stateful alerts.',
      tags: ['Celery', 'Python'],
    },
    {
      id: 'telegraf',
      label: 'Telegraf',
      x: 820,
      y: 380,
      pos: [3.5, -1.8, 1.0],
      accent: 'cyan',
      description: 'Collects and routes streaming metrics into time-series storage.',
      tags: ['Telegraf'],
    },
    {
      id: 'realtime-api',
      label: 'Realtime API',
      x: 1000,
      y: 140,
      pos: [6.8, 3.7, -1.0],
      accent: 'cyan',
      description: 'WebSocket layer pushing live alerts straight to the dashboard.',
      tags: ['WebSockets'],
    },
    {
      id: 'influxdb',
      label: 'InfluxDB',
      x: 1000,
      y: 380,
      pos: [7.3, -1.8, 1.0],
      accent: 'green',
      description: 'Time-series store for historical readings and trend queries.',
      tags: ['InfluxDB'],
    },
    {
      id: 'dashboard',
      label: 'Dashboard',
      x: 1180,
      y: 260,
      pos: [10.2, 0.9, 0.0],
      accent: 'cyan',
      description: 'The application surface — live alerts and historical trends in one place.',
      tags: ['Dashboard'],
    },
  ],
  edges: [
    { from: 'devices', to: 'edge-gateway' },
    { from: 'edge-gateway', to: 'mqtt' },
    { from: 'mqtt', to: 'kafka' },
    { from: 'kafka', to: 'alert-engine' },
    { from: 'kafka', to: 'telegraf' },
    { from: 'alert-engine', to: 'realtime-api' },
    { from: 'telegraf', to: 'influxdb' },
    { from: 'realtime-api', to: 'dashboard' },
    { from: 'influxdb', to: 'dashboard' },
  ],
  legend: 'Deployed as a multi-node Docker Swarm cluster for orchestration and availability.',
};

/** Accent hex values, shared by the WebGL renderer (CSS vars aren't readable from WebGL). */
export const accentHex = {
  cyan: 0x00f0ff,
  purple: 0x7b2ff7,
  green: 0x00ff88,
  pink: 0xff2d78,
  orange: 0xff8c00,
};
