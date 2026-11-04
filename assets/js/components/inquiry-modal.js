/* Popup inquiry form: opens <dialog data-inquiry-modal> from [data-inquiry-modal-open] links. */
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
  onReady(() => {
    // Triggers are real links to contact.html#inquiry, so without JS (or
    // <dialog> support) they still reach the full form.
    const modal = document.querySelector('[data-inquiry-modal]');
    if (!modal || typeof modal.showModal !== 'function') return;

    document.querySelectorAll('[data-inquiry-modal-open]').forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        modal.showModal();
      });
    });

    // Backdrop clicks land on the <dialog> itself. Also require the press to
    // start there, so a text selection dragged out of a field doesn't close it.
    let pressedBackdrop = false;
    modal.addEventListener('pointerdown', (event) => {
      pressedBackdrop = event.target === modal;
    });
    modal.addEventListener('click', (event) => {
      const onBackdrop = pressedBackdrop && event.target === modal;
      if (onBackdrop || event.target.closest('[data-inquiry-modal-close]')) modal.close();
    });
  });
})();
