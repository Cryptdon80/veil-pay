// Pointer tilt with rAF throttle. No tilt on coarse pointers or reduced motion.
(function(){
  var fine = window.matchMedia("(pointer:fine)").matches;
  var reduced = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  if(!fine || reduced) return;
  document.querySelectorAll("[data-tilt]").forEach(function(el){
    var raf = 0;
    el.addEventListener("pointermove", function(e){
      if(raf) return;
      raf = requestAnimationFrame(function(){
        raf = 0;
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = "perspective(900px) rotateX(" + ((0.5-y)*10).toFixed(2) + "deg) rotateY(" + ((x-0.5)*12).toFixed(2) + "deg)";
        el.style.setProperty("--mx", (x*100)+"%"); el.style.setProperty("--my", (y*100)+"%");
      });
    });
    el.addEventListener("pointerleave", function(){ el.style.transform = ""; });
  });
})();
