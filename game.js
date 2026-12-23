// თამაშის წესები — სუფთა ლოგიკა, ეკრანისგან დამოუკიდებელი.
(function (root) {
  'use strict';

  var XP_PER_LEVEL = 100;
  var DAY_BASE = 50;        // სრულად შესრულებული დღის ქულები (იყოფა ვარჯიშებზე)
  var DAY_RAISE = 20;       // დამატებით, თუ ყველა ვარჯიშში მინიმუმს გაზრდი
  var DAY_FINE = 30;        // მაქსიმალური ჯარიმა დღეში ნაკლულ შესრულებაზე
  var MAX_MISS_LEVELS = 5;  // გაცდენილ დღეზე მაქსიმუმ ამდენი ლეველი იკლებს
  var DECAY = 0.9;          // ზედიზედ მე-2 გაცდენიდან მინიმუმი 10%-ით იკლებს
  var HISTORY_LIMIT = 400;

  var SUGGESTIONS = [
    { key: 'plank', level: 5, name: 'პლანკი', unit: 'sec', min: 30 },
    { key: 'jacks', level: 10, name: 'გამოხტომები', unit: 'reps', min: 20 },
    { key: 'burpee', level: 15, name: 'ბერპი', unit: 'reps', min: 5 },
    { key: 'lunge', level: 20, name: 'გამოვარდნები', unit: 'reps', min: 10 }
  ];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function dayStr(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function addDays(str, n) {
    var p = str.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2] + n, 12);
    return dayStr(d);
  }

  function newState(today, exercises) {
    var s = {
      v: 1, day: today, xp: 0, streak: 0, missStreak: 0,
      exercises: [], today: {}, dayDelta: 0, history: [],
      offered: [], notice: null, nextId: 1
    };
    exercises.forEach(function (e) { addExercise(s, e.name, e.unit, e.min, true); });
    return s;
  }

  function level(s) { return Math.floor(s.xp / XP_PER_LEVEL) + 1; }
  function levelProgress(s) { return s.xp % XP_PER_LEVEL; }

  function active(s) {
    return s.exercises.filter(function (e) { return e.start <= s.day; });
  }

  function hasConfirmed(s) { return Object.keys(s.today).length > 0; }

  // ახალი ვარჯიში: თუ დღეს უკვე რამე ჩაწერილია, ძალაში ხვალიდან შედის.
  function addExercise(s, name, unit, min, fromToday) {
    var start = (fromToday || !hasConfirmed(s)) ? s.day : addDays(s.day, 1);
    var e = {
      id: 'e' + (s.nextId++), name: String(name).trim(),
      unit: unit === 'sec' ? 'sec' : 'reps',
      min: Math.max(1, Math.floor(min) || 1), start: start
    };
    s.exercises.push(e);
    return e;
  }

  function removeExercise(s, id) {
    s.exercises = s.exercises.filter(function (e) { return e.id !== id; });
    delete s.today[id];
  }

  function share(total, n) { return Math.round(total / n); }

  function fineFor(min, done, n) {
    if (done >= min) return 0;
    return Math.ceil((DAY_FINE / n) * (min - done) / min);
  }

  // რამდენ ქულას მოიტანს (ან წაიღებს) ეს ჩანაწერი.
  function preview(s, id, amount) {
    var act = active(s);
    var e = act.filter(function (x) { return x.id === id; })[0];
    if (!e) return 0;
    var n = act.length;
    amount = Math.max(0, Math.floor(amount) || 0);
    if (amount < e.min) return -fineFor(e.min, amount, n);
    return share(DAY_BASE, n) + (amount > e.min ? share(DAY_RAISE, n) : 0);
  }

  function applyXp(s, delta) {
    var before = s.xp;
    s.xp = Math.max(0, s.xp + delta);
    return s.xp - before;
  }

  function confirm(s, id, amount) {
    if (id in s.today) return 0;
    var e = active(s).filter(function (x) { return x.id === id; })[0];
    if (!e) return 0;
    amount = Math.max(0, Math.floor(amount) || 0);
    var delta = applyXp(s, preview(s, id, amount));
    s.today[id] = amount;
    s.dayDelta += delta;
    return delta;
  }

  function pushHistory(s, entry) {
    s.history.unshift(entry);
    if (s.history.length > HISTORY_LIMIT) s.history.length = HISTORY_LIMIT;
  }

  // დღის დახურვა: ჯარიმები, ახალი მინიმუმები, სერია.
  function settle(s) {
    var act = active(s);
    if (!act.length) return null;
    var n = act.length;
    var entry;

    if (!hasConfirmed(s)) {
      s.missStreak += 1;
      var lost = Math.min(s.missStreak, MAX_MISS_LEVELS);
      var d = applyXp(s, -lost * XP_PER_LEVEL);
      if (s.missStreak >= 2) {
        act.forEach(function (e) { e.min = Math.max(1, Math.floor(e.min * DECAY)); });
      }
      s.streak = 0;
      entry = { day: s.day, status: 'missed', delta: d, levels: lost };
    } else {
      var full = true;
      var items = [];
      act.forEach(function (e) {
        var done = (e.id in s.today) ? s.today[e.id] : null;
        if (done === null) {
          s.dayDelta += applyXp(s, -fineFor(e.min, 0, n));
          done = 0;
        }
        if (done < e.min) full = false;
        items.push({ name: e.name, unit: e.unit, min: e.min, done: done });
        if (done > e.min) e.min = done;
      });
      s.missStreak = 0;
      s.streak = full ? s.streak + 1 : 0;
      entry = { day: s.day, status: full ? 'done' : 'partial', delta: s.dayDelta, items: items };
    }
    pushHistory(s, entry);
    return entry;
  }

  // აპის გახსნისას: ყველა გასული დღის დახურვა დღევანდელამდე.
  function rollover(s, today) {
    if (today <= s.day) return;
    var levelBefore = level(s);
    var missed = 0, partial = 0, guard = 0;
    while (s.day < today && guard++ < 3660) {
      var entry = settle(s);
      if (entry && entry.status === 'missed') missed++;
      if (entry && entry.status === 'partial') partial++;
      s.today = {};
      s.dayDelta = 0;
      s.day = addDays(s.day, 1);
    }
    s.day = today;
    var lostLevels = levelBefore - level(s);
    s.notice = (missed || partial)
      ? { missed: missed, partial: partial, lostLevels: Math.max(0, lostLevels) }
      : null;
  }

  function pendingSuggestion(s) {
    var lv = level(s);
    for (var i = 0; i < SUGGESTIONS.length; i++) {
      var g = SUGGESTIONS[i];
      if (lv >= g.level && s.offered.indexOf(g.key) < 0) return g;
    }
    return null;
  }

  function answerSuggestion(s, key, accept) {
    var g = SUGGESTIONS.filter(function (x) { return x.key === key; })[0];
    if (!g || s.offered.indexOf(key) >= 0) return;
    s.offered.push(key);
    if (accept) addExercise(s, g.name, g.unit, g.min);
  }

  var Game = {
    XP_PER_LEVEL: XP_PER_LEVEL, dayStr: dayStr, addDays: addDays,
    newState: newState, level: level, levelProgress: levelProgress,
    active: active, hasConfirmed: hasConfirmed,
    addExercise: addExercise, removeExercise: removeExercise,
    preview: preview, confirm: confirm, settle: settle, rollover: rollover,
    pendingSuggestion: pendingSuggestion, answerSuggestion: answerSuggestion
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
  else root.Game = Game;
})(this);
