// მდგომარეობის წაკითხვა და ქულების ცვლილება — საბაზისო ფუნქციები.
import { XP_PER_LEVEL } from './config.js';

export function level(s) { return Math.floor(s.xp / XP_PER_LEVEL) + 1; }
export function levelProgress(s) { return s.xp % XP_PER_LEVEL; }

export function active(s) {
  return s.exercises.filter(function (e) { return e.start <= s.day; });
}

export function findActive(s, id) {
  return active(s).filter(function (x) { return x.id === id; })[0];
}

export function hasConfirmed(s) { return Object.keys(s.today).length > 0; }

export function dailyComplete(s) {
  var act = active(s);
  return act.length > 0 && act.every(function (e) { return (s.today[e.id] || 0) >= e.min && e.id in s.today; });
}

export function share(total, n) { return Math.round(total / n); }
export function whole(x) { return Math.max(0, Math.floor(x) || 0); }
export function nice(x) { return x < 20 ? Math.ceil(x) : Math.ceil(x / 5) * 5; }

export function applyXp(s, delta) {
  var before = s.xp;
  s.xp = Math.max(0, s.xp + delta);
  return s.xp - before;
}

export function gain(s, delta) {
  var d = applyXp(s, delta);
  s.dayDelta += d;
  return d;
}

export function countReps(s, unit, amount) { if (unit !== 'sec') s.stats.reps += amount; }
