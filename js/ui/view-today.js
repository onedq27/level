// „დღეს" ეკრანი: ლეველი, შეტყობინებები და დღიური ქვესტის ბარათები.
import { esc, amount, signed } from './format.js';
import { val, stepper, progress, pts } from './widgets.js';
import { examCard, hiddenCard, bossCard } from './view-quests.js';
import { store } from './store.js';
import * as Game from '../game/index.js';

export function hero() {
  var prog = Game.levelProgress(store.state);
  return '<div class="hero">' +
    '<div class="label">ლეველი</div>' +
    '<div class="num">' + Game.level(store.state) + '</div>' +
    '<div class="rank">რანგი ' + Game.RANKS[store.state.rank] + '</div>' +
    '<div class="title">' + esc(Game.titleName(store.state)) + '</div>' +
    '<div class="bar"><i style="width:' + prog + '%"></i></div>' +
    '<div class="meta"><span>' + prog + ' / ' + Game.XP_PER_LEVEL + ' ქულა</span>' +
    '<span>' + store.state.streak + ' დღე ზედიზედ</span></div>' +
    '</div>';
}

export function notice() {
  var n = store.state.notice;
  if (!n) return '';
  var lines = [];
  if (n.missed) lines.push('გაცდენილი დღეები: <b>' + n.missed + '</b>');
  if (n.partial) lines.push('არასრული დღეები: <b>' + n.partial + '</b>');
  if (n.lostLevels) lines.push('დაკარგული ლეველები: <b class="minus">−' + n.lostLevels + '</b>');
  return '<div class="card notice"><div class="name minus">! ჯარიმა</div>' +
    '<p class="muted" style="margin:8px 0 0">' + lines.join('<br>') + '</p>' +
    '<div class="btns"><button class="btn ghost" data-act="notice-ok">გასაგებია</button></div></div>';
}

export function news() {
  if (!store.state.news.length) return '';
  var lines = store.state.news.map(function (n) {
    return '<div class="' + (n.kind === 'bad' ? 'minus' : 'plus') + '">' + esc(n.text) + '</div>';
  }).join('');
  return '<div class="card offer"><div class="min">შეტყობინება</div><div class="newslist">' + lines + '</div>' +
    '<div class="btns"><button class="btn ghost" data-act="news-ok">გასაგებია</button></div></div>';
}

export function offer() {
  var g = Game.pendingSuggestion(store.state);
  if (!g) return '';
  return '<div class="card offer"><div class="min">ახალი ვარჯიში გაიხსნა</div>' +
    '<div class="name">' + esc(g.name) + ' · ' + amount(g.min, g.unit) + '</div>' +
    '<div class="btns"><button class="btn gold" data-act="offer-yes" data-key="' + g.key + '">დამატება</button>' +
    '<button class="btn ghost" data-act="offer-no" data-key="' + g.key + '">არ მინდა</button></div></div>';
}

export function taskCard(e) {
  var tag = e.parts ? ' · ნაწილ-ნაწილ' : '';
  function head(sub, right) {
    return '<div class="row"><div><div class="name">' + esc(e.name) + '</div>' +
      '<div class="min">' + sub + '</div></div>' + right + '</div>';
  }
  var minText = 'მინიმუმი ' + amount(e.min, e.unit) + tag;

  if (e.parts) {
    var got = store.state.today[e.id] || 0;
    var complete = got >= e.min;
    var left = Math.max(0, e.min - got);
    return '<div class="card' + (complete ? ' done' : '') + '">' +
      head(minText, pts(Game.preview(store.state, e.id, complete ? got : e.min), complete)) +
      progress(got, e.min, e.unit) +
      stepper(e.id, left || 1) +
      '<button class="btn' + (complete ? ' ghost' : '') + '" data-act="part" data-id="' + e.id +
      '" data-key="' + e.id + '" data-def="' + (left || 1) + '">' + (complete ? 'კიდევ დამატება' : 'დამატება') + '</button></div>';
  }

  if (e.id in store.state.today) {
    var done = store.state.today[e.id];
    var ok = done >= e.min;
    return '<div class="card ' + (ok ? 'done' : 'short') + '">' +
      head('გაკეთდა <b class="did">' + amount(done, e.unit) + '</b> · მინიმუმი ' + amount(e.min, e.unit),
        pts(Game.preview(store.state, e.id, done), true)) + '</div>';
  }

  var v = val(e.id, e.min);
  var short = v < e.min;
  return '<div class="card">' + head(minText, pts(Game.preview(store.state, e.id, v), false)) +
    stepper(e.id, e.min) +
    '<button class="btn' + (short ? ' warn' : '') + '" data-act="confirm" data-id="' + e.id +
    '" data-key="' + e.id + '" data-def="' + e.min + '">' + (short ? 'ჩაწერა ჯარიმით' : 'შესრულდა') + '</button></div>';
}

export function viewToday() {
  var act = Game.active(store.state);
  var left = act.filter(function (e) { return !(e.id in store.state.today) || store.state.today[e.id] < e.min && e.parts; }).length;
  var status;
  if (!act.length) status = 'ვარჯიშები არ გაქვს. დაამატე „ვარჯიშები“ გვერდზე.';
  else if (!Game.hasConfirmed(store.state)) status = 'თუ დღეს არაფერს ჩაწერ, ლეველი დაგაკლდება.';
  else if (left) status = 'დარჩა ' + left + ' ვარჯიში. დაუმთავრებელზე საჯარიმო ქულები დაგეწერება.';
  else status = 'დღიური ქვესტი დასრულებულია. დღის ჯამი: ' + signed(store.state.dayDelta) + ' ქულა.';
  return hero() + notice() + news() + offer() + examCard() +
    '<h2>დღიური ქვესტი</h2>' +
    act.map(taskCard).join('') +
    '<p class="muted small" style="text-align:center;margin-top:16px">' + status + '</p>' +
    hiddenCard() + bossCard();
}
