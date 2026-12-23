// აპის მეხსიერება: შენახული პროგრესი და ეკრანის დროებითი მდგომარეობა.
import * as Game from '../game/index.js';

export const KEY = 'level-app-state';

// საწყისი ვარჯიშები: პირველ გაშვებაზე და „ყველაფრის თავიდან დაწყების" შემდეგ
export function defaults() {
  return ['აჯიმანია', 'პრესი', 'ფეხის ვარჯიშები', 'ჰანტელით ხელების ვარჯიშები'].map(function (name) {
    return { name: name, unit: 'reps', min: 20, parts: true };
  });
}

export const store = {
  state: load(),                                  // შენახული პროგრესი; null = ჯერ არ დაწყებულა
  tab: 'today',                                   // რომელი გვერდია გახსნილი
  drafts: {},                                     // ჯერ ჩაუწერელი რიცხვები ბარათებში
  cal: { month: null, filter: '', day: null },    // ისტორიის კალენდრის მდგომარეობა
  setup: defaults()                               // პირველი გაშვების ფორმა
};

function load() {
  try {
    var s = JSON.parse(localStorage.getItem(KEY));
    return s ? Game.migrate(s) : null;
  } catch (e) { return null; }
}

export function save() { localStorage.setItem(KEY, JSON.stringify(store.state)); }

export function today() { return Game.dayStr(new Date()); }

// ახალი დღე თუ დადგა, გასულ დღეებს ხურავს (ჯარიმები, ახალი მინიმუმები).
export function sync() {
  if (!store.state) return;
  var t = today();
  if (t > store.state.day) {
    Game.rollover(store.state, t);
    store.drafts = {};
    save();
  }
}
