// „ისტორია" ეკრანი: კალენდარი ვარჯიშების მიხედვით.
import { esc, amount, signed, cls, niceDay } from './format.js';
import { store } from './store.js';
import * as Game from '../game/index.js';

export const MONTHS = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი',
  'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
export const WEEK = ['ორ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვ'];
export const STATUS = { done: 'შესრულდა', partial: 'არასრული', missed: 'გაცდენა', progress: 'მიმდინარეობს', pending: 'ჯერ არ დაწყებულა' };

// დღე → ჩანაწერი; დღევანდელი დღე ცოცხალი მონაცემებიდან იწყობა.
export function entriesByDay() {
  var map = {};
  store.state.history.forEach(function (h) { map[h.day] = h; });
  var act = Game.active(store.state);
  if (act.length) {
    var items = act.map(function (e) {
      return { name: e.name, unit: e.unit, min: e.min, done: (e.id in store.state.today) ? store.state.today[e.id] : null };
    });
    var conf = items.filter(function (i) { return i.done !== null; }).length;
    var status = !conf ? 'pending' : conf < items.length ? 'progress'
      : items.every(function (i) { return i.done >= i.min; }) ? 'done' : 'partial';
    map[store.state.day] = { day: store.state.day, status: status, delta: store.state.dayDelta, items: items, extras: store.state.dayExtras };
  }
  return map;
}

export function filterNames() {
  var names = [];
  function add(n) { if (names.indexOf(n) < 0) names.push(n); }
  store.state.exercises.forEach(function (e) { add(e.name); });
  store.state.history.forEach(function (h) { (h.items || []).forEach(function (i) { add(i.name); }); });
  return names;
}

export function cellInfo(entry, filter) {
  if (!entry) return { st: '' };
  if (!filter) return { st: entry.status === 'pending' ? '' : entry.status };
  if (entry.status === 'missed') return { st: 'missed' };
  var item = (entry.items || []).filter(function (i) { return i.name === filter; })[0];
  if (!item || item.done === null) return { st: '' };
  return { st: item.done >= item.min ? 'done' : 'partial', num: amount(item.done, item.unit) };
}

export function dayDetail(entry, day) {
  var head = '<div class="hist"><span><b>' + niceDay(day) + '</b>' +
    (entry ? ' · <span class="muted">' + STATUS[entry.status] + '</span>' : '') + '</span>';
  if (!entry) return '<div class="card">' + head + '</div><p class="muted small" style="margin:8px 0 0">ამ დღეს ჩანაწერი არ არის.</p></div>';
  var extras = (entry.extras || []).map(function (x) {
    return '<div class="drow"><span class="muted">' + esc(x) + '</span></div>';
  }).join('');
  if (entry.status === 'missed') {
    return '<div class="card short">' + head + '<b class="minus">−' + entry.levels + ' ლეველი</b></div>' +
      '<p class="muted small" style="margin:8px 0 0">არც ერთი დავალება არ შესრულებულა.</p>' +
      (extras ? '<div class="drows">' + extras + '</div>' : '') + '</div>';
  }
  var rows = entry.items.map(function (i) {
    var mark, c;
    if (i.done === null) { mark = '—'; c = 'muted'; }
    else if (i.done >= i.min) { mark = '✓ ' + amount(i.done, i.unit); c = 'plus'; }
    else { mark = amount(i.done, i.unit) + ' / ' + i.min; c = 'minus'; }
    return '<div class="drow' + (store.cal.filter === i.name ? ' hl' : '') + '"><span>' + esc(i.name) +
      '</span><b class="' + c + '">' + mark + '</b></div>';
  }).join('');
  return '<div class="card">' + head + '<b class="' + cls(entry.delta) + '">' + signed(entry.delta) + ' ქულა</b></div>' +
    '<div class="drows">' + rows + extras + '</div></div>';
}

export function viewHistory() {
  var map = entriesByDay();
  var nowMonth = store.state.day.slice(0, 7);
  if (!store.cal.month) store.cal.month = nowMonth;
  if (!store.cal.day) store.cal.day = store.state.day;
  var y = +store.cal.month.slice(0, 4), m = +store.cal.month.slice(5, 7);
  var offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  var count = new Date(y, m, 0).getDate();

  var chips = '<button class="chip' + (store.cal.filter ? '' : ' on') + '" data-act="cal-filter" data-name="">ყველა</button>' +
    filterNames().map(function (n) {
      return '<button class="chip' + (store.cal.filter === n ? ' on' : '') + '" data-act="cal-filter" data-name="' + esc(n) + '">' + esc(n) + '</button>';
    }).join('');

  var cells = '';
  for (var i = 0; i < offset; i++) cells += '<span></span>';
  for (var d = 1; d <= count; d++) {
    var day = store.cal.month + '-' + (d < 10 ? '0' + d : d);
    var info = cellInfo(map[day], store.cal.filter);
    cells += '<button class="day' + (info.st ? ' st-' + info.st : '') + (day === store.cal.day ? ' sel' : '') +
      (day === store.state.day ? ' now' : '') + '" data-act="cal-day" data-day="' + day + '">' +
      '<span>' + d + '</span>' + (info.num ? '<small>' + info.num + '</small>' : '') + '</button>';
  }

  return '<h1>ისტორია</h1>' +
    '<div class="chips">' + chips + '</div>' +
    '<div class="calhead"><button data-act="cal-prev" aria-label="წინა თვე">‹</button>' +
    '<b>' + MONTHS[m - 1] + ' ' + y + '</b>' +
    '<button data-act="cal-next" aria-label="შემდეგი თვე"' + (store.cal.month >= nowMonth ? ' disabled' : '') + '>›</button></div>' +
    '<div class="cal week">' + WEEK.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>' +
    '<div class="cal">' + cells + '</div>' +
    '<div class="legend"><span><i class="st-done"></i>შესრულდა</span><span><i class="st-partial"></i>არასრული</span>' +
    '<span><i class="st-missed"></i>გაცდენა</span></div>' +
    dayDetail(map[store.cal.day], store.cal.day);
}

export function shiftMonth(n) {
  var y = +store.cal.month.slice(0, 4), m = +store.cal.month.slice(5, 7) + n;
  var d = new Date(y, m - 1, 1);
  store.cal.month = d.getFullYear() + '-' + (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1);
}
