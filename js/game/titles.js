// ტიტულები: სია, გახსნა და არჩევა.
export const TITLES = [
  { key: 'start', name: 'დამწყები', desc: 'გზის დასაწყისი', test: function () { return true; } },
  { key: 's3', name: 'მტკიცე ნაბიჯი', desc: '3 სრული დღე ზედიზედ', test: function (s) { return s.stats.bestStreak >= 3; } },
  { key: 's7', name: 'რკინის ნება', desc: '7 სრული დღე ზედიზედ', test: function (s) { return s.stats.bestStreak >= 7; } },
  { key: 's30', name: 'შეუჩერებელი', desc: '30 სრული დღე ზედიზედ', test: function (s) { return s.stats.bestStreak >= 30; } },
  { key: 's100', name: 'ცოცხალი ლეგენდა', desc: '100 სრული დღე ზედიზედ', test: function (s) { return s.stats.bestStreak >= 100; } },
  { key: 'r1000', name: 'ათასიანი', desc: 'ჯამში 1 000 გამეორება', test: function (s) { return s.stats.reps >= 1000; } },
  { key: 'r10000', name: 'ათი ათასის პატრონი', desc: 'ჯამში 10 000 გამეორება', test: function (s) { return s.stats.reps >= 10000; } },
  { key: 'b1', name: 'ბოსის მომრევი', desc: 'დაამარცხე კვირის ბოსი', test: function (s) { return s.stats.boss >= 1; } },
  { key: 'b5', name: 'ბოსებზე მონადირე', desc: 'დაამარცხე 5 ბოსი', test: function (s) { return s.stats.boss >= 5; } },
  { key: 'h5', name: 'საიდუმლოს მაძიებელი', desc: 'შეასრულე 5 ფარული ქვესტი', test: function (s) { return s.stats.hidden >= 5; } },
  { key: 'k1', name: 'D რანგის მებრძოლი', desc: 'ჩააბარე D რანგის გამოცდა', test: function (s) { return s.rank >= 1; } },
  { key: 'k2', name: 'C რანგის მებრძოლი', desc: 'ჩააბარე C რანგის გამოცდა', test: function (s) { return s.rank >= 2; } },
  { key: 'k3', name: 'B რანგის მებრძოლი', desc: 'ჩააბარე B რანგის გამოცდა', test: function (s) { return s.rank >= 3; } },
  { key: 'k4', name: 'A რანგის მებრძოლი', desc: 'ჩააბარე A რანგის გამოცდა', test: function (s) { return s.rank >= 4; } },
  { key: 'k5', name: 'S რანგის მებრძოლი', desc: 'ჩააბარე S რანგის გამოცდა', test: function (s) { return s.rank >= 5; } }
];

export function checkTitles(s, silent) {
  TITLES.forEach(function (t) {
    if (s.titles.indexOf(t.key) >= 0 || !t.test(s)) return;
    s.titles.push(t.key);
    if (!silent) s.news.push({ kind: 'good', text: 'ახალი ტიტული: ' + t.name });
  });
}

export function setTitle(s, key) {
  if (s.titles.indexOf(key) >= 0) s.title = key;
}

export function titleName(s) {
  var t = TITLES.filter(function (x) { return x.key === s.title; })[0];
  return t ? t.name : '';
}
