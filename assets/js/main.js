/* Landingpage „Ihr Schornsteinfeger sagt Danke“ · WECONN3CT GmbH
   Kein Tracking, keine Cookies, kein Speicher im Browser. */
(function () {
  'use strict';

  /* ---------- Videogruß: Antippen startet mit Ton ---------- */
  var player = document.querySelector('.player');
  if (player) {
    var video = player.querySelector('video');
    var playBtn = player.querySelector('.play');
    var errorBox = player.querySelector('.player-error');
    var setState = function (s) { player.setAttribute('data-state', s); };

    var showError = function () {
      setState('error');
      video.removeAttribute('controls');
      errorBox.hidden = false;
    };

    playBtn.addEventListener('click', function () {
      video.muted = false;
      video.controls = true;
      var p = video.play();
      setState('playing');
      if (p && typeof p.catch === 'function') {
        p.catch(function (err) {
          // Nur echte Ladefehler melden; ein abgebrochener Start lässt die Steuerung stehen.
          if (err && err.name === 'NotSupportedError') showError();
          else setState('paused');
        });
      }
    });

    video.addEventListener('play', function () { setState('playing'); });
    video.addEventListener('pause', function () { if (!video.ended) setState('paused'); });
    video.addEventListener('ended', function () {
      // Zurück zum Vorschaubild, damit man es noch einmal antippen kann
      video.controls = false;
      if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) video.webkitExitFullscreen();
      video.load();
      setState('idle');
      playBtn.setAttribute('aria-label', 'Videogruß noch einmal abspielen, mit Ton, 33 Sekunden');
      playBtn.querySelector('.play-label b').textContent = 'Noch einmal ansehen';
    });
    video.addEventListener('error', showError, true);
    var source = video.querySelector('source');
    if (source) source.addEventListener('error', showError);

    // Läuft das Video und wird weggescrollt, pausiert es
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting && !video.paused && !document.fullscreenElement && !video.webkitDisplayingFullscreen) video.pause();
        });
      }, { threshold: 0.25 }).observe(player);
    }
  }

  /* ---------- Abschnitte beim Scrollen einblenden ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Kontaktleiste ausblenden, wenn der Kontaktbereich sichtbar ist ---------- */
  var dock = document.querySelector('.dock');
  var contact = document.getElementById('kontakt');
  var foot = document.querySelector('.foot');
  if (dock && 'IntersectionObserver' in window) {
    var visible = new Set();
    var dockIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.isIntersecting ? visible.add(e.target) : visible.delete(e.target); });
      dock.classList.toggle('is-hidden', visible.size > 0);
    }, { threshold: 0.2 });
    if (contact) dockIo.observe(contact.querySelector('.ways') || contact);
    if (foot) dockIo.observe(foot);
  }
})();
