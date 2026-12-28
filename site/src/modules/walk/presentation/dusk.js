/** The colour the evening pictures are multiplied towards before the stars come out. */
const DUSK = '#141f33';
/** Steps of the darkening that are drawn apart; finer than the eye sees. */
const STEPS = 64;

const darkened = new WeakMap();

function paint(canvas, image, depth) {
  const pen = canvas.getContext('2d');
  pen.globalCompositeOperation = 'copy';
  pen.globalAlpha = 1;
  pen.drawImage(image, 0, 0);
  pen.globalCompositeOperation = 'multiply';
  pen.globalAlpha = depth;
  pen.fillStyle = DUSK;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  // A cut picture keeps its own outline.
  pen.globalCompositeOperation = 'destination-in';
  pen.globalAlpha = 1;
  pen.drawImage(image, 0, 0);
}

/** A picture darkened by `depth`, from 0 to 1; it is painted again only when the depth changes. */
export function atDusk(image, depth) {
  const step = Math.round(depth * STEPS);
  if (!step) {
    return image;
  }
  let kept = darkened.get(image);
  if (!kept) {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, { width: image.width, height: image.height });
    kept = { canvas, step: 0 };
    darkened.set(image, kept);
  }
  if (kept.step !== step) {
    kept.step = step;
    paint(kept.canvas, image, step / STEPS);
  }
  return kept.canvas;
}
