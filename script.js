// Collapsing profile header + section logos.
//
// Header: the avatar shrinks and moves to the top-left while scrolling;
// name and username keep their full size and settle beside it.
//
// Section logos: every section title has a round logo. Position of the title in
// the viewport is measured as 0% (bottom edge) -> 100% (top edge):
//   GROW_START (30%) .. GROW_END   logo grows from LOGO_SIZE to the avatar size
//   GROW_END   .. MERGE_END  logo flies to the top-left and tucks in behind the avatar
// Merged logos stay stacked behind the avatar; each one leaves a small sliver visible
// and the avatar (and the name/username) shift right by that sliver.
// Stack order: the first merged logo sits right under the avatar, every later one
// tucks under all the earlier ones (so the newest is the deepest / leftmost).

(function () {
  var BASE_SIZE = 110;     // avatar size in px (must match CSS)
  var KEEP = 0.7;          // avatar final size = 70% of original
  var SCROLL_RANGE = 160;  // scroll distance in px for the header transition
  var BAR_HEIGHT = 96;     // top bar height in px (must match CSS)
  var TEXT_GAP = 14;       // space between avatar and text in px

  var LOGO_SIZE = 28;      // section logo size in px (must match CSS)
  var GROW_START = 0.3;    // title at 30% of viewport height -> logo starts growing
  var GROW_END = 0.9;      // 90% -> logo equals avatar size, starts merging
  var MERGE_END = 1.0;     // 100% (top edge) -> fully tucked behind the avatar
  var SLIVER = 11;         // px of each merged logo that stays visible (~3 mm)

  var avatar = document.getElementById("avatar");
  var slot = document.getElementById("avatarSlot");
  var nameEl = document.getElementById("profileName");
  var handleEl = document.getElementById("profileHandle");
  var topbar = document.getElementById("topbar");
  var topbarInner = topbar.querySelector(".topbar-inner");
  var spacer = document.getElementById("textSpacer");
  var dot = avatar.querySelector(".status-dot");

  var finalSize = BASE_SIZE * KEEP;
  var GROWTH = finalSize - LOGO_SIZE;      // how much wider the logo gets
  var ticking = false;
  var m = null; // cached natural (unscrolled) measurements

  // ----- section logos: in-flow logo + fixed "fly" copy for each section -----
  var secs = [];
  var list = document.querySelectorAll(".section-title");
  for (var i = 0; i < list.length; i++) {
    var logo = list[i].querySelector(".sec-logo");
    var text = list[i].querySelector(".sec-title-text");
    if (!logo || !text) continue;
    var fly = logo.cloneNode(true);
    fly.classList.add("fly");
    fly.style.width = finalSize + "px";
    fly.style.height = finalSize + "px";
    fly.style.zIndex = String(21 + (list.length - secs.length));
    document.body.appendChild(fly);
    var link = list[i].parentNode.querySelector(".section-link");
    secs.push({ logo: logo, text: text, link: link, fly: fly, left: 0, cy: 0 });
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function ease(t) {
    return t * t * (3 - 2 * t);
  }

  // Measure once (and on resize / font load) instead of on every scroll frame.
  function measure() {
    // Put everything back in its natural place so it can be measured.
    spacer.style.height = "0px";
    nameEl.classList.remove("fixed");
    handleEl.classList.remove("fixed");
    nameEl.style.transform = "none";
    handleEl.style.transform = "none";
    for (var i = 0; i < secs.length; i++) {
      secs[i].logo.style.transform = "none";
      secs[i].text.style.transform = "none";
      if (secs[i].link) secs[i].link.style.opacity = "";
    }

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

    for (var j = 0; j < secs.length; j++) {
      var r = secs[j].logo.getBoundingClientRect();
      secs[j].left = r.left;
      secs[j].cy = r.top + sy + r.height / 2;   // logo centre in page coordinates
    }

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
    var vh = window.innerHeight;
    var p = clamp(sy / SCROLL_RANGE, 0, 1);
    var scale = lerp(1, KEEP, p);

    // ----- Section logos: work out how far each one has merged -----
    var q = [];
    var merged = 0;
    for (var i = 0; i < secs.length; i++) {
      var t = 1 - (secs[i].cy - sy) / vh;               // 0 = bottom edge, 1 = top edge
      var u = ease(clamp((t - GROW_START) / (GROW_END - GROW_START), 0, 1));
      var qi = ease(clamp((t - GROW_END) / (MERGE_END - GROW_END), 0, 1));
      q.push(qi);
      merged += qi;

      var S = secs[i];
      if (qi <= 0) {
        // growing in place (scrolls natively with the page)
        S.logo.style.visibility = "visible";
        S.logo.style.transform = u > 0 ? "scale(" + (1 + (GROWTH / LOGO_SIZE) * u) + ")" : "none";
        S.text.style.transform = u > 0 ? "translate3d(" + (GROWTH * u) + "px, 0, 0)" : "none";
        S.fly.style.visibility = "hidden";
        // the pushed-over title would run into the "View all" link, so fade it out
        if (S.link) S.link.style.opacity = u > 0 ? String(1 - u) : "";
      } else {
        // flying to the top bar
        S.logo.style.visibility = "hidden";
        S.text.style.transform = qi < 1 ? "translate3d(" + (GROWTH * (1 - qi)) + "px, 0, 0)" : "none";
        S.fly.style.visibility = "visible";
        if (S.link) S.link.style.opacity = qi < 1 ? String(qi) : "";
      }
    }

    var stack = SLIVER * merged * p;   // how far the avatar is pushed right

    var after = 0;   // merge amount of the logos that come after this one (they sit further left)
    for (var k = secs.length - 1; k >= 0; k--) {
      if (q[k] > 0) {
        var S2 = secs[k];
        var sx = S2.left;
        var sTop = S2.cy - sy - finalSize / 2;
        var ex = m.innerLeft + SLIVER * after;
        var eTop = BAR_HEIGHT / 2 - finalSize / 2;
        S2.fly.style.transform =
          "translate3d(" + lerp(sx, ex, q[k]) + "px, " + lerp(sTop, eTop, q[k]) + "px, 0)";
      }
      after += q[k];
    }

    // ----- Avatar -----
    var aSx = m.slotLeft + BASE_SIZE / 2;
    var aSy = m.slotTop - sy + BASE_SIZE / 2;
    var aEx = m.innerLeft + stack + finalSize / 2;
    var aEy = BAR_HEIGHT / 2;
    var acx = lerp(aSx, aEx, p);
    var acy = lerp(aSy, aEy, p);
    avatar.style.transform =
      "translate3d(" + (acx - BASE_SIZE / 2) + "px, " + (acy - BASE_SIZE / 2) + "px, 0) scale(" + scale + ")";

    // ----- Name + username (full size, no scaling) -----
    var stackH = (m.hTop + m.hH) - m.nTop;          // natural height of both lines
    var stackTop = BAR_HEIGHT / 2 - stackH / 2;     // vertically centred beside avatar
    var textLeft = m.innerLeft + stack + finalSize + TEXT_GAP;

    var nx = lerp(m.nLeft, textLeft, p);
    var ny = lerp(m.nTop - sy, stackTop, p);
    var hx = lerp(m.hLeft, textLeft, p);
    var hy = lerp(m.hTop - sy, stackTop + (m.hTop - m.nTop), p);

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

// Social icons: slow endless horizontal loop.
(function () {
  var SPEED = 26;   // px per second (smaller = slower)
  var box = document.querySelector(".socials");
  var track = document.getElementById("socialsTrack");
  if (!box || !track) return;

  var originals = Array.prototype.slice.call(track.children);
  var clones = [];

  function build() {
    clones.forEach(function (c) { c.remove(); });
    clones = [];
    track.classList.remove("is-marquee");

    // width of one full set of icons, including the gap after the last one
    var first = originals[0].getBoundingClientRect().left;
    var last = originals[originals.length - 1].getBoundingClientRect();
    var gap = parseFloat(getComputedStyle(originals[0]).marginRight) || 0;
    var setW = last.right + gap - first;
    if (!(setW > 0)) return;

    // enough copies to always fill the box, plus one extra so the loop never shows a gap
    var copies = Math.ceil(box.clientWidth / setW) + 1;
    for (var c = 0; c < copies; c++) {
      originals.forEach(function (el) {
        var cl = el.cloneNode(true);
        cl.setAttribute("aria-hidden", "true");
        cl.setAttribute("tabindex", "-1");
        cl.setAttribute("data-clone", "");
        track.appendChild(cl);
        clones.push(cl);
      });
    }

    track.style.setProperty("--set", setW + "px");
    track.style.setProperty("--dur", (setW / SPEED) + "s");
    track.classList.add("is-marquee");
  }

  window.addEventListener("resize", build);
  window.addEventListener("load", build);
  build();
})();
