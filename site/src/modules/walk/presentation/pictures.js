const FOLDER = 'assets/img';
const NIGHT = 'noche';
const SEASONS = ['verano', 'otonio', 'invierno', 'primavera'];
/** Long enough for a weak phone signal; a picture that fails is asked for again the next time it is needed. */
const PATIENCE_MS = 45000;
const HOURS = ['day', 'evening', 'night'];

const platesOf = (season) => ({
  day: `${season}_dia`,
  evening: `${season}_tarde`,
  night: season === 'invierno' ? 'invierno_noche' : NIGHT,
});
/** `cut_*` is the house and its trees alone, which stand in front of the word. */
const withCut = (name) => [name, `cut_${name}`];

const loading = new Map();
const ready = new Map();

/** Decodes away from the main thread, so a picture never stops the scroll the first time it is drawn. */
async function fetchPicture(name) {
  const answer = await fetch(`${FOLDER}/${name}.webp`, { signal: AbortSignal.timeout(PATIENCE_MS) });
  ready.set(name, await createImageBitmap(await answer.blob()));
}
function load(name) {
  if (!loading.has(name)) {
    loading.set(name, fetchPicture(name).catch(() => loading.delete(name)));
  }
  return loading.get(name);
}

export const picture = (season, hour, cut = false) => {
  const name = platesOf(season)[hour];
  return ready.get(cut ? `cut_${name}` : name);
};
export const nightPicture = (cut = false) => ready.get(cut ? `cut_${NIGHT}` : NIGHT);
export const loadHour = (season, hour) => Promise.all(withCut(platesOf(season)[hour]).map(load));
export const loadEverySeason = () => SEASONS.forEach((season) => HOURS.forEach((hour) => loadHour(season, hour)));
