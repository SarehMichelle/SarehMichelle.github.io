/* Home page: keeps the menu bar in view, turns the testimonials and draws the closing map lines once. The page is complete without it. */
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var box = document.getElementById('quotes');
  if (box) {
    var EVERY = 15000;                                   /* long enough to read the longest quote */
    var row = box.querySelector('.reel-row'), bar = box.querySelector('.turn'), count = box.querySelector('.count');
    var cards = row.children, at = 0, timer = 0, stopped = calm, over = false, seen = false;
    var label = function () { count.textContent = (at + 1) + ' of ' + cards.length; };
    var go = function (n) { at = (n + cards.length) % cards.length; row.scrollTo({ left: row.clientWidth * at, behavior: calm ? 'auto' : 'smooth' }); label(); };
    var wait = function () { clearInterval(timer); if (!stopped && !over && seen) timer = setInterval(function () { go(at + 1); }, EVERY); };
    var stop = function () { stopped = true; wait(); };
    bar.hidden = false; label();
    count.setAttribute('aria-live', 'off');
    bar.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (!b) return; stop(); count.setAttribute('aria-live', 'polite'); go(at + Number(b.getAttribute('data-go'))); });
    row.addEventListener('keydown', function (e) { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); stop(); go(at + (e.key === 'ArrowRight' ? 1 : -1)); });
    row.addEventListener('pointerdown', stop); row.addEventListener('touchstart', stop, { passive: true }); box.addEventListener('focusin', stop);
    var rest = 0;                                        /* after a swipe settles, count from the card on screen */
    row.addEventListener('scroll', function () { clearTimeout(rest); rest = setTimeout(function () { at = Math.round(row.scrollLeft / row.clientWidth); label(); }, 160); }, { passive: true });
    box.addEventListener('mouseenter', function () { over = true; wait(); }); box.addEventListener('mouseleave', function () { over = false; wait(); });
    window.addEventListener('resize', function () { row.scrollTo({ left: row.clientWidth * at, behavior: 'auto' }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; wait(); }, { threshold: 0.3 }).observe(box);
  }
  /* The menu bar follows the visitor once the first quote button is above the screen */
  var bar1 = document.querySelector('.site-header'), first = document.querySelector('.hero-film .actions .btn');
  if (bar1 && first && 'IntersectionObserver' in window) new IntersectionObserver(function (es) {
    var e = es[es.length - 1], gone = !e.isIntersecting && e.boundingClientRect.bottom <= 0;
    bar1.classList.toggle('is-following', gone); bar1.classList.toggle('on-film', !gone);
  }).observe(first);
  var map = document.getElementById('night-map');
  if (!calm && map && 'IntersectionObserver' in window && map.getBoundingClientRect().top > window.innerHeight) {
    map.classList.add('is-waiting');
    var once = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      once.disconnect(); map.classList.add('is-drawing'); map.classList.remove('is-waiting');
    }, { threshold: 0.2 });
    once.observe(map);
  }
})();
