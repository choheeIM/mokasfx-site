/* Homepage-only inertial (lerp-based) wheel scrolling, powered by Lenis,
 * limited to the hero lights-off + About flashlight stage.
 *
 * Inside that stage wheel input only updates a target position and the real
 * scroll eases toward it every frame, so the scroll-driven light animation
 * glides. Once the About section unpins, wheel input is handed back to native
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

    const lenis = new window.Lenis({
      lerp: 0.06, // smaller = heavier, slower glide
      smoothWheel: true,
      virtualScroll: () => {
        lenis.options.smoothWheel = inLightStage();
        return true;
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
