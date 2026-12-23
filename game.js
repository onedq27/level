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

  var BOSS_MULT = 10;       // ბოსი: ერთი ვარჯიში, მინიმუმი × 10
  var BOSS_DAYS = 7;        // დაწყებიდან ამდენი დღე გაქვს (დაწყების დღის ჩათვლით)
  var BOSS_REWARD = 60;
  var BOSS_FAIL = 20;       // დაწყებული და წაგებული ბრძოლის ჯარიმა
  var HIDDEN_CHANCE = 0.3;  // ფარული ქვესტის ალბათობა დღეში
  var HIDDEN_REWARD = 20;
  var HIDDEN_MULT = 1;      // ფარული ქვესტი: ერთი ვარჯიშის მთელი მინიმუმი კიდევ ერთხელ
  var EXAM_MULT = [1, 1.25, 1.5, 1.75, 2];  // გამოცდა: ყველა ვარჯიში × ამდენი, რანგის მიხედვით რთულდება
  var EXAM_REWARD = 50;

  var RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
  var RANK_LEVELS = [10, 20, 35, 50, 75];  // რომელ ლეველზე იხსნება შემდეგი რანგის გამოცდა

  var SUGGESTIONS = [
    { key: 'plank', level: 5, name: 'პლანკი', unit: 'sec', min: 30 },
    { key: 'jacks', level: 10, name: 'გამოხტომები', unit: 'reps', min: 20 },
    { key: 'burpee', level: 15, name: 'ბერპი', unit: 'reps', min: 5 },
    { key: 'lunge', level: 20, name: 'გამოვარდნები', unit: 'reps', min: 10 }
  ];

  var TITLES = [
    { key: 'start', name: 'დამწყები', desc: 'გზის დასაწყისი', test: function () { return true; } },
    { key: 's3', name: 'მტკიცე ნაბიჯი', desc: '3 სრული დღე ზედიზედ', test: function (s) { return s.stats.bestStreak >= 3; } },
    { key: 's7', name: 'რკინის ნება', desc: '7 სრული დღე ზედიზედ', test: function (s) { return s.stats.bestStreak >= 7; } },
    { key: 's30', name: 'შეუჩერებელი', desc: '30 სრული დღე ზედიზედ', test: function (s) { return s.stats.bestStreak >= 30; } },
    { key: 's100', name: 'ცოცხალი ლეგენდა', desc: '100 სრული დღე ზედიზედ', test: function (s) { return s.stats.bestStreak >= 100; } },
    { key: 'r1000', name: 'ათასიანი', desc: 'ჯამში 1 000 გამეორება', test: function (s) { return s.stats.reps >= 1000; } },
    { key: 'r10000', name: 'ათი ათასის პატრონი', desc: 'ჯამში 10 000 გამეორება', test: function (s) { return s.stats.reps >= 10000; } },
    { key: 'b1', name: 'ბოსის მომრევი', desc: 'დაამარცხე კვირის ბოსი', test: function (s) { return s.stats.boss >= 1; } },
    { key: 'b5', name: 'ბოსებზე მონადირე', desc: 'დაამარცხე 5 ბოსი', test: function (s) { return s.stats.boss >= 5; } },
    { key: 'h5', name: 'საიდუმლოს მაძიებელი', desc: 'შეასრულე 5 ფარული ქვესტი', test: function (s) { return s.stats.hidden >= 5; } },
    { key: 'k1', name: 'D რანგის მებრძოლი', desc: 'ჩააბარე D რანგის გამოცდა', test: function (s) { return s.rank >= 1; } },
    { key: 'k2', name: 'C რანგის მებრძოლი', desc: 'ჩააბარე C რანგის გამოცდა', test: function (s) { return s.rank >= 2; } },
    { key: 'k3', name: 'B რანგის მებრძოლი', desc: 'ჩააბარე B რანგის გამოცდა', test: function (s) { return s.rank >= 3; } },
    { key: 'k4', name: 'A რანგის მებრძოლი', desc: 'ჩააბარე A რანგის გამოცდა', test: function (s) { return s.rank >= 4; } },
    { key: 'k5', name: 'S რანგის მებრძოლი', desc: 'ჩააბარე S რანგის გამოცდა', test: function (s) { return s.rank >= 5; } }
  ];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function dayStr(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseDay(str) {
    var p = str.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2], 12);
  }

  function addDays(str, n) {
    var d = parseDay(str);
    d.setDate(d.getDate() + n);
    return dayStr(d);
  }

  // კვირის პირველი დღე (ორშაბათი)
  function weekStart(str) {
    return addDays(str, -((parseDay(str).getDay() + 6) % 7));
  }

  function newState(today, exercises) {
    var s = { v: 2, day: today, xp: 0, streak: 0, missStreak: 0, exercises: [], history: [], nextId: 1 };
    migrate(s);
    exercises.forEach(function (e) { addExercise(s, e.name, e.unit, e.min, true, e.parts); });
    ensureBoss(s);
    return s;
  }

  // ძველი ვერსიის შენახულ მონაცემებს ახალ ველებს უმატებს.
  function migrate(s) {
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

  function level(s) { return Math.floor(s.xp / XP_PER_LEVEL) + 1; }
  function levelProgress(s) { return s.xp % XP_PER_LEVEL; }

  function active(s) {
    return s.exercises.filter(function (e) { return e.start <= s.day; });
  }

  function findActive(s, id) {
    return active(s).filter(function (x) { return x.id === id; })[0];
  }

  function hasConfirmed(s) { return Object.keys(s.today).length > 0; }

  function dailyComplete(s) {
    var act = active(s);
    return act.length > 0 && act.every(function (e) { return (s.today[e.id] || 0) >= e.min && e.id in s.today; });
  }

  // ახალი ვარჯიში: თუ დღეს უკვე რამე ჩაწერილია, ძალაში ხვალიდან შედის.
  function addExercise(s, name, unit, min, fromToday, parts) {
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

  function removeExercise(s, id) {
    s.exercises = s.exercises.filter(function (e) { return e.id !== id; });
    delete s.today[id];
    delete s.todayParts[id];
    ensureBoss(s);
  }

  // ნაწილ-ნაწილ რეჟიმის ჩართვა/გამორთვა; დღეს დაწყებულ ვარჯიშზე არ იცვლება.
  function setParts(s, id, on) {
    var e = s.exercises.filter(function (x) { return x.id === id; })[0];
    if (!e || id in s.today) return false;
    e.parts = !!on;
    return true;
  }

  function share(total, n) { return Math.round(total / n); }
  function whole(x) { return Math.max(0, Math.floor(x) || 0); }
  function nice(x) { return x < 20 ? Math.ceil(x) : Math.ceil(x / 5) * 5; }

  function fineFor(min, done, n) {
    if (done >= min) return 0;
    return Math.ceil((DAY_FINE / n) * (min - done) / min);
  }

  // რამდენ ქულას მოიტანს (ან წაიღებს) ეს ჩანაწერი.
  function preview(s, id, amount) {
    var e = findActive(s, id);
    if (!e) return 0;
    var n = active(s).length;
    amount = whole(amount);
    if (amount < e.min) return -fineFor(e.min, amount, n);
    return share(DAY_BASE, n) + (amount > e.min ? share(DAY_RAISE, n) : 0);
  }

  function applyXp(s, delta) {
    var before = s.xp;
    s.xp = Math.max(0, s.xp + delta);
    return s.xp - before;
  }

  function gain(s, delta) {
    var d = applyXp(s, delta);
    s.dayDelta += d;
    return d;
  }

  function countReps(s, unit, amount) { if (unit !== 'sec') s.stats.reps += amount; }

  // ერთჯერადი ჩაწერა: რიცხვი იკეტება დღის ბოლომდე.
  function confirm(s, id, amount) {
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
  function logPart(s, id, amount) {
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

  // ---------- ბოსი, ფარული ქვესტი, რანგის გამოცდა ----------

  // ბოსის ციკლი: მზადაა → დაწყებული (7 დღე) → მოგებული/წაგებული → ვადის შემდეგ ახალი.
  function ensureBoss(s) {
    var b = s.boss;
    if (b && b.exId === undefined) b = s.boss = null;        // ძველი ფორმატი
    if (b && b.status === 'active') return;
    if (b && b.status !== 'ready') {
      if (s.day <= b.until) return;                           // მოგებული ბოსი ვადის ბოლომდე ჩანს
      s.bossCount++;                                          // შემდეგი ბოსი სხვა ვარჯიშზეა
      s.boss = null;
    }
    var act = active(s);
    if (!act.length) return;
    // დაუწყებელი ბოსი ყოველთვის ახლანდელ ვარჯიშებსა და მინიმუმებს მიჰყვება
    var e = act[s.bossCount % act.length];
    s.boss = {
      status: 'ready', exId: e.id, day: null, until: null,
      items: [{ name: e.name, unit: e.unit, target: nice(e.min * BOSS_MULT), done: 0 }]
    };
  }

  function startBoss(s) {
    var b = s.boss;
    if (!b || b.status !== 'ready') return false;
    b.status = 'active';
    b.day = s.day;
    b.until = addDays(s.day, BOSS_DAYS - 1);
    if (s.today[b.exId]) addBoss(s, s.today[b.exId]);         // დღეს უკვე გაკეთებულიც ეთვლება
    return true;
  }

  // ბოსის მთვლელის გაზრდა; ამ ვარჯიშის ყოველი დღიური ჩანაწერიც აქ მოდის.
  function addBoss(s, amount) {
    var b = s.boss;
    if (!b || b.status !== 'active') return 0;
    var item = b.items[0];
    item.done += amount;
    if (item.done < item.target) return 0;
    b.status = 'won';
    s.stats.boss++;
    s.dayExtras.push('კვირის ბოსი დამარცხდა');
    s.news.push({ kind: 'good', text: 'კვირის ბოსი დამარცხდა: +' + BOSS_REWARD + ' ქულა' });
    return gain(s, BOSS_REWARD);
  }

  function feedBoss(s, id, amount) {
    return (s.boss && s.boss.exId === id) ? addBoss(s, amount) : 0;
  }

  function bossDaysLeft(s) {
    var b = s.boss;
    if (!b || !b.until) return 0;
    return Math.max(0, Math.round((parseDay(b.until) - parseDay(s.day)) / 864e5) + 1);
  }

  function rollHidden(s, rng) {
    var act = active(s);
    s.hidden = null;
    if (!act.length || rng() >= HIDDEN_CHANCE) return;
    var e = act[Math.floor(rng() * act.length) % act.length];
    s.hidden = {
      day: s.day, status: 'active',
      items: [{ name: e.name, unit: e.unit, target: Math.max(1, Math.ceil(e.min * HIDDEN_MULT)), done: 0 }]
    };
  }

  function nextRankLevel(s) { return s.rank < RANK_LEVELS.length ? RANK_LEVELS[s.rank] : null; }

  function examMult(s) { return EXAM_MULT[Math.min(s.rank, EXAM_MULT.length - 1)]; }

  function canExam(s) {
    var need = nextRankLevel(s);
    return need !== null && level(s) >= need && !s.exam && active(s).length > 0;
  }

  function startExam(s) {
    if (!canExam(s)) return false;
    s.exam = {
      day: s.day, status: 'active',
      items: active(s).map(function (e) {
        return { name: e.name, unit: e.unit, target: Math.max(1, Math.ceil(e.min * examMult(s))), done: 0 };
      })
    };
    return true;
  }

  // kind: 'boss' | 'hidden' | 'exam'
  function logQuest(s, kind, index, amount) {
    var q = s[kind];
    amount = whole(amount);
    if (kind === 'boss') {
      if (!q || q.status !== 'active' || !amount) return 0;
      countReps(s, q.items[0].unit, amount);
      var won = addBoss(s, amount);
      checkTitles(s);
      return won;
    }
    if (!q || q.status !== 'active' || q.day !== s.day || !q.items[index] || !amount) return 0;
    var item = q.items[index];
    item.done += amount;
    countReps(s, item.unit, amount);
    var delta = 0;
    if (q.items.every(function (i) { return i.done >= i.target; })) {
      q.status = 'won';
      if (kind === 'hidden') {
        delta = gain(s, HIDDEN_REWARD);
        s.stats.hidden++;
        s.dayExtras.push('ფარული ქვესტი შესრულდა');
      } else {
        s.rank++;
        delta = gain(s, EXAM_REWARD);
        s.dayExtras.push('რანგის გამოცდა ჩაბარდა: ' + RANKS[s.rank]);
        s.news.push({ kind: 'good', text: 'რანგი გაიზარდა: ' + RANKS[s.rank] });
      }
    }
    checkTitles(s);
    return delta;
  }

  // ---------- ტიტულები ----------

  function checkTitles(s, silent) {
    TITLES.forEach(function (t) {
      if (s.titles.indexOf(t.key) >= 0 || !t.test(s)) return;
      s.titles.push(t.key);
      if (!silent) s.news.push({ kind: 'good', text: 'ახალი ტიტული: ' + t.name });
    });
  }

  function setTitle(s, key) {
    if (s.titles.indexOf(key) >= 0) s.title = key;
  }

  function titleName(s) {
    var t = TITLES.filter(function (x) { return x.key === s.title; })[0];
    return t ? t.name : '';
  }

  // ---------- დღის დახურვა ----------

  function pushHistory(s, entry) {
    s.history.unshift(entry);
    if (s.history.length > HISTORY_LIMIT) s.history.length = HISTORY_LIMIT;
  }

  // ჯარიმები, ახალი მინიმუმები, სერია, დაუმთავრებელი ბოსი და გამოცდა.
  function settle(s) {
    var act = active(s);
    if (!act.length) return null;
    var n = act.length;
    var entry;

    if (s.boss && s.boss.status === 'active' && s.day >= s.boss.until) {
      s.boss.status = 'failed';
      gain(s, -BOSS_FAIL);
      s.dayExtras.push('კვირის ბოსთან წაგება');
      s.news.push({ kind: 'bad', text: 'კვირის ბოსი ვადაში ვერ დამარცხდა: −' + BOSS_FAIL + ' ქულა' });
    }
    if (s.exam && s.exam.status === 'active') {
      s.dayExtras.push('რანგის გამოცდა ვერ ჩაბარდა');
      s.news.push({ kind: 'bad', text: 'რანგის გამოცდა ვერ ჩაბარდა. შეგიძლია თავიდან სცადო.' });
    }

    if (!hasConfirmed(s)) {
      s.missStreak += 1;
      var lost = Math.min(s.missStreak, MAX_MISS_LEVELS);
      var d = applyXp(s, -lost * XP_PER_LEVEL);
      if (s.missStreak >= 2) {
        act.forEach(function (e) { e.min = Math.max(1, Math.floor(e.min * DECAY)); });
      }
      s.streak = 0;
      entry = { day: s.day, status: 'missed', delta: d + s.dayDelta, levels: lost };
    } else {
      var full = true;
      var items = [];
      act.forEach(function (e) {
        var done = (e.id in s.today) ? s.today[e.id] : null;
        if (done === null) {
          gain(s, -fineFor(e.min, 0, n));
          done = 0;
        } else if (s.todayParts[e.id] && done < e.min) {
          gain(s, -fineFor(e.min, done, n));
        }
        if (done < e.min) full = false;
        items.push({ name: e.name, unit: e.unit, min: e.min, done: done });
        if (done > e.min) e.min = done;
      });
      s.missStreak = 0;
      s.streak = full ? s.streak + 1 : 0;
      if (s.streak > s.stats.bestStreak) s.stats.bestStreak = s.streak;
      entry = { day: s.day, status: full ? 'done' : 'partial', delta: s.dayDelta, items: items };
    }
    if (s.dayExtras.length) entry.extras = s.dayExtras.slice();
    pushHistory(s, entry);
    checkTitles(s);
    return entry;
  }

  // აპის გახსნისას: ყველა გასული დღის დახურვა დღევანდელამდე.
  function rollover(s, today, rng) {
    if (today <= s.day) return;
    rng = rng || Math.random;
    var levelBefore = level(s);
    var missed = 0, partial = 0, guard = 0;
    while (s.day < today && guard++ < 3660) {
      var entry = settle(s);
      if (entry && entry.status === 'missed') missed++;
      if (entry && entry.status === 'partial') partial++;
      s.today = {};
      s.todayParts = {};
      s.dayDelta = 0;
      s.dayExtras = [];
      s.exam = null;
      s.day = addDays(s.day, 1);
      ensureBoss(s);
    }
    s.day = today;
    ensureBoss(s);
    rollHidden(s, rng);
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
    XP_PER_LEVEL: XP_PER_LEVEL, BOSS_REWARD: BOSS_REWARD, BOSS_FAIL: BOSS_FAIL,
    HIDDEN_REWARD: HIDDEN_REWARD, EXAM_REWARD: EXAM_REWARD, BOSS_MULT: BOSS_MULT, BOSS_DAYS: BOSS_DAYS, bossDaysLeft: bossDaysLeft, examMult: examMult,
    RANKS: RANKS, TITLES: TITLES,
    dayStr: dayStr, addDays: addDays, weekStart: weekStart,
    newState: newState, migrate: migrate, level: level, levelProgress: levelProgress,
    active: active, hasConfirmed: hasConfirmed, dailyComplete: dailyComplete,
    addExercise: addExercise, removeExercise: removeExercise, setParts: setParts,
    preview: preview, confirm: confirm, logPart: logPart,
    startBoss: startBoss, canExam: canExam, startExam: startExam, nextRankLevel: nextRankLevel,
    logQuest: logQuest, setTitle: setTitle, titleName: titleName,
    settle: settle, rollover: rollover,
    pendingSuggestion: pendingSuggestion, answerSuggestion: answerSuggestion
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
  else root.Game = Game;
})(this);
