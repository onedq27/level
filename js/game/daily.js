// დღიური ქვესტი: ერთჯერადი და ნაწილ-ნაწილ ჩაწერა.
import { DAY_BASE, DAY_RAISE, DAY_FINE } from './config.js';
import { active, findActive, share, whole, gain, countReps } from './state.js';
import { checkTitles } from './titles.js';
import { feedBoss } from './boss.js';

export function fineFor(min, done, n) {
  if (done >= min) return 0;
  return Math.ceil((DAY_FINE / n) * (min - done) / min);
}

// რამდენ ქულას მოიტანს (ან წაიღებს) ეს ჩანაწერი.
export function preview(s, id, amount) {
  var e = findActive(s, id);
  if (!e) return 0;
  var n = active(s).length;
  amount = whole(amount);
  if (amount < e.min) return -fineFor(e.min, amount, n);
  return share(DAY_BASE, n) + (amount > e.min ? share(DAY_RAISE, n) : 0);
}

// ერთჯერადი ჩაწერა: რიცხვი იკეტება დღის ბოლომდე.
export function confirm(s, id, amount) {
  if (id in s.today) return 0;
  var e = findActive(s, id);
  if (!e) return 0;
  amount = whole(amount);
  var delta = gain(s, preview(s, id, amount));
  s.today[id] = amount;
  countReps(s, e.unit, amount);
  delta += feedBoss(s, id, amount);
  checkTitles(s);
  return delta;
}

// ნაწილ-ნაწილ ჩაწერა: რიცხვი გროვდება, ქულა მოდის მინიმუმის მიღწევისას.
export function logPart(s, id, amount) {
  var e = findActive(s, id);
  amount = whole(amount);
  if (!e || !e.parts || !amount) return 0;
  var n = active(s).length;
  var prev = s.today[id] || 0, next = prev + amount, delta = 0;
  if (prev < e.min && next >= e.min) delta += share(DAY_BASE, n);
  if (prev <= e.min && next > e.min) delta += share(DAY_RAISE, n);
  s.today[id] = next;
  s.todayParts[id] = true;
  countReps(s, e.unit, amount);
  delta = gain(s, delta) + feedBoss(s, id, amount);
  checkTitles(s);
  return delta;
}
