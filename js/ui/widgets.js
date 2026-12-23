// პატარა განმეორებადი ნაწილები: რიცხვის ამრჩევი, პროგრესის ხაზი, ქულების ნიშანი.
import { amount, signed } from './format.js';
import { store } from './store.js';

// რიცხვის ამრჩევი: − [რიცხვი] +
export function val(key, def) { return (key in store.drafts) ? store.drafts[key] : def; }
export function stepper(key, def) {
  var attrs = ' data-key="' + key + '" data-def="' + def + '"';
  return '<div class="stepper">' +
    '<button data-act="dec"' + attrs + ' aria-label="ნაკლები">−</button>' +
    '<input type="number" inputmode="numeric" min="0" data-draft="' + key + '" value="' + val(key, def) + '">' +
    '<button data-act="inc"' + attrs + ' aria-label="მეტი">+</button></div>';
}
export function progress(done, target, unit) {
  var left = Math.max(0, target - done);
  return '<div class="prog"><span>გაკეთებულია <b>' + amount(done, unit) + '</b> / ' + target + '</span>' +
    '<span>' + (left ? 'დარჩა <b>' + amount(left, unit) + '</b>' : 'მზადაა') + '</span></div>' +
    '<div class="bar sm"><i style="width:' + Math.min(100, Math.round(done / target * 100)) + '%"></i></div>';
}

// ქულების ნიშანი ბარათის მარჯვენა მხარეს: ყოველთვის ქულებია, არასდროს გამეორებები.
export function pts(n, got) {
  return '<div class="pts ' + (n < 0 ? 'bad' : got ? 'got' : 'wait') + '"><b>' + (got && n >= 0 ? '✓ ' : '') + signed(n) +
    '</b><small>ქულა</small></div>';
}
