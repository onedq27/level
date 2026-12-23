// რომელი ეკრანი ჩანს ახლა.
import { viewSetup } from './view-setup.js';
import { viewToday } from './view-today.js';
import { viewHistory } from './view-history.js';
import { viewExercises } from './view-exercises.js';
import { viewTitles } from './view-titles.js';
import { store, sync } from './store.js';
import { app, tabs } from './dom.js';

export function render() {
  sync();
  document.documentElement.dataset.rank = store.state ? store.state.rank : 0;  // რანგის ფერი
  tabs.hidden = !store.state;
  if (!store.state) { app.innerHTML = viewSetup(); return; }
  app.innerHTML = store.tab === 'history' ? viewHistory()
    : store.tab === 'exercises' ? viewExercises()
    : store.tab === 'titles' ? viewTitles() : viewToday();
  Array.prototype.forEach.call(tabs.children, function (b) {
    b.classList.toggle('on', b.dataset.tab === store.tab);
  });
}
