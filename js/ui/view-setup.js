// პირველი გაშვების ეკრანი და „ახალი ვარჯიშის" ფორმა.
import { esc } from './format.js';
import { store } from './store.js';

export function viewSetup() {
  var rows = store.setup.map(function (e, i) {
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
    '<button class="btn gold" data-act="start"' + (store.setup.length ? '' : ' disabled') + '>დაწყება</button>';
}

export function formAdd(act) {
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
