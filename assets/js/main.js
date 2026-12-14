/* Landingpage „Ihr Schornsteinfeger sagt Danke“ · WECONN3CT GmbH
   Reines JavaScript ohne Bibliotheken. Kein Tracking, keine Cookies, kein Speicher im Browser. */
(function () {
  'use strict';

  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* =========================================================
     1. Videogruß als Story
     ========================================================= */
  var story = document.querySelector('.story');
  if (story) {
    var video = story.querySelector('video');
    var bars = Array.prototype.slice.call(story.querySelectorAll('.story-bars span'));
    var nameEl = story.querySelector('.story-name');
    var avatar = story.querySelector('.story-avatar');
    var tap = story.querySelector('.story-tap');
    var soundBtn = story.querySelector('.tool-sound');
    var fullBtn = story.querySelector('.tool-full');
    var errorBox = story.querySelector('.story-error');
    var ctas = document.querySelectorAll('.cta-play');
    var SPLIT = 18; // ab hier spricht Aaron Schicht
    var speakers = [
      { name: 'Karl Josef Linden', img: 'assets/img/karl-josef.jpg' },
      { name: 'Aaron Schicht', img: 'assets/img/aaron.jpg' }
    ];
    var current = 0;
    var raf = 0;

    // Mit JavaScript übernehmen wir die Steuerung; ohne JavaScript bleiben die normalen Video-Bedienelemente.
    video.controls = false;

    var setState = function (s) {
      story.setAttribute('data-state', s);
      body.classList.toggle('is-playing', s === 'playing');
      body.classList.toggle('is-paused', s === 'paused');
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
      bars.forEach(function (bar) {
        var from = +bar.dataset.from, to = +bar.dataset.to;
        var p = Math.min(1, Math.max(0, (t - from) / (to - from)));
        bar.firstElementChild.style.transform = 'scaleX(' + p + ')';
      });
      setSpeaker(t >= SPLIT ? 1 : 0);
    };
    var loop = function () { paint(); raf = requestAnimationFrame(loop); };

    var start = function () {
      errorBox.hidden = true;
      video.muted = false;
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Ton aus');
      var p = video.play();
      setState('playing');
      if (p && p.catch) p.catch(function (err) {
        if (err && err.name === 'NotAllowedError') { setState('paused'); return; }
        showError();
      });
    };

    var showError = function () {
      setState('idle');
      errorBox.hidden = false;
    };

    Array.prototype.forEach.call(ctas, function (b) { b.addEventListener('click', start); });
    // Auch das Vorschaubild selbst lässt sich antippen
    video.addEventListener('click', function () { if (story.getAttribute('data-state') === 'idle') start(); });
    tap.addEventListener('click', function () { video.paused ? video.play() : video.pause(); });

    soundBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      video.muted = !video.muted;
      soundBtn.setAttribute('aria-pressed', String(video.muted));
      soundBtn.setAttribute('aria-label', video.muted ? 'Ton an' : 'Ton aus');
    });

    fullBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (video.requestFullscreen) video.requestFullscreen().catch(function () {});
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iPhone
    });
    document.addEventListener('fullscreenchange', function () {
      video.controls = document.fullscreenElement === video;
    });

    video.addEventListener('play', function () { setState('playing'); cancelAnimationFrame(raf); loop(); });
    video.addEventListener('pause', function () { cancelAnimationFrame(raf); paint(); if (!video.ended) setState('paused'); });
    video.addEventListener('ended', function () {
      cancelAnimationFrame(raf);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
      if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) video.webkitExitFullscreen();
      video.load(); // zurück zum Vorschaubild
      bars.forEach(function (bar) { bar.firstElementChild.style.transform = 'scaleX(0)'; });
      setSpeaker(0);
      setState('idle');
      Array.prototype.forEach.call(ctas, function (b) {
        b.querySelector('b').textContent = 'Noch einmal ansehen';
        b.setAttribute('aria-label', 'Videogruß noch einmal abspielen, mit Ton, 33 Sekunden');
      });
    });
    video.addEventListener('seeked', paint);
    video.addEventListener('timeupdate', function () { if (video.paused) paint(); });
    video.addEventListener('error', showError, true);
    var source = video.querySelector('source');
    if (source) source.addEventListener('error', showError);

    // Wer weiterscrollt, während das Video läuft, hält es an
    if (hasIO) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var fs = document.fullscreenElement || video.webkitDisplayingFullscreen;
          if (!e.isIntersecting && !video.paused && !fs) video.pause();
        });
      }, { threshold: 0.35 }).observe(story);
    }
  }

  /* =========================================================
     2. Kopfleiste und schwebende Kontaktleiste
     ========================================================= */
  var topbar = document.querySelector('.topbar');
  var dock = document.querySelector('.dock');
  var hero = document.querySelector('.hero');
  var tiles = document.querySelector('.tiles');
  var foot = document.querySelector('.foot');

  if (dock && hasIO) {
    var seen = { hero: true, end: false };
    var endSet = new Set();
    var upd = function () { dock.classList.toggle('is-on', !seen.hero && !seen.end); };
    if (hero) new IntersectionObserver(function (es) { seen.hero = es[0].isIntersecting; upd(); }, { threshold: 0.15 }).observe(hero);
    var endIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? endSet.add(e.target) : endSet.delete(e.target); });
      seen.end = endSet.size > 0; upd();
    }, { threshold: 0.2 });
    if (tiles) endIo.observe(tiles);
    if (foot) endIo.observe(foot);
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
    Array.prototype.forEach.call(reveals, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(reveals, function (el) { el.classList.add('is-in'); });
  }

  /* =========================================================
     4. Team-Karussell: Punkte zeigen die aktuelle Karte
     ========================================================= */
  var cards = document.querySelector('.cards');
  var dots = document.querySelectorAll('.dots i');
  if (cards && dots.length) {
    var setDot = function () {
      var first = cards.children[0];
      var step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(cards).columnGap || 14);
      var i = Math.round(cards.scrollLeft / step);
      Array.prototype.forEach.call(dots, function (d, k) { d.classList.toggle('on', k === Math.min(i, dots.length - 1)); });
    };
    cards.addEventListener('scroll', function () { requestAnimationFrame(setDot); }, { passive: true });
    setDot();
  }

  /* =========================================================
     5. Zitat: Wörter hellen sich beim Scrollen auf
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
     6. Leichte Parallaxe im Teamfoto
     ========================================================= */
  var para = reduce ? null : document.querySelector('.parallax');

  /* Ein gemeinsamer Scroll-Takt für Kopfleiste, Zitat und Parallaxe */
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

      if (para) {
        var f = para.parentElement.getBoundingClientRect();
        if (f.bottom > 0 && f.top < vh) {
          var off = ((f.top + f.height / 2) - vh / 2) / vh; // -1 … 1
          para.style.transform = 'translate3d(0,' + (-8 - off * 7).toFixed(2) + '%,0)';
        }
      }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
