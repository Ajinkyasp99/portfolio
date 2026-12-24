import { $, $$, clamp } from './lib';

/** A small shell over the page's own content. It reads the sections, so there is one source of truth. */
const out = $('#out');
const input = $<HTMLInputElement>('#cmd');
const history: string[] = [];
let cursor = 0;

const text = (selector: string, root: ParentNode) => $(selector, root).textContent!.trim();
const projects = $$('[data-project]');
const projectIds = projects.map((project) => project.id);
const places = ['projects', 'systems', 'skills', 'experience', 'contact'];
/** Names for `build`, mapped to scenes of the tour. */
const objects: Record<string, string> = {
  laptop: 'laptop',
  face: 'portrait',
  rack: 'rack',
  globe: 'globe',
  chip: 'chip',
  states: 'states',
  oxishell: 'window',
  stack: 'stack',
  prompt: 'prompt',
};

function go(id: string) {
  $(`#${id}`).scrollIntoView();
  return `Scrolling to ${id}.`;
}

const commands: Record<string, (argument?: string) => string | Promise<string>> = {
  help: () =>
    [
      'whoami              who I am',
      'ls                  list projects',
      `cat <project>       read one (${projectIds.join(', ')})`,
      'skills              tools by area',
      'contact             how to reach me',
      `build <object>      ${Object.keys(objects).join(', ')}`,
      'spike               send a burst through the pipeline',
      `goto <section>      ${places.join(', ')}`,
      'clear               clear the screen',
    ].join('\n'),
  whoami: () =>
    'Ajinkya Patil, Software Development Engineer 2 at CarbonMinus, Pune.\nBackend, distributed systems, industrial IoT and local AI.',
  ls: () => projects.map((p) => `${p.id.padEnd(10)} ${text('h3', p)} (${text('.state', p).toLowerCase()})`).join('\n'),
  cat: (id = '') => {
    const project = projects.find((p) => p.id === id);
    if (!project) return `cat: try ${projectIds.join(', ')}`;
    const tech = $$('.tech li', project).map((item) => item.textContent!.trim());
    return `${text('h3', project)}\n${text('.lead', project)}\n\nWhere it stands: ${text('.res', project)}\nTech: ${tech.join(', ')}`;
  },
  skills: () =>
    $$('[data-skill]')
      .map(
        (area) =>
          `${text('h3', area)}: ${$$('button', area)
            .map((b) => b.dataset.tool)
            .join(', ')}`,
      )
      .join('\n'),
  contact: () =>
    $$('.reach a')
      .map((link) => link.textContent!.trim())
      .join('\n'),
  build: async (name = '') => {
    if (!Object.hasOwn(objects, name)) return `build: try ${Object.keys(objects).join(', ')}`;
    const tour = await import('./tour');
    return tour.jumpTo(objects[name]) ? `Building the ${name} above.` : 'The scene is off on this device.';
  },
  spike: async () => {
    (await import('./pipeline')).spike();
    return go('systems');
  },
  goto: (id = '') => (places.includes(id) ? go(id) : `goto: try ${places.join(', ')}`),
  clear: () => {
    out.replaceChildren();
    return '';
  },
};

function print(line: string, className = '') {
  out.append(Object.assign(document.createElement('div'), { textContent: line, className }));
  out.scrollTop = out.scrollHeight;
}

async function run(line: string) {
  line = line.trim();
  if (!line) return;
  cursor = history.push(line);
  print(`$ ${line}`, 'cmd');
  const [name, argument] = line.toLowerCase().split(/\s+/);
  const reply = Object.hasOwn(commands, name)
    ? await commands[name](argument)
    : `${name}: command not found. Try help.`;
  if (reply) print(reply);
}

$('#prompt').addEventListener('submit', (event) => {
  event.preventDefault();
  run(input.value);
  input.value = '';
});
input.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
  event.preventDefault();
  cursor = clamp(cursor + (event.key === 'ArrowUp' ? -1 : 1), 0, history.length);
  input.value = history[cursor] ?? '';
});
for (const button of $$<HTMLButtonElement>('[data-run]')) {
  button.addEventListener('click', () => run(button.dataset.run!));
}
await run('whoami');
await run('ls');
