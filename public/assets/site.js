/* Shared behaviour: app links, nav state, tabs, overlays, eased anchor scrolling, gentle parallax, scroll reveal.
   No dependencies. */
(function () {
  document.documentElement.classList.add('js');
  var cfg = window.RELAY_SITE || {};
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', function () {
    // "Log in" goes to the Relay application (configured in config.js).
    document.querySelectorAll('[data-app-login]').forEach(function (a) { if (cfg.appUrl) a.href = cfg.appUrl; else a.hidden = true; });

    var nav = document.querySelector('[data-nav]');
    if (nav) {
      var onScroll = function () { nav.classList.toggle('nav--scrolled', window.scrollY > 8); };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    // Product plate: accessible tabs (click, arrow keys, Home/End).
    document.querySelectorAll('[role="tablist"]').forEach(function (list) {
      var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.tabIndex = on ? 0 : -1;
          var panel = document.getElementById(t.getAttribute('aria-controls'));
          if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { select(t, false); });
        t.addEventListener('keydown', function (e) {
          var n = null;
          if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
          else if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
          else if (e.key === 'Home') n = tabs[0];
          else if (e.key === 'End') n = tabs[tabs.length - 1];
          if (n) { e.preventDefault(); select(n, true); }
        });
      });
    });

    // ---- Overlays: [data-open="dialog-id"] opens a native <dialog class="ov"> (modal, drawer or full screen).
    // Native modal dialogs give focus containment, Escape and an inert page; this adds the animations, backdrop
    // click, scroll lock and focus return. A trigger that is a link still works as a link where dialogs are missing.
    var root = document.documentElement;
    function finishClose(d) { d.classList.remove('is-closing'); if (d.open) d.close(); }
    function closeOverlay(d) {
      if (!d.open || d.classList.contains('is-closing')) return;
      if (reduced) { finishClose(d); return; }
      d.classList.add('is-closing');
      setTimeout(function () { finishClose(d); }, 210);
    }
    document.querySelectorAll('dialog.ov').forEach(function (d) {
      d.addEventListener('cancel', function (e) { e.preventDefault(); closeOverlay(d); });
      // Keep Tab and Shift+Tab inside the open window (native dialogs can let focus leave to the browser bar).
      d.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab') return;
        var f = Array.prototype.filter.call(d.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, select, textarea'), function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || !d.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !d.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      });
      d.addEventListener('click', function (e) { if (e.target === d && d.getAttribute('data-backdrop') !== 'static') closeOverlay(d); });
      d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { closeOverlay(d); }); });
      d.addEventListener('close', function () {
        if (!document.querySelector('dialog.ov[open]')) root.classList.remove('ov-lock');
        if (d._trigger && document.contains(d._trigger)) d._trigger.focus({ preventScroll: true });
      });
    });
    document.querySelectorAll('[data-open]').forEach(function (t) {
      t.addEventListener('click', function (e) {
        var d = document.getElementById(t.getAttribute('data-open'));
        if (!d || typeof d.showModal !== 'function') return;
        e.preventDefault();
        d._trigger = t;
        d.classList.remove('is-closing');
        d.showModal();
        root.classList.add('ov-lock');
        var first = d.querySelector('[data-autofocus]') || d.querySelector('.ov__close');
        if (first) first.focus({ preventScroll: true });
        var panel = d.querySelector('.ov__panel'); if (panel) panel.scrollTop = 0;
      });
    });

    // ---- Anchor links on the same page: an eased, distance-aware scroll instead of the instant jump.
    // Ordinary wheel, touch and keyboard scrolling are never touched; any of them cancels a running glide.
    var glide = null;
    function stopGlide() { glide = null; }
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stopGlide, { passive: true }); });
    function glideTo(y) {
      y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
      if (reduced) { window.scrollTo(0, y); return; }
      var from = window.scrollY, dist = y - from;
      if (Math.abs(dist) < 2) return;
      var dur = Math.min(1100, Math.max(520, Math.abs(dist) * 0.32)), t0 = null, me = {};
      glide = me;
      function step(ts) {
        if (glide !== me) return;
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        window.scrollTo(0, from + dist * e);
        if (p < 1) requestAnimationFrame(step); else glide = null;
      }
      requestAnimationFrame(step);
    }
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || a.hasAttribute('data-open') || a.target === '_blank') return;
      var url = new URL(a.getAttribute('href'), location.href);
      var here = location.pathname.replace(/index\.html$/, ''), there = url.pathname.replace(/index\.html$/, '');
      if (url.origin !== location.origin || there !== here || url.hash.length < 2) return;
      var target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      glideTo(target.getBoundingClientRect().top + window.scrollY - pad);
      if (history.pushState) history.pushState(null, '', url.hash);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });

    // ---- Gentle depth: [data-parallax="0.06"] drifts against the scroll while near the top. Large screens with a
    // mouse only, never under reduced motion.
    var px = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
    if (px.length && !reduced && window.matchMedia('(min-width: 1081px) and (pointer: fine)').matches) {
      var pxTick = false;
      var drift = function () {
        pxTick = false;
        var y = window.scrollY;
        if (y > window.innerHeight * 1.4) return;
        px.forEach(function (el) { el.style.transform = 'translate3d(0,' + (y * parseFloat(el.getAttribute('data-parallax'))).toFixed(1) + 'px,0)'; });
      };
      window.addEventListener('scroll', function () { if (!pxTick) { pxTick = true; requestAnimationFrame(drift); } }, { passive: true });
    }

    // Elements that animate once they come into view: .reveal (fade up) and [data-draw] (line diagram).
    // Plain scroll/resize checks (no IntersectionObserver), so it also works where observers are throttled.
    var draws = Array.prototype.slice.call(document.querySelectorAll('[data-draw]'));
    if (reduced) { draws.forEach(function (d) { d.classList.add('is-drawn'); }); return; }
    var pending = [];
    document.querySelectorAll('.reveal').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return; // visible now: no animation
      el.classList.add('reveal-pending');
      pending.push(el);
    });
    var ticking = false;
    function check() {
      ticking = false;
      var limit = window.innerHeight * 0.92;
      pending = pending.filter(function (el) {
        if (el.getBoundingClientRect().top >= limit) return true;
        var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
        el.style.transitionDelay = Math.min(idx, 5) * 80 + 'ms';
        el.classList.add('is-in');
        return false;
      });
      draws = draws.filter(function (d) {
        if (d.getBoundingClientRect().top >= window.innerHeight * 0.8) return true;
        d.classList.add('is-drawn');
        return false;
      });
      if (!pending.length && !draws.length) { window.removeEventListener('scroll', onRevealScroll); window.removeEventListener('resize', onRevealScroll); clearInterval(backstop); }
    }
    function onRevealScroll() { if (!ticking) { ticking = true; setTimeout(check, 30); } }
    window.addEventListener('scroll', onRevealScroll, { passive: true });
    window.addEventListener('resize', onRevealScroll);
    // Anchor jumps, restored scroll positions, or browsers that deliver no scroll events: a light periodic check
    // until everything has appeared, so content can never stay hidden.
    var backstop = setInterval(check, 300);
    setTimeout(check, 50);
  });
})();
