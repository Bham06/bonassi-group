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
  if (hero) setTimeout(function () { hero.classList.add("is-settled"); }, 1600);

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

  /* Partner logo strip: duplicate the list once for a seamless loop,
     scroll at a steady speed, and offer a pause button (WCAG 2.2.2). */
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-marquee]").forEach(function (marquee) {
    var track = marquee.querySelector(".marquee__track");
    var section = marquee.closest(".partners") || marquee.parentNode;
    var originals = Array.prototype.slice.call(track.children);
    if (!originals.length) return;
    originals.forEach(function (item) {
      var clone = item.cloneNode(true);
      clone.classList.add("is-clone");
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("a, button").forEach(function (el) { el.tabIndex = -1; });
      track.appendChild(clone);
    });
    function setSpeed() {
      var oneSet = track.scrollWidth / 2;
      track.style.setProperty("--marquee-duration", Math.max(20, oneSet / 45) + "s"); // ~45px per second
    }
    setSpeed();
    window.addEventListener("load", setSpeed);
    if (reduceMotion) return;
    marquee.classList.add("is-ready");

    var toggleBtn = section.querySelector(".marquee__toggle");
    if (toggleBtn) {
      var label = toggleBtn.querySelector(".marquee__toggle-label");
      toggleBtn.hidden = false;
      toggleBtn.addEventListener("click", function () {
        var paused = section.classList.toggle("is-paused");
        label.textContent = paused ? "Play" : "Pause";
        toggleBtn.setAttribute("aria-label", paused ? "Play partner logos" : "Pause partner logos");
      });
      toggleBtn.setAttribute("aria-label", "Pause partner logos");
    }
  });

  /* Current year in footer */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
