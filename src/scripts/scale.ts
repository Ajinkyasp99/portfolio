import { $, calm } from './lib';
import { createDiagram } from './diagram';

/** The server beside the contact headline scales out when it comes into view, and on request. */
const diagram = createDiagram($('#contact [data-diagram]'));
const button = $<HTMLButtonElement>('#load');
const said = $('#load-said');
let timer = 0;

function label() {
  const servers = 2 ** diagram.step();
  said.textContent = servers === 1 ? '1 server running' : `${servers} servers running`;
  button.textContent = diagram.step() === diagram.count - 1 ? 'Back to one server' : 'Double the traffic';
}
function advance() {
  diagram.show(diagram.step() === diagram.count - 1 ? 0 : diagram.step() + 1);
  label();
}

button.addEventListener('click', () => {
  clearInterval(timer);
  advance();
});
label();

if (!calm) {
  new IntersectionObserver(
    (entries, observer) => {
      if (!entries.at(-1)!.isIntersecting) return;
      observer.disconnect();
      timer = window.setInterval(() => {
        advance();
        if (diagram.step() === 3) clearInterval(timer);
      }, 1300);
    },
    { threshold: 0.6 },
  ).observe($('#contact [data-diagram]'));
}
