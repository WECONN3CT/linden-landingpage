/* Landingpage „Ihr Schornsteinfeger sagt Danke“ · WECONN3CT GmbH
   Reines JavaScript ohne Bibliotheken. Kein Tracking, keine Cookies, kein Speicher im Browser. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* =========================================================
     1. Videogruß: öffnet sich als Story über der Seite
     ========================================================= */
  var player = document.getElementById('player');
  if (player) {
    var video = player.querySelector('video');
    var box = player.querySelector('.player-box');
    var bars = player.querySelectorAll('.story-bars span');
    var nameEl = player.querySelector('.story-name');
    var avatar = player.querySelector('.story-avatar');
    var tap = player.querySelector('.story-tap');
    var soundBtn = player.querySelector('.tool-sound');
    var closeBtn = player.querySelector('.tool-close');
    var errorBox = player.querySelector('.story-error');
    var SPLIT = 18; // ab hier spricht Aaron Schicht
    var speakers = [
      { name: 'Karl Josef Linden', img: 'assets/img/karl-josef.jpg' },
      { name: 'Aaron Schicht', img: 'assets/img/aaron.jpg' }
    ];
    var current = 0, raf = 0, opener = null;

    // Mit JavaScript übernehmen wir die Steuerung; ohne bleiben die normalen Video-Bedienelemente.
    video.controls = false;

    var setState = function (s) {
      player.setAttribute('data-state', s);
      tap.setAttribute('aria-label', s === 'playing' ? 'Videogruß anhalten' : 'Videogruß weiter abspielen');
    };
    var setSpeaker = function (i) {
      if (i === current) return;
      current = i;
      nameEl.textContent = speakers[i].name;
      avatar.src = speakers[i].img;
    };
    var paint = function () {
      var t = video.currentTime || 0;
      each(bars, function (bar) {
        var from = +bar.dataset.from, to = +bar.dataset.to;
        var p = Math.min(1, Math.max(0, (t - from) / (to - from)));
        bar.firstElementChild.style.transform = 'scaleX(' + p + ')';
      });
      setSpeaker(t >= SPLIT ? 1 : 0);
    };
    var loop = function () { paint(); raf = requestAnimationFrame(loop); };

    var showError = function () { setState('paused'); errorBox.hidden = false; };
    var play = function () {
      errorBox.hidden = true;
      var p = video.play();
      setState('playing');
      if (p && p.catch) p.catch(function (err) {
        if (err && err.name === 'NotAllowedError') { setState('paused'); return; }
        if (err && err.name === 'AbortError') return;
        showError();
      });
    };

    var open = function (e) {
      opener = e && e.currentTarget;
      player.classList.add('is-open');
      root.classList.add('player-open');
      video.muted = false;
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Ton aus');
      play();
      closeBtn.focus({ preventScroll: true });
    };
    var close = function () {
      video.pause();
      player.classList.remove('is-open');
      root.classList.remove('player-open');
      if (opener) opener.focus({ preventScroll: true });
    };
    var reset = function () {
      video.currentTime = 0;
      each(bars, function (bar) { bar.firstElementChild.style.transform = 'scaleX(0)'; });
      setSpeaker(0);
      setState('idle');
    };

    each(document.querySelectorAll('[data-play]'), function (b) { b.addEventListener('click', open); });
    tap.addEventListener('click', function () { video.paused ? play() : video.pause(); });
    closeBtn.addEventListener('click', close);
    soundBtn.addEventListener('click', function () {
      video.muted = !video.muted;
      soundBtn.setAttribute('aria-pressed', String(video.muted));
      soundBtn.setAttribute('aria-label', video.muted ? 'Ton an' : 'Ton aus');
    });
    // Klick neben das Video (Desktop) oder Escape schließt
    player.addEventListener('click', function (e) { if (!box.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) {
      if (!player.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { // Fokus im Fenster halten
        var f = [tap, soundBtn, closeBtn], i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
      }
    });

    video.addEventListener('play', function () { setState('playing'); cancelAnimationFrame(raf); loop(); });
    video.addEventListener('pause', function () { cancelAnimationFrame(raf); paint(); if (!video.ended) setState('paused'); });
    video.addEventListener('seeked', paint);
    video.addEventListener('ended', function () { cancelAnimationFrame(raf); close(); reset(); });
    video.addEventListener('error', showError, true);
    var source = video.querySelector('source');
    if (source) source.addEventListener('error', showError);
  }

  /* =========================================================
     2. Kopfleiste: nach dem Header wird aus „Anrufen“ „Kontakt speichern“.
        Schwebende Leiste unten: nach dem Header, nicht über den Kontaktkacheln.
     ========================================================= */
  var topbar = document.querySelector('.topbar');
  var dock = document.querySelector('.dock');
  var hero = document.querySelector('.hero');
  var seen = { hero: true, end: false };
  var endSet = new Set();
  var upd = function () {
    if (topbar) topbar.classList.toggle('is-past', !seen.hero);
    if (dock) dock.classList.toggle('is-on', !seen.hero && !seen.end);
  };
  if (hasIO) {
    if (hero) new IntersectionObserver(function (es) { seen.hero = es[0].isIntersecting; upd(); }, { threshold: 0.12 }).observe(hero);
    var endIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? endSet.add(e.target) : endSet.delete(e.target); });
      seen.end = endSet.size > 0; upd();
    }, { threshold: 0.2 });
    each(document.querySelectorAll('.tiles, .foot'), function (el) { endIo.observe(el); });
  } else if (dock) {
    dock.classList.add('is-on');
  }

  /* =========================================================
     3. Einblenden beim Scrollen
     ========================================================= */
  var reveals = document.querySelectorAll('.reveal');
  if (hasIO && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    each(reveals, function (el) { io.observe(el); });
  } else {
    each(reveals, function (el) { el.classList.add('is-in'); });
  }

  /* =========================================================
     4. Zitat: Wörter hellen sich beim Scrollen auf
     ========================================================= */
  var quote = document.querySelector('.words');
  var words = [];
  if (quote && !reduce) {
    var parts = quote.textContent.split(/(\s+)/);
    quote.textContent = '';
    parts.forEach(function (part) {
      if (/^\s+$/.test(part)) { quote.appendChild(document.createTextNode(part)); return; }
      var s = document.createElement('span');
      s.className = 'w';
      s.textContent = part;
      quote.appendChild(s);
      words.push(s);
    });
  }

  /* =========================================================
     5. Personen-Karten: die untere tritt zurück, wenn die nächste darüber gleitet
     ========================================================= */
  var persons = Array.prototype.slice.call(document.querySelectorAll('.person'));
  var backdrop = document.querySelector('.people-backdrop img');
  var stackEl = document.querySelector('.stack');

  var ticking = false;
  var onScroll = function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var vh = window.innerHeight;
      if (topbar) topbar.classList.toggle('is-solid', window.scrollY > 40);

      if (words.length) {
        var r = quote.getBoundingClientRect();
        var p = (vh * 0.85 - r.top) / (r.height + vh * 0.3);
        var lit = Math.round(Math.min(1, Math.max(0, p)) * words.length);
        for (var i = 0; i < words.length; i++) words[i].classList.toggle('lit', i < lit);
      }

      if (stackEl) {
        var sr = stackEl.getBoundingClientRect();
        root.classList.toggle('in-stack', sr.top <= 1 && sr.bottom >= vh * 0.4);
      }

      if (!reduce && backdrop) {
        var br = backdrop.parentNode.getBoundingClientRect();
        if (br.bottom > 0 && br.top < vh) backdrop.style.setProperty('--py', ((br.top + br.height / 2 - vh / 2) * -0.22).toFixed(1) + 'px');
      }

      if (!reduce) {
        for (var k = 0; k < persons.length - 1; k++) {
          var top = persons[k + 1].getBoundingClientRect().top;
          var q = Math.min(1, Math.max(0, 1 - top / vh));
          persons[k].firstElementChild.style.setProperty('--p', q.toFixed(3));
        }
      }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
