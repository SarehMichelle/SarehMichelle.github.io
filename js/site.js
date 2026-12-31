/* OutVenture Media site script: tracking, navigation, hero, media, forms. No dependencies. */
(function () {
  'use strict';
  var OV = window.OV || {};
  var ROOT = document.documentElement.getAttribute('data-root') || '/';
  var IDX = OV.preview ? 'index.html' : '';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.dataLayer = window.dataLayer || [];

  /* ---------- Tracking: one call for every event ---------- */
  function track(event, params) {
    params = params || {};
    var payload = { event: event };
    for (var k in params) payload[k] = params[k];
    window.dataLayer.push(payload);
    if (!OV.gtm) {
      if (typeof window.gtag === 'function') window.gtag('event', event, params);
      if (typeof window.fbq === 'function' && event === 'generate_lead') window.fbq('track', 'Lead', { content_name: params.form_name });
    }
  }
  window.ovTrack = track;
  var ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'msclkid'];
  function store(key, val) { try { if (val === undefined) return window.sessionStorage.getItem(key); window.sessionStorage.setItem(key, val); } catch (e) { return null; } }
  (function () {
    var q = new URLSearchParams(window.location.search), found = {};
    ATTR_KEYS.forEach(function (k) { if (q.get(k)) found[k] = q.get(k); });
    if (Object.keys(found).length && !store('ov_attr')) store('ov_attr', JSON.stringify(found));
    if (!store('ov_landing')) { store('ov_landing', window.location.pathname); store('ov_referrer', document.referrer || 'direct'); }
  })();
  function attribution() {
    var out = {};
    try { var a = JSON.parse(store('ov_attr') || '{}'); for (var k in a) out[k] = a[k]; } catch (e) {}
    out.landing_page = store('ov_landing') || ''; out.referrer = store('ov_referrer') || ''; out.submitted_from = window.location.pathname;
    return out;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a,button'); if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.hasAttribute('data-cta')) track('cta_click', { cta_text: a.textContent.trim().slice(0, 80), cta_location: a.getAttribute('data-cta'), link_url: href });
    if (href.indexOf('mailto:') === 0) track('click_email', { link_url: href.replace('mailto:', '') });
    else if (href.indexOf('tel:') === 0) track('click_phone', { link_url: href.replace('tel:', '') });
    else if (a.hasAttribute('data-social')) track('click_social', { network: a.getAttribute('data-social'), link_url: href });
    else if (a.classList.contains('tile')) track('portfolio_open', { project: a.getAttribute('href') });
    else if (a.classList.contains('reel')) track('reel_open', { link_url: href });
  });

  /* ---------- Navigation ---------- */
  var toggle = document.querySelector('.menu-toggle'), nav = document.getElementById('site-nav'), header = document.querySelector('.site-header');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); toggle.textContent = open ? 'Close' : 'Menu';
      if (header) header.classList.toggle('menu-open', open);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.textContent = 'Menu'; toggle.focus(); }
    });
  }

  /* ---------- Portfolio in the menu: opens by click, tap, keyboard, or a mouse resting on it ---------- */
  [].forEach.call(document.querySelectorAll('.nav-group'), function (g) {
    var b = g.querySelector('.nav-drop'), timer = null, byMouse = false;
    if (!b) return;
    g.classList.add('is-ready');
    var isOpen = function () { return g.classList.contains('is-open'); };
    var set = function (on) { window.clearTimeout(timer); g.classList.toggle('is-open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); if (!on) byMouse = false; };
    g.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; window.clearTimeout(timer); if (!isOpen()) { set(true); byMouse = true; } });
    g.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && byMouse) timer = window.setTimeout(function () { set(false); }, 220); });
    /* a click while the mouse has it open keeps it open; the next click closes it */
    b.addEventListener('click', function () { if (isOpen() && byMouse) byMouse = false; else set(!isOpen()); });
    g.addEventListener('focusout', function (e) { if (e.relatedTarget && !g.contains(e.relatedTarget)) set(false); });
    document.addEventListener('pointerdown', function (e) { if (isOpen() && !g.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { var back = g.contains(document.activeElement); set(false); if (back) b.focus(); } });
  });

  /* ---------- The O: icons, swell, and the O that opens onto a photo. All of it is visible without this. ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var movers = [].slice.call(document.querySelectorAll('.icon, .swell'));
    var mio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) en.target.classList.remove('is-waiting'); en.target.classList.toggle('is-moving', en.isIntersecting); });
    }, { threshold: 0.05 });
    movers.forEach(function (m) {
      /* only icons still below the screen get an entrance, so nothing a visitor is reading disappears */
      if (m.classList.contains('icon') && m.getBoundingClientRect().top > window.innerHeight) m.classList.add('is-waiting');
      mio.observe(m);
    });
  }
  var oo = document.getElementById('o-open');
  if (oo && 'IntersectionObserver' in window) {
    var art = oo.querySelector('.o-open-art'), parts = [].slice.call(art.querySelectorAll('.part')), T = 0, going = false, prev = 0, END = 4.6;
    var ez = function (t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var paint = function () {
      var split = reduce ? 1 : ez((T - 0.7) / 1.5), zoom = reduce ? 1 : ez((T - 1.6) / 2.8), W = oo.clientWidth, H = oo.clientHeight;
      var small = Math.min(W, H) * 0.78 / 200, big = Math.hypot(W, H) / 112, u = small * Math.pow(big / small, zoom);
      art.setAttribute('viewBox', [100 - W / u / 2, 100 - H / u / 2, W / u, H / u].join(' '));
      parts.forEach(function (p, i) {
        var m = ez(split * 1.5 - (3 - i) * 0.16);
        if (i) p.setAttribute('transform', 'translate(0 ' + ([0, 185, 135, 85][i] * m).toFixed(1) + ')'); else p.setAttribute('opacity', (1 - m).toFixed(2));
      });
      oo.classList.toggle('is-open', zoom > 0.999);
      oo.classList.toggle('is-wide', zoom > 0.2);   /* the portfolio button on the photo shows from here */
    };
    var step = function (now) { if (!going) return; T += Math.max(0, Math.min(0.05, (now - prev) / 1000)); prev = now; paint(); if (T < END) window.requestAnimationFrame(step); else going = false; };
    paint(); oo.classList.add('is-drawn');
    window.addEventListener('resize', paint);
    if (!reduce) new IntersectionObserver(function (es) {
      var r = es[es.length - 1].intersectionRatio;
      if (r === 0) { going = false; T = 0; paint(); }                         /* closes again once it is off screen */
      else if (r >= 0.45 && !going && T < END) { going = true; prev = window.performance.now(); window.requestAnimationFrame(step); }
    }, { threshold: [0, 0.45, 0.6] }).observe(oo);
  }

  /* ---------- Reel scrollers: play in view, pause out of view, arrow buttons ---------- */
  var reelVideos = [].slice.call(document.querySelectorAll('.reel video'));
  if (reelVideos.length && 'IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { var v = en.target; if (en.isIntersecting && !reduce) { v.play().catch(function () {}); } else { v.pause(); } });
    }, { threshold: 0.6 });
    reelVideos.forEach(function (v) { rio.observe(v); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-scroll]'); if (!b) return;
    var el = document.getElementById(b.getAttribute('data-scroll')); if (!el) return;
    el.scrollBy({ left: (el.clientWidth * 0.8) * parseInt(b.getAttribute('data-dir'), 10), behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- Film embeds: click to load ---------- */
  function embedUrl(url) {
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
    if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0&modestbranding=1';
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1&dnt=1';
    return url;
  }
  document.addEventListener('click', function (e) {
    var p = e.target.closest('.film .play'); if (!p) return;
    var fig = p.closest('.film'), url = fig.getAttribute('data-film');
    var f = document.createElement('iframe');
    f.src = embedUrl(url); f.allow = 'autoplay; fullscreen; picture-in-picture'; f.setAttribute('allowfullscreen', ''); f.title = p.getAttribute('aria-label') || 'Film';
    fig.appendChild(f); p.remove();
    track('film_play', { film_url: url });
  });

  /* ---------- Lightbox ---------- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img'), last = null;
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-lightbox]');
      if (a) { e.preventDefault(); lbImg.src = a.getAttribute('href'); lbImg.alt = a.querySelector('img').alt; lb.classList.add('is-open'); last = a; lb.querySelector('button').focus(); }
      if (e.target.closest('[data-close]') || e.target === lb) { lb.classList.remove('is-open'); lbImg.src = ''; if (last) last.focus(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('is-open')) { lb.classList.remove('is-open'); if (last) last.focus(); } });
  }

  /* ---------- Portfolio filters (shown once there are enough projects) ---------- */
  var filters = document.querySelector('.filters');
  if (filters) {
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]'); if (!b) return;
      var f = b.getAttribute('data-filter');
      [].forEach.call(filters.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      [].forEach.call(document.querySelectorAll('#portfolio-grid .tile'), function (t) { t.hidden = f !== '' && (t.getAttribute('data-type') || '').indexOf(f) === -1; });
      track('portfolio_filter', { filter: f || 'all' });
    });
  }

  /* ---------- Inquiry form: one path, preselected from the page the visitor came from ---------- */
  var form = document.getElementById('inquiry-form');
  if (form) {
    var q = new URLSearchParams(window.location.search);
    var svc = q.get('service'), pkg = q.get('package');
    var map = { 'half-day-shoot': 'half-day-shoot', 'single-day-shoot': 'single-day-shoot', 'multi-day-production': 'multi-day-production', management: 'social-media-management', content: 'content-creation', full: 'content-creation,social-media-management', influencer: 'influencer-management' };
    if (svc && Object.prototype.hasOwnProperty.call(map, svc)) map[svc].split(',').forEach(function (s) { var box = form.querySelector('input[name="services"][data-slug="' + s + '"]'); if (box) box.checked = true; });
    var plans = { management: 'Social media management', full: 'Full service', content: 'Content creation', custom: 'Large operators and destinations, custom quote' };
    if (pkg && Object.prototype.hasOwnProperty.call(plans, pkg)) {
      var plan = plans[pkg];
      form.querySelector('#f-package').value = plan;
      var picked = document.getElementById('f-picked');
      if (picked) { picked.textContent = 'You picked ' + plan + '.'; picked.hidden = false; }
    }
    if (svc === 'management' || svc === 'content' || svc === 'full') { var sb = document.getElementById('f-submit'); if (sb) sb.textContent = 'Apply for services'; }
    /* Each missed or mistyped answer says what's wrong, right under its field, and clears once it's fixed */
    var asks = { name: 'Add your name.', business: 'Add your business name.', email: 'Add your email so we can reply.', operation: 'Add your type of business.', location: 'Add your location.' };
    var check = function (f) {
      var v = f.value.trim(), say = !v ? asks[f.name] || 'Add an answer here.' : f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'Check your email. It should look like name@business.com.' : '';
      var id = f.id + '-error', note = document.getElementById(id);
      if (!note) { note = document.createElement('p'); note.className = 'field-error'; note.id = id; f.parentNode.appendChild(note); f.setAttribute('aria-describedby', id); }
      note.textContent = say;
      f.setAttribute('aria-invalid', say ? 'true' : 'false');
      return !say;
    };
    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') !== 'true') return;
      if (check(e.target) && !form.querySelector('[aria-invalid="true"]')) form.querySelector('.form-error').textContent = '';
    });
    var started = false;
    form.addEventListener('input', function () { if (!started) { started = true; track('form_start', { form_name: 'inquiry' }); } });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = form.querySelector('.form-error'), first = null;
      [].forEach.call(form.querySelectorAll('[required]'), function (f) { if (!check(f) && !first) first = f; });
      if (first) { err.textContent = 'This hasn\'t sent yet. Check the answers marked in orange above.'; first.focus(); return; }
      err.textContent = '';
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = data[k] ? data[k] + ', ' + v : v; });
      var attr = attribution(); for (var k in attr) data['source_' + k] = attr[k];
      data._subject = 'New inquiry: ' + data.name + ' at ' + data.business;
      data._replyto = data.email;
      var btn = form.querySelector('[type="submit"]'); btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = 'Sending';
      var done = function () {
        track('generate_lead', { form_name: 'inquiry', services: data.services || 'not chosen', timing: data.timing || '' });
        store('ov_lead_name', (data.name || '').split(' ')[0]);
        window.location.href = ROOT + 'thanks/' + IDX + '?form=inquiry';
      };
      if (OV.preview) { done(); return; }
      fetch(OV.formspree, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); done(); })
        .catch(function () { err.textContent = 'Your inquiry did not send. Check your connection and try again, or email ' + OV.email + '.'; btn.disabled = false; btn.textContent = btn.dataset.label; track('form_error', { form_name: 'inquiry' }); });
    });
  }
  var hello = document.getElementById('thanks-name');
  if (hello) { var n = store('ov_lead_name'); if (n) hello.textContent = ', ' + n; }
})();
