/* JADE Turbo v127 — Clean GPU/Touch CSS Only (No MO wrapping) */
(function () {
  if (window.__JADE_TURBO_V127__) return;
  window.__JADE_TURBO_V127__ = true;

  var st = document.createElement("style");
  st.id = "jade-turbo-css-v127";
  st.textContent = [
    "*, *::before, *::after { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }",
    "button, a, [role='button'], .card, .panel-card, input, select { touch-action: manipulation; }",
    ".jad-prof-avatar, .jad-prof-avatar img, .jad-hdr-avatar-v37, .jad-hdr-mini-av, #jade-my-profile-card { content-visibility: visible !important; backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: translateZ(0); }"
  ].join("\n");
  (document.head || document.documentElement).appendChild(st);
})();
