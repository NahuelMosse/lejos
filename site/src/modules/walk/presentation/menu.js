const bar = document.querySelector('.top');
const button = bar.querySelector('.menu');
const nav = bar.querySelector('nav');
const links = [...nav.querySelectorAll('a')];

const isOpen = () => bar.hasAttribute('data-menu');
const isInside = (node) => nav.contains(node) || button.contains(node);

function show(open) {
  bar.toggleAttribute('data-menu', open);
  button.setAttribute('aria-expanded', open);
}

function toggle() {
  show(!isOpen());
  if (isOpen()) {
    links[0].focus();
  }
}

function close() {
  show(false);
  button.focus({ preventScroll: true });
}

/** Escape closes, and so does tabbing past either end; both give the focus back to the button. */
function onKey(event) {
  const end = event.shiftKey ? links[0] : links.at(-1);
  if (isOpen() && (event.key === 'Escape' || (event.key === 'Tab' && document.activeElement === end))) {
    event.preventDefault();
    close();
  }
}

function onPress(event) {
  if (!isOpen() || isInside(event.target)) {
    return;
  }
  const hadFocus = isInside(document.activeElement);
  show(false);
  if (hadFocus) {
    // The press moves the focus after this; give it back once it is done.
    setTimeout(() => button.focus({ preventScroll: true }));
  }
}

/** The sections menu of the header, for the screens where the links do not fit in a row. */
export function watchMenu() {
  button.onclick = toggle;
  nav.addEventListener('click', () => show(false));
  addEventListener('keydown', onKey);
  addEventListener('pointerdown', onPress);
  addEventListener('resize', () => {
    if (!button.offsetParent) {
      show(false);
    }
  });
}
