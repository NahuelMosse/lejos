import { MONTHS } from '../domain/year.js';
import { radioGroup } from './choices.js';
import { clock, headline, houseNow, money, sunsetText, temperatures } from './words.js';

const $ = (id) => document.getElementById(id);
const SHORT_NAME = 3;
/** From this sunset on, its label reaches the «24 h» of a phone. */
const LATE_SUNSET = 20;
const monthChoices = MONTHS.map(({ name }, i) => ({ value: i, label: name.slice(0, SHORT_NAME), spoken: name }));

function showSunset(month) {
  $('sunset').style.setProperty('--h', month.sunset);
  $('sunset').textContent = sunsetText(month);
  $('sunset').parentElement.classList.toggle('late', month.sunset > LATE_SUNSET);
}

/** The month, the hour and what they change on the first place. Returns `show(month, hour)`. */
export function createYearView({ chooseMonth, chooseHour }) {
  const markMonth = radioGroup($('months'), monthChoices, chooseMonth);
  $('hour').oninput = (event) => chooseHour(Number(event.target.value));
  return (monthIndex, hour) => {
    const month = MONTHS[monthIndex];
    markMonth(monthIndex);
    $('hour').value = hour;
    $('hour').setAttribute('aria-valuetext', `${clock(hour)} horas`);
    $('saidBig').textContent = headline(month, hour);
    $('saidSmall').textContent = houseNow(hour);
    showSunset(month);
    $('dTemp').textContent = temperatures(month);
    $('dWind').textContent = `${month.wind} km/h`;
    $('dPrice').textContent = money(month.price);
  };
}
