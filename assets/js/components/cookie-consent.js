/* Cookie consent: Google Consent Mode v2 defaults + the [data-cookie-consent] banner.
   Loaded in <head> before any tag manager so tags start with everything denied. */
(function () {
  "use strict";

  const STORAGE_KEY = "mokaCookieConsent";
  const VERSION = 1;
  const MAX_AGE = 365 * 24 * 60 * 60 * 1000; // ask again after a year

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  const toConsent = (choice) => ({
    analytics_storage: choice.analytics ? "granted" : "denied",
    ad_storage: choice.marketing ? "granted" : "denied",
    ad_user_data: choice.marketing ? "granted" : "denied",
    ad_personalization: choice.marketing ? "granted" : "denied",
  });

  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.v === VERSION && Date.now() - saved.at < MAX_AGE) return saved;
    } catch (error) { /* storage blocked or corrupt: ask again */ }
    return null;
  };

  gtag("consent", "default", { ...toConsent({}), wait_for_update: 500 });
  const stored = read();
  if (stored) gtag("consent", "update", toConsent(stored));

  const ready = (cb) => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", cb, { once: true });
    } else {
      cb();
    }
  };

  ready(() => {
    const banner = document.querySelector("[data-cookie-consent]");
    if (!banner) return;
    const prefs = banner.querySelector("[data-cookie-prefs]");
    const prefsButton = banner.querySelector('[data-cookie-action="prefs"]');
    const saveButton = banner.querySelector('[data-cookie-action="save"]');
    const boxes = banner.querySelectorAll("[data-cookie-category]");

    const showPrefs = (open) => {
      prefs.hidden = !open;
      prefsButton.hidden = open;
      saveButton.hidden = !open;
    };

    const open = () => {
      const current = read() || {};
      boxes.forEach((box) => { box.checked = Boolean(current[box.dataset.cookieCategory]); });
      showPrefs(false);
      banner.hidden = false;
    };

    const save = (choice) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...choice, v: VERSION, at: Date.now() }));
      } catch (error) { /* private mode: the choice still applies to this page */ }
      gtag("consent", "update", toConsent(choice));
      window.dataLayer.push({ event: "cookie_consent_update" });
      banner.hidden = true;
    };

    banner.addEventListener("click", (event) => {
      const button = event.target.closest("[data-cookie-action]");
      if (!button) return;
      const action = button.dataset.cookieAction;
      if (action === "accept") save({ analytics: true, marketing: true });
      if (action === "reject") save({ analytics: false, marketing: false });
      if (action === "prefs") showPrefs(true);
      if (action === "save") {
        const choice = {};
        boxes.forEach((box) => { choice[box.dataset.cookieCategory] = box.checked; });
        save(choice);
      }
    });

    // Footer "Cookie Settings" only works with JS, so it stays hidden without it.
    document.querySelectorAll("[data-cookie-open]").forEach((trigger) => {
      trigger.hidden = false;
      trigger.addEventListener("click", open);
    });

    if (!read()) open();
  });
})();
