// Collapsing profile header:
// the avatar shrinks and moves to the top-left while scrolling.
// Name and username keep their full size and settle beside the avatar.

(function () {
  var BASE_SIZE = 110;     // avatar size in px (must match CSS)
  var KEEP = 0.7;          // avatar final size = 70% of original
  var SCROLL_RANGE = 160;  // scroll distance in px for the full transition
  var BAR_HEIGHT = 96;     // top bar height in px (must match CSS)
  var TEXT_GAP = 14;       // space between avatar and text in px

  var avatar = document.getElementById("avatar");
  var slot = document.getElementById("avatarSlot");
  var nameEl = document.getElementById("profileName");
  var handleEl = document.getElementById("profileHandle");
  var topbar = document.getElementById("topbar");
  var topbarInner = topbar.querySelector(".topbar-inner");
  var spacer = document.getElementById("textSpacer");
  var dot = avatar.querySelector(".status-dot");

  var finalSize = BASE_SIZE * KEEP;
  var ticking = false;
  var m = null; // cached natural (unscrolled) measurements

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Measure once (and on resize / font load) instead of on every scroll frame.
  function measure() {
    // Put name/handle back in flow so their natural position can be measured.
    spacer.style.height = "0px";
    nameEl.classList.remove("fixed");
    handleEl.classList.remove("fixed");
    nameEl.style.transform = "none";
    handleEl.style.transform = "none";
    var sy = window.scrollY;
    var s = slot.getBoundingClientRect();
    var n = nameEl.getBoundingClientRect();
    var h = handleEl.getBoundingClientRect();
    m = {
      innerLeft: topbarInner.getBoundingClientRect().left,
      slotLeft: s.left,
      slotTop: s.top + sy,
      nLeft: n.left, nTop: n.top + sy, nW: n.width, nH: n.height,
      hLeft: h.left, hTop: h.top + sy, hW: h.width, hH: h.height
    };
    // Spacer keeps the layout space; name/handle become fixed layers.
    spacer.style.height = ((m.hTop + m.hH) - m.nTop) + "px";
    nameEl.classList.add("fixed");
    handleEl.classList.add("fixed");
    update();
  }

  function update() {
    ticking = false;
    if (!m) return;

    var sy = window.scrollY;
    var p = clamp(sy / SCROLL_RANGE, 0, 1);
    var scale = lerp(1, KEEP, p);

    // ----- Avatar -----
    var aSx = m.slotLeft + BASE_SIZE / 2;
    var aSy = m.slotTop - sy + BASE_SIZE / 2;
    var aEx = m.innerLeft + finalSize / 2;
    var aEy = BAR_HEIGHT / 2;
    var acx = lerp(aSx, aEx, p);
    var acy = lerp(aSy, aEy, p);
    avatar.style.transform =
      "translate3d(" + (acx - BASE_SIZE / 2) + "px, " + (acy - BASE_SIZE / 2) + "px, 0) scale(" + scale + ")";

    // ----- Name + username (full size, no scaling) -----
    var stackH = (m.hTop + m.hH) - m.nTop;          // natural height of both lines
    var stackTop = BAR_HEIGHT / 2 - stackH / 2;     // vertically centred beside avatar
    var textLeft = m.innerLeft + finalSize + TEXT_GAP;

    var nSx = m.nLeft;
    var nSy = m.nTop - sy;
    var nEx = textLeft;
    var nEy = stackTop;
    var nx = lerp(nSx, nEx, p);
    var ny = lerp(nSy, nEy, p);

    var hSx = m.hLeft;
    var hSy = m.hTop - sy;
    var hEx = textLeft;
    var hEy = stackTop + (m.hTop - m.nTop);
    var hx = lerp(hSx, hEx, p);
    var hy = lerp(hSy, hEy, p);

    nameEl.style.transform = "translate3d(" + nx + "px, " + ny + "px, 0)";
    handleEl.style.transform = "translate3d(" + hx + "px, " + hy + "px, 0)";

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
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
})();
