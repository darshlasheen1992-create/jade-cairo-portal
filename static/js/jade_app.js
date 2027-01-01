(function () {
  const LS_TOKEN = "jade_session_token";
  const LS_LANG = "jade_active_lang";
  const LS_SYNC = "jade_last_sync_utc";
  const LS_PANELS = "jade_cached_panels";
  const LS_QUEUE = "jade_offline_queue";

  const ALL_TECH_PERMS = [
    "manage_tr_paths",
    "create_panel",
    "edit_all_panels",
    "delete_panel",
    "create_inspection",
    "edit_inspection",
    "report_fault",
    "add_note"
  ];

  let state = {
    lang: localStorage.getItem(LS_LANG) || "ar",
    token: localStorage.getItem(LS_TOKEN) || "",
    me: (function(){ try { return JSON.parse(localStorage.getItem("jade_cached_me_v128") || "null"); } catch(_) { return null; } })(),
    panels: (function(){ try { return JSON.parse(localStorage.getItem(LS_PANELS) || "[]"); } catch(_) { return []; } })(),
    transformers: (function(){ try { return JSON.parse(localStorage.getItem("jade_cached_tr_v128") || "[]"); } catch(_) { return []; } })(),
    managedUsers: [],
    panelFilter: "all",
    trNetworkFilter: "all",
    activePanel: null,
    activeTrRoom: 1,
    trZoom: 1.0,
    qrStream: null
  };


  if (window.JADE_I18N) {
    const _pAr = {
      perm_manage_tr_paths: "1. إضافة أو تعديل أو حذف مسارات المحولات",
      perm_create_panel: "2. إنشاء لوحة جديدة",
      perm_edit_all_panels: "3. تعديل في جميع اللوح",
      perm_delete_panel: "4. حذف أي لوحة",
      perm_create_inspection: "5. تسجيل الفحص الدوري",
      perm_edit_inspection: "6. تعديل الفحص الدوري",
      perm_report_fault: "7. الإبلاغ عن الأعطال",
      perm_add_note: "8. إضافة ملاحظات فنية"
    };
    const _pEn = {
      perm_manage_tr_paths: "1. Add / Edit / Delete Transformer Paths",
      perm_create_panel: "2. Create New Panel",
      perm_edit_all_panels: "3. Edit All Panels",
      perm_delete_panel: "4. Delete Any Panel",
      perm_create_inspection: "5. Record Periodic Inspection",
      perm_edit_inspection: "6. Edit Periodic Inspection",
      perm_report_fault: "7. Report Faults",
      perm_add_note: "8. Add Technical Notes"
    };
    const _pTr = {
      perm_manage_tr_paths: "1. Trafo Hatlarını Ekle / Düzenle / Sil",
      perm_create_panel: "2. Yeni Pano Oluştur",
      perm_edit_all_panels: "3. Tüm Panoları Düzenle",
      perm_delete_panel: "4. Herhangi Bir Panoyu Sil",
      perm_create_inspection: "5. Periyodik Kontrol Kaydet",
      perm_edit_inspection: "6. Periyodik Kontrolü Düzenle",
      perm_report_fault: "7. Arıza Bildir",
      perm_add_note: "8. Teknik Not Ekle"
    };
    if (window.JADE_I18N.ar) {
      Object.assign(window.JADE_I18N.ar, _pAr);
      if (window.JADE_I18N.ar.tech_perms_lbl) {
        window.JADE_I18N.ar.tech_perms_lbl = window.JADE_I18N.ar.tech_perms_lbl.replace("7", "8");
      }
    }
    if (window.JADE_I18N.en) Object.assign(window.JADE_I18N.en, _pEn);
    if (window.JADE_I18N.tr) Object.assign(window.JADE_I18N.tr, _pTr);
  }

  if (window.JADE_I18N) {
    if (window.JADE_I18N.ar) window.JADE_I18N.ar.perm_add_panel = "إضافة لوحة جديدة وإدارة مخطط مسار المحول";
    if (window.JADE_I18N.en) window.JADE_I18N.en.perm_add_panel = "Add New Panel & Manage Transformer Path Diagram";
    if (window.JADE_I18N.tr) window.JADE_I18N.tr.perm_add_panel = "Yeni Pano Ekleme ve Trafo Hat Ağacı Yönetimi";
  }

  window.t = function (key) {
    const pack = window.JADE_I18N[state.lang] || window.JADE_I18N.ar;
    return pack[key] || key;
  };

  window.showToast = function (msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add("hidden"), 3400);
  };

  function renderPermCheckboxes(selectedPerms = []) {
    if (typeof window.jadeRenderProPermsV81 === "function") {
      window.jadeRenderProPermsV81(selectedPerms);
      return;
    }
    const box = document.getElementById("ue-perms-checks");
    if (!box) return;
    box.innerHTML = ALL_TECH_PERMS.map((p) => {
      const checked = selectedPerms.includes(p) ? "checked" : "";
      return `<label class="check-chip"><input type="checkbox" class="ue-perm-chk" value="${p}" ${checked}> ${p}</label>`;
    }).join("");
  }

  window.selectAllTechPerms = function () {
    document.querySelectorAll(".ue-perm-chk").forEach((c) => { c.checked = true; });
  };

  window.setLang = function (lang) {
    if (!window.JADE_I18N[lang]) return;
    state.lang = lang;
    localStorage.setItem(LS_LANG, lang);
    const root = document.getElementById("html-root");
    root.lang = lang;
    root.dir = window.JADE_I18N[lang].dir;
    document.querySelectorAll(".lang-btn").forEach((b) => {
      b.classList.toggle("active", b.textContent.trim().toLowerCase() === lang);
    });
    const map = {
      "lbl-brand-sub": "brand_sub",
      "lbl-username": "username",
      "lbl-password": "password",
      "btn-login": "login_btn",
      "btn-admin-recovery": "admin_recovery",
      "lbl-force-pw-title": "force_pw_title",
      "lbl-cur-pw": "cur_pw",
      "lbl-new-pw": "new_pw",
      "btn-save-pw": "save_btn",
      "btn-logout": "logout_btn",
      "lbl-hero-title": "hero_title",
      "lbl-hero-sub": "hero_sub",
      "btn-hero-qr": "scan_qr",
      "lbl-home-acc-title": "acc_card_title",
      "lbl-home-acc-sub": "acc_card_sub",
      "btn-home-create-acc": "create_acc_btn",
      "btn-home-manage-acc": "manage_acc_btn",
      "lbl-set-acc-title": "acc_card_title",
      "btn-set-create-acc": "create_acc_btn",
      "lbl-ups-title": "ups_title",
      "lbl-ups-sub": "ups_sub",
      "lbl-gen-title": "gen_title",
      "lbl-gen-sub": "gen_sub",
      "lbl-tr-rooms-title": "tr_rooms_title",
      "lbl-synced": "synced",
      "lbl-pending-title": "pending_card_title",
      "lbl-pending-sub": "pending_card_sub",
      "btn-view-panels": "view_panels",
      "lbl-nav-home": "nav_home",
      "lbl-nav-qr": "nav_qr",
      "lbl-nav-panels": "nav_panels",
      "lbl-nav-settings": "nav_settings",
      "btn-add-panel": "add_panel",
      "btn-print-qr": "print_qr",
      "btn-back-panels": "back_lbl",
      "btn-open-qr-modal": "qr_btn_lbl",
      "btn-top-edit-panel": "edit_card_short",
      "hub-t1-title": "hub_t1_title",
      "hub-t1-sub": "hub_t1_sub",
      "hub-t2-title": "hub_t2_title",
      "hub-t2-sub": "hub_t2_sub",
      "hub-t3-title": "hub_t3_title",
      "hub-t3-sub": "hub_t3_sub",
      "hub-t4-title": "hub_t4_title",
      "hub-t4-sub": "hub_t4_sub",
      "btn-back-to-hub": "back_to_hub",
      "lbl-no-breaker-banner": "no_breaker",
      "subtab-info": "info_tab",
      "subtab-insp": "insp_6pt",
      "subtab-pm": "pm_tab",
      "subtab-fault": "fault_tab",
      "subtab-cr": "cr_tab",
      "live-earthing-warning": "warn_earthing",
      "pm-earthing-warning": "warn_earthing",
      "btn-submit-insp": "submit_btn",
      "btn-close-tr": "close_btn",
      "lbl-tr-upload": "tr_upload_lbl",
      "lbl-ue-username": "username",
      "lbl-ue-disp": "disp_name",
      "lbl-ue-role": "role_lbl",
      "opt-role-tech": "role_tech",
      "opt-role-vis": "role_vis",
      "lbl-ue-temp-pw": "temp_pw_lbl",
      "lbl-ue-perms": "perms_lbl",
      "ue-visitor-note": "vis_readonly_note",
      "lbl-ue-scope": "scope_lbl",
      "opt-sc-all": "sc_all_factory",
      "opt-sc-dept": "sc_department",
      "opt-sc-floor": "sc_floor",
      "opt-sc-hall": "sc_hall",
      "opt-sc-wh": "sc_warehouse",
      "opt-sc-panel": "sc_panel_code",
      "lbl-ue-pin": "pin_prompt",
      "btn-ue-submit": "save_btn",
      "lbl-pin-modal-title": "pin_prompt",
      "lbl-show-pw": "show_pw",
      "btn-copy-pw-only": "copy_pw_only"
    };
    Object.keys(map).forEach((id) => {
      const node = document.getElementById(id);
      if (node) node.textContent = t(map[id]);
    });
    const currentChecked = Array.from(document.querySelectorAll(".ue-perm-chk:checked")).map((c) => c.value);
    renderPermCheckboxes(currentChecked.length ? currentChecked : ["create_inspection", "report_fault"]);
    checkLiveNeutralWarning();
    renderTransformerCards();
    renderManagedUsersList();
    if (state.activePanel) populateAllPanelSections(state.activePanel);
  };

  async function apiFetch(path, opts = {}) {
    const headers = Object.assign({}, opts.headers || {});
    if (!state.token) state.token = localStorage.getItem(LS_TOKEN) || "";
    if (state.token) headers["Authorization"] = "Bearer " + state.token;
    if (opts.json !== undefined) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.json);
    }
    try {
      const resp = await fetch(path, Object.assign({ credentials: "same-origin" }, opts, { headers }));
      let data = {};
      try { data = await resp.json(); } catch (_) {}
      const isServer = Boolean(resp.headers && resp.headers.get("X-Jade-Build"));
      return { status: resp.status, ok: resp.ok, isServer, data };
    } catch (_) {
      return { status: 0, ok: false, offline: true, isServer: false, data: { offline: true } };
    }
  }

  // Custom non-blocking HTML PIN modal
  function askAdminPin() {
    return new Promise((resolve) => {
      const modal = document.getElementById("modal-pin-ask");
      const inp = document.getElementById("inp-pin-modal");
      const btnOk = document.getElementById("btn-pin-confirm");
      const btnCancel = document.getElementById("btn-pin-cancel");
      inp.value = "";
      modal.classList.remove("hidden");
      setTimeout(() => inp.focus(), 50);

      const finish = (val) => {
        modal.classList.add("hidden");
        btnOk.onclick = null;
        btnCancel.onclick = null;
        resolve(val);
      };
      btnOk.onclick = () => {
        const v = inp.value.trim();
        if (!/^[0-9]{4}$/.test(v)) { showToast("4-digit PIN required"); return; }
        finish(v);
      };
      btnCancel.onclick = () => finish(null);
    });
  }

  window.openModal = function (id) { document.getElementById(id).classList.remove("hidden"); };
  window.closeModal = function (id) { document.getElementById(id).classList.add("hidden"); };

  function showCredsBox(titleUsername, tempPw, roleName) {
    state.lastTempPw = tempPw;
    const txt = `Username: ${titleUsername}\nTemporary Password: ${tempPw}\nRole: ${roleName}`;
    document.getElementById("creds-result-text").textContent = txt;
    openModal("modal-creds-result");
  }

  window.copyCredsResult = function () {
    const pwOnly = state.lastTempPw || "";
    if (navigator.clipboard && pwOnly) navigator.clipboard.writeText(pwOnly);
    showToast("Password copied: " + pwOnly);
  };

  window.toggleForcePwVisibility = function (show) {
    const tp = show ? "text" : "password";
    document.getElementById("inp-force-cur-pw").type = tp;
    document.getElementById("inp-force-new-pw").type = tp;
  };

  // USER ACCOUNT CREATION & EDITING MODAL
  window.toggleUserEditorRoleFields = function () {
    const role = document.getElementById("ue-role").value;
    const isTech = role === "technician";
    document.getElementById("ue-perms-box").classList.toggle("hidden", !isTech);
    document.getElementById("ue-visitor-note").classList.toggle("hidden", isTech);
  };

  window.toggleScopeValueInput = function () {
    const st = document.getElementById("ue-scope-type").value;
    const inp = document.getElementById("ue-scope-val");
    inp.classList.toggle("hidden", st === "all_factory");
    inp.required = st !== "all_factory";
  };

  window.openCreateUserModal = function () {
    document.getElementById("ue-edit-id").value = "";
    document.getElementById("ue-modal-title").textContent = t("create_acc_btn");
    document.getElementById("ue-create-only-fields").classList.remove("hidden");
    document.getElementById("ue-username").value = "";
    document.getElementById("ue-username").required = true;
    document.getElementById("ue-disp").value = "";
    document.getElementById("ue-role").value = "technician";
    document.getElementById("ue-temp-pw").value = "";
    document.getElementById("ue-scope-type").value = "all_factory";
    document.getElementById("ue-scope-val").value = "";
    document.getElementById("ue-admin-pin").value = "";
    renderPermCheckboxes(["create_inspection", "edit_inspection", "report_fault", "add_note"]);
    toggleUserEditorRoleFields();
    toggleScopeValueInput();
    openModal("modal-user-editor");
  };

  window.openEditUserModal = function (userId) {
    const u = state.managedUsers.find((x) => x.id === userId);
    if (!u) return;
    document.getElementById("ue-edit-id").value = u.id;
    document.getElementById("ue-modal-title").textContent = t("edit_access_btn") + " (@" + u.username + ")";
    document.getElementById("ue-create-only-fields").classList.add("hidden");
    document.getElementById("ue-username").required = false;
    document.getElementById("ue-disp").value = u.display_name || "";
    document.getElementById("ue-role").value = u.role;
    renderPermCheckboxes(u.permissions || []);
    const firstScope = (u.scopes && u.scopes[0]) || { scope_type: "all_factory", scope_value: "*" };
    document.getElementById("ue-scope-type").value = firstScope.scope_type;
    document.getElementById("ue-scope-val").value = firstScope.scope_type === "all_factory" ? "" : firstScope.scope_value;
    document.getElementById("ue-admin-pin").value = "";
    toggleUserEditorRoleFields();
    toggleScopeValueInput();
    openModal("modal-user-editor");
  };

  window.submitUserEditorForm = async function (e) {
    e.preventDefault();
    const editId = document.getElementById("ue-edit-id").value.trim();
    const pin = document.getElementById("ue-admin-pin").value.trim();
    if (!/^[0-9]{4}$/.test(pin)) { showToast("4-digit Admin PIN required"); return; }

    const stype = document.getElementById("ue-scope-type").value;
    const sval = stype === "all_factory" ? "*" : document.getElementById("ue-scope-val").value.trim();
    const scopes = [{ scope_type: stype, scope_value: sval }];
    const perms = Array.from(document.querySelectorAll(".ue-perm-chk:checked")).map((c) => c.value);
    const display_name = document.getElementById("ue-disp").value.trim();

    if (!editId) {
      const username = document.getElementById("ue-username").value.trim();
      const role = document.getElementById("ue-role").value;
      const temp_password = document.getElementById("ue-temp-pw").value.trim();
      const res = await apiFetch("/api/admin/users", {
        method: "POST",
        json: {
          username,
          display_name,
          role,
          temp_password: temp_password || undefined,
          permissions: role === "technician" ? perms : [],
          scopes,
          admin_pin: pin
        }
      });
      if (!res.ok) { showToast(res.data.error || "Failed to create account"); return; }
      closeModal("modal-user-editor");
      showCredsBox(res.data.username, res.data.temporary_password, res.data.role);
      await refreshAdminData();
    } else {
      const res = await apiFetch(`/api/admin/users/${editId}`, {
        method: "PATCH",
        json: {
          action: "update_access",
          display_name,
          permissions: perms,
          scopes,
          admin_pin: pin
        }
      });
      if (!res.ok) { showToast(res.data.error || "Update failed"); return; }
      closeModal("modal-user-editor");
      showToast("Account updated");
      await refreshAdminData();
    }
  };

  function renderManagedUsersList() {
    const box = document.getElementById("admin-users-list");
    if (!box) return;
    const users = state.managedUsers.filter((u) => u.role !== "admin" && u.status !== "deleted");
    if (!users.length) {
      box.innerHTML = `<p style="font-size:12.5px; color:var(--jade-muted); text-align:center; padding:8px;">0 Technician / Visitor accounts yet</p>`;
      return;
    }
    box.innerHTML = users.map((u) => {
      const scText = (u.scopes || []).map((s) => s.scope_type === "all_factory" ? t("sc_all_factory") : `${s.scope_type}:${s.scope_value}`).join(", ") || "-";
      const pmText = u.role === "visitor" ? "Read-Only" : ((u.permissions || []).map((p) => t("perm_" + p)).join(" | ") || "-");
      const statusCls = u.status === "active" ? "pill-safe" : "pill-critical";
      return `
        <div style="border:1px solid var(--jade-border); border-radius:14px; padding:12px; margin-bottom:10px; background:#fff;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <div>
              <strong style="font-size:14px; color:var(--jade-blue);">${u.display_name}</strong>
              <span style="font-size:12px; color:var(--jade-muted);"> (@${u.username})</span>
            </div>
            <div style="display:flex; gap:5px;">
              <span class="pill pill-normal">${u.role.toUpperCase()}</span>
              <span class="pill ${statusCls}">${u.status.toUpperCase()}</span>
            </div>
          </div>
          <div style="font-size:11.5px; color:var(--jade-muted); margin:6px 0;">
            <div><strong>Scope:</strong> ${scText}</div>
            <div><strong>Perms:</strong> ${pmText}</div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">
            <button type="button" class="btn btn-outline" style="padding:5px 9px; font-size:11.5px;" onclick="openEditUserModal('${u.id}')">${t("edit_access_btn")}</button>
            <button type="button" class="btn btn-outline" style="padding:5px 9px; font-size:11.5px;" onclick="adminResetUserPw('${u.id}', '${u.username}')">${t("reset_pw_btn")}</button>
            <button type="button" class="btn btn-orange" style="padding:5px 9px; font-size:11.5px;" onclick="adminUserAction('${u.id}', '${u.status === "active" ? "suspend" : "reactivate"}')">${u.status === "active" ? t("suspend_btn") : t("activate_btn")}</button>
            <button type="button" class="btn btn-red" style="padding:5px 9px; font-size:11.5px;" onclick="adminUserAction('${u.id}', 'soft_delete')">${t("soft_del_btn")}</button>
          </div>
        </div>`;
    }).join("");
  }

  window.adminResetUserPw = async function (uid, uname) {
    const pin = await askAdminPin();
    if (!pin) return;
    const res = await apiFetch("/api/admin/users/reset-password", { method: "POST", json: { user_id: uid, admin_pin: pin } });
    if (!res.ok) { showToast(res.data.error || res.data.reason || "Failed"); return; }
    showCredsBox(uname, res.data.temporary_password, "Password Reset");
  };

  // AUTH & SESSION
  window.handleLogin = async function (e) {
    e.preventDefault();
    const username = document.getElementById("inp-username").value.trim();
    const password = document.getElementById("inp-password").value;
    const res = await apiFetch("/api/auth/login", { method: "POST", json: { username, password } });
    if (!res.ok || !res.data.authenticated) {
      showToast(res.data.error || "Login failed");
      return;
    }
    state.token = res.data.session_token;
    state.activePanel = null;
    window.__JADE_ACTIVE_PANEL__ = null;
    localStorage.setItem(LS_TOKEN, state.token);
    try { window.dispatchEvent(new CustomEvent("jade:session-changed", { detail: { token: state.token } })); } catch (_) {}
    if (res.data.server_time_utc) localStorage.setItem(LS_SYNC, res.data.server_time_utc);
    document.getElementById("inp-password").value = "";
    if (res.data.must_change_password) {
      document.getElementById("view-login").classList.add("hidden");
      document.getElementById("view-force-pw").classList.remove("hidden");
      return;
    }
    await bootstrapSession();
  };

  window.handleForcePasswordChange = async function (e) {
    e.preventDefault();
    const current_password = document.getElementById("inp-force-cur-pw").value.trim();
    const new_password = document.getElementById("inp-force-new-pw").value.trim();
    if (new_password.length < 8) {
      showToast(t("err_weak_pw"));
      return;
    }
    const res = await apiFetch("/api/auth/password/change", { method: "POST", json: { current_password, new_password } });
    if (!res.ok) {
      const rsn = res.data.reason || res.data.error || "";
      if (rsn.includes("current")) showToast(t("err_cur_pw"));
      else if (rsn.includes("same") || rsn.includes("unchanged") || rsn.includes("differ")) showToast(t("err_same_pw"));
      else if (rsn.includes("weak") || rsn.includes("short") || rsn.includes("length")) showToast(t("err_weak_pw"));
      else showToast(rsn || "Password update failed");
      return;
    }
    showToast("OK - Sign in with your new password");
    handleLogout();
  };

  window.handleLogout = async function () {
    stopQrCamera();
    if (state.token) {
      try { await apiFetch("/api/auth/logout", { method: "POST" }); } catch (_) {}
    }
    state.token = "";
    state.me = null;
    state.activePanel = null;
    window.__JADE_ACTIVE_PANEL__ = null;
    localStorage.removeItem(LS_TOKEN);
    try { localStorage.removeItem("jade_cached_me_v128"); } catch (_) {}
    /* JADE_V69_LOGOUT_PURGE */
    localStorage.removeItem(LS_PANELS);
    localStorage.removeItem(LS_SYNC);
    state.panels = [];
    state.transformers = [];
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      try { navigator.serviceWorker.controller.postMessage("PURGE_AUTH_CACHE"); } catch (_) {}
    }
    try {
      const detView = document.getElementById("view-panel-detail");
      if (detView) detView.classList.add("hidden");
      ["panel-feeding-box", "panel-specs-box", "panel-breakers-box", "panel-maint-overview-box"].forEach((bid) => {
        const bx = document.getElementById(bid);
        if (bx) bx.innerHTML = "";
      });
      window.dispatchEvent(new CustomEvent("jade:session-changed", { detail: { token: "" } }));
    } catch (_) {}
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("view-force-pw").classList.add("hidden");
    document.getElementById("view-login").classList.remove("hidden");
  };

  function _applyActorShellV128(meData) {
    if (!meData) return;
    state.me = meData;
    document.getElementById("view-login").classList.add("hidden");
    document.getElementById("view-force-pw").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    document.getElementById("hdr-user-badge").textContent = (state.me.display_name || state.me.username || "") + " (" + String(state.me.role || "").toUpperCase() + ")";
    const isAdmin = state.me.role === "admin";
    const canAdd = isAdmin || ((state.me.permissions || []).includes("create_panel") || (state.me.permissions || []).includes("add_panel"));
    document.getElementById("btn-add-panel").classList.toggle("hidden", !canAdd);
    document.getElementById("admin-workspace").classList.toggle("hidden", !isAdmin);
    document.getElementById("home-admin-accounts-card").classList.toggle("hidden", !isAdmin);
  }
  window.addEventListener("jade:me-updated-v128", function (ev) {
    if (ev && ev.detail && ev.detail.me) _applyActorShellV128(ev.detail.me);
  });

  async function bootstrapSession() {
    if (!state.token) state.token = localStorage.getItem(LS_TOKEN) || "";
    if (!state.token) return;
    if (state.me) {
      _applyActorShellV128(state.me);
      try { renderTransformerCards(); } catch (_) {}
      try { if (typeof renderPanelsList === "function") renderPanelsList(); } catch (_) {}
    }
    try {
      const meRes = await apiFetch("/api/auth/me");
      if (!meRes.ok) {
        if (meRes.status === 401 && meRes.isServer && meRes.data && meRes.data.auth_revoked === true) {
          handleLogout();
          return;
        }
        updateOfflineBadge();
        return;
      }
      if (meRes.data && meRes.data.must_change_password) {
        document.getElementById("view-login").classList.add("hidden");
        document.getElementById("view-force-pw").classList.remove("hidden");
        return;
      }
      try { localStorage.setItem("jade_cached_me_v128", JSON.stringify(meRes.data)); } catch (_) {}
      if (meRes.data.server_time_utc) localStorage.setItem(LS_SYNC, meRes.data.server_time_utc);
      _applyActorShellV128(meRes.data);
      await refreshOperationalData();
      updateOfflineBadge();
    } catch (_) {
      updateOfflineBadge();
    }
  }

  function updateOfflineBadge() {
    const pill = document.getElementById("hdr-offline-pill");
    const qInfo = document.getElementById("offline-queue-info");
    if (window.JadeOfflineQueue && typeof window.JadeOfflineQueue.getAllPending === "function") {
      window.JadeOfflineQueue.getAllPending().then(function (items) {
        if (qInfo) qInfo.textContent = "Offline Queue: " + (items ? items.length : 0);
      }).catch(function () {});
    }
    if (!pill) return;
    const lg = (localStorage.getItem(LS_LANG) || "ar").toLowerCase();
    if (navigator.onLine) {
      pill.textContent = lg === "ar" ? "متصل ومزامن" : (lg === "tr" ? "Çevrimiçi" : "Online Sync");
      pill.className = "pill pill-online";
    } else {
      pill.textContent = lg === "ar" ? "أوفلاين مستمر" : (lg === "tr" ? "Çevrimdışı" : "Offline Ready");
      pill.className = "pill pill-online";
    }
  }

  window.jadeForceOperationalRefreshV69 = async function () {
    await refreshOperationalData();
    try {
      const detView = document.getElementById("view-panel-detail");
      if (detView && !detView.classList.contains("hidden") && state.activePanel && state.activePanel.panel_code && typeof openPanelDetail === "function") {
        await openPanelDetail(state.activePanel.panel_code);
      }
    } catch (_) {}
  };
  async function refreshOperationalData() {
    const [pRes, trRes] = await Promise.all([apiFetch("/api/panels"), apiFetch("/api/transformers")]);
    if (pRes.ok) {
      const _prevByCode = {};
      (state.panels || []).forEach(function (ep) { if (ep && ep.panel_code) _prevByCode[ep.panel_code] = ep; });
      state.panels = (pRes.data.panels || []).map(function (np) {
        return (np && np.panel_code && _prevByCode[np.panel_code]) ? Object.assign({}, _prevByCode[np.panel_code], np) : np;
      });
      try { localStorage.setItem(LS_PANELS, JSON.stringify(state.panels)); } catch (_) {}
    }
    if (trRes.ok) {
      state.transformers = trRes.data.transformers || [];
      try { localStorage.setItem("jade_cached_tr_v128", JSON.stringify(state.transformers)); } catch (_) {}
    }
    renderTransformerCards();
    renderPanelsDirectory();
    renderQrQuickButtons();
    updateOfflineBadge();

    if (state.me && state.me.role === "admin") {
      await refreshAdminData();
    }
  }

  // TRANSFORMER ROOMS (1..6)
  function renderTransformerCards() {
    const grid = document.getElementById("tr-cards-grid");
    if (!grid) return;
    const rooms = state.transformers.length ? state.transformers : [1, 2, 3, 4, 5, 6].map((n) => ({ room_number: n, has_custom_image: false }));
    grid.innerHTML = rooms.map((r) => {
      const n = r.room_number;
      const roomTitle = state.lang === "ar" ? (r.title_ar || (t("tr_room_prefix") + " " + n)) : (state.lang === "tr" ? (r.title_tr || ("Trafo " + n)) : (r.title_en || ("TR-" + n)));
      return `<div class="tr-card" onclick="openTransformerRoomModal(${n})">
        <div class="icon-box" style="width:40px;height:40px;font-size:18px;margin-bottom:4px;">&#128268;</div>
        <div class="tr-title">${roomTitle}</div>
        <span class="tr-badge">${t("tr_view_img")}</span>
      </div>`;
    }).join("");
  }

  function renderTrTreeNodes(nodes) {
    if (!nodes || !nodes.length) return `<p style="font-size:12px;color:var(--jade-muted);">0 panels</p>`;
    return nodes.map((nd) => `
      <div class="tree-branch">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;background:#F8FAFC;border:1px solid var(--jade-border);border-radius:10px;margin-bottom:5px;cursor:pointer;" onclick="closeModal('modal-tr-image');openPanelDetail('${nd.panel_code}')">
          <div>
            <strong style="color:var(--jade-blue);font-size:12.5px;">${nd.panel_code}</strong> - <span style="font-size:12.5px;font-weight:700;">${nd.name}</span>
            <div style="font-size:11px;color:var(--jade-muted);">${nd.feeder_breaker_info ? nd.feeder_breaker_info + " -> " : ""}${nd.main_breaker_rating}</div>
          </div>
          <span class="pill pill-normal">${t("open_panel_lbl")} &rarr;</span>
        </div>
        ${nd.children && nd.children.length ? renderTrTreeNodes(nd.children) : ""}
      </div>`).join("");
  }

  window.openTransformerRoomModal = async function (roomNum) {
    state.activeTrRoom = roomNum;
    state.trZoom = 1.0;
    const trObj = state.transformers.find((x) => x.room_number === roomNum) || {};
    const titleTxt = state.lang === "ar" ? (trObj.title_ar || (t("tr_room_prefix") + " " + roomNum)) : (state.lang === "tr" ? trObj.title_tr : trObj.title_en);
    document.getElementById("tr-modal-title").textContent = titleTxt || (t("tr_room_prefix") + " " + roomNum);
    const img = document.getElementById("tr-modal-img");
    img.style.transform = "scale(1)";
    img.src = `/api/transformers/${roomNum}/image?token=${encodeURIComponent(state.token)}&t=${Date.now()}`;
    const isAdm = state.me && state.me.role === "admin";
    document.getElementById("tr-admin-upload-box").classList.toggle("hidden", !isAdm);
    openModal("modal-tr-image");

    const treeBox = document.getElementById("tr-network-tree-box");
    treeBox.innerHTML = `<strong style="font-size:13px;color:var(--jade-blue);">${t("tr_tree_title")}</strong>`;
    const netRes = await apiFetch(`/api/transformers/${roomNum}/network`);
    if (netRes.ok) {
      treeBox.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="font-size:13px;color:var(--jade-blue);">${t("tr_tree_title")} (${netRes.data.total_panels})</strong>
        </div>` + renderTrTreeNodes(netRes.data.roots || []);
    }
  };

  window.zoomTrImage = function (delta) {
    state.trZoom = Math.min(4.0, Math.max(0.5, state.trZoom + delta));
    document.getElementById("tr-modal-img").style.transform = `scale(${state.trZoom})`;
  };
  window.resetTrZoom = function () {
    state.trZoom = 1.0;
    document.getElementById("tr-modal-img").style.transform = "scale(1)";
  };

  async function prepareImageFile(file) {
    if (!file || !file.type || !file.type.startsWith("image/") || file.size <= 200 * 1024) return file;
    return new Promise((resolve) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((blob) => {
          if (!blob) return resolve(file);
          const baseName = (file.name || "photo").replace(/\.[^.]+$/, "");
          resolve(new File([blob], baseName + ".webp", { type: "image/webp" }));
        }, "image/webp", 0.78);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  }

  window.uploadTransformerRoomImage = async function () {
    const inp = document.getElementById("inp-tr-image-file");
    if (!inp.files || !inp.files[0]) { showToast("Select an image file first"); return; }
    const pin = await askAdminPin();
    if (!pin) return;
    const prepared = await prepareImageFile(inp.files[0]);
    const fd = new FormData();
    fd.append("file", prepared);
    const res = await apiFetch(`/api/admin/transformers/${state.activeTrRoom}/image`, {
      method: "POST",
      headers: { "X-Admin-Pin": pin },
      body: fd
    });
    if (!res.ok) { showToast(res.data.error || "Upload failed"); return; }
    inp.value = "";
    document.getElementById("tr-modal-img").src = `/api/transformers/${state.activeTrRoom}/image?token=${encodeURIComponent(state.token)}&t=${Date.now()}`;
    showToast("Transformer Room " + state.activeTrRoom + " image updated");
    await refreshOperationalData();
  };

  async function uploadOptionalPhoto(fileInputId, category, entityType, entityId) {
    const el = document.getElementById(fileInputId);
    if (!el || !el.files || !el.files[0]) return null;
    const prepared = await prepareImageFile(el.files[0]);
    const fd = new FormData();
    fd.append("file", prepared);
    fd.append("category", category);
    fd.append("entity_type", entityType);
    fd.append("entity_id", entityId);
    const res = await apiFetch("/api/media/upload", { method: "POST", body: fd });
    if (res.ok && res.data.id) { el.value = ""; return res.data.id; }
    return null;
  }

  // NAVIGATION & PANELS
  window.switchTab = function (tab) {
    stopQrCamera();
    document.getElementById("view-panel-detail").classList.add("hidden");
    ["home", "qr", "panels", "settings"].forEach((k) => {
      document.getElementById("tab-" + k).classList.toggle("hidden", k !== tab);
      document.getElementById("nav-btn-" + k).classList.toggle("active", k === tab);
    });
  };

  window.openFilteredPanels = function (ptype) {
    state.panelFilter = ptype;
    switchTab("panels");
    document.querySelectorAll("#type-filter-bar .subtab").forEach((b) => {
      b.classList.toggle("active", b.textContent.toLowerCase().includes(ptype.slice(0, 3)));
    });
    renderPanelsDirectory();
  };

  window.setPanelTypeFilter = function (ptype, btn) {
    state.panelFilter = ptype;
    document.querySelectorAll("#type-filter-bar .subtab").forEach((b) => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    renderPanelsDirectory();
  };

  window.handlePendingBannerClick = function () {
    if (state.me && state.me.role === "admin") switchTab("settings");
    else switchTab("panels");
  };

  window.renderPanelsDirectory = function () {
    const q = (document.getElementById("inp-panel-search").value || "").trim().toLowerCase();
    const list = document.getElementById("panels-directory-list");
    const typeRank = { main: 1, sub: 2, distribution: 3, ups: 4, generator: 5 };
    const sortedPanels = state.panels.slice().sort((a, b) => {
      const ta = a.transformer_number || 99;
      const tb = b.transformer_number || 99;
      if (ta !== tb) return ta - tb;
      const ra = typeRank[a.panel_type] || 9;
      const rb = typeRank[b.panel_type] || 9;
      if (ra !== rb) return ra - rb;
      return a.panel_code.localeCompare(b.panel_code);
    });
    const filtered = sortedPanels.filter((p) => {
      if (state.trNetworkFilter !== "all") {
        if (state.trNetworkFilter === "standalone" && p.transformer_number !== null) return false;
        if (state.trNetworkFilter !== "standalone" && String(p.transformer_number) !== state.trNetworkFilter) return false;
      }
      if (state.panelFilter !== "all" && p.panel_type !== state.panelFilter) return false;
      if (!q) return true;
      return (p.panel_code + " " + p.name + " " + p.department + " " + p.hall + " " + (p.fed_from_panel_code || "")).toLowerCase().includes(q);
    });
    if (!filtered.length) {
      list.innerHTML = `<div class="card" style="text-align:center;color:var(--jade-muted);">No matching panels in scope</div>`;
      return;
    }
    list.innerHTML = filtered.map((p) => `
      <div class="panel-item" onclick="openPanelDetail('${p.panel_code}')">
        <div>
          <strong style="color:var(--jade-blue);">${p.panel_code}</strong>
          <div style="font-size:13.5px;font-weight:700;">${p.name}</div>
          <div style="font-size:11.5px;color:var(--jade-muted);">${p.transformer_number ? "TR-" + p.transformer_number + " | " : ""}${p.fed_from_panel_code ? t("fed_via_lbl") + ": " + p.fed_from_panel_code + " (" + (p.feeder_breaker_info || "-") + ") | " : "ROOT | "}${p.main_breaker_rating}</div>
        </div>
        <span class="pill pill-normal">${p.panel_type.toUpperCase()}</span>
      </div>
    `).join("");
  };

  function renderQrQuickButtons() {
    const box = document.getElementById("qr-quick-list");
    if (!box) return;
    box.innerHTML = state.panels.slice(0, 8).map((p) =>
      `<button type="button" class="btn btn-outline" style="font-size:11.5px;padding:5px 10px;" onclick="openPanelDetail('${p.panel_code}')">${p.panel_code}</button>`
    ).join("");
  }

  window.startQrCamera = async function () {
    const video = document.getElementById("qr-video");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Camera API unavailable on this browser; use code input below");
      return;
    }
    try {
      state.qrStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      video.srcObject = state.qrStream;
      video.classList.remove("hidden");
      await video.play();
      const det = ("BarcodeDetector" in window) ? new BarcodeDetector({ formats: ["qr_code"] }) : null;
      const vCanvas = document.createElement("canvas");
      const vCtx = vCanvas.getContext("2d", { willReadFrequently: true });
      let lastFrameCheck = 0;

      const loop = async (now) => {
        if (!state.qrStream) return;
        if (!now || now - lastFrameCheck > 180) {
          lastFrameCheck = now || performance.now();
          try {
            let foundVal = "";
            if (det) {
              try {
                const codes = await det.detect(video);
                if (codes && codes.length && codes[0].rawValue) foundVal = codes[0].rawValue;
              } catch (_) {}
            }
            if (!foundVal && typeof window.jsQR === "function" && video.videoWidth > 0) {
              const vw = video.videoWidth, vh = video.videoHeight;
              const scale = Math.min(1, 720 / Math.max(vw, vh));
              vCanvas.width = Math.max(1, Math.round(vw * scale));
              vCanvas.height = Math.max(1, Math.round(vh * scale));
              vCtx.drawImage(video, 0, 0, vCanvas.width, vCanvas.height);
              const imgData = vCtx.getImageData(0, 0, vCanvas.width, vCanvas.height);
              const qrRes = window.jsQR(imgData.data, vCanvas.width, vCanvas.height, { inversionAttempts: "attemptBoth" });
              if (qrRes && qrRes.data) foundVal = qrRes.data;
            }
            if (foundVal) {
              document.getElementById("inp-qr-lookup").value = foundVal.trim();
              stopQrCamera();
              await lookupPanelByQrInput();
              return;
            }
          } catch (_) {}
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    } catch (_) {
      showToast("Camera permission denied");
    }
  };

  window.stopQrCamera = function () {
    if (state.qrStream) {
      state.qrStream.getTracks().forEach((t) => t.stop());
      state.qrStream = null;
    }
    const v = document.getElementById("qr-video");
    if (v) v.classList.add("hidden");
  };

  async function decodeQrFromImageSource(file) {
    const loadImg = () => new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });

    const img = await loadImg();
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH) return "";

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const det = ("BarcodeDetector" in window) ? new BarcodeDetector({ formats: ["qr_code"] }) : null;

    // Try multiple target resolutions + center crop for high-res phone photos
    const maxDims = [1400, 960, 640, 1800];
    for (const maxD of maxDims) {
      const scale = Math.min(1, maxD / Math.max(origW, origH));
      const w = Math.max(1, Math.round(origW * scale));
      const h = Math.max(1, Math.round(origH * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);

      if (det) {
        try {
          const codes = await det.detect(canvas);
          if (codes && codes.length && codes[0].rawValue) return codes[0].rawValue.trim();
        } catch (_) {}
      }

      if (typeof window.jsQR === "function") {
        const imgData = ctx.getImageData(0, 0, w, h);
        const res = window.jsQR(imgData.data, w, h, { inversionAttempts: "attemptBoth" });
        if (res && res.data) return res.data.trim();

        // High-contrast threshold pass for faded or glare-heavy industrial labels
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const bw = lum > 132 ? 255 : 0;
          d[i] = d[i + 1] = d[i + 2] = bw;
        }
        const resBw = window.jsQR(d, w, h, { inversionAttempts: "attemptBoth" });
        if (resBw && resBw.data) return resBw.data.trim();
      }
    }

    // Center crop pass (if QR sticker occupies middle of a wide cabinet photo)
    if (typeof window.jsQR === "function") {
      const cw = Math.round(origW * 0.65), ch = Math.round(origH * 0.65);
      const sx = Math.round((origW - cw) / 2), sy = Math.round((origH - ch) / 2);
      const scale = Math.min(1, 900 / Math.max(cw, ch));
      canvas.width = Math.max(1, Math.round(cw * scale));
      canvas.height = Math.max(1, Math.round(ch * scale));
      ctx.drawImage(img, sx, sy, cw, ch, 0, 0, canvas.width, canvas.height);
      const cData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const cRes = window.jsQR(cData.data, canvas.width, canvas.height, { inversionAttempts: "attemptBoth" });
      if (cRes && cRes.data) return cRes.data.trim();
    }

    return "";
  }

  window.scanQrFromImageFile = async function (inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file) return;
    try {
      const decoded = await decodeQrFromImageSource(file);
      if (decoded) {
        document.getElementById("inp-qr-lookup").value = decoded;
        await window.lookupPanelByQrInput();
        inputEl.value = "";
        return;
      }
      showToast("تعذر العثور على كود QR واضح في الصورة — قرّب الكاميرا للملصق أو اكتب كود اللوحة مباشرة");
    } catch (err) {
      showToast("تعذر قراءة ملف الصورة");
    }
    inputEl.value = "";
  };

  // دعم الفتح المباشر عبر رابط ?qr=PANEL_CODE بعد تسجيل الدخول
  setTimeout(function () {
    try {
      const params = new URLSearchParams(window.location.search || "");
      const qrParam = (params.get("qr") || params.get("panel") || "").trim();
      if (qrParam && state && state.token) {
        const inp = document.getElementById("inp-qr-lookup");
        if (inp) {
          inp.value = qrParam;
          window.lookupPanelByQrInput();
        }
      }
    } catch (_) {}
  }, 900);

  window.lookupPanelByQrInput = async function () {
    const raw = document.getElementById("inp-qr-lookup").value.trim();
    if (!raw) return;
    const cleanCode = raw.replace(/^JADE-QR:/i, "").trim().toLowerCase();
    const findLocal = () => (state.panels || []).find((p) => p && (
      String(p.qr_code_value || "").trim().toLowerCase() === raw.toLowerCase() ||
      String(p.panel_code || "").trim().toLowerCase() === cleanCode ||
      String(p.qr_serial_code || "").trim().toLowerCase() === raw.toLowerCase()
    ));
    if (!navigator.onLine) {
      const loc = findLocal();
      if (loc && loc.panel_code) { await openPanelDetail(loc.panel_code); return; }
    }
    const url = raw.startsWith("JADE-QR:") ? `/api/panels/scan/${encodeURIComponent(raw)}` : `/api/panels/${encodeURIComponent(raw)}`;
    const res = await apiFetch(url);
    if (res.ok && res.data && res.data.panel_code) {
      await openPanelDetail(res.data.panel_code);
      return;
    }
    const fallbackLoc = findLocal();
    if (fallbackLoc && fallbackLoc.panel_code) {
      await openPanelDetail(fallbackLoc.panel_code);
      return;
    }
    showToast((res.data && res.data.error) || "Panel not found or outside scope");
  };

  function normalizePanelJsonFieldsV66(panel) {
    if (!panel || typeof panel !== "object") return panel;
    ["stage_photos", "earthing_pit_data"].forEach((k) => {
      if (typeof panel[k] === "string") {
        try { panel[k] = JSON.parse(panel[k]); } catch (_) { panel[k] = {}; }
      }
      if (!panel[k] || typeof panel[k] !== "object") panel[k] = {};
    });
    ["outgoing_breakers", "feeder_photo_table"].forEach((k) => {
      if (typeof panel[k] === "string") {
        try { panel[k] = JSON.parse(panel[k]); } catch (_) { panel[k] = []; }
      }
      if (!Array.isArray(panel[k])) panel[k] = [];
    });
    ["warehouse", "fed_from_panel_code", "feeder_breaker_info", "cable_and_description", "sub_breakers_summary"].forEach((k) => {
      if (panel[k] != null && ["none", "null", "undefined"].includes(String(panel[k]).trim().toLowerCase())) {
        panel[k] = null;
      }
    });
    return panel;
  }

  window.openPanelDetail = async function (panelCode) {
    const res = await apiFetch(`/api/panels/${encodeURIComponent(panelCode)}`);
    let rawPanel = (res.ok && res.data && res.data.panel_code) ? res.data : null;
    if (!rawPanel && typeof window.jadeGetVaultPanelV128 === "function") {
      try { rawPanel = await window.jadeGetVaultPanelV128(panelCode); } catch (_) {}
    }
    if (!rawPanel) {
      rawPanel = (state.panels || []).find((x) => x && x.panel_code === panelCode);
    }
    if (res.ok && rawPanel && typeof window.jadeGetVaultPanelV128 === "function") {
      try { localStorage.setItem(LS_PANELS, JSON.stringify(state.panels)); } catch (_) {}
    }
    const panel = normalizePanelJsonFieldsV66(rawPanel);
    if (!panel) { showToast("Panel not accessible"); return; }
    state.activePanel = panel;
    window.__JADE_ACTIVE_PANEL__ = panel;
    if (Array.isArray(state.panels)) {
      const pidx = state.panels.findIndex((x) => x && x.panel_code === panel.panel_code);
      if (pidx >= 0) state.panels[pidx] = panel;
    }
    ["home", "qr", "panels", "settings"].forEach((k) => {
      const tEl = document.getElementById("tab-" + k);
      if (tEl) tEl.classList.add("hidden");
    });
    document.getElementById("view-panel-detail").classList.remove("hidden");
    document.getElementById("panel-hub-view").classList.remove("hidden");
    document.getElementById("panel-section-wrapper").classList.add("hidden");
    window.scrollTo(0, 0);

    const canEdit = state.me && (state.me.role === "admin" || ((state.me.permissions || []).includes("create_panel") || (state.me.permissions || []).includes("add_panel")));
    const topEdit = document.getElementById("btn-top-edit-panel");
    if (topEdit) topEdit.classList.toggle("hidden", !canEdit);

    const qmCode = document.getElementById("qr-modal-code");
    if (qmCode) qmCode.textContent = panel.panel_code;
    const detQrImg = document.getElementById("det-qr-img");
    if (detQrImg) {
      detQrImg.src = `/api/panels/${encodeURIComponent(panel.panel_code)}/qr.png?token=${encodeURIComponent(state.token)}`;
    }

    populateAllPanelSections(panel);
    if (typeof window.__JW_REFRESH_4CARDS__ === "function") {
      try { window.__JW_REFRESH_4CARDS__(); } catch (_) {}
    }

    const crSel = document.getElementById("cr-record-id");
    if (crSel) {
      const approvedList = (panel.recent_inspections || []).filter((r) => r.approval_status === "approved");
      crSel.innerHTML = approvedList.map((r) => `<option value="${r.id}">${r.id.slice(0, 8)} (${r.breaker_temp_c || "-"} C)</option>`).join("");
    }
  };

  window.backToPanelHub = function () {
    document.getElementById("panel-section-wrapper").classList.add("hidden");
    document.getElementById("panel-hub-view").classList.remove("hidden");
    window.scrollTo(0, 0);
  };

  window.openPanelHubSection = function (secKey) {
    const isVisitor = (state.me && state.me.role === "visitor") || (window.JADE_RBAC && window.JADE_RBAC.isVisitor && window.JADE_RBAC.isVisitor());
    if (isVisitor && secKey !== "specs") {
      showToast("🔒 حساب الزائر مخصص لعرض البيانات الفنية للوحة فقط");
      secKey = "specs";
    }
    document.getElementById("panel-hub-view").classList.add("hidden");
    document.getElementById("panel-section-wrapper").classList.remove("hidden");
    ["specs", "feeding", "breakers", "maint"].forEach((k) => {
      const el = document.getElementById("hub-sec-" + k);
      if (el) el.classList.toggle("hidden", k !== secKey);
    });
    const inspForm = document.getElementById("subview-insp");
    if (inspForm) inspForm.classList.toggle("hidden", isVisitor || secKey !== "specs");
    const maintTabs = document.getElementById("maint-action-tabs");
    if (maintTabs) maintTabs.classList.toggle("hidden", isVisitor);
    if (secKey === "maint") {
      ["pm", "fault", "cr"].forEach((f) => {
        const sf = document.getElementById("subview-" + f);
        if (sf) sf.classList.add("hidden");
      });
      if (!isVisitor) showMaintForm("pm", document.getElementById("subtab-pm"));
    }
    if (typeof window.__JW_REFRESH_4CARDS__ === "function") {
      try { window.__JW_REFRESH_4CARDS__(); } catch (_) {}
    }
    const activeSecEl = document.getElementById("hub-sec-" + secKey);
    if (activeSecEl && typeof window.__JW_HYDRATE_IMGS__ === "function") {
      try { window.__JW_HYDRATE_IMGS__(activeSecEl); } catch (_) {}
    }
    if (secKey === "feeding" && typeof window.jadeRefreshCard2TreeBannerV65 === "function") {
      setTimeout(() => { try { window.jadeRefreshCard2TreeBannerV65(); } catch (_) {} }, 25);
    }
    window.scrollTo(0, 0);
  };

  window.showMaintForm = function (key, btn) {
    document.querySelectorAll("#maint-action-tabs .subtab").forEach((b) => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    ["pm", "fault", "cr"].forEach((k) => {
      const el = document.getElementById("subview-" + k);
      if (el) el.classList.toggle("hidden", k !== key);
    });
  };

  window.closePanelDetail = function () { switchTab("panels"); };

  window.printPanelQrLabel = function () {
    if (!state.activePanel) return;
    window.open(`/api/panels/${encodeURIComponent(state.activePanel.panel_code)}/qr.png?token=${encodeURIComponent(state.token)}`, "_blank");
  };

  window.setTrNetworkFilter = function (trVal, btn) {
    state.trNetworkFilter = trVal;
    document.querySelectorAll("#tr-network-filter-bar .subtab").forEach((b) => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    renderPanelsDirectory();
  };

  window.uploadDirectPanelPhoto = async function () {
    if (!state.activePanel) return;
    const mid = await uploadOptionalPhoto("inp-direct-panel-photo", "panel_stage_1", "panel", state.activePanel.panel_code);
    if (!mid) { showToast("Select a photo first"); return; }
    showToast("Photo uploaded");
    await openPanelDetail(state.activePanel.panel_code);
    openPanelHubSection("maint");
  };

  function populateAllPanelSections(panel) {
    const headingEl = document.getElementById("hub-panel-heading");
    const safeName = (panel.name || panel.panel_code || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeCode = (panel.panel_code || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    if (headingEl) {
      headingEl.style.setProperty("display", "block", "important");
      headingEl.innerHTML = `${safeName}<span dir="ltr" style="display:none;">${safeCode}</span>`;
    }
    const subNameEl = document.getElementById("hub-panel-subname");
    if (subNameEl) {
      subNameEl.style.setProperty("display", "block", "important");
      subNameEl.innerHTML = `<button type="button" onclick="window.jadeJumpToPanelInTrTree && window.jadeJumpToPanelInTrTree()" title="اضغط لعرض موقع اللوحة في مخطط مسار المحول" style="cursor:pointer;display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,0.18);border:1.5px solid rgba(255,255,255,0.48);padding:6px 15px;border-radius:999px;font-size:13.5px;font-weight:800;color:#FFFFFF;font-family:inherit;box-shadow:0 3px 10px rgba(0,0,0,0.14);transition:transform 0.12s ease;"><span>&#9889; كود اللوحة:</span><span dir="ltr" style="text-decoration:underline;text-underline-offset:3px;">${safeCode}</span><span style="font-size:11.5px;opacity:0.92;">&#8599;</span></button>`;
    }

    const pTypeLabel = t("ptype_" + panel.panel_type);
    document.getElementById("det-type-pill").textContent = pTypeLabel;
    document.getElementById("det-panel-name").textContent = `${t("hub_panel_word")} ${panel.panel_code} - ${panel.name}`;
    const cleanMetaParts = [panel.hall, panel.floor, panel.department].filter((x) => x && !["none", "null", "undefined"].includes(String(x).trim().toLowerCase()));
    document.getElementById("det-panel-meta").textContent = `${cleanMetaParts.join(" | ")}${panel.main_breaker_rating ? " • " + panel.main_breaker_rating : ""}`;

    const lin = panel.lineage || { upstream_chain: [], downstream_panels: [], summary: {} };
    const trNum = panel.transformer_number;
    const trTitle = lin.transformer_titles ? (lin.transformer_titles[state.lang] || lin.transformer_titles.ar) : (trNum ? (t("tr_room_prefix") + " " + trNum) : "---");
    const canEdit = state.me && (state.me.role === "admin" || ((state.me.permissions || []).includes("create_panel") || (state.me.permissions || []).includes("add_panel")));

    // 1. SECTION SPECS: Technical Specifications + Inspection History
    const specsBox = document.getElementById("panel-specs-box");
    if (specsBox) {
      specsBox.innerHTML = `
        <div class="card">
          <h3 style="font-size:15.5px; color:var(--jade-blue); margin-bottom:10px;">${t("hub_t1_title")}</h3>
          <div class="spec-grid">
            <div class="spec-cell"><div class="spec-k">${t("lbl_volt_box")}</div><div class="spec-v" dir="ltr">${panel.voltage_rating}</div></div>
            <div class="spec-cell"><div class="spec-k">${t("lbl_amp_box")}</div><div class="spec-v" dir="ltr">${panel.rated_current_a || "-"}</div></div>
            <div class="spec-cell"><div class="spec-k">${t("lbl_mbrk_box")}</div><div class="spec-v" dir="ltr">${panel.main_breaker_rating}</div></div>
            <div class="spec-cell"><div class="spec-k">Type</div><div class="spec-v">${pTypeLabel}</div></div>
            <div class="spec-cell"><div class="spec-k">Code / Ledger</div><div class="spec-v" dir="ltr">${panel.panel_code} (${panel.panel_number || "-"})</div></div>
            <div class="spec-cell"><div class="spec-k">${t("lbl_loc_box")}</div><div class="spec-v">${panel.department} / ${panel.floor} / ${panel.hall}</div></div>
          </div>
          ${panel.cable_and_description ? `<div class="spec-cell" style="margin-top:8px;"><div class="spec-k">Notes &amp; Cables</div><div class="spec-v">${panel.cable_and_description}</div></div>` : ""}
          <div class="row-2" style="margin-top:12px;">
            <button type="button" class="btn btn-outline" onclick="openModal('modal-panel-qr')">${t("print_qr")}</button>
            ${canEdit ? `<button type="button" class="btn btn-orange" onclick="openEditPanelInfoModal()">${t("edit_spec_btn")}</button>` : `<span></span>`}
          </div>
          <div class="safety-banner" style="margin-top:10px;">${t("no_breaker")}</div>
        </div>`;
    }

    const inspHistBox = document.getElementById("panel-insp-history-box");
    if (inspHistBox) {
      const insps = panel.recent_inspections || [];
      inspHistBox.innerHTML = insps.length ? `<div class="card"><h4 style="color:var(--jade-blue);margin-bottom:8px;">Recent Inspections (${insps.length})</h4>` +
        insps.map((r) => `<div class="panel-item" style="cursor:default;">
          <div><strong>Temp: ${r.breaker_temp_c ?? "-"} &deg;C</strong><div style="font-size:11.5px;color:var(--jade-muted);">${(r.created_at || "").slice(0, 16).replace("T", " ")}</div></div>
          <div style="display:flex;gap:5px;"><span class="pill pill-${r.overall_level || 'safe'}">${(r.overall_level || "safe").toUpperCase()}</span><span class="pill pill-normal">${r.approval_status}</span></div>
        </div>`).join("") + `</div>` : "";
    }

    // 2. SECTION FEEDING: Transformer Source, Upstream Chain & Linked Downstream Panels
    const feedBox = document.getElementById("panel-feeding-box");
    if (feedBox) {
      let flowHtml = "";
      if (trNum) {
        flowHtml += `<div class="lineage-node tr-source" onclick="openTransformerRoomModal(${trNum})">
          <div><strong style="color:var(--jade-blue);">&#9889; ${trTitle}</strong></div>
          <span class="pill pill-normal">${t("tr_view_img")}</span>
        </div><div class="lineage-arrow">&darr;</div>`;
      }
      if ((lin.upstream_chain || []).length === 0) {
        flowHtml += `<div style="text-align:center;margin-bottom:6px;"><span class="pill pill-safe">${t("direct_from_tr")}</span></div>`;
      } else {
        (lin.upstream_chain || []).forEach((up) => {
          flowHtml += `<div class="lineage-node" onclick="openPanelDetail('${up.panel_code}')">
            <div>
              <strong style="color:var(--jade-blue);">${up.name}</strong>
              <div style="font-size:11.5px;color:var(--jade-muted);" dir="ltr">${up.panel_code} | ${up.main_breaker_rating}</div>
            </div>
            <span class="pill pill-normal">${t("open_panel_lbl")}</span>
          </div>
          <div class="lineage-arrow">&darr; ${up.via_breaker && up.via_breaker !== "-" ? up.via_breaker : ""}</div>`;
        });
      }
      flowHtml += `<div class="lineage-node current">
        <div>
          <strong style="color:var(--jade-orange);font-size:15px;">&#9679; ${panel.name}</strong>
          <div style="font-size:12px;font-weight:700;margin-top:2px;" dir="ltr">${panel.panel_code} | ${panel.main_breaker_rating}</div>
        </div>
        <span class="pill pill-warning">${pTypeLabel}</span>
      </div>`;

      const down = lin.downstream_panels || [];
      const downHtml = down.length
        ? `<div class="lineage-arrow">&darr; (${down.length})</div>` + down.map((d) => `
          <div class="lineage-node" onclick="openPanelDetail('${d.panel_code}')">
            <div>
              <strong style="color:var(--jade-blue);">${d.name}</strong>
              <div style="font-size:11.5px;color:var(--jade-muted);" dir="ltr">${d.panel_code} | ${d.feeder_breaker_info} | ${d.main_breaker_rating}</div>
            </div>
            <span class="pill pill-safe">${t("open_panel_lbl")} &rarr;</span>
          </div>`).join("")
        : `<p style="font-size:12.5px;color:var(--jade-muted);margin-top:10px;text-align:center;">${t("no_downstream")}</p>`;

      feedBox.innerHTML = `<div class="card">
        <h3 style="font-size:15.5px;color:var(--jade-blue);margin-bottom:10px;">${t("hub_t2_title")}</h3>
        <div class="lineage-flow">${flowHtml}${downHtml}</div>
        ${canEdit ? `<button type="button" class="btn btn-orange btn-block" onclick="openEditPanelInfoModal()">${t("edit_spec_btn")}</button>` : ""}
      </div>`;
    }

    // 3. SECTION BREAKERS: Main Breaker + Every Outgoing Breaker (v149: Dynamic Q1..Qn Sort + Split Shared Breakers!)
    const brkBox = document.getElementById("panel-breakers-box");
    if (brkBox) {
      const rawOutBrks = Array.isArray(panel.outgoing_breakers) ? panel.outgoing_breakers : [];
      const parseQSortV149 = (b, idx) => {
        const norm = String((b && (b.code || b.label)) || "")
          .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
          .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
        const m = norm.match(/(?:^|[^A-Za-z0-9])-?Q[\s._-]*0*(\d+)/i);
        if (m) return parseInt(m[1], 10);
        const mF = norm.match(/(?:^|[^A-Za-z0-9])-?F[\s._-]*0*(\d+)/i);
        if (mF) return 10000 + parseInt(mF[1], 10);
        return 500000 + idx;
      };
      const outBrks = rawOutBrks
        .map((b, idx) => ({ b, idx, qNum: parseQSortV149(b, idx) }))
        .sort((a, c) => (a.qNum !== c.qNum ? a.qNum - c.qNum : a.idx - c.idx))
        .map((x) => x.b);

      const findPanelTitleV148 = (pCode) => {
        const cleanC = String(pCode || "").trim();
        if (!cleanC) return "";
        let hit = Array.isArray(state.panels) ? state.panels.find((x) => x && String(x.panel_code).trim() === cleanC) : null;
        if (!hit && window.__JADE_TURBO_STATE_V142__ && window.__JADE_TURBO_STATE_V142__.panelsByCode) {
          hit = window.__JADE_TURBO_STATE_V142__.panelsByCode.get(cleanC);
        }
        const rawT = hit ? (hit.panel_name || hit.name_ar || hit.name || hit.title || hit.label || "") : "";
        return rawT ? String(rawT).trim() : "";
      };

      const extractTargetCodesV148 = (b) => {
        if (Array.isArray(b.target_panel_codes) && b.target_panel_codes.length) {
          return b.target_panel_codes.map((x) => String(x || "").trim()).filter(Boolean);
        }
        if (b.target_panel_code) {
          return String(b.target_panel_code).split(/[,،;|]+/).map((x) => x.trim()).filter(Boolean);
        }
        return [];
      };

      const expandedRowsV148 = [];
      outBrks.forEach((b) => {
        const tCodes = extractTargetCodesV148(b);
        if (tCodes.length >= 2) {
          const splitLbls = String(b.label || "").split(/\s*\+\s*/).map((s) => s.trim()).filter(Boolean);
          tCodes.forEach((tc, cIdx) => {
            const pName = findPanelTitleV148(tc) || splitLbls[cIdx] || b.label || tc;
            expandedRowsV148.push({
              code: b.code || "-Q",
              label: pName,
              rating: b.rating || "-",
              is_spare: false,
              is_shared: true,
              shared_total: tCodes.length,
              single_target: tc
            });
          });
        } else {
          const singleT = tCodes.length === 1 ? tCodes[0] : "";
          const cleanLabel = singleT ? (b.label || findPanelTitleV148(singleT) || "-") : (b.label || "-");
          expandedRowsV148.push({
            code: b.code || "-Q",
            label: cleanLabel,
            rating: b.rating || "-",
            is_spare: Boolean(b.is_spare),
            is_shared: false,
            shared_total: 1,
            single_target: singleT
          });
        }
      });

      const escJsSingle = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
      const listHtml = expandedRowsV148.length
        ? `<div class="sld-busbar">` + expandedRowsV148.map((row) => `
          <div class="sld-feeder-row" style="${row.is_shared ? "border-right:3.5px solid #2563EB;" : ""}">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
                <span class="sld-q-tag" dir="ltr" style="display:inline-block;direction:ltr;unicode-bidi:isolate;">${row.code}</span>
                <strong style="font-size:14px;">${row.label}</strong>
                ${row.is_shared ? `<span style="display:inline-block;background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;border-radius:999px;padding:1.5px 8px;font-size:10.5px;font-weight:800;">⚡ مشترك على <b dir="ltr">${row.code}</b></span>` : ""}
                ${row.is_spare ? `<span class="pill pill-warning">${t("spare_lbl")}</span>` : ""}
              </div>
              <div style="font-size:12px;color:var(--jade-muted);margin-top:4px;" dir="ltr">${row.rating}</div>
            </div>
            ${row.single_target ? `<button type="button" class="btn btn-blue" dir="ltr" style="padding:6px 11px;font-size:11.8px;font-weight:800;white-space:nowrap;flex-shrink:0;" onclick="openPanelDetail('${escJsSingle(row.single_target)}')">→ ${row.single_target}</button>` : ""}
          </div>`).join("") + `</div>`
        : `<p style="font-size:13px;color:var(--jade-muted);margin-top:8px;">${panel.sub_breakers_summary || t("no_downstream_breakers")}</p>`;

      const mbRating = String(panel.main_breaker_rating || "-").trim();
      const mbType = String(panel.main_breaker_type || "").trim();
      const mbFullText = (mbType && mbRating.toLowerCase().indexOf(mbType.toLowerCase()) === -1)
        ? `${mbRating} (${mbType})`
        : mbRating;

      brkBox.innerHTML = `<div class="card">
        <h3 style="font-size:15.5px;color:var(--jade-blue);margin-bottom:10px;">${t("hub_t3_title")}</h3>
        <div class="spec-cell" style="background:#EFF6FF;border-color:#BFDBFE;margin-bottom:12px;">
          <div class="spec-k">${t("lbl_mbrk_box")}</div>
          <div class="spec-v" dir="ltr" style="font-size:14.5px;color:var(--jade-blue);">${mbFullText}</div>
        </div>
        <h4 style="font-size:14px;color:var(--jade-blue);margin-bottom:6px;">${t("out_brk_title")} (${rawOutBrks.length})</h4>
        ${listHtml}
        ${canEdit ? `<button type="button" class="btn btn-orange btn-block" style="margin-top:12px;" onclick="openEditPanelModal()">${t("btn_edit_panel")}</button>` : ""}
      </div>`;
    }

    // 4. SECTION MAINTENANCE, PHOTOS & REPORTS
    const maintBox = document.getElementById("panel-maint-overview-box");
    if (maintBox) {
      const photos = panel.panel_photos || [];
      const pms = panel.recent_maintenance || [];
      const flts = panel.recent_faults || [];
      const isVis = state.me && state.me.role === "visitor";

      const photosHtml = photos.length
        ? `<div class="grid-3" style="margin-top:10px;">` + photos.map((ph) => `
            <a href="${ph.url}${String(ph.url || '').includes('?') ? '&' : '?'}token=${encodeURIComponent(state.token || localStorage.getItem('jade_token') || localStorage.getItem('token') || '')}" target="_blank" style="display:block;border-radius:10px;overflow:hidden;border:1px solid var(--jade-border);">
              <img src="${ph.url}${String(ph.url || '').includes('?') ? '&' : '?'}token=${encodeURIComponent(state.token || localStorage.getItem('jade_token') || localStorage.getItem('token') || '')}" alt="Panel Photo" style="width:100%;height:88px;object-fit:cover;display:block;">
            </a>`).join("") + `</div>`
        : "";

      const logsHtml = []
        .concat(pms.map((m) => `<div class="panel-item" style="cursor:default;"><div><strong>PM (${m.schedule_type})</strong><div style="font-size:11.5px;color:var(--jade-muted);">${m.notes || "-"}</div></div><span class="pill pill-normal">${m.approval_status}</span></div>`))
        .concat(flts.map((f) => `<div class="panel-item" style="cursor:default;"><div><strong style="color:var(--jade-crit);">Fault: ${f.title}</strong><div style="font-size:11.5px;color:var(--jade-muted);">${f.description || "-"}</div></div><span class="pill pill-critical">${f.resolution_status}</span></div>`))
        .join("");

      maintBox.innerHTML = `<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <h3 style="font-size:15.5px;color:var(--jade-blue);">${t("hub_t4_title")}</h3>
          ${trNum ? `<button type="button" class="btn btn-outline" style="padding:6px 12px;font-size:12px;" onclick="openTransformerRoomModal(${trNum})">${t("open_tr_diagram")} TR-${trNum}</button>` : ""}
        </div>
        ${!isVis ? `<div class="row-2" style="margin-bottom:8px;">
          <input id="inp-direct-panel-photo" class="inp" type="file" accept="image/*">
          <button type="button" class="btn btn-blue" onclick="uploadDirectPanelPhoto()">${t("upload_panel_photo")}</button>
        </div>` : ""}
        ${photosHtml}
        ${logsHtml ? `<div style="margin-top:10px;">${logsHtml}</div>` : ""}
      </div>`;
    }
  }

  window.refreshUpstreamPanelOptions = function (selectedFedCode = "", excludeCode = "") {
    const trRaw = document.getElementById("np-tr").value;
    const sel = document.getElementById("np-fed");
    if (!sel) return;
    const sameTrPanels = state.panels.filter((p) => {
      if (excludeCode && p.panel_code === excludeCode) return false;
      if (!trRaw) return p.transformer_number === null;
      return String(p.transformer_number) === String(trRaw);
    });
    sel.innerHTML = `<option value="">-- Root / Main Switchboard (Direct from TR) --</option>` +
      sameTrPanels.map((p) => `<option value="${p.panel_code}" ${p.panel_code === selectedFedCode ? "selected" : ""}>${p.panel_code} - ${p.name}</option>`).join("");
  };

  function parseOutgoingLines(rawText) {
    return (rawText || "").split("\n").map((l) => l.trim()).filter(Boolean).map((line) => {
      const parts = line.split("|").map((x) => x.trim());
      const lbl = parts[2] || "";
      return {
        code: parts[0] || "-Qx",
        rating: parts[1] || "-",
        label: lbl || "-",
        target_panel_code: parts[3] || null,
        is_spare: lbl.toLowerCase().includes("spare") || lbl.includes("\u0641\u0627\u0631\u063a")
      };
    });
  }

  window.openAddPanelModal = function () {
    document.getElementById("np-edit-code").value = "";
    document.getElementById("np-code").disabled = false;
    document.getElementById("np-num").value = "";
    document.getElementById("np-code").value = "";
    document.getElementById("np-name").value = "";
    document.getElementById("np-tr").value = "1";
    refreshUpstreamPanelOptions("", "");
    document.getElementById("np-fbrk").value = "";
    document.getElementById("np-amp").value = "";
    document.getElementById("np-cbl").value = "";
    document.getElementById("np-out-breakers").value = "";
    openModal("modal-add-panel");
  };

  window.openEditPanelInfoModal = function () {
    const p = state.activePanel;
    if (!p) return;
    document.getElementById("np-edit-code").value = p.panel_code;
    document.getElementById("np-num").value = p.panel_number || "";
    document.getElementById("np-code").value = p.panel_code;
    document.getElementById("np-code").disabled = true;
    document.getElementById("np-name").value = p.name || "";
    document.getElementById("np-type").value = p.panel_type || "distribution";
    document.getElementById("np-tr").value = p.transformer_number ? String(p.transformer_number) : "";
    refreshUpstreamPanelOptions(p.fed_from_panel_code || "", p.panel_code);
    document.getElementById("np-fbrk").value = p.feeder_breaker_info || "";
    document.getElementById("np-amp").value = p.rated_current_a || "";
    document.getElementById("np-dept").value = p.department || "";
    document.getElementById("np-floor").value = p.floor || "";
    document.getElementById("np-hall").value = p.hall || "";
    document.getElementById("np-wh").value = p.warehouse || "";
    document.getElementById("np-volt").value = p.voltage_rating || "400V / 220V (3P+N+PE)";
    document.getElementById("np-brk").value = p.main_breaker_rating || "";
    document.getElementById("np-cbl").value = p.cable_and_description || "";
    document.getElementById("np-out-breakers").value = (p.outgoing_breakers || []).map((b) => `${b.code || ""} | ${b.rating || ""} | ${b.label || ""} | ${b.target_panel_code || ""}`).join("\n");
    openModal("modal-add-panel");
  };

  window.checkLiveNeutralWarning = function () {
    const vals = ["insp-v1n", "insp-v2n", "insp-v3n"].map((id) => parseFloat(document.getElementById(id).value)).filter((v) => !isNaN(v));
    const box = document.getElementById("live-neutral-warning");
    if (!box) return;
    const unbal = (vals.length >= 2 && (Math.max(...vals) - Math.min(...vals) >= 12)) || vals.some((v) => v < 198 || v > 242);
    box.textContent = t("warn_neutral");
    box.classList.toggle("hidden", !unbal);
  };

  const numOrNull = (id) => {
    const v = parseFloat(document.getElementById(id).value);
    return isNaN(v) ? null : v;
  };

  window.submitSixPointInspection = async function (e) {
    e.preventDefault();
    if (!state.activePanel) return;
    const photoId = await uploadOptionalPhoto("insp-photo-file", "inspection_photo", "panel", state.activePanel.panel_code);
    const payload = {
      panel_code: state.activePanel.panel_code,
      breaker_temp_c: numOrNull("insp-temp"),
      phase_a_current: numOrNull("insp-ia"),
      phase_b_current: numOrNull("insp-ib"),
      phase_c_current: numOrNull("insp-ic"),
      voltage_l1_l2: numOrNull("insp-v12"),
      voltage_l1_l3: numOrNull("insp-v13"),
      voltage_l3_l2: numOrNull("insp-v32"),
      voltage_l1_n: numOrNull("insp-v1n"),
      voltage_l2_n: numOrNull("insp-v2n"),
      voltage_l3_n: numOrNull("insp-v3n"),
      voltage_l_e: numOrNull("insp-vle"),
      voltage_n_e: numOrNull("insp-vne"),
      bolt_l1_ok: document.getElementById("chk-b-l1").checked,
      bolt_l2_ok: document.getElementById("chk-b-l2").checked,
      bolt_l3_ok: document.getElementById("chk-b-l3").checked,
      bolt_n_ok: document.getElementById("chk-b-n").checked,
      bolt_pe_ok: document.getElementById("chk-b-pe").checked,
      photo_ids: photoId ? [photoId] : [],
      maintenance_notes: document.getElementById("insp-notes").value.trim()
    };
    try {
      const res = await apiFetch("/api/inspections", { method: "POST", json: payload });
      if (!res.ok) { showToast(res.data.error || "Submission denied"); return; }
      e.target.reset();
      showToast("Inspection saved (" + res.data.overall_level.toUpperCase() + " - " + res.data.approval_status + ")");
      await refreshOperationalData();
    } catch (_) {
      const q = JSON.parse(localStorage.getItem(LS_QUEUE) || "[]");
      q.push({ id: "off-" + Date.now(), action: "inspect_panel", target_panel: { panel_id: state.activePanel.panel_code, department: state.activePanel.department, floor: state.activePanel.floor, hall: state.activePanel.hall }, payload });
      localStorage.setItem(LS_QUEUE, JSON.stringify(q));
      updateOfflineBadge();
      showToast("Saved to 24h offline queue");
    }
  };

  window.submitMaintenanceForm = async function (e) {
    e.preventDefault();
    if (!state.activePanel) return;
    const pmPayload = {
      panel_code: state.activePanel.panel_code,
      schedule_type: document.getElementById("pm-schedule").value,
      breaker_temp_c: numOrNull("pm-temp"),
      voltage_l_e: numOrNull("pm-vle"),
      voltage_n_e: numOrNull("pm-vne"),
      photo_ids: [],
      notes: document.getElementById("pm-notes").value.trim()
    };
    try {
      const photoId = await uploadOptionalPhoto("pm-photo-file", "maintenance_photo", "panel", state.activePanel.panel_code);
      if (photoId) pmPayload.photo_ids = [photoId];
      const res = await apiFetch("/api/maintenance", { method: "POST", json: pmPayload });
      if (!res.ok) {
        if (!res.status || res.status >= 502) throw new Error("network_down");
        showToast(res.data.error || "Denied");
        return;
      }
      e.target.reset();
      showToast(res.data.approval_status === "pending" ? "✓ تم إرسال الصيانة لموافقة الأدمن" : "✓ تم تسجيل الصيانة بنجاح");
      await refreshOperationalData();
    } catch (_) {
      window.jadeEnqueueOfflineItemV76("/api/maintenance", "perform_maintenance", state.activePanel.panel_code, pmPayload);
      e.target.reset();
    }
  };

  window.submitFaultForm = async function (e) {
    e.preventDefault();
    if (!state.activePanel) return;
    const fltPayload = {
      panel_code: state.activePanel.panel_code,
      title: document.getElementById("flt-title").value.trim(),
      severity: document.getElementById("flt-severity").value,
      description: document.getElementById("flt-desc").value.trim(),
      photo_ids: []
    };
    try {
      const photoId = await uploadOptionalPhoto("flt-photo-file", "fault_photo", "panel", state.activePanel.panel_code);
      if (photoId) fltPayload.photo_ids = [photoId];
      const res = await apiFetch("/api/faults", { method: "POST", json: fltPayload });
      if (!res.ok) {
        if (!res.status || res.status >= 502) throw new Error("network_down");
        showToast(res.data.error || "Denied");
        return;
      }
      e.target.reset();
      showToast(res.data.approval_status === "pending" ? "✓ تم إرسال بلاغ العطل لموافقة الأدمن" : "✓ تم تسجيل بلاغ العطل");
      await refreshOperationalData();
    } catch (_) {
      window.jadeEnqueueOfflineItemV76("/api/faults", "report_fault", state.activePanel.panel_code, fltPayload);
      e.target.reset();
    }
  };

  window.submitChangeRequestForm = async function (e) {
    e.preventDefault();
    const recId = document.getElementById("cr-record-id").value;
    if (!recId) { showToast("No approved inspection selected"); return; }
    const res = await apiFetch("/api/change-requests", {
      method: "POST",
      json: {
        target_type: "inspection",
        target_record_id: recId,
        reason: document.getElementById("cr-reason").value.trim(),
        proposed_changes: { maintenance_notes: document.getElementById("cr-new-notes").value.trim() }
      }
    });
    if (!res.ok) { showToast(res.data.error || "Failed"); return; }
    e.target.reset();
    showToast("Formal Change Request submitted");
    await refreshOperationalData();
  };

  window.submitNewPanel = async function (e) {
    e.preventDefault();
    const editCode = document.getElementById("np-edit-code").value.trim();
    const code = editCode || document.getElementById("np-code").value.trim();
    const trRaw = document.getElementById("np-tr").value.trim();
    const bodyPayload = {
      panel_number: document.getElementById("np-num").value.trim(),
      panel_code: code,
      name: document.getElementById("np-name").value.trim(),
      panel_type: document.getElementById("np-type").value,
      department: document.getElementById("np-dept").value.trim(),
      floor: document.getElementById("np-floor").value.trim(),
      hall: document.getElementById("np-hall").value.trim(),
      warehouse: document.getElementById("np-wh").value.trim() || null,
      transformer_number: trRaw ? parseInt(trRaw, 10) : null,
      fed_from_panel_code: document.getElementById("np-fed").value.trim() || null,
      feeder_breaker_info: document.getElementById("np-fbrk").value.trim() || null,
      rated_current_a: document.getElementById("np-amp").value.trim() || null,
      voltage_rating: document.getElementById("np-volt").value.trim(),
      main_breaker_rating: document.getElementById("np-brk").value.trim(),
      cable_and_description: document.getElementById("np-cbl").value.trim() || null,
      outgoing_breakers: parseOutgoingLines(document.getElementById("np-out-breakers").value)
    };
    if (!editCode) {
      const stages = {};
      for (let i = 1; i <= 4; i++) {
        const mid = await uploadOptionalPhoto("np-st" + i, "panel_stage_" + i, "panel", code);
        if (mid) stages["stage_" + i] = mid;
      }
      bodyPayload.stage_photos = stages;
    }
    const res = await apiFetch(editCode ? `/api/panels/${encodeURIComponent(editCode)}` : "/api/panels", {
      method: editCode ? "PATCH" : "POST",
      json: bodyPayload
    });
    if (!res.ok) { showToast(res.data.error || "Save failed"); return; }
    closeModal("modal-add-panel");
    document.getElementById("np-code").disabled = false;
    e.target.reset();
    await refreshOperationalData();
    if (editCode) await openPanelDetail(editCode);
    showToast(editCode ? "Panel info updated" : ("Panel registered: " + res.data.qr_code_value));
  };

  let _jadeOfflineSyncBusyV76 = false;
  window.jadeEnqueueOfflineItemV76 = function (endpoint, action, panelCode, payload) {
    const q = JSON.parse(localStorage.getItem(LS_QUEUE) || "[]");
    q.push({
      id: "off-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      endpoint: endpoint || "/api/inspections",
      action: action || "inspect_panel",
      target_panel: { panel_id: panelCode || "" },
      payload: payload,
      queued_at: new Date().toISOString()
    });
    localStorage.setItem(LS_QUEUE, JSON.stringify(q));
    updateOfflineBadge();
    showToast("📡 لا يوجد اتصال — تم الحفظ في طابور الأوفلاين وسيُرفع تلقائياً فور عودة الشبكة");
  };

  window.syncOfflineQueueNow = async function (silentAuto) {
    if (_jadeOfflineSyncBusyV76) return;
    if (!state.token || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
    const q = JSON.parse(localStorage.getItem(LS_QUEUE) || "[]");
    if (!q.length && silentAuto) return;

    _jadeOfflineSyncBusyV76 = true;
    try {
      const syncIso = localStorage.getItem(LS_SYNC);
      const ping = await apiFetch("/api/sync", { method: "POST", json: { last_server_sync_at: syncIso, items: [] } });
      if (!ping.ok) {
        if (!silentAuto) showToast("تعذر الاتصال بالسيرفر حالياً — ستتم المزامنة تلقائياً عند توفر الشبكة");
        return;
      }

      const remaining = [];
      let sentCount = 0;
      for (const item of q) {
        if (!item || !item.payload) continue;
        const ep = item.endpoint || (
          item.action === "perform_maintenance" ? "/api/maintenance" :
          (item.action === "report_fault" ? "/api/faults" : "/api/inspections")
        );
        try {
          const itemRes = await apiFetch(ep, { method: "POST", json: item.payload });
          if (itemRes.ok || (itemRes.status >= 400 && itemRes.status < 500 && itemRes.status !== 401)) {
            if (itemRes.ok) sentCount++;
          } else {
            remaining.push(item);
          }
        } catch (_) {
          remaining.push(item);
        }
      }

      localStorage.setItem(LS_QUEUE, JSON.stringify(remaining));
      if (ping.data && ping.data.server_sync_at) {
        localStorage.setItem(LS_SYNC, ping.data.server_sync_at);
      }
      updateOfflineBadge();

      if (sentCount > 0) {
        showToast(`✓ تمت مزامنة (${sentCount}) عملية محفوظة من الأوفلاين مع السيرفر تلقائياً`);
        await refreshOperationalData();
      } else if (!silentAuto) {
        showToast("✓ جميع البيانات متزامنة مع السيرفر");
        await refreshOperationalData();
      }
    } finally {
      _jadeOfflineSyncBusyV76 = false;
    }
  };

  // ADMIN FUNCTIONS
  async function refreshAdminData() {
    const [pendRes, uRes, repRes, fltRes] = await Promise.all([
      apiFetch("/api/approvals/pending"),
      apiFetch("/api/admin/users"),
      apiFetch("/api/admin/reports/monthly"),
      apiFetch("/api/faults")
    ]);
    if (pendRes.ok) {
      const d = pendRes.data;
      const all = []
        .concat((d.pending_inspections || []).map((x) => ({ type: "inspection", id: x.id, label: `Inspection ${x.panel_code || ""} (${x.overall_level})` })))
        .concat((d.pending_maintenance || []).map((x) => ({ type: "maintenance", id: x.id, label: `PM (${x.schedule_type})` })))
        .concat((d.pending_faults || []).map((x) => ({ type: "fault", id: x.id, label: `Fault: ${x.title}` })))
        .concat((d.pending_panels || []).map((x) => ({ type: "panel", id: x.id, label: `New Panel: ${x.panel_code}` })))
        .concat((d.pending_change_requests || []).map((x) => ({ type: "change_request", id: x.id, label: `Change Req: ${x.reason}` })));
      document.getElementById("pending-total-num").textContent = String(all.length);
      document.getElementById("admin-pending-list").innerHTML = all.length ? all.map((it) => `
        <div class="panel-item" style="cursor:default;">
          <span style="font-size:13px;font-weight:700;">${it.label}</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-green" style="padding:5px 10px;font-size:11.5px;" onclick="adminDecide('${it.type}','${it.id}','approved')">Approve</button>
            <button type="button" class="btn btn-red" style="padding:5px 10px;font-size:11.5px;" onclick="adminDecide('${it.type}','${it.id}','rejected')">Reject</button>
          </div>
        </div>`).join("") : `<p style="font-size:12.5px;color:var(--jade-muted);">0 pending items</p>`;
    }
    if (fltRes.ok) {
      const urg = (fltRes.data.faults || []).filter((f) => f.urgent_active);
      const bar = document.getElementById("urgent-faults-bar");
      bar.classList.toggle("hidden", !urg.length);
      if (urg.length) document.getElementById("urgent-faults-text").textContent = `Urgent Active Faults: ${urg.length}`;
    }
    if (uRes.ok) {
      state.managedUsers = uRes.data.users || [];
      renderManagedUsersList();
    }
    if (repRes.ok) {
      document.getElementById("admin-monthly-box").textContent = JSON.stringify(repRes.data, null, 2);
    }
  }

  window.saveAdminPinSetup = async function () {
    const current_password = document.getElementById("adm-cur-pw").value;
    const new_pin = document.getElementById("adm-new-pin").value.trim();
    const res = await apiFetch("/api/admin/pin/setup", { method: "POST", json: { current_password, new_pin } });
    showToast(res.ok ? "Admin PIN configured" : (res.data.reason || "PIN setup failed"));
  };

  window.saveAdminRecoveryEmail = async function () {
    const pin = await askAdminPin();
    if (!pin) return;
    const email = document.getElementById("adm-rec-email").value.trim();
    const res = await apiFetch("/api/admin/recovery/email", { method: "POST", json: { email, admin_pin: pin } });
    showToast(res.ok ? "Recovery email saved" : (res.data.reason || res.data.error || "Failed"));
  };

  window.recoverPinWithPassword = async function () {
    const username = document.getElementById("rec-user").value.trim();
    const current_password = document.getElementById("rec-pw").value;
    const new_pin = document.getElementById("rec-new-pin").value.trim();
    const res = await apiFetch("/api/auth/admin-recovery/password", { method: "POST", json: { username, current_password, new_pin } });
    if (res.ok) { closeModal("modal-recovery"); showToast("Admin PIN reset successfully"); }
    else showToast(res.data.reason || res.data.error || "Recovery denied");
  };

  window.adminDecide = async function (record_type, record_id, decision) {
    const pin = await askAdminPin();
    if (!pin) return;
    const res = await apiFetch("/api/approvals/decide", { method: "POST", json: { record_type, record_id, decision, admin_pin: pin } });
    showToast(res.ok ? ("Decision saved: " + decision) : (res.data.error || "Action denied"));
    await refreshOperationalData();
  };

  window.adminUserAction = async function (uid, action) {
    const pin = await askAdminPin();
    if (!pin) return;
    const res = await apiFetch(`/api/admin/users/${uid}`, { method: "PATCH", json: { action, admin_pin: pin } });
    showToast(res.ok ? "Account updated" : (res.data.error || "Failed"));
    await refreshAdminData();
  };

  window.adminUpdateThreshold = async function () {
    const pin = await askAdminPin();
    if (!pin) return;
    const metric_key = document.getElementById("th-metric").value;
    const safe_max = parseFloat(document.getElementById("th-safe-max").value);
    const high_max = parseFloat(document.getElementById("th-high-max").value);
    const res = await apiFetch("/api/admin/thresholds", {
      method: "POST",
      json: { metric_key, safe_max: isNaN(safe_max) ? undefined : safe_max, high_max: isNaN(high_max) ? undefined : high_max, admin_pin: pin }
    });
    showToast(res.ok ? ("Threshold v" + res.data.threshold.version + " saved") : (res.data.error || "Failed"));
  };

  // INITIALIZE
  setLang(state.lang);
  if (state.token) bootstrapSession();

  // JADE_WIZARD_BRIDGE_START
  window.__JADE_BRIDGE__ = {
    getState: function () { return state; },
    getActivePanel: function () { return state.activePanel || window.__JADE_ACTIVE_PANEL__ || null; },
    apiFetch: function (p, o) { return apiFetch(p, o); },
    refreshOperationalData: function () { return refreshOperationalData(); },
    openModal: function (id) { return typeof openModal === "function" ? openModal(id) : document.getElementById(id).classList.remove("hidden"); },
    closeModal: function (id) { return typeof closeModal === "function" ? closeModal(id) : document.getElementById(id).classList.add("hidden"); },
    populatePanel: function (p) { if (typeof populateAllPanelSections === "function") return populateAllPanelSections(p); }
  };
  // JADE_WIZARD_BRIDGE_END

  // JADE_SMART_KEEPALIVE_V64_START
  (function setupSmartSessionKeepAliveV64() {
    let lastUserActivityAt = Date.now();
    let lastHeartbeatSentAt = Date.now();
    let heartbeatInFlight = false;

    const CHECK_INTERVAL_MS = 150 * 1000; // فحص كل 2.5 دقيقة (أقل بكثير من مهلة الـ 10 دقائق)
    const MIN_GAP_BETWEEN_PINGS_MS = 60 * 1000; // عدم إرسال أكثر من نبضة في الدقيقة الواحدة
    const ACTIVE_WINDOW_MS = 8 * 60 * 1000; // يعتبر نشطاً طالما تفاعل خلال آخر 8 دقائق

    function markUserActive() {
      lastUserActivityAt = Date.now();
    }

    const events = ["mousedown", "keydown", "touchstart", "scroll", "input", "change", "click"];
    events.forEach(function (ev) {
      window.addEventListener(ev, markUserActive, { passive: true, capture: true });
    });

    async function maybeSendHeartbeat(forceImmediate) {
      if (heartbeatInFlight) return;
      const tok = state.token || localStorage.getItem(LS_TOKEN) || "";
      if (!tok) return; // لا ترسل نبضات إذا لم يكن المستخدم مسجل الدخول

      const now = Date.now();
      const idleMs = now - lastUserActivityAt;
      const sinceLastPingMs = now - lastHeartbeatSentAt;

      if (!forceImmediate && idleMs > ACTIVE_WINDOW_MS) {
        return; // المستخدم خامل فعلياً - اترك السيرفر ينهي الجلسة بأمان
      }
      if (sinceLastPingMs < MIN_GAP_BETWEEN_PINGS_MS) {
        return;
      }

      heartbeatInFlight = true;
      lastHeartbeatSentAt = now;
      try {
        await apiFetch("/api/auth/me", { method: "GET" });
      } catch (_) {
        // تجاهل أخطاء الشبكة العابرة بهدوء
      } finally {
        heartbeatInFlight = false;
      }
    }

    // 1. نبضة ذكية دورية أثناء الكتابة أو البحث أو ملء بيانات اللوحة
    setInterval(function () {
      maybeSendHeartbeat(false);
    }, CHECK_INTERVAL_MS);

    // 2. نبضة فورية عند العودة من الكاميرا أو اختيار الصور من الموبايل/الكمبيوتر
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        markUserActive();
        maybeSendHeartbeat(true);
      }
    });
    window.addEventListener("focus", function () {
      markUserActive();
      maybeSendHeartbeat(true);
    });
  })();
  // JADE_SMART_KEEPALIVE_V64_END

})();



/* === JADE_V69_LIVE_MULTI_ACCOUNT_SYNC === */
(function setupJadeLiveMultiAccountSyncV69() {
  if (window.__JADE_LIVE_SYNC_V69__) return;
  window.__JADE_LIVE_SYNC_V69__ = true;

  // Force cache: 'no-store' on all window.fetch calls to /api/
  const _origFetch = window.fetch.bind(window);
  window.fetch = function(input, init) {
    try {
      const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      if (urlStr.includes("/api/")) {
        init = Object.assign({}, init || {}, { cache: "no-store" });
      }
    } catch (_) {}
    return _origFetch(input, init);
  };

  let _syncBusy = false;
  let _lastSig = "";

  function _isUserTypingOrModalOpen() {
    const el = document.activeElement;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) {
      return true;
    }
    const openModals = document.querySelectorAll(".modal:not(.hidden), .jade-modal-backdrop:not(.hidden)");
    for (const m of openModals) {
      if (m.offsetParent !== null) return true;
    }
    return false;
  }

  async function runSilentSync(forceRender) {
    if (_syncBusy || document.hidden) return;
    const tok = localStorage.getItem("jade_session_token");
    if (!tok) return;
    if (!forceRender && _isUserTypingOrModalOpen()) return;

    _syncBusy = true;
    try {
      const hdrs = { "Authorization": "Bearer " + tok, "Accept": "application/json" };
      /* JADE_V69B_TR_SLD_SYNC */
      const trDiagUrl = window.__JADE_ACTIVE_TR_NUM__ ? ("/api/transformers/" + window.__JADE_ACTIVE_TR_NUM__ + "/diagram") : "/api/transformers/1/diagram";
      const [pResp, trResp, diagResp] = await Promise.all([
        fetch("/api/panels", { headers: hdrs, cache: "no-store" }),
        fetch("/api/transformers", { headers: hdrs, cache: "no-store" }),
        fetch(trDiagUrl, { headers: hdrs, cache: "no-store" }).catch(() => null)
      ]);
      const diagJson = (diagResp && diagResp.ok) ? await diagResp.json() : null;
      if (!pResp.ok) return;
      const pJson = await pResp.json();
      const trJson = trResp.ok ? await trResp.json() : {};

      let pendJson = null;
      const adminBox = document.getElementById("admin-workspace");
      const isAdminVisible = adminBox && !adminBox.classList.contains("hidden");
      if (isAdminVisible) {
        const pendResp = await fetch("/api/approvals/pending", { headers: hdrs, cache: "no-store" });
        if (pendResp.ok) pendJson = await pendResp.json();
      }

      const newSig = JSON.stringify({
        p: pJson.panels || [],
        t: trJson.transformers || [],
        a: pendJson,
        d: diagJson ? diagJson.nodes || diagJson : null
      });

      if (forceRender || (_lastSig && newSig !== _lastSig)) {
        _lastSig = newSig;
        // Trigger full UI refresh through main app loader if exposed, or dispatch custom refresh
        if (typeof window.jadeForceOperationalRefreshV69 === "function") {
          await window.jadeForceOperationalRefreshV69();
        }
      } else if (!_lastSig) {
        _lastSig = newSig;
      }
    } catch (_) {
    } finally {
      _syncBusy = false;
    }
  }

  setInterval(() => runSilentSync(false), 12000);
  window.addEventListener("focus", () => runSilentSync(true));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) runSilentSync(true);
  });
})();


/* === JADE_V76_AUTO_OFFLINE_FLUSH_AND_ADMIN_LIVE_ALERT === */
(function setupJadeAutoOfflineAndAdminApprovalWatcherV76() {
  if (window.__JADE_V76_WATCHER__) return;
  window.__JADE_V76_WATCHER__ = true;

  // 1) Auto-flush offline queue immediately when Wi-Fi / network returns or tab becomes active
  window.addEventListener("online", function () {
    setTimeout(function () {
      if (typeof window.syncOfflineQueueNow === "function") window.syncOfflineQueueNow(true);
    }, 800);
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && typeof window.syncOfflineQueueNow === "function") {
      setTimeout(function () { window.syncOfflineQueueNow(true); }, 900);
    }
  });

  setInterval(function () {
    try {
      const q = JSON.parse(localStorage.getItem("jade_offline_queue") || "[]");
      if (q.length > 0 && typeof window.syncOfflineQueueNow === "function") {
        window.syncOfflineQueueNow(true);
      }
    } catch (_) {}
  }, 12000);

  // 2) Live Admin Pending-Approvals Banner & Toast whenever a technician submits an item
  const st = document.createElement("style");
  st.textContent = `
    #jade-admin-live-approvals-bar-v76 {
      position: sticky;
      top: 4px;
      z-index: 9985;
      margin: 6px 12px;
      padding: 10px 14px;
      border-radius: 12px;
      background: linear-gradient(90deg, #1E3A8A, #1D4ED8);
      color: #FFFFFF;
      border: 1.5px solid #60A5FA;
      box-shadow: 0 6px 18px rgba(30, 58, 138, 0.35);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 13px;
      font-weight: 800;
    }
    #jade-admin-live-approvals-bar-v76.hidden { display: none !important; }
    .jade-adm-appr-jump-btn-v76 {
      background: #F59E0B;
      color: #0F172A;
      border: none;
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 900;
      cursor: pointer;
      white-space: nowrap;
    }
  `;
  document.head.appendChild(st);

  function ensureAdminApprovalBar() {
    let bar = document.getElementById("jade-admin-live-approvals-bar-v76");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "jade-admin-live-approvals-bar-v76";
      bar.className = "hidden";
      bar.innerHTML = `
        <span id="jade-adm-appr-txt-v76"></span>
        <button type="button" class="jade-adm-appr-jump-btn-v76" id="jade-adm-appr-btn-v76">مراجعة الآن</button>
      `;
      const shell = document.getElementById("app-shell") || document.body;
      shell.insertBefore(bar, shell.firstChild);
      document.getElementById("jade-adm-appr-btn-v76").onclick = function () {
        if (typeof window.switchTab === "function") window.switchTab("settings");
        setTimeout(function () {
          const box = document.getElementById("admin-pending-list") || document.getElementById("pending-total-num");
          if (box && box.scrollIntoView) box.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 220);
      };
    }
    return bar;
  }

  let _lastPendingSig = null;
  let _lastPendingCount = 0;
  let _admPollBusy = false;

  async function pollAdminLiveApprovalsV76() {
    if (_admPollBusy || document.hidden) return;
    const tok = localStorage.getItem("jade_session_token");
    if (!tok) {
      const existing = document.getElementById("jade-admin-live-approvals-bar-v76");
      if (existing) existing.classList.add("hidden");
      _lastPendingSig = null;
      _lastPendingCount = 0;
      return;
    }

    _admPollBusy = true;
    try {
      const r = await window.fetch("/api/approvals/live-summary", {
        headers: { "Authorization": "Bearer " + tok, "Accept": "application/json" },
        cache: "no-store"
      });
      if (!r.ok) return;
      const d = await r.json();
      const bar = ensureAdminApprovalBar();

      if (!d || !d.is_admin || !d.total_pending) {
        bar.classList.add("hidden");
        if (_lastPendingCount > 0 && d && d.is_admin && typeof window.jadeForceOperationalRefreshV69 === "function") {
          window.jadeForceOperationalRefreshV69();
        }
        _lastPendingCount = 0;
        _lastPendingSig = "";
        return;
      }

      const lg = (localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
      const latestItem = (d.items && d.items[0] && d.items[0].summary) ? d.items[0].summary : "";
      const txtEl = document.getElementById("jade-adm-appr-txt-v76");
      const btnEl = document.getElementById("jade-adm-appr-btn-v76");
      bar.style.direction = lg === "ar" ? "rtl" : "ltr";

      if (lg === "tr") {
        txtEl.textContent = `🔔 Onay bekleyen (${d.total_pending}) teknisyen işlemi var${latestItem ? " — " + latestItem : ""}`;
        btnEl.textContent = "Şimdi İncele";
      } else if (lg === "en") {
        txtEl.textContent = `🔔 (${d.total_pending}) pending technician submission(s)${latestItem ? " — " + latestItem : ""}`;
        btnEl.textContent = "Review Now";
      } else {
        txtEl.textContent = `🔔 بانتظار موافقتك (${d.total_pending}) عملية من الفنيين${latestItem ? " — آخرها: " + latestItem : ""}`;
        btnEl.textContent = "مراجعة واعتماد";
      }
      bar.classList.remove("hidden");

      // Fire instant toast & refresh Admin Pending list when a brand-new technician submission arrives!
      if (_lastPendingSig !== null && d.signature !== _lastPendingSig) {
        if (d.total_pending > _lastPendingCount && typeof window.showToast === "function") {
          window.showToast(`🔔 وصل طلب موافقة جديد: ${latestItem || d.total_pending}`);
        }
        if (typeof window.jadeForceOperationalRefreshV69 === "function") {
          window.jadeForceOperationalRefreshV69();
        }
      }
      _lastPendingSig = d.signature;
      _lastPendingCount = d.total_pending;
    } catch (_) {
    } finally {
      _admPollBusy = false;
    }
  }

  setInterval(pollAdminLiveApprovalsV76, 6000);
  setTimeout(pollAdminLiveApprovalsV76, 1500);
})();

