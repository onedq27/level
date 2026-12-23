// ღილაკებზე დაჭერა და რიცხვების აკრეფა.
import { signed } from './format.js';
import { val } from './widgets.js';
import { shiftMonth } from './view-history.js';
import { render } from './render.js';
import { store, defaults, save, today, KEY } from './store.js';
import { app } from './dom.js';
import * as Game from '../game/index.js';

export function readNew() {
  var name = document.getElementById('new-name').value.trim();
  var min = parseInt(document.getElementById('new-min').value, 10);
  var unit = document.getElementById('new-unit').value;
  if (!name) { alert('ჩაწერე ვარჯიშის სახელი.'); return null; }
  if (!(min >= 1)) { alert('მინიმუმი უნდა იყოს 1 ან მეტი.'); return null; }
  return { name: name, unit: unit, min: min, parts: document.getElementById('new-parts').checked };
}

export function picked(d) { return val(d.key, +d.def); }

export const actions = {
  'setup-del': function (d) { store.setup.splice(+d.i, 1); },
  'setup-add': function () { var e = readNew(); if (e) store.setup.push(e); },
  'start': function () {
    if (!store.setup.length) return;
    store.state = Game.newState(today(), store.setup);
    store.tab = 'today';
  },
  'inc': function (d) { store.drafts[d.key] = picked(d) + 1; },
  'dec': function (d) { store.drafts[d.key] = Math.max(0, picked(d) - 1); },
  'confirm': function (d) {
    var v = picked(d);
    var delta = Game.preview(store.state, d.id, v);
    if (delta < 0 && !confirm('მინიმუმზე ნაკლებია. ჯარიმა: ' + signed(delta) + ' ქულა. ჩავწერო?')) return;
    Game.confirm(store.state, d.id, v);
    delete store.drafts[d.key];
  },
  'part': function (d) {
    Game.logPart(store.state, d.id, picked(d));
    delete store.drafts[d.key];
  },
  'quest': function (d) {
    Game.logQuest(store.state, d.kind, +d.i, picked(d));
    delete store.drafts[d.key];
  },
  'boss-start': function () {
    if (confirm(Game.BOSS_DAYS + ' დღე გექნება. ვადაში ვერ მორჩები: −' + Game.BOSS_FAIL + ' ქულა. დავიწყო?')) Game.startBoss(store.state);
  },
  'exam-start': function () { Game.startExam(store.state); },
  'news-ok': function () { store.state.news = []; },
  'title': function (d) { Game.setTitle(store.state, d.key); },
  'parts': function (d) {
    var e = store.state.exercises.filter(function (x) { return x.id === d.id; })[0];
    if (e && !Game.setParts(store.state, d.id, !e.parts)) alert('ეს ვარჯიში დღეს უკვე დაწყებულია. რეჟიმის შეცვლა ხვალ შეგიძლია.');
  },
  'cal-prev': function () { shiftMonth(-1); },
  'cal-next': function () { if (store.cal.month < store.state.day.slice(0, 7)) shiftMonth(1); },
  'cal-filter': function (d) { store.cal.filter = d.name || ''; },
  'cal-day': function (d) { store.cal.day = d.day; },
  'notice-ok': function () { store.state.notice = null; },
  'offer-yes': function (d) { Game.answerSuggestion(store.state, d.key, true); },
  'offer-no': function (d) { Game.answerSuggestion(store.state, d.key, false); },
  'add': function () {
    var e = readNew();
    if (!e) return;
    var added = Game.addExercise(store.state, e.name, e.unit, e.min, false, e.parts);
    if (added.start > store.state.day) alert('დაემატა. დღეს უკვე დაწყებული გაქვს, ამიტომ ხვალიდან გამოჩნდება.');
  },
  'del': function (d) {
    if (confirm('წავშალო ეს ვარჯიში? მისი მინიმუმი დაიკარგება.')) Game.removeExercise(store.state, d.id);
  },
  'reset': function () {
    if (!confirm('ლეველი, ისტორია და ვარჯიშები წაიშლება. დარწმუნებული ხარ?')) return;
    store.state = null;
    store.drafts = {};
    store.setup = defaults();
    store.tab = 'today';
    localStorage.removeItem(KEY);
  }
};

document.addEventListener('click', function (ev) {
  var t = ev.target.closest('[data-act],[data-tab]');
  if (!t) return;
  if (t.dataset.tab) { store.tab = t.dataset.tab; render(); app.scrollTop = 0; return; }
  var fn = actions[t.dataset.act];
  if (!fn) return;
  fn(t.dataset);
  if (store.state) save();
  render();
});

// რიცხვის ხელით აკრეფა
document.addEventListener('input', function (ev) {
  var t = ev.target;
  var v = Math.max(0, parseInt(t.value, 10) || 0);
  if (t.dataset.setup !== undefined) store.setup[+t.dataset.setup].min = Math.max(1, v);
  if (t.dataset.draft !== undefined) store.drafts[t.dataset.draft] = v;
});
document.addEventListener('change', function (ev) {
  if (ev.target.dataset.draft !== undefined) render();
});
