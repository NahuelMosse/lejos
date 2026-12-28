import { atDusk } from './dusk.js';
import { lean, wordPath } from './letters.js';
import { nightPicture, picture } from './pictures.js';
import { calm, clamp, ease, mix, screen, settle } from './screen.js';

/** Every plate has the same frame: the horizon at `horizon`, the house at `house`, and `cut` is where the house stands. */
const PLATE = { width: 1536, height: 1024, horizon: 722, house: 1018, cut: { x: 768, y: 597, width: 522, height: 139 } };
const PHONE_PLATE = { height: 0.8, house: 0.6 };
const DESK_SHIFT = 0.55;
const MAX_DENSITY = 2;

/** Hours around sunset in which the light changes. */
const EVENING = { from: 2.2, lasts: 2 };
/** `dusk` is the share of the night fade that darkens the evening sky; the stars come in the rest of it. */
const NIGHT = { from: 0.25, lasts: 1.3, dusk: 0.7 };
/** From this darkening on, white reads better than ink on the sky. */
const DARK = 0.4;
const VISIBLE = 0.004;
const WORD_LIGHT = { day: { r: 250, g: 250, b: 245 }, evening: { r: 255, g: 236, b: 212 }, night: { r: 96, g: 110, b: 138 } };

/** The word near and far, as shares of the width; `room` is what is left free above it, in px. */
const NEAR = {
  phone: { x: 0.045, width: 0.93, height: 0.7, room: 118 },
  desk: { x: 0.042, width: 0.93, height: 0.27, room: 96 },
};
const FAR = { phone: { x: 0.05, width: 0.16, height: 0.062 }, desk: { x: 0.2, width: 0.13, height: 0.045 } };
const STROKE = { phoneNear: 0.29, phoneFar: 0.25, desk: 0.215 };
const PHONE_LEAN = 0.72;

const SHADE = { near: 0.62, far: 0.86, phone: 1, middleNear: 0.22, middleFar: 0.66, middleDesk: 0.42, middlePhone: 0.35 };
const FOOT = { stroke: 0.25, light: 'rgb(255 244 220)', glow: 'rgb(255 214 140 / .10)', glowWidth: 0.62, glowHeight: 5, fadeFrom: 0.7 };

const RATE = { hour: 7, wind: 3.2 };
const SEASON_SECONDS = 0.55;

/** What is being shown, on its way to what was chosen. `away` is how far the word has gone, from 0 to 1. */
const view = { month: null, chosenHour: 0, hour: 0, sunset: 0, wind: 0, season: null, before: null, turn: 1, away: 0 };

const lateness = (from, lasts) => clamp((view.hour - view.sunset + from) / lasts);
const eveningLight = () => ease(lateness(EVENING.from, EVENING.lasts));
const nightfall = () => lateness(-NIGHT.from, NIGHT.lasts);
const darkening = () => ease(clamp(nightfall() / NIGHT.dusk));
const starLight = () => ease(clamp((nightfall() - NIGHT.dusk) / (1 - NIGHT.dusk)));
export const isDark = () => darkening() > DARK;
export const hoursToSunset = () => view.sunset - view.hour;
export const windLean = () => view.wind;
export const setAway = (away) => { view.away = away; };

/** Aims the scene at a month and an hour; `stepScene` takes it there. */
export function aimScene(month, hour) {
  if (!view.month) {
    Object.assign(view, { hour, sunset: month.sunset, wind: lean(month.wind), season: month.season });
  }
  if (month.season !== view.season) {
    Object.assign(view, { before: view.season, season: month.season, turn: 0 });
  }
  Object.assign(view, { month, chosenHour: hour });
}

export function stepScene(seconds) {
  const near = calm.matches ? 1 : settle(RATE.hour, seconds);
  view.hour = mix(view.hour, view.chosenHour, near);
  view.sunset = mix(view.sunset, view.month.sunset, near);
  view.wind = mix(view.wind, lean(view.month.wind), calm.matches ? 1 : settle(RATE.wind, seconds));
  view.turn = calm.matches ? 1 : Math.min(1, view.turn + seconds / SEASON_SECONDS);
}

function plateBox() {
  const { width, height, horizon, phone } = screen;
  const toHorizon = (horizon + 2) / PLATE.horizon;
  const scale = phone
    ? Math.max((height * PHONE_PLATE.height) / PLATE.height, toHorizon)
    : Math.max(width / PLATE.width, toHorizon, (height - horizon + 2) / (PLATE.height - PLATE.horizon));
  const x = phone ? width * PHONE_PLATE.house - PLATE.house * scale : (width - PLATE.width * scale) * DESK_SHIFT;
  return { scale, x, y: horizon - PLATE.horizon * scale };
}

function clearCanvas(canvas, width, height, color) {
  const density = Math.min(devicePixelRatio || 1, MAX_DENSITY);
  const [w, h] = [Math.round(width * density), Math.round(height * density)];
  if (canvas.width !== w || canvas.height !== h) {
    Object.assign(canvas, { width: w, height: h });
  }
  const pen = canvas.getContext('2d');
  pen.setTransform(density, 0, 0, density, 0, 0);
  pen.globalAlpha = 1;
  pen.fillStyle = color;
  pen.fillRect(0, 0, width, height);
  return pen;
}

const drawWhole = (pen, image, box, top = 0) => pen.drawImage(image, box.x, box.y - top, PLATE.width * box.scale, PLATE.height * box.scale);
const drawHouse = (pen, image, { x, y, scale }) => {
  const { cut } = PLATE;
  pen.drawImage(image, x + cut.x * scale, y + cut.y * scale, cut.width * scale, cut.height * scale);
};

/** Lays the day, the evening and the night of a season one over the other, each with its share of the light. */
function eachLight(pen, cut, draw) {
  const season = (name, alpha) => {
    const lights = { day: 1, evening: eveningLight(), night: starLight() };
    const dusk = darkening();
    for (const [hour, share] of Object.entries(lights)) {
      const image = share > VISIBLE && picture(name, hour, cut);
      if (image) {
        pen.globalAlpha = share * alpha;
        draw(hour === 'night' ? image : atDusk(image, dusk));
      }
    }
  };
  if (view.turn < 1) {
    season(view.before, 1);
  }
  season(view.season, view.turn);
  pen.globalAlpha = 1;
}

function wordColor() {
  const channel = (name) => {
    const evening = mix(WORD_LIGHT.day[name], WORD_LIGHT.evening[name], eveningLight());
    return Math.round(mix(evening, WORD_LIGHT.night[name], darkening()));
  };
  return `rgb(${channel('r')} ${channel('g')} ${channel('b')})`;
}

/** Size falls with distance, so the retreat is even in depth and not in pixels. */
function wordBox(away) {
  const { width, horizon, phone } = screen;
  const near = NEAR[phone ? 'phone' : 'desk'];
  const far = FAR[phone ? 'phone' : 'desk'];
  const distance = near.width / far.width;
  const size = (1 / mix(1, distance, away) - 1 / distance) / (1 - 1 / distance);
  return {
    x: width * mix(far.x, near.x, size),
    width: width * mix(far.width, near.width, size),
    height: mix(width * far.height, Math.min(horizon - near.room, width * near.height), size),
  };
}
const wordStroke = () => (screen.phone ? mix(STROKE.phoneNear, STROKE.phoneFar, view.away) : STROKE.desk);

function shadeLand(pen, height, plateEnd) {
  const end = screen.phone ? Math.min(height, plateEnd) : height;
  const shade = pen.createLinearGradient(0, 0, 0, end);
  const bottom = screen.phone ? SHADE.phone : mix(SHADE.near, SHADE.far, view.away);
  shade.addColorStop(0, 'rgb(27 32 26 / 0)');
  shade.addColorStop(screen.phone ? SHADE.middlePhone : SHADE.middleDesk, `rgb(27 32 26 / ${mix(SHADE.middleNear, SHADE.middleFar, view.away)})`);
  shade.addColorStop(1, `rgb(27 32 26 / ${bottom})`);
  pen.fillStyle = shade;
  pen.fillRect(0, 0, screen.width, height);
}

/** The first place: the sky with the word behind the house, and the land in its own canvas, so both halves can part. */
export function paintPlate(skyCanvas, landCanvas, time) {
  const { width, height, horizon, phone } = screen;
  const box = plateBox();
  const sky = clearCanvas(skyCanvas, width, horizon, '#aebfca');
  eachLight(sky, false, (image) => drawWhole(sky, image, box));
  sky.fillStyle = wordColor();
  const wind = phone ? view.wind * PHONE_LEAN : view.wind;
  sky.fill(wordPath({ ...wordBox(view.away), base: horizon + 1, wind, time: calm.matches ? 0 : time, stroke: wordStroke() }));
  eachLight(sky, true, (image) => drawHouse(sky, image, box));

  const landHeight = height - horizon + 1;
  const land = clearCanvas(landCanvas, width, landHeight, '#1b201a');
  eachLight(land, false, (image) => drawWhole(land, image, box, horizon - 1));
  shadeLand(land, landHeight, box.y + PLATE.height * box.scale - horizon);
}

/** The farewell: the same house at night with the word lit far away. */
export function paintFarewell(canvas, time) {
  const { width, height, horizon, phone } = screen;
  const pen = clearCanvas(canvas, width, height, '#0b0e10');
  const image = nightPicture();
  if (!image) {
    return;
  }
  const box = plateBox();
  drawWhole(pen, image, box);
  const word = wordBox(1);
  pen.fillStyle = FOOT.light;
  pen.fill(wordPath({ ...word, base: horizon + 1, wind: view.wind, time: calm.matches ? 0 : time, stroke: FOOT.stroke }));
  pen.fillStyle = FOOT.glow;
  pen.beginPath();
  pen.ellipse(word.x + word.width / 2, horizon + FOOT.glowHeight, word.width * FOOT.glowWidth, FOOT.glowHeight, 0, 0, 2 * Math.PI);
  pen.fill();
  if (phone) {
    const fade = pen.createLinearGradient(0, height * FOOT.fadeFrom, 0, box.y + PLATE.height * box.scale);
    fade.addColorStop(0, 'rgb(11 14 16 / 0)');
    fade.addColorStop(1, 'rgb(11 14 16)');
    pen.fillStyle = fade;
    pen.fillRect(0, height * FOOT.fadeFrom, width, height);
  }
}
