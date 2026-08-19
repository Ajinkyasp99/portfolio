/**
 * engineering-map.js — Bento "Engineering Overview" content.
 * Each block is a capability domain, not a logo wall — `relation` explains
 * how it connects to the rest of the stack rather than just listing tools.
 */
export const engineeringMap = [
  {
    id: 'backend',
    size: 'lg',
    accent: 'cyan',
    title: 'Backend Systems',
    relation: 'The services that own business logic and data — APIs, workers, and the request path everything else depends on.',
    tags: ['Python', 'Django', 'FastAPI', 'Node.js', 'NestJS', 'REST APIs'],
  },
  {
    id: 'distributed',
    size: 'md',
    accent: 'purple',
    title: 'Distributed Systems',
    relation: 'Decoupling producers from consumers so spikes in one part of the system don\'t take down another.',
    tags: ['Kafka', 'Redis', 'Celery', 'WebSockets'],
  },
  {
    id: 'iot',
    size: 'md',
    accent: 'green',
    title: 'Industrial IoT',
    relation: 'Where physical devices meet software — edge telemetry moving through a stream into time-series storage.',
    tags: ['MQTT', 'Telegraf', 'Kafka', 'InfluxDB'],
  },
  {
    id: 'data',
    size: 'md',
    accent: 'cyan',
    title: 'Data',
    relation: 'Storage shaped to the access pattern — relational for state, time-series for telemetry, cache for speed.',
    tags: ['PostgreSQL', 'MongoDB', 'InfluxDB', 'Redis'],
  },
  {
    id: 'cloud',
    size: 'md',
    accent: 'orange',
    title: 'Cloud',
    relation: 'Where the backend actually runs — provisioned, networked, and kept available.',
    tags: ['AWS EC2', 'AWS S3', 'AWS RDS', 'Docker Swarm'],
  },
  {
    id: 'devops',
    size: 'sm',
    accent: 'pink',
    title: 'DevOps',
    relation: 'The path from a commit to a running service.',
    tags: ['Docker', 'CI/CD', 'GitHub Actions'],
  },
  {
    id: 'ai',
    size: 'sm',
    accent: 'purple',
    title: 'AI Engineering',
    relation: 'Local model deployment for domain-specific agents, not just API calls to a hosted model.',
    tags: ['Ollama', 'Hugging Face', 'Local LLMs'],
  },
  {
    id: 'product',
    size: 'lg',
    accent: 'green',
    title: 'Product Engineering',
    relation: 'Backend, realtime, and infrastructure meeting the surface a user actually touches.',
    tags: ['React.js', 'React Native', 'Django Admin', 'Dashboards'],
  },
];
