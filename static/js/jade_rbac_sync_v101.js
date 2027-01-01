/* JADE_CAIRO_PANELS v101 — Live Frontend RBAC Synchronizer for All 8 Permissions & All Account Types */
(function () {
  "use strict";

  function bridge() { return window.__JADE_BRIDGE__ || null; }
  function appState() { const b = bridge(); return b ? b.getState() : (window.state || {}); }

  function patchRbacObjectV101() {
    const R = window.JADE_RBAC;
    if (!R) return false;
    R.canManageTrPaths = function () { return this.can("manage_tr_paths") || this.can("add_panel"); };
    R.canCreatePanel = function () { return this.can("create_panel") || this.can("add_panel"); };
    R.canEditPanels = function () { return this.can("edit_all_panels") || this.can("add_panel"); };
    R.canDeletePanel = function () { return this.can("delete_panel"); };
    R.canCreateInspection = function () { return this.can("create_inspection") || this.can("inspect_panel") || this.can("submit_readings"); };
    R.canEditInspection = function () { return this.can("edit_inspection") || this.can("inspect_panel"); };
    R.canInspect = function () { return this.canCreateInspection() || this.canEditInspection(); };
    R.canPhoto = function () { return this.can("edit_all_panels") || this.can("photograph_panel") || this.can("add_panel"); };
    R.canFault = function () { return this.can("report_fault"); };
    R.canNote = function () { return this.can("add_note"); };
    R.canMaint = function () { return this.can("create_inspection") || this.can("perform_maintenance"); };
    // Make legacy canPanel() represent edit_all_panels (Permission #3), and canTree() represent manage_tr_paths (Permission #1)
    R.canPanel = function () { return this.canEditPanels(); };
    R.canTree = function (trNum) {
      if (!this.canManageTrPaths()) return false;
      if (trNum != null && trNum !== "" && typeof this.allowsTr === "function" && !this.allowsTr(trNum)) return false;
      return true;
    };
    window.jadeCanManageTrTree = function (trNum) { return R.canTree(trNum); };
    return true;
  }


  function resolveOwnerRoleBadgeInfoV106(me) {
    if (!me) return null;
    const rawLg = (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.getState && window.__JADE_BRIDGE__.getState().lang)
      || localStorage.getItem("jade_active_lang")
      || document.documentElement.lang
      || "ar";
    const lg = (rawLg === "en" || rawLg === "tr") ? rawLg : "ar";
    const role = String(me.role || "visitor").toLowerCase();
    const isSup = role === "technician" && (Boolean(me.is_supervisor) || me.account_title_key === "supervisor" || me.job_title_ar === "مشرف");

    if (role === "admin") {
      return {
        key: "admin",
        icon: "🛡️",
        label: lg === "tr" ? "Sistem Yöneticisi" : (lg === "en" ? "System Admin" : "مدير النظام"),
        shortHdr: lg === "tr" ? "Yönetici" : (lg === "en" ? "Admin" : "مدير النظام"),
        cardStyle: "background:#DBEAFE;color:#1E3A8A;border:1px solid #93C5FD;",
        hdrStyle: "background:rgba(255,255,255,0.20);color:#FFFFFF;border:1px solid rgba(255,255,255,0.42);"
      };
    }
    if (role === "visitor") {
      return {
        key: "visitor",
        icon: "👁️",
        label: lg === "tr" ? "Ziyaretçi" : (lg === "en" ? "Visitor" : "زائر"),
        shortHdr: lg === "tr" ? "Ziyaretçi" : (lg === "en" ? "Visitor" : "زائر"),
        cardStyle: "background:#CCFBF1;color:#0F766E;border:1px solid #5EEAD4;",
        hdrStyle: "background:#CCFBF1;color:#0F766E;border:1px solid #5EEAD4;"
      };
    }
    if (isSup) {
      return {
        key: "supervisor",
        icon: "🛡️",
        label: lg === "tr" ? "Süpervizör" : (lg === "en" ? "Supervisor" : "مشرف"),
        shortHdr: lg === "tr" ? "Süpervizör" : (lg === "en" ? "Supervisor" : "مشرف"),
        cardStyle: "background:#EDE9FE;color:#5B21B6;border:1px solid #C4B5FD;",
        hdrStyle: "background:#EDE9FE;color:#5B21B6;border:1px solid #C4B5FD;"
      };
    }
    return {
      key: "technician",
      icon: "🔧",
      label: lg === "tr" ? "Teknisyen" : (lg === "en" ? "Technician" : "فني"),
      shortHdr: lg === "tr" ? "Teknisyen" : (lg === "en" ? "Technician" : "فني"),
      cardStyle: "background:#EFF6FF;color:#0A4D9C;border:1px solid #BFDBFE;",
      hdrStyle: "background:rgba(255,255,255,0.22);color:#FFFFFF;border:1px solid rgba(255,255,255,0.45);"
    };
  }
  window.jadeResolveOwnerRoleBadgeInfoV106 = resolveOwnerRoleBadgeInfoV106;

  function syncOwnerAccountRoleBadgesDomV106(me) {
    if (!me) return;
    const info = resolveOwnerRoleBadgeInfoV106(me);
    if (!info) return;
    const escH = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const dispName = String(me.display_name || me.full_name || me.username || "").trim();

    // 1. Update Top Header Bar (.jad-hdr-account-name) so owner sees their name + role title ('مشرف' / 'فني' / 'زائر')
    const hdrNameEl = document.querySelector("#jade-header-lang-stack .jad-hdr-account-name");
    if (hdrNameEl && dispName) {
      const showHdrRolePill = !(info.key === "admin" && /admin|مدير/i.test(dispName));
      const avImg = hdrNameEl.querySelector("img.jad-hdr-mini-av");
      const avHtml = avImg ? avImg.outerHTML : ((me.avatar_data_url) ? `<img class="jad-hdr-mini-av" src="${escH(me.avatar_data_url)}" alt="">` : "");
      const pillHtml = showHdrRolePill
        ? `<span class="jad-hdr-role-pill-v106" style="display:inline-flex;align-items:center;gap:3px;padding:1.5px 7px;border-radius:999px;font-size:10.2px;font-weight:900;margin-inline-start:5px;vertical-align:middle;${info.hdrStyle}">${info.icon} ${escH(info.shortHdr)}</span>`
        : "";
      const sig = `${dispName}|${info.key}|${info.shortHdr}|${Boolean(avHtml)}`;
      if (hdrNameEl.getAttribute("data-v106-sig") !== sig) {
        hdrNameEl.style.maxWidth = "255px";
        hdrNameEl.style.display = "inline-flex";
        hdrNameEl.style.alignItems = "center";
        hdrNameEl.innerHTML = `${avHtml}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escH(dispName)}</span>${pillHtml}`;
        hdrNameEl.setAttribute("data-v106-sig", sig);
      }
    }

    // 2. Update Settings Summary Card (#jade-my-rbac-summary) first line so owner sees '🛡️ مشرف' / '🔧 فني' / '👁️ زائر'
    const summaryBox = document.getElementById("jade-my-rbac-summary");
    if (summaryBox && info.key !== "admin" && summaryBox.firstElementChild) {
      const rawLg = (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.getState && window.__JADE_BRIDGE__.getState().lang)
        || localStorage.getItem("jade_active_lang")
        || document.documentElement.lang
        || "ar";
      const lg = (rawLg === "en" || rawLg === "tr") ? rawLg : "ar";
      summaryBox.style.direction = lg === "ar" ? "rtl" : "ltr";
      summaryBox.style.textAlign = lg === "ar" ? "right" : "left";
      const accWord = lg === "tr" ? "Hesap:" : (lg === "en" ? "Account:" : "الحساب:");
      const roleWord = lg === "tr" ? "Ünvan:" : (lg === "en" ? "Role:" : "المسمى:");
      const firstRow = summaryBox.firstElementChild;
      const rowSig = `${dispName}|${me.username}|${info.key}|${info.label}|${lg}`;
      if (firstRow.getAttribute("data-v106-row-sig") !== rowSig) {
        firstRow.style.cssText = "margin-bottom:7px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;";
        firstRow.innerHTML =
          `<div><strong style="color:#0A4D9C;">👤 ${escH(accWord)}</strong> <strong>${escH(dispName)}</strong> <span style="color:#64748B;">(<code dir="ltr">@${escH(me.username || "")}</code>)</span></div>` +
          `<div style="display:inline-flex;align-items:center;gap:5px;"><span style="font-size:11.3px;color:#475569;font-weight:800;">${escH(roleWord)}</span><span style="display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:900;${info.cardStyle}">${info.icon} ${escH(info.label)}</span></div>`;
        firstRow.setAttribute("data-v106-row-sig", rowSig);
      }
    }
  }
  window.jadeSyncOwnerAccountRoleBadgesV106 = syncOwnerAccountRoleBadgesDomV106;

  function syncGranularButtonsDomV101() {
    patchRbacObjectV101();
    const R = window.JADE_RBAC;
    const st = appState();
    const me = (R && typeof R.me === "function" && R.me()) || (st && st.me) || window.__JADE_ME__;
    if (!me) return;

    const isAdmin = me.role === "admin";
    const isVisitor = me.role === "visitor";
    const perms = new Set(Array.isArray(me.permissions) ? me.permissions : []);
    if (perms.has("add_panel")) { perms.add("create_panel"); perms.add("edit_all_panels"); }
    if (perms.has("inspect_panel")) { perms.add("create_inspection"); perms.add("edit_inspection"); }

    const hasScope = isAdmin || Boolean(R && typeof R.hasAnyScope === "function" ? R.hasAnyScope() : true);
    const allowCreatePanel = !isVisitor && hasScope && (isAdmin || perms.has("create_panel"));
    const allowEditPanels  = !isVisitor && hasScope && (isAdmin || perms.has("edit_all_panels"));
    const allowDeletePanel = !isVisitor && hasScope && (isAdmin || perms.has("delete_panel"));
    const allowManageTr    = !isVisitor && hasScope && (isAdmin || perms.has("manage_tr_paths"));

    // 1. "+ إنشاء لوحة جديدة" button in Panels Directory (#btn-add-panel)
    const addBtn = document.getElementById("btn-add-panel");
    if (addBtn) {
      addBtn.classList.toggle("hidden", !allowCreatePanel);
      if (allowCreatePanel) {
        addBtn.style.setProperty("display", "inline-flex", "important");
        addBtn.style.alignItems = "center";
        addBtn.style.justifyContent = "center";
      } else {
        addBtn.style.setProperty("display", "none", "important");
      }
    }

    // 2. Top "تعديل البطاقة" button inside Panel Detail (#btn-top-edit-panel)
    const topEditBtn = document.getElementById("btn-top-edit-panel");
    if (topEditBtn) {
      topEditBtn.classList.toggle("hidden", !allowEditPanels);
      topEditBtn.style.display = allowEditPanels ? "" : "none";
    }

    // 3. Panel Detail Hub strip: ensure technicians with delete_panel (#4) see "حذف اللوحة" while Archive stays Admin-only
    const admStrip = document.getElementById("jw-hub-admin-strip");
    const activeP = st && st.activePanel;
    if (admStrip && activeP && !isAdmin && allowDeletePanel) {
      if (!admStrip.querySelector(".jw-act-del")) {
        const delB = document.createElement("button");
        delB.type = "button";
        delB.className = "jw-act-btn jw-act-del";
        delB.style.cssText = "padding:6px 12px;font-size:12px;";
        delB.innerHTML = "&#128465; حذف اللوحة";
        delB.onclick = function (ev) {
          if (typeof window.jwPromptDeletePanel === "function") {
            window.jwPromptDeletePanel(ev, activeP.panel_code);
          }
        };
        admStrip.appendChild(delB);
      }
    }

    // 4. Hide Archive-only & Transformer-Rename buttons from non-Admin accounts
    if (!isAdmin) {
      document.querySelectorAll("#jw-admin-archive-bar, .jw-act-arch, .jw-act-restore, .jade-tr-edit-name-btn-v105").forEach((el) => {
        el.style.setProperty("display", "none", "important");
      });
      const renModal = document.getElementById("jade-modal-rename-tr-v105");
      if (renModal) renModal.classList.add("hidden");
    }

    // Ensure #modal-tr-image header never has any injected wrapper/SVG so SLD header stays compact
    const oldModalEditBtn = document.getElementById("jade-tr-modal-edit-name-btn-v105");
    if (oldModalEditBtn) oldModalEditBtn.remove();

    // Update Account Owner's visible Role/Title ('مشرف' / 'فني' / 'زائر') in Settings Card & Top Bar
    syncOwnerAccountRoleBadgesDomV106(me);

    if (typeof window.jadeDecorateHomeTrCardsV99 === "function") {
      try { window.jadeDecorateHomeTrCardsV99(false); } catch (_) {}
    }

    // 5. Transformer Room modal image upload controls -> allowManageTr (#1)
    const trModal = document.getElementById("modal-tr-room");
    if (trModal) {
      trModal.querySelectorAll('input[type="file"], [onclick*="uploadTransformerRoomImage"], [onchange*="uploadTransformerRoomImage"]').forEach((inp) => {
        inp.style.display = allowManageTr ? "" : "none";
      });
    }
  }

  window.jadeSyncGranularRbacV101 = syncGranularButtonsDomV101;

  function bootRbacSyncV101() {
    patchRbacObjectV101();
    syncGranularButtonsDomV101();

    ["switchTab", "openPanelDetail", "openPanelHubSection", "renderPanelsDirectory", "setLang"].forEach((fn) => {
      if (typeof window[fn] === "function" && !window[fn].__v101RbacWrapped) {
        const orig = window[fn];
        const wrapped = function () {
          const r = orig.apply(this, arguments);
          syncGranularButtonsDomV101();
          setTimeout(syncGranularButtonsDomV101, 45);
          return r;
        };
        wrapped.__v101RbacWrapped = true;
        window[fn] = wrapped;
      }
    });

    const obs = new MutationObserver(() => {
      patchRbacObjectV101();
      const addBtn = document.getElementById("btn-add-panel");
      const R = window.JADE_RBAC;
      if (addBtn && R && typeof R.canCreatePanel === "function") {
        const want = R.canCreatePanel() && (!R.hasAnyScope || R.hasAnyScope());
        const isHidden = addBtn.classList.contains("hidden") || addBtn.style.display === "none";
        if (want && isHidden) syncGranularButtonsDomV101();
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(bootRbacSyncV101, 40));
  } else {
    setTimeout(bootRbacSyncV101, 40);
  }
  window.addEventListener("jade:session-changed", () => {
    setTimeout(syncGranularButtonsDomV101, 60);
    setTimeout(syncGranularButtonsDomV101, 280);
  });
})();
