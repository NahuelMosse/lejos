import { addNights, addPeople, chooseArrival, chooseMonth, chooseRoom, moveMonth, newStay } from './modules/stay/domain/booking.js';
import { MONTHS } from './modules/stay/domain/year.js';
import { createBookingView } from './modules/stay/presentation/booking-view.js';
import { createRoomsView } from './modules/stay/presentation/rooms-view.js';
import { createYearView } from './modules/stay/presentation/year-view.js';
import { watchMenu } from './modules/walk/presentation/menu.js';
import { measureRoad, moveFirstPlace, moveOutings, moveRoad, watchGuanaco } from './modules/walk/presentation/moments.js';
import { loadEverySeason, loadHour } from './modules/walk/presentation/pictures.js';
import { PLACES, decodePictures, hangPictures, lastPlace, layPlaces, openPlaces, placeOf, restOf } from './modules/walk/presentation/places.js';
import { aimScene, hoursToSunset, isDark, paintFarewell, paintPlate, stepScene, windLean } from './modules/walk/presentation/plate.js';
import { measureScreen, onlyAddressBar } from './modules/walk/presentation/screen.js';
import { dressTopBar, paintMark } from './modules/walk/presentation/top-bar.js';

const QUARTERS = 4;
const BEFORE_SUNSET = 0.25;
const LEAN_STEP = 0.002;
const LEAN_DIGITS = 3;
const MILLISECONDS = 1000;
const LONGEST_FRAME = 0.05;
const LOW_SUN = 1.5;
const SUN = { night: '#c9d4e6', low: '#ff9d4d', high: '#ffd36b' };
const style = document.documentElement.style;
const canvas = (id) => document.getElementById(id);

const opening = newStay(new Date());
const state = { stay: opening, hour: Math.round(MONTHS[opening.month].sunset * QUARTERS) / QUARTERS - BEFORE_SUNSET };

hangPictures();
const change = (next) => {
  Object.assign(state, next);
  render();
};
const changeStay = (rule) => (choice) => change({ stay: rule(state.stay, choice) });
const changeNights = (rule) => (choice) => {
  change({ stay: rule(state.stay, choice) });
  requestAnimationFrame(() => showBooking.keepNights(state.stay));
};
const showYear = createYearView({ chooseMonth: changeStay(chooseMonth), chooseHour: (hour) => change({ hour }) });
const showRooms = createRoomsView({ chooseRoom: changeStay(chooseRoom) });
const showBooking = createBookingView({
  room: changeStay(chooseRoom),
  arrival: changeNights(chooseArrival),
  nights: changeNights(addNights),
  people: changeStay(addPeople),
  monthStep: changeStay(moveMonth),
});
function render() {
  aimScene(MONTHS[state.stay.month], state.hour);
  showYear(state.stay.month, state.hour);
  showRooms(state.stay);
  showBooking.show(state.stay);
}

function sunColor() {
  if (isDark()) {
    return SUN.night;
  }
  return hoursToSunset() < LOW_SUN ? SUN.low : SUN.high;
}
function walk(scroll) {
  const place = openPlaces(scroll);
  moveFirstPlace(scroll);
  moveOutings(scroll);
  moveRoad(scroll);
  dressTopBar(scroll, place);
  style.setProperty('--sun', sunColor());
}

let leanShown = null;
function leanMark() {
  const lean = windLean();
  if (leanShown === null || Math.abs(leanShown - lean) > LEAN_STEP) {
    leanShown = lean;
    style.setProperty('--lean', lean.toFixed(LEAN_DIGITS));
    paintMark();
  }
}
let last = 0;
function frame(now) {
  const time = now / MILLISECONDS;
  stepScene(Math.min(LONGEST_FRAME, time - last));
  last = time;
  walk(scrollY);
  if (placeOf('inicio').element.classList.contains('on')) {
    paintPlate(canvas('skyCanvas'), canvas('landCanvas'), time);
  }
  if (scrollY > lastPlace.end) {
    paintFarewell(canvas('footCanvas'), time);
  }
  leanMark();
  requestAnimationFrame(frame);
}

function goTo(id) {
  const place = placeOf(id);
  scrollTo({ top: restOf(place), behavior: 'instant' });
  walk(scrollY);
  place.element.tabIndex = -1;
  place.element.focus({ preventScroll: true });
  if (place === lastPlace) {
    showBooking.revealArrival(state.stay);
  }
}
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link) {
    event.preventDefault();
    history.replaceState(null, '', link.hash);
    goTo(link.hash.slice(1));
  }
});

function lay() {
  const part = lastPlace.end ? scrollY / lastPlace.end : 0;
  measureScreen();
  layPlaces();
  measureRoad();
  if (part > 0 && part < 1) {
    scrollTo({ top: part * lastPlace.end, behavior: 'instant' });
  }
}
addEventListener('resize', () => {
  if (!onlyAddressBar()) {
    lay();
  }
});

lay();
render();
watchGuanaco();
watchMenu();
document.fonts.ready.then(measureRoad);
if (placeOf(location.hash.slice(1))) {
  goTo(location.hash.slice(1));
}
const { season } = MONTHS[state.stay.month];
Promise.all(['day', 'evening'].map((hour) => loadHour(season, hour))).then(() => {
  loadEverySeason();
  decodePictures();
});
requestAnimationFrame(frame);
/** For the browser tests. */
window.lejos = { PLACES, goTo, rest: restOf };
