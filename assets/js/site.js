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

  // ---- motion: quiet by design. Content is never held back for long: each section below the
  // first screen fades in once, softly, as it arrives. No rising, no delays, no counting numbers.
  var reduce = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]nomo\b/.test(location.search);
  var root2 = document.documentElement;
  $$('.rv').forEach(function (el) { el.classList.add('in'); });
  if (!reduce && 'IntersectionObserver' in window) try {
    var vh = window.innerHeight;
    var parts = $$('main > *').slice(1).filter(function (el) { return el.getBoundingClientRect().top > vh; });
    if (parts.length) {
      root2.classList.add('qm');
      var fio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { fio.unobserve(e.target); e.target.classList.add('in'); } });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
      parts.forEach(function (el) { el.classList.add('qf'); fio.observe(el); });
      var showAll = function () { parts.forEach(function (el) { el.classList.add('in'); }); };
      window.addEventListener('beforeprint', showAll);
      window.addEventListener('hashchange', showAll);
      if (location.hash) showAll();
      setTimeout(showAll, 4000); // safety net: nothing stays hidden
    }
  } catch (err) { root2.classList.remove('qm'); $$('.qf').forEach(function (el) { el.classList.add('in'); }); }
})();
