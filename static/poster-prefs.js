/* Poster strip preferences for /watching/.
   Runs from the head, before the body is parsed, so a stored choice is
   on the document element before first paint. station.js does not touch
   localStorage. No script: the server HTML is posters on, across.
   Images stay on data-src until posters are on, so an off preference
   never starts a fetch. Across is forced down while posters are off;
   that does not rewrite the saved axis. A hard overscroll at the bottom
   of an across strip switches to down. */
(function () {
  var d = document;
  var w = window;
  var r = d.documentElement;
  var POSTERS = 'mattdoes-posters';
  var AXIS = 'mattdoes-poster-axis';
  var WHEEL_PX = 480;
  var WHEEL_MS = 600;
  var GAP_MS = 120;
  var TOUCH_PX = 100;
  var state = { posters: 'on', axis: 'across' };
  var clicks = false;
  var overscroll = false;
  var pullTimer = 0;
  var wheel = { sum: 0, start: 0, last: -1, eligible: false };
  var touch = { active: false, eligible: false, sum: 0, lastY: 0 };

  function listen(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); }
  function qs(sel) { return d.querySelector(sel); }
  function byId(id) { return d.getElementById(id); }
  function ga(el, k) { return el.getAttribute(k); }
  function sa(el, k, v) { el.setAttribute(k, v); }
  function ra(el, k) { el.removeAttribute(k); }
  function toggleAttr(el, k, v) { if (v) sa(el, k, v); else ra(el, k); }

  function stored(key, allowed) {
    try {
      var value = w.localStorage.getItem(key);
      if (value === null || allowed.indexOf(value) !== -1) return value;
      w.localStorage.removeItem(key);
    } catch (err) { /* storage blocked; keep the defaults */ }
    return null;
  }

  function read() {
    state.posters = stored(POSTERS, ['on', 'off']) === 'off' ? 'off' : 'on';
    state.axis = stored(AXIS, ['across', 'down']) === 'down' ? 'down' : 'across';
  }

  function write() {
    try {
      w.localStorage.setItem(POSTERS, state.posters === 'off' ? 'off' : 'on');
      w.localStorage.setItem(AXIS, state.axis === 'down' ? 'down' : 'across');
    } catch (err) { /* the choice still applies for this view */ }
  }

  function motionOff() {
    return !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function scrollHeight() {
    return (d.scrollingElement || r).scrollHeight || 0;
  }

  function scrollY() {
    return w.scrollY || w.pageYOffset || 0;
  }

  function canArm() {
    return state.posters !== 'off' && state.axis !== 'down' && (w.innerWidth || 0) < 1024 && scrollHeight() > (w.innerHeight || 0) + 2;
  }

  function atBottom() {
    var height = scrollHeight();
    var view = w.innerHeight || 0;
    return height > view + 2 && scrollY() + view >= height - 2;
  }

  function announce(text) {
    var live = qs('.layout-live');
    if (live) live.textContent = text;
  }

  function setPull(progress) {
    if (motionOff() || progress <= 0 || !canArm()) {
      if (r.hasAttribute('data-pull')) ra(r, 'data-pull');
      return;
    }
    var step = Math.min(8, Math.max(1, Math.ceil(progress * 8)));
    var next = String(step);
    if (ga(r, 'data-pull') !== next) sa(r, 'data-pull', next);
  }

  function settleFeed() {
    if (motionOff() || !w.requestAnimationFrame) return;
    r.classList.add('is-settling');
    w.requestAnimationFrame(function () {
      w.requestAnimationFrame(function () { r.classList.remove('is-settling'); });
    });
  }

  function fadeImage(img) {
    if (img.fadeArmed) return;
    img.fadeArmed = true;
    function mark() {
      if (ga(img, 'src')) img.classList.add('is-in');
    }
    if (img.complete && img.naturalWidth > 0) mark();
    else {
      listen(img, 'load', mark);
      listen(img, 'error', mark);
    }
  }

  function syncImages() {
    var feed = byId('feed');
    var imgs = feed ? feed.querySelectorAll('img[data-src]') : [];
    var on = state.posters !== 'off';
    for (var i = 0; i < imgs.length; i += 1) {
      var img = imgs[i];
      var src = ga(img, 'data-src');
      if (!src) continue;
      if (on) {
        if (ga(img, 'src') !== src) sa(img, 'src', src);
        fadeImage(img);
      } else if (ga(img, 'src') && img.complete === false) {
        ra(img, 'src');
        img.fadeArmed = false;
        img.classList.remove('is-in');
      }
    }
  }

  function apply(settle) {
    var feed = byId('feed');
    if (feed && state.posters === 'off') feed.scrollLeft = 0;
    sa(r, 'data-js', 'on');
    toggleAttr(r, 'data-posters', state.posters === 'off' ? 'off' : '');
    toggleAttr(r, 'data-poster-axis', state.axis === 'down' ? 'down' : '');
    if (!canArm() && r.hasAttribute('data-pull')) ra(r, 'data-pull');
    syncImages();
    var postersBtn = qs('[data-posters-toggle]');
    var axisBtn = qs('[data-axis-toggle]');
    if (postersBtn) {
      sa(postersBtn, 'aria-pressed', state.posters === 'on' ? 'true' : 'false');
      sa(postersBtn, 'aria-label', 'posters on off: ' + state.posters);
    }
    if (axisBtn) {
      var shown = state.posters === 'off' ? 'down' : state.axis;
      sa(axisBtn, 'aria-pressed', shown === 'down' ? 'true' : 'false');
      sa(axisBtn, 'aria-label', 'layout across down: ' + shown);
      toggleAttr(axisBtn, 'aria-disabled', state.posters === 'off' ? 'true' : '');
    }
    if (settle) settleFeed();
    return Boolean(postersBtn && axisBtn);
  }

  function centeredFilm() {
    var feed = byId('feed');
    var films = feed ? feed.querySelectorAll('.film') : [];
    var best = null;
    var bestDist = Infinity;
    var mid = (w.innerWidth || 0) / 2;
    for (var i = 0; i < films.length; i += 1) {
      var box = films[i].getBoundingClientRect();
      var dist = Math.abs(box.left + box.width / 2 - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = films[i];
      }
    }
    return best;
  }

  function commitDown() {
    if (!canArm()) return;
    clearTimeout(pullTimer);
    pullTimer = 0;
    var film = centeredFilm();
    var before = film ? film.getBoundingClientRect().top : 0;
    state.axis = 'down';
    write();
    apply(true);
    ra(r, 'data-pull');
    if (film) {
      var delta = film.getBoundingClientRect().top - before;
      if (delta) {
        var scroller = d.scrollingElement || r;
        var top = (scroller.scrollTop || 0) + delta;
        r.classList.add('is-holding');
        scroller.scrollTop = top;
        try { w.scrollTo({ top: top, left: 0, behavior: 'instant' }); }
        catch (err) { /* the scrollTop write already landed */ }
        r.classList.remove('is-holding');
      }
    }
    announce('layout down');
    wheel.sum = 0;
    wheel.eligible = false;
    touch.sum = 0;
    touch.eligible = false;
  }

  function schedulePullClear() {
    clearTimeout(pullTimer);
    pullTimer = setTimeout(function () {
      pullTimer = 0;
      if (state.axis !== 'down') setPull(0);
    }, GAP_MS);
  }

  function wheelPixels(event) {
    var dy = event.deltaY || 0;
    var mode = event.deltaMode || 0;
    return mode === 1 ? dy * 16 : mode === 2 ? dy * (w.innerHeight || 800) : dy;
  }

  function onWheel(event) {
    var t = typeof event.timeStamp === 'number' ? event.timeStamp : Date.now();
    if (wheel.last < 0 || t - wheel.last > GAP_MS) {
      wheel.sum = 0;
      wheel.start = t;
      wheel.eligible = atBottom();
    } else if (!atBottom()) {
      wheel.eligible = false;
    }
    wheel.last = t;
    if (!canArm() || !wheel.eligible || !atBottom()) {
      wheel.sum = 0;
      setPull(0);
      return;
    }
    if (t - wheel.start > WHEEL_MS) {
      wheel.sum = 0;
      wheel.start = t;
    }
    var dy = wheelPixels(event);
    if (dy < 0) {
      wheel.sum = 0;
      setPull(0);
      return;
    }
    if (!dy) return;
    wheel.sum += dy;
    if (wheel.sum >= WHEEL_PX) commitDown();
    else {
      setPull(wheel.sum / WHEEL_PX);
      schedulePullClear();
    }
  }

  function onTouchStart(event) {
    var point = event.touches && event.touches[0];
    if (!point) return;
    touch.active = true;
    touch.sum = 0;
    touch.lastY = point.clientY;
    touch.eligible = canArm() && atBottom();
    if (!touch.eligible) setPull(0);
  }

  function onTouchMove(event) {
    var point = touch.active && event.touches && event.touches[0];
    if (!point) return;
    var dy = touch.lastY - point.clientY;
    touch.lastY = point.clientY;
    if (!touch.eligible || !canArm() || !atBottom()) {
      touch.eligible = false;
      touch.sum = 0;
      setPull(0);
      return;
    }
    touch.sum = Math.max(0, touch.sum + dy);
    if (touch.sum >= TOUCH_PX) commitDown();
    else setPull(touch.sum / TOUCH_PX);
  }

  function endTouch(commit) {
    if (commit && touch.active && touch.eligible && touch.sum >= TOUCH_PX) commitDown();
    touch.active = false;
    touch.eligible = false;
    touch.sum = 0;
    if (state.axis !== 'down') setPull(0);
  }

  function onClick(event) {
    var node = event.target;
    if (node && node.nodeType !== 1) node = node.parentElement;
    if (!node || !node.closest) return;
    var postersBtn = node.closest('[data-posters-toggle]');
    var axisBtn = node.closest('[data-axis-toggle]');
    if (!postersBtn && !axisBtn) return;
    if (axisBtn) {
      if (state.posters === 'off') return;
      state.axis = state.axis === 'down' ? 'across' : 'down';
      write();
      apply(true);
      announce('layout ' + state.axis);
      return;
    }
    state.posters = state.posters === 'off' ? 'on' : 'off';
    write();
    apply(true);
    announce('posters ' + state.posters + ', layout ' + (state.posters === 'off' ? 'down' : state.axis));
  }

  function bindOverscroll() {
    if (overscroll || !byId('feed')) return;
    overscroll = true;
    /* Not passive: the handler has to see the position before this
       event's scroll. A flick that only lands on the bottom stays
       ineligible. The handler never cancels the scroll. */
    listen(w, 'wheel', onWheel, { passive: false });
    listen(w, 'touchstart', onTouchStart, { passive: true });
    listen(w, 'touchmove', onTouchMove, { passive: true });
    listen(w, 'touchend', function () { endTouch(true); }, { passive: true });
    listen(w, 'touchcancel', function () { endTouch(false); }, { passive: true });
  }

  function bind() {
    if (!clicks && qs('[data-posters-toggle]')) {
      clicks = true;
      listen(d, 'click', onClick);
    }
    bindOverscroll();
  }

  read();
  apply();
  bind();
  var observer = null;
  function syncReady() {
    apply();
    bind();
    if (observer && clicks && overscroll && d.readyState !== 'loading') {
      observer.disconnect();
      observer = null;
    }
  }
  if (!clicks || !overscroll || d.readyState === 'loading') {
    observer = new MutationObserver(syncReady);
    observer.observe(r, { childList: true, subtree: true });
  }
  if (d.readyState === 'loading') listen(d, 'DOMContentLoaded', syncReady, { once: true });

  if (d.prerendering) {
    listen(d, 'prerenderingchange', function () {
      if (!d.prerendering) { read(); apply(); }
    }, { once: true });
  }
})();
