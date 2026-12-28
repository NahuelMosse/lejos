/**
 * The wordmark: five letters standing on the horizon, thicker at the foot than at the tip, that the wind bends as it bends poplars.
 * A letter is a set of centre lines in px, with y growing upwards from the horizon: its height can change without its stroke changing.
 */
const STRAIGHT_ANGLE = 180;
const POINTS = { line: 16, short: 6, hook: 4, arc: 40, curve: 24 };
const along = (count, pointAt) => Array.from({ length: count + 1 }, (_, i) => pointAt(i / count));
const line = ([x1, y1], [x2, y2], count = POINTS.line) => along(count, (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
const arc = ([cx, cy], radius, from, to) =>
  along(POINTS.arc, (t) => {
    const angle = ((from + (to - from) * t) * Math.PI) / STRAIGHT_ANGLE;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
/** De Casteljau: the point of a curve is found by mixing its controls until one is left. */
function curve(...controls) {
  const mixAll = (points, t) =>
    points.length === 1 ? points[0] : mixAll(points.slice(1).map((p, i) => [0, 1].map((k) => points[i][k] + (p[k] - points[i][k]) * t)), t);
  return along(POINTS.curve, (t) => mixAll(controls, t));
}

/** Proportions of each letter: `width` in units of the word, the rest as shares of the height, the width or the stroke. */
const L = { width: 0.6 };
const E = { width: 0.64, middle: 0.54, middleReach: 0.88 };
const J = { width: 0.66, hook: 0.3 };
const O = { width: 0.74 };
const S = {
  width: 0.7, topTuck: 0.36, bowlUp: 0.745, bowlDown: 0.255, round: 0.56, pull: 0.28, waistPull: 0.252, waist: 0.505,
  enter: { side: 0.6, middle: 0.57 }, leave: { middle: 0.44, side: 0.41 },
};
const SAME_POINT = 0.01;
const withoutRepeats = (points) => points.filter(([x, y], i) => i === 0 || Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) > SAME_POINT);

/** How a stroke thins: its share of the width at the foot and what it loses by the tip. */
const THICKNESS = { foot: 1.08, lost: 0.42 };

const drawL =(w, h, s) => [line([s / 2, 0], [s / 2, h]), line([s / 2, s / 2], [w, s / 2], POINTS.short)];
function drawE(w, h, s) {
  // The height of the top arm whose upper edge ends level with the stem.
  const top = (h - (s / 2) * THICKNESS.foot) / (1 - ((s / 2) * THICKNESS.lost) / h);
  return [
    ...drawL(w, h, s),
    line([s / 2, h * E.middle], [w * E.middleReach, h * E.middle], POINTS.short),
    line([s / 2, top], [w, top], POINTS.short),
  ];
}
function drawJ(w, h, s) {
  const radius = (w - s) / 2;
  const turn = radius + s / 2;
  const right = w - s / 2;
  return [[...line([right, h], [right, turn]), ...arc([w / 2, turn], radius, 0, -STRAIGHT_ANGLE), ...line([s / 2, turn], [s / 2, h * J.hook], POINTS.hook)]];
}
function drawO(w, h, s) {
  const radius = (w - s) / 2;
  const turn = radius + s / 2;
  const right = w - s / 2;
  return [[
    ...line([s / 2, turn], [s / 2, h - turn]),
    ...arc([w / 2, h - turn], radius, STRAIGHT_ANGLE, 0),
    ...line([right, h - turn], [right, turn]),
    ...arc([w / 2, turn], radius, 0, -STRAIGHT_ANGLE),
  ]];
}
function drawS(w, h, s) {
  const [left, right, middle, foot, head] = [s / 2, w - s / 2, w / 2, s / 2, h - s * S.topTuck];
  const pull = (right - left) * S.pull;
  const waistPull = (right - left) * S.waistPull;
  const [up, down, waist] = [h * S.bowlUp, h * S.bowlDown, h * S.waist];
  const roundUp = up + (head - up) * S.round;
  const roundDown = down - (down - foot) * S.round;
  return [withoutRepeats([
    ...curve([right, up], [right, roundUp], [middle + pull, head], [middle, head]),
    ...curve([middle, head], [middle - pull, head], [left, roundUp], [left, up]),
    ...curve([left, up], [left, h * S.enter.side], [middle - waistPull, h * S.enter.middle], [middle, waist]),
    ...curve([middle, waist], [middle + waistPull, h * S.leave.middle], [right, h * S.leave.side], [right, down]),
    ...curve([right, down], [right, roundDown], [middle + pull, foot], [middle, foot]),
    ...curve([middle, foot], [middle - pull, foot], [left, roundDown], [left, down]),
  ])];
}

const WORD = [
  { ...L, draw: drawL }, { ...E, draw: drawE }, { ...J, draw: drawJ }, { ...O, draw: drawO, closed: true }, { ...S, draw: drawS },
];
const GAP = 0.085;
const UNITS = WORD.reduce((sum, letter) => sum + letter.width, 0) + GAP * (WORD.length - 1);

const BREEZE = 6;
const LEAN = { perKmh: 0.0092, most: 0.34 };
/** How far the tip of a letter leans, as a share of its height, for a wind in km/h. */
export const lean = (kmh) => Math.min(LEAN.most, Math.max(0, (kmh - BREEZE) * LEAN.perKmh));

/** The outlines of a centre line drawn with a stroke that thins towards the tip. */
function outlines(points, stroke, height, closed) {
  const count = points.length;
  const beside = (i) => (closed ? points[(i + count) % count] : points[Math.min(count - 1, Math.max(0, i))]);
  const sides = points.map(([x, y], i) => {
    const [before, after] = [beside(i - 1), beside(i + 1)];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const share = Math.min(1, Math.max(0, y / height));
    const half = ((stroke / 2) * (THICKNESS.foot - THICKNESS.lost * share)) / (Math.hypot(dx, dy) || 1);
    return { left: [x - dy * half, y + dx * half], right: [x + dy * half, y - dx * half] };
  });
  const left = sides.map((side) => side.left);
  const right = sides.map((side) => side.right).reverse();
  return closed ? [left, right] : [[...left, ...right]];
}

const SWAY = { slow: { size: 0.1, speed: 1.25, lag: 0.75 }, quick: { size: 0.05, speed: 2.9, lag: 1.3 } };
const swayOf = ({ size, speed, lag }, time, index) => size * Math.sin(time * speed - index * lag);
const BEND = { power: 1.75, drop: 0.22 };

function addPolygon(path, points) {
  points.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
  path.closePath();
}

/**
 * The word as a Path2D. `width` is the room it has with its lean, `height` the height of its letters and `base` the y of the horizon.
 * `wind` is the lean of the tips; `time`, in seconds, makes each letter sway on its own; `stroke` is a share of the letters' unit.
 */
export function wordPath({ x, base, width, height, wind, time, stroke }) {
  const reach = wind * height;
  const unit = (width - reach) / UNITS;
  const path = new Path2D();
  let at = x;
  WORD.forEach((letter, index) => {
    const start = at;
    const push = reach * (1 + swayOf(SWAY.slow, time, index) + swayOf(SWAY.quick, time, index));
    const bend = ([px, py]) => {
      const share = Math.max(0, py / height);
      return [start + px + push * share ** BEND.power, base - py + (push * push * BEND.drop * share * share) / height];
    };
    for (const points of letter.draw(letter.width * unit, height, unit * stroke)) {
      outlines(points, unit * stroke, height, letter.closed).forEach((outline) => addPolygon(path, outline.map(bend)));
    }
    at += (letter.width + GAP) * unit;
  });
  return path;
}
