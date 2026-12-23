(function () {
  'use strict';

  var KEY = 'level-app-state';
  var app = document.getElementById('app');
  var tabs = document.getElementById('tabs');
  var tab = 'today';
  var state = load();
  var drafts = {};   // ჯერ ჩაუწერელი რიცხვები დღევანდელ ბარათებში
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

  function hero() {
    var prog = Game.levelProgress(state);
    return '<div class="hero">' +
      '<div class="label">ლეველი</div>' +
      '<div class="num">' + Game.level(state) + '</div>' +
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
    return '<div class="card notice"><div class="name">ჯარიმა</div>' +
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
      '<h2>დღევანდელი დავალება</h2>' +
      act.map(taskCard).join('') +
      '<p class="muted small" style="text-align:center;margin-top:16px">' + status + '</p>';
  }

  function viewHistory() {
    if (!state.history.length) {
      return '<h1>ისტორია</h1><p class="muted">ჯერ ცარიელია. პირველი დღე აქ ხვალ გამოჩნდება.</p>';
    }
    var label = { done: 'შესრულდა', partial: 'არასრული', missed: 'გაცდენა' };
    return '<h1>ისტორია</h1>' + state.history.map(function (h) {
      var kind = h.status === 'done' ? 'done' : 'short';
      var right = h.status === 'missed'
        ? '<b class="minus">−' + h.levels + ' ლეველი</b>'
        : '<b class="' + cls(h.delta) + '">' + signed(h.delta) + ' ქულა</b>';
      var items = h.items ? '<div class="items">' + h.items.map(function (it) {
        return esc(it.name) + ' ' + amount(it.done, it.unit) + (it.done < it.min ? ' / ' + it.min : '');
      }).join(' · ') + '</div>' : '';
      return '<div class="card ' + kind + '"><div class="hist"><span>' + niceDay(h.day) +
        ' · <span class="muted">' + label[h.status] + '</span></span>' + right + '</div>' + items + '</div>';
    }).join('');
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
    if (t.dataset.tab) { tab = t.dataset.tab; render(); window.scrollTo(0, 0); return; }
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

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js'); });
  }

  render();
})();
