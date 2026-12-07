/* Bonassi Group — site behaviour (no dependencies) */
(function () {
  "use strict";

  /* Header shadow once the page scrolls */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Hero intro: end the entrance animation after it has had time to play */
  var hero = document.querySelector(".hero");
  if (hero) setTimeout(function () { hero.classList.add("is-settled"); }, 3400);

  /* Hero background slideshow, led by the services strip beneath it: the photo always shows the service in the
     middle of the strip, and that service is highlighted. Photos after the first are fetched one step
     ahead (data-src -> src). With reduced motion the strip and photo stay still. */
  var show = document.querySelector("[data-slideshow]");
  var servicesStrip = document.querySelector(".marquee--services");
  if (show && servicesStrip) {
    var slides = Array.prototype.slice.call(show.querySelectorAll(".hero__slide"));
    var count = slides.length, current = 0, lastSwitch = 0, timer = null;
    var stillOnly = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fadeMs = function () { return (parseFloat(getComputedStyle(slides[0]).transitionDuration) || 0) * 1000; };
    var load = function (i) {
      var img = slides[i % count];
      if (img.getAttribute("data-src") && !img.getAttribute("src")) img.setAttribute("src", img.getAttribute("data-src"));
    };
    // The service in the middle of the strip: the one whose slot covers the strip's centre.
    // The strip holds the list twice (for its loop), so item i is service i % count.
    var middleService = function () {
      var box = servicesStrip.getBoundingClientRect(), x = box.left + box.width / 2;
      var items = servicesStrip.querySelectorAll(".marquee__item");
      for (var i = 0; i < items.length; i++) {
        var r = items[i].getBoundingClientRect();
        if (r.left <= x && r.right > x) return i % count;
      }
      return current;
    };
    var showService = function (k) {
      if (k === current) return;
      var img = slides[k];
      load(k);
      if (!img.complete || !img.naturalWidth) return;        // still downloading: try again on the next check
      if (Date.now() - lastSwitch < fadeMs()) return;        // let the previous dissolve finish first
      slides.forEach(function (s) { s.classList.remove("is-prev"); });
      slides[current].classList.remove("is-active");
      slides[current].classList.add("is-prev");
      img.classList.add("is-active");
      servicesStrip.querySelectorAll(".marquee__item").forEach(function (l, i) { l.classList.toggle("is-current", i % count === k); });
      current = k;
      lastSwitch = Date.now();
      load(k + 1);                                            // fetch the next one while this one shows
    };
    var check = function () { showService(middleService()); };
    var start = function () { if (!timer) timer = setInterval(check, 250); };
    var stop = function () { clearInterval(timer); timer = null; };
    if (count > 1 && !stillOnly) {
      load(1);
      start();
      document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    }
  }

  /* Mobile navigation */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function setNav(open) {
    if (!toggle || !nav) return;
    if (open && header) {
      // sit the panel directly under the header, wherever it is on screen
      nav.style.setProperty("--nav-top", header.getBoundingClientRect().bottom + "px");
    }
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setNav(toggle.getAttribute("aria-expanded") !== "true");
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 960) setNav(false);
    });
  }

  /* Dropdowns: click/keyboard toggle (hover handled in CSS on desktop) */
  document.querySelectorAll(".nav__item--has-menu").forEach(function (item) {
    var btn = item.querySelector(".nav__link--toggle");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      var open = !item.classList.contains("is-open");
      document.querySelectorAll(".nav__item--has-menu.is-open").forEach(function (other) {
        if (other !== item) {
          other.classList.remove("is-open");
          other.querySelector(".nav__link--toggle").setAttribute("aria-expanded", "false");
        }
      });
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest(".nav__item--has-menu")) return;
    document.querySelectorAll(".nav__item--has-menu.is-open").forEach(function (item) {
      item.classList.remove("is-open");
      item.querySelector(".nav__link--toggle").setAttribute("aria-expanded", "false");
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".nav__item--has-menu.is-open").forEach(function (item) {
      item.classList.remove("is-open");
      var b = item.querySelector(".nav__link--toggle");
      b.setAttribute("aria-expanded", "false");
      b.focus();
    });
    if (nav && nav.classList.contains("is-open")) { setNav(false); toggle.focus(); }
  });
  // Close the mobile menu after following an in-page link
  if (nav) {
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a") && window.innerWidth <= 960) setNav(false);
    });
  }

  /* Tabs (WAI-ARIA tabs pattern, automatic activation) */
  document.querySelectorAll("[data-tabs]").forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  /* Contact form: validate, then open the visitor's email app with the
     enquiry filled in. A static site has no server to send mail, so this
     keeps the form working until a form service is connected. */
  var form = document.getElementById("enquiry-form");
  if (form) {
    var status = document.getElementById("form-status");
    var rules = {
      name: function (v) { return v ? "" : "Enter your name."; },
      email: function (v) {
        if (!v) return "Enter your email address.";
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Enter an email address in the format name@company.com.";
      },
      message: function (v) { return v ? "" : "Tell us briefly what you need."; }
    };
    function check(input) {
      var rule = rules[input.name];
      if (!rule) return true;
      var msg = rule(input.value.trim());
      var field = input.closest(".field");
      var err = field.querySelector(".field__error");
      field.classList.toggle("has-error", !!msg);
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      err.textContent = msg;
      return !msg;
    }
    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      input.addEventListener("blur", function () { if (input.value) check(input); });
      input.addEventListener("input", function () {
        if (input.closest(".field").classList.contains("has-error")) check(input);
      });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(rules).forEach(function (name) {
        var input = form.elements[name];
        if (!check(input) && !firstBad) firstBad = input;
      });
      if (firstBad) { firstBad.focus(); return; }

      var f = form.elements;
      var subject = "Enquiry: " + (f.service.value || "General") + " — " + f.name.value.trim();
      var body = [
        "Name: " + f.name.value.trim(),
        "Company: " + (f.company.value.trim() || "-"),
        "Email: " + f.email.value.trim(),
        "Phone: " + (f.phone.value.trim() || "-"),
        "Service: " + (f.service.value || "-"),
        "",
        f.message.value.trim()
      ].join("\n");
      var to = form.getAttribute("data-to");
      window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      status.hidden = false;
      status.textContent = "Your email app should now be open with your enquiry filled in. Press send there to reach our team at " + to + ".";
    });
  }

  /* Sliding strips (partner logos, hero services): duplicate the list once for a seamless loop and
     scroll at a steady pace (data-speed in px/s, or data-dwell in ms per item). Hovering or tabbing to a partner
     logo pauses the partners strip (CSS); the services strip never pauses. */
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-marquee]").forEach(function (marquee) {
    var track = marquee.querySelector(".marquee__track");
    var originals = Array.prototype.slice.call(track.children);
    if (!originals.length) return;
    originals.forEach(function (item) {
      var clone = item.cloneNode(true);
      clone.classList.add("is-clone");
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("a, button").forEach(function (el) { el.tabIndex = -1; });
      track.appendChild(clone);
    });
    var speed = parseFloat(marquee.getAttribute("data-speed")) || 32; // pixels per second
    var dwell = parseFloat(marquee.getAttribute("data-dwell"));       // or: milliseconds per item (equal-width items)
    function setSpeed() {
      var oneSet = track.scrollWidth / 2;
      var duration = dwell ? originals.length * dwell / 1000 : Math.max(28, oneSet / speed);
      track.style.setProperty("--marquee-duration", duration + "s");
      if (marquee.hasAttribute("data-start-centred")) {
        // Start with the first item in the middle of the strip (its copy, just right of centre), by starting the
        // loop part-way through. At progress p, the copy of item 0 sits (n - n * p) item-widths from the left.
        var n = originals.length;
        var visible = marquee.getBoundingClientRect().width / originals[0].getBoundingClientRect().width;
        var p = (n - (visible / 2 - 0.05)) / n;
        track.style.animationDelay = (-p * duration) + "s";
      }
    }
    setSpeed();
    window.addEventListener("load", setSpeed);
    if (!reduceMotion) marquee.classList.add("is-ready");
  });

  /* Current year in footer */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
