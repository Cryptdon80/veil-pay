/* VeilPay shrinking nav behaviour, 25 Dec 2026.
   Bar is tall at the top and shrinks on scroll, following deep
   down the page. Gold progress hairline tracks reading depth.
   Single active link across desktop links and mobile panel,
   click lock so scroll spy cannot steal the tapped item.
   Menu open and close stays in app.js. */
(function () {
  "use strict";
  var bar = document.querySelector("header.veil-bar");
  var links = Array.prototype.slice.call(
    document.querySelectorAll(".veil-links a, #menu.veil-panel a")
  );
  if (!bar || !links.length) return;

  var progress = document.createElement("span");
  progress.className = "veil-progress";
  progress.setAttribute("aria-hidden", "true");
  bar.appendChild(progress);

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

  function onScroll() {
    var y = window.scrollY || 0;
    var shrunk = y > 24;
    bar.classList.toggle("scrolled", shrunk);
    var mobile = window.innerWidth <= 900;
    var h = mobile ? (shrunk ? 54 : 72) : (shrunk ? 58 : 88);
    document.documentElement.style.setProperty("--veil-h", h + "px");
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (Date.now() < lockUntil) return;
      entries.forEach(function (en) {
        if (en.isIntersecting) setActive("#" + en.target.id);
      });
    }, { rootMargin: "-25% 0px -65% 0px" });
    ["studio", "audiences", "verify", "proof", "roadmap"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }
})();
