/* JADE_TREE_RBAC_V67 */
window.__jadeNativeOpenPanelFn = function(c){ return window.openPanelDetail(c); };
/* === JADE INTERACTIVE TRANSFORMER SINGLE-LINE DIAGRAM + ADD BOX BUILDER v39 === */
(function () {
  if (window.__jadeTrSldV41Loaded) return;
  window.__jadeTrSldV41Loaded = true;

  const I18N = {
    ar: {
      dir: "rtl",
      openBtn: "فتح ←",
      addBoxBtn: "+ تزويد في المسار",
      closeAddBtn: "إغلاق التزويد",
      editPathBtn: "✏️ ترتيب المسار",
      closeEditBtn: "إغلاق الترتيب",
      savePathBtn: "💾 حفظ المسار",
      savingBtn: "جاري الحفظ...",
      savedOk: "✓ تم تحديث مخطط مسار المحول بنجاح",
      saveErr: "تعذر الحفظ: ",
      busbarTitle: "البسبار الرئيسي للمحول",
      busbarFieldLbl: "بيان الجهد / قدرة البسبار الرئيسي",
      fedDirect: "⚡ مباشرة من المحول (البسبار الرئيسي)",
      fedFromPrefix: "↳ يتفرع من: ",
      sourceLbl: "يتغذى من (الأب في مخطط مسار المحول)",
      branchInfoLbl: "بيان القاطع / الأمبير على السهم",
      branchPlaceholder: "مثال: Q1 - 150A",
      emptyTr: "لا توجد لوحات مسجلة ضمن صلاحيتك على هذا المحول حالياً",
      loadingTr: "جاري رسم مخطط مسار المحول...",
      legSafe: "سليم",
      legWarn: "تحذير",
      legCrit: "عطل",
      panelsCountSuffix: "لوحات",
      typeMain: "رئيسية",
      typeSub: "فرعية",
      typeDist: "توزيع",
      typeGen: "مولد",
      typeUps: "UPS",
      typeBox: "نقطة تغذية",
      editorHint: "رتّب مربعات مخطط مسار المحول وحدد التفرعات؛ يُحدَّث الرسم أعلاه فوراً:",
      addDrawerTitle: "➕ تزويد مربع أو لوحة في مخطط مسار المحول",
      modeCustomBox: "📦 مربع قاطع / بسبار",
      modeAttachPanel: "🔌 ضم لوحة مسجلة",
      modeNewPanel: "⚡ إنشاء لوحة جديدة",
      boxTitleLbl: "اسم المربع في مخطط مسار المحول *",
      boxTitlePh: "مثال: قاطع عمومي Q0 أو بسبار التوزيع",
      boxCodeLbl: "الرمز / الكود المختصر",
      boxCodePh: "مثال: Q0 أو BUS-1",
      boxAmpLbl: "قدرة الأمبير (اختياري)",
      boxAmpPh: "مثال: 630A",
      boxLinkLbl: "ربط سهم الفتح بلوحة (اختياري)",
      boxNoLink: "— مربع تجميع / قاطع بدون بطاقة لوحة —",
      addBoxSubmit: "➕ إضافة المربع لمخطط مسار المحول",
      selectPanelLbl: "اختر اللوحة لضمها لمسار هذا المحول",
      attachSubmit: "🔌 ضم اللوحة ورسمها في مخطط مسار المحول",
      noAttachable: "جميع اللوحات المسجلة مضافة بالفعل أو لا توجد لوحات أخرى",
      newPanelDesc: "سيتم فتح معالج تسجيل لوحة كهربائية جديدة مع ضبطها تلقائياً على هذا المحول لتظهر فوراً بسهم فتح في مخطط مسار المحول.",
      newPanelBtn: "⚡ فتح معالج تسجيل لوحة جديدة الآن",
      svgAddNodeTitle: "+ تزويد مربع",
      svgAddNodeSub: "في مخطط المسار",
      delBoxConfirm: "حذف هذا المربع من مخطط مسار المحول؟"
    },
    en: {
      dir: "ltr",
      openBtn: "Open →",
      addBoxBtn: "+ Add Box",
      closeAddBtn: "Close Add",
      editPathBtn: "✏️ Arrange Path",
      closeEditBtn: "Close Arrange",
      savePathBtn: "💾 Save Diagram",
      savingBtn: "Saving...",
      savedOk: "✓ Transformer path diagram updated",
      saveErr: "Save failed: ",
      busbarTitle: "Main Transformer Busbar",
      busbarFieldLbl: "Main Busbar Voltage / Rating Label",
      fedDirect: "⚡ Direct from Transformer (Main Busbar)",
      fedFromPrefix: "↳ Fed from: ",
      sourceLbl: "Fed From (Parent in Path Diagram)",
      branchInfoLbl: "Breaker / Rating on Arrow",
      branchPlaceholder: "e.g. Q1 - 150A",
      emptyTr: "No panels authorized for your account on this transformer",
      loadingTr: "Drawing transformer path diagram...",
      legSafe: "Normal",
      legWarn: "Warning",
      legCrit: "Fault",
      panelsCountSuffix: "panels",
      typeMain: "Main",
      typeSub: "Sub",
      typeDist: "Dist",
      typeGen: "Gen",
      typeUps: "UPS",
      typeBox: "Feeder Box",
      editorHint: "Reorder boxes and set feeder branches; diagram updates live:",
      addDrawerTitle: "➕ Add Box or Panel to Transformer Path Diagram",
      modeCustomBox: "📦 Breaker / Bus Box",
      modeAttachPanel: "🔌 Attach Existing Panel",
      modeNewPanel: "⚡ Create New Panel",
      boxTitleLbl: "Box Title on Diagram *",
      boxTitlePh: "e.g. Main Breaker Q0 or Sub-Busbar",
      boxCodeLbl: "Short Code",
      boxCodePh: "e.g. Q0 or BUS-1",
      boxAmpLbl: "Amperage Rating (optional)",
      boxAmpPh: "e.g. 630A",
      boxLinkLbl: "Link Open Arrow to Panel (optional)",
      boxNoLink: "— Junction / Breaker Box (no panel card) —",
      addBoxSubmit: "➕ Add Box to Path Diagram",
      selectPanelLbl: "Select Panel to Attach to This Transformer",
      attachSubmit: "🔌 Attach & Draw on Diagram",
      noAttachable: "No other registered panels available",
      newPanelDesc: "Opens the New Panel Wizard pre-assigned to this transformer so it appears automatically on the path diagram.",
      newPanelBtn: "⚡ Open New Panel Wizard Now",
      svgAddNodeTitle: "+ Add Box",
      svgAddNodeSub: "to path diagram",
      delBoxConfirm: "Remove this custom box from diagram?"
    },
    tr: {
      dir: "ltr",
      openBtn: "Aç →",
      addBoxBtn: "+ Kutu Ekle",
      closeAddBtn: "Kapat",
      editPathBtn: "✏️ Yolu Sırala",
      closeEditBtn: "Sıralamayı Kapat",
      savePathBtn: "💾 Şemayı Kaydet",
      savingBtn: "Kaydediliyor...",
      savedOk: "✓ Trafo hat şeması güncellendi",
      saveErr: "Kaydedilemedi: ",
      busbarTitle: "Ana Trafo Barası",
      busbarFieldLbl: "Ana Bara Gerilim / Güç Etiketi",
      fedDirect: "⚡ Doğrudan Trafodan (Ana Bara)",
      fedFromPrefix: "↳ Besleyen: ",
      sourceLbl: "Besleme Kaynağı (Üst Düğüm)",
      branchInfoLbl: "Ok Üzerindeki Şalter / Akım",
      branchPlaceholder: "Örn: Q1 - 150A",
      emptyTr: "Bu trafoda yetkiniz dahilinde kayıtlı pano bulunmuyor",
      loadingTr: "Trafo hat şeması çiziliyor...",
      legSafe: "Normal",
      legWarn: "Uyarı",
      legCrit: "Arıza",
      panelsCountSuffix: "pano",
      typeMain: "Ana",
      typeSub: "Tali",
      typeDist: "Dağıtım",
      typeGen: "Jeneratör",
      typeUps: "UPS",
      typeBox: "Besleme Kutusu",
      editorHint: "Kutuları sıralayın ve besleme dallarını seçin; şema anında güncellenir:",
      addDrawerTitle: "➕ Trafo Hat Şemasına Kutu veya Pano Ekle",
      modeCustomBox: "📦 Şalter / Bara Kutusu",
      modeAttachPanel: "🔌 Mevcut Panoyu Bağla",
      modeNewPanel: "⚡ Yeni Pano Oluştur",
      boxTitleLbl: "Şemadaki Kutu Adı *",
      boxTitlePh: "Örn: Ana Şalter Q0 veya Dağıtım Barası",
      boxCodeLbl: "Kısa Kod",
      boxCodePh: "Örn: Q0 veya BUS-1",
      boxAmpLbl: "Akım Değeri (isteğe bağlı)",
      boxAmpPh: "Örn: 630A",
      boxLinkLbl: "Aç Okunu Panoya Bağla (isteğe bağlı)",
      boxNoLink: "— Bağlantı / Şalter Kutusu (pano kartı yok) —",
      addBoxSubmit: "➕ Kutuyu Şemaya Ekle",
      selectPanelLbl: "Bu Trafoya Bağlanacak Panoyu Seçin",
      attachSubmit: "🔌 Panoyu Bağla ve Çiz",
      noAttachable: "Bağlanabilecek başka kayıtlı pano yok",
      newPanelDesc: "Yeni pano oluşturma sihirbazını bu trafoya otomatik ayarlı olarak açar.",
      newPanelBtn: "⚡ Yeni Pano Sihirbazını Aç",
      svgAddNodeTitle: "+ Kutu Ekle",
      svgAddNodeSub: "hat şemasına",
      delBoxConfirm: "Bu kutu şemadan kaldırılsın mı?"
    }
  };

  const sldState = {
    trNum: 1,
    zoom: 1.0,
    canEdit: false,
    canAddPanel: false,
    editorOpen: false,
    addBoxOpen: false,
    addMode: "custom_box",
    busbarLabel: "",
    nodes: [],
    attachablePanels: [],
    draftNodes: [],
    draftBusbar: "",
    modalEl: null,
    baseSvgW: 360,
    baseSvgH: 300
  };

  function getLang() {
    const root = document.getElementById("html-root") || document.documentElement;
    const l = ((root && root.lang) || localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    return I18N[l] ? l : "ar";
  }

  function L(key) {
    const pack = I18N[getLang()] || I18N.ar;
    return pack[key] || I18N.ar[key] || key;
  }

  function escXml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function trunc(str, maxLen) {
    const s = String(str || "").trim();
    return s.length > maxLen ? s.slice(0, maxLen - 1) + "…" : s;
  }

  function getAuthHeaders() {
    let tok = "";
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        const st = window.__JADE_BRIDGE__.getState();
        if (st && st.token) tok = st.token;
      }
    } catch (_e) {}
    if (!tok) {
      tok = localStorage.getItem("jade_session_token") || "";
    }
    const h = { "Content-Type": "application/json" };
    if (tok) {
      h["Authorization"] = "Bearer " + tok;
      h["X-Session-Token"] = tok;
    }
    return h;
  }

  function injectStyles() {
    if (document.getElementById("jade-tr-sld-styles-v41")) return;
    const old = document.getElementById("jade-tr-sld-styles-v38");
    if (old) old.remove();
    const st = document.createElement("style");
    st.id = "jade-tr-sld-styles-v41";
    st.textContent = `
      .jade-sld-wrap {
        background: radial-gradient(circle at 50% 0%, #132F54 0%, #0A192F 100%);
        border-radius: 16px;
        border: 1.5px solid #1E3A5F;
        overflow: hidden;
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.08), 0 6px 18px rgba(7, 22, 46, 0.24);
        margin-bottom: 10px;
      }
      .jade-sld-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 9px 12px;
        background: rgba(8, 20, 38, 0.78);
        border-bottom: 1px solid rgba(148, 163, 184, 0.18);
      }
      .jade-sld-legend {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 9px;
        font-size: 11.5px;
        color: #CBD5E1 !important;
        text-shadow: none !important;
      }
      .jade-sld-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        display: inline-block;
        margin-inline-end: 4px;
      }
      .jade-sld-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .jade-sld-add-btn {
        background: linear-gradient(135deg, #16A34A 0%, #15803D 100%) !important;
        color: #FFFFFF !important;
        text-shadow: none !important;
        border: none !important;
        border-radius: 10px;
        padding: 6px 11px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .jade-sld-edit-btn {
        background: linear-gradient(135deg, #F37021 0%, #D95B0F 100%) !important;
        color: #FFFFFF !important;
        text-shadow: none !important;
        border: none !important;
        border-radius: 10px;
        padding: 6px 11px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .jade-sld-viewport {
        width: 100%;
        max-height: 380px;
        min-height: 240px;
        overflow: auto;
        -webkit-overflow-scrolling: touch;
        padding: 8px;
        text-align: center;
        background-image: radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px);
        background-size: 18px 18px;
      }
      .jade-sld-viewport {
        direction: ltr !important;
      }
      .jade-sld-viewport svg,
      .jade-sld-viewport svg text {
        display: inline-block;
        vertical-align: top;
        user-select: none;
        direction: ltr !important;
        unicode-bidi: plaintext;
      }
      .jade-sld-node-group {
        cursor: pointer;
        transition: opacity 0.15s ease;
      }
      .jade-sld-node-group:active {
        opacity: 0.82;
      }
      .jade-sld-drawer {
        background: #F8FAFC;
        border: 1.5px solid #CBD5E1;
        border-radius: 14px;
        padding: 12px;
        margin: 8px 0 12px 0;
        color: #0F172A;
      }
      .jade-sld-mode-tabs {
        display: flex;
        gap: 6px;
        margin-bottom: 10px;
        flex-wrap: wrap;
      }
      .jade-sld-mode-tab {
        flex: 1;
        min-width: 105px;
        padding: 7px 8px;
        border-radius: 10px;
        border: 1.5px solid #CBD5E1 !important;
        background: #FFFFFF !important;
        color: #1E293B !important;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        text-align: center;
      }
      .jade-sld-mode-tab.active {
        border-color: #0A4D9C !important;
        background: #EFF6FF !important;
        color: #0A4D9C !important;
      }
      .jade-sld-ed-row {
        background: #FFFFFF;
        border: 1px solid #DCE5F2;
        border-radius: 11px;
        padding: 10px;
        margin-bottom: 8px;
      }
      .jade-sld-ed-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 7px;
      }
      .jade-sld-ord-btn {
        background: #EFF6FF !important;
        color: #0A4D9C !important;
        border: 1px solid #BFDBFE !important;
        border-radius: 8px;
        width: 30px;
        height: 28px;
        font-weight: 800;
        cursor: pointer;
      }
      .jade-sld-del-btn {
        background: #FEE2E2 !important;
        color: #DC2626 !important;
        border: 1px solid #FECACA !important;
        border-radius: 8px;
        width: 30px;
        height: 28px;
        font-weight: 800;
        cursor: pointer;
      }
      .jade-sld-ed-grid {
        display: grid;
        grid-template-columns: 1.3fr 1fr;
        gap: 8px;
      }
      @media (max-width: 480px) {
        .jade-sld-ed-grid {
          grid-template-columns: 1fr;
        }
      }
    `;
    document.head.appendChild(st);
  }

  function findTransformerModal() {
    if (sldState.modalEl && document.body.contains(sldState.modalEl)) return sldState.modalEl;
    const candidates = document.querySelectorAll('[id*="modal"]');
    for (const el of candidates) {
      const html = el.innerHTML || "";
      if (
        (html.includes("Zoom") && (html.includes("tr") || html.includes("TR") || html.includes("محول"))) ||
        el.id === "modal-tr-room" ||
        el.id === "modal-transformer" ||
        el.id === "modal-tr"
      ) {
        sldState.modalEl = el;
        return el;
      }
    }
    return null;
  }

  function detectActiveTrNum(modal) {
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        const st = window.__JADE_BRIDGE__.getState();
        if (st && st.activeTrRoom >= 1 && st.activeTrRoom <= 6) {
          return Number(st.activeTrRoom);
        }
      }
    } catch (_e) {}
    if (modal) {
      const h = modal.querySelector("h2, h3, h4, [id*='title']");
      if (h && h.textContent) {
        const m = h.textContent.match(/[1-6]/);
        if (m) return parseInt(m[0], 10);
      }
      const origImg = modal.querySelector("img[src*='transformers/']");
      if (origImg) {
        const m2 = origImg.getAttribute("src").match(/transformers\/([1-6])/);
        if (m2) return parseInt(m2[1], 10);
      }
    }
    return sldState.trNum || 1;
  }

  function hideLegacyRoomPhotoUploadSection(modal) {
    // Hide the old static "رفع / تحديث صورة غرفة المحول من الهاتف / Upload (PIN)" footer block
    const fileInputs = modal.querySelectorAll('input[type="file"]');
    fileInputs.forEach((inp) => {
      const box = inp.closest("form, .card, div");
      if (box && !box.id.includes("sld")) {
        const parentSec = box.parentElement;
        if (parentSec && parentSec !== modal && (parentSec.textContent || "").includes("Upload")) {
          parentSec.style.display = "none";
        } else {
          box.style.display = "none";
        }
      }
    });
  }

  function ensureStageContainer(modal) {
    const oldV38 = modal.querySelector("#jade-tr-sld-wrap-v38");
    if (oldV38) oldV38.remove();

    let wrap = modal.querySelector("#jade-tr-sld-wrap-v39");
    if (wrap) return wrap;

    let targetImg = modal.querySelector("img");
    let imgBox = targetImg ? targetImg.parentElement : null;

    wrap = document.createElement("div");
    wrap.id = "jade-tr-sld-wrap-v39";
    wrap.innerHTML = `
      <div class="jade-sld-wrap">
        <div class="jade-sld-topbar" id="jade-sld-topbar-v39"></div>
        <div class="jade-sld-viewport" id="jade-sld-viewport-v39"></div>
      </div>
      <div id="jade-sld-addbox-mount-v39" class="hidden"></div>
      <div id="jade-sld-editor-mount-v39" class="hidden"></div>
    `;

    if (imgBox && imgBox !== modal) {
      imgBox.style.display = "none";
      imgBox.insertAdjacentElement("beforebegin", wrap);
    } else {
      const firstBody = modal.querySelector(".modal-box, .modal-content, .card") || modal;
      firstBody.insertBefore(wrap, firstBody.firstChild);
    }

    hideLegacyRoomPhotoUploadSection(modal);
    bindModalZoomButtons(modal);
    return wrap;
  }

  function computeFitScale(vp) {
    const availW = (vp && vp.clientWidth ? vp.clientWidth - 16 : 316);
    if (sldState.baseSvgW <= availW) return 1.0;
    return Math.max(0.72, availW / sldState.baseSvgW);
  }

  function applyZoomToSvg() {
    const vp = document.getElementById("jade-sld-viewport-v39");
    if (!vp) return;
    const svg = vp.querySelector("svg");
    if (!svg) return;
    const fit = computeFitScale(vp);
    const eff = fit * sldState.zoom;
    svg.style.width = Math.round(sldState.baseSvgW * eff) + "px";
    svg.style.height = Math.round(sldState.baseSvgH * eff) + "px";
  }

  function bindModalZoomButtons(modal) {
    if (modal.__jadeSldZoomBoundV39) return;
    modal.__jadeSldZoomBoundV39 = true;
    const btns = modal.querySelectorAll("button");
    btns.forEach((btn) => {
      const txt = (btn.textContent || "").trim();
      if (txt.includes("+") && /zoom/i.test(txt)) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          sldState.zoom = Math.min(2.2, +(sldState.zoom + 0.25).toFixed(2));
          applyZoomToSvg();
        }, true);
      } else if (txt.includes("-") && /zoom/i.test(txt)) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          sldState.zoom = Math.max(0.65, +(sldState.zoom - 0.25).toFixed(2));
          applyZoomToSvg();
        }, true);
      } else if (txt === "100%") {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          sldState.zoom = 1.0;
          applyZoomToSvg();
        }, true);
      }
    });
  }

  window.jadeOpenPanelFromTrDiagram = function (panelCode) {
    if (!panelCode) return;
    const modal = findTransformerModal();

    if (modal) {
      const allBtns = modal.querySelectorAll("button:not(.jade-sld-edit-btn):not(.jade-sld-add-btn):not(.jade-sld-ord-btn):not(.jade-sld-del-btn)");
      for (const b of allBtns) {
        const oc = b.getAttribute("onclick") || "";
        if (oc && (oc.includes("'" + panelCode + "'") || oc.includes('"' + panelCode + '"'))) {
          b.click();
          return;
        }
      }
    }

    if (typeof window.__jadeNativeOpenPanelFn === "function") {
      if (modal && typeof window.closeModal === "function" && modal.id) {
        window.closeModal(modal.id);
      } else if (modal) {
        modal.classList.add("hidden");
      }
      window.__jadeNativeOpenPanelFn(panelCode);
      return;
    }

    for (const fnName of ["openPanelDetail", "openPanel", "viewPanel", "selectPanel", "openPanelHub"]) {
      if (typeof window[fnName] === "function") {
        if (modal && typeof window.closeModal === "function" && modal.id) {
          window.closeModal(modal.id);
        } else if (modal) {
          modal.classList.add("hidden");
        }
        window[fnName](panelCode);
        return;
      }
    }
  };

  window.jadeLaunchNewPanelWizardForTr = function () {
    const trNo = sldState.trNum || 1;
    const modal = findTransformerModal();
    if (modal && typeof window.closeModal === "function" && modal.id) {
      window.closeModal(modal.id);
    } else if (modal) {
      modal.classList.add("hidden");
    }

    const addBtn = document.getElementById("btn-add-panel");
    if (addBtn) {
      addBtn.click();
    } else if (typeof window.openCreatePanelModal === "function") {
      window.openCreatePanelModal();
    }

    // Pre-select TR number in the Add Panel Wizard (v29 selector)
    setTimeout(() => {
      const sels = document.querySelectorAll('select[id*="tr"], select[name*="transformer"]');
      sels.forEach((s) => {
        for (const opt of s.options) {
          if (String(opt.value) === String(trNo)) {
            s.value = opt.value;
            s.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
      });
    }, 120);
  };

  function scrapeFallbackNodesFromModalDom(modal) {
    if (!modal) return [];
    const found = [];
    const btns = modal.querySelectorAll("button");
    btns.forEach((b, idx) => {
      const oc = b.getAttribute("onclick") || "";
      const m = oc.match(/['"]([A-Za-z0-9_.-]+)['"]/);
      if (m && (b.textContent || "").includes("عرض")) {
        const code = m[1];
        const row = b.parentElement;
        let fullTxt = row ? (row.textContent || "").replace("عرض", "").replace("→", "").replace("←", "").trim() : code;
        const lines = fullTxt.split(/\n+/).map((x) => x.trim()).filter(Boolean);
        let titlePart = lines[0] || code;
        let ampPart = lines[1] || "";
        if (titlePart.includes(" - ")) {
          const sp = titlePart.split(" - ").map((s) => s.trim());
          titlePart = sp.find((s) => s !== code) || sp[0] || code;
        }
        found.push({
          node_kind: "panel",
          panel_code: code,
          display_code: code,
          open_panel_code: code,
          name: titlePart,
          panel_type: "sub",
          rated_current_a: ampPart.replace(/[^0-9.]/g, ""),
          parent_code: "TR",
          branch_label: ampPart,
          health_status: "safe",
          order: idx
        });
      }
    });
    return found;
  }

  function buildTreeHierarchy(nodesList, includeAddTile) {
    const byCode = {};
    nodesList.forEach((n) => {
      byCode[n.panel_code] = Object.assign({}, n, { children: [] });
    });
    const roots = [];
    nodesList.forEach((n) => {
      const cur = byCode[n.panel_code];
      const par = n.parent_code && n.parent_code !== "TR" && byCode[n.parent_code] ? byCode[n.parent_code] : null;
      if (par && par.panel_code !== cur.panel_code) {
        let anc = par;
        let cycle = false;
        const seen = new Set([cur.panel_code]);
        while (anc) {
          if (seen.has(anc.panel_code)) { cycle = true; break; }
          seen.add(anc.panel_code);
          anc = anc.parent_code && anc.parent_code !== "TR" ? byCode[anc.parent_code] : null;
        }
        if (!cycle) {
          par.children.push(cur);
          return;
        }
      }
      roots.push(cur);
    });

    if (includeAddTile) {
      roots.push({
        node_kind: "add_tile",
        panel_code: "__ADD_BOX__",
        children: []
      });
    }
    return roots;
  }

  function isBusbarOrTapNodeV133(n) {
    if (!n || Number(sldState.trNum) !== 2) return false;
    var s = String((n.display_code || "") + " " + (n.panel_code || "") + " " + (n.name || "") + " " + (n.panel_type || "")).toLowerCase();
    return s.indexOf("bus") !== -1 || s.indexOf("بسبار") !== -1 || s.indexOf("مسبار") !== -1 || s.indexOf("باص") !== -1 || s.indexOf("مشط") !== -1;
  }

  function isTapOffNodeV133(n) {
    if (!n || Number(sldState.trNum) !== 2) return false;
    var s = String((n.display_code || "") + " " + (n.panel_code || "") + " " + (n.name || "") + " " + (n.panel_type || "")).toLowerCase();
    return s.indexOf("tap") !== -1 || s.indexOf("تاب") !== -1 || s.indexOf("db-pr-") !== -1 || s.indexOf("db-ct-") !== -1 || s.indexOf("distribution block") !== -1;
  }

  function wrapTextLinesV144(str, maxChars, maxLines) {
    var clean = String(str || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    if (clean.length <= maxChars) return [clean];
    var words = clean.split(" ");
    var lines = [];
    var cur = "";
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var cand = cur ? (cur + " " + w) : w;
      if (cand.length <= maxChars || !cur) {
        cur = cand;
      } else {
        lines.push(cur);
        cur = w;
        if (lines.length === maxLines - 1) {
          cur = [cur].concat(words.slice(i + 1)).join(" ");
          break;
        }
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function computeSubtreeLayout(roots) {
    // v149: Classic Top-Down Horizontal Busbar Tree SLD — STRICT LEFT-TO-RIGHT (من الشمال لليمين):
    // - Dynamic Q-number ordering: Q1 -> Q2 -> Q3 -> Q4 -> Q5 (Left-to-Right).
    // - If Q4 is absent (Q1, Q2, Q3, Q5), Q5 sits right after Q3; as soon as Q4 is added, it automatically
    //   re-sorts into Q1 -> Q2 -> Q3 -> Q4 -> Q5 from Left to Right!
    // - Handles all Q notations: Q4, -Q4, Q-4, Q 04, Arabic digits Q٤, plus live lookup in parent outgoing_breakers.
    // - Full untruncated multi-line panel names & breaker badges, shared-breaker horizontal forks, TR 2 double gold Comb Busbar.
    var CARD_W = 224;
    var MAIN_CARD_W = 242;
    var TAP_CARD_W = 204;
    var BASE_CARD_H = 98;
    var SIBLING_GAP = 32;
    var SHARED_INNER_GAP = 22;
    var TOP_Y = 166;
    var PAD_X = 52;

    function normalizeDigitsV149(s) {
      return String(s || "")
        .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
        .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
    }

    function parseQNumFromStrV149(raw) {
      var s = normalizeDigitsV149(raw);
      if (!s) return null;
      var m = s.match(/(?:^|[^A-Za-z0-9])-?Q[\s._-]*0*(\d+)/i);
      if (m) return parseInt(m[1], 10);
      var mF = s.match(/(?:^|[^A-Za-z0-9])-?F[\s._-]*0*(\d+)/i);
      if (mF) return 10000 + parseInt(mF[1], 10);
      return null;
    }

    function parsePanelNumV149(pCode) {
      var s = normalizeDigitsV149(pCode);
      var m = s.match(/(\d+)/);
      return m ? parseInt(m[1], 10) : 999999;
    }

    function lookupParentBreakerForChildV149(parentNode, childCode) {
      var cClean = String(childCode || "").trim();
      var pClean = parentNode && parentNode.panel_code ? String(parentNode.panel_code).trim() : "";
      if (!cClean || !pClean) return null;
      var pObj = null;
      if (window.state && Array.isArray(window.state.panels)) {
        pObj = window.state.panels.find(function (x) { return x && String(x.panel_code).trim() === pClean; }) || null;
      }
      if (!pObj && window.__JADE_TURBO_STATE_V142__ && window.__JADE_TURBO_STATE_V142__.panelsByCode) {
        pObj = window.__JADE_TURBO_STATE_V142__.panelsByCode.get(pClean) || null;
      }
      if (!pObj || !Array.isArray(pObj.outgoing_breakers)) return null;
      for (var i = 0; i < pObj.outgoing_breakers.length; i++) {
        var b = pObj.outgoing_breakers[i];
        if (!b) continue;
        var targets = (Array.isArray(b.target_panel_codes) && b.target_panel_codes.length)
          ? b.target_panel_codes.map(function (t) { return String(t || "").trim(); })
          : String(b.target_panel_code || "").split(/[,،;|]+/).map(function (t) { return t.trim(); });
        if (targets.indexOf(cClean) !== -1) return b;
      }
      return null;
    }

    function extractQNumV149(node, parentNode, depth) {
      if (!node) return 999999;
      if (node.node_kind === "add_tile") return 9999999;

      var feederCandidates = [
        node.branch_label,
        node.feeder_breaker_info,
        node.feeder_breaker_code,
        node.upstream_breaker_code,
        node.breaker_code,
        node.q_code
      ];
      for (var i = 0; i < feederCandidates.length; i++) {
        var q = parseQNumFromStrV149(feederCandidates[i]);
        if (q !== null) return q;
      }

      if (parentNode && node.panel_code) {
        var matchedBrk = lookupParentBreakerForChildV149(parentNode, node.panel_code);
        if (matchedBrk) {
          if (!node.branch_label && matchedBrk.code) {
            node.branch_label = matchedBrk.rating ? (matchedBrk.code + " / " + matchedBrk.rating) : matchedBrk.code;
          }
          var qb = parseQNumFromStrV149(matchedBrk.code || matchedBrk.label);
          if (qb !== null) return qb;
        }
      }

      if (depth === 0) {
        var qMain = parseQNumFromStrV149(node.main_breaker_rating);
        if (qMain !== null) return qMain;
      }

      return 500000;
    }

    function extractQCodeKeyV149(node) {
      if (!node || node.node_kind === "add_tile") return "";
      var s = normalizeDigitsV149(node.branch_label || node.feeder_breaker_info || node.feeder_breaker_code || "").trim();
      var m = s.match(/(?:^|[^A-Za-z0-9])-?Q[\s._-]*0*(\d+)/i);
      if (!m) return "";
      return "-Q" + parseInt(m[1], 10);
    }

    function sortByQOrderRecursiveV149(list, parentNode, depth) {
      if (!Array.isArray(list) || !list.length) return;
      list.forEach(function (item, idx) {
        item._origIdxV149 = idx;
        item._qSortValV149 = extractQNumV149(item, parentNode, depth);
      });
      list.sort(function (a, b) {
        if (a._qSortValV149 !== b._qSortValV149) return a._qSortValV149 - b._qSortValV149;
        var pa = parsePanelNumV149(a.panel_code);
        var pb = parsePanelNumV149(b.panel_code);
        if (pa !== pb) return pa - pb;
        return (a._origIdxV149 || 0) - (b._origIdxV149 || 0);
      });
      list.forEach(function (item) {
        if (Array.isArray(item.children) && item.children.length) {
          sortByQOrderRecursiveV149(item.children, item, depth + 1);
        }
      });
    }
    sortByQOrderRecursiveV149(roots, null, 0);

    function groupChildrenByBreaker(children, allowSharedMerge) {
      var groups = [];
      var byQ = {};
      (children || []).forEach(function (ch) {
        var qKey = allowSharedMerge ? extractQCodeKeyV149(ch) : "";
        if (qKey && byQ[qKey]) {
          byQ[qKey].items.push(ch);
        } else {
          var g = {
            qKey: qKey,
            label: String(ch.branch_label || ch.feeder_breaker_info || "").trim(),
            isAdd: ch.node_kind === "add_tile",
            items: [ch],
            subtreeW: 0
          };
          groups.push(g);
          if (qKey) byQ[qKey] = g;
        }
      });
      return groups;
    }

    function measureNode(n, depth) {
      n._isBus = isBusbarOrTapNodeV133(n);
      n._isTap = isTapOffNodeV133(n);
      if (n.node_kind === "add_tile") {
        n._w = 188;
        n._h = 96;
        n._nameLines = [];
        n._metaLines = [];
      } else {
        n._w = depth === 0 ? MAIN_CARD_W : (n._isTap ? TAP_CARD_W : CARD_W);
        var maxNameCh = n._w >= 236 ? 33 : 29;
        n._nameLines = wrapTextLinesV144(n.name || "", maxNameCh, 3);
        var ampTxt = n.rated_current_a ? (String(n.rated_current_a).replace(/A$/i, "").trim() + "A") : "";
        var rawMeta = [typeLabel(n), ampTxt].filter(Boolean).join(" • ");
        n._metaLines = wrapTextLinesV144(rawMeta, maxNameCh + 3, 2);
        var extraNameH = Math.max(0, n._nameLines.length - 1) * 14;
        var extraMetaH = Math.max(0, n._metaLines.length - 1) * 12;
        n._h = BASE_CARD_H + extraNameH + extraMetaH;
      }

      var kids = Array.isArray(n.children) ? n.children : [];
      if (!kids.length) {
        n._groups = [];
        n._childrenRowW = 0;
        n._subtreeW = n._w;
        return n._subtreeW;
      }

      kids.forEach(function (k) { measureNode(k, depth + 1); });
      var isCombParent = Number(sldState.trNum) === 2 && (n._isBus || /^lv\s*panel\s*0*[67]$/i.test(String(n.panel_code || "").trim()));
      var groups = groupChildrenByBreaker(kids, !isCombParent);
      groups.forEach(function (g) {
        var sumW = 0;
        g.items.forEach(function (it, idx) {
          sumW += it._subtreeW + (idx > 0 ? SHARED_INNER_GAP : 0);
        });
        g.subtreeW = Math.max(sumW, 200);
      });
      var rowW = 0;
      groups.forEach(function (g, idx) {
        rowW += g.subtreeW + (idx > 0 ? SIBLING_GAP : 0);
      });
      n._groups = groups;
      n._childrenRowW = rowW;
      n._subtreeW = Math.max(n._w, rowW);
      return n._subtreeW;
    }

    roots.forEach(function (r) { measureNode(r, 0); });
    var rootGroups = groupChildrenByBreaker(roots, true);
    var totalRootsW = 0;
    rootGroups.forEach(function (g, idx) {
      var sw = 0;
      g.items.forEach(function (it, j) { sw += it._subtreeW + (j > 0 ? SHARED_INNER_GAP : 0); });
      g.subtreeW = Math.max(sw, 216);
      totalRootsW += g.subtreeW + (idx > 0 ? (SIBLING_GAP + 16) : 0);
    });

    var canvasW = Math.max(480, totalRootsW + PAD_X * 2);
    var placed = [];
    var edges = [];
    var horizBuses = [];
    var maxY = 240;

    function placeGroupRowLTR(groups, rowLeftX, parentCx, parentBottomY, parentCode, isCombBusbar, isRootLevel) {
      if (!groups || !groups.length) return;
      var hasShared = groups.some(function (g) { return g.items.length > 1; });
      var busY = isRootLevel ? 86 : (parentBottomY + 26);
      var dropH = hasShared ? 98 : 84;
      var childTopY = busY + dropH;

      var rowMaxCardH = BASE_CARD_H;
      groups.forEach(function (g) {
        g.items.forEach(function (it) {
          if (it.node_kind !== "add_tile" && it._h > rowMaxCardH) rowMaxCardH = it._h;
        });
      });

      var groupGap = isRootLevel ? (SIBLING_GAP + 16) : SIBLING_GAP;
      var cursorLeft = rowLeftX;
      var tapXs = [];

      // Strict Left-to-Right (من الشمال لليمين): Q1 on far left -> Q2 -> Q3 -> Q4 -> Q5 -> ... -> [+ Add] on far right!
      groups.forEach(function (g) {
        var gLeft = cursorLeft;
        cursorLeft = gLeft + g.subtreeW + groupGap;

        if (g.items.length === 1) {
          var ch = g.items[0];
          if (ch.node_kind !== "add_tile") ch._h = rowMaxCardH;
          var subLeft = gLeft + (g.subtreeW - ch._subtreeW) / 2;
          var childCx = placeNodeSubtreeLTR(ch, subLeft, childTopY);
          tapXs.push(childCx);
          edges.push({
            kind: "vertical_drop",
            x1: childCx,
            y1: busY,
            x2: childCx,
            y2: childTopY,
            label: g.isAdd ? "" : g.label,
            isAdd: g.isAdd,
            isBusEdge: isCombBusbar,
            parentCode: parentCode,
            childCode: ch.panel_code || ""
          });
        } else {
          var itemsTotalW = 0;
          g.items.forEach(function (it, idx) {
            if (it.node_kind !== "add_tile") it._h = rowMaxCardH;
            itemsTotalW += it._subtreeW + (idx > 0 ? SHARED_INNER_GAP : 0);
          });
          var itemCursorLeft = gLeft + (g.subtreeW - itemsTotalW) / 2;
          var childCxs = [];
          var childCodes = [];
          g.items.forEach(function (it) {
            var cCx = placeNodeSubtreeLTR(it, itemCursorLeft, childTopY);
            childCxs.push(cCx);
            childCodes.push(it.panel_code || "");
            itemCursorLeft += (it._subtreeW + SHARED_INNER_GAP);
          });
          var groupTapX = Math.round((childCxs[0] + childCxs[childCxs.length - 1]) / 2);
          var forkY = childTopY - 24;
          tapXs.push(groupTapX);
          edges.push({
            kind: "shared_vertical_fork",
            x1: groupTapX,
            y1: busY,
            forkY: forkY,
            y2: childTopY,
            childCxs: childCxs,
            childCodes: childCodes,
            label: g.label,
            isBusEdge: isCombBusbar,
            parentCode: parentCode,
            childCode: childCodes[0] || ""
          });
        }
      });

      var minTapX = Math.min.apply(null, tapXs.concat([parentCx]));
      var maxTapX = Math.max.apply(null, tapXs.concat([parentCx]));
      if (isRootLevel) {
        minTapX = Math.min(minTapX, parentCx - 122);
        maxTapX = Math.max(maxTapX, parentCx + 122);
      }

      horizBuses.push({
        parentCx: parentCx,
        parentBottomY: isRootLevel ? 68 : parentBottomY,
        busY: busY,
        x1: minTapX,
        x2: maxTapX,
        isRootMainBus: isRootLevel,
        isCombBusbar: isCombBusbar,
        tapCount: tapXs.length
      });
    }

    function placeNodeSubtreeLTR(n, leftEdgeX, topY) {
      var cx;
      if (!n._groups || !n._groups.length) {
        cx = Math.round(leftEdgeX + n._subtreeW / 2);
        n._cx = cx;
        n._x = Math.round(cx - n._w / 2);
        n._y = topY;
        placed.push(n);
        if (topY + n._h > maxY) maxY = topY + n._h;
        return cx;
      }

      var rowLeft = leftEdgeX + (n._subtreeW - n._childrenRowW) / 2;
      var firstGroupCenter = rowLeft + n._groups[0].subtreeW / 2;
      var lastGroupCenter = (rowLeft + n._childrenRowW) - n._groups[n._groups.length - 1].subtreeW / 2;
      var naturalMidCx = Math.round((firstGroupCenter + lastGroupCenter) / 2);
      // For very wide busbars (>720px, e.g. main LV PANEL with 5..12 feeders), anchor parent above the left start
      // (over Q1..Q3) so TR + Main Panel + Q1, Q2, Q3 all appear together on initial open from the left!
      if (n._childrenRowW > 720) {
        cx = Math.round(Math.min(naturalMidCx, rowLeft + 310));
      } else {
        cx = naturalMidCx;
      }
      var minCx = Math.round(leftEdgeX + n._w / 2);
      var maxCx = Math.round(leftEdgeX + n._subtreeW - n._w / 2);
      if (cx < minCx) cx = minCx;
      if (cx > maxCx) cx = maxCx;

      n._cx = cx;
      n._x = Math.round(cx - n._w / 2);
      n._y = topY;
      placed.push(n);
      if (topY + n._h > maxY) maxY = topY + n._h;

      var isComb = Number(sldState.trNum) === 2 && (n._isBus || /^lv\s*panel\s*0*[67]$/i.test(String(n.panel_code || "").trim()));
      placeGroupRowLTR(n._groups, rowLeft, cx, topY + n._h, n.panel_code || "TR", isComb, false);
      return cx;
    }

    var trCx = Math.round(canvasW / 2);
    if (rootGroups.length > 0) {
      var rootRowLeft = PAD_X;
      var fgCenter = rootRowLeft + rootGroups[0].subtreeW / 2;
      var lgCenter = (rootRowLeft + totalRootsW) - rootGroups[rootGroups.length - 1].subtreeW / 2;
      var midRootCx = Math.round((fgCenter + lgCenter) / 2);
      if (rootGroups.length === 1 && rootGroups[0].items.length === 1) {
        // Align TR directly over the single root main panel (which itself is anchored over Q1..Q3 on the left!)
        placeGroupRowLTR(rootGroups, rootRowLeft, midRootCx, 68, "TR", false, true);
        trCx = rootGroups[0].items[0]._cx || midRootCx;
        // Update the root bus stem to match trCx cleanly
        for (var hi = 0; hi < horizBuses.length; hi++) {
          if (horizBuses[hi].isRootMainBus) {
            horizBuses[hi].parentCx = trCx;
            horizBuses[hi].x1 = Math.min(horizBuses[hi].x1, trCx - 122);
            horizBuses[hi].x2 = Math.max(horizBuses[hi].x2, trCx + 122);
          }
        }
      } else {
        trCx = totalRootsW > 720 ? Math.round(Math.min(midRootCx, rootRowLeft + 310)) : midRootCx;
        placeGroupRowLTR(rootGroups, rootRowLeft, trCx, 68, "TR", false, true);
      }
    }

    return {
      canvasW: canvasW,
      canvasH: maxY + 48,
      TR_CX: trCx,
      SPINE_X: trCx,
      NODE_W: CARD_W,
      NODE_H: BASE_CARD_H,
      TOP_Y: TOP_Y,
      roots: roots,
      placed: placed,
      edges: edges,
      horizBuses: horizBuses,
      busSpines: [],
      isHorizontalLtrV149: true
    };
  }

  function typeLabel(n) {
    if (n.node_kind === "custom_box") return L("typeBox");
    const map = { main: L("typeMain"), sub: L("typeSub"), distribution: L("typeDist"), generator: L("typeGen"), ups: L("typeUps") };
    return map[n.panel_type] || n.panel_type || L("typeSub");
  }

  function statusColors(n) {
    if (n.node_kind === "custom_box") {
      return { stroke: "#A855F7", dot: "#C084FC", fillGrad: "url(#jade-box-grad)" };
    }
    if (n.health_status === "critical") return { stroke: "#EF4444", dot: "#EF4444", fillGrad: "url(#jade-pnl-grad)" };
    if (n.health_status === "warning") return { stroke: "#F59E0B", dot: "#F59E0B", fillGrad: "url(#jade-pnl-grad)" };
    return { stroke: "#38BDF8", dot: "#22C55E", fillGrad: "url(#jade-pnl-grad)" };
  }

  function renderDiagramSvg() {
    const topbar = document.getElementById("jade-sld-topbar-v39");
    const vp = document.getElementById("jade-sld-viewport-v39");
    if (!topbar || !vp) return;

    const activeNodes = sldState.editorOpen ? sldState.draftNodes : sldState.nodes;
    const activeBusbar = sldState.editorOpen ? sldState.draftBusbar : sldState.busbarLabel;
    const isRtl = I18N[getLang()].dir === "rtl";
    const panelCount = activeNodes.filter((n) => n.node_kind !== "custom_box").length;
    const showAddControls = sldState.canEdit || sldState.canAddPanel;

    topbar.style.direction = isRtl ? "rtl" : "ltr";
    topbar.innerHTML = `
      <div class="jade-sld-legend">
        <span><i class="jade-sld-dot" style="background:#22C55E;"></i>${escXml(L("legSafe"))}</span>
        <span><i class="jade-sld-dot" style="background:#F59E0B;"></i>${escXml(L("legWarn"))}</span>
        <span><i class="jade-sld-dot" style="background:#EF4444;"></i>${escXml(L("legCrit"))}</span>
        <span style="opacity:0.85;">• ${panelCount} ${escXml(L("panelsCountSuffix"))}</span>
      </div>
      <div class="jade-sld-actions">
        ${showAddControls ? `<button type="button" class="jade-sld-add-btn" onclick="jadeToggleAddBoxDrawer()">${escXml(sldState.addBoxOpen ? L("closeAddBtn") : L("addBoxBtn"))}</button>` : ""}
        ${sldState.canEdit && activeNodes.length > 0 ? `<button type="button" class="jade-sld-edit-btn" onclick="jadeToggleTrPathEditor()">${escXml(sldState.editorOpen ? L("closeEditBtn") : L("editPathBtn"))}</button>` : ""}
      </div>
    `;

    const roots = buildTreeHierarchy(activeNodes, showAddControls && activeNodes.length <= 1);
    const lay = computeSubtreeLayout(roots);
    sldState.baseSvgW = lay.canvasW;
    sldState.baseSvgH = lay.canvasH;

    const cx = lay.canvasW / 2;
    const busY = 82;
    const busLeft = roots.length ? Math.max(20, Math.min(roots[0]._cx - 22, cx - 110)) : cx - 110;
    const busRight = roots.length ? Math.min(lay.canvasW - 20, Math.max(roots[roots.length - 1]._cx + 22, cx + 110)) : cx + 110;

    const svgParts = [];
    svgParts.push(`<svg data-tr-cx="${lay.TR_CX || Math.round(lay.canvasW / 2)}" viewBox="0 -28 ${lay.canvasW} ${lay.canvasH + 28}" width="${Math.round(lay.canvasW * sldState.zoom)}" height="${Math.round((lay.canvasH + 28) * sldState.zoom)}" xmlns="http://www.w3.org/2000/svg">`);
    svgParts.push(`
      <defs>
        <marker id="jade-sld-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 1.5 1.5 L 8 5 L 1.5 8.5 z" fill="#60A5FA"/>
        </marker>
        <linearGradient id="jade-tr-box-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#153763"/>
          <stop offset="100%" stop-color="#0D2342"/>
        </linearGradient>
        <linearGradient id="jade-pnl-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#173357"/>
          <stop offset="100%" stop-color="#0F233E"/>
        </linearGradient>
        <linearGradient id="jade-box-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2E1A47"/>
          <stop offset="100%" stop-color="#1B1030"/>
        </linearGradient>
      </defs>
    `);

    /* === V58_TR_BOX_SVG_START === */
    // v133 Blueprint Transformer Header (centered on right spine SPINE_X!)
    const trSpineX = lay.TR_CX || Math.round(lay.canvasW / 2);
    const trBoxW = 204;
    const trBoxX = Math.round(trSpineX - trBoxW / 2);
    const rawTrLines = String(activeBusbar == null ? "" : activeBusbar)
      .split(String.fromCharCode(10))
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2);
    const emptyHintV58 = showAddControls
      ? (getLang() === "en" ? "Tap to write..." : (getLang() === "tr" ? "Yazmak için dokunun..." : "اضغط هنا للكتابة أو التعديل..."))
      : "";
    let innerTrTextSvg = "";
    if (rawTrLines.length >= 2) {
      innerTrTextSvg =
        `<text x="${trSpineX + 8}" y="31" text-anchor="middle" fill="#FFFFFF" font-size="11.5" font-weight="800" font-family="system-ui, sans-serif">${escXml(trunc(rawTrLines[0], 30))}</text>` +
        `<text x="${trSpineX + 8}" y="49" text-anchor="middle" fill="#93C5FD" font-size="9.4" font-weight="700" font-family="system-ui, sans-serif">${escXml(trunc(rawTrLines[1], 32))}</text>`;
    } else if (rawTrLines.length === 1) {
      innerTrTextSvg =
        `<text x="${trSpineX + 8}" y="42" text-anchor="middle" fill="#FFFFFF" font-size="12.5" font-weight="800" font-family="system-ui, sans-serif">${escXml(trunc(rawTrLines[0], 30))}</text>`;
    } else if (emptyHintV58) {
      innerTrTextSvg =
        `<text x="${trSpineX + 8}" y="42" text-anchor="middle" fill="#64748B" font-size="10.2" font-weight="600" font-family="system-ui, sans-serif">${escXml(emptyHintV58)}</text>`;
    }
    const editBadgeSvg = showAddControls
      ? `<text x="${trBoxX + trBoxW - 14}" y="24" text-anchor="middle" fill="#60A5FA" font-size="11.5" opacity="0.85">✎</text>`
      : "";
    svgParts.push(`
      <rect x="${trSpineX - 56}" y="-24" width="112" height="26" rx="8" fill="none" stroke="none"/>
      <text x="${trSpineX}" y="-3" text-anchor="middle" fill="#F8FAFC" font-size="16" font-weight="900" letter-spacing="0.8" font-family="system-ui, sans-serif">TR ${sldState.trNum}</text>
      <rect x="${trBoxX}" y="10" width="${trBoxW}" height="58" rx="12" fill="url(#jade-tr-box-grad)" stroke="#3B82F6" stroke-width="1.8"/>
      <circle cx="${trBoxX + 20}" cy="31" r="8" fill="none" stroke="#F37021" stroke-width="1.9"/>
      <circle cx="${trBoxX + 20}" cy="44" r="8" fill="none" stroke="#38BDF8" stroke-width="1.9"/>
      ${innerTrTextSvg}
      ${editBadgeSvg}
      <rect data-jade-tr-root-hit="1" x="${trBoxX}" y="10" width="${trBoxW}" height="58" rx="12" fill="transparent" style="cursor:${showAddControls ? "pointer" : "default"};" onclick="if(window.jadeOpenTrRootBoxEditor)window.jadeOpenTrRootBoxEditor()"/>
    `);
    /* === V58_TR_BOX_SVG_END === */

    if (!roots.length) {
      svgParts.push(`
        <rect x="${Math.round(lay.canvasW / 2 - 150)}" y="124" width="300" height="64" rx="14" fill="#102542" stroke="#334155" stroke-dasharray="5 4" stroke-width="1.3"/>
        <text x="${Math.round(lay.canvasW / 2)}" y="160" text-anchor="middle" fill="#CBD5E1" font-size="12.5" font-family="system-ui, sans-serif">${escXml(L("emptyTr"))}</text>
      </svg>`);
      vp.innerHTML = svgParts.join("");
      return;
    }

    // Helper: split breaker text into clean full lines (ZERO truncation!)
    function splitBreakerLinesV144(rawLabel) {
      const s = String(rawLabel || "").trim();
      if (!s) return [];
      const parts = s.split(/\s*\/\s*/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        const line1 = parts[0];
        const rest = parts.slice(1).join(" / ");
        if (rest.length <= 28) return [line1, rest];
        return [line1, parts.slice(1, 3).join(" / "), parts.slice(3).join(" / ")].filter(Boolean);
      }
      if (s.length <= 24) return [s];
      const mid = Math.floor(s.length / 2);
      const sp = s.indexOf(" ", mid);
      const cut = sp > 0 ? sp : mid;
      return [s.slice(0, cut).trim(), s.slice(cut).trim()].filter(Boolean);
    }

    // Helper: IEC vertical circuit breaker symbol + full untruncated multi-line badge
    function drawIecVerticalBreakerV144(cxB, cyB, rawLabel) {
      const lines = splitBreakerLinesV144(rawLabel);
      let out = `
        <line x1="${cxB}" y1="${cyB - 12}" x2="${cxB}" y2="${cyB - 6}" stroke="#E2E8F0" stroke-width="1.9"/>
        <line x1="${cxB}" y1="${cyB + 6}" x2="${cxB}" y2="${cyB + 12}" stroke="#E2E8F0" stroke-width="1.9"/>
        <circle cx="${cxB}" cy="${cyB - 6}" r="2.2" fill="#F8FAFC"/>
        <circle cx="${cxB}" cy="${cyB + 6}" r="2.2" fill="#F8FAFC"/>
        <line x1="${cxB}" y1="${cyB - 6}" x2="${cxB - 8}" y2="${cyB + 5}" stroke="#FDE68A" stroke-width="2.1" stroke-linecap="round"/>
        <rect x="${cxB - 16}" y="${cyB - 2.5}" width="6" height="6" rx="1" fill="none" stroke="#CBD5E1" stroke-width="1.1"/>
        <line x1="${cxB - 10}" y1="${cyB + 0.5}" x2="${cxB - 4}" y2="${cyB + 0.5}" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 1"/>
      `;
      if (lines.length) {
        const maxLen = Math.max.apply(null, lines.map((l) => l.length));
        const pillW = Math.max(54, Math.round(maxLen * 5.8 + 14));
        const pillH = lines.length * 12 + 7;
        const pillX = cxB + 7;
        const pillY = Math.round(cyB - pillH / 2);
        out += `<rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="6" fill="rgba(11, 22, 41, 0.90)" stroke="rgba(148, 163, 184, 0.28)" stroke-width="1"/>`;
        lines.forEach((ln, idx) => {
          const ty = pillY + 12 + idx * 12;
          out += `<text direction="ltr" x="${pillX + 7}" y="${ty}" text-anchor="start" fill="${idx === 0 ? "#FFFFFF" : "#FDE68A"}" font-size="${idx === 0 ? "10.6" : "9.5"}" font-weight="${idx === 0 ? "900" : "700"}" font-family="system-ui, -apple-system, sans-serif">${escXml(ln)}</text>`;
        });
      }
      return out;
    }

    // 1. Draw Horizontal Distribution Busbars (Main Orange Transformer Busbar + Cyan Sub-Buses + Gold Comb Busbars on TR 2)
    (lay.horizBuses || []).forEach((hb) => {
      const stemColor = hb.isRootMainBus ? "#F37021" : (hb.isCombBusbar ? "#F59E0B" : "#38BDF8");
      svgParts.push(`
        <line x1="${hb.parentCx}" y1="${hb.parentBottomY}" x2="${hb.parentCx}" y2="${hb.busY}" stroke="${stemColor}" stroke-width="${hb.isRootMainBus ? "3.4" : "2.4"}" stroke-linecap="round"/>
      `);
      if (hb.isRootMainBus) {
        svgParts.push(`
          <line x1="${hb.x1}" y1="${hb.busY}" x2="${hb.x2}" y2="${hb.busY}" stroke="#F37021" stroke-width="4.2" stroke-linecap="round"/>
        `);
      } else if (hb.isCombBusbar) {
        svgParts.push(`
          <line x1="${hb.x1}" y1="${hb.busY - 2.5}" x2="${hb.x2}" y2="${hb.busY - 2.5}" stroke="#F59E0B" stroke-width="2.6" stroke-linecap="round"/>
          <line x1="${hb.x1}" y1="${hb.busY + 2.5}" x2="${hb.x2}" y2="${hb.busY + 2.5}" stroke="#FDE68A" stroke-width="2.6" stroke-linecap="round"/>
        `);
      } else if (hb.x2 > hb.x1) {
        svgParts.push(`
          <line x1="${hb.x1}" y1="${hb.busY}" x2="${hb.x2}" y2="${hb.busY}" stroke="#38BDF8" stroke-width="2.6" stroke-linecap="round"/>
        `);
      }
    });

    // 2. Draw Vertical Breaker Drops & Shared-Breaker Cable Forks (ordered strictly Right-to-Left!)
    (lay.edges || []).forEach((e) => {
      if (e.kind === "vertical_drop") {
        const lineCol = e.isAdd ? "#22C55E" : (e.isBusEdge ? "#F59E0B" : "#60A5FA");
        const midY = Math.round(e.y1 + (e.y2 - e.y1) * 0.48);
        svgParts.push(`
          <circle cx="${e.x1}" cy="${e.y1}" r="3.4" fill="${lineCol}"/>
          <line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2 - 4}" stroke="${lineCol}" stroke-width="2.1" ${e.isAdd ? 'stroke-dasharray="4 3"' : ""} marker-end="url(#jade-sld-arr)"/>
          ${(!e.isAdd && e.label) ? drawIecVerticalBreakerV144(e.x1, midY, e.label) : ""}
        `);
        if (!e.isAdd && sldState.editorOpen) {
          svgParts.push(`<g class="jade-dnd-drop-target" data-drop-kind="arrow" data-parent-code="${escXml(e.parentCode || "TR")}" data-child-code="${escXml(e.childCode || "")}">
            <rect x="${e.x1 - 16}" y="${e.y1 + 6}" width="32" height="${Math.max(20, e.y2 - e.y1 - 12)}" rx="10" fill="transparent"/>
          </g>`);
        }
      } else if (e.kind === "shared_vertical_fork") {
        const lineCol = e.isBusEdge ? "#F59E0B" : "#38BDF8";
        const brkY = Math.round(e.y1 + (e.forkY - e.y1) * 0.50);
        const minCx = Math.min.apply(null, e.childCxs);
        const maxCx = Math.max.apply(null, e.childCxs);
        svgParts.push(`
          <circle cx="${e.x1}" cy="${e.y1}" r="3.6" fill="${lineCol}"/>
          <line x1="${e.x1}" y1="${e.y1}" x2="${e.x1}" y2="${e.forkY}" stroke="${lineCol}" stroke-width="2.2"/>
          <circle cx="${e.x1}" cy="${e.forkY}" r="3.4" fill="#38BDF8"/>
          <line x1="${minCx}" y1="${e.forkY}" x2="${maxCx}" y2="${e.forkY}" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round"/>
          ${e.label ? drawIecVerticalBreakerV144(e.x1, brkY, e.label) : ""}
        `);
        e.childCxs.forEach((cCx) => {
          svgParts.push(`
            <line x1="${cCx}" y1="${e.forkY}" x2="${cCx}" y2="${e.y2 - 4}" stroke="#38BDF8" stroke-width="2.0" marker-end="url(#jade-sld-arr)"/>
          `);
        });
      }
    });

    // 3. Draw Panel Cards & "+ Add" Tile with FULL Untruncated Multi-Line Text!
    lay.placed.forEach((n) => {
      const x = n._x;
      const y = n._y;
      const w = n._w;
      const h = n._h || lay.NODE_H;

      if (n.node_kind === "add_tile") {
        svgParts.push(`
          <g class="jade-sld-node-group" onclick="jadeToggleAddBoxDrawer(true)">
            <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="rgba(22, 163, 74, 0.13)" stroke="#22C55E" stroke-width="1.8" stroke-dasharray="6 4"/>
            <circle cx="${x + w / 2}" cy="${y + 28}" r="13" fill="#16A34A"/>
            <text x="${x + w / 2}" y="${y + 33}" text-anchor="middle" fill="#FFFFFF" font-size="17" font-weight="900" font-family="system-ui, sans-serif">+</text>
            <text x="${x + w / 2}" y="${y + 58}" text-anchor="middle" fill="#86EFAC" font-size="12" font-weight="800" font-family="system-ui, sans-serif">${escXml(L("addInPathTitle") || "+ تزويد في المسار")}</text>
          </g>
        `);
        return;
      }

      const col = n._isBus
        ? { stroke: "#F59E0B", dot: "#FBBF24", fillGrad: "url(#jade-box-grad)" }
        : (n._isTap ? { stroke: "#38BDF8", dot: "#7DD3FC", fillGrad: "url(#jade-box-grad)" } : statusColors(n));
      const targetOpenCode = n.open_panel_code || (n.node_kind === "panel" ? n.panel_code : "");
      const safeJsCode = String(targetOpenCode || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
      const dispCode = n.display_code || n.panel_code;
      const nameLines = (n._nameLines && n._nameLines.length) ? n._nameLines : wrapTextLinesV144(n.name || "", 30, 3);
      const ampTxt = n.rated_current_a ? (String(n.rated_current_a).replace(/A$/i, "").trim() + "A") : "";
      const metaRaw = [typeLabel(n), ampTxt].filter(Boolean).join(" • ");
      const metaLines = (n._metaLines && n._metaLines.length) ? n._metaLines : wrapTextLinesV144(metaRaw, 33, 2);
      const clipId = "jade-node-clip-" + Math.round(x) + "-" + Math.round(y);

      const btnW = 56;
      const btnH = 25;
      const btnX = isRtl ? (x + 10) : (x + w - btnW - 10);
      const btnY = y + 10;
      const dotCx = isRtl ? (x + 16) : (x + w - 16);
      const dotCy = y + h - 14;
      const codeX = isRtl ? (x + w - 13) : (x + 13);
      const textAnchor = isRtl ? "end" : "start";
      const clickAttr = targetOpenCode ? `onclick="jadeOpenPanelFromTrDiagram('${escXml(safeJsCode)}')"` : (sldState.canEdit ? `onclick="jadeToggleAddBoxDrawer(true, '${escXml(n.panel_code)}')"` : "");

      const nameSvg = nameLines.map((ln, idx) =>
        `<text x="${codeX}" y="${y + 49 + idx * 14.5}" text-anchor="${textAnchor}" fill="#F1F5F9" font-size="10.6" font-weight="700" font-family="system-ui, -apple-system, sans-serif">${escXml(ln)}</text>`
      ).join("");

      const metaStartY = y + h - 11 - (metaLines.length - 1) * 12;
      const metaSvg = metaLines.map((ln, idx) =>
        `<text x="${codeX}" y="${metaStartY + idx * 12}" text-anchor="${textAnchor}" fill="#93C5FD" font-size="9.5" font-weight="700" font-family="system-ui, -apple-system, sans-serif">${escXml(ln)}</text>`
      ).join("");

      svgParts.push(`
        <defs>
          <clipPath id="${clipId}">
            <rect x="${x + 5}" y="${y + 3}" width="${w - 10}" height="${h - 6}" rx="10"/>
          </clipPath>
        </defs>
        <g class="jade-sld-node-group ${sldState.editorOpen ? "jade-dnd-draggable" : ""}" data-sld-node-key="${escXml(n.panel_code || "")}" ${clickAttr} style="cursor:${(targetOpenCode || sldState.canEdit) ? "pointer" : "default"};">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${col.fillGrad}" stroke="${col.stroke}" stroke-width="1.9"/>
          <g clip-path="url(#${clipId})">
            <circle cx="${dotCx}" cy="${dotCy}" r="4.5" fill="${col.dot}"/>

            ${targetOpenCode ? `
              <rect x="${btnX}" y="${btnY}" width="${btnW}" height="${btnH}" rx="12.5" fill="#F37021"/>
              <text direction="ltr" x="${btnX + btnW / 2}" y="${btnY + 16.5}" text-anchor="middle" fill="#FFFFFF" font-size="11.5" font-weight="800" font-family="system-ui, -apple-system, sans-serif">${escXml(L("openBtn") || "فتح ←")}</text>
            ` : ""}

            <text direction="ltr" x="${codeX}" y="${y + 27}" text-anchor="${textAnchor}" fill="#FFFFFF" font-size="12.5" font-weight="900" font-family="system-ui, -apple-system, sans-serif">${escXml(dispCode)}</text>
            ${nameSvg}
            ${metaSvg}
          </g>
          ${sldState.editorOpen ? `
            <g class="jade-dnd-grip" pointer-events="none">
              <rect x="${x + w / 2 - 18}" y="${y + 4}" width="36" height="5" rx="2.5" fill="rgba(148,163,184,0.45)"/>
            </g>
          ` : ""}
        </g>
        ${sldState.editorOpen ? `
          <g class="jade-dnd-drop-target" data-drop-kind="under_node" data-parent-code="${escXml(n.panel_code || "")}">
            <line x1="${x + w / 2}" y1="${y + h}" x2="${x + w / 2}" y2="${y + h + 16}" stroke="#22C55E" stroke-width="1.8" stroke-dasharray="3 2"/>
            <rect x="${x + w / 2 - 28}" y="${y + h + 4}" width="56" height="22" rx="11" fill="rgba(22,163,74,0.18)" stroke="#22C55E" stroke-width="1.2"/>
            <text x="${x + w / 2}" y="${y + h + 18.5}" text-anchor="middle" fill="#86EFAC" font-size="10" font-weight="800" font-family="system-ui, sans-serif">+ ربط</text>
          </g>
        ` : ""}
      `);
    });

    svgParts.push(`</svg>`);
    vp.innerHTML = svgParts.join("");
    applyZoomToSvg();
    // Start native viewport scroll cleanly from the LEFT (Q1 -> Q2 -> Q3...)
    try {
      vp.style.direction = "ltr";
      if (vp.scrollWidth > vp.clientWidth + 20) {
        vp.scrollLeft = 0;
      }
    } catch (_) {}
  }

  function renderAddBoxDrawer(preselectedParent) {
    const mount = document.getElementById("jade-sld-addbox-mount-v39");
    if (!mount) return;
    if (!sldState.addBoxOpen || (!sldState.canEdit && !sldState.canAddPanel)) {
      mount.classList.add("hidden");
      mount.innerHTML = "";
      return;
    }
    mount.classList.remove("hidden");
    const isRtl = I18N[getLang()].dir === "rtl";

    // Technicians with add_panel (non-admin) jump straight to modeNewPanel
    if (!sldState.canEdit && sldState.canAddPanel) {
      sldState.addMode = "new_panel";
    }

    const parentOptions = [
      `<option value="TR">${escXml(L("fedDirect"))}</option>`,
      ...sldState.nodes.map((n) => {
        const sel = preselectedParent === n.panel_code ? "selected" : "";
        const lbl = (n.display_code || n.panel_code) + " — " + n.name;
        return `<option value="${escXml(n.panel_code)}" ${sel}>${escXml(L("fedFromPrefix") + lbl)}</option>`;
      })
    ].join("");

    const allKnownPanels = sldState.attachablePanels.length ? sldState.attachablePanels : sldState.nodes.filter((n) => n.node_kind === "panel");
    const linkPanelOptions = [
      `<option value="">${escXml(L("boxNoLink"))}</option>`,
      ...allKnownPanels.map((p) => `<option value="${escXml(p.panel_code)}">${escXml(p.panel_code + " — " + p.name)}</option>`)
    ].join("");

    const attachCandidates = sldState.attachablePanels.filter((p) => !p.on_this_tr);
    const attachList = attachCandidates.length ? attachCandidates : sldState.attachablePanels;

    let bodyHtml = "";
    if (sldState.addMode === "custom_box" && sldState.canEdit) {
      bodyHtml = `
        <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
          <button type="button" onclick="(function(){var t=document.getElementById('inp-sld-box-title'),c=document.getElementById('inp-sld-box-code'),a=document.getElementById('inp-sld-box-amp');if(t)t.value='بسبار كهرباء / Busduct';if(c)c.value='BUS-1';if(a)a.value='3200A';})()" style="flex:1;padding:7px 8px;border-radius:10px;border:1px solid #F59E0B;background:rgba(245,158,11,0.16);color:#FDE68A;font-size:11.5px;font-weight:800;cursor:pointer;">⚡ بسبار كهرباء (Busduct)</button>
          <button type="button" onclick="(function(){var t=document.getElementById('inp-sld-box-title'),c=document.getElementById('inp-sld-box-code'),a=document.getElementById('inp-sld-box-amp');if(t)t.value='تاب أوف / Tap-off Box';if(c)c.value='TAP-1';if(a)a.value='250A';})()" style="flex:1;padding:7px 8px;border-radius:10px;border:1px solid #38BDF8;background:rgba(56,189,248,0.16);color:#BAE6FD;font-size:11.5px;font-weight:800;cursor:pointer;">🔌 تاب أوف (Tap-off)</button>
        </div>
        <div class="jade-sld-ed-grid" style="margin-bottom:8px;">
          <div>
            <label style="display:block;font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">${escXml(L("boxTitleLbl"))}</label>
            <input id="inp-sld-box-title" type="text" class="inp" style="padding:7px 9px;font-size:12.5px;" placeholder="${escXml(L("boxTitlePh"))}">
          </div>
          <div>
            <label style="display:block;font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">${escXml(L("boxCodeLbl"))}</label>
            <input id="inp-sld-box-code" type="text" class="inp" style="padding:7px 9px;font-size:12.5px;" placeholder="${escXml(L("boxCodePh"))}">
          </div>
        </div>
        <div class="jade-sld-ed-grid" style="margin-bottom:8px;">
          <div>
            <label style="display:block;font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">${escXml(L("sourceLbl"))}</label>
            <select id="sel-sld-box-parent" class="inp" style="padding:7px 9px;font-size:12.5px;">${parentOptions}</select>
          </div>
          <div>
            <label style="display:block;font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">${escXml(L("boxAmpLbl"))}</label>
            <input id="inp-sld-box-amp" type="text" class="inp" style="padding:7px 9px;font-size:12.5px;" placeholder="${escXml(L("boxAmpPh"))}">
          </div>
        </div>
        <div style="margin-bottom:10px;">
          <label style="display:block;font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">${escXml(L("boxLinkLbl"))}</label>
          <select id="sel-sld-box-link" class="inp" style="padding:7px 9px;font-size:12.5px;">${linkPanelOptions}</select>
        </div>
        <button type="button" id="btn-submit-add-box-v39" class="btn btn-blue" style="width:100%;" onclick="jadeSubmitAddCustomBox()">${escXml(L("addBoxSubmit"))}</button>
      `;
    } else if (sldState.addMode === "attach_panel" && sldState.canEdit) {
      if (!attachList.length) {
        bodyHtml = `<p style="font-size:12.5px;color:#64748B;padding:8px 0;">${escXml(L("noAttachable"))}</p>`;
      } else {
        const pOpts = attachList.map((p) => {
          const trTag = p.current_tr ? ` [TR-${p.current_tr}]` : "";
          return `<option value="${escXml(p.panel_code)}">${escXml(p.panel_code + " — " + p.name + trTag)}</option>`;
        }).join("");
        bodyHtml = `
          <div style="margin-bottom:8px;">
            <label style="display:block;font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">${escXml(L("selectPanelLbl"))}</label>
            <select id="sel-sld-attach-code" class="inp" style="padding:7px 9px;font-size:12.5px;">${pOpts}</select>
          </div>
          <div class="jade-sld-ed-grid" style="margin-bottom:10px;">
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">${escXml(L("sourceLbl"))}</label>
              <select id="sel-sld-attach-parent" class="inp" style="padding:7px 9px;font-size:12.5px;">${parentOptions}</select>
            </div>
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">${escXml(L("branchInfoLbl"))}</label>
              <input id="inp-sld-attach-branch" type="text" class="inp" style="padding:7px 9px;font-size:12.5px;" placeholder="${escXml(L("branchPlaceholder"))}">
            </div>
          </div>
          <button type="button" id="btn-submit-attach-v39" class="btn btn-blue" style="width:100%;" onclick="jadeSubmitAttachExistingPanel()">${escXml(L("attachSubmit"))}</button>
        `;
      }
    } else {
      bodyHtml = `
        <p style="font-size:12.5px;color:#334155;line-height:1.6;margin-bottom:10px;">${escXml(L("newPanelDesc"))}</p>
        <button type="button" class="btn btn-blue" style="width:100%;" onclick="jadeLaunchNewPanelWizardForTr()">${escXml(L("newPanelBtn"))}</button>
      `;
    }

    mount.innerHTML = `
      <div class="jade-sld-drawer" style="direction:${isRtl ? "rtl" : "ltr"};">
        <div style="font-size:13px;font-weight:800;color:#0A4D9C;margin-bottom:8px;">${escXml(L("addDrawerTitle"))}</div>
        ${sldState.canEdit ? `
          <div class="jade-sld-mode-tabs">
            <button type="button" class="jade-sld-mode-tab ${sldState.addMode === "custom_box" ? "active" : ""}" onclick="jadeSwitchAddBoxMode('custom_box')">${escXml(L("modeCustomBox"))}</button>
            <button type="button" class="jade-sld-mode-tab ${sldState.addMode === "attach_panel" ? "active" : ""}" onclick="jadeSwitchAddBoxMode('attach_panel')">${escXml(L("modeAttachPanel"))}</button>
            <button type="button" class="jade-sld-mode-tab ${sldState.addMode === "new_panel" ? "active" : ""}" onclick="jadeSwitchAddBoxMode('new_panel')">${escXml(L("modeNewPanel"))}</button>
          </div>
        ` : ""}
        ${bodyHtml}
        <div id="msg-add-box-v39" style="font-size:12px;font-weight:700;margin-top:6px;"></div>
      </div>
    `;
  }

  window.jadeToggleAddBoxDrawer = function (forceOpen, parentCode) {
    if (forceOpen === true) {
      sldState.addBoxOpen = true;
    } else {
      sldState.addBoxOpen = !sldState.addBoxOpen;
    }
    if (sldState.addBoxOpen) {
      sldState.editorOpen = false;
      renderAdminEditor();
    }
    renderDiagramSvg();
    renderAddBoxDrawer(parentCode || "TR");
  };

  window.jadeSwitchAddBoxMode = function (mode) {
    sldState.addMode = mode;
    renderAddBoxDrawer("TR");
  };

  window.jadeSubmitAddCustomBox = async function () {
    const titleEl = document.getElementById("inp-sld-box-title");
    const codeEl = document.getElementById("inp-sld-box-code");
    const parEl = document.getElementById("sel-sld-box-parent");
    const ampEl = document.getElementById("inp-sld-box-amp");
    const linkEl = document.getElementById("sel-sld-box-link");
    const msg = document.getElementById("msg-add-box-v39");
    const btn = document.getElementById("btn-submit-add-box-v39");

    const title = (titleEl && titleEl.value || "").trim();
    if (title.length < 2) {
      if (msg) { msg.style.color = "#DC2626"; msg.textContent = L("boxTitleLbl"); }
      return;
    }
    if (btn) btn.disabled = true;
    try {
      const res = await window.fetch("/api/transformers/" + sldState.trNum + "/diagram/add-box", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          mode: "custom_box",
          title: title,
          code_label: (codeEl && codeEl.value || "").trim() || "BOX",
          parent_code: (parEl && parEl.value) || "TR",
          rating_a: (ampEl && ampEl.value || "").trim(),
          branch_label: (ampEl && ampEl.value || "").trim(),
          linked_panel_code: (linkEl && linkEl.value) || ""
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (msg) { msg.style.color = "#DC2626"; msg.textContent = L("saveErr") + (data.error || res.status); }
      } else {
        sldState.nodes = Array.isArray(data.nodes) ? data.nodes : sldState.nodes;
        if (Array.isArray(data.attachable_panels)) sldState.attachablePanels = data.attachable_panels;
        sldState.addBoxOpen = false;
        renderDiagramSvg();
        renderAddBoxDrawer();
        if (typeof window.showToast === "function") window.showToast(L("savedOk"));
      }
    } catch (_e) {
      if (msg) { msg.style.color = "#DC2626"; msg.textContent = L("saveErr") + "Network"; }
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.jadeSubmitAttachExistingPanel = async function () {
    const codeEl = document.getElementById("sel-sld-attach-code");
    const parEl = document.getElementById("sel-sld-attach-parent");
    const brEl = document.getElementById("inp-sld-attach-branch");
    const msg = document.getElementById("msg-add-box-v39");
    const btn = document.getElementById("btn-submit-attach-v39");

    const pCode = (codeEl && codeEl.value) || "";
    if (!pCode) return;
    if (btn) btn.disabled = true;
    try {
      const res = await window.fetch("/api/transformers/" + sldState.trNum + "/diagram/add-box", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          mode: "attach_panel",
          panel_code: pCode,
          parent_code: (parEl && parEl.value) || "TR",
          branch_label: (brEl && brEl.value || "").trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (msg) { msg.style.color = "#DC2626"; msg.textContent = L("saveErr") + (data.error || res.status); }
      } else {
        sldState.nodes = Array.isArray(data.nodes) ? data.nodes : sldState.nodes;
        if (Array.isArray(data.attachable_panels)) sldState.attachablePanels = data.attachable_panels;
        sldState.addBoxOpen = false;
        renderDiagramSvg();
        renderAddBoxDrawer();
        if (typeof window.showToast === "function") window.showToast(L("savedOk"));
        try {
          if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.refreshOperationalData === "function") {
            window.__JADE_BRIDGE__.refreshOperationalData();
          }
        } catch (_e) {}
      }
    } catch (_e) {
      if (msg) { msg.style.color = "#DC2626"; msg.textContent = L("saveErr") + "Network"; }
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.jadeDeleteCustomSldBox = async function (boxId) {
    if (!boxId) return;
    try {
      const res = await window.fetch("/api/transformers/" + sldState.trNum + "/diagram/box/" + encodeURIComponent(boxId), {
        method: "DELETE",
        headers: getAuthHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        sldState.nodes = Array.isArray(data.nodes) ? data.nodes : [];
        sldState.draftNodes = sldState.nodes.map((n, idx) => Object.assign({}, n, { order: idx }));
        renderDiagramSvg();
        renderAdminEditor();
      }
    } catch (_e) {}
  };

  function renderAdminEditor() {
    const mount = document.getElementById("jade-sld-editor-mount-v39");
    if (!mount) return;
    if (!sldState.canEdit || !sldState.editorOpen) {
      mount.classList.add("hidden");
      mount.innerHTML = "";
      return;
    }
    mount.classList.remove("hidden");
    const isRtl = I18N[getLang()].dir === "rtl";

    const rowsHtml = sldState.draftNodes.map((n, idx) => {
      const otherOpts = sldState.draftNodes
        .filter((o) => o.panel_code !== n.panel_code)
        .map((o) => {
          const sel = n.parent_code === o.panel_code ? "selected" : "";
          const codeTxt = o.display_code || o.panel_code;
          return `<option value="${escXml(o.panel_code)}" ${sel}>${escXml(L("fedFromPrefix") + codeTxt + " (" + o.name + ")")}</option>`;
        })
        .join("");

      const isCustom = n.node_kind === "custom_box";
      const safeBid = String(n.panel_code || "").replace(/'/g, "\\'");

      return `
        <div class="jade-sld-ed-row">
          <div class="jade-sld-ed-head">
            <strong style="font-size:13px; color:${isCustom ? "#7E22CE" : "#0A4D9C"};">#${idx + 1} — ${isCustom ? "📦 " : ""}${escXml(n.display_code || n.panel_code)} (${escXml(n.name)})</strong>
            <div style="display:flex; gap:5px;">
              <button type="button" class="jade-sld-ord-btn" onclick="jadeMoveSldNode(${idx}, -1)" ${idx === 0 ? "disabled" : ""}>&#9650;</button>
              <button type="button" class="jade-sld-ord-btn" onclick="jadeMoveSldNode(${idx}, 1)" ${idx === sldState.draftNodes.length - 1 ? "disabled" : ""}>&#9660;</button>
              ${isCustom ? `<button type="button" class="jade-sld-del-btn" onclick="jadeDeleteCustomSldBox('${escXml(safeBid)}')">&#128465;</button>` : ""}
            </div>
          </div>
          <div class="jade-sld-ed-grid">
            <div>
              <label style="display:block; font-size:11.5px; color:#475569; margin-bottom:3px;">${escXml(L("sourceLbl"))}</label>
              <select class="inp" style="padding:7px 9px; font-size:12.5px;" onchange="jadeChangeSldParent(${idx}, this.value)">
                <option value="TR" ${(!n.parent_code || n.parent_code === "TR") ? "selected" : ""}>${escXml(L("fedDirect"))}</option>
                ${otherOpts}
              </select>
            </div>
            <div>
              <label style="display:block; font-size:11.5px; color:#475569; margin-bottom:3px;">${escXml(L("branchInfoLbl"))}</label>
              <input type="text" class="inp" style="padding:7px 9px; font-size:12.5px;" value="${escXml(n.branch_label || "")}" placeholder="${escXml(L("branchPlaceholder"))}" oninput="jadeChangeSldBranchLabel(${idx}, this.value)">
            </div>
          </div>
        </div>
      `;
    }).join("");

    mount.innerHTML = `
      <div class="jade-sld-drawer" style="direction:${isRtl ? "rtl" : "ltr"};">
        <div style="margin-bottom:10px;">
          <label style="display:block; font-size:12px; font-weight:700; color:#0A4D9C; margin-bottom:4px;">${escXml(L("busbarFieldLbl"))}</label>
          <input type="text" class="inp" style="padding:8px 10px; font-size:12.5px;" value="${escXml(sldState.draftBusbar)}" oninput="jadeChangeSldBusbar(this.value)">
        </div>
        <p style="font-size:12px; color:#475569; margin-bottom:8px;">${escXml(L("editorHint"))}</p>
        ${rowsHtml}
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:10px; flex-wrap:wrap;">
          <button type="button" id="btn-save-tr-sld-v39" class="btn btn-blue" style="flex:1; min-width:150px;" onclick="jadeSaveTrPathLayout()">${escXml(L("savePathBtn"))}</button>
          <span id="msg-save-tr-sld-v39" style="font-size:12px; font-weight:700;"></span>
        </div>
      </div>
    `;
  }

    window.__JADE_SLD_LIVE_API_V70__ = {
    getState: function () { return sldState; },
    isLocalEditing: function () {
      var delModal = document.getElementById("jade-sld-del-modal-v46");
      var delOpen = Boolean(delModal && !delModal.classList.contains("hidden") && delModal.style.display !== "none");
      return Boolean(sldState.canEdit && (sldState.editorOpen || sldState.addBoxOpen || delOpen || window.__JADE_SLD_DELETE_MODE_V72__));
    },
    getLocalAction: function () {
      if (sldState.addBoxOpen) return "adding";
      if (sldState.editorOpen) return "reordering";
      return "editing";
    },
    isModalVisible: function () {
      var topbar = document.getElementById("jade-sld-topbar-v39");
      if (!topbar) return false;
      return Boolean(topbar.offsetParent !== null);
    },
    reloadCurrentDiagramSilently: async function () {
      if (sldState.editorOpen || sldState.addBoxOpen) return;
      try {
        var r = await window.fetch("/api/transformers/" + sldState.trNum + "/diagram", {
          headers: getAuthHeaders(),
          cache: "no-store"
        });
        if (!r.ok) return;
        var d = await r.json();
        if (d && d.ok) {
          sldState.busbarLabel = d.busbar_label || "";
          sldState.nodes = Array.isArray(d.nodes) ? d.nodes : [];
          sldState.attachablePanels = Array.isArray(d.attachable_panels) ? d.attachable_panels : sldState.attachablePanels;
          renderDiagramSvg();
        }
      } catch (_) {}
    }
  };

    window.__JADE_SLD_DND_API__ = {
    isEditOpen: function () { return Boolean(sldState.editorOpen && sldState.canEdit); },
    getState: function () { return sldState; },
    rerender: function () { renderDiagramSvg(); renderAdminEditor(); },
    persistDraftKeepOpen: async function () {
      try {
        const payload = {
          busbar_label: sldState.draftBusbar,
          nodes: sldState.draftNodes.map((n, idx) => ({
            panel_code: n.panel_code,
            parent_code: n.parent_code || "TR",
            order: idx,
            branch_label: n.branch_label || ""
          }))
        };
        const res = await window.fetch("/api/transformers/" + sldState.trNum + "/diagram", {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          sldState.busbarLabel = (data.busbar_label != null) ? String(data.busbar_label) : sldState.draftBusbar;
          sldState.nodes = Array.isArray(data.nodes) ? data.nodes : sldState.draftNodes.map((x) => Object.assign({}, x));
          sldState.draftNodes = sldState.nodes.map((n, idx) => Object.assign({}, n, { order: idx }));
          renderDiagramSvg();
          renderAdminEditor();
          if (typeof window.showToast === "function") window.showToast("✓ تم نقل المربع وحفظ المسار");
          try {
            if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.refreshOperationalData === "function") {
              window.__JADE_BRIDGE__.refreshOperationalData();
            }
          } catch (_e) {}
        } else if (typeof window.showToast === "function") {
          window.showToast("تعذر حفظ النقل: " + (data.error || res.status));
        }
      } catch (_err) {
        if (typeof window.showToast === "function") window.showToast("تعذر الاتصال لحفظ المسار");
      }
    }
  };

  window.jadeToggleTrPathEditor = function () {
    if (window.__JADE_SLD_DELETE_MODE_V72__) {
      window.__JADE_SLD_DELETE_MODE_V72__ = false;
      if (typeof window.__jadeSyncDeleteModeUiV72 === "function") window.__jadeSyncDeleteModeUiV72();
    }
    if (!sldState.canEdit) return;
    sldState.editorOpen = !sldState.editorOpen;
    if (sldState.editorOpen) {
      sldState.addBoxOpen = false;
      renderAddBoxDrawer();
      sldState.draftBusbar = sldState.busbarLabel;
      sldState.draftNodes = sldState.nodes.map((n, idx) => Object.assign({}, n, { order: idx }));
    }
    renderDiagramSvg();
    renderAdminEditor();
  };

  window.jadeMoveSldNode = function (idx, delta) {
    const target = idx + delta;
    if (target < 0 || target >= sldState.draftNodes.length) return;
    const tmp = sldState.draftNodes[idx];
    sldState.draftNodes[idx] = sldState.draftNodes[target];
    sldState.draftNodes[target] = tmp;
    sldState.draftNodes.forEach((n, i) => { n.order = i; });
    renderDiagramSvg();
    renderAdminEditor();
  };

  window.jadeChangeSldParent = function (idx, val) {
    if (!sldState.draftNodes[idx]) return;
    sldState.draftNodes[idx].parent_code = val || "TR";
    renderDiagramSvg();
  };

  window.jadeChangeSldBranchLabel = function (idx, val) {
    if (!sldState.draftNodes[idx]) return;
    sldState.draftNodes[idx].branch_label = val;
    renderDiagramSvg();
  };

  window.jadeChangeSldBusbar = function (val) {
    sldState.draftBusbar = val;
    renderDiagramSvg();
  };

  window.jadeSaveTrPathLayout = async function () {
    const btn = document.getElementById("btn-save-tr-sld-v39");
    const msg = document.getElementById("msg-save-tr-sld-v39");
    if (btn) {
      btn.disabled = true;
      btn.textContent = L("savingBtn");
    }
    try {
      const payload = {
        busbar_label: sldState.draftBusbar,
        nodes: sldState.draftNodes.map((n, idx) => ({
          panel_code: n.panel_code,
          parent_code: n.parent_code || "TR",
          order: idx,
          branch_label: n.branch_label || ""
        }))
      };
      const res = await window.fetch("/api/transformers/" + sldState.trNum + "/diagram", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (msg) {
          msg.style.color = "#DC2626";
          msg.textContent = L("saveErr") + (data.error || res.status);
        }
      } else {
        sldState.busbarLabel = (data.busbar_label != null) ? String(data.busbar_label) : sldState.draftBusbar;
        sldState.nodes = Array.isArray(data.nodes) ? data.nodes : sldState.draftNodes;
        sldState.editorOpen = false;
        renderDiagramSvg();
        renderAdminEditor();
        if (typeof window.showToast === "function") window.showToast(L("savedOk"));
        try {
          if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.refreshOperationalData === "function") {
            window.__JADE_BRIDGE__.refreshOperationalData();
          }
        } catch (_e) {}
      }
    } catch (_err) {
      if (msg) {
        msg.style.color = "#DC2626";
        msg.textContent = L("saveErr") + "Network";
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = L("savePathBtn");
      }
    }
  };

  async function loadAndRenderTransformerDiagram(trNum) {
    injectStyles();
    const modal = findTransformerModal();
    if (!modal || modal.classList.contains("hidden")) return;

    sldState.trNum = trNum || detectActiveTrNum(modal);
    sldState.zoom = 1.0;
    sldState.editorOpen = false;
    sldState.addBoxOpen = false;
    ensureStageContainer(modal);

    const vp = document.getElementById("jade-sld-viewport-v39");
    if (vp) {
      vp.innerHTML = `<div style="color:#93C5FD; padding:45px 12px; font-size:13px;">${escXml(L("loadingTr"))}</div>`;
    }
    renderAddBoxDrawer();
    renderAdminEditor();

    try {
      const res = await window.fetch("/api/transformers/" + sldState.trNum + "/diagram", {
        method: "GET",
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        const _isAdmRole = String(data.viewer_role || '').toLowerCase() === 'admin';
        sldState.canEdit = Boolean(data.can_edit_diagram);
        sldState.canAddPanel = Boolean(data.can_add_panel);
        sldState.busbarLabel = (data.busbar_label != null) ? String(data.busbar_label) : "";
        sldState.nodes = Array.isArray(data.nodes) ? data.nodes : [];
        sldState.attachablePanels = Array.isArray(data.attachable_panels) ? data.attachable_panels : [];
        if (!sldState.nodes.length) {
          const domScraped = scrapeFallbackNodesFromModalDom(modal);
          if (domScraped.length) sldState.nodes = domScraped;
        }
        renderDiagramSvg();
        return;
      }
    } catch (_e) {}

    // Offline / fallback using modal's RBAC-filtered tree list or state.panels
    let isAdm = false;
    let canAdd = false;
    let fallbackPanels = [];
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        const st = window.__JADE_BRIDGE__.getState();
        isAdm = Boolean(st && st.me && (st.me.role === 'admin' || (Array.isArray(st.me.permissions) && st.me.permissions.indexOf('add_panel') !== -1)));
        const perms = (st && st.me && st.me.permissions) || [];
        canAdd = isAdm || perms.includes("add_panel");
        fallbackPanels = ((st && st.panels) || []).filter((p) => Number(p.transformer_number) === Number(sldState.trNum));
      }
    } catch (_e) {}

    sldState.canEdit = Boolean(isAdm || (window.JADE_RBAC && window.JADE_RBAC.canManageTrPaths && window.JADE_RBAC.canManageTrPaths()));
    sldState.canAddPanel = canAdd;
    if (fallbackPanels.length) {
      sldState.nodes = fallbackPanels.map((p, idx) => ({
        node_kind: "panel",
        panel_code: p.panel_code,
        display_code: p.panel_code,
        open_panel_code: p.panel_code,
        name: p.name || p.panel_code,
        panel_type: p.panel_type || "sub",
        rated_current_a: p.rated_current_a || p.main_breaker_rating || "",
        parent_code: p.fed_from_panel_code || "TR",
        branch_label: p.feeder_breaker_info || p.rated_current_a || "",
        health_status: "safe",
        order: idx
      }));
    } else {
      sldState.nodes = scrapeFallbackNodesFromModalDom(modal);
    }
    renderDiagramSvg();
  }

  window.__jadeGetSldBusbarStateV58 = function () { return { trNum: sldState.trNum, busbarLabel: sldState.busbarLabel }; };
  window.__jadeCanEditSldV58 = function () { return Boolean(sldState.canEdit || sldState.canAddPanel); };
  window.__jadeSetSldBusbarLocalV58 = function (trNum, txt) {
    if (Number(sldState.trNum) === Number(trNum)) {
      sldState.busbarLabel = String(txt == null ? '' : txt);
      sldState.draftBusbar = sldState.busbarLabel;
      renderDiagramSvg();
      renderAdminEditor();
    }
  };

  function setupHooks() {
    injectStyles();

    document.addEventListener("click", function (ev) {
      const grid = document.getElementById("tr-cards-grid");
      if (!grid) return;
      const card = ev.target && ev.target.closest ? ev.target.closest("#tr-cards-grid > *") : null;
      if (card) {
        const children = Array.from(grid.children);
        const idx = children.indexOf(card);
        const m = (card.textContent || "").match(/[1-6]/);
        sldState.trNum = m ? parseInt(m[0], 10) : (idx >= 0 ? idx + 1 : 1);
        setTimeout(() => loadAndRenderTransformerDiagram(sldState.trNum), 55);
      }
    }, true);

    if (typeof window.openModal === "function" && !window.openModal.__jadeSldWrappedV39) {
      const origOpen = window.openModal;
      const wrappedOpen = function (modalId) {
        const out = origOpen.apply(this, arguments);
        const m = findTransformerModal();
        if (m && (!modalId || m.id === modalId || !m.classList.contains("hidden"))) {
          setTimeout(() => loadAndRenderTransformerDiagram(detectActiveTrNum(m)), 40);
        }
        return out;
      };
      wrappedOpen.__jadeSldWrappedV39 = true;
      window.openModal = wrappedOpen;
    }

    const m = findTransformerModal();
    if (m && !m.__jadeSldObservedV39) {
      m.__jadeSldObservedV39 = true;
      let wasHidden = m.classList.contains("hidden");
      const obs = new MutationObserver(() => {
        const nowHidden = m.classList.contains("hidden");
        if (wasHidden && !nowHidden) {
          setTimeout(() => loadAndRenderTransformerDiagram(detectActiveTrNum(m)), 35);
        }
        wasHidden = nowHidden;
      });
      obs.observe(m, { attributes: true, attributeFilter: ["class", "style"] });
    }

    if (typeof window.setLang === "function" && !window.setLang.__jadeSldWrappedV39) {
      const prevLang = window.setLang;
      const wrappedLang = function () {
        const r = prevLang.apply(this, arguments);
        const mod = findTransformerModal();
        if (mod && !mod.classList.contains("hidden")) {
          renderDiagramSvg();
          renderAddBoxDrawer();
          renderAdminEditor();
        }
        return r;
      };
      wrappedLang.__jadeSldWrappedV39 = true;
      window.setLang = wrappedLang;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupHooks);
  } else {
    setupHooks();
  }
})();

/* === JADE_SLD_FULLSCREEN_V42_START === */
(function () {
  "use strict";
  if (window.__JADE_SLD_FULLSCREEN_V45__) return;
  window.__JADE_SLD_FULLSCREEN_V45__ = true;
  window.__JADE_SLD_FULLSCREEN_V42__ = true;

  var STYLE_ID = "jade-sld-fullscreen-v42-css";
  var MIN_SCALE = 0.35;
  var BASE_MAX_SCALE = 14.0;
  var TAP_SLOP_PX = 8;

  function injectFullscreenStyles() {
    var existing = document.getElementById(STYLE_ID);
    if (existing && existing.getAttribute("data-ver") === "45") return;
    var st = existing || document.createElement("style");
    st.id = STYLE_ID;
    st.setAttribute("data-ver", "45");
    st.textContent = [
      ".jade-sld-fs-overlay.hidden, .jade-sld-fs-dialog.hidden, .jade-sld-fs-hidden, [data-jade-sld-hide='1'] {",
      "  display: none !important;",
      "}",
      ".jade-sld-fs-overlay:not(.hidden) {",
      "  position: fixed !important;",
      "  inset: 0 !important;",
      "  top: 0 !important; right: 0 !important; bottom: 0 !important; left: 0 !important;",
      "  width: 100vw !important;",
      "  height: 100vh !important;",
      "  height: 100dvh !important;",
      "  max-width: none !important;",
      "  max-height: none !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  border-radius: 0 !important;",
      "  background: #081120 !important;",
      "  align-items: stretch !important;",
      "  justify-content: stretch !important;",
      "}",
      ".jade-sld-fs-dialog:not(.hidden) {",
      "  position: fixed !important;",
      "  inset: 0 !important;",
      "  top: 0 !important; right: 0 !important; bottom: 0 !important; left: 0 !important;",
      "  width: 100vw !important;",
      "  max-width: 100vw !important;",
      "  height: 100vh !important;",
      "  height: 100dvh !important;",
      "  max-height: 100dvh !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  border-radius: 0 !important;",
      "  border: none !important;",
      "  box-shadow: none !important;",
      "  background: #0b1526 !important;",
      "  display: flex !important;",
      "  flex-direction: column !important;",
      "  overflow: hidden !important;",
      "  transform: none !important;",
      "  filter: none !important;",
      "  backdrop-filter: none !important;",
      "  -webkit-backdrop-filter: none !important;",
      "}",
      ".jade-sld-fs-header {",
      "  flex: 0 0 auto !important;",
      "  width: 100% !important;",
      "  margin: 0 !important;",
      "  padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px 14px !important;",
      "  background: #0d182c !important;",
      "  border-bottom: 1px solid rgba(148, 163, 184, 0.18) !important;",
      "  border-radius: 0 !important;",
      "  display: flex !important;",
      "  align-items: center !important;",
      "  justify-content: space-between !important;",
      "  gap: 10px !important;",
      "  box-sizing: border-box !important;",
      "  color: #f8fafc !important;",
      "}",
      ".jade-sld-fs-header *:not(button):not(.pill):not(.badge) {",
      "  color: #f8fafc !important;",
      "  text-shadow: none !important;",
      "  margin-top: 0 !important;",
      "  margin-bottom: 0 !important;",
      "}",
      ".jade-sld-fs-header button {",
      "  background: rgba(255, 255, 255, 0.12) !important;",
      "  color: #ffffff !important;",
      "  border: 1px solid rgba(255, 255, 255, 0.28) !important;",
      "  border-radius: 10px !important;",
      "  padding: 6px 14px !important;",
      "  font-size: 13px !important;",
      "  font-weight: 700 !important;",
      "  text-shadow: none !important;",
      "  flex: 0 0 auto !important;",
      "}",
      ".jade-sld-fs-chain {",
      "  display: flex !important;",
      "  flex-direction: column !important;",
      "  flex: 1 1 auto !important;",
      "  width: 100% !important;",
      "  min-width: 0 !important;",
      "  min-height: 0 !important;",
      "  max-width: none !important;",
      "  max-height: none !important;",
      "  height: auto !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  border-radius: 0 !important;",
      "  border: none !important;",
      "  box-shadow: none !important;",
      "  background: #0b1526 !important;",
      "  overflow: hidden !important;",
      "}",
      ".jade-sld-fs-toolbar {",
      "  flex: 0 0 auto !important;",
      "  width: 100% !important;",
      "  border-radius: 0 !important;",
      "  margin: 0 !important;",
      "  box-sizing: border-box !important;",
      "}",
      ".jade-sld-fs-viewport {",
      "  flex: 1 1 auto !important;",
      "  width: 100% !important;",
      "  min-width: 0 !important;",
      "  min-height: 0 !important;",
      "  max-width: none !important;",
      "  max-height: none !important;",
      "  height: auto !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  padding-bottom: env(safe-area-inset-bottom, 0px) !important;",
      "  border-radius: 0 !important;",
      "  border: none !important;",
      "  overflow: hidden !important;",
      "  position: relative !important;",
      "  background-color: #0b1526 !important;",
      "  background-image: radial-gradient(rgba(148, 163, 184, 0.17) 1.15px, transparent 1.15px) !important;",
      "  background-size: 20px 20px !important;",
      "  touch-action: none !important;",
      "  user-select: none !important;",
      "  -webkit-user-select: none !important;",
      "}",
      ".jade-sld-fs-viewport *, .jade-sld-fs-svg, .jade-sld-fs-svg * {",
      "  touch-action: none !important;",
      "}",
      ".jade-sld-fs-svg {",
      "  width: 100% !important;",
      "  height: 100% !important;",
      "  min-width: 0 !important;",
      "  min-height: 0 !important;",
      "  max-width: none !important;",
      "  max-height: none !important;",
      "  display: block !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  transform: none !important;",
      "  user-select: none !important;",
      "  -webkit-user-select: none !important;",
      "}",
      ".jade-sld-pinch-hud {",
      "  position: absolute;",
      "  bottom: calc(14px + env(safe-area-inset-bottom, 0px));",
      "  left: 14px;",
      "  background: rgba(15, 23, 42, 0.85);",
      "  color: #38bdf8 !important;",
      "  border: 1px solid rgba(56, 189, 248, 0.35);",
      "  border-radius: 999px;",
      "  padding: 4px 11px;",
      "  font-size: 12px;",
      "  font-weight: 800;",
      "  direction: ltr;",
      "  pointer-events: none !important;",
      "  opacity: 0;",
      "  transition: opacity 0.22s ease;",
      "  z-index: 20;",
      "}"
    ].join("\n");
    if (!existing) {
      (document.head || document.documentElement).appendChild(st);
    }
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function isProtectedAppRoot(el) {
    if (!el || el === document.body || el === document.documentElement) return true;
    var tag = (el.tagName || "").toUpperCase();
    if (tag === "MAIN" || tag === "HEADER" || tag === "NAV") return true;
    var id = (el.id || "").toLowerCase();
    if (id === "app-shell" || id === "view-login" || id === "jade-pdf-print-root") return true;
    if (id.indexOf("tab-") === 0) return true;
    return false;
  }

  function isSldSvg(svg) {
    if (!svg || (svg.closest && (svg.closest("#jade-pdf-print-root") || svg.closest("button") || svg.closest(".jade-sld-fs-header")))) return false;
    var idCls = ((svg.id || "") + " " + (svg.getAttribute("class") || "")).toLowerCase();
    if (idCls.indexOf("sld") !== -1 || idCls.indexOf("tr-diagram") !== -1) return true;
    var p = svg.parentElement;
    for (var i = 0; i < 4 && p && p !== document.body; i++, p = p.parentElement) {
      var pid = ((p.id || "") + " " + (typeof p.className === "string" ? p.className : "")).toLowerCase();
      if (pid.indexOf("sld") !== -1 || pid.indexOf("tr-map") !== -1 || pid.indexOf("tr-diagram") !== -1) {
        return true;
      }
    }
    var txt = (svg.textContent || "");
    if (
      txt.indexOf("380V") !== -1 ||
      txt.indexOf("TR-") !== -1 ||
      txt.indexOf("البسبار") !== -1 ||
      txt.indexOf("تزويد مربع") !== -1 ||
      txt.indexOf("Busbar") !== -1
    ) {
      return true;
    }
    return false;
  }

  function findModalPair(startEl) {
    var overlay = null;
    var cur = startEl;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (isProtectedAppRoot(cur)) return null;
      var cls = (typeof cur.className === "string" ? cur.className : "").toLowerCase();
      var id = (cur.id || "").toLowerCase();
      var pos = "";
      try { pos = window.getComputedStyle(cur).position; } catch (e) {}
      if (
        cur.hasAttribute("data-jade-sld-overlay") ||
        cls.indexOf("jade-sld-fs-overlay") !== -1 ||
        cls.indexOf("modal-overlay") !== -1 ||
        cls.indexOf("jw-overlay") !== -1 ||
        id.indexOf("modal-") === 0 ||
        pos === "fixed"
      ) {
        overlay = cur;
      }
      cur = cur.parentElement;
    }
    if (!overlay || isProtectedAppRoot(overlay)) return null;

    var dialog = overlay;
    var ch = overlay.children;
    for (var i = 0; i < ch.length; i++) {
      if (ch[i] === startEl || ch[i].contains(startEl)) {
        dialog = ch[i];
        break;
      }
    }
    return { overlay: overlay, dialog: dialog };
  }

  function isFormOrDrawer(el) {
    if (!el || !el.querySelector) return false;
    var idCls = ((el.id || "") + " " + (typeof el.className === "string" ? el.className : "")).toLowerCase();
    if (
      idCls.indexOf("drawer") !== -1 ||
      idCls.indexOf("add-box") !== -1 ||
      idCls.indexOf("addbox") !== -1 ||
      idCls.indexOf("pin-modal") !== -1
    ) {
      return true;
    }
    if (el.tagName === "FORM" || el.querySelector("input, select, textarea, form")) {
      return true;
    }
    return false;
  }

  function isZoomButton(btn) {
    if (!btn || btn.tagName !== "BUTTON") return false;
    var t = (btn.textContent || "").replace(/\s+/g, " ").trim();
    if (/^([+\-−]\s*zoom|zoom\s*[+\-−]|100%|زوم|تكبير|تصغير|\+\s*تكبير|-\s*تصغير)$/i.test(t)) {
      return true;
    }
    var oc = ((btn.getAttribute("onclick") || "") + " " + (btn.id || "") + " " + (btn.className || "")).toLowerCase();
    if (oc.indexOf("zoom") !== -1) return true;
    return false;
  }

  function hideZoomAndTreeControls(dialog, svg) {
    if (!dialog) return;

    var btns = dialog.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (svg && svg.contains(b)) continue;
      if (isZoomButton(b)) {
        b.classList.add("jade-sld-fs-hidden");
        b.setAttribute("data-jade-sld-hide", "1");
        var par = b.parentElement;
        if (par && par !== dialog && (!svg || !par.contains(svg)) && !isFormOrDrawer(par)) {
          var sibBtns = par.querySelectorAll("button");
          var allZoom = sibBtns.length > 0;
          for (var j = 0; j < sibBtns.length; j++) {
            if (!isZoomButton(sibBtns[j])) {
              allZoom = false;
              break;
            }
          }
          if (allZoom) {
            par.classList.add("jade-sld-fs-hidden");
            par.setAttribute("data-jade-sld-hide", "1");
          }
        }
      }
    }

    function sweepSiblingsAfterSvgBranch(container) {
      if (!container) return;
      var kids = container.children;
      var seenSvgBranch = false;
      for (var k = 0; k < kids.length; k++) {
        var kid = kids[k];
        if (svg && (kid === svg || kid.contains(svg))) {
          seenSvgBranch = true;
          continue;
        }
        if (!seenSvgBranch) continue;
        if (isFormOrDrawer(kid)) continue;
        if (kid.classList && kid.classList.contains("jade-sld-pinch-hud")) continue;
        var pos = "";
        try { pos = window.getComputedStyle(kid).position; } catch (e) {}
        if (pos === "fixed" || pos === "absolute") continue;
        kid.classList.add("jade-sld-fs-hidden");
        kid.setAttribute("data-jade-sld-hide", "1");
      }
    }

    if (svg) {
      sweepSiblingsAfterSvgBranch(dialog);
      var anc = svg.parentElement;
      while (anc && anc !== dialog) {
        sweepSiblingsAfterSvgBranch(anc);
        anc = anc.parentElement;
      }
    }

    var blocks = dialog.querySelectorAll("div, section, p, h4, h5, hr");
    for (var m = 0; m < blocks.length; m++) {
      var el = blocks[m];
      if (svg && (el === svg || el.contains(svg) || svg.contains(el))) continue;
      if (el.classList.contains("jade-sld-pinch-hud")) continue;
      if (el.classList.contains("jade-sld-fs-header") || (el.closest && el.closest(".jade-sld-fs-header"))) continue;
      if (el.classList.contains("jade-sld-fs-toolbar") || (el.closest && el.closest(".jade-sld-fs-toolbar"))) continue;
      if (isFormOrDrawer(el)) continue;
      if (el.tagName === "HR") {
        el.classList.add("jade-sld-fs-hidden");
        el.setAttribute("data-jade-sld-hide", "1");
        continue;
      }
      var idc = ((el.id || "") + " " + (typeof el.className === "string" ? el.className : "")).toLowerCase();
      var directTxt = (el.textContent || "").trim();
      if (
        idc.indexOf("tr-tree") !== -1 ||
        idc.indexOf("tr-panels-tree") !== -1 ||
        ((directTxt.indexOf("مخطط مسار لوحات") !== -1 || directTxt.indexOf("مخطط مسار لوحات") !== -1) && directTxt.length < 350)
      ) {
        el.classList.add("jade-sld-fs-hidden");
        el.setAttribute("data-jade-sld-hide", "1");
      }
    }
  }

  function parseInitialViewBox(svg) {
    var vb = (svg.getAttribute("viewBox") || "").trim();
    if (vb) {
      var parts = vb.split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts.every(function (n) { return isFinite(n); }) && parts[2] > 0 && parts[3] > 0) {
        return { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
      }
    }
    var w = parseFloat(svg.getAttribute("width")) || 680;
    var h = parseFloat(svg.getAttribute("height")) || 420;
    return { x: 0, y: 0, w: w, h: h };
  }

  function computeContentBox(svg, origVB) {
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    var ch = svg.children;
    for (var i = 0; i < ch.length; i++) {
      var el = ch[i];
      var tag = (el.tagName || "").toLowerCase();
      if (tag === "defs" || tag === "style" || tag === "title" || tag === "desc") continue;
      if (tag === "rect") {
        var rx = parseFloat(el.getAttribute("x") || "0");
        var ry = parseFloat(el.getAttribute("y") || "0");
        var rwStr = el.getAttribute("width") || "";
        var rhStr = el.getAttribute("height") || "";
        var rw = rwStr.indexOf("%") !== -1 ? origVB.w : parseFloat(rwStr || "0");
        var rh = rhStr.indexOf("%") !== -1 ? origVB.h : parseFloat(rhStr || "0");
        if (
          el.getAttribute("data-jade-inf-bg") === "1" ||
          (rx <= origVB.x + 4 && ry <= origVB.y + 4 && rw >= origVB.w * 0.9 && rh >= origVB.h * 0.9)
        ) {
          el.setAttribute("data-jade-inf-bg", "1");
          el.setAttribute("x", "-20000");
          el.setAttribute("y", "-20000");
          el.setAttribute("width", "40000");
          el.setAttribute("height", "40000");
          continue;
        }
      }
      if (typeof el.getBBox === "function") {
        try {
          var bb = el.getBBox();
          if (bb && bb.width > 0 && bb.height > 0 && isFinite(bb.x) && isFinite(bb.y)) {
            if (bb.x < minX) minX = bb.x;
            if (bb.y < minY) minY = bb.y;
            if (bb.x + bb.width > maxX) maxX = bb.x + bb.width;
            if (bb.y + bb.height > maxY) maxY = bb.y + bb.height;
          }
        } catch (e) {}
      }
    }
    if (isFinite(minX) && isFinite(minY) && maxX > minX + 10 && maxY > minY + 10) {
      var padX = 20;
      var padY = 22;
      return {
        x: minX - padX,
        y: minY - padY,
        w: (maxX - minX) + padX * 2,
        h: (maxY - minY) + padY * 2
      };
    }
    return { x: origVB.x, y: origVB.y, w: origVB.w, h: origVB.h };
  }

  function flashZoomHud(viewport, scaleVal) {
    var hud = viewport.querySelector(".jade-sld-pinch-hud");
    if (!hud) {
      hud = document.createElement("div");
      hud.className = "jade-sld-pinch-hud";
      viewport.appendChild(hud);
    }
    hud.textContent = Math.round(scaleVal * 100) + "%";
    hud.style.opacity = "1";
    if (viewport._jadeHudTimer) clearTimeout(viewport._jadeHudTimer);
    viewport._jadeHudTimer = setTimeout(function () {
      hud.style.opacity = "0";
    }, 700);
  }

  function createSvgPinchState(viewport, svg) {
    var origVB = parseInitialViewBox(svg);
    // SVG is a Vector; removepreserveAspectRatio ambiguity so viewBox maps 1:1 to screen pixels!
    svg.setAttribute("preserveAspectRatio", "none");
    svg.classList.add("jade-sld-fs-svg");
    svg.style.setProperty("width", "100%", "important");
    svg.style.setProperty("height", "100%", "important");
    svg.style.setProperty("max-width", "none", "important");
    svg.style.setProperty("max-height", "none", "important");
    svg.style.setProperty("transform", "none", "important");

    var state = {
      svg: svg,
      viewport: viewport,
      origVB: origVB,
      contentBox: origVB,
      baseUnitPerPx: 1,
      maxScale: BASE_MAX_SCALE,
      scale: 1,
      unitPerPx: 1,
      camX: origVB.x,
      camY: origVB.y,
      camW: origVB.w,
      camH: origVB.h,
      rafId: 0,
      suppressClickUntil: 0,
      lastBgTapTime: 0,
      lastBgTapX: 0,
      lastBgTapY: 0
    };

    state.clampCamera = function () {
      var cb = state.contentBox;
      var marginX = Math.min(cb.w * 0.5, state.camW * 0.25);
      var marginY = Math.min(cb.h * 0.5, state.camH * 0.25);
      var minCamX = cb.x + marginX - state.camW;
      var maxCamX = cb.x + cb.w - marginX;
      var minCamY = cb.y + marginY - state.camH;
      var maxCamY = cb.y + cb.h - marginY;
      if (minCamX <= maxCamX) state.camX = clamp(state.camX, minCamX, maxCamX);
      if (minCamY <= maxCamY) state.camY = clamp(state.camY, minCamY, maxCamY);
    };

    state.flushViewBox = function () {
      state.rafId = 0;
      var targetSvg = (state.svg && state.svg.isConnected !== false)
        ? state.svg
        : (viewport.querySelector("svg.jade-sld-fs-svg") || viewport.querySelector("svg"));
      if (!targetSvg) return;
      state.svg = targetSvg;
      // Because camW / camH always equals rect.width / rect.height, preserveAspectRatio='none' gives exact 1:1 isotropic aspect with zero letterboxing!
      state.clampCamera();
      targetSvg.setAttribute(
        "viewBox",
        state.camX.toFixed(2) + " " +
        state.camY.toFixed(2) + " " +
        state.camW.toFixed(2) + " " +
        state.camH.toFixed(2)
      );
    };

    state.scheduleRender = function () {
      if (!state.rafId) {
        state.rafId = -1;
        var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
        var id = raf(state.flushViewBox);
        if (state.rafId === -1) state.rafId = id || 1;
      }
    };

    state.fitToScreen = function () {
      var rect = viewport.getBoundingClientRect();
      if (!rect || rect.width < 24 || rect.height < 24) return false;
      state.contentBox = computeContentBox(state.svg, state.origVB);
      var cb = state.contentBox;
      var ux = cb.w / rect.width;
      var uy = cb.h > cb.w * 1.15 ? 0 : (cb.h / rect.height);
      var fullFitUnit = Math.max(ux, cb.h / rect.height) * 1.06;
      // v149: Keep wide horizontal Left-to-Right trees crisp & readable (~3 full cards across phone width)
      // while allowing pinch-zoom all the way out to view the entire diagram!
      var readableCap = Math.max(1.82, 740 / Math.max(320, rect.width));
      if (cb.w > Math.max(760, rect.width * 1.9)) {
        state.baseUnitPerPx = Math.min(Math.max(ux, uy) * 1.02, readableCap);
      } else {
        state.baseUnitPerPx = Math.max(ux, uy) * 1.02;
      }
      state.maxScale = Math.max(BASE_MAX_SCALE, fullFitUnit * 1.35, state.baseUnitPerPx * 3.5);
      state.scale = 1.0;
      state.unitPerPx = state.baseUnitPerPx;
      state.camW = rect.width * state.unitPerPx;
      state.camH = rect.height * state.unitPerPx;
      // Start camera at the LEFT beginning of the path (Q1 -> Q2 -> Q3...) when diagram is wider than viewport!
      if (cb.w > state.camW * 1.05) {
        state.camX = cb.x - 14;
      } else {
        state.camX = cb.x - (state.camW - cb.w) * 0.5;
      }
      var extraH = state.camH - cb.h;
      if (extraH > 0) {
        state.camY = cb.y - Math.min(cb.h * 0.16 + 14, extraH * 0.18);
      } else {
        state.camY = cb.y - 14;
      }
      state.flushViewBox();
      return true;
    };

    return state;
  }

  function bindViewportListenersOnce(viewport) {
    if (viewport._jadePinchV45Bound) return;
    viewport._jadePinchV45Bound = true;

    var gesture = {
      mode: "idle",
      didMove: false,
      startX: 0,
      startY: 0,
      startCamX: 0,
      startCamY: 0,
      startDist: 1,
      startScale: 1,
      anchorWorldX: 0,
      anchorWorldY: 0,
      mouseDown: false
    };

    function getActiveState() {
      var curSvg = viewport.querySelector("svg.jade-sld-fs-svg") || viewport.querySelector("svg");
      if (!curSvg) return null;
      if (!curSvg._jadePinchState) {
        curSvg._jadePinchState = createSvgPinchState(viewport, curSvg);
        curSvg._jadePinchState.fitToScreen();
      }
      return curSvg._jadePinchState;
    }

    function isInteractiveTarget(tgt) {
      if (!tgt || !tgt.closest) return false;
      return Boolean(
        tgt.closest("[onclick], [data-action], [data-panel-code], [data-box-id], [data-node-id], button, a, input, select")
      );
    }

    viewport.addEventListener("click", function (e) {
      var st = getActiveState();
      if (st && performance.now() < st.suppressClickUntil) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    viewport.addEventListener("touchstart", function (e) {
      var st = getActiveState();
      if (!st) return;
      var rect = viewport.getBoundingClientRect();
      if (!rect || rect.width < 20 || rect.height < 20) return;

      if (window.__JADE_SLD_DND_ACTIVE__) return;
      if (e.touches.length === 1 && window.__JADE_SLD_DND_API__ && window.__JADE_SLD_DND_API__.isEditOpen()) {
        if (e.target && e.target.closest && e.target.closest(".jade-dnd-draggable") && !e.target.closest("[data-jade-del-badge]")) {
          gesture.mode = "idle";
          return;
        }
      }
      if (e.touches.length === 1) {
        var t0 = e.touches[0];
        gesture.mode = "pending_pan";
        gesture.didMove = false;
        gesture.startX = t0.clientX;
        gesture.startY = t0.clientY;
        gesture.startCamX = st.camX;
        gesture.startCamY = st.camY;
      } else if (e.touches.length >= 2) {
        if (e.cancelable) e.preventDefault();
        var a = e.touches[0];
        var b = e.touches[1];
        var midX = ((a.clientX + b.clientX) * 0.5) - rect.left;
        var midY = ((a.clientY + b.clientY) * 0.5) - rect.top;
        gesture.mode = "pinch";
        gesture.didMove = true;
        gesture.startDist = Math.max(10, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY));
        gesture.startScale = st.scale;
        gesture.anchorWorldX = clamp(st.camX + midX * st.unitPerPx, st.contentBox.x, st.contentBox.x + st.contentBox.w);
        gesture.anchorWorldY = clamp(st.camY + midY * st.unitPerPx, st.contentBox.y, st.contentBox.y + st.contentBox.h);
      }
    }, { capture: true, passive: false });

    viewport.addEventListener("touchmove", function (e) {
      var st = getActiveState();
      if (!st) return;
      var rect = viewport.getBoundingClientRect();
      if (!rect || rect.width < 20 || rect.height < 20) return;

      if (e.touches.length >= 2) {
        if (e.cancelable) e.preventDefault();
        var a = e.touches[0];
        var b = e.touches[1];
        var midX = ((a.clientX + b.clientX) * 0.5) - rect.left;
        var midY = ((a.clientY + b.clientY) * 0.5) - rect.top;
        var curDist = Math.max(10, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY));
        if (gesture.mode !== "pinch") {
          gesture.mode = "pinch";
          gesture.startDist = curDist;
          gesture.startScale = st.scale;
          gesture.anchorWorldX = clamp(st.camX + midX * st.unitPerPx, st.contentBox.x, st.contentBox.x + st.contentBox.w);
        gesture.anchorWorldY = clamp(st.camY + midY * st.unitPerPx, st.contentBox.y, st.contentBox.y + st.contentBox.h);
        }
        gesture.didMove = true;
        var nextScale = clamp(gesture.startScale * (curDist / gesture.startDist), MIN_SCALE, st.maxScale);
        var nextUnit = st.baseUnitPerPx / nextScale;
        st.scale = nextScale;
        st.unitPerPx = nextUnit;
        st.camW = rect.width * nextUnit;
        st.camH = rect.height * nextUnit;
        st.camX = gesture.anchorWorldX - midX * nextUnit;
        st.camY = gesture.anchorWorldY - midY * nextUnit;
        st.scheduleRender();
        flashZoomHud(viewport, nextScale);
      } else if (e.touches.length === 1 && (gesture.mode === "pending_pan" || gesture.mode === "pan")) {
        var t0 = e.touches[0];
        var dx = t0.clientX - gesture.startX;
        var dy = t0.clientY - gesture.startY;
        if (gesture.mode === "pending_pan") {
          if (Math.hypot(dx, dy) < TAP_SLOP_PX) return;
          gesture.mode = "pan";
          gesture.didMove = true;
        }
        if (e.cancelable) e.preventDefault();
        st.camW = rect.width * st.unitPerPx;
        st.camH = rect.height * st.unitPerPx;
        st.camX = gesture.startCamX - dx * st.unitPerPx;
        st.camY = gesture.startCamY - dy * st.unitPerPx;
        st.scheduleRender();
      }
    }, { capture: true, passive: false });

    viewport.addEventListener("touchend", function (e) {
      var st = getActiveState();
      if (!st) return;

      if (e.touches.length === 1 && gesture.mode === "pinch") {
        gesture.mode = "pan";
        gesture.didMove = true;
        gesture.startX = e.touches[0].clientX;
        gesture.startY = e.touches[0].clientY;
        gesture.startCamX = st.camX;
        gesture.startCamY = st.camY;
        return;
      }

      if (e.touches.length === 0) {
        if (gesture.didMove) {
          st.suppressClickUntil = performance.now() + 140;
        } else if (e.changedTouches && e.changedTouches.length === 1 && !isInteractiveTarget(e.target)) {
          var ct = e.changedTouches[0];
          var now = performance.now();
          if (
            now - st.lastBgTapTime < 300 &&
            Math.hypot(ct.clientX - st.lastBgTapX, ct.clientY - st.lastBgTapY) < 28
          ) {
            st.lastBgTapTime = 0;
            st.fitToScreen();
            flashZoomHud(viewport, 1.0);
          } else {
            st.lastBgTapTime = now;
            st.lastBgTapX = ct.clientX;
            st.lastBgTapY = ct.clientY;
          }
        }
        gesture.mode = "idle";
        gesture.didMove = false;
      }
    }, { capture: true, passive: true });

    viewport.addEventListener("touchcancel", function () {
      gesture.mode = "idle";
      gesture.didMove = false;
    }, { capture: true, passive: true });

    viewport.addEventListener("wheel", function (e) {
      var st = getActiveState();
      if (!st) return;
      if (e.cancelable) e.preventDefault();
      var rect = viewport.getBoundingClientRect();
      if (!rect || rect.width < 20 || rect.height < 20) return;
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var worldX = st.camX + mx * st.unitPerPx;
      var worldY = st.camY + my * st.unitPerPx;
      var factor = e.deltaY < 0 ? 1.18 : (1 / 1.18);
      var nextScale = clamp(st.scale * factor, MIN_SCALE, st.maxScale);
      var nextUnit = st.baseUnitPerPx / nextScale;
      st.scale = nextScale;
      st.unitPerPx = nextUnit;
      st.camW = rect.width * nextUnit;
      st.camH = rect.height * nextUnit;
      st.camX = worldX - mx * nextUnit;
      st.camY = worldY - my * nextUnit;
      st.scheduleRender();
      flashZoomHud(viewport, nextScale);
    }, { passive: false });

    viewport.addEventListener("mousedown", function (e) {
      if (window.__JADE_SLD_DND_ACTIVE__) return;
      if (window.__JADE_SLD_DND_API__ && window.__JADE_SLD_DND_API__.isEditOpen() && e.target && e.target.closest && e.target.closest(".jade-dnd-draggable")) return;
      if (e.button !== 0) return;
      var st = getActiveState();
      if (!st) return;
      gesture.mouseDown = true;
      gesture.didMove = false;
      gesture.startX = e.clientX;
      gesture.startY = e.clientY;
      gesture.startCamX = st.camX;
      gesture.startCamY = st.camY;
    });

    window.addEventListener("mousemove", function (e) {
      if (!gesture.mouseDown) return;
      var st = getActiveState();
      if (!st) return;
      var dx = e.clientX - gesture.startX;
      var dy = e.clientY - gesture.startY;
      if (!gesture.didMove && Math.hypot(dx, dy) < 6) return;
      gesture.didMove = true;
      var rect = viewport.getBoundingClientRect();
      st.camW = rect.width * st.unitPerPx;
      st.camH = rect.height * st.unitPerPx;
      st.camX = gesture.startCamX - dx * st.unitPerPx;
      st.camY = gesture.startCamY - dy * st.unitPerPx;
      st.scheduleRender();
    });

    window.addEventListener("mouseup", function () {
      if (!gesture.mouseDown) return;
      gesture.mouseDown = false;
      var st = getActiveState();
      if (st && gesture.didMove) {
        st.suppressClickUntil = performance.now() + 120;
      }
      gesture.didMove = false;
    });

    if (typeof ResizeObserver !== "undefined") {
      var lastW = 0, lastH = 0;
      var ro = new ResizeObserver(function (entries) {
        var st = getActiveState();
        if (!st || !entries || !entries.length) return;
        var cr = entries[0].contentRect;
        if (!cr || cr.width < 24 || cr.height < 24) return;
        if (Math.abs(cr.width - lastW) > 4 || Math.abs(cr.height - lastH) > 4) {
          var wasZero = (lastW < 24 || lastH < 24);
          lastW = cr.width;
          lastH = cr.height;
          if (wasZero || Math.abs(st.scale - 1.0) < 0.03) {
            st.fitToScreen();
          } else {
            st.camW = cr.width * st.unitPerPx;
            st.camH = cr.height * st.unitPerPx;
            st.flushViewBox();
          }
        }
      });
      ro.observe(viewport);
    }
  }

  function bindPinchZoomToViewport(viewport, svg) {
    bindViewportListenersOnce(viewport);
    if (!svg._jadePinchState) {
      var st = createSvgPinchState(viewport, svg);
      svg._jadePinchState = st;
      if (!st.fitToScreen()) {
        var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
        raf(st.fitToScreen);
        setTimeout(st.fitToScreen, 80);
      }
    }
  }

  function upgradePreTaggedModals() {
    var overlays = document.querySelectorAll("[data-jade-sld-overlay='1'], .jade-sld-fs-overlay");
    for (var i = 0; i < overlays.length; i++) {
      var ov = overlays[i];
      ov.classList.add("jade-sld-fs-overlay");
      var dlg = ov.firstElementChild || ov;
      if (dlg && dlg !== ov) {
        dlg.classList.add("jade-sld-fs-dialog");
        var firstRow = dlg.firstElementChild;
        if (firstRow && !firstRow.querySelector("svg")) {
          firstRow.classList.add("jade-sld-fs-header");
        }
        hideZoomAndTreeControls(dlg, dlg.querySelector("svg"));
      }
    }
  }

  function upgradeSldModalAndSvg(svg) {
    if (!isSldSvg(svg)) return;
    injectFullscreenStyles();

    var pair = findModalPair(svg);
    var viewport = svg.parentElement;
    if (!viewport) return;

    if (pair) {
      var overlay = pair.overlay;
      var dialog = pair.dialog;
      overlay.classList.add("jade-sld-fs-overlay");
      overlay.setAttribute("data-jade-sld-overlay", "1");
      dialog.classList.add("jade-sld-fs-dialog");
      dialog.setAttribute("data-jade-sld-dialog", "1");

      var dKids = dialog.children;
      for (var i = 0; i < dKids.length; i++) {
        var dk = dKids[i];
        if (dk === svg || dk.contains(svg)) break;
        if (!dk.classList.contains("jade-sld-fs-hidden")) {
          dk.classList.add("jade-sld-fs-header");
          break;
        }
      }

      var cur = viewport.parentElement;
      while (cur && cur !== dialog && cur !== document.body) {
        cur.classList.add("jade-sld-fs-chain");
        var cKids = cur.children;
        for (var j = 0; j < cKids.length; j++) {
          var ck = cKids[j];
          if (ck !== viewport && !ck.contains(svg) && !isFormOrDrawer(ck)) {
            ck.classList.add("jade-sld-fs-toolbar");
          }
        }
        cur = cur.parentElement;
      }

      hideZoomAndTreeControls(dialog, svg);
    }

    viewport.classList.add("jade-sld-fs-viewport");
    bindPinchZoomToViewport(viewport, svg);
  }

  function scanAllSldSvgs() {
    injectFullscreenStyles();
    upgradePreTaggedModals();
    var svgs = document.querySelectorAll("svg");
    for (var i = 0; i < svgs.length; i++) {
      if (isSldSvg(svgs[i])) {
        upgradeSldModalAndSvg(svgs[i]);
      }
    }
  }

  window.__jadeUpgradeSldFullscreen = scanAllSldSvgs;

  var scanScheduled = false;
  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
    raf(function () {
      scanScheduled = false;
      scanAllSldSvgs();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      scanAllSldSvgs();
      if (document.body && typeof MutationObserver !== "undefined") {
        new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
      }
    });
  } else {
    scanAllSldSvgs();
    if (document.body && typeof MutationObserver !== "undefined") {
      new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.addEventListener("orientationchange", function () {
    setTimeout(function () {
      var svgs = document.querySelectorAll("svg.jade-sld-fs-svg");
      for (var i = 0; i < svgs.length; i++) {
        if (svgs[i]._jadePinchState) svgs[i]._jadePinchState.fitToScreen();
      }
    }, 150);
  });
})();
/* === JADE_SLD_FULLSCREEN_V42_END === */

/* === JADE_SLD_AUTO_QR_V43_START === */
(function () {
  "use strict";
  if (window.__JADE_SLD_AUTO_QR_V43__) return;
  window.__JADE_SLD_AUTO_QR_V43__ = true;

  var QR_MODAL_ID = "jade-sld-auto-qr-modal-v43";
  var QR_STYLE_ID = "jade-sld-auto-qr-style-v43";
  var capturedToken = "";
  var knownPanelCodes = new Set();
  var activeBlobUrl = "";

  var I18N = {
    ar: {
      badge: "تم إنشاء اللوحة وتوليد رمز QR بنجاح",
      titlePrefix: "باركود QR للوحة الجديدة",
      trLabel: "المحول",
      codeLabel: "كود اللوحة",
      breakerLabel: "القاطع الرئيسي",
      qrValLabel: "قيمة الباركود",
      loadingQr: "جاري توليد صورة باركود QR...",
      qrErr: "تعذر تحميل معاينة الباركود، اضغط إعادة المحاولة",
      retryBtn: "إعادة التوليد",
      downloadBtn: "تحميل صورة QR (PNG)",
      printBtn: "طباعة ملصق QR",
      openPanelBtn: "فتح بطاقة اللوحة",
      backToTreeBtn: "تم — العودة لمخطط المسار"
    },
    en: {
      badge: "Panel Created & QR Code Generated",
      titlePrefix: "New Panel QR Code",
      trLabel: "Transformer",
      codeLabel: "Panel Code",
      breakerLabel: "Main Breaker",
      qrValLabel: "QR Payload",
      loadingQr: "Generating QR code image...",
      qrErr: "Could not load QR preview, tap retry",
      retryBtn: "Retry",
      downloadBtn: "Download QR (PNG)",
      printBtn: "Print QR Sticker",
      openPanelBtn: "Open Panel Card",
      backToTreeBtn: "Done — Back to Diagram"
    },
    tr: {
      badge: "Pano Oluşturuldu ve QR Kod Üretildi",
      titlePrefix: "Yeni Pano QR Kodu",
      trLabel: "Trafo",
      codeLabel: "Pano Kodu",
      breakerLabel: "Ana Şalter",
      qrValLabel: "QR Değeri",
      loadingQr: "QR kod görseli üretiliyor...",
      qrErr: "QR önizlemesi yüklenemedi, tekrar deneyin",
      retryBtn: "Tekrar Dene",
      downloadBtn: "QR İndir (PNG)",
      printBtn: "QR Etiketi Yazdır",
      openPanelBtn: "Pano Kartını Aç",
      backToTreeBtn: "Tamam — Şemaya Dön"
    }
  };

  function getLang() {
    var rootLang = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (rootLang.indexOf("tr") === 0) return "tr";
    if (rootLang.indexOf("en") === 0) return "en";
    try {
      var saved = (localStorage.getItem("jade_lang") || localStorage.getItem("lang") || "").toLowerCase();
      if (saved === "tr" || saved === "en" || saved === "ar") return saved;
    } catch (e) {}
    return "ar";
  }

  function injectAutoQrStyles() {
    if (document.getElementById(QR_STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = QR_STYLE_ID;
    st.textContent = [
      "#modal-panel-qr:not(.hidden) { z-index: 100000 !important; }",
      "#" + QR_MODAL_ID + " {",
      "  position: fixed !important;",
      "  inset: 0 !important;",
      "  z-index: 100050 !important;",
      "  background: rgba(5, 12, 26, 0.82) !important;",
      "  backdrop-filter: blur(4px);",
      "  -webkit-backdrop-filter: blur(4px);",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  padding: 16px;",
      "  box-sizing: border-box;",
      "}",
      "#" + QR_MODAL_ID + ".hidden { display: none !important; }",
      ".jade-auto-qr-card {",
      "  width: 100%;",
      "  max-width: 390px;",
      "  max-height: 92dvh;",
      "  overflow-y: auto;",
      "  background: #ffffff !important;",
      "  color: #0f172a !important;",
      "  border-radius: 22px;",
      "  padding: 18px 16px 16px 16px;",
      "  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.48);",
      "  border: 1px solid #dbe5f2;",
      "  text-align: center;",
      "}",
      ".jade-auto-qr-badge {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 6px;",
      "  background: #dcfce7;",
      "  color: #166534 !important;",
      "  font-size: 12px;",
      "  font-weight: 800;",
      "  padding: 5px 12px;",
      "  border-radius: 999px;",
      "  margin-bottom: 8px;",
      "}",
      ".jade-auto-qr-title {",
      "  font-size: 17px;",
      "  font-weight: 900;",
      "  color: #0a4d9c !important;",
      "  margin: 0 0 4px 0;",
      "}",
      ".jade-auto-qr-sub {",
      "  font-size: 13px;",
      "  color: #475569 !important;",
      "  margin: 0 0 12px 0;",
      "  font-weight: 600;",
      "}",
      ".jade-auto-qr-frame {",
      "  width: 224px;",
      "  height: 224px;",
      "  margin: 0 auto 12px auto;",
      "  padding: 10px;",
      "  border-radius: 16px;",
      "  border: 2px dashed #93c5fd;",
      "  background: #f8fafc;",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  box-sizing: border-box;",
      "}",
      ".jade-auto-qr-frame img {",
      "  width: 198px;",
      "  height: 198px;",
      "  object-fit: contain;",
      "  display: block;",
      "  image-rendering: pixelated;",
      "}",
      ".jade-auto-qr-meta {",
      "  background: #f1f5f9;",
      "  border-radius: 12px;",
      "  padding: 9px 12px;",
      "  margin-bottom: 14px;",
      "  font-size: 12.5px;",
      "  text-align: start;",
      "  display: grid;",
      "  grid-template-columns: 1fr 1fr;",
      "  gap: 6px 10px;",
      "}",
      ".jade-auto-qr-meta div strong { color: #0f172a !important; display: block; font-size: 13px; }",
      ".jade-auto-qr-meta div span { color: #64748b !important; font-size: 11px; }",
      ".jade-auto-qr-actions {",
      "  display: grid;",
      "  grid-template-columns: 1fr 1fr;",
      "  gap: 8px;",
      "}",
      ".jade-auto-qr-btn {",
      "  border: none;",
      "  border-radius: 12px;",
      "  padding: 10px 12px;",
      "  font-size: 13px;",
      "  font-weight: 800;",
      "  cursor: pointer;",
      "}",
      ".jade-auto-qr-btn-primary { background: #0a4d9c !important; color: #ffffff !important; }",
      ".jade-auto-qr-btn-green { background: #18864b !important; color: #ffffff !important; }",
      ".jade-auto-qr-btn-orange { background: #f37021 !important; color: #ffffff !important; grid-column: 1 / -1; }",
      ".jade-auto-qr-btn-ghost { background: #e2e8f0 !important; color: #1e293b !important; grid-column: 1 / -1; }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function resolveSessionToken() {
    if (capturedToken) return capturedToken;
    try {
      if (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.state && window.__JADE_BRIDGE__.state.token) {
        return window.__JADE_BRIDGE__.state.token;
      }
    } catch (e) {}
    var keys = ["jade_session_token", "jade_token", "session_token", "auth_token", "token"];
    try {
      for (var i = 0; i < keys.length; i++) {
        var v = localStorage.getItem(keys[i]);
        if (v && v.length > 10 && v.indexOf("{") === -1) return v;
      }
      for (var j = 0; j < localStorage.length; j++) {
        var k = localStorage.key(j) || "";
        var raw = localStorage.getItem(k) || "";
        if (k.toLowerCase().indexOf("tok") !== -1 && raw.length > 12 && raw.indexOf("{") === -1) {
          return raw;
        }
        if (raw.indexOf("session_token") !== -1) {
          try {
            var parsed = JSON.parse(raw);
            if (parsed && parsed.session_token) return parsed.session_token;
          } catch (e2) {}
        }
      }
    } catch (e3) {}
    return "";
  }

  function captureAuthFromFetchArgs(input, init) {
    try {
      var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
      var m = url.match(/[?&]token=([^&#\s]+)/);
      if (m && m[1]) {
        capturedToken = decodeURIComponent(m[1]);
      }
      var hdrs = init && init.headers;
      if (hdrs) {
        var auth = "";
        if (typeof hdrs.get === "function") {
          auth = hdrs.get("Authorization") || hdrs.get("authorization") || "";
        } else if (typeof hdrs === "object") {
          auth = hdrs.Authorization || hdrs.authorization || "";
        }
        if (auth && auth.toLowerCase().indexOf("bearer ") === 0) {
          capturedToken = auth.slice(7).trim();
        }
      }
    } catch (e) {}
  }

  function recordPanelsList(list) {
    if (!Array.isArray(list)) return;
    for (var i = 0; i < list.length; i++) {
      var c = list[i] && list[i].panel_code;
      if (c) knownPanelCodes.add(String(c).trim());
    }
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || "")); };
      fr.onerror = function () { resolve(""); };
      fr.readAsDataURL(blob);
    });
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function refreshAppPanelsCache(origFetch, tok) {
    var headers = tok ? { Authorization: "Bearer " + tok } : {};
    origFetch("/api/panels", { headers: headers })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var arr = Array.isArray(data) ? data : (data && Array.isArray(data.panels) ? data.panels : (data && Array.isArray(data.items) ? data.items : null));
        if (arr) {
          recordPanelsList(arr);
          try {
            if (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.state) {
              window.__JADE_BRIDGE__.state.panels = arr;
            }
            if (typeof window.renderPanelsDirectory === "function") {
              window.renderPanelsDirectory();
            }
          } catch (e) {}
        }
      })
      .catch(function () {});
  }

  function printQrSticker(panelInfo, qrDataUrl) {
    var code = panelInfo.panel_code || "";
    var name = panelInfo.name || code;
    var trNum = panelInfo.transformer_number ? ("TR-" + panelInfo.transformer_number) : "";
    var brk = panelInfo.main_breaker_rating || "";
    var w = window.open("", "_blank", "width=460,height=560");
    if (!w) {
      window.print();
      return;
    }
    w.document.write(
      "<!DOCTYPE html><html dir='rtl'><head><meta charset='UTF-8'><title>QR - " + escHtml(code) + "</title>" +
      "<style>body{font-family:system-ui,sans-serif;text-align:center;padding:20px;margin:0;}" +
      ".box{border:2.5px solid #0a4d9c;border-radius:16px;padding:18px;max-width:300px;margin:0 auto;}" +
      ".brand{font-size:13px;font-weight:900;color:#0a4d9c;letter-spacing:0.4px;margin-bottom:6px;}" +
      "img{width:210px;height:210px;display:block;margin:8px auto;image-rendering:pixelated;}" +
      ".code{font-size:20px;font-weight:900;color:#0f172a;margin:6px 0 3px 0;direction:ltr;}" +
      ".meta{font-size:13px;color:#334155;font-weight:700;}" +
      "@media print{button{display:none;}}</style></head><body>" +
      "<div class='box'>" +
      "<div class='brand'>JADE TEXTILE CAIRO. ELECTRICAL PANELS.</div>" +
      "<img src='" + escHtml(qrDataUrl) + "' alt='QR'>" +
      "<div class='code'>" + escHtml(code) + "</div>" +
      "<div class='meta'>" + escHtml(name) + (trNum ? " • " + escHtml(trNum) : "") + (brk ? " • " + escHtml(brk) : "") + "</div>" +
      "</div>" +
      "<script>window.onload=function(){setTimeout(function(){window.print();},200);};<\/script>" +
      "</body></html>"
    );
    w.document.close();
  }

  function showAutoGeneratedQrModal(origFetch, panelSeed) {
    injectAutoQrStyles();
    var lang = getLang();
    var L = I18N[lang] || I18N.ar;
    var dir = lang === "ar" ? "rtl" : "ltr";
    var code = String(panelSeed.panel_code || "").trim();
    if (!code) return;

    var modal = document.getElementById(QR_MODAL_ID);
    if (!modal) {
      modal = document.createElement("div");
      modal.id = QR_MODAL_ID;
      document.body.appendChild(modal);
    }
    modal.setAttribute("dir", dir);
    modal.classList.remove("hidden");

    modal.innerHTML = [
      "<div class='jade-auto-qr-card'>",
      "  <div class='jade-auto-qr-badge'>&#10003; " + escHtml(L.badge) + "</div>",
      "  <h3 class='jade-auto-qr-title'>" + escHtml(L.titlePrefix) + " (" + escHtml(code) + ")</h3>",
      "  <p class='jade-auto-qr-sub' id='jade-auto-qr-name'>" + escHtml(panelSeed.name || code) + "</p>",
      "  <div class='jade-auto-qr-frame' id='jade-auto-qr-frame'>",
      "    <span style='font-size:12.5px;color:#64748b;font-weight:700;'>" + escHtml(L.loadingQr) + "</span>",
      "  </div>",
      "  <div class='jade-auto-qr-meta'>",
      "    <div><span>" + escHtml(L.codeLabel) + "</span><strong dir='ltr' id='jade-auto-qr-code'>" + escHtml(code) + "</strong></div>",
      "    <div><span>" + escHtml(L.trLabel) + "</span><strong dir='ltr' id='jade-auto-qr-tr'>" + escHtml(panelSeed.transformer_number ? ("TR-" + panelSeed.transformer_number) : "---") + "</strong></div>",
      "    <div><span>" + escHtml(L.breakerLabel) + "</span><strong dir='ltr' id='jade-auto-qr-brk'>" + escHtml(panelSeed.main_breaker_rating || "---") + "</strong></div>",
      "    <div><span>" + escHtml(L.qrValLabel) + "</span><strong dir='ltr' id='jade-auto-qr-val'>" + escHtml(panelSeed.qr_code_value || code) + "</strong></div>",
      "  </div>",
      "  <div class='jade-auto-qr-actions'>",
      "    <button type='button' class='jade-auto-qr-btn jade-auto-qr-btn-green' id='jade-auto-qr-dl' disabled>&#11015; " + escHtml(L.downloadBtn) + "</button>",
      "    <button type='button' class='jade-auto-qr-btn jade-auto-qr-btn-primary' id='jade-auto-qr-pr' disabled>&#128424; " + escHtml(L.printBtn) + "</button>",
      "    <button type='button' class='jade-auto-qr-btn jade-auto-qr-btn-orange' id='jade-auto-qr-open'>" + escHtml(L.openPanelBtn) + "</button>",
      "    <button type='button' class='jade-auto-qr-btn jade-auto-qr-btn-ghost' id='jade-auto-qr-close'>" + escHtml(L.backToTreeBtn) + "</button>",
      "  </div>",
      "</div>"
    ].join("\n");

    var panelData = {
      panel_code: code,
      name: panelSeed.name || code,
      transformer_number: panelSeed.transformer_number || "",
      main_breaker_rating: panelSeed.main_breaker_rating || "",
      qr_code_value: panelSeed.qr_code_value || code
    };
    var currentDataUrl = "";

    function closeQrPopup() {
      modal.classList.add("hidden");
      if (activeBlobUrl) {
        try { URL.revokeObjectURL(activeBlobUrl); } catch (e) {}
        activeBlobUrl = "";
      }
    }

    document.getElementById("jade-auto-qr-close").onclick = closeQrPopup;
    modal.onclick = function (ev) {
      if (ev.target === modal) closeQrPopup();
    };

    document.getElementById("jade-auto-qr-open").onclick = function () {
      closeQrPopup();
      // Close fullscreen transformer modal cleanly before opening Panel Hub
      var fsOverlays = document.querySelectorAll("[data-jade-sld-overlay='1'], .jade-sld-fs-overlay");
      for (var i = 0; i < fsOverlays.length; i++) {
        fsOverlays[i].classList.add("hidden");
      }
      if (typeof window.openPanelDetail === "function") {
        window.openPanelDetail(code);
      }
    };

    function loadDetailsAndQrImage() {
      var tok = resolveSessionToken();
      var hdrs = tok ? { Authorization: "Bearer " + tok } : {};

      // 1. Fetch full panel metadata to populate exact qr_code_value, name, breaker, TR
      origFetch("/api/panels/" + encodeURIComponent(code), { headers: hdrs })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var p = (d && d.panel) ? d.panel : d;
          if (!p || !p.panel_code) return;
          panelData.name = p.name || panelData.name;
          panelData.transformer_number = p.transformer_number || panelData.transformer_number;
          panelData.main_breaker_rating = p.main_breaker_rating || panelData.main_breaker_rating;
          panelData.qr_code_value = p.qr_code_value || panelData.qr_code_value;
          var nEl = document.getElementById("jade-auto-qr-name");
          var trEl = document.getElementById("jade-auto-qr-tr");
          var brkEl = document.getElementById("jade-auto-qr-brk");
          var valEl = document.getElementById("jade-auto-qr-val");
          if (nEl) nEl.textContent = panelData.name;
          if (trEl && panelData.transformer_number) trEl.textContent = "TR-" + panelData.transformer_number;
          if (brkEl && panelData.main_breaker_rating) brkEl.textContent = panelData.main_breaker_rating;
          if (valEl && panelData.qr_code_value) valEl.textContent = panelData.qr_code_value;
        })
        .catch(function () {});

      // 2. Fetch and generate the PNG QR image right away (with guaranteed preview fallback)!
      var qrUrl = "/api/panels/" + encodeURIComponent(code) + "/qr.png" +
        (tok ? ("?token=" + encodeURIComponent(tok) + "&t=" + Date.now()) : ("?t=" + Date.now()));
      var fallbackPreviewUrl = "/api/qr-preview.png?code=" + encodeURIComponent(code) +
        "&qr=" + encodeURIComponent(panelData.qr_code_value || ("JADE-QR:" + code)) +
        "&name=" + encodeURIComponent(panelData.name || code) + "&t=" + Date.now();

      origFetch(tok ? qrUrl : fallbackPreviewUrl, { headers: hdrs })
        .then(function (r) {
          if (!r.ok) return origFetch(fallbackPreviewUrl);
          return r;
        })
        .then(function (r) {
          if (!r || !r.ok) throw new Error("HTTP " + (r ? r.status : 0));
          return r.blob();
        })
        .then(function (blob) {
          if (!blob || blob.size < 80) throw new Error("Empty QR image");
          if (activeBlobUrl) {
            try { URL.revokeObjectURL(activeBlobUrl); } catch (e) {}
          }
          activeBlobUrl = URL.createObjectURL(blob);
          return blobToDataUrl(blob).then(function (dUrl) {
            currentDataUrl = dUrl || activeBlobUrl;
            var frame = document.getElementById("jade-auto-qr-frame");
            if (frame) {
              frame.innerHTML = "<img src='" + escHtml(currentDataUrl) + "' alt='QR " + escHtml(code) + "'>";
            }
            var dlBtn = document.getElementById("jade-auto-qr-dl");
            var prBtn = document.getElementById("jade-auto-qr-pr");
            if (dlBtn) {
              dlBtn.disabled = false;
              dlBtn.onclick = function () {
                var a = document.createElement("a");
                a.href = activeBlobUrl || currentDataUrl;
                a.download = "QR_" + code.replace(/[^a-zA-Z0-9_-]+/g, "_") + ".png";
                document.body.appendChild(a);
                a.click();
                a.remove();
              };
            }
            if (prBtn) {
              prBtn.disabled = false;
              prBtn.onclick = function () {
                printQrSticker(panelData, currentDataUrl);
              };
            }
          });
        })
        .catch(function () {
          var frame = document.getElementById("jade-auto-qr-frame");
          if (frame) {
            frame.innerHTML =
              "<div style='padding:8px;'><p style='font-size:12px;color:#dc2626;margin-bottom:8px;font-weight:700;'>" +
              escHtml(L.qrErr) + "</p>" +
              "<button type='button' class='jade-auto-qr-btn jade-auto-qr-btn-primary' id='jade-auto-qr-retry'>" +
              escHtml(L.retryBtn) + "</button></div>";
            var rb = document.getElementById("jade-auto-qr-retry");
            if (rb) rb.onclick = loadDetailsAndQrImage;
          }
        });
    }

    loadDetailsAndQrImage();
  }

  // Wrap window.fetch non-invasively to detect new panel creation from SLD Add-Box
  if (typeof window.fetch === "function" && !window.fetch._jadeAutoQrV43Wrapped) {
    var origFetch = window.fetch.bind(window);

    var wrappedFetch = function (input, init) {
      captureAuthFromFetchArgs(input, init);
      var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
      var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();

      // Track known panel codes passively whenever /api/panels or /diagram is fetched
      if (method === "GET" && /\/api\/panels(\?|$)/.test(url)) {
        return origFetch(input, init).then(function (resp) {
          if (resp && resp.ok) {
            resp.clone().json().then(function (d) {
              var arr = Array.isArray(d) ? d : (d && (d.panels || d.items));
              recordPanelsList(arr);
            }).catch(function () {});
          }
          return resp;
        });
      }

      if (method === "GET" && /\/api\/transformers\/\d+\/diagram(\?|$)/.test(url)) {
        return origFetch(input, init).then(function (resp) {
          if (resp && resp.ok) {
            resp.clone().json().then(function (d) {
              if (d && Array.isArray(d.nodes)) recordPanelsList(d.nodes);
            }).catch(function () {});
          }
          return resp;
        });
      }

      var addBoxMatch = method === "POST" ? url.match(/\/api\/transformers\/(\d+)\/diagram\/add-box\b/) : null;
      if (!addBoxMatch) {
        return origFetch(input, init);
      }

      var trNum = parseInt(addBoxMatch[1], 10) || 1;
      var reqBody = {};
      try {
        if (init && typeof init.body === "string") {
          reqBody = JSON.parse(init.body) || {};
        }
      } catch (e) {}

      var preCodesSnapshot = new Set(knownPanelCodes);

      return origFetch(input, init).then(function (resp) {
        if (resp && resp.ok) {
          resp.clone().json().then(function (resData) {
            resData = resData || {};

            // 1. Prefer authoritative backend created_panel marker
            if (resData.created_panel && resData.created_panel.panel_code) {
              var cp = resData.created_panel;
              knownPanelCodes.add(String(cp.panel_code).trim());
              refreshAppPanelsCache(origFetch, resolveSessionToken());
              showAutoGeneratedQrModal(origFetch, cp);
              return;
            }

            // 2. Fallback frontend detection from mode / newly introduced panel_code
            var mode = String(reqBody.mode || reqBody.box_mode || reqBody.action || reqBody.type || "").toLowerCase();
            if (mode.indexOf("attach") !== -1 || mode.indexOf("existing") !== -1 || mode.indexOf("custom") !== -1) {
              return;
            }

            var candidateCode = "";
            var isExplicitCreate = (
              mode.indexOf("create") !== -1 ||
              mode.indexOf("new") !== -1 ||
              Boolean(resData.created_panel_code)
            );

            if (resData.created_panel_code) {
              candidateCode = String(resData.created_panel_code).trim();
            } else if (isExplicitCreate) {
              candidateCode = String(
                reqBody.panel_code ||
                reqBody.new_panel_code ||
                reqBody.code ||
                (reqBody.panel && reqBody.panel.panel_code) ||
                resData.panel_code ||
                ""
              ).trim();
            }

            if (!candidateCode) {
              var nodes = (resData.diagram && resData.diagram.nodes) || resData.nodes || [];
              for (var i = 0; i < nodes.length; i++) {
                var nc = nodes[i] && nodes[i].panel_code ? String(nodes[i].panel_code).trim() : "";
                if (nc && !preCodesSnapshot.has(nc) && isExplicitCreate) {
                  candidateCode = nc;
                  break;
                }
              }
            }

            if (candidateCode) {
              knownPanelCodes.add(candidateCode);
              refreshAppPanelsCache(origFetch, resolveSessionToken());
              showAutoGeneratedQrModal(origFetch, {
                panel_code: candidateCode,
                name: reqBody.name || reqBody.panel_name || reqBody.title || candidateCode,
                transformer_number: trNum,
                main_breaker_rating: reqBody.main_breaker_rating || reqBody.amp_rating || reqBody.breaker || ""
              });
            }
          }).catch(function () {});
        }
        return resp;
      });
    };

    wrappedFetch._jadeAutoQrV43Wrapped = true;
    window.fetch = wrappedFetch;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectAutoQrStyles);
  } else {
    injectAutoQrStyles();
  }
})();
/* === JADE_SLD_AUTO_QR_V43_END === */

/* === JADE_SLD_DELETE_V44_START === */
(function () {
  "use strict";
  if (window.__JADE_SLD_DELETE_V44__) return;
  window.__JADE_SLD_DELETE_V44__ = true;

  var DEL_MODAL_ID = "jade-sld-delete-modal-v44";
  var DEL_STYLE_ID = "jade-sld-delete-style-v44";
  var SVG_NS = "http://www.w3.org/2000/svg";

  var diagramCacheByTr = {};
  var currentTrNum = 1;
  var capturedAuthToken = "";

  var I18N = {
    ar: {
      toolbarBtn: "حذف من المسار",
      modalTitle: "حذف عناصر من مخطط مسار المحول",
      singleTitle: "تأكيد حذف المربع",
      selectCustom: "تحديد المربعات المخصصة",
      selectAll: "تحديد الكل",
      clearSel: "إلغاء التحديد",
      emptyMsg: "لا توجد مربعات قابلة للحذف في هذا المحول حالياً.",
      customBadge: "قاطع / بسبار",
      panelBadge: "لوحة كهربائية",
      panelModeTitle: "خيار التعامل مع اللوحات الكهربائية المحددة:",
      modeDeletePanel: "حذف المربع واللوحة نهائياً من النظام",
      modeUnlinkPanel: "إزالة المربع من مخطط مسار المحول فقط (مع بقاء اللوحة بالسجل)",
      deleteSelectedBtn: "حذف المحدد",
      deleteNowBtn: "حذف الآن",
      deletingBtn: "جاري الحذف...",
      cancelBtn: "إلغاء",
      deletedToast: "تم حذف المربعات المحددة وتحديث المسار",
      errToast: "تعذر حذف بعض العناصر، حاول مرة أخرى"
    },
    en: {
      toolbarBtn: "Delete Box",
      modalTitle: "Delete Boxes from Transformer Path Diagram",
      singleTitle: "Confirm Box Deletion",
      selectCustom: "Select Custom Boxes",
      selectAll: "Select All",
      clearSel: "Clear",
      emptyMsg: "No deletable boxes on this transformer diagram.",
      customBadge: "Breaker / Bus",
      panelBadge: "Panel",
      panelModeTitle: "Action for selected electrical panels:",
      modeDeletePanel: "Delete box and panel permanently",
      modeUnlinkPanel: "Remove from transformer path diagram only (keep panel record)",
      deleteSelectedBtn: "Delete Selected",
      deleteNowBtn: "Delete Now",
      deletingBtn: "Deleting...",
      cancelBtn: "Cancel",
      deletedToast: "Deleted selected boxes and updated diagram",
      errToast: "Could not delete item, please retry"
    },
    tr: {
      toolbarBtn: "Kutu Sil",
      modalTitle: "Trafo Şemasından Kutu Sil",
      singleTitle: "Kutu Silmeyi Onayla",
      selectCustom: "Özel Kutuları Seç",
      selectAll: "Tümünü Seç",
      clearSel: "Temizle",
      emptyMsg: "Bu trafoda silinebilecek kutu yok.",
      customBadge: "Şalter / Bara",
      panelBadge: "Pano",
      panelModeTitle: "Seçili elektrik panoları için işlem:",
      modeDeletePanel: "Kutuyu ve panoyu kalıcı olarak sil",
      modeUnlinkPanel: "Sadece trafo şemasından kaldır (panoyu koru)",
      deleteSelectedBtn: "Seçilenleri Sil",
      deleteNowBtn: "Şimdi Sil",
      deletingBtn: "Siliniyor...",
      cancelBtn: "İptal",
      deletedToast: "Seçili kutular silindi ve şema güncellendi",
      errToast: "Silme işlemi başarısız oldu"
    }
  };

  function getLang() {
    var l = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (l.indexOf("tr") === 0) return "tr";
    if (l.indexOf("en") === 0) return "en";
    try {
      var s = (localStorage.getItem("jade_lang") || localStorage.getItem("lang") || "").toLowerCase();
      if (s === "tr" || s === "en" || s === "ar") return s;
    } catch (e) {}
    return "ar";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectDeleteStyles() {
    if (document.getElementById(DEL_STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = DEL_STYLE_ID;
    st.textContent = [
      ".jade-sld-del-toolbar-btn {",
      "  background: #dc2626 !important;",
      "  color: #ffffff !important;",
      "  border: 1px solid rgba(255,255,255,0.22) !important;",
      "  border-radius: 12px !important;",
      "  padding: 7px 13px !important;",
      "  font-size: 13px !important;",
      "  font-weight: 800 !important;",
      "  cursor: pointer !important;",
      "  display: inline-flex !important;",
      "  align-items: center !important;",
      "  gap: 5px !important;",
      "  box-shadow: 0 3px 10px rgba(220, 38, 38, 0.32) !important;",
      "  text-shadow: none !important;",
      "}",
      ".jade-sld-del-toolbar-btn:active { transform: scale(0.97); }",
      "#" + DEL_MODAL_ID + " {",
      "  position: fixed !important;",
      "  inset: 0 !important;",
      "  z-index: 100060 !important;",
      "  background: rgba(5, 12, 26, 0.84) !important;",
      "  backdrop-filter: blur(4px);",
      "  -webkit-backdrop-filter: blur(4px);",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  padding: 14px;",
      "  box-sizing: border-box;",
      "}",
      "#" + DEL_MODAL_ID + ".hidden { display: none !important; }",
      ".jade-del-box-card {",
      "  width: 100%;",
      "  max-width: 430px;",
      "  max-height: 90dvh;",
      "  display: flex;",
      "  flex-direction: column;",
      "  background: #0f1c33 !important;",
      "  color: #f8fafc !important;",
      "  border: 1px solid rgba(148, 163, 184, 0.28);",
      "  border-radius: 20px;",
      "  padding: 16px;",
      "  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.55);",
      "  box-sizing: border-box;",
      "}",
      ".jade-del-head {",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: space-between;",
      "  gap: 8px;",
      "  margin-bottom: 10px;",
      "}",
      ".jade-del-head h3 {",
      "  margin: 0;",
      "  font-size: 16px;",
      "  font-weight: 900;",
      "  color: #ffffff !important;",
      "}",
      ".jade-del-quickbar {",
      "  display: flex;",
      "  flex-wrap: wrap;",
      "  gap: 6px;",
      "  margin-bottom: 10px;",
      "}",
      ".jade-del-chip {",
      "  background: rgba(255,255,255,0.10) !important;",
      "  color: #e2e8f0 !important;",
      "  border: 1px solid rgba(148,163,184,0.28) !important;",
      "  border-radius: 9px;",
      "  padding: 5px 10px;",
      "  font-size: 11.5px;",
      "  font-weight: 700;",
      "  cursor: pointer;",
      "}",
      ".jade-del-list {",
      "  flex: 1 1 auto;",
      "  min-height: 0;",
      "  overflow-y: auto;",
      "  display: flex;",
      "  flex-direction: column;",
      "  gap: 7px;",
      "  padding-block: 2px;",
      "  margin-bottom: 12px;",
      "}",
      ".jade-del-row {",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: space-between;",
      "  gap: 10px;",
      "  background: rgba(15, 23, 42, 0.78);",
      "  border: 1px solid rgba(148, 163, 184, 0.22);",
      "  border-radius: 12px;",
      "  padding: 9px 11px;",
      "  cursor: pointer;",
      "}",
      ".jade-del-row.checked {",
      "  border-color: #ef4444;",
      "  background: rgba(127, 29, 29, 0.28);",
      "}",
      ".jade-del-row-main {",
      "  display: flex;",
      "  align-items: center;",
      "  gap: 9px;",
      "  min-width: 0;",
      "  flex: 1 1 auto;",
      "}",
      ".jade-del-row-main input[type='checkbox'] {",
      "  width: 18px;",
      "  height: 18px;",
      "  accent-color: #dc2626;",
      "  flex: 0 0 auto;",
      "}",
      ".jade-del-badge-custom {",
      "  background: rgba(147, 51, 234, 0.28);",
      "  color: #e9d5ff !important;",
      "  border: 1px solid rgba(192, 132, 252, 0.45);",
      "  padding: 2px 8px;",
      "  border-radius: 999px;",
      "  font-size: 10.5px;",
      "  font-weight: 800;",
      "  white-space: nowrap;",
      "}",
      ".jade-del-badge-panel {",
      "  background: rgba(14, 165, 233, 0.24);",
      "  color: #bae6fd !important;",
      "  border: 1px solid rgba(56, 189, 248, 0.45);",
      "  padding: 2px 8px;",
      "  border-radius: 999px;",
      "  font-size: 10.5px;",
      "  font-weight: 800;",
      "  white-space: nowrap;",
      "}",
      ".jade-del-mode-box {",
      "  background: rgba(30, 41, 59, 0.85);",
      "  border: 1px solid rgba(248, 113, 113, 0.35);",
      "  border-radius: 12px;",
      "  padding: 10px 12px;",
      "  margin-bottom: 12px;",
      "  font-size: 12px;",
      "}",
      ".jade-del-mode-box label {",
      "  display: flex;",
      "  align-items: center;",
      "  gap: 8px;",
      "  margin-top: 6px;",
      "  cursor: pointer;",
      "  color: #f1f5f9 !important;",
      "  font-weight: 700;",
      "}",
      ".jade-del-footer {",
      "  display: flex;",
      "  gap: 8px;",
      "}",
      ".jade-del-btn-danger {",
      "  flex: 1 1 auto;",
      "  background: #dc2626 !important;",
      "  color: #ffffff !important;",
      "  border: none;",
      "  border-radius: 12px;",
      "  padding: 11px 14px;",
      "  font-size: 13.5px;",
      "  font-weight: 900;",
      "  cursor: pointer;",
      "}",
      ".jade-del-btn-danger:disabled { opacity: 0.45; cursor: not-allowed; }",
      ".jade-del-btn-cancel {",
      "  background: rgba(255,255,255,0.12) !important;",
      "  color: #f8fafc !important;",
      "  border: 1px solid rgba(255,255,255,0.22);",
      "  border-radius: 12px;",
      "  padding: 11px 16px;",
      "  font-size: 13px;",
      "  font-weight: 800;",
      "  cursor: pointer;",
      "}",
      ".jade-svg-del-badge { cursor: pointer; }",
      ".jade-svg-del-badge:hover circle.jade-del-vis { fill: #b91c1c; }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function resolveToken() {
    if (capturedAuthToken) return capturedAuthToken;
    try {
      if (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.state && window.__JADE_BRIDGE__.state.token) {
        return window.__JADE_BRIDGE__.state.token;
      }
    } catch (e) {}
    var keys = ["jade_session_token", "jade_token", "session_token", "auth_token", "token"];
    try {
      for (var i = 0; i < keys.length; i++) {
        var v = localStorage.getItem(keys[i]);
        if (v && v.length > 10 && v.indexOf("{") === -1) return v;
      }
      for (var j = 0; j < localStorage.length; j++) {
        var k = localStorage.key(j) || "";
        var raw = localStorage.getItem(k) || "";
        if (k.toLowerCase().indexOf("tok") !== -1 && raw.length > 12 && raw.indexOf("{") === -1) return raw;
        if (raw.indexOf("session_token") !== -1) {
          try {
            var p = JSON.parse(raw);
            if (p && p.session_token) return p.session_token;
          } catch (e2) {}
        }
      }
    } catch (e3) {}
    return "";
  }

  function detectTrNumFromDom(rootEl) {
    var scope = rootEl || document;
    var svg = scope.querySelector ? (scope.querySelector("svg.jade-sld-fs-svg") || scope.querySelector("svg")) : null;
    if (svg) {
      var m = (svg.textContent || "").match(/TR\s*-\s*(\d+)/i);
      if (m && m[1]) return parseInt(m[1], 10);
    }
    var dlg = document.querySelector(".jade-sld-fs-dialog:not(.hidden)") || document.querySelector("[data-jade-sld-dialog='1']");
    if (dlg) {
      var hdr = dlg.querySelector(".jade-sld-fs-header");
      if (hdr) {
        var m2 = (hdr.textContent || "").match(/(\d+)/);
        if (m2 && m2[1]) return parseInt(m2[1], 10);
      }
    }
    return currentTrNum || 1;
  }

  function normalizeDiagramBoxes(diagData) {
    if (!diagData || typeof diagData !== "object") return [];
    var rawList = [];
    if (Array.isArray(diagData.nodes)) rawList = rawList.concat(diagData.nodes);
    if (Array.isArray(diagData.custom_boxes)) rawList = rawList.concat(diagData.custom_boxes);
    if (Array.isArray(diagData.boxes)) rawList = rawList.concat(diagData.boxes);

    var seen = new Set();
    var out = [];
    for (var i = 0; i < rawList.length; i++) {
      var n = rawList[i];
      if (!n || typeof n !== "object") continue;
      var nType = String(n.node_type || n.kind || n.type || "").toLowerCase();
      if (nType === "busbar" || nType === "root" || nType === "transformer" || nType === "add_tile") continue;

      var pCode = String(n.panel_code || "").trim();
      var isCustom = Boolean(
        n.is_custom ||
        n.custom ||
        nType === "custom" ||
        nType === "custom_box" ||
        nType === "box" ||
        nType === "breaker" ||
        (!pCode && (n.box_id || n.id || n.node_id))
      );

      var rawId = isCustom
        ? String(n.box_id || n.id || n.node_id || "").trim()
        : String(pCode || n.id || n.node_id || "").trim();
      if (!rawId) continue;

      var uniqKey = (isCustom ? "custom:" : "panel:") + rawId;
      if (seen.has(uniqKey)) continue;
      seen.add(uniqKey);

      var title = String(n.name || n.title || n.label || pCode || rawId).trim();
      var codeDisp = isCustom ? String(n.code || n.label || title).trim() : pCode;
      var sub = String(
        n.main_breaker_rating ||
        n.breaker_info ||
        n.feeder_breaker_info ||
        n.amp_rating ||
        n.subtitle ||
        n.department ||
        ""
      ).trim();

      out.push({
        key: uniqKey,
        kind: isCustom ? "custom" : "panel",
        rawId: rawId,
        nodeId: String(n.id || n.box_id || n.node_id || rawId).trim(),
        panelCode: pCode,
        title: title,
        codeDisp: codeDisp,
        sub: sub
      });
    }
    return out;
  }

  function rawFetch(url, opts) {
    var fn = window.__jadeOrigFetchV44 || window.fetch.bind(window);
    return fn(url, opts);
  }

  function ensureDiagramLoaded(trNum) {
    if (diagramCacheByTr[trNum]) {
      return Promise.resolve(diagramCacheByTr[trNum]);
    }
    var tok = resolveToken();
    var hdrs = tok ? { Authorization: "Bearer " + tok } : {};
    return rawFetch("/api/transformers/" + trNum + "/diagram", { headers: hdrs })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d) diagramCacheByTr[trNum] = d;
        return d;
      })
      .catch(function () { return null; });
  }

  function deleteSingleBoxRequest(trNum, item, panelAction) {
    var tok = resolveToken();
    var hdrs = tok ? { Authorization: "Bearer " + tok } : {};
    var targetId = item.kind === "panel" ? (item.panelCode || item.rawId) : item.rawId;
    var safeSeg = encodeURIComponent(targetId.indexOf("/") === -1 ? targetId : "__target__");
    var qs =
      "?target_id=" + encodeURIComponent(targetId) +
      "&alt_id=" + encodeURIComponent(item.nodeId || targetId) +
      "&node_kind=" + encodeURIComponent(item.kind) +
      "&panel_action=" + encodeURIComponent(panelAction || "delete_panel");
    return rawFetch("/api/transformers/" + trNum + "/diagram/box/" + safeSeg + qs, {
      method: "DELETE",
      headers: hdrs
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json().catch(function () { return { ok: true }; });
    });
  }

  function refreshDiagramAndAppAfterDelete(trNum) {
    delete diagramCacheByTr[trNum];
    var tok = resolveToken();
    var hdrs = tok ? { Authorization: "Bearer " + tok } : {};

    // 1. Refresh app panels cache
    rawFetch("/api/panels", { headers: hdrs })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var arr = Array.isArray(d) ? d : (d && (d.panels || d.items));
        if (arr) {
          try {
            if (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.state) {
              window.__JADE_BRIDGE__.state.panels = arr;
            }
            if (typeof window.renderPanelsDirectory === "function") {
              window.renderPanelsDirectory();
            }
          } catch (e) {}
        }
      })
      .catch(function () {});

    // 2. Re-trigger live SLD diagram render in place
    if (typeof window.refreshTransformerDiagram === "function") {
      window.refreshTransformerDiagram(trNum);
    } else if (typeof window.loadTransformerDiagram === "function") {
      window.loadTransformerDiagram(trNum);
    } else if (typeof window.openTransformerRoomModal === "function") {
      window.openTransformerRoomModal(trNum);
    }
  }

  function openDeleteBoxesModal(trNum, preselectedKey) {
    injectDeleteStyles();
    var lang = getLang();
    var L = I18N[lang] || I18N.ar;
    var dir = lang === "ar" ? "rtl" : "ltr";

    ensureDiagramLoaded(trNum).then(function (diagData) {
      var boxes = normalizeDiagramBoxes(diagData);
      var singleItem = null;
      if (preselectedKey) {
        for (var s = 0; s < boxes.length; s++) {
          if (boxes[s].key === preselectedKey || boxes[s].rawId === preselectedKey || boxes[s].nodeId === preselectedKey) {
            singleItem = boxes[s];
            break;
          }
        }
      }

      var modal = document.getElementById(DEL_MODAL_ID);
      if (!modal) {
        modal = document.createElement("div");
        modal.id = DEL_MODAL_ID;
        document.body.appendChild(modal);
      }
      modal.setAttribute("dir", dir);
      modal.classList.remove("hidden");

      var selectedKeys = new Set();
      if (singleItem) {
        selectedKeys.add(singleItem.key);
      }

      var displayList = singleItem ? [singleItem] : boxes;

      function renderModalContent() {
        var hasPanelSelected = false;
        for (var i = 0; i < displayList.length; i++) {
          if (displayList[i].kind === "panel" && selectedKeys.has(displayList[i].key)) {
            hasPanelSelected = true;
            break;
          }
        }

        var rowsHtml = "";
        if (!displayList.length) {
          rowsHtml = "<div style='padding:18px;text-align:center;color:#94a3b8;font-size:13px;font-weight:700;'>" + esc(L.emptyMsg) + "</div>";
        } else {
          for (var j = 0; j < displayList.length; j++) {
            var it = displayList[j];
            var isChk = selectedKeys.has(it.key);
            var badgeCls = it.kind === "custom" ? "jade-del-badge-custom" : "jade-del-badge-panel";
            var badgeTxt = it.kind === "custom" ? L.customBadge : L.panelBadge;
            var titleLine = it.codeDisp && it.codeDisp !== it.title ? (it.codeDisp + " — " + it.title) : it.title;
            rowsHtml += [
              "<label class='jade-del-row" + (isChk ? " checked" : "") + "' data-k='" + esc(it.key) + "'>",
              "  <div class='jade-del-row-main'>",
              "    <input type='checkbox' data-box-chk='" + esc(it.key) + "'" + (isChk ? " checked" : "") + ">",
              "    <div style='min-width:0;'>",
              "      <div style='font-size:13.5px;font-weight:800;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'>" + esc(titleLine) + "</div>",
              (it.sub ? "<div style='font-size:11.5px;color:#94a3b8;margin-top:2px;'>" + esc(it.sub) + "</div>" : ""),
              "    </div>",
              "  </div>",
              "  <span class='" + badgeCls + "'>" + esc(badgeTxt) + "</span>",
              "</label>"
            ].join("");
          }
        }

        var quickBarHtml = singleItem || !displayList.length ? "" : [
          "<div class='jade-del-quickbar'>",
          "  <button type='button' class='jade-del-chip' id='jade-del-sel-custom'>" + esc(L.selectCustom) + "</button>",
          "  <button type='button' class='jade-del-chip' id='jade-del-sel-all'>" + esc(L.selectAll) + "</button>",
          "  <button type='button' class='jade-del-chip' id='jade-del-sel-none'>" + esc(L.clearSel) + "</button>",
          "</div>"
        ].join("");

        var panelModeHtml = !hasPanelSelected ? "" : [
          "<div class='jade-del-mode-box'>",
          "  <div style='color:#fca5a5;font-weight:800;'>" + esc(L.panelModeTitle) + "</div>",
          "  <label><input type='radio' name='jade_panel_del_mode' value='delete_panel' checked> <span>" + esc(L.modeDeletePanel) + "</span></label>",
          "  <label><input type='radio' name='jade_panel_del_mode' value='unlink'> <span>" + esc(L.modeUnlinkPanel) + "</span></label>",
          "</div>"
        ].join("");

        var btnLabel = singleItem
          ? ("&#128465; " + esc(L.deleteNowBtn))
          : ("&#128465; " + esc(L.deleteSelectedBtn) + " (" + selectedKeys.size + ")");

        modal.innerHTML = [
          "<div class='jade-del-box-card'>",
          "  <div class='jade-del-head'>",
          "    <h3>&#128465; " + esc(singleItem ? L.singleTitle : L.modalTitle) + " (TR-" + trNum + ")</h3>",
          "  </div>",
          quickBarHtml,
          "  <div class='jade-del-list'>" + rowsHtml + "</div>",
          panelModeHtml,
          "  <div class='jade-del-footer'>",
          "    <button type='button' class='jade-del-btn-danger' id='jade-del-confirm-btn'" + (selectedKeys.size === 0 ? " disabled" : "") + ">" + btnLabel + "</button>",
          "    <button type='button' class='jade-del-btn-cancel' id='jade-del-cancel-btn'>" + esc(L.cancelBtn) + "</button>",
          "  </div>",
          "</div>"
        ].join("");

        var cancelBtn = document.getElementById("jade-del-cancel-btn");
        if (cancelBtn) {
          cancelBtn.onclick = function () { modal.classList.add("hidden"); };
        }
        modal.onclick = function (ev) {
          if (ev.target === modal) modal.classList.add("hidden");
        };

        var chks = modal.querySelectorAll("[data-box-chk]");
        for (var c = 0; c < chks.length; c++) {
          chks[c].onchange = function () {
            var k = this.getAttribute("data-box-chk");
            if (this.checked) selectedKeys.add(k);
            else selectedKeys.delete(k);
            renderModalContent();
          };
        }

        var selCustomBtn = document.getElementById("jade-del-sel-custom");
        if (selCustomBtn) {
          selCustomBtn.onclick = function () {
            selectedKeys.clear();
            for (var x = 0; x < displayList.length; x++) {
              if (displayList[x].kind === "custom") selectedKeys.add(displayList[x].key);
            }
            renderModalContent();
          };
        }
        var selAllBtn = document.getElementById("jade-del-sel-all");
        if (selAllBtn) {
          selAllBtn.onclick = function () {
            for (var x = 0; x < displayList.length; x++) selectedKeys.add(displayList[x].key);
            renderModalContent();
          };
        }
        var selNoneBtn = document.getElementById("jade-del-sel-none");
        if (selNoneBtn) {
          selNoneBtn.onclick = function () {
            selectedKeys.clear();
            renderModalContent();
          };
        }

        var confirmBtn = document.getElementById("jade-del-confirm-btn");
        if (confirmBtn) {
          confirmBtn.onclick = function () {
            if (selectedKeys.size === 0) return;
            var modeInput = modal.querySelector("input[name='jade_panel_del_mode']:checked");
            var panelAction = modeInput ? modeInput.value : "delete_panel";
            confirmBtn.disabled = true;
            confirmBtn.textContent = L.deletingBtn;

            var targets = [];
            for (var t = 0; t < displayList.length; t++) {
              if (selectedKeys.has(displayList[t].key)) targets.push(displayList[t]);
            }

            // Execute deletions sequentially to avoid SQLite write lock contention on Termux
            var chain = Promise.resolve();
            var okCount = 0;
            targets.forEach(function (item) {
              chain = chain.then(function () {
                return deleteSingleBoxRequest(trNum, item, panelAction)
                  .then(function () { okCount++; })
                  .catch(function () {});
              });
            });

            chain.then(function () {
              modal.classList.add("hidden");
              refreshDiagramAndAppAfterDelete(trNum);
              if (typeof window.showToast === "function") {
                window.showToast(okCount > 0 ? L.deletedToast : L.errToast);
              }
            });
          };
        }
      }

      renderModalContent();
    });
  }

  function parseTranslate(transformStr) {
    if (!transformStr) return { x: 0, y: 0 };
    var m = transformStr.match(/translate\(\s*([-\d.]+)(?:[\s,]+([-\d.]+))?\s*\)/i);
    if (!m) return { x: 0, y: 0 };
    return { x: parseFloat(m[1]) || 0, y: parseFloat(m[2]) || 0 };
  }

  function attachToolbarAndSvgDeleteBadges() {
    injectDeleteStyles();
    var dlg = document.querySelector(".jade-sld-fs-dialog:not(.hidden)") || document.querySelector("[data-jade-sld-dialog='1']");
    if (!dlg) return;

    var trNum = detectTrNumFromDom(dlg);
    currentTrNum = trNum;

    // 1. Find the SLD toolbar containing '+ تزويد في المسار' / '.jade-sld-add-btn' (Admin only)
    var addBtn = dlg.querySelector(".jade-sld-add-btn");
    if (!addBtn) {
      var btns = dlg.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) {
        var bt = (btns[i].textContent || "").trim();
        if (
          bt.indexOf("تزويد في المسار") !== -1 ||
          bt.indexOf("إغلاق التزويد") !== -1 ||
          bt.indexOf("إضافة مربع") !== -1 ||
          bt.indexOf("Add Box") !== -1 ||
          bt.indexOf("Kutu Ekle") !== -1
        ) {
          addBtn = btns[i];
          break;
        }
      }
    }
    var svg = dlg.querySelector("svg.jade-sld-fs-svg") || dlg.querySelector("svg");
    if (!addBtn || !addBtn.parentElement) {
      if (svg) {
        var strayLayer = svg.querySelector("g.jade-sld-delete-layer-v44");
        if (strayLayer) strayLayer.remove();
      }
      return;
    }

    // Reset delete mode automatically if user switched transformer
    if (window.__JADE_SLD_DEL_TR_V72__ !== trNum) {
      window.__JADE_SLD_DEL_TR_V72__ = trNum;
      window.__JADE_SLD_DELETE_MODE_V72__ = false;
    }

    var lang = getLang();
    var L = I18N[lang] || I18N.ar;
    var isDelActive = Boolean(window.__JADE_SLD_DELETE_MODE_V72__);
    var closeDelLbl = lang === "tr" ? "Silmeyi Kapat" : (lang === "en" ? "Close Delete" : "إغلاق الحذف");
    var multiDelLbl = lang === "tr" ? "Çoklu Sil" : (lang === "en" ? "Multi-Delete" : "تحديد متعدد");

    var delToolbarBtn = dlg.querySelector(".jade-sld-del-toolbar-btn");
    if (!delToolbarBtn) {
      delToolbarBtn = document.createElement("button");
      delToolbarBtn.type = "button";
      delToolbarBtn.className = "jade-sld-del-toolbar-btn";
      addBtn.parentElement.appendChild(delToolbarBtn);
    }
    delToolbarBtn.innerHTML = isDelActive
      ? ("&#10005; " + esc(closeDelLbl))
      : ("&#128465; " + esc(L.toolbarBtn));
    delToolbarBtn.style.outline = isDelActive ? "2px solid #FCA5A5" : "none";

    var multiDelBtn = dlg.querySelector(".jade-sld-multidel-btn-v72");
    if (isDelActive) {
      if (!multiDelBtn) {
        multiDelBtn = document.createElement("button");
        multiDelBtn.type = "button";
        multiDelBtn.className = "jade-sld-del-toolbar-btn jade-sld-multidel-btn-v72";
        multiDelBtn.style.background = "rgba(127, 29, 29, 0.92)";
        multiDelBtn.style.fontSize = "12px";
        addBtn.parentElement.appendChild(multiDelBtn);
      }
      multiDelBtn.innerHTML = "&#9745; " + esc(multiDelLbl);
      multiDelBtn.onclick = function (e) {
        e.stopPropagation();
        openDeleteBoxesModal(detectTrNumFromDom(dlg), null);
      };
    } else if (multiDelBtn) {
      multiDelBtn.remove();
    }

    window.__jadeSyncDeleteModeUiV72 = function () {
      if (!window.__JADE_SLD_DELETE_MODE_V72__ && svg) {
        var oldL = svg.querySelector("g.jade-sld-delete-layer-v44");
        if (oldL) oldL.remove();
        svg._jadeDelBadgesRenderedFor = null;
      }
      attachToolbarAndSvgDeleteBadges();
    };

    delToolbarBtn.onclick = function (e) {
      e.stopPropagation();
      window.__JADE_SLD_DELETE_MODE_V72__ = !window.__JADE_SLD_DELETE_MODE_V72__;
      if (window.__JADE_SLD_DELETE_MODE_V72__) {
        // Close Add / Reorder drawers if open so modes stay clean
        try {
          var api70 = window.__JADE_SLD_LIVE_API_V70__;
          var st70 = api70 && api70.getState ? api70.getState() : null;
          if (st70 && st70.editorOpen && typeof window.jadeToggleTrPathEditor === "function") {
            st70.editorOpen = false;
          }
          if (st70 && st70.addBoxOpen && typeof window.jadeToggleAddBoxDrawer === "function") {
            st70.addBoxOpen = false;
          }
          if (window.__JADE_SLD_DND_API__ && typeof window.__JADE_SLD_DND_API__.rerender === "function") {
            window.__JADE_SLD_DND_API__.rerender();
          }
        } catch (_) {}
      }
      if (svg) svg._jadeDelBadgesRenderedFor = null;
      window.__jadeSyncDeleteModeUiV72();
    };

    // 2. Render direct ✕ delete circles ONLY when Delete Mode ('حذف من المسار') is active!
    if (!svg) return;
    if (!isDelActive) {
      var existingLayer = svg.querySelector("g.jade-sld-delete-layer-v44");
      if (existingLayer) existingLayer.remove();
      svg._jadeDelBadgesRenderedFor = null;
      return;
    }
    var renderKey = "ACTIVE_" + svg.innerHTML.length;
    if (svg._jadeDelBadgesRenderedFor === renderKey) return;

    ensureDiagramLoaded(trNum).then(function (diagData) {
      if (!diagData || diagData.can_edit_diagram === false) return;
      var boxes = normalizeDiagramBoxes(diagData);
      if (!boxes.length) return;

      var oldLayer = svg.querySelector("g.jade-sld-delete-layer-v44");
      if (oldLayer) oldLayer.remove();

      var layer = document.createElementNS(SVG_NS, "g");
      layer.setAttribute("class", "jade-sld-delete-layer-v44");

      // Collect candidate node <g> groups inside <svg>
      var groups = svg.querySelectorAll("g");
      var matchedBoxes = new Set();

      for (var gIdx = 0; gIdx < groups.length; gIdx++) {
        var g = groups[gIdx];
        if (g.getAttribute("class") === "jade-sld-delete-layer-v44") continue;
        var gTxt = (g.textContent || "").replace(/\s+/g, " ").trim();
        if (!gTxt) continue;
        if (
          gTxt.indexOf("380V") !== -1 ||
          gTxt.indexOf("البسبار الرئيسي") !== -1 ||
          gTxt.indexOf("تزويد مربع") !== -1 ||
          gTxt.indexOf("في مخطط المسار") !== -1 ||
          gTxt.indexOf("Main Busbar") !== -1
        ) {
          continue;
        }

        // Only inspect leaf-level card <g> that directly owns a card <rect>
        var directRect = null;
        for (var c = 0; c < g.children.length; c++) {
          var ch = g.children[c];
          if ((ch.tagName || "").toLowerCase() === "rect") {
            var rw = parseFloat(ch.getAttribute("width") || "0");
            var rh = parseFloat(ch.getAttribute("height") || "0");
            if (rw >= 95 && rw <= 310 && rh >= 48 && rh <= 165) {
              directRect = ch;
              break;
            }
          }
        }
        if (!directRect) continue;

        // Match this <g> to its diagram box entry
        var attrId =
          g.getAttribute("data-box-id") ||
          g.getAttribute("data-node-id") ||
          g.getAttribute("data-panel-code") ||
          g.getAttribute("data-id") ||
          "";

        var matchedItem = null;
        for (var b = 0; b < boxes.length; b++) {
          var cand = boxes[b];
          if (attrId && (cand.rawId === attrId || cand.nodeId === attrId || cand.panelCode === attrId)) {
            matchedItem = cand;
            break;
          }
        }
        if (!matchedItem) {
          for (var b2 = 0; b2 < boxes.length; b2++) {
            var cand2 = boxes[b2];
            if (matchedBoxes.has(cand2.key)) continue;
            if (
              (cand2.panelCode && gTxt.indexOf(cand2.panelCode) !== -1) ||
              (cand2.codeDisp && gTxt.indexOf(cand2.codeDisp) !== -1) ||
              (cand2.title && gTxt.indexOf(cand2.title) !== -1)
            ) {
              matchedItem = cand2;
              break;
            }
          }
        }
        if (!matchedItem) continue;
        matchedBoxes.add(matchedItem.key);

        // Compute world coordinates of directRect (accumulating ancestor <g> translates)
        var tx = 0, ty = 0;
        var anc = g;
        while (anc && anc !== svg) {
          var tr = parseTranslate(anc.getAttribute("transform"));
          tx += tr.x;
          ty += tr.y;
          anc = anc.parentElement;
        }
        var bx = tx + parseFloat(directRect.getAttribute("x") || "0");
        var by = ty + parseFloat(directRect.getAttribute("y") || "0");
        var bw = parseFloat(directRect.getAttribute("width") || "0");

        var cx = bx + bw - 3;
        var cy = by + 3;

        var badgeG = document.createElementNS(SVG_NS, "g");
        badgeG.setAttribute("class", "jade-svg-del-badge");
        badgeG.setAttribute("data-action", "jade-delete-node");
        badgeG.setAttribute("data-del-key", matchedItem.key);

        var hitCircle = document.createElementNS(SVG_NS, "circle");
        hitCircle.setAttribute("cx", String(cx));
        hitCircle.setAttribute("cy", String(cy));
        hitCircle.setAttribute("r", "16");
        hitCircle.setAttribute("fill", "transparent");

        var visCircle = document.createElementNS(SVG_NS, "circle");
        visCircle.setAttribute("class", "jade-del-vis");
        visCircle.setAttribute("cx", String(cx));
        visCircle.setAttribute("cy", String(cy));
        visCircle.setAttribute("r", "10.5");
        visCircle.setAttribute("fill", "#dc2626");
        visCircle.setAttribute("stroke", "#ffffff");
        visCircle.setAttribute("stroke-width", "1.6");

        var xMark = document.createElementNS(SVG_NS, "text");
        xMark.setAttribute("x", String(cx));
        xMark.setAttribute("y", String(cy + 0.5));
        xMark.setAttribute("text-anchor", "middle");
        xMark.setAttribute("dominant-baseline", "central");
        xMark.setAttribute("fill", "#ffffff");
        xMark.setAttribute("font-size", "11");
        xMark.setAttribute("font-weight", "900");
        xMark.setAttribute("pointer-events", "none");
        xMark.textContent = "✕";

        badgeG.appendChild(hitCircle);
        badgeG.appendChild(visCircle);
        badgeG.appendChild(xMark);

        (function (itemKey, tNum) {
          badgeG.addEventListener("click", function (ev) {
            ev.stopPropagation();
            ev.preventDefault();
            openDeleteBoxesModal(tNum, itemKey);
          });
        })(matchedItem.key, trNum);

        layer.appendChild(badgeG);
      }

      if (layer.childNodes.length > 0) {
        svg.appendChild(layer);
      }
      svg._jadeDelBadgesRenderedFor = "ACTIVE_" + svg.innerHTML.length;
    });
  }

  // Intercept /diagram responses passively to cache live diagram nodes & auth token
  if (typeof window.fetch === "function" && !window.fetch._jadeDelV44Wrapped) {
    var prevFetch = window.fetch.bind(window);
    window.__jadeOrigFetchV44 = prevFetch;

    var delFetch = function (input, init) {
      try {
        var u = typeof input === "string" ? input : (input && input.url ? input.url : "");
        var tm = u.match(/[?&]token=([^&#\s]+)/);
        if (tm && tm[1]) capturedAuthToken = decodeURIComponent(tm[1]);
        var h = init && init.headers;
        if (h) {
          var a = typeof h.get === "function" ? (h.get("Authorization") || "") : (h.Authorization || h.authorization || "");
          if (a && a.toLowerCase().indexOf("bearer ") === 0) capturedAuthToken = a.slice(7).trim();
        }
        var dm = u.match(/\/api\/transformers\/(\d+)\/diagram(?:\b|\/add-box)/);
        if (dm && dm[1]) {
          var tNum = parseInt(dm[1], 10);
          currentTrNum = tNum;
          return prevFetch(input, init).then(function (resp) {
            if (resp && resp.ok) {
              resp.clone().json().then(function (d) {
                var diag = (d && d.diagram && Array.isArray(d.diagram.nodes)) ? d.diagram : d;
                if (diag && (Array.isArray(diag.nodes) || Array.isArray(diag.custom_boxes))) {
                  diagramCacheByTr[tNum] = diag;
                  setTimeout(attachToolbarAndSvgDeleteBadges, 40);
                }
              }).catch(function () {});
            }
            return resp;
          });
        }
      } catch (e) {}
      return prevFetch(input, init);
    };

    delFetch._jadeDelV44Wrapped = true;
    delFetch._jadeAutoQrV43Wrapped = Boolean(prevFetch._jadeAutoQrV43Wrapped);
    window.fetch = delFetch;
  }

  var obsPending = false;
  function scheduleCheck() {
    if (obsPending) return;
    obsPending = true;
    window.requestAnimationFrame(function () {
      obsPending = false;
      attachToolbarAndSvgDeleteBadges();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      attachToolbarAndSvgDeleteBadges();
      if (document.body && typeof MutationObserver !== "undefined") {
        new MutationObserver(scheduleCheck).observe(document.body, { childList: true, subtree: true });
      }
    });
  } else {
    attachToolbarAndSvgDeleteBadges();
    if (document.body && typeof MutationObserver !== "undefined") {
      new MutationObserver(scheduleCheck).observe(document.body, { childList: true, subtree: true });
    }
  }
})();
/* === JADE_SLD_DELETE_V44_END === */

/* === JADE_TR_ROOT_BOX_EDITOR_V58_START === */
(function () {
  "use strict";
  if (window.__JADE_TR_ROOT_BOX_EDITOR_V58__) return;
  window.__JADE_TR_ROOT_BOX_EDITOR_V58__ = true;

  var TXT_V58 = {
    ar: {
      modalTitlePrefix: "تعديل نص مستطيل ",
      hint: "اكتب النص الذي تريد إظهاره داخل مستطيل المحول (يمكنك كتابة سطر واحد أو سطرين، أو مسحه بالكامل):",
      placeholder: "اكتب هنا... (سطر أول، واضغط Enter لسطر ثانٍ اختياري)",
      saveBtn: "💾 حفظ النص",
      clearBtn: "🧹 مسح النص",
      cancelBtn: "إلغاء",
      saving: "جاري الحفظ...",
      savedToast: "✓ تم حفظ نص مستطيل المحول"
    },
    en: {
      modalTitlePrefix: "Edit Rectangle Text — ",
      hint: "Write custom text inside this transformer rectangle (1 or 2 lines, or clear it):",
      placeholder: "Type here... (press Enter for an optional 2nd line)",
      saveBtn: "💾 Save Text",
      clearBtn: "🧹 Clear",
      cancelBtn: "Cancel",
      saving: "Saving...",
      savedToast: "✓ Transformer box text saved"
    },
    tr: {
      modalTitlePrefix: "Trafo Kutusu Metni — ",
      hint: "Bu trafo kutusunun içinde görünecek metni yazın (1-2 satır veya temizleyin):",
      placeholder: "Buraya yazın...",
      saveBtn: "💾 Kaydet",
      clearBtn: "🧹 Temizle",
      cancelBtn: "İptal",
      saving: "Kaydediliyor...",
      savedToast: "✓ Trafo kutusu metni kaydedildi"
    }
  };

  function getLang() {
    var root = document.getElementById("html-root") || document.documentElement;
    var l = ((root && root.lang) || localStorage.getItem("jade_lang") || localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    if (l.indexOf("tr") === 0) return "tr";
    if (l.indexOf("en") === 0) return "en";
    return "ar";
  }

  function t58(k) {
    var lg = getLang();
    return (TXT_V58[lg] && TXT_V58[lg][k]) || TXT_V58.ar[k] || k;
  }

  function findToken() {
    var tk = localStorage.getItem("jade_session_token") || (window.state && window.state.token) || "";
    if (tk) return tk;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/token|session/i.test(k)) {
          var v = localStorage.getItem(k);
          if (v && v.length > 8) return v;
        }
      }
    } catch (_e) {}
    return "";
  }

  function canUserEditTrBox() {
    if (typeof window.__jadeCanEditSldV58 === "function") {
      return !!window.__jadeCanEditSldV58();
    }
    if (window.JADE_RBAC && (window.JADE_RBAC.isAdmin() || (window.JADE_RBAC.canManageTrPaths && window.JADE_RBAC.canManageTrPaths()))) {
      return true;
    }
    return false;
  }

  var lastOpenTs = 0;

  window.jadeOpenTrRootBoxEditor = function () {
    var now = Date.now();
    if (now - lastOpenTs < 350) return;
    lastOpenTs = now;

    if (!canUserEditTrBox()) return;

    var info = typeof window.__jadeGetSldBusbarStateV58 === "function"
      ? window.__jadeGetSldBusbarStateV58()
      : { trNum: 1, busbarLabel: "" };
    var trNum = info.trNum || 1;
    var curText = String(info.busbarLabel || "");

    var old = document.getElementById("jade-tr-root-editor-v58");
    if (old) old.remove();

    var lg = getLang();
    var ov = document.createElement("div");
    ov.id = "jade-tr-root-editor-v58";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:rgba(8,15,30,0.74);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;";

    var box = document.createElement("div");
    box.dir = lg === "ar" ? "rtl" : "ltr";
    box.style.cssText = "background:#0F233E;color:#F8FAFC;border:1.8px solid #3B82F6;border-radius:16px;max-width:390px;width:100%;padding:18px;box-shadow:0 22px 50px rgba(0,0,0,0.55);box-sizing:border-box;";

    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
      '  <h3 style="margin:0;font-size:16px;font-weight:900;color:#60A5FA;">' + t58("modalTitlePrefix") + '<span dir="ltr">TR ' + trNum + '</span></h3>' +
      '  <button type="button" id="jv58-close-x" style="background:none;border:none;color:#94A3B8;font-size:22px;cursor:pointer;padding:0 6px;">&times;</button>' +
      '</div>' +
      '<p style="margin:0 0 10px 0;font-size:12.3px;color:#CBD5E1;line-height:1.5;">' + t58("hint") + '</p>' +
      '<textarea id="jv58-inp-text" rows="2" maxlength="240" style="width:100%;box-sizing:border-box;border-radius:11px;border:1.5px solid #475569;background:#091526;color:#FFFFFF;padding:10px 12px;font-size:14px;font-weight:700;font-family:system-ui,sans-serif;resize:vertical;margin-bottom:12px;" placeholder="' + t58("placeholder") + '"></textarea>' +
      '<div id="jv58-err" style="display:none;color:#FCA5A5;font-size:12px;margin-bottom:8px;font-weight:700;"></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '  <button type="button" id="jv58-btn-save" style="flex:2 1 130px;background:#2563EB;color:#FFFFFF;border:none;border-radius:10px;padding:10px 14px;font-size:13.5px;font-weight:800;cursor:pointer;">' + t58("saveBtn") + '</button>' +
      '  <button type="button" id="jv58-btn-clear" style="flex:1 1 95px;background:rgba(239,68,68,0.16);color:#FCA5A5;border:1px solid #EF4444;border-radius:10px;padding:10px 12px;font-size:12.8px;font-weight:800;cursor:pointer;">' + t58("clearBtn") + '</button>' +
      '  <button type="button" id="jv58-btn-cancel" style="flex:1 1 80px;background:transparent;color:#CBD5E1;border:1px solid #475569;border-radius:10px;padding:10px 12px;font-size:12.8px;font-weight:700;cursor:pointer;">' + t58("cancelBtn") + '</button>' +
      '</div>';

    ov.appendChild(box);
    document.body.appendChild(ov);

    var ta = box.querySelector("#jv58-inp-text");
    ta.value = curText;
    setTimeout(function () { ta.focus(); }, 40);

    box.querySelector("#jv58-close-x").onclick = function () { ov.remove(); };
    box.querySelector("#jv58-btn-cancel").onclick = function () { ov.remove(); };

    async function persistText(valToSave) {
      var btnSave = box.querySelector("#jv58-btn-save");
      var btnClr = box.querySelector("#jv58-btn-clear");
      var errEl = box.querySelector("#jv58-err");
      btnSave.disabled = true;
      btnClr.disabled = true;
      var origLbl = btnSave.textContent;
      btnSave.textContent = t58("saving");
      try {
        var headers = { "Content-Type": "application/json" };
        var tk = findToken();
        if (tk) headers["Authorization"] = "Bearer " + tk;
        var r = await fetch("/api/transformers/" + trNum + "/busbar-text-v58", {
          method: "POST",
          headers: headers,
          body: JSON.stringify({ busbar_label: valToSave })
        });
        var d = await r.json().catch(function () { return {}; });
        if (!r.ok) {
          errEl.style.display = "block";
          errEl.textContent = d.error || ("Error " + r.status);
          return;
        }
        var finalTxt = (d && typeof d.busbar_label === "string") ? d.busbar_label : valToSave;
        if (typeof window.__jadeSetSldBusbarLocalV58 === "function") {
          window.__jadeSetSldBusbarLocalV58(trNum, finalTxt);
        }
        if (typeof window.showToast === "function") {
          window.showToast(t58("savedToast"));
        }
        ov.remove();
      } catch (e) {
        errEl.style.display = "block";
        errEl.textContent = String(e);
      } finally {
        btnSave.disabled = false;
        btnClr.disabled = false;
        btnSave.textContent = origLbl;
      }
    }

    box.querySelector("#jv58-btn-save").onclick = function () {
      persistText(ta.value);
    };
    box.querySelector("#jv58-btn-clear").onclick = function () {
      ta.value = "";
      persistText("");
    };
  };

  /* Tap detector compatible with v45 touch-action:none pinch-zoom/pan viewport */
  var downPt = null;
  document.addEventListener("pointerdown", function (ev) {
    var hit = ev.target && ev.target.closest ? ev.target.closest("[data-jade-tr-root-hit='1']") : null;
    if (!hit) {
      downPt = null;
      return;
    }
    downPt = { x: ev.clientX, y: ev.clientY, t: Date.now(), pointerId: ev.pointerId };
  }, true);

  document.addEventListener("pointerup", function (ev) {
    if (!downPt || ev.pointerId !== downPt.pointerId) return;
    var dx = ev.clientX - downPt.x;
    var dy = ev.clientY - downPt.y;
    var dt = Date.now() - downPt.t;
    downPt = null;
    if (Math.hypot(dx, dy) <= 10 && dt < 650) {
      var hit = ev.target && ev.target.closest ? ev.target.closest("[data-jade-tr-root-hit='1']") : null;
      if (hit) {
        ev.stopPropagation();
        window.jadeOpenTrRootBoxEditor();
      }
    }
  }, true);
})();
/* === JADE_TR_ROOT_BOX_EDITOR_V58_END === */


/* === V68 INTERACTIVE TOUCH & MOUSE DRAG-AND-DROP UNDER ANY ARROW / PANEL === */
(function () {
  if (window.__jadeSldDragDropV68Loaded) return;
  window.__jadeSldDragDropV68Loaded = true;

  const stCss = document.createElement("style");
  stCss.textContent = `
    .jade-dnd-draggable { cursor: grab !important; touch-action: none; }
    .jade-dnd-draggable:active { cursor: grabbing !important; }
    .jade-dnd-dragging-source { opacity: 0.35 !important; filter: saturate(0.5); }
    .jade-dnd-drop-target.jade-dnd-hot rect,
    .jade-dnd-drop-target.jade-dnd-hot circle {
      stroke: #22C55E !important;
      stroke-width: 2.8px !important;
      fill: rgba(34, 197, 94, 0.34) !important;
    }
    .jade-sld-node-group.jade-dnd-node-hot > rect {
      stroke: #F97316 !important;
      stroke-width: 3px !important;
      filter: drop-shadow(0 0 10px rgba(249, 115, 22, 0.65));
    }
    #jade-dnd-ghost-v68 {
      position: fixed;
      z-index: 999999;
      pointer-events: none;
      background: linear-gradient(145deg, #173357, #0B1D36);
      border: 2px solid #38BDF8;
      border-radius: 14px;
      padding: 9px 14px;
      color: #FFFFFF;
      box-shadow: 0 14px 30px rgba(0, 0, 0, 0.55), 0 0 0 3px rgba(56, 189, 248, 0.22);
      transform: translate(-50%, -80%) scale(1.03);
      min-width: 142px;
      text-align: center;
      font-family: system-ui, sans-serif;
    }
    #jade-dnd-ghost-v68 .g-code { font-size: 13px; font-weight: 900; color: #FFFFFF; direction: ltr; }
    #jade-dnd-ghost-v68 .g-hint { font-size: 11px; font-weight: 700; color: #86EFAC; margin-top: 3px; white-space: nowrap; }
    .jade-dnd-banner-tip {
      background: rgba(14, 165, 233, 0.14);
      border: 1px dashed #38BDF8;
      color: #BAE6FD;
      border-radius: 10px;
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      margin: 4px 10px 6px;
    }
  `;
  document.head.appendChild(stCss);

  let dragCtx = null;

  function isDescendantOf(nodes, candidateParentCode, draggedCode) {
    if (!candidateParentCode || candidateParentCode === "TR") return false;
    if (candidateParentCode === draggedCode) return true;
    const map = {};
    nodes.forEach((n) => { map[n.panel_code] = n.parent_code || "TR"; });
    let cur = candidateParentCode;
    let guard = 0;
    while (cur && cur !== "TR" && guard < 100) {
      if (cur === draggedCode) return true;
      cur = map[cur];
      guard++;
    }
    return false;
  }

  function clearHotHighlights() {
    document.querySelectorAll(".jade-dnd-hot, .jade-dnd-node-hot").forEach((el) => {
      el.classList.remove("jade-dnd-hot", "jade-dnd-node-hot");
    });
  }

  function findBestDropTarget(clientX, clientY, draggedKey) {
    const vp = document.getElementById("jade-sld-viewport-v39");
    if (!vp) return null;

    let best = null;
    let bestDist = 64; // Generous magnetic snap radius in screen pixels for easy finger drop

    // 1. Check explicit arrow, under_node, and busbar targets
    vp.querySelectorAll(".jade-dnd-drop-target").forEach((tgt) => {
      const kind = tgt.getAttribute("data-drop-kind") || "";
      const pCode = tgt.getAttribute("data-parent-code") || "TR";
      const beforeCode = tgt.getAttribute("data-before-code") || "";
      if (pCode === draggedKey && kind === "under_node") return;
      if (beforeCode === draggedKey && kind === "arrow") return;

      const r = tgt.getBoundingClientRect();
      if (!r || r.width === 0 || r.height === 0) return;

      // Distance from point to expanded bounding box + center bias
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = Math.max(0, Math.abs(clientX - cx) - r.width / 2);
      const dy = Math.max(0, Math.abs(clientY - cy) - r.height / 2);
      const boxDist = Math.hypot(dx, dy);
      const centerDist = Math.hypot(clientX - cx, clientY - cy);
      const score = boxDist * 0.75 + centerDist * 0.25;

      if (score < bestDist) {
        bestDist = score;
        best = {
          el: tgt,
          kind: kind,
          parentCode: pCode,
          beforeCode: beforeCode,
          arrowLabel: tgt.getAttribute("data-arrow-label") || ""
        };
      }
    });

    // 2. Also allow dropping directly onto another box (attaches under that box's incoming arrow / swaps position)
    if (!best || bestDist > 26) {
      vp.querySelectorAll(".jade-sld-node-group[data-sld-node-key]").forEach((nodeEl) => {
        const key = nodeEl.getAttribute("data-sld-node-key") || "";
        if (!key || key === draggedKey) return;
        const r = nodeEl.getBoundingClientRect();
        if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
          // Bottom 35% of card = branch under this card; Top 65% = place under the same arrow feeding this card
          const relY = (clientY - r.top) / Math.max(1, r.height);
          if (relY > 0.68) {
            best = { el: nodeEl, kind: "under_node_card", parentCode: key, beforeCode: "" };
          } else {
            best = { el: nodeEl, kind: "onto_node_arrow", targetNodeKey: key };
          }
        }
      });
    }

    return best;
  }

  function describeDropTarget(drop, nodes) {
    if (!drop) return "اسحب المربع نحو أي سهم أو أسفل أي لوحة...";
    if (drop.kind === "busbar") return "⚡ ربط مباشرة تحت البسبار الرئيسي للمحول";
    if (drop.kind === "under_node" || drop.kind === "under_node_card") {
      return "↳ تفريع سهم جديد أسفل: " + drop.parentCode;
    }
    if (drop.kind === "onto_node_arrow") {
      return "⇄ نقل تحت نفس السهم المغذي لـ " + drop.targetNodeKey;
    }
    if (drop.kind === "arrow") {
      const pName = drop.parentCode === "TR" ? "المحول الرئيسي" : drop.parentCode;
      return "↓ نقل تحت سهم: " + pName + (drop.arrowLabel ? " (" + drop.arrowLabel + ")" : "");
    }
    return "أفلت لنقل المربع هنا";
  }

  function applyDropMutation(draggedKey, drop) {
    const api = window.__JADE_SLD_DND_API__;
    if (!api || !drop) return false;
    const st = api.getState();
    const list = st.draftNodes;
    if (!Array.isArray(list)) return false;

    const srcIdx = list.findIndex((n) => n.panel_code === draggedKey);
    if (srcIdx === -1) return false;
    const srcNode = list[srcIdx];
    const oldParent = srcNode.parent_code || "TR";

    let newParent = drop.parentCode || "TR";
    let insertBeforeKey = drop.beforeCode || "";

    if (drop.kind === "onto_node_arrow" && drop.targetNodeKey) {
      const tgtNode = list.find((n) => n.panel_code === drop.targetNodeKey);
      if (!tgtNode) return false;
      newParent = tgtNode.parent_code || "TR";
      insertBeforeKey = tgtNode.panel_code;
    }

    // Smart cycle handling: if user drags a parent onto one of its own descendants, promote direct children to oldParent first so tree never breaks!
    if (isDescendantOf(list, newParent, draggedKey)) {
      list.forEach((n) => {
        if (n.parent_code === draggedKey) {
          n.parent_code = oldParent;
        }
      });
    }

    srcNode.parent_code = newParent || "TR";

    // Reorder inside draftNodes so horizontal arrow position matches where the user dropped it
    if (insertBeforeKey && insertBeforeKey !== draggedKey) {
      list.splice(srcIdx, 1);
      const tgtIdx = list.findIndex((n) => n.panel_code === insertBeforeKey);
      if (tgtIdx !== -1) {
        list.splice(tgtIdx, 0, srcNode);
      } else {
        list.push(srcNode);
      }
    }

    list.forEach((n, idx) => { n.order = idx; });
    api.rerender();
    api.persistDraftKeepOpen();
    return true;
  }

  function createGhost(labelCode) {
    let g = document.getElementById("jade-dnd-ghost-v68");
    if (g) g.remove();
    g = document.createElement("div");
    g.id = "jade-dnd-ghost-v68";
    g.innerHTML = `<div class="g-code">${labelCode}</div><div class="g-hint">اسحب تحت أي سهم...</div>`;
    document.body.appendChild(g);
    return g;
  }

  function startNodeDrag(nodeGroupEl, clientX, clientY, pointerType, identifier) {
    const api = window.__JADE_SLD_DND_API__;
    if (!api || !api.isEditOpen()) return;
    const key = nodeGroupEl.getAttribute("data-sld-node-key") || "";
    const disp = nodeGroupEl.getAttribute("data-display-code") || key;
    if (!key) return;

    dragCtx = {
      key: key,
      disp: disp,
      el: nodeGroupEl,
      startX: clientX,
      startY: clientY,
      moved: false,
      pointerType: pointerType,
      touchId: identifier,
      ghost: null,
      activeDrop: null
    };
    window.__JADE_SLD_DND_ACTIVE__ = true;
  }

  function moveNodeDrag(clientX, clientY) {
    if (!dragCtx) return;
    const dist = Math.hypot(clientX - dragCtx.startX, clientY - dragCtx.startY);
    if (!dragCtx.moved) {
      if (dist < 7) return;
      dragCtx.moved = true;
      dragCtx.el.classList.add("jade-dnd-dragging-source");
      dragCtx.ghost = createGhost(dragCtx.disp);
    }

    if (dragCtx.ghost) {
      dragCtx.ghost.style.left = clientX + "px";
      dragCtx.ghost.style.top = (clientY - 18) + "px";
    }

    clearHotHighlights();
    const api = window.__JADE_SLD_DND_API__;
    const nodes = (api && api.getState() && api.getState().draftNodes) || [];
    const hit = findBestDropTarget(clientX, clientY, dragCtx.key);
    dragCtx.activeDrop = hit;

    if (hit && hit.el) {
      if (hit.el.classList.contains("jade-sld-node-group")) {
        hit.el.classList.add("jade-dnd-node-hot");
      } else {
        hit.el.classList.add("jade-dnd-hot");
      }
    }
    if (dragCtx.ghost) {
      const hintEl = dragCtx.ghost.querySelector(".g-hint");
      if (hintEl) hintEl.textContent = describeDropTarget(hit, nodes);
    }
  }

  function endNodeDrag() {
    if (!dragCtx) return;
    const ctx = dragCtx;
    dragCtx = null;
    window.__JADE_SLD_DND_ACTIVE__ = false;

    if (ctx.el) ctx.el.classList.remove("jade-dnd-dragging-source");
    if (ctx.ghost) ctx.ghost.remove();
    clearHotHighlights();

    if (ctx.moved && ctx.activeDrop) {
      applyDropMutation(ctx.key, ctx.activeDrop);
    }
  }

  // Touch handlers (priority capture so dragging boxes on mobile feels native & lag-free)
  document.addEventListener("touchstart", function (e) {
    const api = window.__JADE_SLD_DND_API__;
    if (!api || !api.isEditOpen()) return;
    if (e.touches.length !== 1) {
      if (dragCtx) endNodeDrag();
      return;
    }
    const tgt = e.target;
    if (!tgt || !tgt.closest) return;
    if (tgt.closest("[data-jade-del-badge]")) return; // Keep red X delete badge working normally
    const nodeG = tgt.closest("#jade-sld-viewport-v39 .jade-dnd-draggable");
    if (!nodeG) return;

    const t = e.touches[0];
    startNodeDrag(nodeG, t.clientX, t.clientY, "touch", t.identifier);
  }, { capture: true, passive: true });

  document.addEventListener("touchmove", function (e) {
    if (!dragCtx || dragCtx.pointerType !== "touch") return;
    if (e.touches.length > 1) {
      endNodeDrag();
      return;
    }
    const t = e.touches[0];
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    moveNodeDrag(t.clientX, t.clientY);
  }, { capture: true, passive: false });

  document.addEventListener("touchend", function (e) {
    if (!dragCtx || dragCtx.pointerType !== "touch") return;
    if (dragCtx.moved) {
      e.stopPropagation();
    }
    endNodeDrag();
  }, { capture: true, passive: true });

  document.addEventListener("touchcancel", function () {
    if (dragCtx) endNodeDrag();
  }, { capture: true, passive: true });

  // Mouse handlers (for desktop / Chrome DevTools testing)
  document.addEventListener("mousedown", function (e) {
    if (e.button !== 0) return;
    const api = window.__JADE_SLD_DND_API__;
    if (!api || !api.isEditOpen()) return;
    const tgt = e.target;
    if (!tgt || !tgt.closest || tgt.closest("[data-jade-del-badge]")) return;
    const nodeG = tgt.closest("#jade-sld-viewport-v39 .jade-dnd-draggable");
    if (!nodeG) return;
    e.preventDefault();
    startNodeDrag(nodeG, e.clientX, e.clientY, "mouse", 0);
  }, true);

  window.addEventListener("mousemove", function (e) {
    if (!dragCtx || dragCtx.pointerType !== "mouse") return;
    e.preventDefault();
    moveNodeDrag(e.clientX, e.clientY);
  }, true);

  window.addEventListener("mouseup", function () {
    if (!dragCtx || dragCtx.pointerType !== "mouse") return;
    endNodeDrag();
  }, true);
})();


/* === JADE_V70_LIVE_TR_EDIT_BANNER === */
/* === JADE_V71_ADMIN_ONLY_AND_TR_TEMP_LOCK === */
(function setupJadeTrLiveLockAndSyncV71() {
  if (window.__JADE_TR_LIVE_LOCK_V71__) return;
  window.__JADE_TR_LIVE_LOCK_V71__ = true;

  window.__JADE_LOCKED_TRS_BY_ADMIN__ = {};

  const TXT = {
    ar: {
      editingNow: "🔒 محول {tr} مغلق مؤقتاً — جاري الآن تعديل مسار التغذية بواسطة ({user})",
      addingNow: "🔒 محول {tr} مغلق مؤقتاً — جاري الآن الإضافة في مسار التغذية بواسطة ({user})",
      cardLockBadge: "🔒 مغلق للتعديل الآن",
      blockedToast: "🔒 محول {tr} مغلق مؤقتاً؛ جاري تعديل مخطط المسار الآن بواسطة ({user})",
      shieldTitle: "محول {tr} مغلق مؤقتاً للتحديث",
      shieldSub: "يقوم ({user}) الآن بتعديل أو إضافة مربعات في مخطط مسار هذا المحول. سيتم فتح المحول وتحديث المخطط تلقائياً فور حفظ التعديلات.",
      syncedToast: "✓ اكتمل التعديل وتم تحديث مخطط مسار محول {tr} تلقائياً"
    },
    tr: {
      editingNow: "🔒 Trafo {tr} geçici olarak kilitli — ({user}) şu anda besleme şemasını düzenliyor",
      addingNow: "🔒 Trafo {tr} geçici olarak kilitli — ({user}) şu anda şemaya ekleme yapıyor",
      cardLockBadge: "🔒 Düzenleniyor (Kilitli)",
      blockedToast: "🔒 Trafo {tr} şu anda ({user}) tarafından düzenlendiği için geçici olarak kapalıdır",
      shieldTitle: "Trafo {tr} Güncelleme İçin Geçici Olarak Kilitli",
      shieldSub: "({user}) şu anda bu trafonun besleme şemasını düzenliyor. Kaydedildiğinde otomatik olarak açılacak ve güncellenecektir.",
      syncedToast: "✓ Düzenleme tamamlandı, Trafo {tr} şeması güncellendi"
    },
    en: {
      editingNow: "🔒 Transformer {tr} temporarily locked — feeder path is being edited by ({user})",
      addingNow: "🔒 Transformer {tr} temporarily locked — path items are being added by ({user})",
      cardLockBadge: "🔒 Locked (Editing)",
      blockedToast: "🔒 Transformer {tr} is temporarily closed while ({user}) edits the transformer path diagram",
      shieldTitle: "Transformer {tr} Temporarily Closed for Editing",
      shieldSub: "({user}) is currently modifying the transformer path diagram. This transformer will reopen and refresh automatically as soon as changes are saved.",
      syncedToast: "✓ Editing finished — Transformer {tr} diagram updated automatically"
    }
  };

  function curLang() {
    const raw = (localStorage.getItem("jade_active_lang") || document.documentElement.lang || "ar").toLowerCase();
    return TXT[raw] ? raw : "ar";
  }

  const st = document.createElement("style");
  st.textContent = `
    @keyframes jadePulseBannerV71 {
      0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.35); border-color: rgba(245, 158, 11, 0.85); }
      50% { box-shadow: 0 0 14px 2px rgba(245, 158, 11, 0.55); border-color: #FBBF24; }
    }
    .jade-tr-live-edit-banner-v70 {
      background: linear-gradient(90deg, rgba(120, 53, 15, 0.96), rgba(146, 64, 14, 0.96));
      color: #FEF3C7;
      border: 1.5px solid #F59E0B;
      border-radius: 10px;
      padding: 9px 14px;
      margin: 6px 10px;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-align: center;
      z-index: 9999;
      animation: jadePulseBannerV71 1.8s infinite ease-in-out;
    }
    .jade-tr-live-edit-banner-v70.hidden { display: none !important; }
    #jade-global-tr-edit-banner-v70 { position: sticky; top: 4px; margin: 6px 12px; }

    .tr-card.jade-tr-card-locked-v71 {
      position: relative;
      opacity: 0.72;
      border: 1.5px solid #F59E0B !important;
      background: rgba(120, 53, 15, 0.16) !important;
    }
    .jade-tr-card-lock-pill-v71 {
      display: inline-block;
      margin-top: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      background: #92400E;
      color: #FEF3C7;
      border: 1px solid #F59E0B;
      font-size: 11px;
      font-weight: 800;
    }
    #jade-sld-lock-shield-v71 {
      position: absolute;
      inset: 0;
      background: rgba(9, 13, 24, 0.90);
      backdrop-filter: blur(4px);
      z-index: 9990;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      text-align: center;
      color: #F8FAFC;
    }
    #jade-sld-lock-shield-v71.hidden { display: none !important; }
    .jade-sld-shield-box-v71 {
      max-width: 360px;
      background: rgba(30, 41, 59, 0.96);
      border: 2px solid #F59E0B;
      border-radius: 16px;
      padding: 22px 18px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
    }
  `;
  document.head.appendChild(st);

  // Intercept openTransformerRoomModal globally so locked TR cannot be opened by non-editing accounts
  function installOpenTrInterceptor() {
    if (typeof window.openTransformerRoomModal === "function" && !window.openTransformerRoomModal.__v71Wrapped) {
      const _origOpen = window.openTransformerRoomModal;
      const wrapped = function (trNum) {
        const lk = (window.__JADE_LOCKED_TRS_BY_ADMIN__ || {})[String(trNum)];
        if (lk) {
          const dict = TXT[curLang()];
          const msg = dict.blockedToast.replace("{tr}", String(trNum)).replace("{user}", lk.display_name || "Admin");
          if (typeof window.showToast === "function") {
            window.showToast(msg);
          } else {
            alert(msg);
          }
          return;
        }
        return _origOpen.apply(this, arguments);
      };
      wrapped.__v71Wrapped = true;
      window.openTransformerRoomModal = wrapped;
    }
  }
  setInterval(installOpenTrInterceptor, 1000);
  setTimeout(installOpenTrInterceptor, 200);

  // Also capture clicks on any .tr-card pointing to a locked transformer
  document.addEventListener("click", function (ev) {
    const card = ev.target && ev.target.closest ? ev.target.closest(".tr-card") : null;
    if (!card) return;
    const oc = card.getAttribute("onclick") || "";
    const m = oc.match(/openTransformerRoomModal\(\s*(\d+)\s*\)/);
    if (!m) return;
    const trNum = m[1];
    const lk = (window.__JADE_LOCKED_TRS_BY_ADMIN__ || {})[String(trNum)];
    if (lk) {
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      const dict = TXT[curLang()];
      const msg = dict.blockedToast.replace("{tr}", String(trNum)).replace("{user}", lk.display_name || "Admin");
      if (typeof window.showToast === "function") {
        window.showToast(msg);
      }
    }
  }, true);

  function updateTrCardsLockUI() {
    const grid = document.getElementById("tr-cards-grid");
    if (!grid) return;
    const dict = TXT[curLang()];
    const cards = grid.querySelectorAll(".tr-card");
    cards.forEach((card) => {
      const oc = card.getAttribute("onclick") || "";
      const m = oc.match(/openTransformerRoomModal\(\s*(\d+)\s*\)/);
      if (!m) return;
      const trNum = m[1];
      const lk = (window.__JADE_LOCKED_TRS_BY_ADMIN__ || {})[String(trNum)];
      let pill = card.querySelector(".jade-tr-card-lock-pill-v71");
      if (lk) {
        card.classList.add("jade-tr-card-locked-v71");
        if (!pill) {
          pill = document.createElement("div");
          pill.className = "jade-tr-card-lock-pill-v71";
          card.appendChild(pill);
        }
        pill.textContent = dict.cardLockBadge;
      } else {
        card.classList.remove("jade-tr-card-locked-v71");
        if (pill) pill.remove();
      }
    });
  }

  function ensureBannersAndShield() {
    let gBanner = document.getElementById("jade-global-tr-edit-banner-v70");
    if (!gBanner) {
      gBanner = document.createElement("div");
      gBanner.id = "jade-global-tr-edit-banner-v70";
      gBanner.className = "jade-tr-live-edit-banner-v70 hidden";
      const shell = document.getElementById("app-shell") || document.body;
      shell.insertBefore(gBanner, shell.firstChild);
    }

    let sldBanner = document.getElementById("jade-sld-tr-edit-banner-v70");
    const topbar = document.getElementById("jade-sld-topbar-v39");
    if (topbar && topbar.parentElement && !sldBanner) {
      sldBanner = document.createElement("div");
      sldBanner.id = "jade-sld-tr-edit-banner-v70";
      sldBanner.className = "jade-tr-live-edit-banner-v70 hidden";
      topbar.parentElement.insertBefore(sldBanner, topbar.nextSibling);
    }

    let shield = document.getElementById("jade-sld-lock-shield-v71");
    const vp = document.getElementById("jade-sld-viewport-v39");
    if (vp && vp.parentElement) {
      if (getComputedStyle(vp.parentElement).position === "static") {
        vp.parentElement.style.position = "relative";
      }
      if (!shield) {
        shield = document.createElement("div");
        shield.id = "jade-sld-lock-shield-v71";
        shield.className = "hidden";
        vp.parentElement.appendChild(shield);
      }
    }
    return { gBanner, sldBanner, shield };
  }

  let _wasLocalEditing = false;
  let _lastLocalTr = 1;
  let _lastHeartbeatAt = 0;
  let _knownVersions = {};
  let _pollBusy = false;

  async function sendEditSignal(trNum, active, action) {
    const tok = localStorage.getItem("jade_session_token");
    if (!tok || !trNum) return;
    try {
      await window.fetch("/api/transformers/" + trNum + "/editing-status", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + tok,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        cache: "no-store",
        body: JSON.stringify({ active: Boolean(active), action: action || "editing" })
      });
    } catch (_) {}
  }

  function checkLocalEditorTransitions() {
    const api = window.__JADE_SLD_LIVE_API_V70__;
    if (!api) return;
    const stObj = api.getState();
    const isVis = api.isModalVisible();
    // Only Admin has stObj.canEdit === true in v71
    const isEditingNow = Boolean(isVis && stObj && stObj.canEdit && api.isLocalEditing());
    const trNum = (stObj && stObj.trNum) ? stObj.trNum : 1;
    window.__JADE_ACTIVE_TR_NUM__ = isVis ? trNum : 0;

    if (isEditingNow) {
      const now = Date.now();
      if (!_wasLocalEditing || _lastLocalTr !== trNum || (now - _lastHeartbeatAt > 10000)) {
        _wasLocalEditing = true;
        _lastLocalTr = trNum;
        _lastHeartbeatAt = now;
        sendEditSignal(trNum, true, api.getLocalAction());
      }
    } else if (_wasLocalEditing) {
      _wasLocalEditing = false;
      _lastHeartbeatAt = 0;
      sendEditSignal(_lastLocalTr, false, "done");
    }
  }

  async function pollEditingStatusAndSync() {
    if (_pollBusy || document.hidden) return;
    const tok = localStorage.getItem("jade_session_token");
    if (!tok) return;

    checkLocalEditorTransitions();
    _pollBusy = true;
    try {
      const r = await window.fetch("/api/transformers/editing-status", {
        headers: { "Authorization": "Bearer " + tok, "Accept": "application/json" },
        cache: "no-store"
      });
      if (!r.ok) return;
      const d = await r.json();
      if (!d || !d.ok) return;

      const myId = d.viewer_user_id || "";
      const locks = d.active_locks || {};
      const versions = d.diagram_versions || {};
      const api = window.__JADE_SLD_LIVE_API_V70__;
      const openSldTr = (api && api.isModalVisible() && api.getState()) ? Number(api.getState().trNum) : 0;

      // Build map of transformers locked by another account (Admin)
      const lockedForMe = {};
      Object.values(locks).forEach((lk) => {
        if (lk && lk.user_id !== myId) {
          lockedForMe[String(lk.tr_num)] = lk;
        }
      });
      window.__JADE_LOCKED_TRS_BY_ADMIN__ = lockedForMe;
      updateTrCardsLockUI();

      const otherLocks = Object.values(lockedForMe);
      const { gBanner, sldBanner, shield } = ensureBannersAndShield();
      const lg = curLang();
      const dict = TXT[lg];

      if (otherLocks.length > 0) {
        const msgs = otherLocks.map((lk) => {
          const tpl = lk.action === "adding" ? dict.addingNow : dict.editingNow;
          return tpl.replace("{tr}", String(lk.tr_num)).replace("{user}", lk.display_name || "Admin");
        });
        if (gBanner) {
          gBanner.textContent = msgs.join("  |  ");
          gBanner.style.direction = lg === "ar" ? "rtl" : "ltr";
          gBanner.classList.remove("hidden");
        }

        const lockOnOpenTr = openSldTr ? lockedForMe[String(openSldTr)] : null;
        if (sldBanner) {
          if (lockOnOpenTr) {
            const tpl2 = lockOnOpenTr.action === "adding" ? dict.addingNow : dict.editingNow;
            sldBanner.textContent = tpl2.replace("{tr}", String(lockOnOpenTr.tr_num)).replace("{user}", lockOnOpenTr.display_name || "Admin");
            sldBanner.style.direction = lg === "ar" ? "rtl" : "ltr";
            sldBanner.classList.remove("hidden");
          } else {
            sldBanner.classList.add("hidden");
          }
        }

        // Full temporary lock shield over the open Transformer diagram if Admin is editing THIS transformer
        if (shield) {
          if (lockOnOpenTr) {
            const titleTxt = dict.shieldTitle.replace("{tr}", String(lockOnOpenTr.tr_num));
            const subTxt = dict.shieldSub.replace("{user}", lockOnOpenTr.display_name || "Admin");
            shield.style.direction = lg === "ar" ? "rtl" : "ltr";
            shield.innerHTML = `
              <div class="jade-sld-shield-box-v71">
                <div style="font-size:36px;margin-bottom:8px;">🔒</div>
                <div style="font-size:16px;font-weight:900;color:#FBBF24;margin-bottom:8px;">${titleTxt}</div>
                <div style="font-size:13px;line-height:1.6;color:#E2E8F0;">${subTxt}</div>
              </div>
            `;
            shield.classList.remove("hidden");
          } else {
            shield.classList.add("hidden");
          }
        }
      } else {
        if (gBanner) gBanner.classList.add("hidden");
        if (sldBanner) sldBanner.classList.add("hidden");
        if (shield) shield.classList.add("hidden");
      }

      // Auto-refresh diagram & panels as soon as Admin saves changes
      let changedTrs = [];
      for (const [trKey, ver] of Object.entries(versions)) {
        if (_knownVersions[trKey] !== undefined && _knownVersions[trKey] !== ver) {
          changedTrs.push(Number(trKey));
        }
        _knownVersions[trKey] = ver;
      }

      if (changedTrs.length > 0) {
        if (api && openSldTr && changedTrs.includes(openSldTr) && !api.isLocalEditing()) {
          await api.reloadCurrentDiagramSilently();
          if (typeof window.showToast === "function") {
            window.showToast(dict.syncedToast.replace("{tr}", String(openSldTr)));
          }}
        if (typeof window.jadeForceOperationalRefreshV69 === "function") {
          window.jadeForceOperationalRefreshV69();
        }
      }
    } catch (_) {
    } finally {
      _pollBusy = false;
    }
  }

  document.addEventListener("click", function () {
    setTimeout(checkLocalEditorTransitions, 100);
  }, true);

  window.addEventListener("beforeunload", function () {
    if (_wasLocalEditing) {
      sendEditSignal(_lastLocalTr, false, "unload");
    }
  });

  setInterval(pollEditingStatusAndSync, 2800);
  setTimeout(pollEditingStatusAndSync, 700);
})();


/* JADE_V72_RESET_DEL_ON_CLOSE */
document.addEventListener("click", function (e) {
  var t = e.target;
  if (!t) return;
  var txt = (t.textContent || "").trim();
  if (txt === "إغلاق" || txt === "Close" || txt === "Kapat") {
    if (window.__JADE_SLD_DELETE_MODE_V72__) {
      window.__JADE_SLD_DELETE_MODE_V72__ = false;
    }
  }
}, true);
