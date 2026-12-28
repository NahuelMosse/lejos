import { arrivalDays } from '../domain/booking.js';
import { radioGroup } from './choices.js';

const SATURDAY = 6;
const WEEKEND = new Set([0, SATURDAY]);
/** Room kept beside the chosen nights when the strip scrolls: px before the arrival, days after the last night. */
const MARGIN = { before: 20, opening: 60, after: 0.6 };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const spokenDay = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });

function drawDay(button, { date, nextMonth }) {
  const number = document.createElement('span');
  number.textContent = date.getDate();
  button.replaceChildren(number, document.createElement('i'));
  button.classList.toggle('other', nextMonth);
  button.classList.toggle('weekend', WEEKEND.has(date.getDay()));
}

/** Where the strip has to scroll so the nights are seen, or its own place when they already are. */
function scrollFor(root, first, nights) {
  const left = first.offsetLeft - MARGIN.before;
  const right = first.offsetLeft + (nights + MARGIN.after) * first.offsetWidth;
  if (left < root.scrollLeft || right - left > root.clientWidth) {
    return left;
  }
  return Math.max(root.scrollLeft, right - root.clientWidth);
}

/** The strip of arrival days. */
export function createDays(root, chooseArrival) {
  let shownMonth = null;
  let markDay = null;
  const buttonOf = (stay) => root.querySelector(`[data-v="${stay.day}"]`);
  const scrolls = () => root.scrollWidth > root.clientWidth;

  const revealArrival = (stay) => {
    if (scrolls()) {
      root.scrollLeft = buttonOf(stay).offsetLeft - MARGIN.opening;
    }
  };
  const fill = (stay) => {
    const days = arrivalDays(stay);
    markDay = radioGroup(root, days.map(({ day, date }) => ({ value: day, label: '', spoken: spokenDay.format(date) })), chooseArrival);
    [...root.children].forEach((button, i) => drawDay(button, days[i]));
    requestAnimationFrame(() => revealArrival(stay));
  };
  const show = (stay) => {
    if (shownMonth !== stay.month) {
      shownMonth = stay.month;
      fill(stay);
    }
    markDay(stay.day);
    for (const button of root.children) {
      const day = Number(button.dataset.v);
      button.classList.toggle('in', day >= stay.day && day < stay.day + stay.nights);
    }
  };
  const keepNights = (stay) => {
    const left = scrolls() ? scrollFor(root, buttonOf(stay), stay.nights) : root.scrollLeft;
    if (left !== root.scrollLeft) {
      root.scrollTo({ left, behavior: calm.matches ? 'auto' : 'smooth' });
    }
  };
  return { show, revealArrival, keepNights };
}
