const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

function radioButton({ value, label, spoken }, choose) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('role', 'radio');
  button.textContent = label;
  button.dataset.v = value;
  if (spoken) {
    button.setAttribute('aria-label', spoken);
  }
  button.onclick = () => choose(value);
  return button;
}

/**
 * Fills `root` with a radio button per choice (`{ value, label, spoken }`) and returns `mark(value)`, which shows the chosen one.
 * The arrows move the choice and the focus, as in a native group.
 */
export function radioGroup(root, choices, choose) {
  const buttons = choices.map((choice) => radioButton(choice, choose));
  root.replaceChildren(...buttons);
  root.onkeydown = (event) => {
    const step = STEP[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const at = buttons.findIndex((button) => button.getAttribute('aria-checked') === 'true');
    const next = buttons[(at + step + buttons.length) % buttons.length];
    next.click();
    next.focus();
  };
  return (value) => {
    for (const button of buttons) {
      const chosen = button.dataset.v === String(value);
      button.setAttribute('aria-checked', chosen);
      button.tabIndex = chosen ? 0 : -1;
    }
  };
}
