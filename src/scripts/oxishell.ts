import { $, $$ } from './lib';

/** Runs the model of OxiShell. One agent at a time stops to ask, never one already on screen. */
type State = 'running' | 'waiting' | 'done';

const app = $('[data-oxi]');
const notice = $('[data-notice]', app);
const jump = $<HTMLButtonElement>('[data-jump]', app);
const note = $('[data-note]');
const tabs = $$<HTMLButtonElement>('[data-workspace]', app);
const groups = $$('[data-panes]', app);
const agents = $$('[data-agent]', app).map((pane) => ({
  pane,
  workspace: groups.indexOf(pane.parentElement!),
  steps: $('[data-steps]', pane),
  start: $('[data-steps]', pane).innerHTML,
  state: 'running' as State,
  /** Seconds in this state. */
  age: 0,
  granted: false,
}));
type Agent = (typeof agents)[number];

let open = 0;
let quiet = 0;
let turn = 1;
const waiting = () => agents.find((agent) => agent.state === 'waiting');

function log(agent: Agent, text: string) {
  agent.steps.append(Object.assign(document.createElement('li'), { textContent: text }));
}

function set(agent: Agent, state: State) {
  agent.state = state;
  agent.age = 0;
  agent.pane.dataset.state = state;
  $('[data-question]', agent.pane).hidden = state !== 'waiting';
  render();
}

function render() {
  const asking = waiting();
  for (const { pane, state, age } of agents) {
    $('[data-strip]', pane).textContent =
      state === 'waiting' ? `Needs input, ${age} s` : state === 'done' ? 'Finished' : 'Running';
  }
  tabs.forEach((tab, i) => {
    const own = agents.filter((agent) => agent.workspace === i);
    const needs = own.includes(asking!);
    const running = own.filter((agent) => agent.state === 'running').length;
    tab.classList.toggle('needs', needs);
    tab.setAttribute('aria-pressed', String(i === open));
    $('[data-summary]', tab).textContent = needs
      ? 'Needs input'
      : running
        ? `${running} ${running === 1 ? 'agent' : 'agents'} running`
        : 'Finished';
  });
  const text = asking
    ? `${asking.pane.dataset.agent} needs input in ${$('span', tabs[asking.workspace]).textContent}`
    : 'All agents are working';
  if (notice.textContent !== text) notice.textContent = text;
  jump.disabled = !asking;
  app.classList.toggle('alert', !!asking);
}

function show(workspace: number) {
  open = workspace;
  groups.forEach((group, i) => (group.hidden = i !== open));
  render();
}

tabs.forEach((tab, i) => tab.addEventListener('click', () => show(i)));
jump.addEventListener('click', () => {
  const agent = waiting();
  if (!agent) return;
  show(agent.workspace);
  $('[data-answer=yes]', agent.pane).focus({ preventScroll: true });
});

for (const agent of agents) {
  for (const button of $$('[data-answer]', agent.pane)) {
    button.addEventListener('click', () => {
      agent.granted = button.dataset.answer === 'yes';
      const wait = agent.age < 2 ? 'about a second' : `${agent.age} seconds`;
      note.textContent = `${agent.pane.dataset.agent} waited ${wait} for you. That is the point of OxiShell.`;
      log(agent, agent.granted ? `Running ${agent.pane.dataset.ask}` : 'Skipped, looking for another way');
      quiet = 0;
      set(agent, 'running');
      tabs[agent.workspace].focus({ preventScroll: true });
    });
  }
}

/** Once a second, while the model is on screen. */
function tick() {
  for (const agent of agents) {
    agent.age++;
    const answered = agent.steps.children.length > (agent.start.match(/<li/g)?.length ?? 0);
    if (agent.state === 'running' && answered && agent.age >= 3) {
      log(agent, agent.granted ? agent.pane.dataset.result! : 'Done without it');
      set(agent, 'done');
    } else if (agent.state === 'done' && agent.age >= 7) {
      agent.steps.innerHTML = agent.start;
      set(agent, 'running');
    }
  }
  if (!waiting() && ++quiet >= 4) {
    // The next one along that is out of sight and still at work.
    const order = agents.map((_, i) => agents[(turn + i) % agents.length]);
    const next = order.find(({ state, workspace }) => state === 'running' && workspace !== open);
    if (next) {
      turn = agents.indexOf(next) + 1;
      quiet = 0;
      set(next, 'waiting');
    }
  }
  render();
}

let timer = 0;
new IntersectionObserver((entries) => {
  clearInterval(timer);
  if (entries.at(-1)!.isIntersecting) timer = window.setInterval(tick, 1000);
}).observe(app);
