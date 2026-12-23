(function () {
  'use strict';

  var KEY = 'level-app-state';
  var app = document.getElementById('app');
  var tabs = document.getElementById('tabs');
  var tab = 'today';
  var state = load();
  var drafts = {};   // ჯერ ჩაუწერელი რიცხვები დღევანდელ ბარათებში
  var cal = { month: null, filter: '', day: null };  // ისტორიის კალენდრის მდგომარეობა
  // საწყისი ვარჯიშები: პირველ გაშვებაზე და „ყველაფრის თავიდან დაწყების" შემდეგ
  function defaults() {
    return ['აჯიმანია', 'პრესი', 'ფეხის ვარჯიშები', 'ჰანტელით ხელების ვარჯიშები'].map(function (name) {
      return { name: name, unit: 'reps', min: 20, parts: true };
    });
  }
  var setup = defaults();

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      return s ? Game.migrate(s) : null;
    } catch (e) { return null; }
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

  // რიცხვის ამრჩევი: − [რიცხვი] +
  function val(key, def) { return (key in drafts) ? drafts[key] : def; }
  function stepper(key, def) {
    var attrs = ' data-key="' + key + '" data-def="' + def + '"';
    return '<div class="stepper">' +
      '<button data-act="dec"' + attrs + ' aria-label="ნაკლები">−</button>' +
      '<input type="number" inputmode="numeric" min="0" data-draft="' + key + '" value="' + val(key, def) + '">' +
      '<button data-act="inc"' + attrs + ' aria-label="მეტი">+</button></div>';
  }
  function progress(done, target, unit) {
    var left = Math.max(0, target - done);
    return '<div class="prog"><span>გაკეთებულია <b>' + amount(done, unit) + '</b> / ' + target + '</span>' +
      '<span>' + (left ? 'დარჩა <b>' + amount(left, unit) + '</b>' : 'მზადაა') + '</span></div>' +
      '<div class="bar sm"><i style="width:' + Math.min(100, Math.round(done / target * 100)) + '%"></i></div>';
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
        '<div class="row"><div><div class="name">' + esc(e.name) + '</div>' +
        (e.parts ? '<div class="min">ნაწილ-ნაწილ</div>' : '') + '</div>' +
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
      '<label class="check"><input type="checkbox" id="new-parts"> ნაწილ-ნაწილ შესრულება (დღის განმავლობაში გროვდება)</label>' +
      '<div class="btns"><button class="btn ghost" data-act="' + act + '">დამატება</button></div>' +
      '</div>';
  }

  function hero() {
    var prog = Game.levelProgress(state);
    return '<div class="hero">' +
      '<div class="label">ლეველი</div>' +
      '<div class="num">' + Game.level(state) + '</div>' +
      '<div class="rank">რანგი ' + Game.RANKS[state.rank] + '</div>' +
      '<div class="title">' + esc(Game.titleName(state)) + '</div>' +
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

  function news() {
    if (!state.news.length) return '';
    var lines = state.news.map(function (n) {
      return '<div class="' + (n.kind === 'bad' ? 'minus' : 'plus') + '">' + esc(n.text) + '</div>';
    }).join('');
    return '<div class="card offer"><div class="min">შეტყობინება</div><div class="newslist">' + lines + '</div>' +
      '<div class="btns"><button class="btn ghost" data-act="news-ok">გასაგებია</button></div></div>';
  }

  // ქულების ნიშანი ბარათის მარჯვენა მხარეს: ყოველთვის ქულებია, არასდროს გამეორებები.
  function pts(n, got) {
    return '<div class="pts ' + (n < 0 ? 'bad' : got ? 'got' : 'wait') + '"><b>' + (got && n >= 0 ? '✓ ' : '') + signed(n) +
      '</b><small>ქულა</small></div>';
  }

  function taskCard(e) {
    var tag = e.parts ? ' · ნაწილ-ნაწილ' : '';
    function head(sub, right) {
      return '<div class="row"><div><div class="name">' + esc(e.name) + '</div>' +
        '<div class="min">' + sub + '</div></div>' + right + '</div>';
    }
    var minText = 'მინიმუმი ' + amount(e.min, e.unit) + tag;

    if (e.parts) {
      var got = state.today[e.id] || 0;
      var complete = got >= e.min;
      var left = Math.max(0, e.min - got);
      return '<div class="card' + (complete ? ' done' : '') + '">' +
        head(minText, pts(Game.preview(state, e.id, complete ? got : e.min), complete)) +
        progress(got, e.min, e.unit) +
        stepper(e.id, left || 1) +
        '<button class="btn' + (complete ? ' ghost' : '') + '" data-act="part" data-id="' + e.id +
        '" data-key="' + e.id + '" data-def="' + (left || 1) + '">' + (complete ? 'კიდევ დამატება' : 'დამატება') + '</button></div>';
    }

    if (e.id in state.today) {
      var done = state.today[e.id];
      var ok = done >= e.min;
      return '<div class="card ' + (ok ? 'done' : 'short') + '">' +
        head('გაკეთდა <b class="did">' + amount(done, e.unit) + '</b> · მინიმუმი ' + amount(e.min, e.unit),
          pts(Game.preview(state, e.id, done), true)) + '</div>';
    }

    var v = val(e.id, e.min);
    var short = v < e.min;
    return '<div class="card">' + head(minText, pts(Game.preview(state, e.id, v), false)) +
      stepper(e.id, e.min) +
      '<button class="btn' + (short ? ' warn' : '') + '" data-act="confirm" data-id="' + e.id +
      '" data-key="' + e.id + '" data-def="' + e.min + '">' + (short ? 'ჩაწერა ჯარიმით' : 'შესრულდა') + '</button></div>';
  }

  // ბოსის, ფარული ქვესტის და გამოცდის დავალებები: ყველა ნაწილ-ნაწილ იწერება.
  function questItems(kind, q) {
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

  function examCard() {
    var q = state.exam;
    if (q) {
      if (q.status === 'won') {
        return '<div class="card done"><div class="min">რანგის გამოცდა</div>' +
          '<div class="name plus">ჩაბარებულია · რანგი ' + Game.RANKS[state.rank] + '</div></div>';
      }
      return '<div class="card offer"><div class="min">რანგის გამოცდა · ' + Game.RANKS[state.rank + 1] + ' რანგი</div>' +
        '<p class="muted small" style="margin:6px 0 0">დღიური ქვესტის გარდა, დღის ბოლომდე დამატებით შეასრულე:</p>' +
        questItems('exam', q) + '</div>';
    }
    if (!Game.canExam(state)) return '';
    return '<div class="card offer"><div class="min">რანგის გამოცდა გაიხსნა</div>' +
      '<div class="name">' + Game.RANKS[state.rank] + ' → ' + Game.RANKS[state.rank + 1] + '</div>' +
      '<p class="muted small" style="margin:6px 0 0">დღიური ქვესტის გარდა, იმავე დღეს ყველა ვარჯიში კიდევ ერთხელ: მინიმუმი × ' + Game.examMult(state) + '. ' +
      'ჩაბარება: ახალი რანგი და +' + Game.EXAM_REWARD + ' ქულა. ჩაჭრა არ ჯარიმდება.</p>' +
      '<div class="btns"><button class="btn" data-act="exam-start">გამოცდის დაწყება</button></div></div>';
  }

  function hiddenCard() {
    var q = state.hidden;
    if (!q || q.day !== state.day) return '';
    if (q.status === 'won') {
      return '<h2>ფარული ქვესტი</h2><div class="card done"><div class="row"><div class="name">' + esc(q.items[0].name) +
        '</div>' + pts(Game.HIDDEN_REWARD, true) + '</div></div>';
    }
    if (!Game.dailyComplete(state)) return '';
    return '<h2>ფარული ქვესტი</h2><div class="card offer">' +
      '<p class="muted small" style="margin:0 0 4px">ბონუსი: +' + Game.HIDDEN_REWARD + ' ქულა. არ არის სავალდებულო და არ ჯარიმდება.</p>' +
      questItems('hidden', q) + '</div>';
  }

  function bossCard() {
    var q = state.boss;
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
      var days = Game.bossDaysLeft(state);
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

  function viewToday() {
    var act = Game.active(state);
    var left = act.filter(function (e) { return !(e.id in state.today) || state.today[e.id] < e.min && e.parts; }).length;
    var status;
    if (!act.length) status = 'ვარჯიშები არ გაქვს. დაამატე „ვარჯიშები“ გვერდზე.';
    else if (!Game.hasConfirmed(state)) status = 'თუ დღეს არაფერს ჩაწერ, ლეველი დაგაკლდება.';
    else if (left) status = 'დარჩა ' + left + ' ვარჯიში. დაუმთავრებელზე საჯარიმო ქულები დაგეწერება.';
    else status = 'დღიური ქვესტი დასრულებულია. დღის ჯამი: ' + signed(state.dayDelta) + ' ქულა.';
    return hero() + notice() + news() + offer() + examCard() +
      '<h2>დღიური ქვესტი</h2>' +
      act.map(taskCard).join('') +
      '<p class="muted small" style="text-align:center;margin-top:16px">' + status + '</p>' +
      hiddenCard() + bossCard();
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
      map[state.day] = { day: state.day, status: status, delta: state.dayDelta, items: items, extras: state.dayExtras };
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
      return '<div class="drow' + (cal.filter === i.name ? ' hl' : '') + '"><span>' + esc(i.name) +
        '</span><b class="' + c + '">' + mark + '</b></div>';
    }).join('');
    return '<div class="card">' + head + '<b class="' + cls(entry.delta) + '">' + signed(entry.delta) + ' ქულა</b></div>' +
      '<div class="drows">' + rows + extras + '</div></div>';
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
        '<button class="btn ghost sm" data-act="del" data-id="' + e.id + '">წაშლა</button></div>' +
        '<div class="btns"><button class="btn ghost sm' + (e.parts ? ' active' : '') + '" data-act="parts" data-id="' + e.id + '">' +
        'ნაწილ-ნაწილ: ' + (e.parts ? 'ჩართულია' : 'გამორთულია') + '</button></div></div>';
    }).join('');
    return '<h1>ვარჯიშები</h1>' + list + formAdd('add') +
      '<h2>წესები</h2><ul class="rules">' +
      '<li>რამდენსაც დღეს გააკეთებ, ხვალ ეგ არის მინიმუმი.</li>' +
      '<li>სრული დღე დაახლოებით 50 ქულაა; თუ ყველგან მინიმუმს გაზრდი — 70. 100 ქულა = 1 ლეველი.</li>' +
      '<li>რამდენით გაზრდი, მნიშვნელობა არ აქვს: +1 და +50 ერთნაირ ქულას იძლევა.</li>' +
      '<li>მინიმუმზე ნაკლები ან ჩაუწერელი ვარჯიში — საჯარიმო ქულები.</li>' +
      '<li>გაცდენილი დღე: −1 ლეველი, ზედიზედ მეორე −2, მესამე −3 (მაქს. −5).</li>' +
      '<li>ზედიზედ მეორე გაცდენილი დღიდან მინიმუმი დღეში 10%-ით იკლებს.</li>' +
      '<li>ნაწილ-ნაწილ ვარჯიში დღის განმავლობაში გროვდება; დღის ბოლოს დანაკლისი ჯარიმდება.</li>' +
      '<li>კვირის ბოსი: ერთი ვარჯიში, მინიმუმი × ' + Game.BOSS_MULT + ', დაწყებიდან ' + Game.BOSS_DAYS + ' დღეში. ამ ვარჯიშის დღიური ჩანაწერებიც ეთვლება.</li>' +
      '<li>ფარული ქვესტი ზოგ დღეს ჩნდება, როცა დღიურ ქვესტს დაასრულებ: ერთი ვარჯიშის მთელი მინიმუმი კიდევ ერთხელ.</li>' +
      '<li>ახალი რანგისთვის საჭიროა ლეველი (10, 20, 35, 50, 75) და გამოცდა: ყველა ვარჯიში კიდევ ერთხელ, ყოველ რანგზე უფრო მეტი (×1-დან ×2-მდე).</li>' +
      '</ul>' +
      '<div style="height:20px"></div>' +
      '<button class="btn ghost" data-act="reset">ყველაფრის თავიდან დაწყება</button>';
  }

  function viewTitles() {
    var st = state.stats;
    var next = Game.nextRankLevel(state);
    var list = Game.TITLES.map(function (t) {
      var own = state.titles.indexOf(t.key) >= 0;
      var on = state.title === t.key;
      return '<div class="card' + (on ? ' done' : '') + (own ? '' : ' locked') + '"><div class="row"><div>' +
        '<div class="name">' + esc(t.name) + '</div><div class="min">' + esc(t.desc) + '</div></div>' +
        (on ? '<div class="result plus">✓</div>'
          : own ? '<button class="btn sm" data-act="title" data-key="' + t.key + '">არჩევა</button>'
          : '<div class="min">დაკეტილია</div>') + '</div></div>';
    }).join('');
    return '<h1>ტიტულები</h1>' +
      '<div class="card"><div class="drow first"><span>რანგი</span><b>' + Game.RANKS[state.rank] + '</b></div>' +
      '<div class="drow"><span>შემდეგი რანგის გამოცდა</span><b>' + (next === null ? '—' : next + ' ლეველზე') + '</b></div>' +
      '<div class="drow"><span>საუკეთესო სერია</span><b>' + st.bestStreak + ' დღე</b></div>' +
      '<div class="drow"><span>ჯამური გამეორებები</span><b>' + st.reps + '</b></div>' +
      '<div class="drow"><span>დამარცხებული ბოსები</span><b>' + st.boss + '</b></div>' +
      '<div class="drow"><span>ფარული ქვესტები</span><b>' + st.hidden + '</b></div></div>' +
      '<h2>გახსნილია ' + state.titles.length + ' / ' + Game.TITLES.length + '</h2>' + list;
  }

  function render() {
    sync();
    tabs.hidden = !state;
    if (!state) { app.innerHTML = viewSetup(); return; }
    app.innerHTML = tab === 'history' ? viewHistory()
      : tab === 'exercises' ? viewExercises()
      : tab === 'titles' ? viewTitles() : viewToday();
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
    return { name: name, unit: unit, min: min, parts: document.getElementById('new-parts').checked };
  }

  function picked(d) { return val(d.key, +d.def); }

  var actions = {
    'setup-del': function (d) { setup.splice(+d.i, 1); },
    'setup-add': function () { var e = readNew(); if (e) setup.push(e); },
    'start': function () {
      if (!setup.length) return;
      state = Game.newState(today(), setup);
      tab = 'today';
    },
    'inc': function (d) { drafts[d.key] = picked(d) + 1; },
    'dec': function (d) { drafts[d.key] = Math.max(0, picked(d) - 1); },
    'confirm': function (d) {
      var v = picked(d);
      var delta = Game.preview(state, d.id, v);
      if (delta < 0 && !confirm('მინიმუმზე ნაკლებია. ჯარიმა: ' + signed(delta) + ' ქულა. ჩავწერო?')) return;
      Game.confirm(state, d.id, v);
      delete drafts[d.key];
    },
    'part': function (d) {
      Game.logPart(state, d.id, picked(d));
      delete drafts[d.key];
    },
    'quest': function (d) {
      Game.logQuest(state, d.kind, +d.i, picked(d));
      delete drafts[d.key];
    },
    'boss-start': function () {
      if (confirm(Game.BOSS_DAYS + ' დღე გექნება. ვადაში ვერ მორჩები: −' + Game.BOSS_FAIL + ' ქულა. დავიწყო?')) Game.startBoss(state);
    },
    'exam-start': function () { Game.startExam(state); },
    'news-ok': function () { state.news = []; },
    'title': function (d) { Game.setTitle(state, d.key); },
    'parts': function (d) {
      var e = state.exercises.filter(function (x) { return x.id === d.id; })[0];
      if (e && !Game.setParts(state, d.id, !e.parts)) alert('ეს ვარჯიში დღეს უკვე დაწყებულია. რეჟიმის შეცვლა ხვალ შეგიძლია.');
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
      var added = Game.addExercise(state, e.name, e.unit, e.min, false, e.parts);
      if (added.start > state.day) alert('დაემატა. დღეს უკვე დაწყებული გაქვს, ამიტომ ხვალიდან გამოჩნდება.');
    },
    'del': function (d) {
      if (confirm('წავშალო ეს ვარჯიში? მისი მინიმუმი დაიკარგება.')) Game.removeExercise(state, d.id);
    },
    'reset': function () {
      if (!confirm('ლეველი, ისტორია და ვარჯიშები წაიშლება. დარწმუნებული ხარ?')) return;
      state = null;
      drafts = {};
      setup = defaults();
      tab = 'today';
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
