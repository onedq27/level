// „ტიტულები" ეკრანი: სტატისტიკა და ტიტულების სია.
import { esc } from './format.js';
import { store } from './store.js';
import * as Game from '../game/index.js';

export function viewTitles() {
  var st = store.state.stats;
  var next = Game.nextRankLevel(store.state);
  var list = Game.TITLES.map(function (t) {
    var own = store.state.titles.indexOf(t.key) >= 0;
    var on = store.state.title === t.key;
    return '<div class="card' + (on ? ' done' : '') + (own ? '' : ' locked') + '"><div class="row"><div>' +
      '<div class="name">' + esc(t.name) + '</div><div class="min">' + esc(t.desc) + '</div></div>' +
      (on ? '<div class="result plus">✓</div>'
        : own ? '<button class="btn sm" data-act="title" data-key="' + t.key + '">არჩევა</button>'
        : '<div class="min">დაკეტილია</div>') + '</div></div>';
  }).join('');
  return '<h1>ტიტულები</h1>' +
    '<div class="card"><div class="drow first"><span>რანგი</span><b>' + Game.RANKS[store.state.rank] + '</b></div>' +
    '<div class="drow"><span>შემდეგი რანგის გამოცდა</span><b>' + (next === null ? '—' : next + ' ლეველზე') + '</b></div>' +
    '<div class="drow"><span>საუკეთესო სერია</span><b>' + st.bestStreak + ' დღე</b></div>' +
    '<div class="drow"><span>ჯამური გამეორებები</span><b>' + st.reps + '</b></div>' +
    '<div class="drow"><span>დამარცხებული ბოსები</span><b>' + st.boss + '</b></div>' +
    '<div class="drow"><span>ფარული ქვესტები</span><b>' + st.hidden + '</b></div></div>' +
    '<h2>გახსნილია ' + store.state.titles.length + ' / ' + Game.TITLES.length + '</h2>' + list;
}
