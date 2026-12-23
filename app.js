(function () {
  'use strict';

  var KEY = 'level-app-state';
  var app = document.getElementById('app');
  var tabs = document.getElementById('tabs');
  var tab = 'today';
  var state = load();
  var drafts = {};   // ჯერ ჩაუწერელი რიცხვები დღევანდელ ბარათებში
  var cal = { month: null, filter: '', day: null };  // ისტორიის კალენდრის მდგომარეობა
  var setup = [      // პირველი გაშვების ფორმა
    { name: 'აჯიმანია', unit: 'reps', min: 10 },
    { name: 'პრესი', unit: 'reps', min: 15 },
    { name: 'ბუქნი', unit: 'reps', min: 15 }
  ];

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function today() { return Game.dayStr(new Date()); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function amount(n, unit) { return n + (unit === 'sec' ? ' წმ' : ''); }
  function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }
  function cls(n) { return n > 0 ? 'plus' : n < 0 ? 'minus' : 'muted'; }
  function niceDay(str) {
    var p = str.split('-');
    return (+p[2]) + '.' + p[1] + '.' + p[0];
  }

  function sync() {
    if (!state) return;
    var t = today();
    if (t > state.day) {
      Game.rollover(state, t);
      drafts = {};
      save();
    }
  }

  // ---------- ეკრანები ----------

  function viewSetup() {
    var rows = setup.map(function (e, i) {
      return '<div class="card">' +
        '<div class="row"><div class="name">' + esc(e.name) + '</div>' +
        '<button class="btn ghost sm" data-act="setup-del" data-i="' + i + '">წაშლა</button></div>' +
        '<label>რამდენს აკეთებ ახლა' + (e.unit === 'sec' ? ' (წამი)' : '') + '</label>' +
        '<input type="number" inputmode="numeric" min="1" data-setup="' + i + '" value="' + e.min + '">' +
        '</div>';
    }).join('');
    return '<h1>ლეველი</h1>' +
      '<p class="muted">აირჩიე ვარჯიშები და საწყისი რაოდენობა. ეს იქნება შენი ყოველდღიური მინიმუმი — აიღე ისეთი, რასაც ყოველდღე მართლა გააკეთებ.</p>' +
      rows + formAdd('setup-add') +
      '<div style="height:12px"></div>' +
      '<button class="btn gold" data-act="start"' + (setup.length ? '' : ' disabled') + '>დაწყება</button>';
  }

  function formAdd(act) {
    return '<div class="card">' +
      '<div class="name">ახალი ვარჯიში</div>' +
      '<label>სახელი</label><input type="text" id="new-name" maxlength="30" placeholder="მაგ. თოკზე ხტომა">' +
      '<div class="two"><div><label>საწყისი მინიმუმი</label>' +
      '<input type="number" inputmode="numeric" id="new-min" min="1" value="10"></div>' +
      '<div><label>იზომება</label><select id="new-unit">' +
      '<option value="reps">რაოდენობით</option><option value="sec">წამებით</option></select></div></div>' +
      '<div class="btns"><button class="btn ghost" data-act="' + act + '">დამატება</button></div>' +
      '</div>';
  }

  // რანგი ლეველის მიხედვით
  function rank(lv) {
    return lv >= 75 ? 'S' : lv >= 50 ? 'A' : lv >= 35 ? 'B' : lv >= 20 ? 'C' : lv >= 10 ? 'D' : 'E';
  }

  function hero() {
    var prog = Game.levelProgress(state);
    return '<div class="hero">' +
      '<div class="label">ლეველი</div>' +
      '<div class="num">' + Game.level(state) + '</div>' +
      '<div class="rank">რანგი ' + rank(Game.level(state)) + '</div>' +
      '<div class="bar"><i style="width:' + prog + '%"></i></div>' +
      '<div class="meta"><span>' + prog + ' / ' + Game.XP_PER_LEVEL + ' ქულა</span>' +
      '<span>' + state.streak + ' დღე ზედიზედ</span></div>' +
      '</div>';
  }

  function notice() {
    var n = state.notice;
    if (!n) return '';
    var lines = [];
    if (n.missed) lines.push('გაცდენილი დღეები: <b>' + n.missed + '</b>');
    if (n.partial) lines.push('არასრული დღეები: <b>' + n.partial + '</b>');
    if (n.lostLevels) lines.push('დაკარგული ლეველები: <b class="minus">−' + n.lostLevels + '</b>');
    return '<div class="card notice"><div class="name minus">! ჯარიმა</div>' +
      '<p class="muted" style="margin:8px 0 0">' + lines.join('<br>') + '</p>' +
      '<div class="btns"><button class="btn ghost" data-act="notice-ok">გასაგებია</button></div></div>';
  }

  function offer() {
    var g = Game.pendingSuggestion(state);
    if (!g) return '';
    return '<div class="card offer"><div class="min">ახალი ვარჯიში გაიხსნა</div>' +
      '<div class="name">' + esc(g.name) + ' · ' + amount(g.min, g.unit) + '</div>' +
      '<div class="btns"><button class="btn gold" data-act="offer-yes" data-key="' + g.key + '">დამატება</button>' +
      '<button class="btn ghost" data-act="offer-no" data-key="' + g.key + '">არ მინდა</button></div></div>';
  }

  function taskCard(e) {
    var head = '<div class="row"><div><div class="name">' + esc(e.name) + '</div>' +
      '<div class="min">მინიმუმი ' + amount(e.min, e.unit) + '</div></div>';

    if (e.id in state.today) {
      var done = state.today[e.id];
      var ok = done >= e.min;
      return '<div class="card ' + (ok ? 'done' : 'short') + '">' + head +
        '<div class="result ' + (ok ? 'plus' : 'minus') + '">' + (ok ? '✓ ' : '') + amount(done, e.unit) + '</div></div></div>';
    }

    var val = (e.id in drafts) ? drafts[e.id] : e.min;
    var delta = Game.preview(state, e.id, val);
    var short = val < e.min;
    return '<div class="card">' + head +
      '<div class="result ' + cls(delta) + '">' + signed(delta) + '</div></div>' +
      '<div class="stepper">' +
      '<button data-act="dec" data-id="' + e.id + '" aria-label="ნაკლები">−</button>' +
      '<input type="number" inputmode="numeric" min="0" data-draft="' + e.id + '" value="' + val + '">' +
      '<button data-act="inc" data-id="' + e.id + '" aria-label="მეტი">+</button></div>' +
      '<button class="btn' + (short ? ' warn' : '') + '" data-act="confirm" data-id="' + e.id + '">' +
      (short ? 'ჩაწერა ჯარიმით' : 'შესრულდა') + '</button></div>';
  }

  function viewToday() {
    var act = Game.active(state);
    var left = act.filter(function (e) { return !(e.id in state.today); }).length;
    var status;
    if (!act.length) status = 'ვარჯიშები არ გაქვს. დაამატე „ვარჯიშები“ გვერდზე.';
    else if (left === act.length) status = 'თუ დღეს არაფერს ჩაწერ, ლეველი დაგაკლდება.';
    else if (left) status = 'დარჩა ' + left + ' ვარჯიში. ჩაუწერელზე საჯარიმო ქულები დაგეწერება.';
    else status = 'დღევანდელი დასრულებულია. დღის ჯამი: ' + signed(state.dayDelta) + ' ქულა.';
    return hero() + notice() + offer() +
      '<h2>დღიური ქვესტი</h2>' +
      act.map(taskCard).join('') +
      '<p class="muted small" style="text-align:center;margin-top:16px">' + status + '</p>';
  }

  // ---------- ისტორია: კალენდარი ----------

  var MONTHS = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი',
    'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
  var WEEK = ['ორ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვ'];
  var STATUS = { done: 'შესრულდა', partial: 'არასრული', missed: 'გაცდენა', progress: 'მიმდინარეობს', pending: 'ჯერ არ დაწყებულა' };

  // დღე → ჩანაწერი; დღევანდელი დღე ცოცხალი მონაცემებიდან იწყობა.
  function entriesByDay() {
    var map = {};
    state.history.forEach(function (h) { map[h.day] = h; });
    var act = Game.active(state);
    if (act.length) {
      var items = act.map(function (e) {
        return { name: e.name, unit: e.unit, min: e.min, done: (e.id in state.today) ? state.today[e.id] : null };
      });
      var conf = items.filter(function (i) { return i.done !== null; }).length;
      var status = !conf ? 'pending' : conf < items.length ? 'progress'
        : items.every(function (i) { return i.done >= i.min; }) ? 'done' : 'partial';
      map[state.day] = { day: state.day, status: status, delta: state.dayDelta, items: items };
    }
    return map;
  }

  function filterNames() {
    var names = [];
    function add(n) { if (names.indexOf(n) < 0) names.push(n); }
    state.exercises.forEach(function (e) { add(e.name); });
    state.history.forEach(function (h) { (h.items || []).forEach(function (i) { add(i.name); }); });
    return names;
  }

  function cellInfo(entry, filter) {
    if (!entry) return { st: '' };
    if (!filter) return { st: entry.status === 'pending' ? '' : entry.status };
    if (entry.status === 'missed') return { st: 'missed' };
    var item = (entry.items || []).filter(function (i) { return i.name === filter; })[0];
    if (!item || item.done === null) return { st: '' };
    return { st: item.done >= item.min ? 'done' : 'partial', num: amount(item.done, item.unit) };
  }

  function dayDetail(entry, day) {
    var head = '<div class="hist"><span><b>' + niceDay(day) + '</b>' +
      (entry ? ' · <span class="muted">' + STATUS[entry.status] + '</span>' : '') + '</span>';
    if (!entry) return '<div class="card">' + head + '</div><p class="muted small" style="margin:8px 0 0">ამ დღეს ჩანაწერი არ არის.</p></div>';
    if (entry.status === 'missed') {
      return '<div class="card short">' + head + '<b class="minus">−' + entry.levels + ' ლეველი</b></div>' +
        '<p class="muted small" style="margin:8px 0 0">არც ერთი დავალება არ შესრულებულა.</p></div>';
    }
    var rows = entry.items.map(function (i) {
      var mark, c;
      if (i.done === null) { mark = '—'; c = 'muted'; }
      else if (i.done >= i.min) { mark = '✓ ' + amount(i.done, i.unit); c = 'plus'; }
      else { mark = amount(i.done, i.unit) + ' / ' + i.min; c = 'minus'; }
      return '<div class="drow' + (cal.filter === i.name ? ' hl' : '') + '"><span>' + esc(i.name) +
        '</span><b class="' + c + '">' + mark + '</b></div>';
    }).join('');
    return '<div class="card">' + head + '<b class="' + cls(entry.delta) + '">' + signed(entry.delta) + ' ქულა</b></div>' +
      '<div class="drows">' + rows + '</div></div>';
  }

  function viewHistory() {
    var map = entriesByDay();
    var nowMonth = state.day.slice(0, 7);
    if (!cal.month) cal.month = nowMonth;
    if (!cal.day) cal.day = state.day;
    var y = +cal.month.slice(0, 4), m = +cal.month.slice(5, 7);
    var offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    var count = new Date(y, m, 0).getDate();

    var chips = '<button class="chip' + (cal.filter ? '' : ' on') + '" data-act="cal-filter" data-name="">ყველა</button>' +
      filterNames().map(function (n) {
        return '<button class="chip' + (cal.filter === n ? ' on' : '') + '" data-act="cal-filter" data-name="' + esc(n) + '">' + esc(n) + '</button>';
      }).join('');

    var cells = '';
    for (var i = 0; i < offset; i++) cells += '<span></span>';
    for (var d = 1; d <= count; d++) {
      var day = cal.month + '-' + (d < 10 ? '0' + d : d);
      var info = cellInfo(map[day], cal.filter);
      cells += '<button class="day' + (info.st ? ' st-' + info.st : '') + (day === cal.day ? ' sel' : '') +
        (day === state.day ? ' now' : '') + '" data-act="cal-day" data-day="' + day + '">' +
        '<span>' + d + '</span>' + (info.num ? '<small>' + info.num + '</small>' : '') + '</button>';
    }

    return '<h1>ისტორია</h1>' +
      '<div class="chips">' + chips + '</div>' +
      '<div class="calhead"><button data-act="cal-prev" aria-label="წინა თვე">‹</button>' +
      '<b>' + MONTHS[m - 1] + ' ' + y + '</b>' +
      '<button data-act="cal-next" aria-label="შემდეგი თვე"' + (cal.month >= nowMonth ? ' disabled' : '') + '>›</button></div>' +
      '<div class="cal week">' + WEEK.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>' +
      '<div class="cal">' + cells + '</div>' +
      '<div class="legend"><span><i class="st-done"></i>შესრულდა</span><span><i class="st-partial"></i>არასრული</span>' +
      '<span><i class="st-missed"></i>გაცდენა</span></div>' +
      dayDetail(map[cal.day], cal.day);
  }

  function shiftMonth(n) {
    var y = +cal.month.slice(0, 4), m = +cal.month.slice(5, 7) + n;
    var d = new Date(y, m - 1, 1);
    cal.month = d.getFullYear() + '-' + (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1);
  }

  function viewExercises() {
    var list = state.exercises.map(function (e) {
      var later = e.start > state.day ? ' · ხვალიდან' : '';
      return '<div class="card"><div class="row"><div><div class="name">' + esc(e.name) + '</div>' +
        '<div class="min">მინიმუმი ' + amount(e.min, e.unit) + later + '</div></div>' +
        '<button class="btn ghost sm" data-act="del" data-id="' + e.id + '">წაშლა</button></div></div>';
    }).join('');
    return '<h1>ვარჯიშები</h1>' + list + formAdd('add') +
      '<h2>წესები</h2><ul class="rules">' +
      '<li>რამდენსაც დღეს გააკეთებ, ხვალ ეგ არის მინიმუმი.</li>' +
      '<li>სრული დღე დაახლოებით 50 ქულაა; თუ ყველგან მინიმუმს გაზრდი — 70. 100 ქულა = 1 ლეველი.</li>' +
      '<li>რამდენით გაზრდი, მნიშვნელობა არ აქვს: +1 და +50 ერთნაირ ქულას იძლევა.</li>' +
      '<li>მინიმუმზე ნაკლები ან ჩაუწერელი ვარჯიში — საჯარიმო ქულები.</li>' +
      '<li>გაცდენილი დღე: −1 ლეველი, ზედიზედ მეორე −2, მესამე −3 (მაქს. −5).</li>' +
      '<li>ზედიზედ მეორე გაცდენილი დღიდან მინიმუმი დღეში 10%-ით იკლებს.</li>' +
      '</ul>' +
      '<div style="height:20px"></div>' +
      '<button class="btn ghost" data-act="reset">ყველაფრის თავიდან დაწყება</button>';
  }

  function render() {
    sync();
    tabs.hidden = !state;
    if (!state) { app.innerHTML = viewSetup(); return; }
    app.innerHTML = tab === 'history' ? viewHistory()
      : tab === 'exercises' ? viewExercises() : viewToday();
    Array.prototype.forEach.call(tabs.children, function (b) {
      b.classList.toggle('on', b.dataset.tab === tab);
    });
  }

  // ---------- მოქმედებები ----------

  function readNew() {
    var name = document.getElementById('new-name').value.trim();
    var min = parseInt(document.getElementById('new-min').value, 10);
    var unit = document.getElementById('new-unit').value;
    if (!name) { alert('ჩაწერე ვარჯიშის სახელი.'); return null; }
    if (!(min >= 1)) { alert('მინიმუმი უნდა იყოს 1 ან მეტი.'); return null; }
    return { name: name, unit: unit, min: min };
  }

  function draftOf(id) {
    if (id in drafts) return drafts[id];
    var e = state.exercises.filter(function (x) { return x.id === id; })[0];
    return e ? e.min : 0;
  }

  var actions = {
    'setup-del': function (d) { setup.splice(+d.i, 1); },
    'setup-add': function () { var e = readNew(); if (e) setup.push(e); },
    'start': function () {
      if (!setup.length) return;
      state = Game.newState(today(), setup);
      tab = 'today';
    },
    'inc': function (d) { drafts[d.id] = draftOf(d.id) + 1; },
    'dec': function (d) { drafts[d.id] = Math.max(0, draftOf(d.id) - 1); },
    'confirm': function (d) {
      var val = draftOf(d.id);
      var delta = Game.preview(state, d.id, val);
      if (delta < 0 && !confirm('მინიმუმზე ნაკლებია. ჯარიმა: ' + signed(delta) + ' ქულა. ჩავწერო?')) return;
      Game.confirm(state, d.id, val);
      delete drafts[d.id];
    },
    'cal-prev': function () { shiftMonth(-1); },
    'cal-next': function () { if (cal.month < state.day.slice(0, 7)) shiftMonth(1); },
    'cal-filter': function (d) { cal.filter = d.name || ''; },
    'cal-day': function (d) { cal.day = d.day; },
    'notice-ok': function () { state.notice = null; },
    'offer-yes': function (d) { Game.answerSuggestion(state, d.key, true); },
    'offer-no': function (d) { Game.answerSuggestion(state, d.key, false); },
    'add': function () {
      var e = readNew();
      if (!e) return;
      var added = Game.addExercise(state, e.name, e.unit, e.min);
      if (added.start > state.day) alert('დაემატა. დღეს უკვე დაწყებული გაქვს, ამიტომ ხვალიდან გამოჩნდება.');
    },
    'del': function (d) {
      if (confirm('წავშალო ეს ვარჯიში? მისი მინიმუმი დაიკარგება.')) Game.removeExercise(state, d.id);
    },
    'reset': function () {
      if (!confirm('ლეველი, ისტორია და ვარჯიშები წაიშლება. დარწმუნებული ხარ?')) return;
      state = null;
      drafts = {};
      localStorage.removeItem(KEY);
    }
  };

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act],[data-tab]');
    if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; render(); app.scrollTop = 0; return; }
    var fn = actions[t.dataset.act];
    if (!fn) return;
    fn(t.dataset);
    if (state) save();
    render();
  });

  // რიცხვის ხელით აკრეფა
  document.addEventListener('input', function (ev) {
    var t = ev.target;
    var v = Math.max(0, parseInt(t.value, 10) || 0);
    if (t.dataset.setup !== undefined) setup[+t.dataset.setup].min = Math.max(1, v);
    if (t.dataset.draft !== undefined) drafts[t.dataset.draft] = v;
  });
  document.addEventListener('change', function (ev) {
    if (ev.target.dataset.draft !== undefined) render();
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && state && today() > state.day) render();
  });

  // iPhone-ზე ხატულიდან გახსნილ აპში გვერდის სიმაღლე ეკრანზე მოკლე გამოდის
  // (ზედა სტატუს-ზოლის ზომით), ამიტომ სიმაღლეს ეკრანის ნამდვილი ზომიდან ვიღებთ.
  if (navigator.standalone) {
    var fit = function () {
      var portrait = window.innerHeight >= window.innerWidth;
      var h = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
      document.documentElement.style.setProperty('--screen-h', h + 'px');
      document.documentElement.classList.add('standalone');
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
  }

  if ('serviceWorker' in navigator) {
    // ახალი ვერსია რომ ჩაირთვება, გვერდი ერთხელ თავისით განახლდება
    var hadWorker = !!navigator.serviceWorker.controller;
    var reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadWorker || reloaded) return;
      reloaded = true;
      location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) { reg.update(); });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      navigator.serviceWorker.getRegistration().then(function (reg) { if (reg) reg.update(); });
    });
  }

  render();
})();
