import { wordPath } from './letters.js';
import { isWordNear } from './moments.js';
import { lastPlace, placeOf } from './places.js';
import { isDark, windLean } from './plate.js';
import { screen } from './screen.js';

const MARK = { width: 104, height: 44, base: 37, word: 100, letters: 28, stroke: 0.25, line: 2 };
const COLORS = { ink: '#17231f', light: '#ffffff' };
const MAX_DENSITY = 2;
/** The bar turns light when the farewell is this near to the top: a share of the screen plus px. */
const FAREWELL = { share: 0.1, extra: 40 };
const LEAVES_PLACES = 0.5;

const bar = document.querySelector('.top');
const mark = bar.querySelector('.mark canvas');
const links = [...bar.querySelectorAll('nav a')];
const farewell = document.querySelector('.foot');
const first = placeOf('inicio');

/** The small wordmark, leaning with the wind of the month. */
export function paintMark() {
  const density = Math.min(devicePixelRatio || 1, MAX_DENSITY);
  Object.assign(mark, { width: MARK.width * density, height: MARK.height * density });
  const pen = mark.getContext('2d');
  pen.scale(density, density);
  pen.fillStyle = COLORS[bar.dataset.tone];
  pen.fill(wordPath({ x: 0, base: MARK.base, width: MARK.word, height: MARK.letters, wind: windLean(), time: 0, stroke: MARK.stroke }));
  pen.fillRect(0, MARK.base, MARK.width, MARK.line);
}

function setTone(tone) {
  if (bar.dataset.tone !== tone) {
    bar.dataset.tone = tone;
    paintMark();
  }
}
function markLink(id) {
  for (const link of links) {
    if (link.hash === `#${id}`) {
      link.setAttribute('aria-current', 'true');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

/** Colour, background and current link of the bar for the place that is being seen. */
export function dressTopBar(scroll, place) {
  const past = scroll - lastPlace.end;
  const atFarewell = past > 0 && farewell.getBoundingClientRect().top < screen.height * FAREWELL.share + FAREWELL.extra;
  const atNight = place === first && isDark();
  setTone(atFarewell || atNight ? 'light' : place.tone);
  bar.toggleAttribute('data-solid', past > 2 && !atFarewell);
  bar.toggleAttribute('data-big', place === first && isWordNear(scroll));
  const current = past < screen.height * LEAVES_PLACES ? place.id : '';
  // On the booking screen the header button leads nowhere.
  bar.toggleAttribute('data-booking', current === lastPlace.id);
  markLink(current);
}
