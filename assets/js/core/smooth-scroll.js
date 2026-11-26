/* Homepage-only inertial (lerp-based) wheel scrolling, powered by Lenis,
 * limited to the hero lights-off + About flashlight stage.
 *
 * Inside that stage wheel input only updates a target position and the real
 * scroll eases toward it every frame, so the scroll-driven light animation
 * glides; inside the About pin the wheel steps between fixed stops (see
 * stepTarget). Once the About section unpins, wheel input is handed back to native
 * scrolling (Lenis treats it like smoothWheel: false — it stops its glide and
 * follows the native position). The light stage is desktop-only (> 1100px,
 * light-effects.js), so phones and tablets never get smoothing; touch input
 * stays native anyway, and reduced-motion users are skipped entirely.
 */
(function () {
  "use strict";

  const { onReady } = window.MokaLightUtils || {
    // fallback so a failed utils.js request can't take down every component
    onReady: (cb) => {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", cb, { once: true });
      } else {
        cb();
      }
    },
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || typeof window.Lenis !== "function") return;

  onReady(() => {
    const stage = document.querySelector("[data-categories-light-stage]");
    if (!stage) return;

    // The stage overlaps the hero stage, so "its bottom is still below the
    // viewport bottom" covers everything from the top of the page to the
    // moment the About section unpins. light-stage-active is only set while
    // the desktop light animation runs.
    const inLightStage = () =>
      stage.classList.contains("light-stage-active") &&
      stage.getBoundingClientRect().bottom > window.innerHeight;

    // Wheel steps in the flashlight pin. The one hold is the moment the
    // flashlight snaps on (small spot, golden rim, on the About copy): a wheel
    // gesture that reaches the pin glides there and the rest of that gesture is
    // swallowed. The next gesture down glides the spot fully open and hands
    // the wheel straight back, so the page scrolls on without a second stop.
    //   down: blackout -> hold -> fully lit, released
    //   up:   from the pin or below -> hold -> blackout (native)
    const HOLD_OFFSET = 4; // px past the pin start, so rounding never lands in the blackout
    const GESTURE_GAP = 200; // ms without wheel input that ends a gesture
    const STEP_DURATION = 1.1; // s
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let stepping = false;
    let gestureUsed = false;
    let lastWheel = 0;

    const stepTarget = (from, delta) => {
      const top = stage.getBoundingClientRect().top + window.scrollY;
      const hold = top + HOLD_OFFSET;
      const lit = top + stage.offsetHeight - window.innerHeight;
      const to = from + delta;
      if (delta > 0) {
        if (to < top || from >= lit - 1) return null;
        return from < hold - 1 ? { y: hold, hold: true } : { y: lit, hold: false };
      }
      if (to > lit || from <= hold + 1) return null;
      return { y: hold, hold: true };
    };

    const lenis = new window.Lenis({
      lerp: 0.06, // smaller = heavier, slower glide
      smoothWheel: true,
      virtualScroll: ({ deltaY, event }) => {
        lenis.options.smoothWheel = inLightStage();
        if (!event.type.includes("wheel") || event.ctrlKey || !stage.classList.contains("light-stage-active")) {
          return true;
        }
        const now = performance.now();
        if (now - lastWheel > GESTURE_GAP) gestureUsed = false;
        lastWheel = now;
        if (!stepping && !gestureUsed) {
          const step = deltaY ? stepTarget(lenis.targetScroll, deltaY) : null;
          if (step === null) return true;
          stepping = true;
          gestureUsed = step.hold;
          lenis.scrollTo(step.y, {
            duration: STEP_DURATION,
            easing: easeInOut,
            lock: true,
            onComplete: () => {
              stepping = false;
            },
          });
        }
        // Lenis skips its own preventDefault when this callback returns false.
        if (event.cancelable) event.preventDefault();
        return false;
      },
    });

    const raf = (time) => {
      lenis.raf(time);
      window.requestAnimationFrame(raf);
    };
    window.requestAnimationFrame(raf);

    // The mobile drawer is a fixed, scrollable sub-panel; without this the
    // wheel would scroll the page behind it instead of the drawer.
    document.querySelectorAll(".site-header .nav-list").forEach((el) => {
      el.setAttribute("data-lenis-prevent", "");
    });
  });
})();
