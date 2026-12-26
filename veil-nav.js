/* Theme switch cells, before Menu in header and before Close in
   overlay. Saved choice wins, light is the first visit default. */
(function () {
  "use strict";
  var btns = Array.prototype.slice.call(document.querySelectorAll(".theme-btn"));
  if (!btns.length) return;
  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var dark = theme === "dark";
    btns.forEach(function (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    });
  }
  var saved = null;
  try { saved = localStorage.getItem("veilpay-theme"); } catch (e) {}
  apply(saved === "dark" ? "dark" : "light");
  btns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(next);
      try { localStorage.setItem("veilpay-theme", next); } catch (e) {}
    });
  });
})();

/* BreakPoint mechanism nav behaviour. Segmented sticky bar follows
   scroll at one height. Plus before Menu becomes X in the overlay
   bar Close cell at the same rightmost position. Big word links
   close the overlay and land. Single active link, click lock. */
(function () {
  "use strict";
  var menuBtn = document.getElementById("menuBtn");
  var closeBtn = document.getElementById("menuCloseBtn");
  var menu = document.getElementById("menu");
  var links = Array.prototype.slice.call(document.querySelectorAll(".veil-bigwords a"));
  if (!menuBtn || !menu) return;

  function sync() {
    var open = menu.classList.contains("open");
    document.body.classList.toggle("veil-nav-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
  }
  if ("MutationObserver" in window) {
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ["class"] });
  }
  if (closeBtn) {
    closeBtn.addEventListener("click", function () {
      menu.classList.remove("open");
      sync();
      menuBtn.setAttribute("aria-label", "Open menu");
      menuBtn.focus();
    });
  }
  menuBtn.addEventListener("click", function () {
    setTimeout(function () {
      sync();
      if (menu.classList.contains("open") && closeBtn) closeBtn.focus();
    }, 260);
  });

  var lockUntil = 0;
  function setActive(href) {
    links.forEach(function (a) {
      var on = a.getAttribute("href") === href;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  links.forEach(function (a) {
    a.addEventListener("click", function () {
      lockUntil = Date.now() + 1200;
      setActive(a.getAttribute("href"));
      a.blur();
    });
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (Date.now() < lockUntil) return;
      entries.forEach(function (en) {
        if (en.isIntersecting) setActive("#" + en.target.id);
      });
    }, { rootMargin: "-25% 0px -65% 0px" });
    ["studio", "audiences", "verify", "desk", "proof", "roadmap"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }
  sync();
})();
