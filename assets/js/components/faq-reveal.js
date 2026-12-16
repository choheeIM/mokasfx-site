/* FAQ reveal on scroll for pages that reuse the home FAQ markup (product
   category listings, solutions archive). Same behaviour as the FAQ block in
   pages/home.js. */
(function () {
  "use strict";

  const { onReady } = window.MokaLightUtils || {
    // fallback so a failed utils.js request can't leave the FAQ invisible
    onReady: (cb) => {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", cb, { once: true });
      } else {
        cb();
      }
    },
  };

  onReady(() => {
    const revealEls = document.querySelectorAll(".home-reveal");
    if ("IntersectionObserver" in window) {
      const revealIO = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });
      revealEls.forEach((el) => revealIO.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
  });
})();
