/* Reels to Reservations Scorecard: sends the form to the scoring workflow and draws the result. It holds no keys, only the workflow's address (OV.scorecard.endpoint). */
(function () {
  'use strict';
  var OV = window.OV || {}, SC = OV.scorecard || {};
  var form = document.getElementById('score-form'); if (!form) return;
  var start = document.getElementById('score-start'), what = document.getElementById('score-what'), wait = document.getElementById('score-wait'), out = document.getElementById('score-result');
  var waitH = document.getElementById('score-wait-h'), waitP = document.getElementById('score-wait-p');
  var opened = Date.now(), GIVE_UP = 95000;
  var firstH = waitH.textContent, firstP = waitP.textContent;
  function handoffAt() { return SC.handoff === undefined ? 10000 : SC.handoff; }
  function track(name, data) { if (window.ovTrack) window.ovTrack(name, data || {}); }

  /* ---------- Which part of the page shows ---------- */
  function show(state) {
    start.hidden = what.hidden = state !== 'form';
    wait.hidden = state !== 'wait' && state !== 'inbox';
    out.hidden = state !== 'result';
    wait.querySelector('.score-art').classList.toggle('score-art--live', state === 'wait');
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent('scorecard:state', { detail: state }));
  }

  /* ---------- Checking the answers ---------- */
  function cleanHandle(v) {
    v = v.trim().toLowerCase();
    var m = v.match(/instagram\.com\/([^/?#\s]+)/); if (m) v = m[1];
    return v.replace(/^@+/, '').replace(/[/?#].*$/, '').trim();
  }
  var asks = {
    handle: function (f) { var h = cleanHandle(f.value); return !h ? 'Add your Instagram handle.' : /^[a-z0-9._]{1,30}$/.test(h) && !/^(p|reels?|stories|explore|tv|accounts)$/.test(h) ? '' : 'Check your handle. It should look like @yourbusiness.'; },
    email: function (f) { var v = f.value.trim(); return !v ? 'Add your email so we can send your results.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Check your email. It should look like name@business.com.'; },
    avg_ticket_price: function (f) { var v = f.value.replace(/[$,\s]/g, ''); return !v || Number(v) > 0 ? '' : 'Add a number, like 150, or leave this blank.'; },
    consent: function (f) { return f.checked ? '' : 'Tick this box so we can email your results.'; }
  };
  function say(f, text) {
    var id = f.id + '-error', note = document.getElementById(id);
    if (!note) {
      note = document.createElement('p'); note.className = 'field-error'; note.id = id; f.closest('.field').appendChild(note);
      f.setAttribute('aria-describedby', ((f.getAttribute('aria-describedby') || '') + ' ' + id).trim());
    }
    note.textContent = text; f.setAttribute('aria-invalid', text ? 'true' : 'false');
    return !text;
  }
  var err = form.querySelector('.form-error');
  form.addEventListener('input', function (e) {
    var f = e.target;
    if (f.getAttribute('aria-invalid') === 'true' && say(f, asks[f.name](f)) && !form.querySelector('[aria-invalid="true"]')) err.textContent = '';
  });
  var started = false;
  form.addEventListener('input', function () { if (!started) { started = true; track('form_start', { form_name: 'scorecard' }); } });

  /* ---------- Cloudflare Turnstile, only when a site key is set ---------- */
  if (SC.turnstile) {
    window.scoreCheck = function () { window.turnstile.render('#score-check', { sitekey: SC.turnstile, theme: 'light' }); };
    var ts = document.createElement('script'); ts.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=scoreCheck&render=explicit'; ts.async = true; document.head.appendChild(ts);
  }

  /* ---------- Sending ---------- */
  function backToForm(message, field) {
    show('form'); err.textContent = message;
    if (window.turnstile && SC.turnstile) window.turnstile.reset();
    var f = field && form.elements[field];
    if (f) { say(f, message); err.textContent = ''; f.focus(); } else form.querySelector('[type="submit"]').focus();
  }
  function inbox() {
    show('inbox');
    waitH.textContent = 'Your scorecard is on its way to your inbox';
    waitP.textContent = 'Open it to confirm. If it landed in Promotions or spam, mark it Not Spam so your results reach you.';
    waitH.focus(); track('scorecard_inbox');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    Object.keys(asks).forEach(function (n) { var f = form.elements[n]; if (!say(f, asks[n](f)) && !first) first = f; });
    if (first) { err.textContent = 'This hasn’t sent yet. Check the answers marked in orange above.'; first.focus(); return; }
    err.textContent = '';
    if (!SC.endpoint) { err.textContent = 'The scorecard isn’t open yet. Email ' + OV.email + ' and we’ll let you know when it is.'; return; }
    var el = form.elements, token = form.querySelector('[name="cf-turnstile-response"]');
    var body = { handle: cleanHandle(el.handle.value), email: el.email.value.trim(), phone: el.phone.value.trim(), avg_ticket_price: el.avg_ticket_price.value.trim(), consent: el.consent.checked, website: el.website.value, seconds_on_form: Math.round((Date.now() - opened) / 1000), turnstile_token: token ? token.value : '' };
    waitH.textContent = firstH; waitP.textContent = firstP;
    show('wait'); waitH.focus({ preventScroll: true });
    track('scorecard_submit', { gave_phone: body.phone ? 'yes' : 'no', gave_price: body.avg_ticket_price ? 'yes' : 'no' });
    var began = Date.now(), over = false, stop = window.AbortController ? new AbortController() : null;
    var handoff = setTimeout(function () {
      waitH.textContent = 'Your scorecard is on its way to your inbox';
      waitP.textContent = 'It’ll show here too if you stay on this page. We’re still reading your posts.';
    }, handoffAt());
    var giveUp = setTimeout(function () { over = true; if (stop) stop.abort(); inbox(); }, GIVE_UP);
    fetch(SC.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: stop ? stop.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { code: r.status, data: j }; }); })
      .then(function (r) {
        if (over) return; clearTimeout(handoff); clearTimeout(giveUp);
        if (r.code === 200 && (r.data.status === 'full' || r.data.status === 'light')) {
          track('generate_lead', { form_name: 'scorecard', result: r.data.status });
          draw(r.data); return;
        }
        if (r.code === 400) { var p = r.data.problem; backToForm(p === 'handle' ? 'Check your handle. It should look like @yourbusiness.' : p === 'email' ? 'Check your email. It should look like name@business.com.' : p === 'consent' ? 'Tick this box so we can email your results.' : 'We couldn’t tell that a person sent this. Wait a few seconds and try again.', p === 'form' || p === 'human' ? null : p); return; }
        if (r.code === 429) { backToForm('That’s all the scorecards we can run for you today. Try again tomorrow, or email ' + OV.email + '.'); return; }
        failed(Date.now() - began);
      })
      .catch(function () { if (over) return; clearTimeout(handoff); clearTimeout(giveUp); failed(Date.now() - began); });
  });
  function failed(ms) {
    /* A dropped line after the hand-off is the browser giving up on us; the workflow is still running and will send the email. */
    if (ms >= handoffAt()) { inbox(); return; }
    track('form_error', { form_name: 'scorecard' });
    backToForm('Your scorecard did not send. Check your connection and try again, or email ' + OV.email + '.');
  }

  /* ---------- Drawing the result. Everything is set as text, so nothing from Instagram can run as code. ---------- */
  function h(tag, props) {
    var el = document.createElement(tag);
    for (var k in props || {}) { if (props[k] === null || props[k] === undefined) continue; if (k === 'text') el.textContent = props[k]; else el.setAttribute(k, props[k]); }
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  var NS = 'http://www.w3.org/2000/svg';
  function s(tag, props, text) { var el = document.createElementNS(NS, tag); for (var k in props) el.setAttribute(k, props[k]); if (text) el.textContent = text; return el; }
  function band(id, title, cls) {
    var wrap = h('div', { class: 'wrap' }), sec = h('section', { class: 'band ' + (cls || ''), 'aria-labelledby': id }, wrap);
    wrap.appendChild(h('div', { class: 'section-head' }, h('h2', { id: id, text: title })));
    for (var i = 3; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c) wrap.appendChild(c); });
    return sec;
  }
  function bullseye(rings) {
    var R = [232, 178, 124, 68, 0], Y = [42, 96, 150, 247];
    var svg = s('svg', { viewBox: '0 0 480 480', width: 480, height: 480, 'aria-hidden': 'true', focusable: 'false' });
    rings.forEach(function (r, i) { svg.appendChild(s('circle', { class: 'r' + (i + 1), cx: 240, cy: 240, r: R[i] })); });
    rings.forEach(function (r, i) { if (!r.starved) return; svg.appendChild(s('circle', { class: 'gap', cx: 240, cy: 240, r: R[i] })); if (R[i + 1]) svg.appendChild(s('circle', { class: 'gap', cx: 240, cy: 240, r: R[i + 1] })); });
    rings.forEach(function (r, i) { svg.appendChild(s('text', { x: 240, y: Y[i] }, r.name)); });
    return h('div', { class: 'bull' }, svg);
  }
  function gauge(e) {
    var strong = e.band_strong, low = e.band_low === null ? strong : e.band_low, max = Math.max(strong * 1.5, e.rate * 1.12), pc = function (v) { return Math.min(100, (v / max) * 100); }, at = pc(e.rate);
    var end = e.band_low === null ? 100 : pc(strong);
    return h('div', { class: 'gauge', 'aria-hidden': 'true' },
      h('div', { class: 'zone', style: 'left:' + pc(low) + '%;width:' + (end - pc(low)) + '%' }, h('span', { text: e.band_low === null ? 'Strong' : 'Typical' })),
      h('div', { class: 'you' + (at < 15 ? ' at-start' : at > 85 ? ' at-end' : ''), style: 'left:' + at + '%' }, h('span', { text: 'You, ' + e.rate + '%' })));
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function move(r) { return h('div', { class: 'move' }, h('p', { class: 'move-k', text: r.status === 'full' ? 'Your one next move' : 'Start here' }), h('h2', { text: r.move.title }), h('p', { text: r.move.body })); }

  function draw(r) {
    out.textContent = '';
    var heading = h('h1', { tabindex: '-1', text: r.title });
    if (r.sample) out.appendChild(h('p', { class: 'sample-flag', text: 'Sample account. The business and every number are made up.' }));
    out.appendChild(h('section', { class: 'page-intro snapshot' }, h('div', { class: 'wrap' },
      heading, h('p', { class: 'punch', text: r.headline }),
      h('p', { class: 'meta read-from', text: '@' + r.handle + (r.read_from ? '. ' + r.read_from + ' A snapshot, so treat it as a direction.' : '') }),
      h('div', { class: 'mailed' }, h('p', { text: 'We just emailed your scorecard. Open it now, and if it landed in Promotions or spam, mark it Not Spam so your results reach you.' })))));

    if (r.status === 'full') {
      out.appendChild(band('sr-rings', 'Your ring mix', 'band--paper',
        h('div', { class: 'bull-split' }, bullseye(r.rings),
          h('ul', { class: 'bars' }, r.rings.map(function (g) {
            var name = h('b', { text: g.name }); if (g.starved) name.appendChild(h('span', { class: 'tag', text: g.posts ? 'Starved' : 'Missing' }));
            return h('li', { class: g.starved ? 'is-starved' : null }, h('div', { class: 'bar-top' }, name, h('span', { class: 'n' }, h('strong', { text: g.percent + '%' }), ' ' + g.posts + ' of ' + r.ring_total)), h('span', { class: 'track', 'aria-hidden': 'true' }, h('span', { class: 'fill', style: 'width:' + g.percent + '%' })));
          }))),
        h('p', { class: 'ring-read', text: r.ring_read })));

      if (r.outlier) {
        var o = r.outlier;
        out.appendChild(band('sr-best', 'What’s working', 'band--paper',
          h('dl', { class: 'figures' },
            h('div', {}, h('dt', { text: 'Your best recent ' + (o.format === 'image' ? 'photo' : o.format) }), h('dd', { text: o.value + ' ' + o.measure })),
            h('div', {}, h('dt', { text: 'Your usual' }), h('dd', { text: o.usual })),
            o.times ? h('div', {}, h('dt', { text: 'The difference' }), h('dd', { text: o.times + ' times' })) : null),
          o.caption ? h('blockquote', { class: 'best-post', text: o.caption }) : null,
          h('p', { class: 'ring-read', text: o.why }),
          r.sample ? null : h('p', {}, h('a', { class: 'textlink', href: o.url, target: '_blank', rel: 'noopener noreferrer', text: 'See the post' }))));
      }

      var e = r.engagement, f = r.formats;
      var facts = [r.cadence.text, 'Your mix is ' + [plural(f.reel, 'reel', 'reels'), plural(f.carousel, 'carousel', 'carousels'), plural(f.image, 'photo', 'photos')].join(', ') + '.'];
      if (e.views_per_follower !== null) facts.unshift('An average reel gets views equal to ' + e.views_per_follower + '% of your follower count.');
      if (e.rate !== null && e.best_rate) facts.unshift('Your own best post reached ' + e.best_rate + '%.');
      out.appendChild(band('sr-reach', 'How you’re reaching', 'band--paper',
        h('p', { class: 'lead', text: e.text + (e.rate !== null && e.band_text ? ' ' + e.band_text + '.' : '') }),
        e.rate !== null && e.band_strong ? gauge(e) : null,
        h('ul', { class: 'facts' }, facts.map(function (t) { return h('li', { text: t }); })),
        h('p', { class: 'insight', text: r.insights_prompt })));

      var m = r.money;
      var money = band('sr-money', 'The opportunity', 'band--ocean',
        m ? h('p', { class: 'big-range' }, m.low + ' to ' + m.high, h('small', { text: 'a month, as an estimate' })) : h('p', { class: 'lead', text: r.money_missing }),
        m ? h('p', { class: 'math', text: m.line }) : null,
        m ? h('div', { class: 'assume' }, h('h3', { text: 'What this assumes' }), h('ul', { class: 'includes' }, m.assumptions.map(function (t) { return h('li', { text: t }); }))) : null);
      money.id = 'score-money'; out.appendChild(money);

      out.appendChild(band('sr-gaps', 'Where bookings are leaking', '',
        h('ul', { class: 'leaks' }, r.gaps.map(function (g) { return h('li', {}, h('h3', { text: g.name }), h('p', { text: g.text })); })), move(r)));
    } else {
      out.appendChild(h('section', { class: 'band' }, h('div', { class: 'wrap' }, move(r))));
    }

    var again = h('button', { type: 'button', class: 'btn btn--ghost', text: 'Score another account' });
    again.addEventListener('click', function () { opened = Date.now(); form.elements.handle.value = ''; if (window.turnstile && SC.turnstile) window.turnstile.reset(); show('form'); form.elements.handle.focus(); });
    out.appendChild(h('section', { class: 'band band--forest cta', 'aria-labelledby': 'sr-cta' }, h('div', { class: 'wrap' },
      h('h2', { id: 'sr-cta', text: 'Want this done to your account, not just measured?' }),
      h('p', { class: 'lead', text: 'Reply to your scorecard email and tell us what you run. We’ll start with a conversation about your business.' }),
      h('div', { class: 'actions' }, h('a', { class: 'btn', href: r.cta_url, 'data-cta': 'scorecard-result', text: 'Talk it through with us' }), again),
      h('p', { class: 'note', text: 'No pitch decks. A conversation about your business first.' }))));
    show('result'); heading.focus({ preventScroll: true });
  }
})();
