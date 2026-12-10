/* Mostafa Mohamed · portfolio — motion layer */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var hasG = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* copy email */
  $$('.copy[data-email]').forEach(function (b) {
    b.addEventListener('click', function () {
      var e = b.dataset.email, s = b.querySelector('span'), old = s.textContent;
      var done = function () { s.textContent = 'Copied!'; setTimeout(function () { s.textContent = old; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(e).then(done, function () { location.href = 'mailto:' + e; });
      else location.href = 'mailto:' + e;
    });
  });
  $$('.yr').forEach(function (y) { y.textContent = new Date().getFullYear(); });

  /* orbit of tool icons around the portrait (rAF, works without GSAP) */
  var orbs = $$('.orb'), por = $('.hero-portrait');
  if (orbs.length && por) {
    var t0 = performance.now();
    (function spin(now) {
      var w = por.offsetWidth, h = por.offsetHeight, k = w < 320 ? 0.62 : 0.72, rx = w * k, ry = w * (w < 320 ? 0.07 : 0.13), cx = w / 2, cy = h * (w < 320 ? 0.60 : 0.70);
      var a0 = reduce ? 0 : (now - t0) / 1000 * 0.22, tilt = -9 * Math.PI / 180;
      orbs.forEach(function (o, i) {
        var a = a0 + i * (Math.PI * 2 / orbs.length), x = Math.cos(a) * rx, y = Math.sin(a) * ry;
        var X = x * Math.cos(tilt) - y * Math.sin(tilt), Y = x * Math.sin(tilt) + y * Math.cos(tilt);
        var front = Math.sin(a) > 0, s = 0.78 + 0.22 * (Math.sin(a) + 1) / 2;
        o.style.transform = 'translate(' + (cx + X - o.offsetWidth / 2) + 'px,' + (cy + Y - o.offsetHeight / 2) + 'px) scale(' + s.toFixed(3) + ')';
        o.style.zIndex = front ? 4 : 0; o.style.opacity = front ? 1 : 0.16;
      });
      if (!reduce) requestAnimationFrame(spin);
    })(t0);
  }

  /* nav gets a solid background once the page scrolls */
  var nav = $('.nav'), onS = function () { if (nav) nav.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onS, { passive: true }); onS();

  var loader = $('.loader');
  if (!hasG || reduce) {
    if (loader) loader.remove();
    $$('.w').forEach(function (w) { w.style.opacity = 1; });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('motion');

  /* Lenis smooth scroll synced with ScrollTrigger */
  var lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); if (id.length < 2) return;
        var el = $(id); if (!el) return; e.preventDefault(); lenis.scrollTo(el, { offset: 0, duration: 1.4 });
      });
    });
  }

  /* progress bar */
  gsap.to('.bar', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  /* preloader -> hero intro */
  var n = $('.loader-n'), c = { v: 0 }, intro = gsap.timeline({ paused: true });
  intro.from('.hero-name .ch > span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.035 })
    .from('.hero-portrait img', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0.25)
    .from('.ring', { scale: 0.6, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0.35)
    .from('.orb', { opacity: 0, duration: 0.8, stagger: 0.06 }, 0.6)
    .from('.hero-k, .hero-line, .hero-sub, .hero-cta > *, .nav', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.05 }, 0.5);
  gsap.timeline()
    .to(c, { v: 100, duration: 0.45, ease: 'power2.inOut', onUpdate: function () { if (n) n.textContent = Math.round(c.v); } })
    .to(loader, { yPercent: -100, duration: 0.6, ease: 'expo.inOut' }, '+=0.05')
    .add(function () { intro.play(); }, '-=0.5')
    .add(function () { if (loader) loader.remove(); });

  /* hero parallax out */
  gsap.to('.hero-name', { yPercent: -30, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-portrait', { y: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* stats counters */
  $$('.st b').forEach(function (b) {
    var m = b.textContent.match(/^([^\d]*)([\d.,]+)(.*)$/); if (!m) return;
    var end = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, o = { v: 0 };
    ScrollTrigger.create({ trigger: '.strip', start: 'top 90%', once: true, onEnter: function () {
      gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: function () {
        var s = o.v.toFixed(dec); if (end >= 1000) s = Math.round(o.v).toLocaleString('en-US'); b.textContent = m[1] + s + m[3];
      } });
    } });
  });

  /* reveals */
  $$('.kicker, .h2, .pillar, .cta-sub, .cta-row, .sum-row, .arch li, .scene-nums, .job, .cred, .about-text p, .xp .head p, .work-sub').forEach(function (el) {
    el.classList.add('rv');
    gsap.to(el, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  $$('.huge .line > span, .scene-title .line > span, .cta-title').forEach(function (el) {
    gsap.from(el, { yPercent: 105, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  /* project scenes: clip-path expand + image drift + sheen */
  $$('.scene').forEach(function (s) {
    var media = $('.proj-box', s);
    gsap.fromTo(media, { clipPath: 'inset(6% 5% 6% 5% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none',
      scrollTrigger: { trigger: s, start: 'top 90%', end: 'top 35%', scrub: true } });
    gsap.fromTo($$('.scene-media img', s), { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo($('.scene-n', s), { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'expo.out', duration: 1.2, scrollTrigger: { trigger: s, start: 'top 75%', once: true } });
    gsap.to($('.sheen', s), { xPercent: 240, duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: media, start: 'top 55%', once: true } });
  });

  /* mission: words light up as you scroll */
  var words = $$('.mission .w');
  if (words.length) {
    ScrollTrigger.create({
      trigger: '.mission', start: 'top 70%', end: 'bottom 60%', scrub: true,
      onUpdate: function (self) {
        var upto = Math.round(self.progress * words.length);
        words.forEach(function (w, i) { w.style.opacity = i < upto ? 1 : 0.16; });
      }
    });
  }

  /* cursor + magnetic buttons */
  if (fine) {
    var cur = $('.cursor'), cx2 = gsap.quickTo(cur, 'x', { duration: 0.25 }), cy2 = gsap.quickTo(cur, 'y', { duration: 0.25 });
    window.addEventListener('mousemove', function (e) { cur.classList.add('on'); cx2(e.clientX); cy2(e.clientY); });
    $$('a, button').forEach(function (a) {
      a.addEventListener('mouseenter', function () { cur.classList.add('big'); });
      a.addEventListener('mouseleave', function () { cur.classList.remove('big'); });
    });
    $$('.magnetic').forEach(function (m) {
      m.addEventListener('mousemove', function (e) { var r = m.getBoundingClientRect();
        gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4, ease: 'power3.out' }); });
      m.addEventListener('mouseleave', function () { gsap.to(m, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,.4)' }); });
    });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();

/* ===== v2: language switch + project gallery ===== */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function setLang(l) {
    root.setAttribute('data-lang', l);
    root.lang = l;
    root.dir = l === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem('mm-lang', l); } catch (e) {}
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.set === l ? 'true' : 'false'); });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }
  $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.set); }); });
  setLang(root.getAttribute('data-lang') || 'en');

  var G = window.SF_G || {}, lb = $('#lb'), lbImg = $('#lbImg'), gal = [], gi = 0;
  function L() { return root.getAttribute('data-lang') === 'ar' ? 'ar' : 'en'; }
  function show() {
    var it = gal[gi];
    lbImg.src = it.src; lbImg.alt = it[L()];
    $('#lbCap').textContent = it[L()];
    $('#lbCount').textContent = (gi + 1) + ' / ' + gal.length;
    $('#lbPrev').hidden = $('#lbNext').hidden = gal.length < 2;
  }
  function close() { lb.hidden = true; root.style.overflow = ''; }
  $$('[data-gallery]').forEach(function (b) {
    var open = function () {
      gal = G[b.dataset.gallery] || [];
      if (!gal.length) return;
      gi = 0; show(); lb.hidden = false; root.style.overflow = 'hidden'; $('#lbClose').focus();
    };
    b.addEventListener('click', open);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
  if (lb) {
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', function () { gi = (gi - 1 + gal.length) % gal.length; show(); });
    $('#lbNext').addEventListener('click', function () { gi = (gi + 1) % gal.length; show(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') $('#lbPrev').click();
      if (e.key === 'ArrowRight') $('#lbNext').click();
    });
  }
})();
