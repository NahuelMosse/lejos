const PHONE = { width: 760, height: 480 };
const PORTRAIT_TABLET = 1100;
/** The horizon stands at the same share of the height in every place. */
const HORIZON = { phone: 0.56, desk: 0.66 };
/** A phone's address bar changes the height by less than this; that is not a new layout. */
const ADDRESS_BAR = 130;
const PERCENT = 100;

/** What the whole page measures itself against: width, height, horizon and whether it is laid out as a phone. */
export const screen = { width: 0, height: 0, horizon: 0, phone: false };

export function measureScreen() {
  const width = document.documentElement.clientWidth;
  const height = innerHeight;
  const phone = (width <= PHONE.width && height > PHONE.height) || (width <= PORTRAIT_TABLET && height > width);
  Object.assign(screen, { width, height, phone, horizon: height * (phone ? HORIZON.phone : HORIZON.desk) });
  document.documentElement.style.setProperty('--vh', `${height / PERCENT}px`);
}

export const onlyAddressBar = () =>
  screen.phone && document.documentElement.clientWidth === screen.width && Math.abs(innerHeight - screen.height) < ADDRESS_BAR;

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (from, to, part) => from + (to - from) * part;
const SMOOTH = 3;
export const ease = (part) => part * part * (SMOOTH - 2 * part);
/** How much of the way to go in `seconds` when something settles at `rate` per second. */
export const settle = (rate, seconds) => 1 - Math.exp(-seconds * rate);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
