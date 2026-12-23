// ფარული ქვესტი და რანგის გამოცდა.
import { HIDDEN_CHANCE, HIDDEN_REWARD, HIDDEN_MULT, EXAM_MULT, EXAM_REWARD, RANKS, RANK_LEVELS } from './config.js';
import { level, active, whole, gain, countReps } from './state.js';
import { checkTitles } from './titles.js';
import { addBoss } from './boss.js';

export function rollHidden(s, rng) {
  var act = active(s);
  s.hidden = null;
  if (!act.length || rng() >= HIDDEN_CHANCE) return;
  var e = act[Math.floor(rng() * act.length) % act.length];
  s.hidden = {
    day: s.day, status: 'active',
    items: [{ name: e.name, unit: e.unit, target: Math.max(1, Math.ceil(e.min * HIDDEN_MULT)), done: 0 }]
  };
}

export function nextRankLevel(s) { return s.rank < RANK_LEVELS.length ? RANK_LEVELS[s.rank] : null; }

export function examMult(s) { return EXAM_MULT[Math.min(s.rank, EXAM_MULT.length - 1)]; }

export function canExam(s) {
  var need = nextRankLevel(s);
  return need !== null && level(s) >= need && !s.exam && active(s).length > 0;
}

export function startExam(s) {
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
export function logQuest(s, kind, index, amount) {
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
