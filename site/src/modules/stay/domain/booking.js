import { MONTHS } from './year.js';

export const ROOMS = {
  este: { name: 'Este', extra: 0, guests: 2 },
  oeste: { name: 'Oeste', extra: 20, guests: 2 },
  esquina: { name: 'Esquina', extra: 120, guests: 3 },
};

const NIGHTS = { min: 2, max: 7, usual: 3 };
const COUPLE = 2;
const ALONE_DISCOUNT = 70;
const THIRD_GUEST = 90;
const USUAL_ARRIVAL = 9;
/** With less than about ten days left, a visitor is more likely after the next month. */
const LATE_IN_MONTH = 20;
/** Days of the following month shown so a stay can start on the last night and still be seen whole. */
const NEXT_MONTH_DAYS = 8;

const within = (value, min, max) => Math.min(max, Math.max(min, value));
const isFirstMonth = (stay) => stay.month === stay.opens.getMonth();
const firstDay = (stay) => (isFirstMonth(stay) ? stay.opens.getDate() : 1);
const dateOf = (stay, day) => {
  const nextYear = stay.month < stay.opens.getMonth() ? 1 : 0;
  return new Date(stay.opens.getFullYear() + nextYear, stay.month, day);
};
const atUsualArrival = (stay) => ({ ...stay, day: Math.max(firstDay(stay), USUAL_ARRIVAL) });

/** A stay as the page opens. Bookings open tomorrow and close a year later. */
export function newStay(today) {
  const opens = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const skipped = opens.getDate() > LATE_IN_MONTH ? 1 : 0;
  const month = (opens.getMonth() + skipped) % MONTHS.length;
  return atUsualArrival({ opens, month, room: 'este', nights: NIGHTS.usual, people: COUPLE });
}

export const chooseMonth = (stay, month) => (month === stay.month ? stay : atUsualArrival({ ...stay, month }));
export const chooseArrival = (stay, day) => ({ ...stay, day });
export const chooseRoom = (stay, room) => ({ ...stay, room, people: Math.min(stay.people, ROOMS[room].guests) });

const besideMonth = (stay, step) => (stay.month + step + MONTHS.length) % MONTHS.length;
export const canMoveMonth = (stay, step) => (step < 0 ? !isFirstMonth(stay) : besideMonth(stay, step) !== stay.opens.getMonth());
export const moveMonth = (stay, step) => (canMoveMonth(stay, step) ? chooseMonth(stay, besideMonth(stay, step)) : stay);

export const addNights = (stay, step) => ({ ...stay, nights: within(stay.nights + step, NIGHTS.min, NIGHTS.max) });
export const canAddNights = (stay, step) => addNights(stay, step).nights !== stay.nights;
export const addPeople = (stay, step) => ({ ...stay, people: within(stay.people + step, 1, ROOMS[stay.room].guests) });
export const canAddPeople = (stay, step) => addPeople(stay, step).people !== stay.people;

/** Every arrival that can be chosen in the month of the stay, as `{ day, date, nextMonth }`; `day` counts on past the month's end. */
export function arrivalDays(stay) {
  const first = firstDay(stay);
  const monthEnd = dateOf(stay, 1);
  monthEnd.setMonth(monthEnd.getMonth() + 1, 0);
  const last = monthEnd.getDate();
  return Array.from({ length: last + NEXT_MONTH_DAYS - first + 1 }, (_, i) => {
    const day = first + i;
    return { day, date: dateOf(stay, day), nextMonth: day > last };
  });
}

export const stayDates = (stay) => ({ arrival: dateOf(stay, stay.day), departure: dateOf(stay, stay.day + stay.nights) });

const PEOPLE_EXTRA = { 1: -ALONE_DISCOUNT, 2: 0, 3: THIRD_GUEST };
/** A night in the room for two, in US dollars. */
export const roomPrice = (stay) => MONTHS[stay.month].price + ROOMS[stay.room].extra;
export const nightPrice = (stay) => roomPrice(stay) + PEOPLE_EXTRA[stay.people];
export const totalPrice = (stay) => nightPrice(stay) * stay.nights;
