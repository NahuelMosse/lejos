import { MONTHS } from '../domain/year.js';

const NBSP = '\u00a0';

export const ROOM_TEXT = {
  este: `Te despierta el sol. 28${NBSP}metros, cama grande y una ventana a lo ancho de la pared. Hay cuatro.`,
  oeste: `El sol se pone frente a la cama. 28${NBSP}metros y un banco largo para sentarse a verlo. Hay cuatro.`,
  esquina: `Dos ventanas, salamandra y bañera. 44${NBSP}metros, la más grande. Hay una sola.`,
};

const MIDNIGHT = 24;
const MINUTES = 60;

/** What the sky does, by hours from sunset: each line holds until its `until`. */
const SKY = [
  { until: -4, says: 'el sol está alto' },
  { until: -1, says: 'todavía hay sol' },
  { until: -0.12, says: 'baja el sol' },
  { until: 0.4, says: 'se pone el sol' },
  { until: 1.2, says: 'está oscureciendo' },
  { until: Infinity, says: 'ya es de noche' },
];
const HOUSE = [
  { until: 14.5, says: 'En el hotel se está almorzando.' },
  { until: 17, says: 'Los caballos están afuera.' },
  { until: 18.5, says: 'En el comedor hay mate y tortas fritas.' },
  { until: 20.5, says: 'La tina está caliente.' },
  { until: 23, says: 'En el hotel se está cenando.' },
  { until: Infinity, says: 'Apagamos las luces de afuera para ver las estrellas.' },
];
const lineAt = (table, value) => table.find((line) => value < line.until).says;

const hourAndMinutes = (hour) => {
  const minutes = Math.round(hour * MINUTES);
  return `${Math.floor(minutes / MINUTES)}:${String(minutes % MINUTES).padStart(2, '0')}`;
};
export const clock = (hour) => hourAndMinutes(hour).replace(':00', '');
export const money = (amount) => `US$ ${amount.toLocaleString('es-AR')}`;
export const sunsetText = (month) => `Se pone ${hourAndMinutes(month.sunset)}`;
const degrees = (value) => `${value < 0 ? '−' : ''}${Math.abs(value)}°`;
export const temperatures = (month) => `${degrees(month.max)} / ${degrees(month.min)}`;
export const capital = (word) => word[0].toUpperCase() + word.slice(1);

export function headline(month, hour) {
  if (hour === MIDNIGHT) {
    return `En ${month.name}, a medianoche hay más estrellas que luces`;
  }
  return `En ${month.name}, a${NBSP}las${NBSP}${clock(hour)} ${lineAt(SKY, hour - month.sunset)}`;
}
export const houseNow = (hour) => lineAt(HOUSE, hour);

const dayAndMonth = (date) => `${date.getDate()} de ${MONTHS[date.getMonth()].name}`;
export function datesText(arrival, departure) {
  const from = arrival.getMonth() === departure.getMonth() ? arrival.getDate() : dayAndMonth(arrival);
  return `Del ${from} al ${dayAndMonth(departure)}`;
}
