// „დღეს" ეკრანის სპეციალური დავალებები: რანგის გამოცდა, ფარული ქვესტი, კვირის ბოსი.
import { esc, amount, niceDay } from './format.js';
import { stepper, progress, pts } from './widgets.js';
import { store } from './store.js';
import * as Game from '../game/index.js';

// ბოსის, ფარული ქვესტის და გამოცდის დავალებები: ყველა ნაწილ-ნაწილ იწერება.
export function questItems(kind, q) {
  return q.items.map(function (it, i) {
    var key = kind + i;
    var left = Math.max(0, it.target - it.done);
    var body = '<div class="qitem"><div class="row"><div class="name">' + esc(it.name) + '</div>' +
      (left ? '' : '<div class="result plus">✓</div>') + '</div>' +
      progress(it.done, it.target, it.unit);
    if (left && q.status === 'active') {
      var def = kind === 'boss' ? Math.min(left, 10) : left;  // ბოსზე პატარა ნაბიჯი, რომ შემთხვევით ყველაფერი არ ჩაიწეროს
      body += stepper(key, def) +
        '<button class="btn" data-act="quest" data-kind="' + kind + '" data-i="' + i +
        '" data-key="' + key + '" data-def="' + def + '">' + (kind === 'boss' ? 'დამატებით ჩაწერა' : 'დამატება') + '</button>';
    }
    return body + '</div>';
  }).join('');
}

export function examCard() {
  var q = store.state.exam;
  if (q) {
    if (q.status === 'won') {
      return '<div class="card done"><div class="min">რანგის გამოცდა</div>' +
        '<div class="name plus">ჩაბარებულია · რანგი ' + Game.RANKS[store.state.rank] + '</div></div>';
    }
    return '<div class="card offer"><div class="min">რანგის გამოცდა · ' + Game.RANKS[store.state.rank + 1] + ' რანგი</div>' +
      '<p class="muted small" style="margin:6px 0 0">დღიური ქვესტის გარდა, დღის ბოლომდე დამატებით შეასრულე:</p>' +
      questItems('exam', q) + '</div>';
  }
  if (!Game.canExam(store.state)) return '';
  return '<div class="card offer"><div class="min">რანგის გამოცდა გაიხსნა</div>' +
    '<div class="name">' + Game.RANKS[store.state.rank] + ' → ' + Game.RANKS[store.state.rank + 1] + '</div>' +
    '<p class="muted small" style="margin:6px 0 0">დღიური ქვესტის გარდა, იმავე დღეს ყველა ვარჯიში კიდევ ერთხელ: მინიმუმი × ' + Game.examMult(store.state) + '. ' +
    'ჩაბარება: ახალი რანგი და +' + Game.EXAM_REWARD + ' ქულა. ჩაჭრა არ ჯარიმდება.</p>' +
    '<div class="btns"><button class="btn" data-act="exam-start">გამოცდის დაწყება</button></div></div>';
}

export function hiddenCard() {
  var q = store.state.hidden;
  if (!q || q.day !== store.state.day) return '';
  if (q.status === 'won') {
    return '<h2>ფარული ქვესტი</h2><div class="card done"><div class="row"><div class="name">' + esc(q.items[0].name) +
      '</div>' + pts(Game.HIDDEN_REWARD, true) + '</div></div>';
  }
  if (!Game.dailyComplete(store.state)) return '';
  return '<h2>ფარული ქვესტი</h2><div class="card offer">' +
    '<p class="muted small" style="margin:0 0 4px">ბონუსი: +' + Game.HIDDEN_REWARD + ' ქულა. არ არის სავალდებულო და არ ჯარიმდება.</p>' +
    questItems('hidden', q) + '</div>';
}

export function bossCard() {
  var q = store.state.boss;
  if (!q) return '';
  var it = q.items[0];
  var what = esc(it.name) + ' · ' + amount(it.target, it.unit);
  var body;
  if (q.status === 'ready') {
    body = '<div class="card"><div class="name">' + what + '</div>' +
      '<p class="muted small" style="margin:6px 0 0">დაწყებიდან ' + Game.BOSS_DAYS + ' დღე გაქვს. ' +
      'ამ ვარჯიშის ყოველი ჩანაწერი დღიურ ქვესტში ბოსსაც აკლდება, და დამატებითაც შეგიძლია ჩაწერო. ' +
      'გამარჯვება: +' + Game.BOSS_REWARD + ' ქულა. ვადაში ვერ მორჩები: −' + Game.BOSS_FAIL + '. თუ არ დაიწყებ, არაფერი გაკლდება.</p>' +
      '<div class="btns"><button class="btn" data-act="boss-start">ბრძოლის დაწყება</button></div></div>';
  } else if (q.status === 'active') {
    var days = Game.bossDaysLeft(store.state);
    body = '<div class="card offer"><div class="row"><div class="min">' +
      (days > 1 ? 'დარჩა ' + days + ' დღე' : 'ბოლო დღეა') + ' · ' + niceDay(q.until) + '-მდე</div>' +
      '<div class="min">დღიური ჩანაწერიც ეთვლება</div></div>' + questItems('boss', q) + '</div>';
  } else if (q.status === 'won') {
    body = '<div class="card done"><div class="row"><div class="name">' + what + '</div>' +
      pts(Game.BOSS_REWARD, true) + '</div>' +
      '<p class="muted small" style="margin:6px 0 0">დამარცხებულია. ახალი ბოსი გამოჩნდება ' + niceDay(Game.addDays(q.until, 1)) + '-ში.</p></div>';
  } else {
    body = '<div class="card short"><div class="row"><div class="name">' + what + '</div>' +
      pts(-Game.BOSS_FAIL, true) + '</div></div>';
  }
  return '<h2>კვირის ბოსი</h2>' + body;
}
