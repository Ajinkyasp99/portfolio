/**
 * projects.js — Case study content for the Projects section.
 * Each entry follows Problem -> Constraints -> Architecture -> Decisions -> Tech -> Result.
 * No fabricated metrics: results are described honestly, including "proof-of-concept" status.
 */
export const projects = [
  {
    id: 'p2p-overlay',
    number: '01',
    badge: 'POC Phase',
    accent: 'cyan',
    title: 'P2P Overlay Network',
    tagline: 'Remote access, terminal control, and OTA updates for low-end IoT devices without exposing them to the public internet.',
    iconSvg: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
    case: {
      problem: 'Low-end IoT devices in the field have no reliable way to be remotely accessed, updated, or monitored without exposing them directly to the internet.',
      constraints: 'Devices are resource-constrained and often sit behind NAT, so the design has to avoid direct public exposure and tolerate unreliable links.',
      architecture: 'A peer-to-peer overlay network gives each device a private, routable address on a virtual network reachable from a central control plane — instead of port-forwarding or VPN per device.',
      decisions: 'Evaluating NATS and RabbitMQ for the control-plane messaging layer, and Ansible for repeatable device provisioning, while the overlay layer handles IP range allocation and secure device identification.',
      tech: ['NATS', 'Ansible', 'RabbitMQ', 'Django', 'React.js', 'Node.js'],
      result: 'Proof-of-concept phase: overlay network architecture, IP range allocation strategy, and secure device identification are validated ahead of field rollout.',
    },
  },
  {
    id: 'energy-ai-agent',
    number: '02',
    badge: 'AI Agent',
    accent: 'purple',
    title: 'Energy Management AI Agent',
    tagline: 'A domain-specific agent that retrieves plant consumption data and navigates energy dashboards from natural language.',
    iconSvg: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    case: {
      problem: 'Plant engineers need to query energy consumption data and navigate dashboards without learning the underlying data model or filters.',
      constraints: 'The agent runs on local hardware rather than a hosted API, which meant working within VRAM limits for model selection and inference rather than defaulting to a larger cloud model.',
      architecture: 'A domain-specific agent layered over the existing Django energy platform, translating natural-language queries into dashboard navigation and data retrieval calls.',
      decisions: 'Local LLM deployment via Ollama and Hugging Face models, chosen to keep plant data on-premise and keep inference cost and latency predictable.',
      tech: ['Python', 'LLM', 'Ollama', 'Hugging Face', 'Django'],
      result: 'Working agent capable of natural-language data retrieval and autonomous dashboard navigation.',
    },
  },
  {
    id: 'research-platform',
    number: '03',
    badge: 'Platform',
    accent: 'green',
    title: 'Research Paper Platform',
    tagline: 'A submission and review platform for academic research papers with a structured workflow and publishing pipeline.',
    iconSvg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>',
    case: {
      problem: 'Paper submission and review was handled through ad hoc channels with no structured workflow or audit trail.',
      constraints: 'Needed to support multi-stage review — submission, review, decision, publish — with background processing for long-running tasks like formatting checks.',
      architecture: 'A Django + PostgreSQL platform with a REST API driving the submission/review workflow, and Celery handling asynchronous processing.',
      decisions: 'Modeled review as an explicit state machine rather than free-form status fields, so the roadmap and workflow tools stay consistent with what has actually happened to a paper.',
      tech: ['Django', 'PostgreSQL', 'REST API', 'Celery'],
      result: 'Submission pipeline, review workflow, and technical roadmap tooling built and functioning end-to-end.',
    },
  },
];
