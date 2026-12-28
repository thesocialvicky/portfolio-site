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
        window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent('Hi Vikash, ' + (data.form === 'audit' ? 'I’d like to book a funnel audit.' : 'please send me the WhatsApp follow-up checklist.') + '\n' + lines.join('\n')), '_blank', 'noopener');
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
          leaks.map(function (l) { return '<li>' + esc(l.fix) + '</li>'; }).join('') + '</ul><a class="btn lg" href="../audit/">Book an audit of these leaks</a>'
        : '<span class="eb">Your result</span><h2>No leaks found.</h2><p class="sub" style="margin-top:8px">Your funnel looks strong. An audit can still find the next gain.</p><a class="btn lg" href="../audit/" style="margin-top:18px">Book a funnel audit</a>';
      res.hidden = false; res.focus(); res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // ---- motion: middle level. The first screen animates in pure CSS. Below it, headings and cards fade up
  // a little as they arrive (cards in a row follow 50ms apart, at most four). Anything already on screen
  // when the page opens is never hidden, and a scroll check makes sure nothing can stay hidden.
  var reduce = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]nomo\b/.test(location.search);
  var root2 = document.documentElement;
  $$('.rv').forEach(function (el) { el.classList.remove('rv'); el.classList.add('in'); });
  if (!reduce && 'IntersectionObserver' in window) try {
    var vh = window.innerHeight, items = [];
    var groups = '.sxg, .hiw, .who, .pillars, .pers, .res, .wall, .blog, .faqs, .stats, .bento, .vs, .flow, .cards, .grid, .kpis, .shots, .cities, .list, .cs-grid, .grid3, .wlist, .svc, .ticks, .gets, .tsteps, .others, .svgrid, .tchips, .sp-for, .sp-pains, .sp-grid, .sp-steps, .proc, .fbox';
    var below = function (el) { return el.getBoundingClientRect().top > vh * 0.98; };
    var mark = function (el, d) { if (!below(el)) return; el.classList.add('mr'); if (d) el.style.setProperty('--md', d + 'ms'); items.push(el); };
    var secs = $$('main section');
    secs.slice(1).forEach(function (sec) {
      if (sec.closest('.hero, .ph-hero')) return;
      var box = sec.querySelector(':scope > .w') || sec;
      $$(':scope > *', box).forEach(function (c) {
        if (c.matches(groups) && c.children.length > 1) {
          $$(':scope > *', c).forEach(function (k, i) { mark(k, Math.min(i, 3) * 50); });
        } else { mark(c, 0); }
      });
    });
    if (items.length) {
      root2.classList.add('mm');
      var show = function (el) { el.classList.add('mon'); };
      var mio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { mio.unobserve(e.target); show(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
      items.forEach(function (el) { mio.observe(el); });
      // safety net: anything that is on screen gets shown, even if the observer misses it
      var ticking = false;
      var sweep = function () {
        ticking = false;
        var h = window.innerHeight;
        items.forEach(function (el) { if (!el.classList.contains('mon') && el.getBoundingClientRect().top < h) show(el); });
      };
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; setTimeout(sweep, 250); } }, { passive: true });
      var showAll = function () { items.forEach(show); };
      window.addEventListener('beforeprint', showAll);
      window.addEventListener('hashchange', function () { setTimeout(sweep, 50); });
      if (location.hash) setTimeout(sweep, 400);
    }
  } catch (err) { root2.classList.remove('mm'); $$('.mr').forEach(function (el) { el.classList.add('mon'); }); }
})();

/* How I work: the stage you point at or tap shows its picture (laptop) */
(function(){var w=document.querySelector('.hiwx');if(!w)return;var li=w.querySelectorAll('.hiw li'),v=w.querySelectorAll('.hv');
function set(i){li.forEach(function(x){x.classList.toggle('on',x.dataset.i==i)});v.forEach(function(x){x.classList.toggle('on',x.dataset.i==i)})}
li.forEach(function(x){x.addEventListener('mouseenter',function(){set(x.dataset.i)});x.addEventListener('focusin',function(){set(x.dataset.i)})});})();
/* header gets its white background once the page moves */
(function(){var h=document.querySelector('header');if(!h)return;function f(){h.classList.toggle('scrolled',window.scrollY>8)}f();window.addEventListener('scroll',f,{passive:true});})();

/* Motion clips: load and play only when on screen; still picture when motion is off or data saver is on. */
(function () {
  var vids = document.querySelectorAll('video.mv');
  if (!vids.length) return;
  var reduce = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]nomo\b/.test(location.search);
  var save = navigator.connection && navigator.connection.saveData;
  if (reduce || save || !('IntersectionObserver' in window)) return;
  Array.prototype.forEach.call(vids, function (v) { if (v.dataset.p0) v.poster = v.dataset.p0; });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) {
        if (!v.offsetWidth) return;
        if (!v.dataset.ld) { Array.prototype.forEach.call(v.querySelectorAll('source'), function (s) { s.src = s.dataset.src; }); v.load(); v.dataset.ld = '1'; }
        if (v.dataset.done) return;
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) v.pause();
    });
  }, {threshold: 0.4});
  Array.prototype.forEach.call(vids, function (v) {
    io.observe(v);
    if (v.dataset.once) v.addEventListener('ended', function () { v.dataset.done = '1'; });
  });
})();

/* Hero typing line: the phrase is fully there on load, then calmly retypes a few honest outcomes.
   Off for reduced motion, data saver and ?nomo. Pauses when the hero is off screen or the tab is hidden. */
(function () {
  var el = document.querySelector('.hty[data-ty]');
  if (!el) return;
  var wrap = el.parentNode, h1 = el.closest('h1');
  var reduce = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]nomo\b/.test(location.search);
  var save = navigator.connection && navigator.connection.saveData;
  if (reduce || save) return;
  var list = el.getAttribute('data-ty').split('|').map(function (t) { return t.replace('~', '\n'); });
  function fit() {
    var cur = el.textContent, max = 0;
    wrap.style.minHeight = '';
    for (var i = 0; i < list.length; i++) { el.textContent = list[i]; max = Math.max(max, wrap.offsetHeight); }
    el.textContent = cur;
    wrap.style.minHeight = max + 'px';
  }
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fit, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); else fit();
  var idx = 0, seen = true, timer = null;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen && !timer) step(); }, { threshold: 0.1 }).observe(h1);
  var state = 'hold', txt = list[0];
  function sched(fn, ms) { timer = setTimeout(function () { timer = null; fn(); }, ms); }
  function step() {
    if (!seen || document.hidden) { timer = null; return; }
    if (state === 'hold') { state = 'del'; h1.classList.add('hty-typing'); return sched(step, 40); }
    if (state === 'del') {
      if (txt.length) { txt = txt.slice(0, -1); el.textContent = txt; return sched(step, 26); }
      idx = (idx + 1) % list.length; state = 'type'; return sched(step, 280);
    }
    if (state === 'type') {
      var target = list[idx];
      if (txt.length < target.length) { txt = target.slice(0, txt.length + 1); el.textContent = txt; return sched(step, 48 + Math.random() * 34); }
      state = 'hold'; h1.classList.remove('hty-typing'); return sched(step, 2600);
    }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !timer) step(); });
  h1.classList.add('hty-on');
  sched(step, 3200);
})();

/* Solutions tabs (home). Without JS every panel shows, one under another. */
(function () {
  var box = document.querySelector('[data-stabs]');
  if (!box) return;
  box.classList.add('st-js');
  var tabs = [].slice.call(box.querySelectorAll('.st-t')), panels = [].slice.call(box.querySelectorAll('.stp'));
  function show(i, focus) {
    tabs.forEach(function (t, j) { var on = j === i; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
    panels.forEach(function (p, j) { p.classList.toggle('on', j === i); });
    if (focus) tabs[i].focus();
    var t = tabs[i], bar = t.parentNode;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(i); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = tabs.length;
      if (k === 'ArrowRight') { e.preventDefault(); show((i + 1) % n, true); }
      else if (k === 'ArrowLeft') { e.preventDefault(); show((i - 1 + n) % n, true); }
      else if (k === 'Home') { e.preventDefault(); show(0, true); }
      else if (k === 'End') { e.preventDefault(); show(n - 1, true); }
    });
  });
})();

/* App screens in the Solutions tiles: drawn at 480px wide, scaled to the tile's width (and its height kept to the tile). */
(function () {
  var boxes = [].slice.call(document.querySelectorAll('.sx-rx'));
  if (!boxes.length) return;
  function fit() {
    boxes.forEach(function (b) {
      var f = b.querySelector('.rx-fit'); if (!f) return;
      var w = b.clientWidth, h = b.clientHeight, base = +(f.getAttribute('data-base') || 480), s = w > base ? Math.min(1.3, w / base) : w / 480; if (w <= base) s = Math.min(1, w / 480);
      f.style.setProperty('--s', s.toFixed(4));
      f.style.width = Math.round(w / s) + 'px';
    });
  }
  fit();
  if (window.ResizeObserver) { var ro = new ResizeObserver(fit); boxes.forEach(function (b) { ro.observe(b); }); }
  else window.addEventListener('resize', fit);
})();
/* 28 Dec: scale the workflow canvas to its box */
(function () {
  var w = document.querySelector('.gx-cv-wrap'); if (!w) return;
  var c = w.querySelector('.gx-canvas');
  function fit() { if (window.innerWidth <= 760) { c.style.removeProperty('--gs'); return; } c.style.setProperty('--gs', (w.clientWidth / 1150).toFixed(4)); }
  fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(w); else window.addEventListener('resize', fit);
})();
