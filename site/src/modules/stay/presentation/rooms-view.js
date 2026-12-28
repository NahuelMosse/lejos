import { ROOMS, roomPrice } from '../domain/booking.js';
import { MONTHS } from '../domain/year.js';
import { radioGroup } from './choices.js';
import { ROOM_TEXT, money } from './words.js';

const $ = (id) => document.getElementById(id);
export const roomChoices = Object.entries(ROOMS).map(([value, { name }]) => ({ value, label: name }));

/** The three rooms: picture, text and price of the chosen one. Returns `show(stay)`. */
export function createRoomsView({ chooseRoom }) {
  const markRoom = radioGroup(document.querySelector('.faces'), roomChoices, chooseRoom);
  const pictures = [...document.querySelectorAll('.rooms img')];
  return (stay) => {
    markRoom(stay.room);
    pictures.forEach((picture) => picture.classList.toggle('on', picture.dataset.room === stay.room));
    $('roomDesc').textContent = ROOM_TEXT[stay.room];
    $('roomPrice').textContent = money(roomPrice(stay));
    $('roomWhen').textContent = `la noche, en ${MONTHS[stay.month].name}`;
  };
}
