// კვირის ბოსი: ერთი ვარჯიში × 10, დაწყებიდან 7 დღე.
import { BOSS_MULT, BOSS_DAYS, BOSS_REWARD } from './config.js';
import { parseDay, addDays } from './dates.js';
import { active, nice, gain } from './state.js';

// ბოსის ციკლი: მზადაა → დაწყებული (7 დღე) → მოგებული/წაგებული → ვადის შემდეგ ახალი.
export function ensureBoss(s) {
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

export function startBoss(s) {
  var b = s.boss;
  if (!b || b.status !== 'ready') return false;
  b.status = 'active';
  b.day = s.day;
  b.until = addDays(s.day, BOSS_DAYS - 1);
  if (s.today[b.exId]) addBoss(s, s.today[b.exId]);         // დღეს უკვე გაკეთებულიც ეთვლება
  return true;
}

// ბოსის მთვლელის გაზრდა; ამ ვარჯიშის ყოველი დღიური ჩანაწერიც აქ მოდის.
export function addBoss(s, amount) {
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

export function feedBoss(s, id, amount) {
  return (s.boss && s.boss.exId === id) ? addBoss(s, amount) : 0;
}

export function bossDaysLeft(s) {
  var b = s.boss;
  if (!b || !b.until) return 0;
  return Math.max(0, Math.round((parseDay(b.until) - parseDay(s.day)) / 864e5) + 1);
}
