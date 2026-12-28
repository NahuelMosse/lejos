import { MONTHS } from '../domain/year.js';
import { ROOMS, arrivalDays, canAddNights, canAddPeople, canMoveMonth, stayDates, totalPrice } from '../domain/booking.js';
import { radioGroup } from './choices.js';
import { createDays } from './days-view.js';
import { roomChoices } from './rooms-view.js';
import { capital, datesText, money } from './words.js';

const $ = (id) => document.getElementById(id);
const monthTitle = (stay) => `${capital(MONTHS[stay.month].name)} ${arrivalDays(stay)[0].date.getFullYear()}`;

/** Wires every button of `[data-<name>]` to its step and returns `enable(can)`, which turns off the steps that lead nowhere. */
function stepper(name, choose) {
  const buttons = [...document.querySelectorAll(`[data-${name}]`)].map((button) => ({ button, step: Number(button.dataset[name]) }));
  buttons.forEach(({ button, step }) => { button.onclick = () => choose(step); });
  return (can) => buttons.forEach(({ button, step }) => { button.disabled = !can(step); });
}

function markSent(sent) {
  $('form').classList.toggle('sent', sent);
  $('note').textContent = sent ? 'Es una muestra: no se mandó nada.' : '';
}

/** The dates, the room, the nights and the people, with their total. Returns `{ show(stay), revealArrival(stay), keepNights(stay) }`. */
export function createBookingView(choose) {
  const markRoom = radioGroup($('bookRooms'), roomChoices, choose.room);
  const days = createDays($('days'), choose.arrival);
  const enableNights = stepper('n', choose.nights);
  const enablePeople = stepper('p', choose.people);
  const enableMonths = stepper('m', choose.monthStep);
  $('form').onsubmit = (event) => {
    event.preventDefault();
    markSent(true);
  };
  const show = (stay) => {
    const { arrival, departure } = stayDates(stay);
    markRoom(stay.room);
    days.show(stay);
    $('bookMonth').textContent = monthTitle(stay);
    enableMonths((step) => canMoveMonth(stay, step));
    $('oN').textContent = stay.nights;
    enableNights((step) => canAddNights(stay, step));
    $('lP').textContent = `Personas, hasta ${ROOMS[stay.room].guests}`;
    $('oP').textContent = stay.people;
    enablePeople((step) => canAddPeople(stay, step));
    $('sumWhen').textContent = datesText(arrival, departure);
    $('total').textContent = money(totalPrice(stay));
    markSent(false);
  };
  return { show, revealArrival: days.revealArrival, keepNights: days.keepNights };
}
