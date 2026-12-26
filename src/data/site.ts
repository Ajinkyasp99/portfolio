/** Facts used in more than one place: page metadata, contact section, footer. */
export const site = {
  name: 'Ajinkya Patil',
  title: 'Ajinkya Patil | Software Engineer, Backend and Distributed Systems',
  description:
    'Software Development Engineer 2 in Pune. I build backends, event pipelines and real-time systems with Python, Kafka and Docker, and I made OxiShell, OxiDeck and WhisperWave.',
  /** Typed one after another on the laptop that opens the tour. */
  learned: ['Python', 'Django', 'FastAPI', 'Kafka', 'Redis', 'PostgreSQL', 'InfluxDB', 'MQTT', 'Docker Swarm', 'React.js', 'Rust', 'Kotlin'],
  /** The same, for the three lines of its list of things built. */
  builds: [
    ['event pipelines', 'OxiShell', 'REST APIs', 'Ice Suffering'],
    ['distributed systems', 'OxiDeck', 'P2P networks'],
    ['industrial IoT', 'WhisperWave', 'live alerts', 'review workflows'],
  ],
  jobTitle: 'Software Development Engineer 2',
  employer: 'CarbonMinus',
  email: 'ajinkyaspatil99@gmail.com',
  phone: { label: '+91 73509 14633', dial: '+917350914633' },
  github: 'https://github.com/Ajinkyasp99',
  linkedin: 'https://www.linkedin.com/in/ajinkya-patil-0a1136228',
};

export const nav = [
  { href: '#projects', label: 'Work' },
  { href: '#skills', label: 'Skills' },
  { href: '#experience', label: 'Experience' },
  { href: '#contact', label: 'Contact' },
];
