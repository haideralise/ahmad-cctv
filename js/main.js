/* ==========================================================================
   Ahmad CCTV Solutions — main.js
   Mobile nav, scroll progress, scroll reveal, counters, feed clock,
   hero spotlight and the installation gallery lightbox.
   No dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Mobile hamburger navigation ---------- */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('primary-nav');

  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');
    document.body.classList.remove('nav-open');
  }

  function openNav() {
    if (!nav || !toggle) return;
    nav.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close navigation menu');
    document.body.classList.add('nav-open');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      if (nav.classList.contains('is-open')) {
        closeNav();
      } else {
        openNav();
      }
    });

    // Close after tapping any link inside the menu
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav();
    });

    // Close on Escape, return focus to the button
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        closeNav();
        toggle.focus();
      }
    });

    // Reset state if the viewport grows past the mobile breakpoint
    window.addEventListener('resize', function () {
      if (window.innerWidth > 768) closeNav();
    });
  }

  /* ---------- 2. Header shadow + scroll progress ---------- */
  var header = document.getElementById('header');
  var progressBar = document.getElementById('progressBar');
  var ticking = false;

  function onScrollFrame() {
    ticking = false;
    if (header) header.classList.toggle('is-stuck', window.scrollY > 8);

    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      progressBar.style.transform = 'scaleX(' + ratio + ')';
    }
  }

  function requestScrollFrame() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame);
  onScrollFrame();

  /* ---------- 3. Reveal on scroll (respects reduced motion) ---------- */
  var revealItems = document.querySelectorAll('.reveal');

  function showAll() {
    for (var i = 0; i < revealItems.length; i++) {
      revealItems[i].classList.add('is-visible');
    }
  }

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        // Stagger siblings slightly for a smoother cascade
        var siblings = Array.prototype.slice.call(el.parentElement.children);
        var delay = Math.min(siblings.indexOf(el), 5) * 80;
        setTimeout(function () { el.classList.add('is-visible'); }, delay);
        revealObserver.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    for (var r = 0; r < revealItems.length; r++) {
      revealObserver.observe(revealItems[r]);
    }
  }

  /* ---------- 4. Animated stat counters ---------- */
  var counters = document.querySelectorAll('[data-count]');

  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var suffix = el.getAttribute('data-suffix') || '';
    if (isNaN(target)) return;

    if (prefersReducedMotion) {
      el.textContent = target + suffix;
      return;
    }

    var duration = 1500;
    var start = null;

    function step(timestamp) {
      if (start === null) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = Math.round(target * eased) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if (counters.length) {
    if (!('IntersectionObserver' in window)) {
      for (var c = 0; c < counters.length; c++) runCounter(counters[c]);
    } else {
      var countObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          countObserver.unobserve(entry.target);
        });
      }, { threshold: 0.5 });

      for (var k = 0; k < counters.length; k++) countObserver.observe(counters[k]);
    }
  }

  /* ---------- 5. Live clock in the hero camera feed ---------- */
  var clock = document.getElementById('feedClock');
  if (clock) {
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    var tick = function () {
      var now = new Date();
      clock.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- 6. Footer copyright year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- 7. Hero spotlight follows the pointer ---------- */
  var hero = document.getElementById('hero');
  if (hero && window.matchMedia('(pointer: fine)').matches && !prefersReducedMotion) {
    hero.addEventListener('pointermove', function (e) {
      var rect = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - rect.left) / rect.width * 100).toFixed(1) + '%');
      hero.style.setProperty('--my', ((e.clientY - rect.top) / rect.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }

  /* ---------- 8. Installation gallery lightbox ---------- */
  var lightbox = document.getElementById('lightbox');
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var lbImg = document.getElementById('lightboxImg');
  var lbCap = document.getElementById('lightboxCap');
  var lbCount = document.getElementById('lightboxCount');
  var lbClose = document.getElementById('lightboxClose');
  var lbPrev = document.getElementById('lightboxPrev');
  var lbNext = document.getElementById('lightboxNext');
  var lastFocused = null;
  var current = 0;

  function renderSlide(index) {
    var shot = shots[index];
    if (!shot || !lbImg) return;
    var img = shot.querySelector('img');
    lbImg.src = shot.getAttribute('data-src');
    lbImg.alt = img ? img.alt : '';
    if (lbCap) lbCap.textContent = shot.getAttribute('data-caption') || '';
    if (lbCount) lbCount.textContent = (index + 1) + ' / ' + shots.length;
    current = index;
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocused = document.activeElement;
    renderSlide(index);
    lightbox.hidden = false;
    // Force a frame so the opacity transition runs
    void lightbox.offsetWidth;
    lightbox.classList.add('is-open');
    document.body.classList.add('lightbox-open');
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.classList.remove('is-open');
    document.body.classList.remove('lightbox-open');

    var finish = function () {
      // Ignore a stale timer if the viewer was reopened in the meantime
      if (lightbox.classList.contains('is-open')) return;
      lightbox.hidden = true;
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    };

    if (prefersReducedMotion) finish();
    else setTimeout(finish, 320);
  }

  function stepSlide(dir) {
    var next = (current + dir + shots.length) % shots.length;
    renderSlide(next);
  }

  if (lightbox && shots.length && lbImg) {
    shots.forEach(function (shot, i) {
      shot.addEventListener('click', function () { openLightbox(i); });
    });

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', function () { stepSlide(-1); });
    if (lbNext) lbNext.addEventListener('click', function () { stepSlide(1); });

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') stepSlide(-1);
      else if (e.key === 'ArrowRight') stepSlide(1);
      else if (e.key === 'Tab') {
        // Keep keyboard focus inside the viewer
        var focusables = [lbClose, lbPrev, lbNext].filter(Boolean);
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ---------- 9. Progressive enhancement flag ---------- */
  document.documentElement.classList.remove('no-js');
})();
