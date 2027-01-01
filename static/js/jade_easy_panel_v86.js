/* JADE_CAIRO_PANELS v87 - Fixed & Polished Easy Hierarchical Panel Creation + Live Pro QR Sticker */
(function () {
  "use strict";

  const TYPE_OPTIONS_META = [
    { num: 1, key: "main_tr",  ico: "⚡", title: "1. لوحة رئيسية للمحول",          sub: "نقطة البداية للمحول المختار" },
    { num: 2, key: "dist_in",  ico: "🏢", title: "2. لوحة توزيع داخل غرفة المحول",  sub: "تُربط على قاطع مسجل في اللوحة الرئيسية للمحول" },
    { num: 3, key: "dist_out", ico: "🏭", title: "3. لوحة توزيع خارج غرفة المحول", sub: "تُربط على قاطع مسجل في لوحة المحول الرئيسية أو لوحة توزيع" },
    { num: 4, key: "sub",      ico: "🎛️", title: "4. لوحة فرعية",                  sub: "تُربط على قاطع مسجل في لوحة توزيع (داخل أو خارج الغرفة)" },
    { num: 5, key: "other",    ico: "✍️", title: "5. أخرى (مع كتابة نوعها)",       sub: "تُربط على قاطع مسجل في لوحة فرعية أو لوحة توزيع حتى المحول تلقائياً" }
  ];

  const st86 = {
    loading: false,
    saving: false,
    serverData: null,
    tr2TapCode: "",
    tr2TapNum: "",
    trNum: null,
    typeKey: "",
    customType: "",
    parentPanelCode: "",
    parentBreakerCode: "",
    name: "",
    panelCode: "",
    codeTouched: false,
    mainBreakerRating: "",
    ampTouched: false,
    hall: "",
    floor: "الدور الأرضي",
    department: "",
    showExtraSpecs: false,
    showQuickAddParentBrk: false,
    outgoingBreakers: [],
    extPhotos: [],
    intPhotos: [],
    createdResult: null,
    liveQrStickerUrl: ""
  };

  let qrPreviewTimer = null;

  function bridge() { return window.__JADE_BRIDGE__ || null; }
  function appState() { const b = bridge(); return b ? b.getState() : (window.state || {}); }

  function canCreatePanelNow() {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.canCreatePanel === "function") {
      return window.JADE_RBAC.canCreatePanel();
    }
    const st = appState();
    const me = (st && st.me) || window.__JADE_ME__;
    if (!me) return true;
    if (me.role === "admin") return true;
    if (me.role === "visitor") return false;
    const perms = Array.isArray(me.permissions) ? me.permissions : [];
    return perms.includes("create_panel") || perms.includes("add_panel");
  }

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSessionToken() {
    const st = appState();
    return (st && st.token) || localStorage.getItem("jade_session_token") || "";
  }

  // Direct window.fetch with guaranteed Content-Type: application/json & Bearer token!
  async function apiJsonDirect(url, method, payloadObj) {
    const tok = getSessionToken();
    const headers = {
      "Accept": "application/json",
      "Content-Type": "application/json"
    };
    if (tok) {
      headers["Authorization"] = "Bearer " + tok;
      headers["X-Session-Token"] = tok;
    }
    const init = {
      method: method || "GET",
      headers,
      cache: "no-store"
    };
    if (payloadObj !== undefined && method !== "GET") {
      init.body = JSON.stringify(payloadObj);
    }
    const r = await window.fetch(url, init);
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  }

  function toast(msg) {
    if (typeof window.showToast === "function") window.showToast(msg);
  }

  function installTypeLabelsV86() {
    if (!window.JADE_I18N) return;
    const map = {
      "ptype_لوحة رئيسية للمحول": { ar: "لوحة رئيسية للمحول", tr: "Trafo Ana Panosu", en: "Main Transformer Panel" },
      "ptype_لوحة توزيع داخل غرفة المحول": { ar: "لوحة توزيع داخل غرفة المحول", tr: "Trafo Odası İçi Dağıtım Panosu", en: "Dist. Panel (Inside TR Room)" },
      "ptype_لوحة توزيع خارج غرفة المحول": { ar: "لوحة توزيع خارج غرفة المحول", tr: "Trafo Odası Dışı Dağıtım Panosu", en: "Dist. Panel (Outside TR Room)" },
      "ptype_لوحة فرعية": { ar: "لوحة فرعية", tr: "Tali Pano", en: "Sub Panel" }
    };
    Object.keys(map).forEach((k) => {
      if (window.JADE_I18N.ar) window.JADE_I18N.ar[k] = map[k].ar;
      if (window.JADE_I18N.tr) window.JADE_I18N.tr[k] = map[k].tr;
      if (window.JADE_I18N.en) window.JADE_I18N.en[k] = map[k].en;
    });
  }

  function injectStylesV86() {
    if (document.getElementById("jade-easy-panel-v86-css")) return;
    const st = document.createElement("style");
    st.id = "jade-easy-panel-v86-css";
    st.textContent = `
      .jep86-backdrop {
        position: fixed; inset: 0; z-index: 99500;
        background: rgba(10, 28, 58, 0.68);
        display: flex; align-items: flex-end; justify-content: center;
        backdrop-filter: blur(2px); direction: rtl;
      }
      .jep86-backdrop.hidden { display: none !important; }
      .jep86-sheet {
        width: 100%; max-width: 600px; max-height: 94vh;
        background: #F4F7FC; border-radius: 22px 22px 0 0;
        display: flex; flex-direction: column; overflow: hidden;
        box-shadow: 0 -12px 40px rgba(15, 23, 42, 0.35);
      }
      @media (min-width: 640px) {
        .jep86-backdrop { align-items: center; padding: 16px; }
        .jep86-sheet { border-radius: 22px; max-height: 90vh; }
      }
      .jep86-hdr {
        background: linear-gradient(135deg, #0A4D9C, #00357A);
        color: #FFFFFF; padding: 14px 16px;
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
      }
      .jep86-hdr h3 { margin: 0; font-size: 16px; font-weight: 900; color: #FFF; }
      .jep86-close {
        border: none; background: rgba(255,255,255,0.16); color: #FFF;
        width: 34px; height: 34px; border-radius: 50%; font-size: 17px;
        font-weight: 900; cursor: pointer;
      }
      .jep86-body { padding: 14px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 12px; scroll-behavior: smooth; }
      .jep86-ftr {
        background: #FFFFFF; border-top: 1px solid #DCE5F2;
        padding: 11px 14px; display: flex; gap: 9px;
      }
      .jep86-card {
        background: #FFFFFF; border: 1.5px solid #DCE7F7;
        border-radius: 16px; padding: 13px;
        box-shadow: 0 2px 8px rgba(15, 41, 74, 0.04);
      }
      .jep86-step-title {
        display: flex; align-items: center; gap: 8px;
        font-size: 14.2px; font-weight: 900; color: #0F294A; margin-bottom: 10px;
      }
      .jep86-step-num {
        width: 25px; height: 25px; border-radius: 50%;
        background: #0A4D9C; color: #FFF; font-size: 12.5px; font-weight: 900;
        display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
      }
      .jep86-tr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
      .jep86-tr-btn {
        border: 1.8px solid #CBD9EE; background: #F8FAFE; border-radius: 13px;
        padding: 10px 6px; text-align: center; cursor: pointer; transition: all 0.14s ease;
      }
      .jep86-tr-btn.active {
        border-color: #005CE6; background: linear-gradient(135deg, #EFF6FF, #DBEAFE);
        box-shadow: 0 3px 10px rgba(0, 92, 230, 0.18);
      }
      .jep86-tr-btn:disabled { opacity: 0.42; cursor: not-allowed; }
      .jep86-tr-main { font-size: 14px; font-weight: 900; color: #0F294A; }
      .jep86-tr-sub { font-size: 10.6px; color: #475569; margin-top: 2px; font-weight: 700; }
      .jep86-type-list { display: flex; flex-direction: column; gap: 7px; }
      .jep86-type-card {
        border: 1.8px solid #DCE7F7; background: #F8FAFE; border-radius: 13px;
        padding: 10px 12px; display: flex; align-items: center; justify-content: space-between;
        gap: 10px; cursor: pointer; text-align: right; transition: all 0.14s ease;
      }
      .jep86-type-card.active {
        border-color: #005CE6; background: #EFF6FF;
        box-shadow: 0 3px 10px rgba(0, 92, 230, 0.14);
      }
      .jep86-type-card.locked {
        background: #F8FAFC; border-color: #E2E8F0; opacity: 0.72;
      }
      .jep86-pill-ok {
        font-size: 10.8px; font-weight: 800; background: #DCFCE7; color: #15803D;
        border: 1px solid #86EFAC; padding: 3px 8px; border-radius: 999px; white-space: nowrap;
      }
      .jep86-pill-lock {
        font-size: 10.6px; font-weight: 800; background: #FEF3C7; color: #B45309;
        border: 1px solid #FDE68A; padding: 3px 8px; border-radius: 999px; white-space: nowrap;
      }
      .jep86-brk-grid { display: flex; flex-direction: column; gap: 7px; margin-top: 8px; }
      .jep86-brk-card {
        border: 1.8px solid #DCE7F7; background: #FFFFFF; border-radius: 12px;
        padding: 9px 11px; cursor: pointer; transition: all 0.14s ease;
      }
      .jep86-brk-card.active {
        border-color: #059669; background: #ECFDF5;
        box-shadow: 0 3px 10px rgba(5, 150, 105, 0.15);
      }
      .jep86-chain-preview {
        background: linear-gradient(135deg, #ECFDF5, #F0FDF4);
        border: 1.5px solid #6EE7B7; border-radius: 12px;
        padding: 10px 12px; margin-top: 10px; font-size: 12.4px; color: #065F46;
      }
      .jep86-err {
        background: #FEF2F2; border: 1.5px solid #FCA5A5; color: #B91C1C;
        border-radius: 12px; padding: 10px 12px; font-size: 12.6px; font-weight: 800;
      }
      .jep86-btn-pri {
        flex: 1; background: linear-gradient(135deg, #005CE6, #0A4D9C); color: #FFF;
        border: none; border-radius: 13px; padding: 12px 16px; font-size: 14px;
        font-weight: 900; cursor: pointer;
      }
      .jep86-btn-pri:disabled { opacity: 0.55; cursor: not-allowed; }
      .jep86-btn-sec {
        background: #F1F5F9; color: #334155; border: 1px solid #CBD5E1;
        border-radius: 13px; padding: 12px 16px; font-size: 13.5px;
        font-weight: 800; cursor: pointer;
      }
      .jep86-mini-btn {
        background: #EFF6FF; color: #0A4D9C; border: 1px solid #93C5FD;
        border-radius: 9px; padding: 6px 10px; font-size: 11.8px;
        font-weight: 800; cursor: pointer;
      }
    `;
    document.head.appendChild(st);
  }

  function ensureModalDomV86() {
    injectStylesV86();
    let el = document.getElementById("jade-easy-create-modal-v86");
    if (el) return el;
    el = document.createElement("div");
    el.id = "jade-easy-create-modal-v86";
    el.className = "jep86-backdrop hidden";
    el.innerHTML = `
      <div class="jep86-sheet" onclick="event.stopPropagation()">
        <div class="jep86-hdr">
          <div>
            <h3 id="jep86-title">⚡ إنشاء لوحة جديدة (ربط تلقائي بالمحول)</h3>
            <div style="font-size:11.2px;opacity:0.88;margin-top:2px;">اختر المحول ⬅ نوع اللوحة ⬅ القاطع المغذي ويتم ربط المسار أوتوماتيك</div>
          </div>
          <button type="button" class="jep86-close" onclick="jep86CloseModal()" title="إغلاق">&times;</button>
        </div>
        <div class="jep86-body" id="jep86-body"></div>
        <div class="jep86-ftr" id="jep86-ftr"></div>
      </div>
    `;
    document.body.appendChild(el);
    return el;
  }

  function resetDraftState(presetTrNum) {
    st86.saving = false;
    st86.trNum = (presetTrNum && presetTrNum >= 1 && presetTrNum <= 6) ? Number(presetTrNum) : null;
    st86.tr2TapCode = "";
    st86.tr2TapNum = "";
    st86.typeKey = "";
    st86.customType = "";
    st86.parentPanelCode = "";
    st86.parentBreakerCode = "";
    st86.name = "";
    st86.panelCode = "";
    st86.codeTouched = false;
    st86.mainBreakerRating = "";
    st86.ampTouched = false;
    st86.hall = "";
    st86.floor = "الدور الأرضي";
    st86.department = "";
    st86.showExtraSpecs = false;
    st86.showQuickAddParentBrk = false;
    st86.outgoingBreakers = [];
    st86.extPhotos = [];
    st86.intPhotos = [];
    st86.createdResult = null;
    st86.liveQrStickerUrl = "";
  }

  function showError(msg, focusElId) {
    const box = document.getElementById("jep86-err-banner");
    if (!box) {
      toast(msg);
      return;
    }
    if (!msg) {
      box.classList.add("hidden");
      box.textContent = "";
    } else {
      box.textContent = "⚠️ " + msg;
      box.classList.remove("hidden");
      if (focusElId) {
        const fEl = document.getElementById(focusElId);
        if (fEl) {
          fEl.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(() => { try { fEl.focus(); } catch (_) {} }, 160);
          return;
        }
      }
      box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function scrollStepIntoView(cardId, focusInpId) {
    setTimeout(() => {
      const el = document.getElementById(cardId);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      if (focusInpId) {
        setTimeout(() => {
          const inp = document.getElementById(focusInpId);
          if (inp && !inp.value) { try { inp.focus(); } catch (_) {} }
        }, 240);
      }
    }, 60);
  }

  function currentTrInfo() {
    if (!st86.serverData || !st86.trNum) return null;
    const map = st86.serverData.transformers || {};
    return map[String(st86.trNum)] || null;
  }

  function currentTypeOptionInfo() {
    const tr = currentTrInfo();
    if (!tr || !st86.typeKey) return null;
    return (tr.type_options || []).find((o) => o.key === st86.typeKey) || null;
  }

  function eligibleParentsForCurrentType() {
    const tr = currentTrInfo();
    const opt = currentTypeOptionInfo();
    if (!tr || !opt || !opt.requires_parent_group) return [];
    const byGrp = tr.parents_by_group || {};
    return byGrp[opt.requires_parent_group] || [];
  }

  function selectedParentObj() {
    const list = eligibleParentsForCurrentType();
    return list.find((p) => p.panel_code === st86.parentPanelCode) || null;
  }

  function selectedBreakerObj() {
    const par = selectedParentObj();
    if (!par) return null;
    return (par.outgoing_breakers || []).find((b) => b.code === st86.parentBreakerCode) || null;
  }

  function syncSmartDefaultsOnSelectionChange() {
    const tr = currentTrInfo();
    const opt = currentTypeOptionInfo();
    if (!tr || !opt) return;

    if (!st86.codeTouched && opt.suggested_code) {
      st86.panelCode = opt.suggested_code;
    }

    if (opt.requires_parent_group) {
      const parents = eligibleParentsForCurrentType();
      if (parents.length === 1 && !st86.parentPanelCode) {
        st86.parentPanelCode = parents[0].panel_code;
      } else if (!parents.some((p) => p.panel_code === st86.parentPanelCode)) {
        st86.parentPanelCode = parents.length === 1 ? parents[0].panel_code : "";
        st86.parentBreakerCode = "";
      }
      const par = selectedParentObj();
      if (par) {
        const brks = par.outgoing_breakers || [];
        if (!brks.some((b) => b.code === st86.parentBreakerCode)) {
          st86.parentBreakerCode = brks.length === 1 ? brks[0].code : "";
        }
        const brk = selectedBreakerObj();
        if (brk && brk.rating && !st86.ampTouched) {
          st86.mainBreakerRating = brk.rating;
        }
      }
    } else {
      st86.parentPanelCode = "";
      st86.parentBreakerCode = "";
      if (!st86.ampTouched && !st86.mainBreakerRating) {
        st86.mainBreakerRating = "3P / ACB / 1600A";
      }
    }

    if (!st86.hall) {
      if (st86.typeKey === "main_tr" || st86.typeKey === "dist_in") {
        st86.hall = `غرفة محول ${st86.trNum}`;
      } else {
        const par = selectedParentObj();
        st86.hall = (par && par.hall) || "";
      }
    }
    if (!st86.department) {
      const par = selectedParentObj();
      const titleParts = String(tr.title_ar || "").split("-");
      st86.department = (par && par.department) || (titleParts[1] ? titleParts[1].trim() : `محول ${st86.trNum}`);
    }
  }

  function captureLiveDomInputs() {
    const capture = (id, prop) => {
      const el = document.getElementById(id);
      if (el) st86[prop] = el.value;
    };
    capture("jep86-inp-custom-type", "customType");
    capture("jep86-inp-name", "name");
    capture("jep86-inp-code", "panelCode");
    capture("jep86-inp-mbrk", "mainBreakerRating");
    capture("jep86-inp-hall", "hall");
    capture("jep86-inp-floor", "floor");
    capture("jep86-inp-dept", "department");
  }

  // ==================== PRO QR STICKER GENERATION & LIVE PREVIEW ====================
  async function generateProQrStickerUrl(panelCode, panelName, trNum, hallName) {
    const cleanCode = String(panelCode || "").trim();
    if (!cleanCode) return "";
    const qrVal = "JADE-QR:" + cleanCode;
    const rawPreviewUrl = `/api/qr-preview.png?code=${encodeURIComponent(cleanCode)}&qr=${encodeURIComponent(qrVal)}&name=${encodeURIComponent(panelName || cleanCode)}&t=${Date.now()}`;
    if (typeof window.__JADE_BUILD_PRO_QR_STICKER__ === "function") {
      try {
        const locTxt = [trNum ? `محول ${trNum}` : "", hallName || ""].filter(Boolean).join(" | ");
        return await window.__JADE_BUILD_PRO_QR_STICKER__(rawPreviewUrl, {
          panelCode: cleanCode,
          panelName: panelName || cleanCode,
          locationOrTr: locTxt,
          qrValue: qrVal
        });
      } catch (_) {}
    }
    return rawPreviewUrl;
  }

  function scheduleLiveQrPreviewUpdate() {
    if (qrPreviewTimer) clearTimeout(qrPreviewTimer);
    const code = String(st86.panelCode || "").trim();
    const valEl = document.getElementById("jep86-qr-val-txt");
    const stEl = document.getElementById("jep86-qr-status-txt");
    const imgEl = document.getElementById("jep86-qr-thumb-img");
    const phEl = document.getElementById("jep86-qr-thumb-ph");
    const actEl = document.getElementById("jep86-qr-live-btns");

    if (valEl) valEl.textContent = code ? ("JADE-QR:" + code) : "JADE-QR:---";
    if (!code) {
      if (imgEl) imgEl.style.display = "none";
      if (phEl) phEl.style.display = "block";
      if (stEl) { stEl.style.color = "#475569"; stEl.textContent = "اكتب كود اللوحة لتوليد ملصق الباركود فوراً"; }
      if (actEl) actEl.classList.add("hidden");
      return;
    }

    if (stEl) { stEl.style.color = "#0A4D9C"; stEl.textContent = "جاري توليد ملصق الباركود الاحترافي..."; }
    qrPreviewTimer = setTimeout(async () => {
      const url = await generateProQrStickerUrl(code, st86.name || code, st86.trNum, st86.hall);
      st86.liveQrStickerUrl = url;
      const curImg = document.getElementById("jep86-qr-thumb-img");
      const curPh = document.getElementById("jep86-qr-thumb-ph");
      const curSt = document.getElementById("jep86-qr-status-txt");
      const curAct = document.getElementById("jep86-qr-live-btns");
      if (curImg && url) {
        curImg.onload = () => {
          curImg.style.display = "block";
          if (curPh) curPh.style.display = "none";
          if (curSt) { curSt.style.color = "#059669"; curSt.textContent = "✓ ملصق QR جاهز ومفعل للمسح والطباعة"; }
          if (curAct) curAct.classList.remove("hidden");
        };
        curImg.src = url;
      }
    }, 200);
  }

  window.jep86DownloadProQr = async function (explicitCode, explicitName) {
    captureLiveDomInputs();
    const code = String(explicitCode || st86.panelCode || "").trim();
    if (!code) return;
    const name = String(explicitName || st86.name || code).trim();
    const stickerUrl = await generateProQrStickerUrl(code, name, st86.trNum, st86.hall);
    if (!stickerUrl) return;
    const a = document.createElement("a");
    a.href = stickerUrl;
    a.download = "JADE_QR_" + code.replace(/[^a-zA-Z0-9_-]+/g, "_") + ".png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  window.jep86PrintProQr = async function (explicitCode, explicitName) {
    captureLiveDomInputs();
    const code = String(explicitCode || st86.panelCode || "").trim();
    if (!code) return;
    const name = String(explicitName || st86.name || code).trim();
    const stickerUrl = await generateProQrStickerUrl(code, name, st86.trNum, st86.hall);
    if (!stickerUrl) return;
    const w = window.open("", "_blank");
    if (!w) {
      if (typeof window.jadeOpenUnifiedQrCard === "function") window.jadeOpenUnifiedQrCard(code);
      return;
    }
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>QR ${esc(code)}</title><style>@page{margin:8mm;}body{margin:0;display:flex;justify-content:center;align-items:center;min-height:95vh;background:#fff;font-family:sans-serif;}img{max-width:92mm;width:100%;height:auto;border-radius:8px;}</style></head><body><img src="${stickerUrl}" onload="setTimeout(()=>window.print(),250)"></body></html>`);
    w.document.close();
  };

  async function loadHierarchyData(forceSpinner) {
    if (forceSpinner) {
      st86.loading = true;
      renderModalV86();
    }
    const res = await apiJsonDirect("/api/panels/hierarchy-options-v86", "GET");
    st86.loading = false;
    if (!res || !res.ok || !res.data || !res.data.ok) {
      st86.serverData = null;
      renderModalV86((res && res.data && res.data.error) || "تعذر تحميل بيانات المحولات واللوحات");
      return;
    }
    st86.serverData = res.data;
    const authTrs = res.data.authorized_transformers || [];
    if (st86.trNum && !authTrs.includes(st86.trNum)) {
      st86.trNum = authTrs[0] || null;
    }
    syncSmartDefaultsOnSelectionChange();
    renderModalV86();
  }

  function renderSuccessScreenV86() {
    const res = st86.createdResult;
    const p = res.panel || {};
    const shared = Array.isArray(res.shared_breaker_panels) ? res.shared_breaker_panels : [];
    const stickerSrc = st86.liveQrStickerUrl || `/api/qr-preview.png?code=${encodeURIComponent(p.panel_code)}&qr=${encodeURIComponent(p.qr_code_value || ("JADE-QR:" + p.panel_code))}&name=${encodeURIComponent(p.name || p.panel_code)}`;

    return `
      <div class="jep86-card" style="background:#ECFDF5;border-color:#6EE7B7;text-align:center;">
        <div style="font-size:16.5px;font-weight:900;color:#065F46;">✅ تم حفظ اللوحة وتفعيل رمز QR وربط المسار بنجاح!</div>
        <div style="font-size:13.5px;font-weight:800;color:#047857;margin-top:4px;">${esc(p.name)} — <span dir="ltr">${esc(p.panel_code)}</span></div>
        <div style="font-size:12px;color:#065F46;margin-top:7px;background:#FFFFFF;border:1px solid #A7F3D0;border-radius:10px;padding:8px 10px;">
          <strong>⚡ مسار التغذية المربوط أوتوماتيك حتى المحول:</strong><br>${esc(res.chain_text_ar || "")}
        </div>
        ${shared.length > 1 ? `
          <div style="font-size:11.8px;color:#1E40AF;margin-top:6px;background:#EFF6FF;border:1px solid #93C5FD;border-radius:10px;padding:6px 10px;font-weight:800;">
            🔌 نفس خروج القاطع يغذي حالياً (${shared.length}) لوحات مشتركة: ${esc(shared.join(" ، "))}
          </div>
        ` : ""}
      </div>

      <div class="jep86-card" style="text-align:center;">
        <div style="font-size:13.8px;font-weight:900;color:#0A4D9C;margin-bottom:8px;">ملصق الباركود الاحترافي للوحة (جاهز للمسح والطباعة)</div>
        <div style="display:inline-flex;align-items:center;justify-content:center;background:#FFF;border:2px solid #DCE7F7;border-radius:14px;padding:8px;max-width:250px;margin:0 auto 10px;box-shadow:0 4px 14px rgba(10,77,156,0.08);">
          <img id="jep86-final-qr-img" src="${esc(stickerSrc)}" alt="QR Sticker" style="max-width:100%;height:auto;border-radius:8px;">
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="jep86-mini-btn" style="background:#005CE6;color:#FFF;border-color:#005CE6;padding:10px;" onclick="jep86DownloadProQr('${esc(p.panel_code)}','${esc(p.name)}')">⬇ تحميل ملصق PNG</button>
          <button type="button" class="jep86-mini-btn" style="background:#EA580C;color:#FFF;border-color:#EA580C;padding:10px;" onclick="jep86PrintProQr('${esc(p.panel_code)}','${esc(p.name)}')">🖨 طباعة الملصق</button>
        </div>
      </div>
    `;
  }

  function renderModalV86(initialErr) {
    const bodyEl = document.getElementById("jep86-body");
    const ftrEl = document.getElementById("jep86-ftr");
    if (!bodyEl || !ftrEl) return;

    if (st86.loading) {
      bodyEl.innerHTML = `<div class="jep86-card" style="text-align:center;padding:30px 14px;font-weight:800;color:#0A4D9C;">⏳ جاري تحميل المحولات والقواطع المسجلة...</div>`;
      ftrEl.innerHTML = `<button type="button" class="jep86-btn-sec" style="width:100%;" onclick="jep86CloseModal()">إغلاق</button>`;
      return;
    }

    if (st86.createdResult) {
      const createdCode = (st86.createdResult.panel && st86.createdResult.panel.panel_code) || "";
      const sameTr = st86.trNum;
      bodyEl.innerHTML = renderSuccessScreenV86();
      ftrEl.innerHTML = `
        <button type="button" class="jep86-btn-pri" onclick="jep86OpenCreatedPanel('${esc(createdCode)}')">فتح صفحة اللوحة الآن</button>
        <button type="button" class="jep86-btn-sec" onclick="jep86CreateAnotherOnSameTr(${Number(sameTr || 1)})">+ لوحة أخرى على محول ${Number(sameTr || 1)}</button>
      `;
      return;
    }

    const data = st86.serverData || { transformers: {}, authorized_transformers: [], saved_lookups: {} };
    const trsMap = data.transformers || {};
    const lookups = data.saved_lookups || {};

    // STEP 1: Transformer 1..6
    const trTilesHtml = [1, 2, 3, 4, 5, 6].map((n) => {
      const tInfo = trsMap[String(n)] || { authorized: true, total_panels: 0 };
      const active = st86.trNum === n;
      const dis = tInfo.authorized === false;
      return `
        <button type="button" class="jep86-tr-btn ${active ? "active" : ""}" ${dis ? "disabled" : ""} onclick="jep86SelectTr(${n})">
          <div class="jep86-tr-main">${esc(tInfo.label_short_ar || ("محول " + n))} <span dir="ltr" style="font-size:10.5px;color:#0D6EFD;">(TR-${n})</span></div>
          <div class="jep86-tr-sub">${dis ? "خارج النطاق" : `${tInfo.sub_ar ? esc(tInfo.sub_ar) + " • " : ""}${tInfo.total_panels || 0} لوحة`}</div>
        </button>
      `;
    }).join("");

    let html = `
      <div id="jep86-err-banner" class="jep86-err ${initialErr ? "" : "hidden"}">${initialErr ? "⚠️ " + esc(initialErr) : ""}</div>

      <div class="jep86-card" id="jep86-step-card-1">
        <div class="jep86-step-title">
          <span class="jep86-step-num">1</span>
          <span>ما هو رقم المحول؟</span>
        </div>
        <div class="jep86-tr-grid">${trTilesHtml}</div>
      </div>
    `;

    // STEP 2: Panel Type 1..5
    const trInfo = currentTrInfo();
    if (trInfo) {
      const optsByKey = {};
      (trInfo.type_options || []).forEach((o) => { optsByKey[o.key] = o; });

      const typeCardsHtml = TYPE_OPTIONS_META.map((m) => {
        const srv = optsByKey[m.key] || { unlocked: m.key === "main_tr", eligible_parents_count: 0, lock_reason_ar: "" };
        const isAct = st86.typeKey === m.key;
        const locked = !srv.unlocked;
        const badgeHtml = m.key === "main_tr"
          ? `<span class="jep86-pill-ok">مباشر على محول ${st86.trNum}</span>`
          : (locked
              ? `<span class="jep86-pill-lock">🔒 غير متاح بعد</span>`
              : `<span class="jep86-pill-ok">✓ متاح (${srv.eligible_parents_count} لوحة)</span>`);

        return `
          <button type="button" class="jep86-type-card ${isAct ? "active" : ""} ${locked ? "locked" : ""}" onclick="jep86SelectType('${m.key}')">
            <div style="flex:1;">
              <div style="font-size:13.6px;font-weight:900;color:#0F294A;">${m.ico} ${esc(m.title)}</div>
              <div style="font-size:11.3px;color:#475569;margin-top:2px;">${esc(m.sub)}</div>
            </div>
            ${badgeHtml}
          </button>
        `;
      }).join("");

      const savedCustomTypes = Array.isArray(lookups.custom_panel_types) ? lookups.custom_panel_types : [];
      const customChips = savedCustomTypes.length
        ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">` +
            savedCustomTypes.slice(0, 8).map((ct) =>
              `<button type="button" class="jep86-mini-btn" onclick="jep86PickCustomTypeChip('${esc(ct)}')">${esc(ct)}</button>`
            ).join("") +
          `</div>`
        : "";

      html += `
        <div class="jep86-card" id="jep86-step-card-2">
          <div class="jep86-step-title">
            <span class="jep86-step-num">2</span>
            <span>ما نوع اللوحة؟ (على محول ${st86.trNum})</span>
          </div>
          <div class="jep86-type-list">${typeCardsHtml}</div>
          ${st86.typeKey === "other" ? `
            <div style="margin-top:10px;padding-top:10px;border-top:1px dashed #CBD5E1;">
              <label style="display:block;font-size:12.5px;font-weight:800;color:#0F294A;margin-bottom:5px;">✍️ اكتب نوع اللوحة (مسمى أخرى) *</label>
              <input id="jep86-inp-custom-type" type="text" class="jw-inp" placeholder="مثال: لوحة ماكينة، لوحة تكييف، لوحة إنارة..." value="${esc(st86.customType)}" oninput="jep86OnFieldInput('customType', this.value)">
              ${customChips}
            </div>
          ` : ""}
        </div>
      `;
    }

    // STEP 3: Parent Panel & Pre-Registered Outgoing Breaker (for Options 2..5)
    const curOpt = currentTypeOptionInfo();
    if (trInfo && curOpt && curOpt.unlocked) {
      if (curOpt.requires_parent_group) {
        const parents = eligibleParentsForCurrentType();
        const parObj = selectedParentObj();
        const brks = (parObj && parObj.outgoing_breakers) || [];
        const selBrk = selectedBreakerObj();

        const parentSelectHtml = `
          <div style="margin-bottom:10px;">
            <label style="display:block;font-size:12.4px;font-weight:800;color:#0F294A;margin-bottom:5px;">اختر «${esc(curOpt.requires_parent_label_ar)}» المغذية *</label>
            <select class="jw-select" onchange="jep86SelectParentPanel(this.value)">
              <option value="">-- اختر اللوحة المغذية (${parents.length} متاحة) --</option>
              ${parents.map((p) => `<option value="${esc(p.panel_code)}" ${st86.parentPanelCode === p.panel_code ? "selected" : ""}>${esc(p.panel_code)} — ${esc(p.name)} [${esc(p.panel_type)}] (${p.breakers_count} قاطع مسجل)</option>`).join("")}
            </select>
          </div>
        `;

        let breakersSectionHtml = "";
        if (parObj) {
          if (brks.length > 0) {
            breakersSectionHtml = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                <label style="font-size:12.4px;font-weight:800;color:#0F294A;">اختر القاطع المغذي المسجل مسبقاً في (${esc(parObj.panel_code)}) *</label>
                <button type="button" class="jep86-mini-btn" onclick="jep86ToggleQuickParentBrk()">+ تسجيل قاطع جديد باللوحة الأم</button>
              </div>
              <div style="font-size:11.2px;color:#475569;margin-top:2px;">💡 القاطع الواحد يمكن أن يغذي لوحة أو 2 أو 3 لوحات من نفس الخروج.</div>
              <div class="jep86-brk-grid">
                ${brks.map((b) => {
                  const isSel = st86.parentBreakerCode === b.code;
                  const cnt = b.connected_count || 0;
                  const connNames = (b.connected_panels || []).map((cp) => cp.panel_code).join(" ، ");
                  const statusBadge = cnt === 0
                    ? `<span style="background:#DCFCE7;color:#15803D;border:1px solid #86EFAC;font-size:10.6px;font-weight:800;padding:2px 7px;border-radius:999px;">متاح</span>`
                    : `<span style="background:#DBEAFE;color:#1E40AF;border:1px solid #93C5FD;font-size:10.6px;font-weight:800;padding:2px 7px;border-radius:999px;">مربوط عليه (${cnt}) لوحة — متاح الربط المشترك</span>`;

                  return `
                    <div class="jep86-brk-card ${isSel ? "active" : ""}" onclick="jep86SelectParentBreaker('${esc(b.code)}')">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                        <div>
                          <span style="display:inline-block;background:#0F294A;color:#FFF;font-weight:900;font-size:12px;padding:2px 8px;border-radius:7px;margin-left:6px;" dir="ltr">${esc(b.code)}</span>
                          <strong style="font-size:12.8px;color:#0F294A;" dir="ltr">${esc(b.rating || "-")}</strong>
                        </div>
                        ${statusBadge}
                      </div>
                      ${b.label ? `<div style="font-size:11.8px;color:#334155;margin-top:4px;">البيان: <strong>${esc(b.label)}</strong></div>` : ""}
                      ${cnt > 0 ? `<div style="font-size:11.3px;color:#1E40AF;margin-top:3px;font-weight:700;">🔗 اللوحات على نفس الخروج: ${esc(connNames)}</div>` : ""}
                    </div>
                  `;
                }).join("")}
              </div>
            `;
          } else {
            breakersSectionHtml = `
              <div style="background:#FFFBEB;border:1.5px solid #FCD34D;border-radius:12px;padding:10px 12px;font-size:12.2px;color:#92400E;">
                <strong>⚠️ لا توجد قواطع خارجة مسجلة بعد في اللوحة (${esc(parObj.panel_code)} — ${esc(parObj.name)}).</strong>
                <div style="margin-top:4px;">سجّل القاطع الخارج هنا أولاً ليتم ربط اللوحة الجديدة عليه أوتوماتيك:</div>
              </div>
            `;
            st86.showQuickAddParentBrk = true;
          }

          if (st86.showQuickAddParentBrk) {
            breakersSectionHtml += `
              <div style="margin-top:9px;background:#F8FAFE;border:1.5px dashed #93C5FD;border-radius:12px;padding:10px;">
                <div style="font-size:12.2px;font-weight:800;color:#0A4D9C;margin-bottom:7px;">➕ تسجيل قاطع خارج في (${esc(parObj.panel_code)}) واختياره فوراً:</div>
                <div style="display:grid;grid-template-columns:1fr 1.3fr;gap:7px;margin-bottom:7px;">
                  <input id="jep86-qbrk-code" class="jw-inp" placeholder="رمز القاطع (مثال: -Q2)" dir="ltr" style="text-align:right;">
                  <input id="jep86-qbrk-rat" class="jw-inp" placeholder="السعة (مثال: 3P / MCCB / 250A)" dir="ltr" style="text-align:right;">
                </div>
                <div style="display:flex;gap:7px;">
                  <input id="jep86-qbrk-lbl" class="jw-inp" style="flex:1;" placeholder="اسم الخروج / الدائرة (اختياري)">
                  <button type="button" class="jep86-mini-btn" style="background:#005CE6;color:#FFF;border-color:#005CE6;white-space:nowrap;padding:0 13px;" onclick="jep86SaveQuickParentBreaker()">حفظ القاطع واختياره</button>
                </div>
              </div>
            `;
          }
        }

        const _optV134 = (typeof currentTypeOptionInfo === "function" ? currentTypeOptionInfo() : null);
        const isTr2SubV134 = (Number(st86.trNum) === 2 && _optV134 && _optV134.requires_parent_group);
        const tr2TapBoxHtml = isTr2SubV134 ? `
          <div style="margin-top:10px;background:#FFFBEB;border:1.5px solid #F59E0B;border-radius:12px;padding:10px 12px;">
            <div style="font-size:12.4px;font-weight:900;color:#92400E;margin-bottom:7px;">🔌 بيانات التاب المغذي للوحة الفرعية (محول 2 فقط) *</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label style="display:block;font-size:11px;font-weight:800;color:#78350F;margin-bottom:3px;">رمز التاب *</label>
                <input id="jep86-tr2-tap-code" class="jw-inp" dir="ltr" style="text-align:right;" placeholder="مثال: Q1" value="${esc(st86.tr2TapCode || "")}" oninput="window.__JEP86_SET_TR2_TAP__ && window.__JEP86_SET_TR2_TAP__('code', this.value)">
              </div>
              <div>
                <label style="display:block;font-size:11px;font-weight:800;color:#78350F;margin-bottom:3px;">وصف الموقع *</label>
                <input id="jep86-tr2-tap-num" class="jw-inp" dir="ltr" style="text-align:right;" placeholder="مثال: في خط المصبار أمام ماكينة 5" value="${esc(st86.tr2TapNum || "")}" oninput="window.__JEP86_SET_TR2_TAP__ && window.__JEP86_SET_TR2_TAP__('num', this.value)">
              </div>
            </div>
          </div>
        ` : "";

        const autoChainPreviewHtml = (parObj && selBrk) ? `
          <div class="jep86-chain-preview">
            <div style="font-weight:900;margin-bottom:3px;">✅ المسار التلقائي الكامل حتى المحول:</div>
            <div style="font-weight:800;color:#047857;">${esc(parObj.chain_text_ar)} ⬅ <span dir="ltr">[${esc(selBrk.code)} | ${esc(selBrk.rating)}]</span> ⬅ <strong>${esc(st86.panelCode || "اللوحة الجديدة")}</strong></div>
          </div>
        ` : "";

        html += `
          <div class="jep86-card" id="jep86-step-card-3">
            <div class="jep86-step-title">
              <span class="jep86-step-num">3</span>
              <span>ربط المسار على قاطع مسجل مسبقاً</span>
            </div>
            ${parentSelectHtml}
            ${breakersSectionHtml}
            ${tr2TapBoxHtml}
            ${autoChainPreviewHtml}
          </div>
        `;
      }

      // STEP 4 (or Step 3 for Main TR Panel): Panel Info + Live Visual Pro QR Sticker + Outgoing Breakers
      const readyForDetails = !curOpt.requires_parent_group || Boolean(selectedParentObj() && selectedBreakerObj());
      if (readyForDetails) {
        const stepNo = curOpt.requires_parent_group ? 4 : 3;
        const qrTag = st86.panelCode.trim() ? ("JADE-QR:" + st86.panelCode.trim()) : "JADE-QR:---";
        const savedHalls = Array.isArray(lookups.halls) ? lookups.halls : [];
        const savedDepts = Array.isArray(lookups.departments) ? lookups.departments : [];

        const outBreakersRows = st86.outgoingBreakers.map((b, idx) => `
          <div style="display:grid;grid-template-columns:0.85fr 1.25fr 1.3fr auto;gap:5px;margin-bottom:6px;align-items:center;">
            <input class="jw-inp" style="padding:7px 8px;font-size:12.2px;" dir="ltr" placeholder="-Q1" value="${esc(b.code)}" oninput="jep86UpdateOutBrk(${idx}, 'code', this.value)">
            <input class="jw-inp" style="padding:7px 8px;font-size:12.2px;" dir="ltr" placeholder="250A MCCB" value="${esc(b.rating)}" oninput="jep86UpdateOutBrk(${idx}, 'rating', this.value)">
            <input class="jw-inp" style="padding:7px 8px;font-size:12.2px;" placeholder="بيان الخروج" value="${esc(b.label)}" oninput="jep86UpdateOutBrk(${idx}, 'label', this.value)">
            <button type="button" class="jw-icon-btn del" style="width:30px;height:30px;" onclick="jep86RemoveOutBrk(${idx})" title="حذف">&times;</button>
          </div>
        `).join("");

        html += `
          <div class="jep86-card" id="jep86-step-card-details">
            <div class="jep86-step-title">
              <span class="jep86-step-num">${stepNo}</span>
              <span>بيانات اللوحة وملصق الباركود (QR) والقواطع</span>
            </div>

            <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:9px;margin-bottom:9px;">
              <div>
                <label style="display:block;font-size:12.3px;font-weight:800;color:#0F294A;margin-bottom:4px;"><span style="color:#DC2626;">*</span> اسم اللوحة</label>
                <input id="jep86-inp-name" class="jw-inp" placeholder="مثال: ${st86.typeKey === "main_tr" ? `عمومي محول ${st86.trNum}` : "لوحة توزيع الصالة"}" value="${esc(st86.name)}" oninput="jep86OnNameInput(this.value)">
              </div>
              <div>
                <label style="display:block;font-size:12.3px;font-weight:800;color:#0F294A;margin-bottom:4px;"><span style="color:#DC2626;">*</span> كود اللوحة <span style="font-size:10.5px;color:#005CE6;cursor:pointer;" onclick="jep86AutoSuggestCode()">(اقتراح تلقائي)</span></label>
                <input id="jep86-inp-code" class="jw-inp" dir="ltr" style="text-align:right;font-weight:800;" placeholder="TR1-MAIN-01" value="${esc(st86.panelCode)}" oninput="jep86OnCodeInput(this.value)">
              </div>
            </div>

            <!-- Live Visual Pro QR Sticker Preview Card (100% Unified with QR System) -->
            <div style="margin-bottom:10px;background:linear-gradient(135deg,#EFF6FF,#F8FAFC);border:1.5px solid #93C5FD;border-radius:13px;padding:10px 12px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div style="flex:1;min-width:160px;">
                  <div style="font-size:12px;color:#1E40AF;font-weight:900;margin-bottom:3px;">🔳 رمز QR التلقائي للوحة (متوافق فوراً مع الماسح):</div>
                  <div id="jep86-qr-val-txt" dir="ltr" style="font-size:12.4px;font-weight:900;color:#0F172A;background:#FFFFFF;border:1px solid #BFDBFE;border-radius:7px;padding:3px 8px;display:inline-block;">${esc(qrTag)}</div>
                  <div id="jep86-qr-status-txt" style="font-size:11px;color:#059669;font-weight:700;margin-top:4px;">جاري تحضير المعاينة...</div>
                  <div id="jep86-qr-live-btns" class="hidden" style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
                    <button type="button" class="jep86-mini-btn" style="background:#005CE6;color:#FFF;border-color:#005CE6;" onclick="jep86DownloadProQr()">⬇ تحميل ملصق QR</button>
                    <button type="button" class="jep86-mini-btn" onclick="jep86PrintProQr()">🖨 طباعة الملصق</button>
                  </div>
                </div>
                <div style="width:94px;height:112px;background:#FFFFFF;border:1.5px solid #CBD5E1;border-radius:10px;display:flex;align-items:center;justify-content:center;padding:4px;box-shadow:0 2px 8px rgba(15,41,74,0.06);">
                  <span id="jep86-qr-thumb-ph" style="font-size:10.5px;color:#94A3B8;text-align:center;font-weight:700;">معاينة QR</span>
                  <img id="jep86-qr-thumb-img" alt="Live QR" style="display:none;width:100%;height:100%;object-fit:contain;border-radius:6px;">
                </div>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:9px;">
              <div>
                <label style="display:block;font-size:12.2px;font-weight:800;color:#0F294A;margin-bottom:4px;">القاطع الرئيسي / الأمبير *</label>
                <input id="jep86-inp-mbrk" class="jw-inp" dir="ltr" style="text-align:right;" placeholder="3P / MCCB / 250A" value="${esc(st86.mainBreakerRating)}" oninput="jep86OnAmpInput(this.value)">
              </div>
              <div>
                <label style="display:block;font-size:12.2px;font-weight:800;color:#0F294A;margin-bottom:4px;">الموقع / الصالة *</label>
                <input id="jep86-inp-hall" list="jep86-dl-halls" class="jw-inp" placeholder="اكتب أو اختر الموقع..." value="${esc(st86.hall)}" oninput="jep86OnFieldInput('hall', this.value)">
                <datalist id="jep86-dl-halls">${savedHalls.map((h) => `<option value="${esc(h)}"></option>`).join("")}</datalist>
              </div>
            </div>

            <div style="text-align:left;margin-bottom:10px;">
              <button type="button" class="jep86-mini-btn" onclick="jep86ToggleExtraSpecs()">${st86.showExtraSpecs ? "إخفاء القسم والدور والصور ▲" : "القسم والدور وإرفاق صور للوحة ▼"}</button>
            </div>

            ${st86.showExtraSpecs ? `
              <div style="background:#F8FAFE;border:1px solid #DCE7F7;border-radius:12px;padding:10px;margin-bottom:10px;">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                  <div>
                    <label style="display:block;font-size:11.8px;font-weight:800;color:#334155;margin-bottom:3px;">القسم</label>
                    <input id="jep86-inp-dept" list="jep86-dl-depts" class="jw-inp" value="${esc(st86.department)}" oninput="jep86OnFieldInput('department', this.value)">
                    <datalist id="jep86-dl-depts">${savedDepts.map((d) => `<option value="${esc(d)}"></option>`).join("")}</datalist>
                  </div>
                  <div>
                    <label style="display:block;font-size:11.8px;font-weight:800;color:#334155;margin-bottom:3px;">الدور</label>
                    <input id="jep86-inp-floor" class="jw-inp" value="${esc(st86.floor)}" oninput="jep86OnFieldInput('floor', this.value)">
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                  <label class="jep86-mini-btn" style="text-align:center;padding:8px;display:block;">
                    📷 صور الخارج (${st86.extPhotos.length})
                    <input type="file" accept="image/*" multiple class="hidden" onchange="jep86PickPhotos('ext', this)">
                  </label>
                  <label class="jep86-mini-btn" style="text-align:center;padding:8px;display:block;">
                    📷 صور الداخل (${st86.intPhotos.length})
                    <input type="file" accept="image/*" multiple class="hidden" onchange="jep86PickPhotos('int', this)">
                  </label>
                </div>
              </div>
            ` : ""}

            <div style="border-top:1.5px dashed #DCE7F7;padding-top:10px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                <span style="font-size:12.5px;font-weight:900;color:#0F294A;">🔌 تسجيل القواطع الخارجة من هذه اللوحة (${st86.outgoingBreakers.length})</span>
                <div style="display:flex;gap:5px;">
                  <button type="button" class="jep86-mini-btn" onclick="jep86AddOutBrkRow()">+ قاطع</button>
                  <button type="button" class="jep86-mini-btn" onclick="jep86BatchAddOutBrks(4)">+ 4 قواطع سريعة</button>
                </div>
              </div>
              <div style="font-size:11.2px;color:#64748B;margin-bottom:7px;">سجّل القواطع الخارجة الآن (أو لاحقاً من بطاقة القواطع) لتتمكن اللوحات التالية من الربط عليها.</div>
              ${outBreakersRows}
            </div>
          </div>
        `;
      }
    }

    bodyEl.innerHTML = html;

    const canSubmitNow = Boolean(
      st86.trNum &&
      curOpt &&
      curOpt.unlocked &&
      (!curOpt.requires_parent_group || (st86.parentPanelCode && st86.parentBreakerCode))
    );

    ftrEl.innerHTML = `
      <button type="button" class="jep86-btn-pri" id="jep86-btn-submit" ${(!canSubmitNow || st86.saving) ? "disabled" : ""} onclick="jep86SubmitCreatePanel()">
        ${st86.saving ? "⏳ جاري الحفظ والربط..." : "✅ حفظ اللوحة وربط المسار تلقائياً"}
      </button>
      <button type="button" class="jep86-btn-sec" onclick="jep86CloseModal()">إلغاء</button>
    `;

    if (canSubmitNow) {
      scheduleLiveQrPreviewUpdate();
    }
  }

  // ==================== USER INTERACTION HANDLERS ====================
  window.jep86SelectTr = function (n) {
    captureLiveDomInputs();
    st86.trNum = Number(n);
    st86.typeKey = "";
    st86.parentPanelCode = "";
    st86.parentBreakerCode = "";
    st86.hall = "";
    st86.department = "";
    st86.showQuickAddParentBrk = false;
    renderModalV86();
    scrollStepIntoView("jep86-step-card-2");
  };

  window.jep86SelectType = function (tKey) {
    captureLiveDomInputs();
    const tr = currentTrInfo();
    if (!tr) return;
    const srv = (tr.type_options || []).find((o) => o.key === tKey);
    if (srv && !srv.unlocked) {
      showError(srv.lock_reason_ar || "يرجى تسجيل اللوحة الأم الأعلى في المستوى أولاً على هذا المحول.");
      return;
    }
    st86.typeKey = tKey;
    st86.parentPanelCode = "";
    st86.parentBreakerCode = "";
    st86.showQuickAddParentBrk = false;
    if (tKey === "main_tr" || tKey === "dist_in") {
      st86.hall = `غرفة محول ${st86.trNum}`;
    }
    syncSmartDefaultsOnSelectionChange();
    renderModalV86();
    if (tKey === "other") {
      scrollStepIntoView("jep86-step-card-2", "jep86-inp-custom-type");
    } else if (srv && srv.requires_parent_group) {
      const readyNow = Boolean(selectedParentObj() && selectedBreakerObj());
      scrollStepIntoView(readyNow ? "jep86-step-card-details" : "jep86-step-card-3", readyNow ? "jep86-inp-name" : null);
    } else {
      scrollStepIntoView("jep86-step-card-details", "jep86-inp-name");
    }
  };

  window.jep86PickCustomTypeChip = function (val) {
    st86.customType = String(val || "").trim();
    const inp = document.getElementById("jep86-inp-custom-type");
    if (inp) inp.value = st86.customType;
  };

  window.jep86SelectParentPanel = function (pCode) {
    captureLiveDomInputs();
    st86.parentPanelCode = String(pCode || "").trim();
    st86.parentBreakerCode = "";
    st86.showQuickAddParentBrk = false;
    syncSmartDefaultsOnSelectionChange();
    renderModalV86();
  };

  window.jep86SelectParentBreaker = function (bCode) {
    captureLiveDomInputs();
    st86.parentBreakerCode = String(bCode || "").trim();
    const brk = selectedBreakerObj();
    if (brk && brk.rating && !st86.ampTouched) {
      st86.mainBreakerRating = brk.rating;
    }
    renderModalV86();
    scrollStepIntoView("jep86-step-card-details", "jep86-inp-name");
  };

  window.jep86ToggleQuickParentBrk = function () {
    captureLiveDomInputs();
    st86.showQuickAddParentBrk = !st86.showQuickAddParentBrk;
    renderModalV86();
  };

  window.jep86SaveQuickParentBreaker = async function () {
    captureLiveDomInputs();
    const par = selectedParentObj();
    if (!par) return;
    const code = ((document.getElementById("jep86-qbrk-code") || {}).value || "").trim();
    const rating = ((document.getElementById("jep86-qbrk-rat") || {}).value || "").trim();
    const label = ((document.getElementById("jep86-qbrk-lbl") || {}).value || "").trim();
    if (!code || !rating) {
      showError("يرجى كتابة رمز القاطع (مثل -Q2) وسعته (مثل 250A MCCB)", "jep86-qbrk-code");
      return;
    }
    const res = await apiJsonDirect("/api/panels/register-parent-breaker-v86", "POST", {
      parent_panel_code: par.panel_code,
      code,
      rating,
      label
    });
    if (!res || !res.ok || !res.data || !res.data.ok) {
      showError((res && res.data && res.data.error) || "تعذر تسجيل القاطع في اللوحة الأم");
      return;
    }
    par.outgoing_breakers = res.data.outgoing_breakers || [];
    par.breakers_count = par.outgoing_breakers.length;
    st86.parentBreakerCode = res.data.created_breaker_code || code;
    st86.showQuickAddParentBrk = false;
    if (!st86.ampTouched) st86.mainBreakerRating = rating;
    toast("تم تسجيل القاطع في اللوحة الأم واختياره بنجاح");
    renderModalV86();
    scrollStepIntoView("jep86-step-card-details", "jep86-inp-name");
  };

  window.jep86OnFieldInput = function (prop, val) {
    st86[prop] = val;
  };

  window.jep86OnNameInput = function (val) {
    st86.name = val;
    scheduleLiveQrPreviewUpdate();
  };

  window.jep86OnCodeInput = function (val) {
    st86.panelCode = val;
    st86.codeTouched = Boolean(String(val || "").trim());
    scheduleLiveQrPreviewUpdate();
  };

  window.jep86AutoSuggestCode = function () {
    const opt = currentTypeOptionInfo();
    if (opt && opt.suggested_code) {
      st86.panelCode = opt.suggested_code;
      st86.codeTouched = false;
      const inp = document.getElementById("jep86-inp-code");
      if (inp) inp.value = st86.panelCode;
      scheduleLiveQrPreviewUpdate();
    }
  };

  window.jep86OnAmpInput = function (val) {
    st86.mainBreakerRating = val;
    st86.ampTouched = Boolean(String(val || "").trim());
  };

  window.jep86ToggleExtraSpecs = function () {
    captureLiveDomInputs();
    st86.showExtraSpecs = !st86.showExtraSpecs;
    renderModalV86();
  };

  window.jep86AddOutBrkRow = function () {
    captureLiveDomInputs();
    const nextIdx = st86.outgoingBreakers.length + 1;
    st86.outgoingBreakers.push({
      code: `-Q${nextIdx}`,
      rating: st86.typeKey === "main_tr" ? "3P / MCCB / 400A" : "3P / MCCB / 100A",
      label: ""
    });
    renderModalV86();
  };

  window.jep86BatchAddOutBrks = function (cnt) {
    captureLiveDomInputs();
    const base = st86.outgoingBreakers.length;
    for (let i = 1; i <= (cnt || 4); i++) {
      st86.outgoingBreakers.push({
        code: `-Q${base + i}`,
        rating: st86.typeKey === "main_tr" ? "3P / MCCB / 400A" : "3P / MCCB / 100A",
        label: ""
      });
    }
    renderModalV86();
  };

  window.jep86UpdateOutBrk = function (idx, key, val) {
    if (st86.outgoingBreakers[idx]) {
      st86.outgoingBreakers[idx][key] = val;
    }
  };

  window.jep86RemoveOutBrk = function (idx) {
    captureLiveDomInputs();
    st86.outgoingBreakers.splice(idx, 1);
    renderModalV86();
  };

  window.jep86PickPhotos = async function (slot, inp) {
    captureLiveDomInputs();
    const files = Array.from((inp && inp.files) || []);
    if (inp) inp.value = "";
    if (!files.length || !window.__JW_COMPRESS_IMG__) return;
    for (const f of files) {
      try {
        const prep = await window.__JW_COMPRESS_IMG__(f);
        if (slot === "ext") st86.extPhotos.push(prep);
        else st86.intPhotos.push(prep);
      } catch (_) {}
    }
    renderModalV86();
  };

  window.__JEP86_SET_TR2_TAP__ = function (field, val) {
    if (field === "code") st86.tr2TapCode = String(val || "").trim();
    if (field === "num") st86.tr2TapNum = String(val || "").trim();
  };

  window.jep86SubmitCreatePanel = async function () {
    captureLiveDomInputs();
    if (!st86.trNum) {
      showError("يرجى اختيار رقم المحول (1 إلى 6)");
      return;
    }
    if (!st86.typeKey) {
      showError("يرجى اختيار نوع اللوحة");
      return;
    }
    if (st86.typeKey === "other" && st86.customType.trim().length < 2) {
      showError("يرجى كتابة نوع اللوحة في خانة (5 - أخرى)", "jep86-inp-custom-type");
      return;
    }
    const opt = currentTypeOptionInfo();
    if (opt && opt.requires_parent_group) {
      if (!st86.parentPanelCode) {
        showError(`يرجى اختيار «${opt.requires_parent_label_ar}» المغذية`);
        return;
      }
      if (!st86.parentBreakerCode) {
        showError("يرجى اختيار القاطع المغذي من القواطع المسجلة مسبقاً في اللوحة الأم");
        return;
      }
    }
    if (Number(st86.trNum) === 2 && opt && opt.requires_parent_group) {
      const tapCodeEl = document.getElementById("jep86-tr2-tap-code");
      const tapNumEl = document.getElementById("jep86-tr2-tap-num");
      if (tapCodeEl) st86.tr2TapCode = tapCodeEl.value.trim();
      if (tapNumEl) st86.tr2TapNum = tapNumEl.value.trim();
      if (!st86.tr2TapCode || !st86.tr2TapCode.trim()) {
        showError("يرجى كتابة رمز التاب المغذي للوحة الفرعية (محول 2)", "jep86-tr2-tap-code");
        return;
      }
      if (!st86.tr2TapNum || !st86.tr2TapNum.trim()) {
        showError("يرجى كتابة وصف موقع التاب المغذي (محول 2)", "jep86-tr2-tap-num");
        return;
      }
    }
    if (!st86.name.trim()) {
      showError("يرجى كتابة اسم اللوحة أولاً في الخانة المحددة بالأسفل", "jep86-inp-name");
      return;
    }
    if (!st86.panelCode.trim()) {
      showError("يرجى كتابة كود اللوحة", "jep86-inp-code");
      return;
    }

    st86.saving = true;
    renderModalV86();

    try {
      const stagePhotos = {};
      if (window.__JW_UPLOAD_PHOTO__) {
        const extUploaded = [];
        for (let i = 0; i < st86.extPhotos.length; i++) {
          const up = await window.__JW_UPLOAD_PHOTO__(st86.extPhotos[i], `صورة خارجية - ${st86.panelCode.trim()}`);
          if (up && (up.media_id || up.inline_src)) extUploaded.push({ media_id: up.media_id || "", inline_src: up.inline_src || "", note: "" });
        }
        const intUploaded = [];
        for (let i = 0; i < st86.intPhotos.length; i++) {
          const up = await window.__JW_UPLOAD_PHOTO__(st86.intPhotos[i], `صورة داخلية - ${st86.panelCode.trim()}`);
          if (up && (up.media_id || up.inline_src)) intUploaded.push({ media_id: up.media_id || "", inline_src: up.inline_src || "", note: "" });
        }
        if (extUploaded.length) {
          stagePhotos.exterior_photos = extUploaded;
          stagePhotos.exterior = extUploaded[0];
        }
        if (intUploaded.length) {
          stagePhotos.interior_photos = intUploaded;
          stagePhotos.interior = intUploaded[0];
        }
      }

      const tr2TapTagV134 = (Number(st86.trNum) === 2 && opt && opt.requires_parent_group && (st86.tr2TapCode || "").trim() && (st86.tr2TapNum || "").trim())
        ? `${st86.tr2TapCode.trim()} — ${st86.tr2TapNum.trim()}`
        : "";
      const payload = {
        transformer_number: Number(st86.trNum),
        type_key: st86.typeKey,
        custom_panel_type: st86.typeKey === "other" ? st86.customType.trim() : "",
        parent_panel_code: st86.parentPanelCode,
        parent_breaker_code: st86.parentBreakerCode,
        tap_off_code: tr2TapTagV134 ? st86.tr2TapCode.trim() : "",
        tap_off_number: tr2TapTagV134 ? st86.tr2TapNum.trim() : "",
        feeder_breaker_info: tr2TapTagV134
          ? `${tr2TapTagV134}${st86.mainBreakerRating.trim() ? " / " + st86.mainBreakerRating.trim() : ""}`
          : "",
        name: st86.name.trim(),
        panel_code: st86.panelCode.trim(),
        main_breaker_rating: st86.mainBreakerRating.trim(),
        rated_current_a: st86.mainBreakerRating.trim(),
        hall: st86.hall.trim(),
        floor: st86.floor.trim() || "الدور الأرضي",
        department: st86.department.trim(),
        outgoing_breakers: st86.outgoingBreakers,
        stage_photos: stagePhotos
      };

      const res = await apiJsonDirect("/api/panels/create-hierarchical-v86", "POST", payload);
      if (!res || !res.ok || !res.data || !res.data.ok) {
        st86.saving = false;
        renderModalV86((res && res.data && res.data.error) || "تعذر إنشاء اللوحة");
        return;
      }

      const createdPanel = res.data.panel;
      // Push immediately into global appState so QR modal, scanner, and directory find it instantaneously!
      try {
        const st = appState();
        if (st && createdPanel) {
          if (!Array.isArray(st.panels)) st.panels = [];
          const eIdx = st.panels.findIndex((x) => x && x.panel_code === createdPanel.panel_code);
          if (eIdx >= 0) st.panels[eIdx] = createdPanel;
          else st.panels.push(createdPanel);
          localStorage.setItem("jade_cached_panels", JSON.stringify(st.panels));
        }
        window.__JADE_ACTIVE_PANEL__ = createdPanel;
      } catch (_) {}

      // Build crisp Pro QR Sticker for the success screen
      st86.liveQrStickerUrl = await generateProQrStickerUrl(
        createdPanel.panel_code,
        createdPanel.name,
        createdPanel.transformer_number,
        createdPanel.hall
      );

      st86.saving = false;
      st86.createdResult = res.data;

      try {
        const b = bridge();
        if (b && typeof b.refreshOperationalData === "function") {
          await b.refreshOperationalData();
        }
      } catch (_) {}

      toast("تم حفظ اللوحة وتوليد رمز QR وربط المسار بنجاح");
      renderModalV86();
      const bodyBox = document.getElementById("jep86-body");
      if (bodyBox) bodyBox.scrollTop = 0;
    } catch (err) {
      st86.saving = false;
      renderModalV86((err && err.message) || "حدث خطأ غير متوقع أثناء الحفظ");
    }
  };

  window.jep86CreateAnotherOnSameTr = function (trNum) {
    resetDraftState(trNum);
    loadHierarchyData(true);
  };

  window.jep86OpenCreatedPanel = function (panelCode) {
    window.jep86CloseModal();
    if (!panelCode) return;
    if (typeof window.openPanelDetailByCode === "function") {
      window.openPanelDetailByCode(panelCode);
    } else if (bridge() && typeof bridge().openPanelByCode === "function") {
      bridge().openPanelByCode(panelCode);
    }
  };

  window.jep86CloseModal = function () {
    const el = document.getElementById("jade-easy-create-modal-v86");
    if (el) el.classList.add("hidden");
  };

  window.openEasyCreatePanelV86 = function (presetTrNum) {
    if (!canCreatePanelNow()) {
      toast("ليس لديك صلاحية إنشاء لوحة جديدة");
      return;
    }
    const oldModal = document.getElementById("modal-add-panel");
    if (oldModal) oldModal.classList.add("hidden");

    const el = ensureModalDomV86();
    resetDraftState(presetTrNum);
    el.classList.remove("hidden");
    loadHierarchyData(true);
  };

  function installHooksV86() {
    installTypeLabelsV86();
    ensureModalDomV86();

    window.openAddPanelModal = function (presetTr) {
      const trVal = (typeof presetTr === "number" && presetTr >= 1 && presetTr <= 6) ? presetTr : null;
      return window.openEasyCreatePanelV86(trVal);
    };
    window.openCreatePanelModal = window.openAddPanelModal;

    if (typeof window.jadeLaunchNewPanelWizardForTr === "function" && !window.jadeLaunchNewPanelWizardForTr.__v86Wrapped) {
      const origLaunch = window.jadeLaunchNewPanelWizardForTr;
      const wrappedLaunch = function () {
        let detectedTr = null;
        const stNow = appState();
        if (stNow && stNow.activeTrRoom >= 1 && stNow.activeTrRoom <= 6) {
          detectedTr = Number(stNow.activeTrRoom);
        }
        const trTitleEl = document.getElementById("tr-modal-title");
        if (!detectedTr && trTitleEl) {
          const attrTr = parseInt(trTitleEl.getAttribute("data-tr-num") || "0", 10);
          if (attrTr >= 1 && attrTr <= 6) detectedTr = attrTr;
          else if (trTitleEl.textContent) {
            const m = trTitleEl.textContent.match(/[1-6]/);
            if (m) detectedTr = parseInt(m[0], 10);
          }
        }
        const trModal = document.getElementById("modal-tr-image");
        if (trModal) trModal.classList.add("hidden");
        if (typeof window.closeModal === "function") {
          try { window.closeModal("modal-tr-image"); } catch (_) {}
        }
        window.openEasyCreatePanelV86(detectedTr);
      };
      wrappedLaunch.__v86Wrapped = true;
      wrappedLaunch.__orig = origLaunch;
      window.jadeLaunchNewPanelWizardForTr = wrappedLaunch;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installHooksV86);
  } else {
    installHooksV86();
  }
  setTimeout(installHooksV86, 300);
})();
