/* Vikash Sahu site script. Everything works without it; this adds the menu, the phone
   bottom bar, swipe-row dots, the quiz and form handling. */
(function () {
  'use strict';

  // ---- settings: fill these in before going live ----------------------------
  var CONFIG = {
    whatsapp: '',      // full number with country code, digits only, country code first, no + or spaces
    formEndpoint: ''   // optional: a form service URL that accepts JSON POSTs (Formspree, Make, GoHighLevel webhook)
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---- mobile menu -------------------------------------------------------------
  var mbtn = $('.mbtn'), mnav = $('#mnav'), hdr = $('header'), root = document.documentElement, mnTimer;
  function menuOpen() { return mbtn && mbtn.getAttribute('aria-expanded') === 'true'; }
  function setMenu(open) {
    if (!mbtn || !mnav) return;
    clearTimeout(mnTimer);
    mbtn.setAttribute('aria-expanded', String(open));
    mbtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    root.classList.toggle('mn-lock', open);
    if (open) {
      if (hdr) root.style.setProperty('--hh', Math.round(hdr.getBoundingClientRect().bottom) + 'px');
      mnav.hidden = false;
      requestAnimationFrame(function () { requestAnimationFrame(function () { mnav.classList.add('open'); }); });
    } else {
      mnav.classList.remove('open');
      mnTimer = setTimeout(function () { mnav.hidden = true; }, 230);
    }
  }
  if (mbtn && mnav) {
    mbtn.addEventListener('click', function () { setMenu(!menuOpen()); });
    $$('a', mnav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen()) { setMenu(false); mbtn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 980 && menuOpen()) setMenu(false); });
  }

  // ---- footer groups fold on phones ----------------------------------------------
  if (window.matchMedia && window.matchMedia('(max-width:620px)').matches) {
    $$('details.fcol').forEach(function (d) { d.open = false; });
  }
  if (window.matchMedia) {
    var _fm = window.matchMedia('(min-width:621px)');
    var _fo = function () { if (_fm.matches) $$('details.fcol').forEach(function (d) { d.open = true; }); };
    if (_fm.addEventListener) _fm.addEventListener('change', _fo); else if (_fm.addListener) _fm.addListener(_fo);
  }

  // ---- WhatsApp links ------------------------------------------------------------
  if (CONFIG.whatsapp) {
    $$('[data-wa]').forEach(function (a) {
      a.href = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent('Hi Vikash, I found your site and want to talk about my funnel.');
      a.target = '_blank'; a.rel = 'noopener';
    });
  }

  // ---- phone bottom bar: shows once the first section has scrolled past --------
  var bar = $('#bar'), first = $('main > section');
  if (bar && first && 'IntersectionObserver' in window) {
    var footer = $('footer'), pastTop = false, atFooter = false;
    var set = function () {
      var on = pastTop && !atFooter;
      bar.classList.toggle('on', on);
      bar.setAttribute('aria-hidden', String(!on));
      $$('a', bar).forEach(function (a) { a.tabIndex = on ? 0 : -1; });
    };
    new IntersectionObserver(function (e) { pastTop = !e[0].isIntersecting; set(); }).observe(first);
    if (footer) new IntersectionObserver(function (e) { atFooter = e[0].isIntersecting; set(); }).observe(footer);
  }

  // ---- swipe-row dots ------------------------------------------------------------
  $$('.dots').forEach(function (dots) {
    var row = dots.previousElementSibling;
    if (!row) return;
    var marks = $$('i', dots);
    row.addEventListener('scroll', function () {
      var max = row.scrollWidth - row.clientWidth;
      var i = max > 0 ? Math.round((row.scrollLeft / max) * (marks.length - 1)) : 0;
      marks.forEach(function (m, n) { m.classList.toggle('on', n === i); });
    }, { passive: true });
  });

  // ---- forms -------------------------------------------------------------------------
  $$('form[data-form]').forEach(function (form) {
    var msg = $('.fmsg', form), btn = $('button[type=submit]', form);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var bad = $$('[required]', form).filter(function (f) { return !f.value.trim(); });
      if (bad.length) { msg.textContent = 'Please fill in your name and WhatsApp number.'; msg.className = 'small fmsg err'; bad[0].focus(); return; }
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      data.form = form.getAttribute('data-form'); data.page = location.pathname;
      var done = function (t) { msg.textContent = t; msg.className = 'small fmsg ok'; form.reset(); };
      if (CONFIG.formEndpoint) {
        btn.disabled = true;
        fetch(CONFIG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw 0; done(data.form === 'audit' ? 'Thanks. I’ll message you on WhatsApp to pick a time.' : 'Thanks. The checklist is on its way to your WhatsApp.'); })
          .catch(function () { msg.textContent = 'That didn’t go through. Please try again.'; msg.className = 'small fmsg err'; })
          .then(function () { btn.disabled = false; });
      } else if (CONFIG.whatsapp) {
        var lines = Object.keys(data).filter(function (k) { return data[k] && k !== 'page'; }).map(function (k) { return k + ': ' + data[k]; });
        window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent('Hi Vikash, ' + (data.form === 'audit' ? 'I’d like a free funnel audit.' : 'please send me the WhatsApp follow-up checklist.') + '\n' + lines.join('\n')), '_blank', 'noopener');
        done('WhatsApp is opening with your details. Press send there.');
      } else {
        msg.textContent = 'This form isn’t switched on yet. Please check back soon.'; msg.className = 'small fmsg err';
      }
    });
  });

  // ---- funnel quiz -------------------------------------------------------------------
  var quiz = $('#quiz'), res = $('#qres');
  if (quiz && res) {
    var fixes = JSON.parse(quiz.getAttribute('data-fixes') || '[]');
    quiz.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var leaks = [], missing = null;
      fixes.forEach(function (fix, i) {
        var c = $('input[name=q' + i + ']:checked', quiz);
        if (!c) { if (missing === null) missing = i; return; }
        if (c.value !== '0') leaks.push({ fix: fix, big: c.value === '2' });
      });
      if (missing !== null) { $('input[name=q' + missing + ']', quiz).focus(); return; }
      leaks.sort(function (a, b) { return b.big - a.big; });
      var esc = function (s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
      res.innerHTML = leaks.length
        ? '<span class="eb">Your result</span><h2>Your funnel has ' + leaks.length + ' leak' + (leaks.length > 1 ? 's' : '') + '.</h2><p class="sub" style="margin-top:8px">Here’s the fix for each, biggest first.</p><ul>' +
          leaks.map(function (l) { return '<li>' + esc(l.fix) + '</li>'; }).join('') + '</ul><a class="btn lg" href="../audit/">Get a free audit of these leaks</a>'
        : '<span class="eb">Your result</span><h2>No leaks found.</h2><p class="sub" style="margin-top:8px">Your funnel looks strong. A free audit can still find the next gain.</p><a class="btn lg" href="../audit/" style="margin-top:18px">Book a free audit</a>';
      res.hidden = false; res.focus(); res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // ---- motion: entrance, scroll reveal, stagger, count-up, gentle parallax -------
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]nomo\b/.test(location.search);
  var canIO = 'IntersectionObserver' in window;
  var root = document.documentElement;
  if (reduce || !canIO) {
    $$('.rv').forEach(function (el) { el.classList.add('in'); });
  } else try {
    root.classList.add('mo');
    // Hero: staggered entrance on load
    $$('.hero .w > *, .ph-hero .w > *').forEach(function (el, i) { el.classList.add('hin'); el.style.setProperty('--i', i); });
    var stage = $('.hero .stage'); if (stage) { stage.classList.add('hin', 'stagein'); stage.style.setProperty('--i', 5); }
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('ready'); }); });

    // Section reveal targets: headings, bands and single blocks
    var single = 'main section .hd, main section .band, main section .final > *, main .founder > *, main .proc > *, main .flowwrap > *, main .small.c, main article.cs-hero, main .prose > *, main .blk, main .formcard, main .report, main .two > *, main .wl > *, main .sph, main .proofcard';
    $$(single).forEach(function (el) { if (!el.closest('.hero, .ph-hero')) el.classList.add('rv'); });
    // Card groups: children rise one after another
    var groups = '.sxg, .hiw, .who, .pillars, .pers, .res, .wall, .blog, .faqs, .stats, .bento, .vs, .flow, .cards, .grid, .kpis, .shots, .cities, .list, .cs-grid, .grid3, .wlist, .svc, .ticks, .gets, .tsteps, .others, .svgrid, .tchips, .sp-for, .sp-pains, .sp-grid, .sp-steps';
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        e.target.classList.add('in');
        if (e.target.classList.contains('stg')) $$(':scope > .st', e.target).forEach(function (c) { c.classList.add('in'); });
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    $$(groups).forEach(function (g) {
      if (g.closest('.hero, .ph-hero') || g.classList.contains('stg')) return;
      g.classList.add('stg');
      $$(':scope > *', g).forEach(function (c, i) { c.classList.add('rv', 'st'); c.style.setProperty('--i', Math.min(i, 6)); });
      io.observe(g);
    });
    $$('.rv').forEach(function (el) {
      if (el.classList.contains('st')) return;
      if (el.parentElement && el.parentElement.closest('.rv')) { el.classList.add('in'); return; }
      io.observe(el);
    });

    // Safety net: never leave content hidden
    var showAll = function () { $$('.rv').forEach(function (el) { el.classList.add('in'); }); };
    window.addEventListener('beforeprint', showAll);
    setTimeout(function () { $$('.rv:not(.in)').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < window.innerHeight * 1.5) el.classList.add('in'); }); }, 2500);

    // Count-up for headline numbers (keeps Indian digit grouping, ₹, x and decimals)
    var fmtIN = function (n) { var s = String(n), last = s.slice(-3), rest = s.slice(0, -3); return rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last : last; };
    var counters = $$('.fnl-s b, .sx-pr b, .who .wp b');
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; cio.unobserve(e.target);
        var el = e.target, txt = el.textContent.trim(), m = txt.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
        if (!m) return;
        var pre = m[1], num = m[2], post = m[3], dec = (num.split('.')[1] || '').length, target = parseFloat(num.replace(/,/g, ''));
        if (!(target > 0)) return;
        var t0 = null, dur = target > 1000 ? 1600 : 1100;
        var step = function (t) {
          if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 4), v = target * k;
          var out = dec ? v.toFixed(dec) : fmtIN(Math.round(v));
          el.textContent = pre + out + post;
          if (p < 1) requestAnimationFrame(step); else el.textContent = txt;
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });

    // Gentle parallax on the hero phones and float cards
    var screens = $('.hero .screens'), fls = $$('.hero .fl'), ticking = false;
    if (screens && window.innerWidth > 620) {
      var onScroll = function () {
        if (ticking) return; ticking = true;
        requestAnimationFrame(function () {
          var y = Math.min(window.scrollY, 900);
          screens.style.transform = 'translate3d(0,' + (y * -0.06).toFixed(1) + 'px,0)';
          fls.forEach(function (f, i) { f.style.transform = 'translate3d(0,' + (y * (i ? -0.14 : -0.1)).toFixed(1) + 'px,0)'; });
          ticking = false;
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    // Thin reading progress line under the header
    var bar2 = document.createElement('div'); bar2.className = 'sprog'; bar2.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar2);
    var prog = function () { var h = document.documentElement.scrollHeight - window.innerHeight; bar2.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')'; };
    window.addEventListener('scroll', prog, { passive: true }); prog();
  } catch (err) { root.classList.remove('mo'); $$('.rv').forEach(function (el) { el.classList.add('in'); }); }
})();
