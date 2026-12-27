/* Home page: starts the clips when they are on screen and draws the closing map lines once. The page is complete without it. */
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var net = navigator.connection || {};
  if (calm || !('IntersectionObserver' in window)) return;
  if (!net.saveData) {
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (!e.isIntersecting) { v.pause(); return; }
        if (!v.currentSrc && !v.src) v.src = window.innerWidth < 700 && v.dataset.tall ? v.dataset.tall : v.dataset.src;
        var p = v.play(); if (p) p.catch(function () {});           /* if a phone refuses to play it, the photo stays */
      });
    }, { rootMargin: '120px' });
    [].forEach.call(document.querySelectorAll('video[data-src]'), function (v) {
      v.muted = true;
      v.addEventListener('playing', function () { v.classList.add('is-on'); });
      seen.observe(v);
    });
  }
  var map = document.getElementById('night-map');
  if (map && map.getBoundingClientRect().top > window.innerHeight) {
    map.classList.add('is-waiting');
    var once = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      once.disconnect(); map.classList.add('is-drawing'); map.classList.remove('is-waiting');
    }, { threshold: 0.2 });
    once.observe(map);
  }
})();
