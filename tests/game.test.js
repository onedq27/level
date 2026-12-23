// გაშვება: npm test  (ან: node tests/game.test.js)
import assert from 'node:assert';
import * as G from '../js/game/index.js';

function fresh() {
  return G.newState('2026-01-01', [
    { name: 'აჯიმანია', unit: 'reps', min: 30 },
    { name: 'პრესი', unit: 'reps', min: 40 },
    { name: 'ბუქნი', unit: 'reps', min: 25 }
  ]);
}
function doAll(s, extra) {
  G.active(s).forEach(function (e) { G.confirm(s, e.id, e.min + (extra || 0)); });
}

// სრული დღე მინიმუმზე: 3 × 17 = 51
var s = fresh();
doAll(s);
assert.strictEqual(s.xp, 51);

// გაზრდილი მინიმუმი: ბევრი გამეორება მეტ ქულას არ იძლევა, ვიდრე +1
var a = fresh(); doAll(a, 1);
var b = fresh(); doAll(b, 500);
assert.strictEqual(a.xp, b.xp);
assert.strictEqual(a.xp, 72);
assert.ok(G.level(b) === 1, 'ერთ დღეში ლეველი ვერ გაიზრდება');

// ხვალ მინიმუმი ხდება ის, რაც დღეს გააკეთე
G.rollover(a, '2026-01-02');
assert.deepStrictEqual(a.exercises.map(function (e) { return e.min; }), [31, 41, 26]);
assert.strictEqual(a.streak, 1);
assert.strictEqual(a.notice, null);

// ერთი და იგივე ვარჯიში დღეში ორჯერ ვერ ჩაიწერება
var before = a.xp;
G.confirm(a, a.exercises[0].id, 31);
assert.strictEqual(G.confirm(a, a.exercises[0].id, 99), 0);
assert.strictEqual(a.xp, before + 17);

// ნახევრად შესრულება: ჯარიმა, მინიმუმი არ იცვლება, სერია წყდება
var p = fresh(); p.xp = 200;
assert.strictEqual(G.confirm(p, p.exercises[0].id, 15), -5);
G.rollover(p, '2026-01-02');
assert.strictEqual(p.xp, 200 - 5 - 10 - 10); // ორი ჩაუწერელი = სრული ჯარიმა
assert.strictEqual(p.exercises[0].min, 30);
assert.strictEqual(p.streak, 0);
assert.strictEqual(p.history[0].status, 'partial');
assert.strictEqual(p.notice.partial, 1);

// გაცდენა: 1, შემდეგ 2, შემდეგ 3 ლეველი; მინიმუმი იკლებს მე-2 დღიდან
var m = fresh(); m.xp = 1000;
G.rollover(m, '2026-01-02');
assert.strictEqual(m.xp, 900);
assert.strictEqual(m.exercises[0].min, 30);
G.rollover(m, '2026-01-03');
assert.strictEqual(m.xp, 700);
assert.strictEqual(m.exercises[0].min, 27);
G.rollover(m, '2026-01-04');
assert.strictEqual(m.xp, 400);

// ვარჯიშის შემდეგ გაცდენების მთვლელი ნულდება
doAll(m);
G.rollover(m, '2026-01-05');
assert.strictEqual(m.missStreak, 0);
G.rollover(m, '2026-01-06');
assert.strictEqual(m.history[0].levels, 1);

// დიდი პაუზა: ლეველი 1-ზე დაბლა არ ჩადის, მინიმუმი 1-ზე დაბლა არ ჩადის
var z = fresh(); z.xp = 350;
G.rollover(z, '2028-06-01');
assert.strictEqual(z.xp, 0);
assert.strictEqual(G.level(z), 1);
assert.ok(z.exercises.every(function (e) { return e.min >= 1; }));
assert.ok(z.history.length === 400);

// ახალი ვარჯიში: დღის შუაში დამატებული ხვალიდან მოქმედებს
var n = fresh();
G.confirm(n, n.exercises[0].id, 30);
G.addExercise(n, 'თოკი', 'reps', 50);
assert.strictEqual(G.active(n).length, 3);
G.rollover(n, '2026-01-02');
assert.strictEqual(G.active(n).length, 4);
var n2 = fresh();
G.addExercise(n2, 'პლანკი', 'sec', 30);
assert.strictEqual(G.active(n2).length, 4);

// შეთავაზება მე-5 ლეველზე
var g = fresh();
assert.strictEqual(G.pendingSuggestion(g), null);
g.xp = 400;
assert.strictEqual(G.pendingSuggestion(g).key, 'plank');
G.answerSuggestion(g, 'plank', true);
assert.strictEqual(g.exercises.length, 4);
assert.strictEqual(G.pendingSuggestion(g), null);

// თარიღები
assert.strictEqual(G.addDays('2026-02-28', 1), '2026-03-01');
assert.strictEqual(G.addDays('2026-12-31', 1), '2027-01-01');

// ---------- ნაწილ-ნაწილ დავალება ----------
var none = function () { return 1; };   // ფარული ქვესტი არ ჩნდება
var always = function () { return 0; }; // ფარული ქვესტი ყოველთვის ჩნდება
function partsState() {
  return G.newState('2026-01-05', [ // ორშაბათი
    { name: 'აჯიმანია', unit: 'reps', min: 100, parts: true },
    { name: 'პრესი', unit: 'reps', min: 40 }
  ]);
}
var q = partsState(), pid = q.exercises[0].id;
assert.strictEqual(G.logPart(q, pid, 30), 0);
assert.strictEqual(q.today[pid], 30);
assert.strictEqual(G.logPart(q, pid, 30), 0);
assert.strictEqual(G.logPart(q, pid, 40), 25);       // 100 მიღწეულია: 50/2
assert.strictEqual(G.logPart(q, pid, 5), 10);        // გაზრდა: 20/2, მხოლოდ ერთხელ
assert.strictEqual(G.logPart(q, pid, 5), 0);
assert.strictEqual(G.logPart(q, q.exercises[1].id, 5), 0, 'ჩვეულებრივ ვარჯიშზე არ მუშაობს');
G.confirm(q, q.exercises[1].id, 40);
assert.ok(G.dailyComplete(q));
G.rollover(q, '2026-01-06', none);
assert.strictEqual(q.exercises[0].min, 110);
assert.strictEqual(q.streak, 1);

// დაუმთავრებელი ნაწილ-ნაწილ დავალება ჯარიმდება დღის ბოლოს
var q2 = partsState(); q2.xp = 100;
G.logPart(q2, q2.exercises[0].id, 30);
assert.strictEqual(q2.xp, 100);
G.rollover(q2, '2026-01-06', none);
assert.strictEqual(q2.xp, 100 - 11 - 15);            // ceil(15*0.7)=11 და ჩაუწერელი პრესი 15
assert.strictEqual(q2.history[0].status, 'partial');
assert.strictEqual(q2.exercises[0].min, 100);

// რეჟიმის შეცვლა დაწყებულ ვარჯიშზე არ შეიძლება
var q3 = partsState();
assert.ok(G.setParts(q3, q3.exercises[1].id, true));
G.logPart(q3, q3.exercises[1].id, 5);
assert.ok(!G.setParts(q3, q3.exercises[1].id, false));

// ---------- კვირის ბოსი ----------
var b = partsState(), bx = b.exercises[0].id, by = b.exercises[1].id;
assert.strictEqual(b.boss.status, 'ready');
assert.strictEqual(b.boss.exId, bx);
assert.strictEqual(b.boss.items[0].target, 1000);     // 100 × 10
assert.strictEqual(G.logQuest(b, 'boss', 0, 50), 0, 'დაწყებამდე არ იწერება');
G.logPart(b, bx, 30);
assert.strictEqual(b.boss.items[0].done, 0);
assert.ok(G.startBoss(b));
assert.strictEqual(b.boss.until, '2026-01-11');       // 7 დღე დაწყების დღის ჩათვლით
assert.strictEqual(b.boss.items[0].done, 30, 'დღეს უკვე გაკეთებული ეთვლება');
assert.strictEqual(G.bossDaysLeft(b), 7);
assert.strictEqual(G.logPart(b, bx, 70), 25);         // დღიური ჩანაწერი ბოსსაც აკლდება
assert.strictEqual(b.boss.items[0].done, 100);
G.confirm(b, by, 40);                                 // სხვა ვარჯიში ბოსს არ ეთვლება
assert.strictEqual(b.boss.items[0].done, 100);
assert.strictEqual(G.logQuest(b, 'boss', 0, 400), 0); // პირდაპირ დამატება
assert.strictEqual(b.boss.items[0].done, 500);
G.rollover(b, '2026-01-06', none);
assert.strictEqual(b.boss.status, 'active', 'ბოსი დღეებს შორის გრძელდება');
assert.strictEqual(G.bossDaysLeft(b), 6);
G.logPart(b, bx, 100);
assert.strictEqual(b.boss.items[0].done, 600);
assert.strictEqual(G.logQuest(b, 'boss', 0, 400), 60);
assert.strictEqual(b.boss.status, 'won');
assert.ok(b.titles.indexOf('b1') >= 0);
assert.ok(!G.startBoss(b));
G.confirm(b, by, 40);
G.rollover(b, '2026-01-11', none);                    // ვადის ბოლო დღე: მოგებული ჯერ ჩანს
assert.strictEqual(b.boss.status, 'won');
G.rollover(b, '2026-01-12', none);                    // ვადის შემდეგ: ახალი ბოსი, სხვა ვარჯიში
assert.strictEqual(b.boss.status, 'ready');
assert.strictEqual(b.boss.exId, by);

// ერთჯერადი ჩაწერაც (არა ნაწილ-ნაწილ) ეთვლება ბოსს
var b3 = G.newState('2026-01-05', [{ name: 'აჯიმანია', unit: 'reps', min: 30 }]);
assert.strictEqual(b3.boss.items[0].target, 300);
G.startBoss(b3);
G.confirm(b3, 'e1', 30);
assert.strictEqual(b3.boss.items[0].target - b3.boss.items[0].done, 270);

// ვადაში ვერ დამარცხებული ბოსი: წაგება და ჯარიმა ბოლო დღის დახურვისას
var b2 = partsState(); b2.xp = 5000;
G.startBoss(b2); G.logQuest(b2, 'boss', 0, 10);
G.rollover(b2, '2026-01-11', none);
assert.strictEqual(b2.boss.status, 'active');
assert.strictEqual(G.bossDaysLeft(b2), 1);
G.logPart(b2, b2.exercises[0].id, 5);
G.rollover(b2, '2026-01-12', none);
assert.ok(b2.news.some(function (x) { return x.kind === 'bad' && x.text.indexOf('ბოსი') >= 0; }));
assert.ok(b2.history[0].extras.indexOf('კვირის ბოსთან წაგება') >= 0);
assert.strictEqual(b2.boss.status, 'ready', 'წაგების შემდეგ ახალი ბოსი');

// ---------- ფარული ქვესტი ----------
var h = partsState();
assert.strictEqual(h.hidden, null);
G.rollover(h, '2026-01-06', always);
assert.strictEqual(h.hidden.items[0].target, 100);   // მთელი მინიმუმი კიდევ ერთხელ
assert.strictEqual(G.logQuest(h, 'hidden', 0, 99), 0);
assert.strictEqual(G.logQuest(h, 'hidden', 0, 1), 20);
assert.strictEqual(h.stats.hidden, 1);
G.rollover(h, '2026-01-07', none);
assert.strictEqual(h.hidden, null);

// ---------- რანგის გამოცდა ----------
var r = partsState();
assert.ok(!G.canExam(r));
r.xp = 900;                                          // ლეველი 10
assert.ok(G.canExam(r));
assert.ok(G.startExam(r));
assert.deepStrictEqual(r.exam.items.map(function (i) { return i.target; }), [100, 40]);
assert.strictEqual(G.logQuest(r, 'exam', 0, 100), 0);
assert.strictEqual(r.rank, 0);
assert.strictEqual(G.logQuest(r, 'exam', 1, 40), 50);
assert.strictEqual(r.rank, 1);
assert.ok(r.titles.indexOf('k1') >= 0);
assert.ok(!G.canExam(r));
r.xp = 5000;                                         // ლეველი 51: მხოლოდ შემდეგი რანგი იხსნება
G.confirm(r, r.exercises[1].id, 40);
G.rollover(r, '2026-01-06', none);
assert.ok(G.canExam(r));
G.startExam(r);
assert.deepStrictEqual(r.exam.items.map(function (i) { return i.target; }), [125, 50], 'მეორე გამოცდა უფრო რთულია');
G.confirm(r, r.exercises[1].id, 40);
G.rollover(r, '2026-01-07', none);                   // ვერ ჩაბარდა: რანგი იგივე, თავიდან ცდა
assert.strictEqual(r.rank, 1);
assert.strictEqual(r.exam, null);
assert.ok(G.canExam(r));

// ---------- ტიტულები ----------
var t = partsState();
assert.deepStrictEqual(t.titles, ['start']);
for (var di = 6; di <= 8; di++) {
  G.logPart(t, t.exercises[0].id, t.exercises[0].min);
  G.confirm(t, t.exercises[1].id, t.exercises[1].min);
  G.rollover(t, '2026-01-0' + di, none);
}
assert.ok(t.titles.indexOf('s3') >= 0);
assert.ok(t.news.some(function (x) { return x.text.indexOf('მტკიცე ნაბიჯი') >= 0; }));
G.setTitle(t, 's3');
assert.strictEqual(G.titleName(t), 'მტკიცე ნაბიჯი');
G.setTitle(t, 's100');
assert.strictEqual(t.title, 's3', 'გაუხსნელი ტიტული არ აირჩევა');
t.stats.reps = 999; G.logPart(t, t.exercises[0].id, 1);
assert.ok(t.titles.indexOf('r1000') >= 0);

// ---------- ძველი შენახული მონაცემები ----------
var old = { v: 1, day: '2026-01-05', xp: 250, streak: 4, missStreak: 0,
  exercises: [{ id: 'e1', name: 'აჯიმანია', unit: 'reps', min: 10, start: '2026-01-01' }],
  today: { e1: 10 }, dayDelta: 50, history: [], offered: [], notice: null, nextId: 2 };
G.migrate(old);
assert.strictEqual(old.xp, 250);
assert.strictEqual(old.today.e1, 10);
assert.strictEqual(old.rank, 0);
assert.strictEqual(old.boss.items[0].target, 100);
var stale = { v: 2, day: '2026-01-05', xp: 0, streak: 0, missStreak: 0, nextId: 2, history: [],
  exercises: [{ id: 'e1', name: 'აჯიმანია', unit: 'reps', min: 10, start: '2026-01-01' }],
  boss: { week: '2026-01-05', status: 'ready', day: null, items: [{ name: 'აჯიმანია', unit: 'reps', target: 30, done: 0 }] } };
G.migrate(stale);
assert.strictEqual(stale.boss.items[0].target, 100, 'ძველი ფორმულით შექმნილი ბოსი ახლდება');
assert.strictEqual(stale.boss.exId, 'e1');
assert.ok(old.titles.indexOf('s3') >= 0 && old.news.length === 0);
G.rollover(old, '2026-01-06', none);
assert.strictEqual(old.streak, 5);

assert.strictEqual(G.weekStart('2026-01-11'), '2026-01-05');
assert.strictEqual(G.weekStart('2026-01-05'), '2026-01-05');

console.log('ყველა ტესტი გავიდა');
