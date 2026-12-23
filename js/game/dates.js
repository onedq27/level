// თარიღები ინახება ტექსტად: "2026-12-23".
export function pad(n) { return n < 10 ? '0' + n : '' + n; }

export function dayStr(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

export function parseDay(str) {
  var p = str.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2], 12);
}

export function addDays(str, n) {
  var d = parseDay(str);
  d.setDate(d.getDate() + n);
  return dayStr(d);
}

// კვირის პირველი დღე (ორშაბათი)
export function weekStart(str) {
  return addDays(str, -((parseDay(str).getDay() + 6) % 7));
}
