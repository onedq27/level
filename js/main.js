// აპის გაშვება.
import { store, today } from './ui/store.js';
import { render } from './ui/render.js';
import './ui/actions.js';
import './ui/pwa.js';

// აპში დაბრუნებისას: თუ ახალი დღე დადგა, ეკრანი ახლდება.
document.addEventListener('visibilitychange', function () {
  if (!document.hidden && store.state && today() > store.state.day) render();
});

render();
