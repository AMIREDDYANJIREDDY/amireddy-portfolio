/* ------------------------------------------------------------------
   Amireddy Anjireddy — portfolio interactions
   Vanilla JS. No dependencies. Degrades gracefully.
------------------------------------------------------------------ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ---------------------------------------------------------------
     Footer year
  --------------------------------------------------------------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------------------------------------------------------------
     3D point-sphere canvas
  --------------------------------------------------------------- */
  (function initGlobe() {
    var canvas = document.getElementById('globe');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, cx = 0, cy = 0, R = 0;
    var points = [];
    var COUNT = window.innerWidth < 760 ? 420 : 780;
    var elapsed = 0;
    var last = 0;
    var rafId = 0;
    var running = true;

    // Fibonacci sphere distribution
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < COUNT; i++) {
      var y = 1 - (i / (COUNT - 1)) * 2;
      var rad = Math.sqrt(Math.max(0, 1 - y * y));
      var theta = golden * i;
      points.push({
        x: Math.cos(theta) * rad,
        y: y,
        z: Math.sin(theta) * rad,
        s: 0.55 + Math.random() * 0.85,
        warm: Math.random() > 0.82 // a few accent-coloured dots
      });
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W * 0.5;
      cy = H * 0.42;
      R = Math.min(W, H) * 0.46;
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      var ry = elapsed * 0.00009;
      var rx = Math.sin(elapsed * 0.00006) * 0.22;
      var cosY = Math.cos(ry), sinY = Math.sin(ry);
      var cosX = Math.cos(rx), sinX = Math.sin(rx);
      var fov = 2.6;

      for (var i = 0; i < points.length; i++) {
        var p = points[i];

        // rotate Y
        var x1 = p.x * cosY - p.z * sinY;
        var z1 = p.x * sinY + p.z * cosY;
        // rotate X
        var y1 = p.y * cosX - z1 * sinX;
        var z2 = p.y * sinX + z1 * cosX;

        var depth = (z2 + 1) * 0.5;                 // 0 = far, 1 = near
        var scale = fov / (fov - z2);
        var sx = cx + x1 * R * scale;
        var sy = cy + y1 * R * scale;

        if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;

        var size = p.s * (0.7 + depth * 1.5);
        var alpha = 0.06 + depth * 0.5;

        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fillStyle = p.warm
          ? 'rgba(167,139,250,' + (alpha * 0.9).toFixed(3) + ')'
          : 'rgba(103,232,249,' + alpha.toFixed(3) + ')';
        ctx.fill();
      }

      // faint horizon ellipse
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 0.98, R * 0.2, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56,189,248,0.06)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    function frame(t) {
      if (!running) return;
      if (!last) last = t;
      var delta = Math.min(t - last, 48);
      last = t;
      elapsed += reduceMotion ? 0 : delta;
      draw();
      rafId = window.requestAnimationFrame(frame);
    }

    function start() {
      if (rafId) return;
      running = true;
      last = 0;
      rafId = window.requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    resize();
    draw();
    if (!reduceMotion) start();

    window.addEventListener('resize', function () {
      resize();
      draw();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (!reduceMotion) start();
    });
  })();

  /* ---------------------------------------------------------------
     Navigation: sticky style, mobile menu, scroll spy
  --------------------------------------------------------------- */
  var nav = document.getElementById('nav');
  var navToggle = document.getElementById('nav-toggle');
  var navLinks = document.getElementById('nav-links');

  function closeMenu() {
    if (!navLinks || !navToggle) return;
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });

    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });

    document.addEventListener('click', function (e) {
      if (!navLinks.classList.contains('open')) return;
      if (navLinks.contains(e.target) || navToggle.contains(e.target)) return;
      closeMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* Scroll progress + sticky nav state */
  var progressBar = document.getElementById('progress-bar');
  var ticking = false;

  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;

    if (progressBar) progressBar.style.transform = 'scaleX(' + ratio + ')';
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 24);

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScroll);
  }, { passive: true });
  onScroll();

  /* ---------------------------------------------------------------
     Reveal on scroll
  --------------------------------------------------------------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    reveals.forEach(function (el) { revealObserver.observe(el); });
  }

  /* Scroll spy */
  var spyLinks = Array.prototype.slice.call(
    document.querySelectorAll('#nav-links a[href^="#"]')
  );

  if ('IntersectionObserver' in window && spyLinks.length) {
    var spyFor = {};

    spyLinks.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      if (id && (!spyFor[id] || !spyFor[id].classList.contains('nav-cta'))) {
        spyFor[id] = link;
      }
    });

    // Observe every section the nav can point to, plus the hero so the
    // highlight clears when the visitor scrolls back to the top.
    var spyTargets = {};
    Object.keys(spyFor).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spyTargets[id] = el;
    });
    var hero = document.getElementById('home');
    if (hero) spyTargets.home = hero;

    var spyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        if (!Object.prototype.hasOwnProperty.call(spyTargets, id)) return;

        spyLinks.forEach(function (l) { l.classList.remove('active'); });
        var link = spyFor[id];
        if (link) link.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    Object.keys(spyTargets).forEach(function (id) {
      spyObserver.observe(spyTargets[id]);
    });
  }

  /* ---------------------------------------------------------------
     3D pointer tilt (hero ID card + [data-tilt] cards)
  --------------------------------------------------------------- */
  var supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function applyTilt(el, maxTilt) {
    el.addEventListener('pointermove', function (e) {
      var rect = el.getBoundingClientRect();
      var px = (e.clientX - rect.left) / rect.width;   // 0..1
      var py = (e.clientY - rect.top) / rect.height;   // 0..1
      var ry = (px - 0.5) * maxTilt * 2;
      var rx = -(py - 0.5) * maxTilt * 2;

      el.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      el.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });

    el.addEventListener('pointerleave', function () {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--mx', '50%');
      el.style.setProperty('--my', '50%');
      el.style.setProperty('--gx', '50%');
      el.style.setProperty('--gy', '25%');
    });
  }

  if (supportsHover && !reduceMotion) {
    var idCard = document.getElementById('id-card');
    if (idCard) applyTilt(idCard, 9);
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      applyTilt(el, 5);
    });
  }

  /* ---------------------------------------------------------------
     Floating hero chips get a light parallax drift
  --------------------------------------------------------------- */
  var heroScene = document.querySelector('.hero-scene');
  var chips = heroScene ? Array.prototype.slice.call(heroScene.querySelectorAll('.float-chip')) : [];

  if (heroScene && chips.length && supportsHover && !reduceMotion) {
    var sceneMove = false;
    window.addEventListener('pointermove', function (e) {
      if (sceneMove) return;
      sceneMove = true;
      window.requestAnimationFrame(function () {
        var nx = e.clientX / window.innerWidth - 0.5;
        var ny = e.clientY / window.innerHeight - 0.5;
        chips.forEach(function (chip, i) {
          var depth = 6 + i * 4;
          chip.style.setProperty('--px', (nx * depth).toFixed(1) + 'px');
          chip.style.setProperty('--py', (ny * depth).toFixed(1) + 'px');
        });
        sceneMove = false;
      });
    }, { passive: true });
  }

  /* ---------------------------------------------------------------
     Phone chooser modal
  --------------------------------------------------------------- */
  var modal = document.getElementById('phone-modal');
  var modalCard = modal ? modal.querySelector('.modal-card') : null;
  var lastFocus = null;
  var PHONE = '+917702677656';
  var WHATSAPP_TEXT = 'Hi AMIREDDY ANJIREDDY';

  function focusable() {
    if (!modalCard) return [];
    return Array.prototype.slice.call(
      modalCard.querySelectorAll(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
    ).filter(function (el) { return el.offsetParent !== null; });
  }

  function openModal(trigger) {
    if (!modal) return;
    lastFocus = trigger || document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    var items = focusable();
    if (items.length) {
      // Focus the first real action, not the close button
      var first = items.filter(function (el) { return el.id === 'dialer-action'; })[0] || items[0];
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { first.focus(); });
      });
    }
  }

  function closeModal() {
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }

  document.querySelectorAll('[data-open-phone]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      openModal(btn);
    });
  });

  document.querySelectorAll('[data-close-phone]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      closeModal();
    });
  });

  document.addEventListener('keydown', function (e) {
    if (!modal || !modal.classList.contains('open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }

    if (e.key === 'Tab') {
      var items = focusable();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* Dialer */
  var dialer = document.getElementById('dialer-action');
  if (dialer) {
    dialer.addEventListener('click', function () {
      closeModal();
      window.location.href = 'tel:' + PHONE;
    });
  }

  /* WhatsApp */
  var whatsapp = document.getElementById('whatsapp-action');
  if (whatsapp) {
    whatsapp.addEventListener('click', function () {
      var url = 'https://wa.me/' + PHONE.replace(/\D/g, '') +
        '?text=' + encodeURIComponent(WHATSAPP_TEXT);
      closeModal();
      window.open(url, '_blank', 'noopener');
    });
  }
})();
