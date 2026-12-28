import { calm, clamp, ease, screen } from './screen.js';

/** Scroll in which a place gives way to the next, in screens. */
const OPENING = 0.38;
/** The words of a place leave in the first part of its opening and the next ones come in the last. */
const WORDS = { gone: 0.3, come: 0.55, arrived: 0.35 };
const TAKES_OVER = 0.88;
const HALF_OPEN = 0.5;

/** `dwell` is the scroll a place stays still, `rests` where a link leaves you in it; both in screens. */
export const PLACES = [
  { id: 'inicio', dwell: 1.15, rests: 0, tone: 'ink' },
  { id: 'habitaciones', dwell: 0.5, rests: 0.06, tone: 'ink' },
  { id: 'mesa', dwell: 0.35, rests: 0.06, tone: 'ink' },
  { id: 'afuera', dwell: 0.45, phoneDwell: 1.3, rests: 0.06, tone: 'light' },
  { id: 'llegar', dwell: 1.1, rests: 0.05, tone: 'ink' },
  { id: 'reservar', dwell: 0.35, rests: 0.06, tone: 'ink' },
].map((place, i, all) => {
  const element = document.querySelector(`[data-place="${place.id}"]`);
  element.style.zIndex = all.length - i;
  return { ...place, element, sky: element.querySelector('.sky'), land: element.querySelector('.land'), start: 0, end: 0, opens: i < all.length - 1 };
});
const track = document.getElementById('track');

export const placeOf = (id) => PLACES.find((place) => place.id === id);
export const lastPlace = PLACES[PLACES.length - 1];
export const restOf = (place) => place.start + place.rests * screen.height;
export const openingScroll = () => OPENING * screen.height;

/** Puts the same picture in the sky and in the land of a place, so it parts along the horizon. */
export function hangPictures() {
  for (const { element, sky, land } of PLACES) {
    const pictures = element.querySelector('template.pics');
    if (pictures) {
      const above = document.createElement('div');
      above.className = 'frame';
      above.append(pictures.content.cloneNode(true));
      const below = above.cloneNode(true);
      below.setAttribute('aria-hidden', 'true');
      below.querySelectorAll('img').forEach((image) => { image.alt = ''; });
      sky.prepend(above);
      land.prepend(below);
      pictures.remove();
    }
  }
}

export function layPlaces() {
  let at = 0;
  for (const place of PLACES) {
    const dwell = (screen.phone && place.phoneDwell) || place.dwell;
    place.start = at;
    place.end = at + dwell * screen.height;
    at = place.end + openingScroll();
  }
  track.style.height = `${lastPlace.end + screen.height}px`;
}

const openingOf = (place, scroll) => (place.opens ? clamp((scroll - place.end) / openingScroll()) : 0);

function partHalves({ sky, land }, opening) {
  const part = calm.matches ? Number(opening > HALF_OPEN) : ease(opening);
  sky.style.transform = `translateY(${-part * screen.horizon}px)`;
  land.style.transform = `translateY(${part * (screen.height - screen.horizon + 1)}px)`;
}

/** Opens and closes the places for a scroll and returns the one that is being seen. */
export function openPlaces(scroll) {
  let seen = PLACES[0];
  let arriving = 1;
  for (const place of PLACES) {
    const opening = openingOf(place, scroll);
    const visible = arriving > 0 && opening < 1;
    place.element.classList.toggle('on', visible);
    if (visible) {
      partHalves(place, opening);
      const come = clamp((arriving - WORDS.come) / WORDS.arrived);
      place.element.style.setProperty('--say', Math.min(come, 1 - clamp(opening / WORDS.gone)));
    }
    if (visible && arriving >= TAKES_OVER) {
      seen = place;
    }
    arriving = opening;
  }
  return seen;
}

/** Decodes the pictures ahead of time, so the first opening does not wait for them. */
// kit-keep: a picture that fails to decode here is only decoded later, by the browser, when it is seen.
export const decodePictures = () => PLACES.forEach(({ element }) => element.querySelectorAll('img').forEach((image) => image.decode().catch(() => {})));
