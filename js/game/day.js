// დღის დახურვა და გასული დღეების გადათვლა.
import { XP_PER_LEVEL, MAX_MISS_LEVELS, DECAY, HISTORY_LIMIT, BOSS_FAIL } from './config.js';
import { addDays } from './dates.js';
import { level, active, hasConfirmed, applyXp, gain } from './state.js';
import { checkTitles } from './titles.js';
import { ensureBoss } from './boss.js';
import { rollHidden } from './quests.js';
import { fineFor } from './daily.js';

export function pushHistory(s, entry) {
  s.history.unshift(entry);
  if (s.history.length > HISTORY_LIMIT) s.history.length = HISTORY_LIMIT;
}

// ჯარიმები, ახალი მინიმუმები, სერია, დაუმთავრებელი ბოსი და გამოცდა.
export function settle(s) {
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
export function rollover(s, today, rng) {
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
