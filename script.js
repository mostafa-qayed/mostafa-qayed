(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  var $ = function (s, c) {
    return (c || document).querySelector(s);
  };
  var $$ = function (s, c) {
    return Array.prototype.slice.call((c || document).querySelectorAll(s));
  };

  $$(".yr").forEach(function (y) {
    y.textContent = new Date().getFullYear();
  });

  /* nav background + progress bar: one rAF-throttled listener, transform only */
  var nav = $(".nav"),
    bar = $(".bar"),
    ticking = false;
  var onScroll = function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (nav) nav.classList.toggle("scrolled", window.scrollY > 40);
      if (bar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform =
          "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ")";
      }
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  /* reveals: one-time, off the scroll thread */
  var rvSel =
    ".kicker, .h2, .pillar, .cta-sub, .cta-row, .sum-row, .arch li, .scene-nums, .job, .cred, .about-text p, .xp .head p, .work-sub, .scene-media, .scene-n";
  var rv = $$(rvSel);
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(
      function (es) {
        for (var i = 0; i < es.length; i++) {
          if (es[i].isIntersecting) {
            es[i].target.classList.add("in");
            io.unobserve(es[i].target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
    );
    rv.forEach(function (el) {
      el.classList.add("rv");
      io.observe(el);
    });
  }

  /* stat counters: run once, 1.1s, then gone */
  var strip = $(".strip");
  if (strip && "IntersectionObserver" in window && !reduce) {
    var seen = false;
    var co = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting || seen) return;
          seen = true;
          co.disconnect();
          $$(".st b", strip).forEach(function (b) {
            var m = b.textContent.match(/^([^\d]*)([\d.,]+)(.*)$/);
            if (!m) return;
            var end = parseFloat(m[2].replace(/,/g, "")),
              dec = (m[2].split(".")[1] || "").length;
            var t0 = performance.now(),
              dur = 1100;
            (function step(now) {
              var p = Math.min(1, (now - t0) / dur),
                e2 = 1 - Math.pow(1 - p, 3);
              var v = end * e2,
                s = dec
                  ? v.toFixed(dec)
                  : Math.round(v).toLocaleString("en-US");
              b.textContent = m[1] + s + m[3];
              if (p < 1) requestAnimationFrame(step);
            })(t0);
          });
        });
      },
      { threshold: 0.4 },
    );
    co.observe(strip);
  }

  /* orbit of tool icons around the portrait.
     Sizes measured once; z-index/opacity written only when an icon crosses to
     the front; capped at ~30fps; the loop is cancelled when the hero leaves the
     viewport or the tab is hidden. */
  var orbs = $$(".orb"),
    por = $(".hero-portrait");
  if (orbs.length && por && !reduce) {
    var ow = 0,
      oh = 0,
      ow2 = 0,
      oh2 = 0,
      rafId = 0,
      running = false,
      last = 0,
      base = 0;
    var measure = function () {
      ow = por.offsetWidth;
      oh = por.offsetHeight;
      ow2 = orbs[0].offsetWidth;
      oh2 = orbs[0].offsetHeight;
    };
    var tick = function (now) {
      if (now - last < 32) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      last = now;
      var w = ow,
        h = oh,
        k = w < 320 ? 0.62 : 0.72;
      var rx = w * k,
        ry = w * (w < 320 ? 0.07 : 0.13),
        cx = w / 2,
        cy = h * (w < 320 ? 0.6 : 0.7);
      var a0 = ((now - base) / 1000) * 0.22,
        tilt = (-9 * Math.PI) / 180,
        step = (Math.PI * 2) / orbs.length;
      for (var i = 0; i < orbs.length; i++) {
        var o = orbs[i];
        var a = a0 + i * step,
          sn = Math.sin(a),
          x = Math.cos(a) * rx,
          y = sn * ry;
        var X = x * Math.cos(tilt) - y * Math.sin(tilt),
          Y = x * Math.sin(tilt) + y * Math.cos(tilt);
        var front = sn > 0,
          sc = 0.78 + (0.22 * (sn + 1)) / 2;
        o.style.transform =
          "translate3d(" +
          (cx + X - ow2 / 2).toFixed(1) +
          "px," +
          (cy + Y - oh2 / 2).toFixed(1) +
          "px,0) scale(" +
          sc.toFixed(3) +
          ")";
        if (o._front !== front) {
          o._front = front;
          o.style.zIndex = front ? 4 : 0;
          o.style.opacity = front ? 1 : 0.16;
        }
      }
      if (running) rafId = requestAnimationFrame(tick);
    };
    var start = function () {
      if (running) return;
      running = true;
      last = 0;
      base = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    var stop = function () {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };
    measure();
    start();
    window.addEventListener("resize", measure, { passive: true });
    if (window.IntersectionObserver) {
      new IntersectionObserver(
        function (es) {
          es.forEach(function (e) {
            if (e.isIntersecting) start();
            else stop();
          });
        },
        { rootMargin: "120px" },
      ).observe(por);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else start();
    });
  }

  /* cursor + magnetic buttons: plain transforms, no library */
  if (fine && !reduce) {
    var cur = $(".cursor");
    if (cur) {
      window.addEventListener(
        "mousemove",
        function (e) {
          cur.classList.add("on");
          cur.style.transform =
            "translate3d(" + e.clientX + "px," + e.clientY + "px,0)";
        },
        { passive: true },
      );
      $$("a, button").forEach(function (a) {
        a.addEventListener("mouseenter", function () {
          cur.classList.add("big");
        });
        a.addEventListener("mouseleave", function () {
          cur.classList.remove("big");
        });
      });
    }
    $$(".magnetic").forEach(function (m) {
      m.style.transition = "transform .45s cubic-bezier(.2,.8,.2,1)";
      m.addEventListener("mousemove", function (e) {
        var r = m.getBoundingClientRect();
        m.style.transform =
          "translate3d(" +
          ((e.clientX - r.left - r.width / 2) * 0.3).toFixed(1) +
          "px," +
          ((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1) +
          "px,0)";
      });
      m.addEventListener("mouseleave", function () {
        m.style.transform = "translate3d(0,0,0)";
      });
    });
  }

  /* pointer light, two different cards, one listener:
     - toolkit cards: the glow that already sits in their corner (their own
       ::before) slides under the cursor. --gx/--gy hold the offset from its
       resting centre (width:70%, right:-20%, bottom:-30%, square), so the card's
       own glow does the moving and is back in its corner when the pointer leaves.
       The same branch writes --rx/--ry: the card leans towards the cursor, the
       corner under the pointer coming towards the viewer (max 6deg).
     - "How I work" cards: --mx/--my hold the cursor inside the card, which is
       where their edge light (::before) and interior wash (::after) are centred.
     One delegated listener, one rAF per frame, desktop pointers only. */
  if (fine && !reduce) {
    var gq = null,
      gf = 0,
      glast = 0;
    var gpaint = function () {
      gf = 0;
      var e = gq;
      if (!e) return;
      var t = e.target;
      if (!t || !t.closest) return;

      var hw = t.closest(".cred.hw");
      if (hw) {
        var hr = hw.getBoundingClientRect();
        var hx = e.clientX - hr.left,
          hy = e.clientY - hr.top;
        if (
          Math.abs(hx - (hw._mx || 0)) < 1.5 &&
          Math.abs(hy - (hw._my || 0)) < 1.5
        )
          return;
        hw._mx = hx;
        hw._my = hy;
        hw.style.setProperty("--mx", hx.toFixed(1) + "px");
        hw.style.setProperty("--my", hy.toFixed(1) + "px");
        return;
      }

      var el = t.closest(".pillar");
      if (!el) return;
      var r = el.getBoundingClientRect(),
        blob = r.width * 0.7;
      var gx = e.clientX - r.left - r.width * 0.85;
      var gy = e.clientY - r.top - (r.height * 1.2 - blob / 2);
      /* skip sub-pixel moves: the glow already glides, and a write costs a style pass */
      if (
        Math.abs(gx - (el._gx || 0)) < 1.5 &&
        Math.abs(gy - (el._gy || 0)) < 1.5
      )
        return;
      el._gx = gx;
      el._gy = gy;
      el.style.setProperty("--gx", gx.toFixed(1) + "px");
      el.style.setProperty("--gy", gy.toFixed(1) + "px");
      /* lean towards the pointer: 6deg at the far corner, 0 at the centre */
      var px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      var py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      el.style.setProperty("--rx", ((py - 0.5) * 12).toFixed(2) + "deg");
      el.style.setProperty("--ry", ((0.5 - px) * 12).toFixed(2) + "deg");
    };
    document.addEventListener(
      "pointermove",
      function (e) {
        if (e.pointerType && e.pointerType !== "mouse") return;
        /* the glows ease towards the pointer, so ~30 updates a second look the
         same as 120 and cost a third of the repaints */
        if (e.timeStamp - glast < 32) return;
        glast = e.timeStamp;
        gq = e;
        if (!gf) gf = requestAnimationFrame(gpaint);
      },
      { passive: true },
    );
  }
})();

/* ===== language switch + project gallery ===== */
(function () {
  "use strict";
  var root = document.documentElement;
  var $ = function (s, c) {
    return (c || document).querySelector(s);
  };
  var $$ = function (s, c) {
    return Array.prototype.slice.call((c || document).querySelectorAll(s));
  };

  function setLang(l) {
    root.setAttribute("data-lang", l);
    root.lang = l;
    root.dir = l === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem("mm-lang", l);
    } catch (e) {}
    $$(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.set === l ? "true" : "false");
    });
  }
  $$(".lang button").forEach(function (b) {
    b.addEventListener("click", function () {
      setLang(b.dataset.set);
    });
  });
  setLang(root.getAttribute("data-lang") || "en");

  var G = window.SF_G || {},
    lb = $("#lb"),
    lbImg = $("#lbImg"),
    gal = [],
    gi = 0;
  function L() {
    return root.getAttribute("data-lang") === "ar" ? "ar" : "en";
  }
  function show() {
    var it = gal[gi];
    lbImg.src = it.src;
    lbImg.alt = it[L()];
    $("#lbCap").textContent = it[L()];
    $("#lbCount").textContent = gi + 1 + " / " + gal.length;
    $("#lbPrev").hidden = $("#lbNext").hidden = gal.length < 2;
  }
  function close() {
    lb.hidden = true;
    root.style.overflow = "";
  }
  $$("[data-gallery]").forEach(function (b) {
    var open = function () {
      gal = G[b.dataset.gallery] || [];
      if (!gal.length) return;
      gi = 0;
      show();
      lb.hidden = false;
      root.style.overflow = "hidden";
      $("#lbClose").focus();
    };
    b.addEventListener("click", open);
    b.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });
  });
  if (lb) {
    $("#lbClose").addEventListener("click", close);
    $("#lbPrev").addEventListener("click", function () {
      gi = (gi - 1 + gal.length) % gal.length;
      show();
    });
    $("#lbNext").addEventListener("click", function () {
      gi = (gi + 1) % gal.length;
      show();
    });
    lb.addEventListener("click", function (e) {
      if (e.target === lb) close();
    });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") $("#lbPrev").click();
      if (e.key === "ArrowRight") $("#lbNext").click();
    });
  }
})();

/* ===== mobile menu ===== */
(function () {
  "use strict";
  function init() {
    var t = document.getElementById("navToggle");
    var menu = document.getElementById("navMenu");
    if (!t || !menu) return;
    var root = document.documentElement;
    var LBL = {
      en: { open: "Open menu", close: "Close menu" },
      ar: { open: "افتح القائمة", close: "اقفل القائمة" },
    };
    function lang() {
      return root.getAttribute("data-lang") === "ar" ? "ar" : "en";
    }
    function label() {
      var l = LBL[lang()];
      t.setAttribute("aria-label", menu.hidden ? l.open : l.close);
    }
    function open() {
      menu.hidden = false;
      t.setAttribute("aria-expanded", "true");
      root.style.overflow = "hidden";
      label();
      var first = menu.querySelector("a, button");
      if (first) first.focus();
    }
    function close(back) {
      if (menu.hidden) return;
      menu.hidden = true;
      t.setAttribute("aria-expanded", "false");
      root.style.overflow = "";
      label();
      if (back) t.focus();
    }
    t.addEventListener("click", function () {
      if (menu.hidden) open();
      else close(true);
    });
    Array.prototype.forEach.call(
      menu.querySelectorAll('a[href^="#"]'),
      function (a) {
        a.addEventListener("click", function () {
          close(false);
        });
      },
    );
    /* the CV button inside the menu closes the menu and lets the viewer open */
    Array.prototype.forEach.call(
      menu.querySelectorAll("[data-cv-open]"),
      function (b) {
        b.addEventListener("click", function () {
          close(false);
        });
      },
    );
    document.addEventListener("keydown", function (e) {
      if (!menu.hidden && (e.key === "Escape" || e.key === "Esc")) close(true);
    });
    document.addEventListener(
      "click",
      function (e) {
        if (menu.hidden) return;
        if (menu.contains(e.target) || t.contains(e.target)) return;
        close(true);
      },
      true,
    );
    window.addEventListener(
      "resize",
      function () {
        if (window.innerWidth > 760 && !menu.hidden) close(false);
      },
      { passive: true },
    );
    if (window.MutationObserver) {
      new MutationObserver(label).observe(root, {
        attributes: true,
        attributeFilter: ["data-lang", "lang"],
      });
    }
    label();
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* ===== CV viewer ===== */
(function () {
  "use strict";
  var root = document.documentElement;
  function init() {
    var modal = document.getElementById("cvModal");
    if (!modal) return;
    var lastFocus = null;
    function open() {
      lastFocus = document.activeElement;
      modal.hidden = false;
      root.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      var x = document.getElementById("cvClose");
      if (x) x.focus();
    }
    function close() {
      modal.hidden = true;
      root.style.overflow = "";
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) {
        try {
          lastFocus.focus();
        } catch (e) {}
      }
    }
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-cv-open]"),
      function (b) {
        b.addEventListener("click", function (e) {
          e.preventDefault();
          open();
        });
      },
    );
    Array.prototype.forEach.call(
      modal.querySelectorAll("[data-cv-close]"),
      function (b) {
        b.addEventListener("click", close);
      },
    );
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });
    document.addEventListener("keydown", function (e) {
      if (!modal.hidden && (e.key === "Escape" || e.key === "Esc")) close();
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
