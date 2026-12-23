// ტექსტის და რიცხვების ფორმატირება.
export function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
export function amount(n, unit) { return n + (unit === 'sec' ? ' წმ' : ''); }
export function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }
export function cls(n) { return n > 0 ? 'plus' : n < 0 ? 'minus' : 'muted'; }
export function niceDay(str) {
  var p = str.split('-');
  return (+p[2]) + '.' + p[1] + '.' + p[0];
}
