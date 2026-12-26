/* Keyword layer and the watching scene.
   The trail does not need this file: the bars are native details.
   The mailto addresses are not in this file. */
(function () {
  /* frequency-key */
  var phrase = 'lucia';
  var buffer = '';
  /* frequency-key */

  function httpsHref(link) {
    if (typeof link !== 'string') return '';
    var value = link.trim();
    if (!/^https:\/\//i.test(value)) return '';
    return value;
  }

  /* frequency-key */
  function onKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (typeof event.key !== 'string' || event.key.length !== 1) return;
    var el = event.target;
    if (el && typeof el.closest === 'function' && el.closest('input, textarea, select, [contenteditable="true"]')) {
      return;
    }
    buffer = (buffer + event.key.toLowerCase()).slice(-phrase.length);
    if (buffer !== phrase) return;
    var root = document.body.getAttribute('data-root') || '/';
    window.location.assign(root + 'frequency/');
  }
  /* frequency-key */

  function mediaPoster(link) {
    var value = httpsHref(link);
    if (!value) return '';
    try {
      var url = new URL(value);
      if (url.protocol !== 'https:' || url.hostname !== 'media.mattdoes.online') return '';
      return url.toString();
    } catch (err) {
      return '';
    }
  }

  function letterboxdHref(link) {
    var value = httpsHref(link);
    if (!value) return '';
    try {
      var url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      var host = url.hostname.toLowerCase();
      if (host !== 'letterboxd.com' && host !== 'www.letterboxd.com') return '';
      return url.toString();
    } catch (err) {
      return '';
    }
  }

  function bindScene() {
    var d = document;
    var byId = function (id) { return d.getElementById(id); };
    var ga = function (el, k) { return el.getAttribute(k) || ''; };
    var listen = function (el, ev, fn) { el.addEventListener(ev, fn); };
    var dialog = byId('scene');
    var feed = d.querySelector('ol.feed');
    if (!dialog || dialog.tagName !== 'DIALOG' || !feed || typeof dialog.showModal !== 'function') return;

    var closeBtn = dialog.querySelector('.scene-close');
    var titleEl = byId('scene-title');
    var yearEl = byId('scene-year');
    var rateEl = byId('scene-rate');
    var reviewEl = byId('scene-review');
    var stillEl = dialog.querySelector('.scene-still');
    if (!closeBtn || !titleEl || !yearEl || !rateEl || !reviewEl || !stillEl) return;

    var restoreEl = null;
    var currentId = '';

    function findOpener(id) {
      return /^\d+$/.test(String(id || '')) ? feed.querySelector('[data-scene="' + id + '"]') : null;
    }

    function sourceLink(href, title) {
      var source = dialog.querySelector('.scene-source');
      if (!source) return;
      var link = byId('scene-link');
      if (!href) {
        source.hidden = true;
        if (link) link.removeAttribute('href');
        return;
      }
      if (!link) {
        link = d.createElement('a');
        link.id = 'scene-link';
        link.textContent = 'letterboxd';
        source.appendChild(link);
      }
      link.href = href;
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', title + ' on letterboxd');
      source.hidden = false;
    }

    function sceneImg(url, width, height, fallback) {
      var prev = byId('scene-img');
      if (prev) {
        prev.onerror = null;
        prev.remove();
      }
      if (!url) return;
      var img = d.createElement('img');
      img.id = 'scene-img';
      img.alt = '';
      if (width > 0) img.width = width;
      if (height > 0) img.height = height;
      img.onerror = function () {
        if (fallback && ga(img, 'src') !== fallback) {
          img.removeAttribute('width');
          img.removeAttribute('height');
          img.src = fallback;
        } else {
          img.remove();
          dialog.classList.add('is-no-still');
          yearEl.hidden = !yearEl.textContent;
        }
      };
      stillEl.appendChild(img);
      img.src = url;
    }

    function paint(opener) {
      var review = ga(opener, 'data-review');
      var reviewed = review.length > 0;
      var url = mediaPoster(ga(opener, 'data-full'));
      dialog.classList.toggle('is-review', reviewed);
      dialog.classList.toggle('is-still', !reviewed);
      dialog.classList.toggle('is-no-still', !url);
      var name = opener.querySelector('.name');
      var title = name ? name.textContent : 'Untitled';
      titleEl.textContent = title;
      var year = ga(opener, 'data-year');
      yearEl.textContent = year;
      yearEl.hidden = (!reviewed && !!url) || !year;
      reviewEl.textContent = review;
      reviewEl.hidden = !reviewed;
      dialog.removeAttribute('aria-describedby');

      rateEl.replaceChildren();
      var stars = opener.querySelector('.stars');
      if (stars) rateEl.appendChild(stars.cloneNode(true));
      if (ga(opener, 'data-rewatch') === '1') {
        var flag = d.createElement('span');
        flag.className = 'flag';
        flag.textContent = 'rewatch';
        rateEl.appendChild(flag);
      }
      rateEl.hidden = !rateEl.childNodes.length;
      sourceLink(letterboxdHref(ga(opener, 'href')), title);
      var thumb = opener.querySelector('img');
      sceneImg(
        url,
        Number(ga(opener, 'data-full-width')),
        Number(ga(opener, 'data-full-height')),
        thumb ? mediaPoster(ga(thumb, 'data-src')) : '',
      );
    }

    function setExpanded(id) {
      var openers = feed.querySelectorAll('.film-open');
      for (var i = 0; i < openers.length; i += 1) {
        openers[i].setAttribute('aria-expanded', ga(openers[i], 'data-scene') === String(id) ? 'true' : 'false');
      }
    }

    function openScene(opener, push) {
      if (!opener) return;
      paint(opener);
      restoreEl = opener;
      currentId = ga(opener, 'data-scene');
      setExpanded(currentId);
      dialog.hidden = false;
      if (!dialog.open) dialog.showModal();
      else closeBtn.focus();
      /* A phone scrolls the panel, a wide window the copy. A closed dialog
         has no scroll box, so this waits until it is open. */
      titleEl.parentNode.scrollTop = dialog.querySelector('.scene-panel').scrollTop = 0;
      if (push) history.pushState({ scene: currentId }, '');
    }

    function finishClose(fromPop) {
      if (dialog.open) dialog.close();
      dialog.hidden = true;
      setExpanded('');
      currentId = '';
      var backTo = restoreEl;
      restoreEl = null;
      if (backTo) backTo.focus();
      if (!fromPop && history.state && history.state.scene) history.back();
    }

    listen(feed, 'click', function (event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var opener = event.target && event.target.closest && event.target.closest('.film-open');
      if (!opener || !feed.contains(opener)) return;
      event.preventDefault();
      openScene(opener, true);
    });

    listen(closeBtn, 'click', function () { finishClose(false); });

    var pressedOutside = false;
    listen(dialog, 'pointerdown', function (event) {
      pressedOutside = !(event.target && event.target.closest && event.target.closest('.scene-panel'));
    });

    listen(dialog, 'pointerup', function (event) {
      if (pressedOutside && !(event.target && event.target.closest && event.target.closest('.scene-panel'))) finishClose(false);
      pressedOutside = false;
    });

    listen(dialog, 'cancel', function (event) {
      event.preventDefault();
      finishClose(false);
    });

    listen(dialog, 'close', function () {
      if (!dialog.hidden) finishClose(false);
    });

    listen(dialog, 'keydown', function (event) {
      var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var openers = feed.querySelectorAll('.film-open');
      for (var i = 0; i < openers.length; i += 1) {
        if (openers[i] === restoreEl) {
          var next = openers[i + step];
          if (next) {
            event.preventDefault();
            openScene(next, false);
            history.replaceState({ scene: currentId }, '');
          }
          return;
        }
      }
    });

    listen(window, 'popstate', function () {
      var id = history.state && history.state.scene;
      var opener = id && findOpener(id);
      if (opener) openScene(opener, false);
      else if (dialog.open) finishClose(true);
    });

    if (history.state && history.state.scene) openScene(findOpener(history.state.scene), false);
  }

  function start() {
    /* frequency-key */
    document.addEventListener('keydown', onKey);
    /* frequency-key */
    bindScene();
  }

  if (document.prerendering) {
    document.addEventListener('prerenderingchange', function () {
      if (!document.prerendering) start();
    }, { once: true });
  } else {
    start();
  }
})();
