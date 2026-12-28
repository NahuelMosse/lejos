import { isDark, setAway } from './plate.js';
import { openingScroll, placeOf } from './places.js';
import { clamp, ease, screen } from './screen.js';

const PERSPECTIVE_NEAR = -330;

const setSeen = (element, opacity) => {
  element.style.opacity = opacity;
  element.style.visibility = opacity > 0 ? '' : 'hidden';
};

/** Scroll in which the word goes away, in screens, and when the words change with it. */
const RETREAT = { lasts: 0.55, introSpeed: 3, yearFrom: 0.42, yearSpeed: 2.6, bigUntil: 0.75 };
const retreat = (scroll) => clamp(scroll / (screen.height * RETREAT.lasts));
export const isWordNear = (scroll) => retreat(scroll) < RETREAT.bigUntil;

const intro = document.getElementById('intro');
const said = document.getElementById('said');
const controls = document.getElementById('controls');
const first = placeOf('inicio');

/** The first place: the word goes to the back and the year comes in its place. */
export function moveFirstPlace(scroll) {
  const gone = retreat(scroll);
  setAway(ease(gone));
  setSeen(intro, clamp(1 - gone * RETREAT.introSpeed));
  const year = clamp((gone - RETREAT.yearFrom) * RETREAT.yearSpeed) * Number(first.element.style.getPropertyValue('--say'));
  setSeen(said, year);
  setSeen(controls, year);
  said.style.setProperty('--fg', isDark() ? '#fff' : 'var(--ink)');
  first.element.classList.toggle('dark', isDark());
}

/** On a phone the four outings are wider than the screen and the scroll takes them past. */
const OUTINGS = { from: 0.14, until: 0.2, widths: 2.12 };
const outings = placeOf('afuera');
/** Live: the pictures' strips are hung after this module loads. */
const strips = document.getElementsByClassName('strip');
export function moveOutings(scroll) {
  const { width, height, phone } = screen;
  const gone = clamp((scroll - outings.start - height * OUTINGS.from) / (outings.end - outings.start - height * OUTINGS.until));
  const shift = phone ? gone * OUTINGS.widths * width : 0;
  for (const strip of strips) {
    strip.style.transform = shift ? `translateX(${-shift}px)` : '';
  }
}

/** The writing on the road, in px of depth: it comes from `far`, `apart` from one another, and passes under the camera. */
const ROAD = { first: 560, apart: 900, travel: 4000, far: 5200, fadeIn: 1500, fadeOut: 200, camera: 0.86, clear: 12, stretch: { phone: 4.2, desk: 3.4 } };
const road = placeOf('llegar');
const signs = [...document.querySelectorAll('#ground b')].map((element) => ({ element, height: 0 }));
export const measureRoad = () => signs.forEach((sign) => { sign.height = sign.element.offsetHeight; });
export function moveRoad(scroll) {
  const lead = openingScroll() / 2;
  const gone = (scroll - road.start + lead) / (road.end - road.start + lead);
  const camera = (screen.height - screen.horizon) * ROAD.camera;
  const stretch = screen.phone ? ROAD.stretch.phone : ROAD.stretch.desk;
  // Top of the last sign shown, the next one nearer than the one being placed.
  let nearer = Infinity;
  signs.forEach(({ element, height }, i) => {
    const depth = ROAD.first + i * ROAD.apart - gone * ROAD.travel;
    element.style.transform = `translateY(${camera - height}px) translateZ(${-depth}px) rotateX(90deg) scaleY(${stretch})`;
    let seen = clamp((depth - PERSPECTIVE_NEAR) / ROAD.fadeOut) * clamp((ROAD.far - depth) / ROAD.fadeIn);
    if (seen > 0) {
      const { top, bottom } = element.getBoundingClientRect();
      if (nearer - bottom < ROAD.clear) {
        seen = 0;
      } else {
        nearer = top;
      }
    }
    setSeen(element, seen);
  });
}

/** The guanaco of the questions turns to whoever points near it. */
export function watchGuanaco() {
  const guanaco = document.querySelector('.guan');
  addEventListener('pointermove', (event) => {
    const { left, width, top, bottom } = guanaco.getBoundingClientRect();
    if (bottom > 0 && top < innerHeight) {
      guanaco.classList.toggle('turn', event.clientX < left + width / 2);
    }
  }, { passive: true });
}
