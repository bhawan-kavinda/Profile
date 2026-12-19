// Collapsing profile header:
// avatar, name and username shrink together and move to the top-left while scrolling.

(function () {
  var BASE_SIZE = 110;     // avatar size in px (must match CSS)
  var KEEP = 0.7;          // final size = 70% of original (30% smaller)
  var SCROLL_RANGE = 160;  // scroll distance in px for the full transition
  var BAR_HEIGHT = 96;     // top bar height in px (must match CSS)
  var TEXT_GAP = 14;       // space between avatar and text in px
  var LINE_GAP = 4;        // space between name and username in px

  var avatar = document.getElementById("avatar");
  var slot = document.getElementById("avatarSlot");
  var nameEl = document.getElementById("profileName");
  var handleEl = document.getElementById("profileHandle");
  var topbar = document.getElementById("topbar");
  var topbarInner = topbar.querySelector(".topbar-inner");
  var dot = avatar.querySelector(".status-dot");

  var finalSize = BASE_SIZE * KEEP;
  var ticking = false;

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Move an element so its center goes from (sx, sy) to (ex, ey) while scaling.
  function place(el, w, h, sx, sy, ex, ey, p, scale) {
    var cx = lerp(sx, ex, p);
    var cy = lerp(sy, ey, p);
    var tx = cx - sx;
    var ty = cy - sy;
    el.style.transform = "translate(" + tx + "px, " + ty + "px) scale(" + scale + ")";
  }

  function update() {
    ticking = false;

    var p = clamp(window.scrollY / SCROLL_RANGE, 0, 1);
    var scale = lerp(1, KEEP, p);

    var innerLeft = topbarInner.getBoundingClientRect().left;

    // ----- Avatar (fixed layer, positioned from the slot) -----
    var slotRect = slot.getBoundingClientRect();
    var aSx = slotRect.left + BASE_SIZE / 2;
    var aSy = slotRect.top + BASE_SIZE / 2;
    var aEx = innerLeft + finalSize / 2;
    var aEy = BAR_HEIGHT / 2;
    var acx = lerp(aSx, aEx, p);
    var acy = lerp(aSy, aEy, p);
    avatar.style.transform =
      "translate(" + (acx - BASE_SIZE / 2) + "px, " + (acy - BASE_SIZE / 2) + "px) scale(" + scale + ")";

    // ----- Name and username (in-flow elements moved with transform) -----
    // Reset transform first so the natural rect is measured.
    nameEl.style.transform = "none";
    handleEl.style.transform = "none";
    var nRect = nameEl.getBoundingClientRect();
    var hRect = handleEl.getBoundingClientRect();

    var textLeft = innerLeft + finalSize + TEXT_GAP;
    var stackH = (nRect.height + LINE_GAP + hRect.height) * KEEP;
    var stackTop = BAR_HEIGHT / 2 - stackH / 2;

    var nSx = nRect.left + nRect.width / 2;
    var nSy = nRect.top + nRect.height / 2;
    var nEx = textLeft + (nRect.width * KEEP) / 2;
    var nEy = stackTop + (nRect.height * KEEP) / 2;

    var hSx = hRect.left + hRect.width / 2;
    var hSy = hRect.top + hRect.height / 2;
    var hEx = textLeft + (hRect.width * KEEP) / 2;
    var hEy = stackTop + (nRect.height + LINE_GAP) * KEEP + (hRect.height * KEEP) / 2;

    place(nameEl, nRect.width, nRect.height, nSx, nSy, nEx, nEy, p, scale);
    place(handleEl, hRect.width, hRect.height, hSx, hSy, hEx, hEy, p, scale);

    dot.style.opacity = String(1 - p);
    topbar.style.opacity = String(p);
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  window.addEventListener("load", requestUpdate);
  update();
})();
