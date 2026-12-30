// The opening screen, on a first visit. It is written into each page and runs
// before the rest of the site arrives, so there is something to see at once.
// The count follows the real loading: the page, the letters, then the pictures.
(function () {
  var d = document.documentElement;
  var el = document.querySelector(".loader");
  if (!d.classList.contains("boot")) return el.remove();

  var bar = el.querySelector(".loader-bar span");
  var count = el.querySelector("b");
  var start = performance.now();
  var target = 0.2;
  var shown = 0;
  var left = false;

  function reach(to) {
    target = Math.max(target, to);
  }
  document.addEventListener("DOMContentLoaded", function () {
    reach(0.5);
    document.fonts.ready.then(function () {
      reach(0.75);
    });
  });
  addEventListener("load", function () {
    reach(1);
  });
  // A slow picture never keeps anyone waiting.
  setTimeout(function () {
    reach(1);
  }, 2500);
  // A tab in the background gets no frames, so leave on time there too.
  setTimeout(leave, 3500);

  function leave() {
    if (left) return;
    left = true;
    bar.style.transform = "scaleX(1)";
    count.textContent = "100";
    d.classList.add("loaded");
    el.classList.add("leaving");
    dispatchEvent(new Event("isolar:loaded"));
    setTimeout(function () {
      d.classList.remove("boot");
      el.remove();
    }, 600);
  }

  requestAnimationFrame(function frame(now) {
    if (left) return;
    // At least 0.7 s to fill, so it never just flashes past.
    var limit = Math.min(target, (now - start) / 700);
    shown += Math.max(0, limit - shown) * 0.22;
    if (shown > 0.99) return leave();
    bar.style.transform = "scaleX(" + shown + ")";
    count.textContent = String(Math.round(shown * 100));
    requestAnimationFrame(frame);
  });
})();
