// გაშვება: node test.js
var G = require('./game.js');
var assert = require('assert');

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

console.log('ყველა ტესტი გავიდა');
