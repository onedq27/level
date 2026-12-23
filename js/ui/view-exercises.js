// „ვარჯიშები" ეკრანი: სია, დამატება, წესები.
import { esc, amount } from './format.js';
import { formAdd } from './view-setup.js';
import { store } from './store.js';
import * as Game from '../game/index.js';

export function viewExercises() {
  var list = store.state.exercises.map(function (e) {
    var later = e.start > store.state.day ? ' · ხვალიდან' : '';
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
