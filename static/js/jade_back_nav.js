/*!
 * JADE TEXTILE CAIRO. ELECTRICAL PANELS. — Native Gesture & History Back Engine (v119)
 * - 100% Native Android Edge-Back Gesture, Hardware Back, iOS Safari Edge-Swipe & Escape support
 * - Zero fake mid-screen swipe hijacking (eliminates double-jumps & horizontal scroll collisions)
 * - Full step-by-step peeling across all v119 screens, modals, popovers, wizard steps, cards, SLD & settings
 * - Unified smart origin return for both Gesture Back and visual Back buttons
 * - Root Double-Back Exit protection on Main Home Screen & Login Screen
 */
(function () {
  "use strict";

  if (window.__JADE_PRO_BACK_NAV_V119__) return;
  window.__JADE_PRO_BACK_NAV_V119__ = true;
  window.__JADE_SMART_BACK_NAV_V64__ = true;

  var SESSION_ID = "jnav119_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  var EXIT_WINDOW_MS = 2500;

  var navState = {
    cursorSlot: 0,
    lastUserGestureAt: 0,
    exitArmedUntil: 0,
    silentTargetSlot: null,
    silentUntilTs: 0,
    isHandlingPop: false,
    lastBackExecAt: 0,

    homeTab: "home",
    currentTab: "home",
    tabHistory: [],
    lastTabSwitch: { from: "home", to: "home", at: 0 },

    activePanelCode: null,
    panelTrail: [],
    // { kind: 'tr_sld', trNum, tab, adminSec } | { kind: 'tab', tab, adminSec } | null
    panelOrigin: null,
    lastTrModal: { trNum: null, tab: "home", open: false, closedAt: 0 },
    lastAdminSection: "menu"
  };

  var EXIT_MESSAGES = {
    ar: "اسحب رجوع مرة أخرى للخروج من التطبيق",
    en: "Swipe back again to exit the app",
    tr: "Uygulamadan çıkmak için tekrar geri kaydırın"
  };

  function getLang() {
    var root = document.getElementById("html-root") || document.documentElement;
    var raw = ((root && root.lang) || localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    if (raw.indexOf("en") === 0) return "en";
    if (raw.indexOf("tr") === 0) return "tr";
    return "ar";
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.classList && el.classList.contains("hidden")) return false;
    var st = window.getComputedStyle(el);
    if (!st || st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity || "1") === 0) {
      return false;
    }
    var rect = el.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1;
  }

  function isAppShellActive() {
    return isVisible(document.getElementById("app-shell"));
  }

  function vibrateLight(ms) {
    try {
      if (navigator && typeof navigator.vibrate === "function") navigator.vibrate(ms || 10);
    } catch (_) {}
  }

  // ===========================================================================
  // Exit Toast UI
  // ===========================================================================
  var _toastTimer = null;
  function showExitToast() {
    var lang = getLang();
    var msg = EXIT_MESSAGES[lang] || EXIT_MESSAGES.ar;
    var el = document.getElementById("jade-exit-toast-v119");
    if (!el) {
      el = document.createElement("div");
      el.id = "jade-exit-toast-v119";
      el.setAttribute("data-jade-ignore-nav", "1");
      el.setAttribute("data-jade-no-i18n", "1");
      el.style.cssText = [
        "position:fixed",
        "left:50%",
        "bottom:calc(78px + env(safe-area-inset-bottom, 0px))",
        "transform:translateX(-50%) translateY(8px)",
        "background:rgba(15,23,42,0.95)",
        "color:#F8FAFC",
        "border:1.2px solid rgba(96,165,250,0.45)",
        "border-radius:999px",
        "padding:10px 20px",
        "font-size:13px",
        "font-weight:800",
        "font-family:system-ui,-apple-system,sans-serif",
        "box-shadow:0 12px 30px rgba(0,0,0,0.35)",
        "z-index:2147483646",
        "pointer-events:none",
        "white-space:nowrap",
        "max-width:92vw",
        "overflow:hidden",
        "text-overflow:ellipsis",
        "opacity:0",
        "transition:opacity 0.16s ease, transform 0.16s ease"
      ].join(";");
      document.body.appendChild(el);
    }
    el.dir = lang === "ar" ? "rtl" : "ltr";
    el.textContent = "↩ " + msg;
    void el.offsetWidth;
    el.style.opacity = "1";
    el.style.transform = "translateX(-50%) translateY(0)";
    if (_toastTimer) clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () {
      hideExitToast();
    }, EXIT_WINDOW_MS - 120);
  }

  function hideExitToast() {
    var el = document.getElementById("jade-exit-toast-v119");
    if (el) {
      el.style.opacity = "0";
      el.style.transform = "translateX(-50%) translateY(8px)";
    }
    if (_toastTimer) {
      clearTimeout(_toastTimer);
      _toastTimer = null;
    }
  }

  // ===========================================================================
  // Active Tab & Admin Sub-Section Detection
  // ===========================================================================
  function detectActiveTab() {
    var keys = ["home", "qr", "panels", "settings"];
    for (var i = 0; i < keys.length; i++) {
      var sec = document.getElementById("tab-" + keys[i]);
      if (isVisible(sec)) {
        navState.currentTab = keys[i];
        return keys[i];
      }
    }
    for (var j = 0; j < keys.length; j++) {
      var btn = document.getElementById("nav-btn-" + keys[j]);
      if (btn && btn.classList.contains("active")) {
        navState.currentTab = keys[j];
        return keys[j];
      }
    }
    return navState.currentTab || "home";
  }

  function detectActiveAdminSubSection() {
    var tabSet = document.getElementById("tab-settings");
    if (!isVisible(tabSet)) return "menu";
    var adminWs = document.getElementById("admin-workspace");
    if (!isVisible(adminWs)) return "menu";
    var hubShell = document.getElementById("jade-admin-hub-shell");
    if (hubShell && isVisible(hubShell)) return "menu";

    // Inspect which data-jade-adm-sec child is currently visible
    var kids = adminWs.children;
    for (var i = 0; i < kids.length; i++) {
      var ch = kids[i];
      if (!ch || ch.id === "jade-admin-hub-shell" || ch.id === "jade-admin-subview-bar") continue;
      var sec = ch.getAttribute("data-jade-adm-sec");
      if (sec && sec !== "legacy_hidden" && isVisible(ch)) {
        navState.lastAdminSection = sec;
        return sec;
      }
    }
    return "menu";
  }

  function recordTabVisit(tabKey) {
    if (!tabKey) return;
    navState.currentTab = tabKey;
    if (tabKey === "home") {
      navState.tabHistory = [];
    } else {
      navState.tabHistory = navState.tabHistory.filter(function (x) { return x !== tabKey; });
      navState.tabHistory.push(tabKey);
    }
  }

  function reconcileTabHistoryWithDom() {
    if (!isAppShellActive()) {
      navState.tabHistory = [];
      return;
    }
    // When #view-panel-detail is open, all 4 #tab-* sections are hidden; keep existing tabHistory intact!
    if (isVisible(document.getElementById("view-panel-detail"))) {
      return;
    }
    var domTab = detectActiveTab();
    if (domTab === "home") {
      navState.tabHistory = [];
    } else if (navState.tabHistory[navState.tabHistory.length - 1] !== domTab) {
      navState.tabHistory = navState.tabHistory.filter(function (x) { return x !== domTab; });
      navState.tabHistory.push(domTab);
    }
  }

  // ===========================================================================
  // Overlay, Modal, Popover & Sub-Layer Discovery (Covers v1 -> v119)
  // ===========================================================================
  function getEffectiveZIndex(el) {
    var cur = el;
    var maxZ = 0;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      var z = parseInt(window.getComputedStyle(cur).zIndex || "0", 10);
      if (!isNaN(z) && z > maxZ) maxZ = z;
      cur = cur.parentElement;
    }
    return maxZ;
  }

  function findVisibleOverlaysSorted() {
    var seen = [];
    var list = [];

    function addCandidate(el) {
      if (!el || seen.indexOf(el) !== -1) return;
      if (el.getAttribute("data-jade-ignore-nav") === "1") return;
      var id = el.id || "";
      if (
        id === "app-shell" ||
        id === "view-login" ||
        id === "view-force-pw" ||
        id === "jade-exit-toast-v119" ||
        id === "jade-exit-toast-v64" ||
        id === "toast" ||
        id === "jade-admin-live-approvals-bar-v76" ||
        id === "urgent-faults-bar" ||
        id === "jade-global-tr-edit-banner-v70"
      ) {
        return;
      }
      var cls = String(el.className || "");
      if (id.indexOf("toast") !== -1 || cls.indexOf("toast") !== -1) return;
      if (el.tagName === "HEADER" || el.tagName === "NAV") return;
      if (el.classList && (el.classList.contains("top-bar") || el.classList.contains("bottom-nav"))) return;
      if (!isVisible(el)) return;
      seen.push(el);
      list.push(el);
    }

    var selector = [
      ".modal-backdrop",
      ".modal-overlay",
      ".jc-overlay",
      ".jep86-overlay",
      ".jade-sld-fs-overlay",
      "#jade-hdr-alerts-popover-v112",
      "#jade-ios-print-overlay-v111",
      "#jade-compat-diag-modal-v111",
      "#jade-batch-qr-modal-v108",
      "#jade-modal-rename-tr-v105",
      "#jade-easy-create-modal-v86",
      "#jade-feeder-tree-picker-v65",
      "#jc-dynamic-modal",
      "#jml-photo-lightbox",
      "#jml-live-cam-modal",
      "#jw-fullscreen-photo-modal",
      "#jw-admin-confirm-modal",
      "#jade-unified-qr-overlay",
      "#jade-pin-modal-v31",
      "#jad-temp-pw-modal",
      "#jade-p3-report-modal",
      "#jade-tr-pick-modal",
      "#jade-v54-email-rec-modal",
      "[id^='modal-']",
      "[id$='-modal']",
      "[id*='lightbox']"
    ].join(", ");

    var known = document.querySelectorAll(selector);
    for (var i = 0; i < known.length; i++) {
      var kEl = known[i];
      var parentOv = kEl.parentElement && kEl.parentElement.closest(selector);
      if (parentOv && isVisible(parentOv)) continue;
      addCandidate(kEl);
    }

    // Catch any dynamically appended fixed body dialog (such as SLD Delete-Boxes modal)
    var bodyKids = document.body ? document.body.children : [];
    for (var j = 0; j < bodyKids.length; j++) {
      var child = bodyKids[j];
      if (!child || child.tagName === "SCRIPT" || child.tagName === "STYLE") continue;
      var cst = window.getComputedStyle(child);
      var z = parseInt(cst.zIndex || "0", 10);
      if (cst.position === "fixed" && !isNaN(z) && z >= 500) {
        var rect = child.getBoundingClientRect();
        if (rect.height >= 70 && rect.width >= 140) {
          addCandidate(child);
        }
      }
    }

    list.sort(function (a, b) {
      var za = getEffectiveZIndex(a);
      var zb = getEffectiveZIndex(b);
      if (za !== zb) return za - zb;
      var pos = a.compareDocumentPosition(b);
      return (pos & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1;
    });

    return list;
  }

  function clickCancelOrCloseInside(container) {
    if (!container) return false;
    var btns = container.querySelectorAll("button, [role='button'], .modal-close, .btn-close, [data-close]");
    var bestCancel = null;
    var bestX = null;

    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!isVisible(b)) continue;
      var txt = (b.textContent || "").trim();
      var oc = (b.getAttribute("onclick") || "").toLowerCase();
      var cls = String(b.className || "").toLowerCase();
      var bid = (b.id || "").toLowerCase();

      if (
        txt === "×" || txt === "✕" || txt === "✖" || txt === "X" ||
        bid.slice(-2) === "-x" || bid.indexOf("close") !== -1 ||
        cls.indexOf("close") !== -1 || oc.indexOf("close") !== -1
      ) {
        bestX = bestX || b;
      }
      if (
        /^(إلغاء|إغلاق|رجوع|عودة|تم|حسناً|cancel|close|back|done|ok|iptal|kapat|geri|tamam)$/i.test(txt) ||
        bid.indexOf("cancel") !== -1 ||
        b.hasAttribute("data-cancel") ||
        b.hasAttribute("data-close")
      ) {
        bestCancel = bestCancel || b;
      }
    }

    var target = bestCancel || bestX;
    if (target) {
      target.click();
      return true;
    }
    return false;
  }

  function closeOverlaySmartV119(ov) {
    if (!ov) return;
    var id = ov.id || "";

    // Specific dedicated handlers first for clean state & camera/promise cleanup!
    if (id === "jade-hdr-alerts-popover-v112" && typeof window.jadeCloseHeaderAlertsPopoverV112 === "function") {
      window.jadeCloseHeaderAlertsPopoverV112();
      return;
    }
    if (id === "jade-ios-print-overlay-v111") {
      var prClose = document.getElementById("jpr111-close");
      if (prClose) prClose.click(); else ov.remove();
      return;
    }
    if (id === "jc-dynamic-modal" || ov.classList.contains("jc-overlay")) {
      if (typeof window.jcCloseModal === "function") {
        window.jcCloseModal();
        if (!isVisible(ov)) return;
      }
    }
    if (id === "jade-easy-create-modal-v86" || ov.classList.contains("jep86-overlay")) {
      if (typeof window.jep86CloseModal === "function") {
        window.jep86CloseModal();
        if (!isVisible(ov)) return;
      }
    }
    if (id === "jade-feeder-tree-picker-v65") {
      var ftCancel = document.getElementById("jft65-cancel") || document.getElementById("jft65-x");
      if (ftCancel) { ftCancel.click(); return; }
    }
    if (id === "jw-admin-confirm-modal" && typeof window.jwCloseAdminConfirm === "function") {
      window.jwCloseAdminConfirm();
      return;
    }
    if (id === "jade-modal-rename-tr-v105" && typeof window.jadeCloseRenameTrModalV105 === "function") {
      window.jadeCloseRenameTrModalV105();
      return;
    }
    if ((id === "modal-panel-qr" || id === "jade-unified-qr-overlay") && typeof window.closePanelQrModal === "function") {
      window.closePanelQrModal();
      if (!isVisible(ov)) return;
    }
    if (id === "modal-add-panel" && typeof window.jwHandleTopBack === "function") {
      window.jwHandleTopBack();
      return;
    }

    // Promise-based PIN dialogs: click Cancel button so awaiting Promise resolves cleanly!
    var isPin = id.toLowerCase().indexOf("pin") !== -1 || !!ov.querySelector("input[maxlength='4']");
    if (isPin && clickCancelOrCloseInside(ov)) {
      if (!isVisible(ov)) return;
    }

    // Try explicit close/cancel button inside modal (handles dynamically removable modals like batch-qr, compat-diag, SLD delete-box, photo lightboxes, live cam)
    if (clickCancelOrCloseInside(ov)) {
      if (!isVisible(ov)) return;
    }

    // Standard closeModal(id)
    if (id && typeof window.closeModal === "function") {
      try { window.closeModal(id); } catch (_) {}
      if (!isVisible(ov)) return;
    }

    // Fallback DOM hide
    ov.classList.add("hidden");
    ov.style.display = "none";
  }

  function getActiveWizardScreenNumber() {
    var addModal = document.getElementById("modal-add-panel");
    if (!isVisible(addModal)) return 0;
    for (var s = 6; s >= 1; s--) {
      if (isVisible(document.getElementById("jw-screen-" + s))) return s;
    }
    return 1;
  }

  // Transformer SLD inner drawers/editors check
  function isTrDiagramModal(ov) {
    if (!ov) return false;
    return (
      ov.id === "modal-tr-image" ||
      ov.id === "modal-tr-room" ||
      ov.classList.contains("jade-sld-fs-overlay") ||
      !!ov.querySelector("#jade-sld-viewport-v39, svg.jade-sld-fs-svg")
    );
  }

  function isSldAddDrawerOpen(trModal) {
    if (!trModal) return false;
    var mount = trModal.querySelector("#jade-sld-addbox-mount-v39, #inp-sld-box-title, #sel-sld-attach-code");
    return !!(mount && isVisible(mount));
  }

  function isSldEditorOpen(trModal) {
    if (!trModal) return false;
    var mount = trModal.querySelector("#jade-sld-editor-mount-v39");
    return !!(mount && isVisible(mount) && mount.children.length > 0);
  }

  function closeSldEditor(trModal) {
    var btns = trModal.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!isVisible(b)) continue;
      var txt = (b.textContent || "").trim();
      var oc = (b.getAttribute("onclick") || "");
      if (
        txt.indexOf("إغلاق الترتيب") !== -1 ||
        txt.indexOf("Close Arrange") !== -1 ||
        txt.indexOf("Sıralamayı Kapat") !== -1 ||
        oc.indexOf("Editor") !== -1
      ) {
        b.click();
        return;
      }
    }
    var mount = trModal.querySelector("#jade-sld-editor-mount-v39");
    if (mount) {
      mount.classList.add("hidden");
      mount.innerHTML = "";
    }
  }

  function findSettingsBackAction() {
    var tabSet = document.getElementById("tab-settings");
    if (!isVisible(tabSet)) return null;

    // 1. Check if Admin is inside one of the 4 sub-sections (accounts, operations, maintenance, profile, security)
    var admSec = detectActiveAdminSubSection();
    if (admSec !== "menu") {
      // Check inner expandable drawers inside Operations first!
      if (admSec === "operations") {
        // Periodic ECP filtered list open?
        var hideListBtn = tabSet.querySelector("button[onclick*='jadeTogglePeriodicPanelListV117']");
        if (hideListBtn && isVisible(hideListBtn)) {
          return { key: "ops_periodic_list_drawer", close: function () { hideListBtn.click(); } };
        }
      }
      return {
        key: "admin_settings_subview:" + admSec,
        close: function () {
          // Click visible V50 back button if present so V50 back-bar state stays synced, else call jadeOpenAdminSection('menu')
          var v50Btn = tabSet.querySelector(".jade-v50-back-btn");
          if (v50Btn && isVisible(v50Btn)) {
            v50Btn.click();
          } else if (typeof window.jadeOpenAdminSection === "function") {
            window.jadeOpenAdminSection("menu");
          } else {
            var backB = tabSet.querySelector(".jad-back-btn");
            if (backB) backB.click();
          }
        }
      };
    }
    return null;
  }

  function isQrCameraRunning() {
    var qrSec = document.getElementById("tab-qr");
    if (!isVisible(qrSec)) return false;
    var v = document.getElementById("qr-video");
    return !!(v && isVisible(v) && v.srcObject);
  }

  // ===========================================================================
  // Smart Panel Close (Shared by Gesture Back AND Visual `←` Button!)
  // ===========================================================================
  var _rawClosePanelDetail = null;

  function performSmartPanelCloseV119() {
    // 1. If user jumped from Panel A -> Panel B, step back to Panel A!
    if (navState.panelTrail.length > 0) {
      var prevCode = navState.panelTrail.pop();
      navState.activePanelCode = prevCode;
      if (typeof window.openPanelDetail === "function") {
        window.__jadeInternalPanelPopV119 = true;
        try {
          window.openPanelDetail(prevCode);
        } finally {
          window.__jadeInternalPanelPopV119 = false;
        }
        return;
      }
    }

    var origin = navState.panelOrigin;
    navState.panelOrigin = null;
    navState.activePanelCode = null;
    navState.panelTrail = [];

    // Hide #view-panel-detail
    var detEl = document.getElementById("view-panel-detail");
    if (detEl) detEl.classList.add("hidden");

    // 2. Came from Transformer Path Diagram (TR-1..6)? Return to origin tab AND reopen that TR diagram!
    if (origin && origin.kind === "tr_sld" && origin.trNum) {
      var targetTab = origin.tab || "home";
      if (typeof window.switchTab === "function") {
        window.switchTab(targetTab);
      }
      if (typeof window.openTransformerRoomModal === "function") {
        setTimeout(function () {
          window.openTransformerRoomModal(origin.trNum);
        }, 25);
      }
      return;
    }

    // 3. Came directly from Home, QR, or Settings (e.g. Bell Popover or Periodic ECP Chart)?
    if (origin && origin.kind === "tab" && origin.tab && origin.tab !== "panels") {
      if (typeof window.switchTab === "function") {
        window.switchTab(origin.tab);
      }
      if (origin.tab === "settings" && origin.adminSec && origin.adminSec !== "menu" && typeof window.jadeOpenAdminSection === "function") {
        setTimeout(function () {
          window.jadeOpenAdminSection(origin.adminSec);
        }, 25);
      }
      return;
    }

    // 4. Default: return to Panels Directory (#tab-panels)
    if (typeof _rawClosePanelDetail === "function") {
      _rawClosePanelDetail();
    } else if (typeof window.switchTab === "function") {
      window.switchTab("panels");
    }
  }

  // ===========================================================================
  // Build Ordered UI Stack (Bottom -> Top; Topmost item is peeled on Back)
  // ===========================================================================
  function buildActiveUiStack() {
    var stack = [];

    // Native browser fullscreen element
    if (document.fullscreenElement) {
      stack.push({
        key: "native_fullscreen",
        close: function () {
          try { document.exitFullscreen(); } catch (_) {}
        }
      });
    }

    // Login / Unauthenticated View: only peel open modals (e.g. Forgot Password)
    if (!isAppShellActive()) {
      var authOvs = findVisibleOverlaysSorted();
      for (var ao = 0; ao < authOvs.length; ao++) {
        (function (ov, idx) {
          stack.push({
            key: "auth_ov:" + (ov.id || idx),
            close: function () { closeOverlaySmartV119(ov); }
          });
        })(authOvs[ao], ao);
      }
      return stack;
    }

    reconcileTabHistoryWithDom();

    var panelView = document.getElementById("view-panel-detail");
    var panelVisible = isVisible(panelView);
    if (!panelVisible) {
      navState.panelTrail = [];
      navState.panelOrigin = null;
      navState.activePanelCode = null;
    }

    // 1. Main Bottom-Nav Tab Trail above Home (#tab-home)
    for (var ti = 0; ti < navState.tabHistory.length; ti++) {
      (function (tabName, idx) {
        var prevTab = idx === 0 ? "home" : navState.tabHistory[idx - 1];
        stack.push({
          key: "tab:" + tabName,
          close: function () {
            navState.tabHistory = navState.tabHistory.slice(0, idx);
            navState.currentTab = prevTab;
            if (typeof window.switchTab === "function") {
              window.switchTab(prevTab);
            }
          }
        });
      })(navState.tabHistory[ti], ti);
    }

    // 2. Admin Settings Subview (Accounts / Operations / Maintenance / Profile -> Settings Main Menu)
    if (!panelVisible) {
      var setAct = findSettingsBackAction();
      if (setAct) {
        stack.push(setAct);
      }
    }

    // 3. Active Live QR Camera on #tab-qr
    if (!panelVisible && isQrCameraRunning()) {
      stack.push({
        key: "qr_camera_stream",
        close: function () {
          if (typeof window.stopQrCamera === "function") window.stopQrCamera();
        }
      });
    }

    // 4. Electrical Panel Detail Workspace (#view-panel-detail)
    if (panelVisible) {
      // Base panel hub layer -> closes panel back to origin
      stack.push({
        key: "panel_hub_root:" + (navState.activePanelCode || "cur"),
        close: function () { performSmartPanelCloseV119(); }
      });

      // Any parent->child panel hops in panelTrail
      for (var pi = 0; pi < navState.panelTrail.length; pi++) {
        (function (codeAtStep, pIdx) {
          stack.push({
            key: "panel_hop:" + pIdx + ":" + codeAtStep,
            close: function () { performSmartPanelCloseV119(); }
          });
        })(navState.panelTrail[pi], pi);
      }

      // Inside one of the 4 Panel Cards (#panel-section-wrapper) -> back to 4-Card Panel Hub (#panel-hub-view)!
      var secWrapper = document.getElementById("panel-section-wrapper");
      if (isVisible(secWrapper)) {
        stack.push({
          key: "panel_card_subscreen",
          close: function () {
            if (typeof window.backToPanelHub === "function") {
              window.backToPanelHub();
            } else {
              var bBtn = document.getElementById("btn-back-to-hub");
              if (bBtn) bBtn.click();
            }
          }
        });
      }
    }

    // 5. All Visible Modals, Popovers, Wizards, SLD Fullscreen & Lightboxes (sorted bottom -> top by z-index)
    var overlays = findVisibleOverlaysSorted();
    for (var oi = 0; oi < overlays.length; oi++) {
      (function (ov, idx) {
        var id = ov.id || ("ov_" + idx);

        // Multi-screen Add/Edit Panel Wizard (#modal-add-panel): push 1 slot per wizard step so Back peels step-by-step!
        if (id === "modal-add-panel") {
          var wizStep = getActiveWizardScreenNumber();
          var stepsCount = (wizStep >= 2 && wizStep <= 5) ? wizStep : 1;
          for (var ws = 1; ws <= stepsCount; ws++) {
            stack.push({
              key: "wizard_step:" + ws,
              close: function () {
                if (typeof window.jwHandleTopBack === "function") window.jwHandleTopBack();
                else closeOverlaySmartV119(ov);
              }
            });
          }
          return;
        }

        // Base overlay close
        stack.push({
          key: "overlay:" + id,
          close: function () { closeOverlaySmartV119(ov); }
        });

        // Transformer Path Diagram sub-layers (Arrange Editor & Add-Box Drawer)
        if (isTrDiagramModal(ov)) {
          if (isSldEditorOpen(ov)) {
            stack.push({
              key: "tr_sld_arrange_editor",
              close: function () { closeSldEditor(ov); }
            });
          }
          if (isSldAddDrawerOpen(ov)) {
            stack.push({
              key: "tr_sld_add_drawer",
              close: function () {
                if (typeof window.jadeToggleAddBoxDrawer === "function") {
                  window.jadeToggleAddBoxDrawer();
                }
              }
            });
          }
        }
      })(overlays[oi], oi);
    }

    return stack;
  }

  // ===========================================================================
  // Chromium User-Activated History Synchronizer
  // ===========================================================================
  function initHistorySlotZero() {
    try {
      var cur = window.history.state;
      if (cur && cur.__jadeNavV119 && typeof cur.slot === "number") {
        SESSION_ID = cur.sid || SESSION_ID;
        navState.cursorSlot = cur.slot;
      } else {
        window.history.replaceState({ __jadeNavV119: true, sid: SESSION_ID, slot: 0 }, "");
        navState.cursorSlot = 0;
      }
    } catch (_) {}
  }

  function hasFreshUserActivation() {
    try {
      if (navigator.userActivation && navigator.userActivation.isActive) return true;
    } catch (_) {}
    return (Date.now() - navState.lastUserGestureAt) < 4000;
  }

  function syncHistoryWithUi() {
    if (navState.isHandlingPop) return;
    var now = Date.now();
    if (navState.silentTargetSlot !== null && now < navState.silentUntilTs) return;
    navState.silentTargetSlot = null;

    var stack = buildActiveUiStack();
    var depth = stack.length;

    // If Double-Back Exit is currently armed on the Root screen, stay at Slot 0
    // so the 2nd Android Edge-Back gesture exits the app natively!
    if (depth === 0 && now < navState.exitArmedUntil) {
      return;
    }

    if (depth > 0 && navState.exitArmedUntil > 0) {
      navState.exitArmedUntil = 0;
      hideExitToast();
    }

    // Slot 0 = Pre-exit sentinel; Slot 1 = Root (Home/Login); Slot (1 + depth) = Active UI layer
    var desiredSlot = 1 + depth;

    if (navState.cursorSlot < desiredSlot) {
      if (!hasFreshUserActivation()) return;
      try {
        while (navState.cursorSlot < desiredSlot) {
          navState.cursorSlot += 1;
          window.history.pushState(
            { __jadeNavV119: true, sid: SESSION_ID, slot: navState.cursorSlot },
            ""
          );
        }
      } catch (_) {}
    } else if (navState.cursorSlot > desiredSlot) {
      var delta = desiredSlot - navState.cursorSlot;
      navState.silentTargetSlot = desiredSlot;
      navState.silentUntilTs = now + 380;
      try {
        window.history.go(delta);
      } catch (_) {
        navState.silentTargetSlot = null;
        navState.silentUntilTs = 0;
      }
    }
  }

  function attemptNativeAppExit() {
    vibrateLight(18);
    hideExitToast();
    try {
      if (navigator.app && typeof navigator.app.exitApp === "function") {
        navigator.app.exitApp();
        return;
      }
    } catch (_) {}
    try {
      if (window.JadeAndroidBridge && typeof window.JadeAndroidBridge.exitApp === "function") {
        window.JadeAndroidBridge.exitApp();
        return;
      }
    } catch (_) {}
    try { window.close(); } catch (_) {}
    try {
      var steps = Math.max(navState.cursorSlot + 1, window.history.length);
      window.history.go(-steps);
    } catch (_) {}
  }

  function executeSingleBackStep() {
    var now = Date.now();
    if (now - navState.lastBackExecAt < 110) return;
    navState.lastBackExecAt = now;

    var stack = buildActiveUiStack();
    if (stack.length > 0) {
      navState.exitArmedUntil = 0;
      hideExitToast();
      vibrateLight(8);
      var topItem = stack[stack.length - 1];
      try {
        topItem.close();
      } catch (_) {}
      return;
    }

    // Root Screen (#tab-home or #view-login with 0 overlays)
    if (now < navState.exitArmedUntil) {
      attemptNativeAppExit();
      return;
    }

    navState.exitArmedUntil = now + EXIT_WINDOW_MS;
    vibrateLight(14);
    showExitToast();
  }

  window.addEventListener("popstate", function (ev) {
    var st = ev.state;
    var poppedSlot = (st && st.__jadeNavV119 && typeof st.slot === "number") ? st.slot : 0;
    navState.cursorSlot = poppedSlot;

    var now = Date.now();
    if (navState.silentTargetSlot !== null && now < navState.silentUntilTs) {
      if (poppedSlot === navState.silentTargetSlot || poppedSlot === 0) {
        navState.silentTargetSlot = null;
        navState.silentUntilTs = 0;
        setTimeout(syncHistoryWithUi, 16);
      }
      return;
    }
    navState.silentTargetSlot = null;
    navState.silentUntilTs = 0;

    navState.isHandlingPop = true;
    try {
      executeSingleBackStep();
    } finally {
      navState.isHandlingPop = false;
    }

    setTimeout(function () {
      var afterStack = buildActiveUiStack();
      if (afterStack.length === 0 && Date.now() < navState.exitArmedUntil) {
        if (navState.cursorSlot > 0) {
          navState.silentTargetSlot = 0;
          navState.silentUntilTs = Date.now() + 380;
          try { window.history.go(-navState.cursorSlot); } catch (_) {
            navState.silentTargetSlot = null;
          }
        }
        return;
      }
      var wantSlot = 1 + afterStack.length;
      if (navState.cursorSlot > wantSlot) {
        navState.silentTargetSlot = wantSlot;
        navState.silentUntilTs = Date.now() + 380;
        try { window.history.go(wantSlot - navState.cursorSlot); } catch (_) {
          navState.silentTargetSlot = null;
        }
      }
    }, 35);
  });

  // Track genuine user activations (tap / click / keyboard) WITHOUT any fake mid-screen swipe hijack!
  function markUserGesture() {
    navState.lastUserGestureAt = Date.now();
    setTimeout(syncHistoryWithUi, 10);
  }

  window.addEventListener("touchend", markUserGesture, { passive: true, capture: true });
  window.addEventListener("click", markUserGesture, true);
  window.addEventListener("pointerup", function (e) {
    if (e.pointerType !== "touch") markUserGesture();
  }, true);

  // Unified Escape Key Handler (capture phase + stopImmediatePropagation prevents double-closing with v111 Escape hook)
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      var stack = buildActiveUiStack();
      if (stack.length > 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (navState.cursorSlot >= 2) {
          window.history.back();
        } else {
          executeSingleBackStep();
          setTimeout(syncHistoryWithUi, 25);
        }
        return;
      }
    }
    markUserGesture();
  }, true);

  // ===========================================================================
  // Hook Core Navigation Functions so Origin & Trail are Always 100% Accurate
  // ===========================================================================
  function capturePanelOpenOrigin(targetCode) {
    if (navState.isHandlingPop || window.__jadeInternalPanelPopV119) return;
    var now = Date.now();
    var pView = document.getElementById("view-panel-detail");
    var alreadyInPanel = isVisible(pView) && navState.activePanelCode && String(navState.activePanelCode) !== String(targetCode);

    // 1. Opened from Transformer Path Diagram?
    var trOv = document.getElementById("modal-tr-image") || document.querySelector(".jade-sld-fs-overlay:not(.hidden)");
    var fromTrNow = (trOv && isVisible(trOv)) || (navState.lastTrModal.trNum && (now - navState.lastTrModal.closedAt) < 550);

    if (fromTrNow) {
      navState.panelOrigin = {
        kind: "tr_sld",
        trNum: navState.lastTrModal.trNum || 1,
        tab: navState.lastTrModal.tab || "home"
      };
      navState.panelTrail = [];
      return;
    }

    // 2. Hopped from Panel A -> Panel B?
    if (alreadyInPanel) {
      navState.panelTrail.push(navState.activePanelCode);
      return;
    }

    // 3. Opened from Home, QR, Settings (e.g. Bell notification or ECP chart), or Panels Directory
    if (!isVisible(pView)) {
      var curTab = detectActiveTab();
      var admSec = curTab === "settings" ? detectActiveAdminSubSection() : "menu";
      var recentSwitchToPanels =
        navState.lastTabSwitch.to === "panels" &&
        navState.lastTabSwitch.from !== "panels" &&
        (now - navState.lastTabSwitch.at) < 260;

      var trueOriginTab = recentSwitchToPanels ? navState.lastTabSwitch.from : curTab;
      navState.panelOrigin = {
        kind: "tab",
        tab: trueOriginTab || "panels",
        adminSec: admSec
      };
      navState.panelTrail = [];
    }
  }

  function installNavigationHooksV119() {
    if (typeof window.switchTab === "function" && !window.switchTab.__jadeNav119Wrapped) {
      var origSwitch = window.switchTab;
      var wrappedSwitch = function (tabKey) {
        var prevTab = detectActiveTab();
        navState.lastTabSwitch = { from: prevTab, to: tabKey, at: Date.now() };
        var r = origSwitch.apply(this, arguments);
        if (!navState.isHandlingPop) {
          recordTabVisit(tabKey);
          setTimeout(syncHistoryWithUi, 12);
        }
        return r;
      };
      wrappedSwitch.__jadeNav119Wrapped = true;
      window.switchTab = wrappedSwitch;
    }

    if (typeof window.openTransformerRoomModal === "function" && !window.openTransformerRoomModal.__jadeNav119Wrapped) {
      var origOpenTr = window.openTransformerRoomModal;
      var wrappedOpenTr = function (trNum) {
        navState.lastTrModal = {
          trNum: Number(trNum) || 1,
          tab: detectActiveTab(),
          open: true,
          closedAt: 0
        };
        var r = origOpenTr.apply(this, arguments);
        setTimeout(syncHistoryWithUi, 25);
        return r;
      };
      wrappedOpenTr.__jadeNav119Wrapped = true;
      window.openTransformerRoomModal = wrappedOpenTr;
    }

    if (typeof window.closeModal === "function" && !window.closeModal.__jadeNav119Wrapped) {
      var origCloseM = window.closeModal;
      var wrappedCloseM = function (modalId) {
        if ((modalId === "modal-tr-image" || modalId === "modal-tr-room") && navState.lastTrModal.open) {
          navState.lastTrModal.open = false;
          navState.lastTrModal.closedAt = Date.now();
        }
        var r = origCloseM.apply(this, arguments);
        if (!navState.isHandlingPop) setTimeout(syncHistoryWithUi, 18);
        return r;
      };
      wrappedCloseM.__jadeNav119Wrapped = true;
      window.closeModal = wrappedCloseM;
    }

    if (typeof window.openPanelDetail === "function" && !window.openPanelDetail.__jadeNav119Wrapped) {
      var origOpenP = window.openPanelDetail;
      var wrappedOpenP = function (panelCode) {
        capturePanelOpenOrigin(panelCode);
        navState.activePanelCode = panelCode;
        var r = origOpenP.apply(this, arguments);
        setTimeout(syncHistoryWithUi, 30);
        setTimeout(syncHistoryWithUi, 240);
        return r;
      };
      wrappedOpenP.__jadeNav119Wrapped = true;
      window.openPanelDetail = wrappedOpenP;
    }

    if (typeof window.openPanelDetailByCode === "function" && !window.openPanelDetailByCode.__jadeNav119Wrapped) {
      var origOpenByCode = window.openPanelDetailByCode;
      var wrappedByCode = function (panelCode) {
        capturePanelOpenOrigin(panelCode);
        navState.activePanelCode = panelCode;
        var r = origOpenByCode.apply(this, arguments);
        setTimeout(syncHistoryWithUi, 35);
        return r;
      };
      wrappedByCode.__jadeNav119Wrapped = true;
      window.openPanelDetailByCode = wrappedByCode;
    }

    // Upgrade closePanelDetail so BOTH the visual `←` button (#btn-back-panels) AND Gesture Back return to the exact origin!
    if (typeof window.closePanelDetail === "function" && !window.closePanelDetail.__jadeNav119Wrapped) {
      _rawClosePanelDetail = window.closePanelDetail;
      var wrappedCloseP = function () {
        performSmartPanelCloseV119();
        if (!navState.isHandlingPop) setTimeout(syncHistoryWithUi, 20);
      };
      wrappedCloseP.__jadeNav119Wrapped = true;
      window.closePanelDetail = wrappedCloseP;
    }

    var extraHooks = [
      "openModal",
      "openPanelHubSection",
      "backToPanelHub",
      "jadeOpenAdminSection",
      "jadeToggleHeaderBellPopoverV113",
      "jadeCloseHeaderAlertsPopoverV112",
      "jwNextFromStep1",
      "jwNextFromStep2",
      "jwHandleTopBack",
      "handleLogin",
      "handleLogout"
    ];
    for (var i = 0; i < extraHooks.length; i++) {
      (function (fnName) {
        if (typeof window[fnName] === "function" && !window[fnName].__jadeNav119Wrapped) {
          var origFn = window[fnName];
          var wrappedFn = function () {
            if (fnName === "handleLogout") {
              navState.tabHistory = [];
              navState.panelTrail = [];
              navState.panelOrigin = null;
              navState.activePanelCode = null;
            }
            var out = origFn.apply(this, arguments);
            if (!navState.isHandlingPop) setTimeout(syncHistoryWithUi, 20);
            return out;
          };
          wrappedFn.__jadeNav119Wrapped = true;
          window[fnName] = wrappedFn;
        }
      })(extraHooks[i]);
    }
  }

  var _obsDebounce = null;
  function startDomObserverV119() {
    if (!window.MutationObserver || !document.body) return;
    var obs = new MutationObserver(function (mutations) {
      if (navState.isHandlingPop) return;
      for (var i = 0; i < mutations.length; i++) {
        var t = mutations[i].target;
        if (t && (t.id === "jade-exit-toast-v119" || t.id === "toast")) return;
      }
      if (_obsDebounce) clearTimeout(_obsDebounce);
      _obsDebounce = setTimeout(function () {
        installNavigationHooksV119();
        syncHistoryWithUi();
      }, 45);
    });
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style"]
    });
  }

  // Expose diagnostic helper for automated testing & live inspection
  window.__jadeInspectNavStackV119 = function () {
    return buildActiveUiStack().map(function (x) { return x.key; });
  };

  function bootBackNavV119() {
    // Remove legacy v64 exit toast if cached DOM had it
    var oldToast = document.getElementById("jade-exit-toast-v64");
    if (oldToast) oldToast.remove();

    initHistorySlotZero();
    detectActiveTab();
    installNavigationHooksV119();
    startDomObserverV119();
    setTimeout(installNavigationHooksV119, 350);
    setTimeout(installNavigationHooksV119, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootBackNavV119);
  } else {
    bootBackNavV119();
  }
})();
