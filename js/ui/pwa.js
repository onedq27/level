// ტელეფონზე დაყენებული აპის საქმეები: ეკრანის სიმაღლე და ოფლაინ რეჟიმი.
// iPhone-ზე ხატულიდან გახსნილ აპში გვერდის სიმაღლე ეკრანზე მოკლე გამოდის
// (ზედა სტატუს-ზოლის ზომით), ამიტომ სიმაღლეს ეკრანის ნამდვილი ზომიდან ვიღებთ.
if (navigator.standalone) {
  var fit = function () {
    var portrait = window.innerHeight >= window.innerWidth;
    var h = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
    document.documentElement.style.setProperty('--screen-h', h + 'px');
    document.documentElement.classList.add('standalone');
  };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
}

if ('serviceWorker' in navigator) {
  // ახალი ვერსია რომ ჩაირთვება, გვერდი ერთხელ თავისით განახლდება
  var hadWorker = !!navigator.serviceWorker.controller;
  var reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadWorker || reloaded) return;
    reloaded = true;
    location.reload();
  });
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').then(function (reg) { reg.update(); });
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    navigator.serviceWorker.getRegistration().then(function (reg) { if (reg) reg.update(); });
  });
}
