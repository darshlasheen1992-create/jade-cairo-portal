/*!
 * JADE_CAIRO_PANELS — Smart Feeder Path Chooser & Bidirectional Transformer SLD Tree Link (v65)
 */
(function () {
  "use strict";

  if (window.__JADE_FEEDER_TREE_PRO_V65__) return;
  window.__JADE_FEEDER_TREE_PRO_V65__ = true;

  var I18N_V65 = {
    ar: {
      dir: "rtl",
      modalTitle: "اختيار مسار التغذية وربطه بمخطط مسار المحول",
      modalSub: "حدد مصدر التغذية من مخطط مسار المحول ليتم ربط اللوحة وتوليد خطوات المسار تلقائياً",
      roleLabel: "1. طبيعة مسار التغذية",
      roleMainTitle: "⚡ مسار رئيسي (معتمد في مخطط مسار المحول)",
      roleMainSub: "يحدّث موقع اللوحة وسهم الأمبير مباشرةً في مخطط مسار المحول",
      roleBackupTitle: "🔄 مسار احتياطي / بديل",
      roleBackupSub: "يوثّق تغذية بديلة (مولد / كابلر / محول آخر) مع إمكانية تفعيله لاحقاً",
      trLabel: "2. اختر المحول المغذي",
      parentLabel: "3. اختر نقطة التغذية من مخطط مسار المحول",
      searchPlaceholder: "🔍 ابحث في مربعات ولوحات مخطط مسار المحول...",
      directRootTitle: "⚡ مباشرة من البسبار الرئيسي للمحول",
      directRootSub: "تغذية عمومية مباشرة من خروج المحول الرئيسي بدون لوحة وسيطة",
      branchFromPrefix: "↳ يتفرع من: ",
      cycleBlockedBadge: "⛔ فرع تابع لهذه اللوحة (غير متاح لمنع حلقة دائرية)",
      selfBadge: "📍 اللوحة الحالية",
      ampLabel: "4. بيان القاطع المغذي / الأمبير على سهم مخطط مسار المحول",
      ampPlaceholder: "مثال: 400 A أو Q2 - 250 A",
      nameLabel: "اسم المسار (يتحدث تلقائياً ويمكنك تعديله)",
      noteLabel: "ملاحظات هندسية على المسار (اختياري)",
      notePlaceholder: "مثال: كابل مسلح 4x150mm² داخل مجرى الكابلات الرئيسي...",
      autoStepsChk: "توليد خطوات وصور المسار تلقائياً بالعكس (من الحمل حتى المحول)",
      previewChainLbl: "معاينة تسلسل مسار التغذية المختار:",
      saveInstantBtn: "⚡ حفظ المسار وربطه بمخطط مسار المحول فوراً",
      continueStepsBtn: "📸 متابعة لإرفاق صور خطوات المسار",
      applyWizardBtn: "✓ اعتماد المسار وبناء الخطوات",
      cancelBtn: "إلغاء",
      savingTxt: "جاري الحفظ والربط...",
      savedToast: "✓ تم حفظ مسار التغذية وتحديث مخطط مسار المحول بنجاح",
      activatedToast: "✓ تم اعتماد المسار وتحديث مخطط مسار المحول فوراً",
      cardBannerTitle: "ارتباط اللوحة بمخطط مسار المحول",
      showInTreeBtn: "عرض وتحديد المسار في مخطط مسار المحول",
      changeTreeLinkBtn: "🔗 تغيير مصدر التغذية في مخطط مسار المحول",
      addTreePathBtn: "+ إضافة مسار تغذية من مخطط مسار المحول",
      activateInTreeBtn: "⚡ اعتماد كمسار نشط في مخطط مسار المحول",
      activeInTreeBadge: "✓ المسار النشط في مخطط مسار المحول",
      backupPathBadge: "🔄 مسار احتياطي / بديل",
      loadingTree: "جاري تحميل مخطط مسار المحول الحي...",
      customBoxTag: "مربع قاطع/بسبار",
      panelTagMain: "رئيسية",
      panelTagSub: "فرعية",
      panelTagDist: "توزيع",
      panelTagGen: "مولد",
      panelTagUps: "UPS"
    },
    en: {
      dir: "ltr",
      modalTitle: "Select Feeder Path from Transformer Path Diagram",
      modalSub: "Pick the upstream feeder from the live transformer SLD tree for automatic two-way sync",
      roleLabel: "1. Feeder Path Role",
      roleMainTitle: "⚡ Primary Feeder (Active in Path Diagram)",
      roleMainSub: "Updates panel position and arrow ampere rating directly in Transformer Path Diagram",
      roleBackupTitle: "🔄 Backup / Alternate Feeder",
      roleBackupSub: "Documents alternate feed (Generator / Coupler) and can be activated anytime",
      trLabel: "2. Select Feeding Transformer",
      parentLabel: "3. Select Feeding Point in Transformer Path Diagram",
      searchPlaceholder: "🔍 Filter panels & boxes in transformer path diagram...",
      directRootTitle: "⚡ Direct from Main Transformer Busbar",
      directRootSub: "Fed directly from transformer main LV busbar",
      branchFromPrefix: "↳ Branches from: ",
      cycleBlockedBadge: "⛔ Downstream branch (blocked to prevent loop)",
      selfBadge: "📍 Current Panel",
      ampLabel: "4. Feeder Breaker / Ampere Label on Diagram Arrow",
      ampPlaceholder: "e.g. 400 A or Q2 - 250 A",
      nameLabel: "Feeder Path Name",
      noteLabel: "Engineering Notes (Optional)",
      notePlaceholder: "e.g. 4x150mm² XLPE cable via main tray...",
      autoStepsChk: "Auto-generate path steps from Transformer Path Diagram hierarchy",
      previewChainLbl: "Selected Electrical Feeder Chain:",
      saveInstantBtn: "⚡ Save & Link to Transformer Path Diagram Now",
      continueStepsBtn: "📸 Continue to Add Step Photos",
      applyWizardBtn: "✓ Apply Feeder Path & Build Steps",
      cancelBtn: "Cancel",
      savingTxt: "Saving & syncing...",
      savedToast: "✓ Feeder path saved and synced with Transformer Path Diagram",
      activatedToast: "✓ Active feeder switched & Transformer Path Diagram updated",
      cardBannerTitle: "Live Transformer Path Diagram Link",
      showInTreeBtn: "Highlight in Transformer Path Diagram",
      changeTreeLinkBtn: "🔗 Change Diagram Feeder",
      addTreePathBtn: "+ Add Diagram-Linked Feeder Path",
      activateInTreeBtn: "⚡ Set Active in Path Diagram",
      activeInTreeBadge: "✓ Active in Transformer Path Diagram",
      backupPathBadge: "🔄 Backup / Alternate Path",
      loadingTree: "Loading live Transformer Path Diagram...",
      customBoxTag: "Breaker/Bus Box",
      panelTagMain: "Main",
      panelTagSub: "Sub",
      panelTagDist: "Dist",
      panelTagGen: "Gen",
      panelTagUps: "UPS"
    },
    tr: {
      dir: "ltr",
      modalTitle: "Trafo Hat Şemasından Besleme Hattı Seçimi",
      modalSub: "Otomatik çift yönlü senkronizasyon için canlı trafo şemasından besleme noktasını seçin",
      roleLabel: "1. Besleme Hattı Türü",
      roleMainTitle: "⚡ Ana Besleme (Hat Şemasında Aktif)",
      roleMainSub: "Panonun trafo hat şemasındaki konumunu ve akım etiketini anında günceller",
      roleBackupTitle: "🔄 Yedek / Alternatif Hat",
      roleBackupSub: "Jeneratör veya kuplaj beslemesini kaydeder, istenildiğinde aktif edilir",
      trLabel: "2. Besleyen Trafoyu Seçin",
      parentLabel: "3. Trafo Hat Şemasındaki Besleme Noktasını Seçin",
      searchPlaceholder: "🔍 Trafo hat şemasında pano veya kutu ara...",
      directRootTitle: "⚡ Doğrudan Ana Trafo Barasından",
      directRootSub: "Aracı pano olmadan doğrudan trafo ana barasından beslenir",
      branchFromPrefix: "↳ Besleyen düğüm: ",
      cycleBlockedBadge: "⛔ Alt dal (döngüyü önlemek için kilitli)",
      selfBadge: "📍 Mevcut Pano",
      ampLabel: "4. Ok Üzerindeki Şalter / Akım Etiketi",
      ampPlaceholder: "Örn: 400 A veya Q2 - 250 A",
      nameLabel: "Besleme Hattı Adı",
      noteLabel: "Mühendislik Notu (İsteğe bağlı)",
      notePlaceholder: "Örn: 4x150mm² kablo tavası üzerinden...",
      autoStepsChk: "Trafo hat şeması sırasına göre adımları otomatik oluştur",
      previewChainLbl: "Seçilen Besleme Zinciri:",
      saveInstantBtn: "⚡ Kaydet ve Trafo Hat Şemasına Bağla",
      continueStepsBtn: "📸 Adım Fotoğrafları Eklemeye Devam Et",
      applyWizardBtn: "✓ Hattı Uygula ve Adımları Oluştur",
      cancelBtn: "İptal",
      savingTxt: "Kaydediliyor...",
      savedToast: "✓ Besleme hattı kaydedildi ve trafo hat şeması güncellendi",
      activatedToast: "✓ Aktif hat değiştirildi ve trafo hat şeması güncellendi",
      cardBannerTitle: "Canlı Trafo Hat Şeması Besleme Bağlantısı",
      showInTreeBtn: "Trafo Hat Şemasında Göster",
      changeTreeLinkBtn: "🔗 Şema Bağlantısını Değiştir",
      addTreePathBtn: "+ Hat Şemasından Besleme Hattı Ekle",
      activateInTreeBtn: "⚡ Hat Şemasında Aktif Yap",
      activeInTreeBadge: "✓ Trafo Hat Şemasında Aktif",
      backupPathBadge: "🔄 Yedek / Alternatif Hat",
      loadingTree: "Canlı trafo hat şeması yükleniyor...",
      customBoxTag: "Şalter/Bara Kutusu",
      panelTagMain: "Ana",
      panelTagSub: "Tali",
      panelTagDist: "Dağıtım",
      panelTagGen: "Jeneratör",
      panelTagUps: "UPS"
    }
  };

  function getLang() {
    var root = document.getElementById("html-root") || document.documentElement;
    var raw = ((root && root.lang) || localStorage.getItem("jade_lang") || localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    if (raw.indexOf("en") === 0) return "en";
    if (raw.indexOf("tr") === 0) return "tr";
    return "ar";
  }

  function L(k) {
    var lg = getLang();
    return (I18N_V65[lg] && I18N_V65[lg][k]) || I18N_V65.ar[k] || k;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getBridgeStateV66() {
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        return window.__JADE_BRIDGE__.getState() || {};
      }
    } catch (_e) {}
    return window.state || {};
  }

  function getAuthHeaders(jsonBody) {
    var h = {};
    if (jsonBody) h["Content-Type"] = "application/json";
    var bst = getBridgeStateV66();
    var tk = (bst && bst.token) || localStorage.getItem("jade_session_token") || "";
    if (!tk) {
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (/token|session/i.test(k)) {
            var v = localStorage.getItem(k);
            if (v && v.length > 8 && v.indexOf("{") === -1) {
              tk = v;
              break;
            }
          }
        }
      } catch (_e) {}
    }
    if (tk) h["Authorization"] = "Bearer " + tk;
    return h;
  }

  function getActivePanelObj() {
    try {
      var bst = getBridgeStateV66();
      if (bst && bst.activePanel && bst.activePanel.panel_code) {
        return bst.activePanel;
      }
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getActivePanel === "function") {
        var p = window.__JADE_BRIDGE__.getActivePanel();
        if (p && p.panel_code) return p;
      }
    } catch (_e) {}
    if (window.__JADE_ACTIVE_PANEL__ && window.__JADE_ACTIVE_PANEL__.panel_code) {
      return window.__JADE_ACTIVE_PANEL__;
    }
    if (window.state && window.state.activePanel && window.state.activePanel.panel_code) {
      return window.state.activePanel;
    }
    return null;
  }

  function canEditPanels() {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.canPanel === "function") {
      return !!window.JADE_RBAC.canPanel();
    }
    var bst = getBridgeStateV66();
    var me = (bst && bst.me) || window.__JADE_ME__ || null;
    if (me) {
      if (me.role === "admin") return true;
      if (me.role === "visitor") return false;
      var perms = me.permissions || [];
      return perms.indexOf("edit_all_panels") !== -1 || perms.indexOf("manage_tr_paths") !== -1 || perms.indexOf("add_panel") !== -1;
    }
    return false;
  }

  function injectStyles() {
    if (document.getElementById("jade-feeder-tree-css-v65")) return;
    var st = document.createElement("style");
    st.id = "jade-feeder-tree-css-v65";
    st.textContent = [
      "#jade-feeder-tree-picker-v65 { position:fixed; inset:0; z-index:2147483500; background:rgba(7,15,30,0.78); backdrop-filter:blur(3px); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box; }",
      ".jft65-dialog { background:#0D1F38; color:#F8FAFC; border:1.6px solid #2563EB; border-radius:18px; width:100%; max-width:520px; max-height:91vh; display:flex; flex-direction:column; box-shadow:0 24px 60px rgba(0,0,0,0.62); overflow:hidden; font-family:system-ui,-apple-system,sans-serif; }",
      ".jft65-hdr { padding:14px 16px 12px; background:linear-gradient(135deg,#0F294A 0%,#153A69 100%); border-bottom:1px solid rgba(96,165,250,0.25); display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }",
      ".jft65-hdr h3 { margin:0; font-size:15.5px; font-weight:800; color:#FFFFFF; }",
      ".jft65-hdr p { margin:4px 0 0; font-size:12px; color:#93C5FD; line-height:1.4; }",
      ".jft65-close-x { background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.18); color:#E2E8F0; border-radius:9px; width:32px; height:32px; font-size:19px; cursor:pointer; flex-shrink:0; display:flex; align-items:center; justify-content:center; }",
      ".jft65-body { padding:14px 16px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:13px; }",
      ".jft65-lbl { font-size:12.4px; font-weight:800; color:#93C5FD; margin-bottom:6px; display:block; }",
      ".jft65-role-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }",
      "@media (max-width:430px) { .jft65-role-grid { grid-template-columns:1fr; } }",
      ".jft65-role-card { background:#112847; border:1.6px solid #23436E; border-radius:12px; padding:10px 12px; cursor:pointer; transition:all 0.15s ease; text-align:start; }",
      ".jft65-role-card.active { background:#163868; border-color:#38BDF8; box-shadow:0 0 0 2px rgba(56,189,248,0.2); }",
      ".jft65-role-card strong { display:block; font-size:13px; color:#FFFFFF; margin-bottom:3px; }",
      ".jft65-role-card span { display:block; font-size:11.3px; color:#CBD5E1; line-height:1.35; }",
      ".jft65-tr-pills { display:flex; flex-wrap:wrap; gap:6px; }",
      ".jft65-tr-pill { background:#112847; color:#CBD5E1; border:1.5px solid #2A4A75; border-radius:10px; padding:7px 13px; font-size:12.5px; font-weight:800; cursor:pointer; transition:all 0.14s ease; }",
      ".jft65-tr-pill.active { background:#F37021; color:#FFFFFF; border-color:#FB923C; box-shadow:0 4px 12px rgba(243,112,33,0.35); }",
      ".jft65-tree-list { display:flex; flex-direction:column; gap:7px; max-height:245px; overflow-y:auto; padding:4px 2px; }",
      ".jft65-node-opt { background:#102542; border:1.6px solid #233F66; border-radius:12px; padding:10px 12px; cursor:pointer; transition:all 0.14s ease; position:relative; }",
      ".jft65-node-opt:hover { border-color:#60A5FA; }",
      ".jft65-node-opt.selected { background:linear-gradient(135deg,#163868 0%,#122E57 100%); border-color:#38BDF8; box-shadow:0 0 0 2px rgba(56,189,248,0.22); }",
      ".jft65-node-opt.disabled { opacity:0.46; cursor:not-allowed; border-style:dashed; }",
      ".jft65-node-top { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }",
      ".jft65-node-title { font-size:13.2px; font-weight:800; color:#F8FAFC; }",
      ".jft65-badge { font-size:10.8px; font-weight:800; padding:2px 8px; border-radius:999px; background:rgba(56,189,248,0.16); color:#7DD3FC; border:1px solid rgba(56,189,248,0.35); }",
      ".jft65-badge-amp { background:rgba(243,112,33,0.2); color:#FDBA74; border-color:rgba(243,112,33,0.45); }",
      ".jft65-node-chain { font-size:11.3px; color:#93C5FD; margin-top:4px; line-height:1.4; word-break:break-word; }",
      ".jft65-inp { width:100%; box-sizing:border-box; background:#081526; color:#FFFFFF; border:1.5px solid #33527D; border-radius:10px; padding:9px 11px; font-size:13px; font-family:inherit; }",
      ".jft65-inp:focus { outline:none; border-color:#38BDF8; }",
      ".jft65-chain-preview { background:#09172B; border:1.4px solid #1E40AF; border-radius:12px; padding:10px 12px; }",
      ".jft65-chain-chips { display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin-top:6px; }",
      ".jft65-chip { background:#173357; color:#F8FAFC; border:1px solid #38BDF8; border-radius:8px; padding:4px 9px; font-size:11.8px; font-weight:800; }",
      ".jft65-chip.tr { background:#7C2D12; border-color:#F97316; color:#FFEDD5; }",
      ".jft65-chip.target { background:#065F46; border-color:#34D399; color:#ECFDF5; }",
      ".jft65-chip-amp { font-size:10.8px; font-weight:800; color:#FDBA74; background:rgba(243,112,33,0.16); border:1px solid rgba(243,112,33,0.4); padding:2px 7px; border-radius:999px; }",
      ".jft65-ftr { padding:12px 16px; background:#0A192F; border-top:1px solid rgba(96,165,250,0.22); display:flex; flex-wrap:wrap; gap:8px; }",
      ".jft65-btn { border:none; border-radius:11px; padding:10px 14px; font-size:13px; font-weight:800; cursor:pointer; font-family:inherit; transition:opacity 0.15s; }",
      ".jft65-btn:disabled { opacity:0.55; cursor:wait; }",
      ".jft65-btn-primary { flex:2 1 190px; background:linear-gradient(135deg,#059669 0%,#047857 100%); color:#FFFFFF; }",
      ".jft65-btn-steps { flex:1 1 170px; background:#2563EB; color:#FFFFFF; }",
      ".jft65-btn-cancel { flex:0 1 auto; background:transparent; color:#CBD5E1; border:1px solid #475569; }",
      "/* Card 2 Live Tree Banner */",
      ".jft65-card2-box { background:linear-gradient(135deg,#0D2342 0%,#15335E 100%); color:#F8FAFC; border:1.5px solid #2563EB; border-radius:14px; padding:13px 14px; margin-bottom:12px; box-shadow:0 8px 20px rgba(13,35,66,0.18); }",
      ".jft65-card2-hdr { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:9px; }",
      ".jft65-card2-title { font-size:13.8px; font-weight:800; color:#7DD3FC; }",
      ".jft65-card2-actions { display:flex; flex-wrap:wrap; gap:7px; margin-top:10px; }",
      ".jft65-cbtn { border:none; border-radius:9px; padding:7px 11px; font-size:12px; font-weight:800; cursor:pointer; font-family:inherit; }",
      ".jft65-cbtn-tree { background:#F37021; color:#FFFFFF; }",
      ".jft65-cbtn-edit { background:rgba(56,189,248,0.18); color:#E0F2FE; border:1px solid rgba(56,189,248,0.45); }",
      ".jft65-paths-strip { display:flex; flex-direction:column; gap:7px; margin-top:10px; padding-top:10px; border-top:1px solid rgba(148,163,184,0.22); }",
      ".jft65-pitem { background:rgba(9,21,38,0.62); border:1px solid rgba(96,165,250,0.28); border-radius:10px; padding:8px 10px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }",
      ".jft65-pitem.is-main { border-color:#34D399; background:rgba(6,78,59,0.32); }",
      "@keyframes jft65PulseGlow { 0% { filter:drop-shadow(0 0 0px #F37021); } 50% { filter:drop-shadow(0 0 13px #38BDF8); } 100% { filter:drop-shadow(0 0 0px #F37021); } }",
      ".jft65-sld-highlight { animation: jft65PulseGlow 1.1s ease-in-out 4; outline: 2.5px solid #38BDF8; outline-offset: 3px; border-radius: 8px; }"
    ].join("\n");
    document.head.appendChild(st);
  }

  function typeTagLabel(node) {
    if (node.node_kind === "custom_box") return L("customBoxTag");
    var map = {
      main: L("panelTagMain"),
      sub: L("panelTagSub"),
      distribution: L("panelTagDist"),
      generator: L("panelTagGen"),
      ups: L("panelTagUps")
    };
    return map[node.panel_type] || L("panelTagDist");
  }

  function computeAutoPathName(role, trNum, parentCode, parentObj) {
    var prefix = role === "main" ? "مسار رئيسي" : "مسار احتياطي";
    if (getLang() === "en") prefix = role === "main" ? "Primary Feeder" : "Backup Feeder";
    if (getLang() === "tr") prefix = role === "main" ? "Ana Hat" : "Yedek Hat";
    if (!parentCode || parentCode === "TR") {
      return prefix + ": TR " + trNum + (getLang() === "ar" ? " (مباشر من البسبار)" : " (Direct Busbar)");
    }
    var disp = (parentObj && parentObj.display_code) || parentCode;
    return prefix + ": TR " + trNum + " ⬅ " + disp;
  }

  // =========================================================================
  // Highlight Entire Feeder Chain Inside Transformer SLD Modal (#modal-tr-room)
  // =========================================================================
  window.jadeShowPanelFeederChainInSld = function (trNum, chainCodes, focusCode) {
    var tn = parseInt(trNum, 10) || 1;
    if (typeof window.openTransformerRoomModal === "function") {
      window.openTransformerRoomModal(tn);
    }
    var codesSet = {};
    (chainCodes || []).forEach(function (c) {
      if (c && String(c).indexOf("TR") !== 0) codesSet[String(c).trim().toLowerCase()] = true;
    });
    if (focusCode) codesSet[String(focusCode).trim().toLowerCase()] = true;

    var attempts = 0;
    var timer = setInterval(function () {
      attempts += 1;
      var vp = document.getElementById("jade-sld-viewport-v39");
      var svg = vp ? vp.querySelector("svg") : null;
      if (!svg) {
        if (attempts > 24) clearInterval(timer);
        return;
      }
      clearInterval(timer);

      var focusTargetEl = null;
      var tagged = svg.querySelectorAll("[data-panel-code], [data-node-code], [data-box-id], g");
      for (var i = 0; i < tagged.length; i++) {
        var el = tagged[i];
        var attrCode = (
          el.getAttribute("data-panel-code") ||
          el.getAttribute("data-node-code") ||
          el.getAttribute("data-box-id") ||
          ""
        ).trim().toLowerCase();

        var matched = false;
        if (attrCode && codesSet[attrCode]) {
          matched = true;
          if (focusCode && attrCode === String(focusCode).trim().toLowerCase()) {
            focusTargetEl = el;
          }
        }
        if (matched) {
          el.classList.add("jft65-sld-highlight");
          (function (elem) {
            setTimeout(function () { elem.classList.remove("jft65-sld-highlight"); }, 4600);
          })(el);
        }
      }

      // Fallback text match inside SVG if data-panel-code wasn't on outer <g>
      if (!focusTargetEl && focusCode) {
        var texts = svg.querySelectorAll("text");
        var fcLow = String(focusCode).trim().toLowerCase();
        for (var t = 0; t < texts.length; t++) {
          var tx = (texts[t].textContent || "").trim().toLowerCase();
          if (tx === fcLow || tx.indexOf(fcLow) !== -1) {
            focusTargetEl = texts[t].closest("g") || texts[t];
            focusTargetEl.classList.add("jft65-sld-highlight");
            break;
          }
        }
      }

      if (focusTargetEl && vp) {
        try {
          focusTargetEl.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
        } catch (_e) {}
      }
    }, 90);
  };

  // =========================================================================
  // Refresh Active Panel Data & Card 2 After Saving/Activating Feeder Path
  // =========================================================================
  async function refreshActivePanelAndCard2(panelCode) {
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.refreshOperationalData === "function") {
        await window.__JADE_BRIDGE__.refreshOperationalData();
      }
    } catch (_e) {}

    try {
      var res = await fetch("/api/panels/" + encodeURIComponent(panelCode), {
        headers: getAuthHeaders(false)
      });
      if (res.ok) {
        var data = await res.json();
        var freshPanel = (data && (data.panel || (data.panel_code ? data : null))) || null;
        if (freshPanel) {
          var bst = getBridgeStateV66();
          if (bst) {
            bst.activePanel = freshPanel;
            if (Array.isArray(bst.panels)) {
              var pi = bst.panels.findIndex(function (x) { return x && x.panel_code === freshPanel.panel_code; });
              if (pi >= 0) bst.panels[pi] = freshPanel;
            }
          }
          window.__JADE_ACTIVE_PANEL__ = freshPanel;
          if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.populatePanel === "function") {
            window.__JADE_BRIDGE__.populatePanel(freshPanel);
          }
        }
      }
    } catch (_e) {}

    if (typeof window.__JW_REFRESH_4CARDS__ === "function") {
      try { window.__JW_REFRESH_4CARDS__(); } catch (_e) {}
    }
    setTimeout(enhanceCard2WithLiveTreeBanner, 60);
  }

  // =========================================================================
  // Interactive Smart Feeder Path Chooser Modal
  // =========================================================================
  window.jadeOpenSmartFeederPathPicker = async function (opts) {
    opts = opts || {};
    injectStyles();

    var mode = opts.mode || "quick_card2"; // "quick_card2" | "wizard" | "relink_card2"
    var wizBridge = window.__JADE_WIZ_BRIDGE__ || null;
    var wizObj = (wizBridge && typeof wizBridge.getWiz === "function") ? wizBridge.getWiz() : null;

    var activePanel = getActivePanelObj();
    var panelCode = "";
    var panelName = "";
    var initialTr = 1;
    var initialAmp = "";

    if (mode === "wizard" && wizObj) {
      var codeInp = document.getElementById("jw-code");
      var nameInp = document.getElementById("jw-name");
      var trInp = document.getElementById("jw-tr");
      var ampInp = document.getElementById("jw-amp");
      panelCode = (codeInp && codeInp.value.trim()) || (wizObj.editCode || "");
      panelName = (nameInp && nameInp.value.trim()) || panelCode || "اللوحة الجديدة";
      initialTr = parseInt((trInp && trInp.value) || (activePanel && activePanel.transformer_number) || "1", 10) || 1;
      initialAmp = (ampInp && ampInp.value.trim()) || (activePanel && (activePanel.feeder_breaker_info || activePanel.rated_current_a)) || "";
    } else if (activePanel) {
      panelCode = activePanel.panel_code;
      panelName = activePanel.name || panelCode;
      initialTr = parseInt(activePanel.transformer_number || "1", 10) || 1;
      initialAmp = activePanel.feeder_breaker_info || activePanel.rated_current_a || activePanel.main_breaker_rating || "";
      if (initialAmp === "قياسي") initialAmp = "";
    }

    var existingOverlay = document.getElementById("jade-feeder-tree-picker-v65");
    if (existingOverlay) existingOverlay.remove();

    var lg = getLang();
    var ov = document.createElement("div");
    ov.id = "jade-feeder-tree-picker-v65";
    ov.innerHTML =
      '<div class="jft65-dialog" dir="' + I18N_V65[lg].dir + '">' +
      '  <div class="jft65-hdr">' +
      '    <div>' +
      '      <h3>' + esc(L("modalTitle")) + '</h3>' +
      '      <p>' + esc(panelName ? (panelName + (panelCode ? " (" + panelCode + ")" : "")) : L("modalSub")) + '</p>' +
      '    </div>' +
      '    <button type="button" class="jft65-close-x" id="jft65-x" data-cancel="1">&times;</button>' +
      '  </div>' +
      '  <div class="jft65-body" id="jft65-body">' +
      '    <div style="text-align:center;padding:28px 10px;color:#93C5FD;font-weight:700;">' + esc(L("loadingTree")) + '</div>' +
      '  </div>' +
      '  <div class="jft65-ftr" id="jft65-ftr">' +
      '    <button type="button" class="jft65-btn jft65-btn-cancel" id="jft65-cancel" data-cancel="1">' + esc(L("cancelBtn")) + '</button>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(ov);

    function closePicker() {
      if (ov && ov.parentNode) ov.remove();
    }
    ov.querySelector("#jft65-x").onclick = closePicker;
    ov.querySelector("#jft65-cancel").onclick = closePicker;

    // Fetch live Transformer SLD Tree options from backend
    var apiData = null;
    try {
      var q = "/api/transformers/" + encodeURIComponent(initialTr || 1) + "/diagram/feeder-options?tr_num=" + encodeURIComponent(initialTr || 1) +
        (panelCode ? ("&panel_code=" + encodeURIComponent(panelCode)) : "");
      var r = await fetch(q, { headers: getAuthHeaders(false) });
      apiData = await r.json();
    } catch (_e) {
      apiData = null;
    }

    if (!apiData || !apiData.ok) {
      ov.querySelector("#jft65-body").innerHTML =
        '<div style="color:#FCA5A5;padding:16px;font-weight:700;">تعذر قراءة مخطط مسار المحول حالياً، تأكد من اتصال السيرفر.</div>';
      return;
    }

    var authTrs = apiData.authorized_transformers || [1, 2, 3, 4, 5, 6];
    var trees = apiData.trees || {};
    var existingPaths = (mode === "wizard" && wizObj && Array.isArray(wizObj.paths))
      ? wizObj.paths
      : (apiData.paths || []);

    var editPathIdx = typeof opts.pathIdx === "number" ? opts.pathIdx : null;
    var editingPathObj = (editPathIdx !== null && existingPaths[editPathIdx]) ? existingPaths[editPathIdx] : null;
    var prevTl = (editingPathObj && editingPathObj.tree_link) || null;

    var defaultRole = editingPathObj
      ? (editingPathObj.role || "main")
      : (opts.forceMain || existingPaths.length === 0 ? "main" : "main");
    if (!opts.forceMain && !editingPathObj && existingPaths.some(function (x) { return x && x.role === "main"; })) {
      // Still let user choose main or backup clearly; default to backup if a main path already exists unless relinking!
      defaultRole = mode === "relink_card2" ? "main" : "backup";
    }

    var selTr = (prevTl && prevTl.tr_num) || apiData.default_tr || authTrs[0] || 1;
    if (authTrs.indexOf(selTr) === -1) selTr = authTrs[0] || 1;

    var curTreeForDefault = trees[String(selTr)] || { options: [] };
    var selParent = (prevTl && prevTl.parent_code) ||
      (apiData.panel && Number(apiData.panel.transformer_number) === Number(selTr) && apiData.panel.target_parent_code) ||
      "TR";

    var pickerState = {
      role: defaultRole,
      trNum: selTr,
      parentCode: selParent,
      amp: (prevTl && prevTl.branch_amp) || (apiData.panel && apiData.panel.target_amp) || initialAmp || "",
      name: (editingPathObj && editingPathObj.name) || "",
      nameTouched: Boolean(editingPathObj && editingPathObj.name),
      note: (editingPathObj && editingPathObj.note) || "",
      autoSteps: true,
      search: ""
    };

    function findSelectedParentObj() {
      var trTree = trees[String(pickerState.trNum)] || { options: [] };
      if (pickerState.parentCode === "TR") return null;
      var list = trTree.options || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].code === pickerState.parentCode && !list[i].disabled_cycle) {
          return list[i];
        }
      }
      return null;
    }

    function syncAutoNameIfUntouched() {
      if (pickerState.nameTouched) return;
      var pObj = findSelectedParentObj();
      pickerState.name = computeAutoPathName(pickerState.role, pickerState.trNum, pObj ? pObj.code : "TR", pObj);
      var nmInp = ov.querySelector("#jft65-inp-name");
      if (nmInp) nmInp.value = pickerState.name;
    }

    function buildSelectedChainPreview() {
      var trTree = trees[String(pickerState.trNum)] || { busbar_label: "", options: [] };
      var pObj = findSelectedParentObj();
      var baseChain = pObj
        ? pObj.chain
        : [{ kind: "tr", display_code: "TR " + pickerState.trNum, name: "البسبار الرئيسي" }];

      var html = [];
      for (var i = 0; i < baseChain.length; i++) {
        var item = baseChain[i];
        if (item.amp) {
          html.push('<span class="jft65-chip-amp" dir="ltr">' + esc(item.amp) + '</span><span>➔</span>');
        }
        var cls = item.kind === "tr" ? "jft65-chip tr" : "jft65-chip";
        html.push('<span class="' + cls + '">' + esc(item.display_code + (item.kind !== "tr" && item.name ? " • " + item.name : "")) + '</span>');
        html.push('<span>➔</span>');
      }
      if (pickerState.amp) {
        html.push('<span class="jft65-chip-amp" dir="ltr">' + esc(pickerState.amp) + '</span><span>➔</span>');
      }
      html.push('<span class="jft65-chip target">🎯 ' + esc(panelCode || panelName || "اللوحة") + '</span>');
      return html.join("");
    }

    function renderTreeNodesHtml() {
      var trTree = trees[String(pickerState.trNum)] || { busbar_label: "", options: [] };
      var q = (pickerState.search || "").trim().toLowerCase();
      var parts = [];

      var rootSel = pickerState.parentCode === "TR" ? " selected" : "";
      var busSub = trTree.busbar_label ? trTree.busbar_label.replace(/\n/g, " | ") : L("directRootSub");
      parts.push(
        '<div class="jft65-node-opt' + rootSel + '" data-parent-code="TR">' +
        '  <div class="jft65-node-top">' +
        '    <span class="jft65-node-title">' + esc(L("directRootTitle") + " (TR " + pickerState.trNum + ")") + '</span>' +
        '    <span class="jft65-badge">TR ' + pickerState.trNum + '</span>' +
        '  </div>' +
        '  <div class="jft65-node-chain">' + esc(busSub) + '</div>' +
        '</div>'
      );

      var optsList = trTree.options || [];
      for (var i = 0; i < optsList.length; i++) {
        var nd = optsList[i];
        if (q) {
          var hay = (nd.code + " " + nd.display_code + " " + nd.name + " " + nd.chain_text).toLowerCase();
          if (hay.indexOf(q) === -1) continue;
        }
        var isSel = (!nd.disabled_cycle && pickerState.parentCode === nd.code) ? " selected" : "";
        var isDis = nd.disabled_cycle ? " disabled" : "";
        var indentPx = Math.min((nd.depth - 1) * 14, 56);
        var marginProp = I18N_V65[lg].dir === "rtl" ? "margin-right" : "margin-left";

        var statusNote = "";
        if (nd.is_self) {
          statusNote = '<div style="font-size:11px;color:#FCD34D;margin-top:4px;font-weight:700;">' + esc(L("selfBadge")) + '</div>';
        } else if (nd.disabled_cycle) {
          statusNote = '<div style="font-size:11px;color:#FCA5A5;margin-top:4px;font-weight:700;">' + esc(L("cycleBlockedBadge")) + '</div>';
        }

        parts.push(
          '<div class="jft65-node-opt' + isSel + isDis + '" style="' + marginProp + ':' + indentPx + 'px;" data-parent-code="' + esc(nd.code) + '" data-disabled="' + (nd.disabled_cycle ? "1" : "0") + '">' +
          '  <div class="jft65-node-top">' +
          '    <span class="jft65-node-title">' + esc(L("branchFromPrefix") + nd.display_code + " — " + nd.name) + '</span>' +
          '    <div style="display:flex;gap:5px;align-items:center;">' +
          (nd.amp ? '<span class="jft65-badge jft65-badge-amp" dir="ltr">' + esc(nd.amp) + '</span>' : '') +
          '      <span class="jft65-badge">' + esc(typeTagLabel(nd)) + '</span>' +
          '    </div>' +
          '  </div>' +
          '  <div class="jft65-node-chain">' + esc(nd.chain_text) + '</div>' +
          statusNote +
          '</div>'
        );
      }
      return parts.join("");
    }

    function renderPickerBody() {
      if (!findSelectedParentObj() && pickerState.parentCode !== "TR") {
        pickerState.parentCode = "TR";
      }
      syncAutoNameIfUntouched();

      var bodyEl = ov.querySelector("#jft65-body");
      var trPillsHtml = authTrs.map(function (tn) {
        var tInfo = trees[String(tn)] || { panels_count: 0 };
        var act = Number(tn) === Number(pickerState.trNum) ? " active" : "";
        return '<button type="button" class="jft65-tr-pill' + act + '" data-tr="' + tn + '">TR ' + tn + ' (' + (tInfo.panels_count || 0) + ')</button>';
      }).join("");

      bodyEl.innerHTML =
        '<div>' +
        '  <span class="jft65-lbl">' + esc(L("roleLabel")) + '</span>' +
        '  <div class="jft65-role-grid">' +
        '    <div class="jft65-role-card' + (pickerState.role === "main" ? " active" : "") + '" data-role="main">' +
        '      <strong>' + esc(L("roleMainTitle")) + '</strong>' +
        '      <span>' + esc(L("roleMainSub")) + '</span>' +
        '    </div>' +
        '    <div class="jft65-role-card' + (pickerState.role === "backup" ? " active" : "") + '" data-role="backup">' +
        '      <strong>' + esc(L("roleBackupTitle")) + '</strong>' +
        '      <span>' + esc(L("roleBackupSub")) + '</span>' +
        '    </div>' +
        '  </div>' +
        '</div>' +

        '<div>' +
        '  <span class="jft65-lbl">' + esc(L("trLabel")) + '</span>' +
        '  <div class="jft65-tr-pills" id="jft65-tr-bar">' + trPillsHtml + '</div>' +
        '</div>' +

        '<div>' +
        '  <span class="jft65-lbl">' + esc(L("parentLabel")) + '</span>' +
        '  <input type="text" class="jft65-inp" id="jft65-search" style="margin-bottom:8px;" placeholder="' + esc(L("searchPlaceholder")) + '" value="' + esc(pickerState.search) + '">' +
        '  <div class="jft65-tree-list" id="jft65-tree-list">' + renderTreeNodesHtml() + '</div>' +
        '</div>' +

        '<div class="jft65-chain-preview">' +
        '  <span style="font-size:11.6px;font-weight:800;color:#7DD3FC;">' + esc(L("previewChainLbl")) + '</span>' +
        '  <div class="jft65-chain-chips" id="jft65-chain-preview">' + buildSelectedChainPreview() + '</div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '  <div>' +
        '    <label class="jft65-lbl" for="jft65-inp-amp">' + esc(L("ampLabel")) + '</label>' +
        '    <input type="text" id="jft65-inp-amp" class="jft65-inp" dir="ltr" placeholder="' + esc(L("ampPlaceholder")) + '" value="' + esc(pickerState.amp) + '">' +
        '  </div>' +
        '  <div>' +
        '    <label class="jft65-lbl" for="jft65-inp-name">' + esc(L("nameLabel")) + '</label>' +
        '    <input type="text" id="jft65-inp-name" class="jft65-inp" value="' + esc(pickerState.name) + '">' +
        '  </div>' +
        '</div>' +

        '<div>' +
        '  <label class="jft65-lbl" for="jft65-inp-note">' + esc(L("noteLabel")) + '</label>' +
        '  <input type="text" id="jft65-inp-note" class="jft65-inp" placeholder="' + esc(L("notePlaceholder")) + '" value="' + esc(pickerState.note) + '">' +
        '</div>' +

        '<label style="display:flex;align-items:center;gap:8px;font-size:12.4px;color:#E2E8F0;cursor:pointer;">' +
        '  <input type="checkbox" id="jft65-chk-steps" ' + (pickerState.autoSteps ? "checked" : "") + ' style="width:16px;height:16px;">' +
        '  <span>' + esc(L("autoStepsChk")) + '</span>' +
        '</label>' +
        '<div id="jft65-err" style="display:none;color:#FCA5A5;font-size:12.2px;font-weight:700;"></div>';

      var ftrEl = ov.querySelector("#jft65-ftr");
      if (mode === "wizard" || !panelCode) {
        ftrEl.innerHTML =
          '<button type="button" class="jft65-btn jft65-btn-primary" id="jft65-btn-wiz-apply">' + esc(L("applyWizardBtn")) + '</button>' +
          '<button type="button" class="jft65-btn jft65-btn-cancel" id="jft65-cancel" data-cancel="1">' + esc(L("cancelBtn")) + '</button>';
      } else {
        ftrEl.innerHTML =
          '<button type="button" class="jft65-btn jft65-btn-primary" id="jft65-btn-save-now">' + esc(L("saveInstantBtn")) + '</button>' +
          (mode === "relink_card2"
            ? ''
            : '<button type="button" class="jft65-btn jft65-btn-steps" id="jft65-btn-go-steps">' + esc(L("continueStepsBtn")) + '</button>') +
          '<button type="button" class="jft65-btn jft65-btn-cancel" id="jft65-cancel" data-cancel="1">' + esc(L("cancelBtn")) + '</button>';
      }

      ov.querySelector("#jft65-cancel").onclick = closePicker;
      bindBodyEvents();
    }

    function bindNodeClicks() {
      var nodeEls = ov.querySelectorAll("#jft65-tree-list .jft65-node-opt");
      for (var i = 0; i < nodeEls.length; i++) {
        nodeEls[i].onclick = function () {
          if (this.getAttribute("data-disabled") === "1") return;
          pickerState.parentCode = this.getAttribute("data-parent-code") || "TR";
          var all = ov.querySelectorAll("#jft65-tree-list .jft65-node-opt");
          for (var k = 0; k < all.length; k++) all[k].classList.remove("selected");
          this.classList.add("selected");
          syncAutoNameIfUntouched();
          var prev = ov.querySelector("#jft65-chain-preview");
          if (prev) prev.innerHTML = buildSelectedChainPreview();
        };
      }
    }

    function bindBodyEvents() {
      var roleCards = ov.querySelectorAll(".jft65-role-card");
      for (var r = 0; r < roleCards.length; r++) {
        roleCards[r].onclick = function () {
          pickerState.role = this.getAttribute("data-role") || "main";
          renderPickerBody();
        };
      }

      var trBtns = ov.querySelectorAll("#jft65-tr-bar .jft65-tr-pill");
      for (var t = 0; t < trBtns.length; t++) {
        trBtns[t].onclick = function () {
          var nextTr = parseInt(this.getAttribute("data-tr") || "1", 10);
          if (nextTr !== pickerState.trNum) {
            pickerState.trNum = nextTr;
            pickerState.parentCode = "TR";
            renderPickerBody();
          }
        };
      }

      var searchInp = ov.querySelector("#jft65-search");
      if (searchInp) {
        searchInp.oninput = function () {
          pickerState.search = this.value || "";
          var listBox = ov.querySelector("#jft65-tree-list");
          if (listBox) {
            listBox.innerHTML = renderTreeNodesHtml();
            bindNodeClicks();
          }
        };
      }

      bindNodeClicks();

      var ampInp = ov.querySelector("#jft65-inp-amp");
      if (ampInp) {
        ampInp.oninput = function () {
          pickerState.amp = this.value.trim();
          var prev = ov.querySelector("#jft65-chain-preview");
          if (prev) prev.innerHTML = buildSelectedChainPreview();
        };
      }

      var nameInp = ov.querySelector("#jft65-inp-name");
      if (nameInp) {
        nameInp.oninput = function () {
          pickerState.name = this.value;
          pickerState.nameTouched = true;
        };
      }

      var noteInp = ov.querySelector("#jft65-inp-note");
      if (noteInp) {
        noteInp.oninput = function () {
          pickerState.note = this.value;
        };
      }

      var chkSteps = ov.querySelector("#jft65-chk-steps");
      if (chkSteps) {
        chkSteps.onchange = function () {
          pickerState.autoSteps = !!this.checked;
        };
      }

      var btnSaveNow = ov.querySelector("#jft65-btn-save-now");
      if (btnSaveNow) {
        btnSaveNow.onclick = function () { submitDirectToBackend(false); };
      }

      var btnGoSteps = ov.querySelector("#jft65-btn-go-steps");
      if (btnGoSteps) {
        btnGoSteps.onclick = function () { submitDirectToBackend(true); };
      }

      var btnWizApply = ov.querySelector("#jft65-btn-wiz-apply");
      if (btnWizApply) {
        btnWizApply.onclick = function () { applySelectionInsideWizard(); };
      }
    }

    function buildClientTreeSteps() {
      var pObj = findSelectedParentObj();
      var baseChain = pObj
        ? pObj.chain
        : [{ kind: "tr", code: "TR " + pickerState.trNum, display_code: "TR " + pickerState.trNum, name: "البسبار الرئيسي لمحول " + pickerState.trNum }];
      var steps = [];
      // 1. Start at Load Panel (من الحمل)
      steps.push({
        element_type: "panel",
        title: panelName || panelCode || "لوحة الحمل المستهدفة",
        code: panelCode || "",
        description: "لوحة الحمل (بداية تتبع المسار رجوعاً نحو المحول)",
        photos: []
      });
      // 2. Direct feeding breaker (إن وُجد)
      if (pickerState.amp) {
        steps.push({
          element_type: "breaker",
          title: "القاطع المغذي للوحة الحمل (" + pickerState.amp + ")",
          code: pickerState.amp,
          description: "القاطع المغذي المباشر للوحة " + (panelName || panelCode || "الحمل"),
          photos: []
        });
      }
      // 3. Walk backwards from immediate parent panel all the way to the Transformer (حتى المحول)
      for (var i = baseChain.length - 1; i >= 0; i--) {
        var c = baseChain[i];
        steps.push({
          element_type: c.kind === "tr" ? "transformer" : (c.kind === "panel" ? "panel" : "breaker"),
          title: c.name || c.display_code,
          code: c.display_code || c.code,
          description: c.kind === "tr"
            ? "البسبار الرئيسي للمحول (مصدر التغذية الرئيسي)"
            : (c.amp ? ("قاطع التغذية: " + c.amp) : "لوحة مغذية في المسار نحو المحول"),
          photos: []
        });
      }
      return steps;
    }

    function applySelectionInsideWizard() {
      var wb = window.__JADE_WIZ_BRIDGE__;
      var w = wb && typeof wb.getWiz === "function" ? wb.getWiz() : null;
      if (!w) {
        closePicker();
        return;
      }
      var pObj = findSelectedParentObj();
      var baseChain = pObj
        ? pObj.chain
        : [{ kind: "tr", code: "TR " + pickerState.trNum, display_code: "TR " + pickerState.trNum, name: "البسبار الرئيسي لمحول " + pickerState.trNum }];
      var fullChain = baseChain.concat([{
        kind: "panel",
        code: panelCode || "NEW",
        display_code: panelCode || panelName || "NEW",
        name: panelName || "اللوحة",
        amp: pickerState.amp
      }]);

      var treeLink = {
        linked: true,
        tr_num: pickerState.trNum,
        parent_code: pObj ? pObj.code : "TR",
        parent_display: pObj ? (pObj.display_code + " (" + pObj.name + ")") : ("TR " + pickerState.trNum),
        branch_amp: pickerState.amp,
        chain: fullChain,
        chain_text: fullChain.map(function (x) { return x.display_code; }).join(" ⬅ ")
      };

      if (pickerState.role === "main") {
        for (var i = 0; i < w.paths.length; i++) {
          if (w.paths[i] && w.paths[i].role === "main" && i !== editPathIdx) {
            w.paths[i].role = "backup";
          }
        }
        var trSel = document.getElementById("jw-tr");
        if (trSel) trSel.value = String(pickerState.trNum);
        var fedSel = document.getElementById("jw-fed-from");
        if (fedSel) fedSel.value = (pObj && pObj.node_kind === "panel") ? pObj.code : "";
      }

      if (editPathIdx !== null && w.paths[editPathIdx]) {
        w.paths[editPathIdx].name = pickerState.name || computeAutoPathName(pickerState.role, pickerState.trNum, treeLink.parent_code, pObj);
        w.paths[editPathIdx].role = pickerState.role;
        w.paths[editPathIdx].note = pickerState.note;
        w.paths[editPathIdx].tree_link = treeLink;
        if (pickerState.autoSteps && (!w.paths[editPathIdx].steps || !w.paths[editPathIdx].steps.length)) {
          w.paths[editPathIdx].steps = buildClientTreeSteps();
        }
        w.activePathIdx = editPathIdx;
      } else {
        w.paths.push({
          name: pickerState.name || computeAutoPathName(pickerState.role, pickerState.trNum, treeLink.parent_code, pObj),
          role: pickerState.role,
          note: pickerState.note,
          tree_link: treeLink,
          steps: pickerState.autoSteps ? buildClientTreeSteps() : []
        });
        w.activePathIdx = w.paths.length - 1;
      }

      closePicker();
      if (typeof wb.goToScreen === "function") wb.goToScreen(4);
      if (typeof wb.renderActivePathSteps === "function") wb.renderActivePathSteps();
    }

    async function submitDirectToBackend(openStepsEditorAfter) {
      var errEl = ov.querySelector("#jft65-err");
      var btns = ov.querySelectorAll(".jft65-ftr button");
      for (var b = 0; b < btns.length; b++) btns[b].disabled = true;
      var btnSave = ov.querySelector("#jft65-btn-save-now");
      var origTxt = btnSave ? btnSave.textContent : "";
      if (btnSave) btnSave.textContent = L("savingTxt");

      try {
        var pObj = findSelectedParentObj();
        var res = await fetch("/api/transformers/" + encodeURIComponent(pickerState.trNum || 1) + "/diagram/save-panel-path", {
          method: "POST",
          headers: getAuthHeaders(true),
          body: JSON.stringify({
            panel_code: panelCode,
            path_idx: editPathIdx,
            path_role: pickerState.role,
            path_name: pickerState.name,
            path_note: pickerState.note,
            tr_num: pickerState.trNum,
            parent_code: pObj ? pObj.code : "TR",
            branch_amp: pickerState.amp,
            auto_generate_steps: pickerState.autoSteps
          })
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.ok) {
          throw new Error(data.error || ("HTTP " + res.status));
        }

        await refreshActivePanelAndCard2(panelCode);
        closePicker();

        if (typeof window.showToast === "function") {
          window.showToast(L("savedToast"));
        }

        if (openStepsEditorAfter && typeof origFeederEditorOnly === "function") {
          origFeederEditorOnly(false);
          var wb = window.__JADE_WIZ_BRIDGE__;
          if (wb && typeof wb.getWiz === "function" && typeof data.active_path_idx === "number") {
            var w = wb.getWiz();
            if (w && Array.isArray(w.paths) && w.paths[data.active_path_idx]) {
              w.activePathIdx = data.active_path_idx;
              if (typeof wb.goToScreen === "function") wb.goToScreen(4);
            }
          }
        }
      } catch (err) {
        if (errEl) {
          errEl.style.display = "block";
          errEl.textContent = "تعذر حفظ المسار: " + (err.message || String(err));
        }
        for (var k = 0; k < btns.length; k++) btns[k].disabled = false;
        if (btnSave) btnSave.textContent = origTxt;
      }
    }

    renderPickerBody();
  };

  window.jadeActivateSavedFeederPathV65 = async function (panelCode, pathIdx) {
    if (!panelCode) return;
    try {
      var res = await fetch("/api/transformers/1/diagram/activate-panel-path", {
        method: "POST",
        headers: getAuthHeaders(true),
        body: JSON.stringify({ panel_code: panelCode, path_idx: pathIdx })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.ok) {
        if (typeof window.showToast === "function") window.showToast("تعذر التفعيل: " + (data.error || res.status));
        return;
      }
      await refreshActivePanelAndCard2(panelCode);
      if (typeof window.showToast === "function") window.showToast(L("activatedToast"));
    } catch (_e) {}
  };

  // =========================================================================
  // Card 2 Live Transformer Tree Banner & Multi-Path Switcher
  // =========================================================================
  var card2FetchTicket = 0;

  async function enhanceCard2WithLiveTreeBanner() {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.isVisitor === "function" && window.JADE_RBAC.isVisitor()) return;
    var wrap2 = document.querySelector("#hub-sec-feeding .jc-card2-wrap") ||
                document.querySelector("#panel-section-wrapper .jc-card2-wrap") ||
                document.querySelector(".jc-card2-wrap");
    if (!wrap2) return;

    var p = getActivePanelObj();
    if (!p || !p.panel_code) return;

    injectStyles();

    var mount = wrap2.querySelector("#jade-card2-tree-banner-v65");
    if (!mount) {
      mount = document.createElement("div");
      mount.id = "jade-card2-tree-banner-v65";
      mount.className = "jft65-card2-box";
      var toolbar = wrap2.querySelector(".jc-toolbar");
      if (toolbar && toolbar.nextSibling) {
        wrap2.insertBefore(mount, toolbar.nextSibling);
      } else {
        wrap2.insertBefore(mount, wrap2.firstChild);
      }
    }

    var ticket = ++card2FetchTicket;
    var pCode = p.panel_code;
    try {
      var r = await fetch("/api/transformers/" + encodeURIComponent(p.transformer_number || 1) + "/diagram/feeder-options?panel_code=" + encodeURIComponent(pCode), {
        headers: getAuthHeaders(false)
      });
      var d = await r.json();
      if (ticket !== card2FetchTicket || !d || !d.ok || !d.panel) return;

      var pInfo = d.panel;
      var trNum = pInfo.transformer_number || d.default_tr || 1;
      var chain = pInfo.live_chain || [];
      var paths = d.paths || [];
      var allowEdit = canEditPanels() && d.can_edit !== false;

      var chainCodes = [];
      var chipsHtml = [];
      for (var i = 0; i < chain.length; i++) {
        var c = chain[i];
        chainCodes.push(c.code);
        if (c.amp) {
          chipsHtml.push('<span class="jft65-chip-amp" dir="ltr">' + esc(c.amp) + '</span><span>⬅</span>');
        }
        var isTarget = c.code === pCode;
        var isTr = c.kind === "tr";
        var cls = isTr ? "jft65-chip tr" : (isTarget ? "jft65-chip target" : "jft65-chip");
        var clickAttr = (!isTr && !isTarget && c.kind === "panel")
          ? ' style="cursor:pointer;" onclick="jadeJumpToUpstreamCodeV65(\'' + esc(c.code) + '\')" title="فتح اللوحة المغذية"'
          : '';
        chipsHtml.push(
          '<span class="' + cls + '"' + clickAttr + '>' +
          (isTarget ? "🎯 " : (isTr ? "⚡ " : "🔌 ")) +
          esc(c.display_code + (!isTr && c.name ? " • " + c.name : "")) +
          '</span>'
        );
        if (i < chain.length - 1) chipsHtml.push('<span>⬅</span>');
      }

      var pathsStripHtml = "";
      if (paths.length > 0) {
        var rows = paths.map(function (pt, idx) {
          var isMain = pt.role === "main";
          var tl = pt.tree_link || null;
          var chainSummary = (tl && tl.chain_text)
            ? (tl.chain_text + (tl.branch_amp ? " [" + tl.branch_amp + "]" : ""))
            : (isMain ? ("TR " + trNum) : "");
          return (
            '<div class="jft65-pitem' + (isMain ? " is-main" : "") + '">' +
            '  <div>' +
            '    <div style="font-size:12.6px;font-weight:800;color:#FFFFFF;">' + esc(pt.name || ("المسار " + (idx + 1))) + '</div>' +
            (chainSummary ? '<div style="font-size:11.2px;color:#93C5FD;margin-top:2px;">' + esc(chainSummary) + '</div>' : '') +
            '  </div>' +
            '  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
            (isMain
              ? '<span class="jft65-badge" style="background:rgba(16,185,129,0.22);color:#6EE7B7;border-color:#10B981;">' + esc(L("activeInTreeBadge")) + '</span>'
              : (allowEdit && tl
                  ? '<button type="button" class="jft65-cbtn jft65-cbtn-tree" style="padding:5px 9px;font-size:11.2px;" onclick="jadeActivateSavedFeederPathV65(\'' + esc(pCode) + '\',' + idx + ')">' + esc(L("activateInTreeBtn")) + '</button>'
                  : '<span class="jft65-badge">' + esc(L("backupPathBadge")) + '</span>')) +
            (allowEdit
              ? '<button type="button" class="jft65-cbtn jft65-cbtn-edit" style="padding:5px 8px;font-size:11.2px;" onclick="jadeOpenSmartFeederPathPicker({mode:\'quick_card2\',pathIdx:' + idx + '})">&#9998;</button>'
              : '') +
            '  </div>' +
            '</div>'
          );
        }).join("");
        pathsStripHtml = '<div class="jft65-paths-strip">' + rows + '</div>';
      }

      var chainCodesJson = JSON.stringify(chainCodes).replace(/"/g, "&quot;");
      mount.style.display = "block";
      mount.innerHTML =
        '<div class="jft65-card2-hdr">' +
        '  <span class="jft65-card2-title">' + esc(L("cardBannerTitle")) + '</span>' +
        '  <span class="jft65-badge jft65-badge-amp" dir="ltr">TR ' + esc(trNum) + (pInfo.target_amp ? " • " + esc(pInfo.target_amp) : "") + '</span>' +
        '</div>' +
        '<div class="jft65-chain-chips">' + chipsHtml.join("") + '</div>' +
        '<div class="jft65-card2-actions">' +
        '  <button type="button" class="jft65-cbtn jft65-cbtn-tree" onclick="jadeShowPanelFeederChainInSld(' + trNum + ',' + chainCodesJson + ',\'' + esc(pCode) + '\')">' + esc(L("showInTreeBtn")) + '</button>' +
        (allowEdit
          ? '<button type="button" class="jft65-cbtn jft65-cbtn-edit" onclick="jadeOpenSmartFeederPathPicker({mode:\'relink_card2\',forceMain:true})">' + esc(L("changeTreeLinkBtn")) + '</button>' +
            '<button type="button" class="jft65-cbtn jft65-cbtn-edit" onclick="jadeOpenSmartFeederPathPicker({mode:\'quick_card2\'})">' + esc(L("addTreePathBtn")) + '</button>'
          : '') +
        '</div>' +
        pathsStripHtml;
    } catch (_e) {}
  }

  window.jadeRefreshCard2TreeBannerV65 = enhanceCard2WithLiveTreeBanner;

  window.jadeJumpToUpstreamCodeV65 = function (panelCode) {
    if (!panelCode) return;
    var bst = getBridgeStateV66();
    var panels = (bst && bst.panels) || [];
    var hit = null;
    for (var i = 0; i < panels.length; i++) {
      if (panels[i] && panels[i].panel_code === panelCode) {
        hit = panels[i];
        break;
      }
    }
    if (typeof window.openPanelDetail === "function") {
      window.openPanelDetail(hit ? hit.panel_code : panelCode);
    }
  };

  // =========================================================================
  // Hook Wizard & Card 2 Feeder Creation Entry Points
  // =========================================================================
  var origFeederEditorOnly = null;
  var origCreateNewPath = null;

  function installWizardFeederHooks() {
    if (typeof window.jwOpenFeederEditorOnly === "function" && !window.jwOpenFeederEditorOnly.__jadeTreeV65) {
      origFeederEditorOnly = window.jwOpenFeederEditorOnly;
      var wrappedFeederOnly = function (startNewPath) {
        if (!canEditPanels()) return;
        if (startNewPath) {
          // Intercept "+ إضافة مسار تغذية" in Card 2 -> show Smart Feeder Path Picker directly!
          window.jadeOpenSmartFeederPathPicker({ mode: "quick_card2" });
          return;
        }
        return origFeederEditorOnly.apply(this, arguments);
      };
      wrappedFeederOnly.__jadeTreeV65 = true;
      window.jwOpenFeederEditorOnly = wrappedFeederOnly;
    }

    if (typeof window.jwCreateNewPath === "function" && !window.jwCreateNewPath.__jadeTreeV65) {
      origCreateNewPath = window.jwCreateNewPath;
      var wrappedCreatePath = function () {
        if (!canEditPanels()) return;
        // Intercept "+ إضافة مسار جديد" inside Wizard Screen 3 -> show Smart Feeder Path Picker!
        window.jadeOpenSmartFeederPathPicker({ mode: "wizard" });
      };
      wrappedCreatePath.__jadeTreeV65 = true;
      window.jwCreateNewPath = wrappedCreatePath;
    }
  }

  var card2ObsTimer = null;
  function startObserver() {
    installWizardFeederHooks();
    if (!window.MutationObserver || !document.body) return;
    var lastWrapRef = null;
    var obs = new MutationObserver(function () {
      installWizardFeederHooks();
      var wrap2 = document.querySelector(".jc-card2-wrap");
      if (wrap2 && wrap2 !== lastWrapRef && wrap2.offsetParent !== null) {
        lastWrapRef = wrap2;
        if (card2ObsTimer) clearTimeout(card2ObsTimer);
        card2ObsTimer = setTimeout(enhanceCard2WithLiveTreeBanner, 40);
      } else if (!wrap2) {
        lastWrapRef = null;
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }
})();

