/* Shared behaviour: app links, nav state, product-plate tabs, diagram drawing, scroll reveal. No dependencies. */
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
        el.style.transitionDelay = Math.min(idx, 6) * 60 + 'ms';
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
