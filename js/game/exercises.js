// ახალი მდგომარეობა, ძველი მონაცემების განახლება, ვარჯიშების დამატება/წაშლა.
import { SUGGESTIONS } from './config.js';
import { addDays } from './dates.js';
import { level, hasConfirmed } from './state.js';
import { checkTitles } from './titles.js';
import { ensureBoss } from './boss.js';

export function newState(today, exercises) {
  var s = { v: 2, day: today, xp: 0, streak: 0, missStreak: 0, exercises: [], history: [], nextId: 1 };
  migrate(s);
  exercises.forEach(function (e) { addExercise(s, e.name, e.unit, e.min, true, e.parts); });
  ensureBoss(s);
  return s;
}

// ძველი ვერსიის შენახულ მონაცემებს ახალ ველებს უმატებს.
export function migrate(s) {
  function def(k, v) { if (s[k] === undefined || s[k] === null && k !== 'notice') s[k] = v; }
  def('today', {}); def('todayParts', {}); def('dayDelta', 0); def('dayExtras', []);
  def('offered', []); def('news', []);
  def('stats', { reps: 0, bestStreak: s.streak || 0, boss: 0, hidden: 0 });
  def('titles', ['start']); def('title', 'start');
  def('rank', 0); def('bossCount', 0);
  if (s.boss === undefined) s.boss = null;
  if (s.hidden === undefined) s.hidden = null;
  if (s.exam === undefined) s.exam = null;
  if (s.notice === undefined) s.notice = null;
  s.v = 2;
  ensureBoss(s);
  checkTitles(s, true);
  return s;
}

// ახალი ვარჯიში: თუ დღეს უკვე რამე ჩაწერილია, ძალაში ხვალიდან შედის.
export function addExercise(s, name, unit, min, fromToday, parts) {
  var start = (fromToday || !hasConfirmed(s)) ? s.day : addDays(s.day, 1);
  var e = {
    id: 'e' + (s.nextId++), name: String(name).trim(),
    unit: unit === 'sec' ? 'sec' : 'reps',
    min: Math.max(1, Math.floor(min) || 1), start: start, parts: !!parts
  };
  s.exercises.push(e);
  ensureBoss(s);
  return e;
}

export function removeExercise(s, id) {
  s.exercises = s.exercises.filter(function (e) { return e.id !== id; });
  delete s.today[id];
  delete s.todayParts[id];
  ensureBoss(s);
}

// ნაწილ-ნაწილ რეჟიმის ჩართვა/გამორთვა; დღეს დაწყებულ ვარჯიშზე არ იცვლება.
export function setParts(s, id, on) {
  var e = s.exercises.filter(function (x) { return x.id === id; })[0];
  if (!e || id in s.today) return false;
  e.parts = !!on;
  return true;
}

export function pendingSuggestion(s) {
  var lv = level(s);
  for (var i = 0; i < SUGGESTIONS.length; i++) {
    var g = SUGGESTIONS[i];
    if (lv >= g.level && s.offered.indexOf(g.key) < 0) return g;
  }
  return null;
}

export function answerSuggestion(s, key, accept) {
  var g = SUGGESTIONS.filter(function (x) { return x.key === key; })[0];
  if (!g || s.offered.indexOf(key) >= 0) return;
  s.offered.push(key);
  if (accept) addExercise(s, g.name, g.unit, g.min);
}
