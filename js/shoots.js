/* Portfolio: opens a photo at full size and plays the short clips while they are in view. The page works without it. */
(function () {
  'use strict';
  var track = window.ovTrack || function () {};
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Photos ---------- */
  var shots = [].slice.call(document.querySelectorAll('[data-shot]'));
  var box = document.createElement('dialog');
  if (shots.length && box.showModal) {
    var at = 0, x0 = null;
    box.className = 'viewer'; box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML = '<p class="count" aria-live="polite"></p><img alt=""><button type="button" class="b">Back</button><button type="button" class="f">Next</button><button type="button" class="x">Close</button>';
    document.body.appendChild(box);
    var pic = box.querySelector('img'), count = box.querySelector('.count');
    var show = function (n) {
      at = (n + shots.length) % shots.length;
      pic.src = shots[at].href; pic.alt = shots[at].querySelector('img').alt;
      count.textContent = (at + 1) + ' of ' + shots.length;
      new Image().src = shots[(at + 1) % shots.length].href;
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-shot]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); show(shots.indexOf(a)); box.showModal(); box.querySelector('.f').focus();
      track('photo_open', { photo: a.getAttribute('href').split('/').pop() });
    });
    box.addEventListener('click', function (e) {
      if (e.target.closest('.f')) show(at + 1); else if (e.target.closest('.b')) show(at - 1); else if (e.target !== pic) box.close();
    });
    box.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
    box.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    box.addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); x0 = null; }, { passive: true });
    box.addEventListener('close', function () { pic.removeAttribute('src'); shots[at].focus(); });
  }

  /* ---------- Clips: silent, in view only, with a pause button ---------- */
  [].forEach.call(document.querySelectorAll('.clip video'), function (v) {
    var held = calm, b = document.createElement('button');
    b.type = 'button'; b.className = 'clip-toggle'; v.controls = false; v.muted = true;
    var say = function () { b.textContent = v.paused ? 'Play' : 'Pause'; };
    v.addEventListener('play', say); v.addEventListener('pause', say); say();
    var play = function () { var p = v.play(); if (p) p.catch(function () {}); };
    b.addEventListener('click', function () { held = !v.paused; if (v.paused) play(); else v.pause(); });
    v.parentNode.appendChild(b);
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) v.pause(); else if (!held) play(); }); }, { threshold: 0.4 }).observe(v);
  });
})();
