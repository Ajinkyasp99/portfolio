/** Blocks the browser's own ways of saving a picture: the right-click menu and dragging it out. */
const isPicture = ({ target }: Event) => target instanceof Element && target.closest('img, picture, canvas') !== null;

for (const type of ['contextmenu', 'dragstart']) {
  document.addEventListener(type, (event) => {
    if (isPicture(event)) event.preventDefault();
  });
}
