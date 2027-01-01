/* JADE_CAIRO_PANELS v136 — Transformer 2 Comb Busbar & Multi-Panel Distribution Block Creator */
(function () {
  "use strict";

  var css = [
    ".jt2-wrap{margin-top:10px;border:2px solid #F59E0B;border-radius:16px;background:linear-gradient(180deg,#FFFBEB 0%,#FFFFFF 100%);padding:12px;direction:rtl;font-family:system-ui,-apple-system,sans-serif;}",
    ".jt2-hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;padding-bottom:8px;border-bottom:1.5px solid #FDE68A;}",
    ".jt2-title{font-size:13.6px;font-weight:900;color:#92400E;}",
    ".jt2-box{background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:13px;padding:10px 11px;margin-bottom:9px;}",
    ".jt2-box.active{border-color:#0D6EFD;box-shadow:0 4px 14px rgba(13,110,253,.09);}",
    ".jt2-lbl{display:block;font-size:11.6px;font-weight:800;color:#0F294A;margin-bottom:4px;}",
    ".jt2-sel,.jt2-inp{width:100%;box-sizing:border-box;padding:9px 10px;border-radius:10px;border:1.5px solid #CBD5E1;background:#FFF;font-size:12.8px;color:#0F172A;margin-bottom:7px;}",
    ".jt2-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;}",
    ".jt2-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;}",
    ".jt2-tab{padding:8px;border-radius:10px;border:1.5px solid #CBD5E1;background:#F8FAFC;font-size:11.8px;font-weight:800;color:#334155;cursor:pointer;text-align:center;}",
    ".jt2-tab.on{border-color:#F59E0B;background:#FEF3C7;color:#92400E;}",
    ".jt2-btn{width:100%;padding:11px;border-radius:11px;border:none;background:#16A34A;color:#FFF;font-size:13.5px;font-weight:900;cursor:pointer;}",
    ".jt2-msg{padding:8px 10px;border-radius:10px;font-size:12px;font-weight:800;margin-bottom:8px;}",
    ".jt2-err{background:#FEF2F2;border:1px solid #FCA5A5;color:#991B1B;}",
    ".jt2-ok{background:#F0FDF4;border:1px solid #86EFAC;color:#166534;}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById("jt2-v136-style")) return;
    var s = document.createElement("style");
    s.id = "jt2-v136-style";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function getTok() {
    try {
      if (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.getState) {
        var s = window.__JADE_BRIDGE__.getState();
        if (s && s.token) return s.token;
      }
      return (window.state && window.state.token) || localStorage.getItem("jade_token") || localStorage.getItem("token") || "";
    } catch (_) { return ""; }
  }

  async function apiReq(url, method, body) {
    var h = { "Content-Type": "application/json" };
    var t = getTok();
    if (t) h["Authorization"] = "Bearer " + t;
    var r = await fetch(url, { method: method || "GET", headers: h, body: body ? JSON.stringify(body) : undefined });
    var d = null;
    try { d = await r.json(); } catch (_) {}
    return { ok: r.ok, status: r.status, data: d };
  }

  var st = {
    panels: [],
    busCode: "LV PANEL 6",
    tapMode: "existing", // "existing" | "new"
    existingTapCode: "",
    tapCode: "",
    tapRating: "3P / MCCB / 160A",
    tapLoc: "",
    panelKind: "sub", // "sub" | "other"
    customType: "",
    panelCode: "",
    panelName: "",
    panelAmp: "160A",
    busy: false,
    msg: "",
    msgKind: "ok"
  };

  async function loadPanels() {
    var r = await apiReq("/api/panels", "GET");
    var arr = (r.ok && r.data) ? (Array.isArray(r.data) ? r.data : (r.data.panels || r.data.items || [])) : [];
    st.panels = arr.filter(function (p) { return Number(p.transformer_number) === 2 && !(p.stage_photos && p.stage_photos.is_archived); });
  }

  function getTapBlocksForBus(busCode) {
    return st.panels.filter(function (p) {
      var isChild = String(p.fed_from_panel_code || "").toUpperCase() === String(busCode || "").toUpperCase();
      var isTap = String(p.panel_type || "").indexOf("تابلت") !== -1 || String(p.panel_code || "").indexOf("DB-") === 0;
      return isChild && isTap;
    });
  }

  function render() {
    var host = document.getElementById("jt2-cascade-host-v135");
    if (!host) return;
    var tapBlocks = getTapBlocksForBus(st.busCode);
    if (!tapBlocks.length && st.tapMode === "existing") st.tapMode = "new";

    var tapOpts = '<option value="">— اختر تابلت توزيع معزول موجود (يدعم أكثر من لوحة) —</option>' +
      tapBlocks.map(function (tb) {
        var sel = tb.panel_code === st.existingTapCode ? "selected" : "";
        return '<option value="' + esc(tb.panel_code) + '" ' + sel + '>' + esc(tb.panel_code + " — " + tb.name + " [" + (tb.main_breaker_rating || "") + "]") + "</option>";
      }).join("");

    var msgHtml = st.msg ? '<div class="jt2-msg ' + (st.msgKind === "err" ? "jt2-err" : "jt2-ok") + '">' + esc(st.msg) + "</div>" : "";

    host.innerHTML =
      '<div class="jt2-wrap">' +
        '<div class="jt2-hdr">' +
          '<div class="jt2-title">⚡ إضافة لوحة / تابلت توزيع على مشط باسبار محول 2</div>' +
        '</div>' +
        msgHtml +
        '<div class="jt2-box active">' +
          '<label class="jt2-lbl">1. اختر مشط الباسبار المغذي (غرفة مخزن القماش) *</label>' +
          '<select class="jt2-sel" onchange="window.__JT2_V136_BUS__(this.value)">' +
            '<option value="LV PANEL 6" ' + (st.busCode === "LV PANEL 6" ? "selected" : "") + '>LV PANEL 6 — عمومي ومشط باسبار قسم الطباعة (1250A)</option>' +
            '<option value="LV PANEL 7" ' + (st.busCode === "LV PANEL 7" ? "selected" : "") + '>LV PANEL 7 — عمومي ومشط باسبار قسم القص (1250A)</option>' +
            '<option value="LV PANEL 2" ' + (st.busCode === "LV PANEL 2" ? "selected" : "") + '>LV PANEL 2 — تغذية مباشرة من عمومي محول 2 (2500A)</option>' +
          '</select>' +

          '<label class="jt2-lbl">2. تابلت التوزيع المعزول (Distribution Block) *</label>' +
          '<div class="jt2-tabs">' +
            '<button type="button" class="jt2-tab ' + (st.tapMode === "existing" ? "on" : "") + '" onclick="window.__JT2_V136_MODE__(\'existing\')">🔌 ربط على تابلت موجود (' + tapBlocks.length + ')</button>' +
            '<button type="button" class="jt2-tab ' + (st.tapMode === "new" ? "on" : "") + '" onclick="window.__JT2_V136_MODE__(\'new\')">➕ إنشاء تابلت توزيع جديد</button>' +
          '</div>' +

          (st.tapMode === "existing"
            ? '<select id="jt2-v136-extap" class="jt2-sel" onchange="window.__JT2_V136_EXTAP__(this.value)">' + tapOpts + '</select>'
            : '<div class="jt2-grid">' +
                '<div><label class="jt2-lbl">رمز التابلت *</label><input id="jt2-v136-tcode" class="jt2-inp" dir="ltr" placeholder="مثال: -Q20" value="' + esc(st.tapCode) + '"></div>' +
                '<div><label class="jt2-lbl">مواصفات القاطع داخله *</label><input id="jt2-v136-trat" class="jt2-inp" dir="ltr" placeholder="3P / MCCB / 160A" value="' + esc(st.tapRating) + '"></div>' +
              '</div>' +
              '<label class="jt2-lbl">موقع التابلت على مشط الباسبار *</label>' +
              '<input id="jt2-v136-tloc" class="jt2-inp" placeholder="مثال: في خط المصبار أمام ماكينة 5" value="' + esc(st.tapLoc) + '">'
          ) +

          '<label class="jt2-lbl">3. بيانات لوحة الحمل المغذاة من التابلت *</label>' +
          '<div class="jt2-grid">' +
            '<select id="jt2-v136-pkind" class="jt2-sel" onchange="window.__JT2_V136_PKIND__(this.value)">' +
              '<option value="sub" ' + (st.panelKind === "sub" ? "selected" : "") + '>لوحة فرعية</option>' +
              '<option value="other" ' + (st.panelKind === "other" ? "selected" : "") + '>أخرى (تسمية نوعها مثل UPS)</option>' +
            '</select>' +
            '<input id="jt2-v136-pamp" class="jt2-inp" dir="ltr" placeholder="قاطع اللوحة (مثال: 160A / RCD)" value="' + esc(st.panelAmp) + '">' +
          '</div>' +
          (st.panelKind === "other"
            ? '<input id="jt2-v136-ctype" class="jt2-inp" placeholder="اكتب نوع اللوحة * (مثال: UPS / ATS)" value="' + esc(st.customType) + '">'
            : '') +
          '<div class="jt2-grid">' +
            '<input id="jt2-v136-pname" class="jt2-inp" placeholder="اسم لوحة الحمل * (مثال: لوحة ماكينة 14)" value="' + esc(st.panelName) + '">' +
            '<input id="jt2-v136-pcode" class="jt2-inp" dir="ltr" placeholder="كود اللوحة * (مثال: LV PANEL 60)" value="' + esc(st.panelCode) + '">' +
          '</div>' +
          '<button type="button" class="jt2-btn" ' + (st.busy ? "disabled" : "") + ' onclick="window.__JT2_V136_SAVE__()">' + (st.busy ? "⏳ جاري الحفظ والربط..." : "✅ حفظ التابلت واللوحة وربط المسار تلقائياً") + '</button>' +
        '</div>' +
      '</div>';
  }

  function syncDom() {
    var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || "").trim() : null; };
    if (g("jt2-v136-tcode") !== null) st.tapCode = g("jt2-v136-tcode");
    if (g("jt2-v136-trat") !== null) st.tapRating = g("jt2-v136-trat");
    if (g("jt2-v136-tloc") !== null) st.tapLoc = g("jt2-v136-tloc");
    if (g("jt2-v136-pamp") !== null) st.panelAmp = g("jt2-v136-pamp");
    if (g("jt2-v136-ctype") !== null) st.customType = g("jt2-v136-ctype");
    if (g("jt2-v136-pname") !== null) st.panelName = g("jt2-v136-pname");
    if (g("jt2-v136-pcode") !== null) st.panelCode = g("jt2-v136-pcode");
  }

  window.__JT2_V136_BUS__ = function (v) { syncDom(); st.busCode = v; st.existingTapCode = ""; render(); };
  window.__JT2_V136_MODE__ = function (m) { syncDom(); st.tapMode = m; render(); };
  window.__JT2_V136_EXTAP__ = function (v) { syncDom(); st.existingTapCode = v; };
  window.__JT2_V136_PKIND__ = function (v) { syncDom(); st.panelKind = v; render(); };

  async function ensureParentBrk(parentCode, brkCode, rating, label) {
    await apiReq("/api/panels/" + encodeURIComponent(parentCode) + "/outgoing-breakers", "POST", {
      code: brkCode,
      rating: rating || "3P / MCCB / 160A",
      label: label || ""
    });
  }

  window.__JT2_V136_SAVE__ = async function () {
    syncDom();
    if (!st.panelName || !st.panelCode) {
      st.msg = "يرجى كتابة اسم لوحة الحمل وكود اللوحة"; st.msgKind = "err"; render(); return;
    }
    if (st.panelKind === "other" && st.customType.length < 2) {
      st.msg = "يرجى كتابة نوع اللوحة (مثلاً UPS)"; st.msgKind = "err"; render(); return;
    }

    st.busy = true; st.msg = ""; render();
    try {
      var parentForLoad = st.busCode;
      var brkForLoad = "";
      var locText = st.tapLoc || (st.busCode === "LV PANEL 6" ? "مسار مشط باسبار الطباعة" : "مسار مشط باسبار القص");

      if (st.tapMode === "existing") {
        if (!st.existingTapCode) {
          st.msg = "يرجى اختيار التابلت الموجود أو التبديل إلى إنشاء تابلت جديد"; st.msgKind = "err"; st.busy = false; render(); return;
        }
        parentForLoad = st.existingTapCode;
        brkForLoad = "OUT-" + String(Date.now()).slice(-3);
        await ensureParentBrk(parentForLoad, brkForLoad, st.panelAmp || "160A", st.panelName);
      } else {
        if (!st.tapCode || !st.tapRating || !st.tapLoc) {
          st.msg = "يرجى كتابة رمز التابلت ومواصفات القاطع داخله والموقع"; st.msgKind = "err"; st.busy = false; render(); return;
        }
        var prefix = st.busCode === "LV PANEL 6" ? "DB-PR-" : (st.busCode === "LV PANEL 7" ? "DB-CT-" : "DB-TR2-");
        var dbCode = prefix + st.tapCode.replace(/^-/, "").toUpperCase();
        await ensureParentBrk(st.busCode, st.tapCode, st.tapRating, "تابلت " + st.tapCode + " — " + st.panelName);
        var dbRes = await apiReq("/api/panels/create-hierarchical-v86", "POST", {
          transformer_number: 2,
          type_key: "other",
          custom_panel_type: "تابلت توزيع معزول (Distribution Block)",
          parent_panel_code: st.busCode,
          parent_breaker_code: st.tapCode,
          feeder_breaker_info: st.tapCode + " / " + st.tapRating,
          name: "تابلت توزيع " + st.tapCode + " (" + st.panelName + ")",
          panel_code: dbCode,
          main_breaker_rating: st.tapRating,
          rated_current_a: st.tapRating,
          hall: locText,
          floor: "الدور الأرضي",
          department: st.busCode === "LV PANEL 6" ? "قسم الطباعة" : "قسم القص",
          outgoing_breakers: [],
          stage_photos: {}
        });
        if (dbRes.ok && dbRes.data && dbRes.data.ok) {
          parentForLoad = dbCode;
          brkForLoad = st.tapCode + "-1";
          await ensureParentBrk(dbCode, brkForLoad, st.panelAmp || st.tapRating, st.panelName);
        } else {
          // If DB block code already existed, attach straight onto that existing DB block!
          parentForLoad = dbCode;
          brkForLoad = st.tapCode + "-" + String(Date.now()).slice(-2);
          await ensureParentBrk(dbCode, brkForLoad, st.panelAmp || st.tapRating, st.panelName);
        }
      }

      var pRes = await apiReq("/api/panels/create-hierarchical-v86", "POST", {
        transformer_number: 2,
        type_key: st.panelKind === "other" ? "other" : "sub",
        custom_panel_type: st.panelKind === "other" ? st.customType : "",
        parent_panel_code: parentForLoad,
        parent_breaker_code: brkForLoad,
        feeder_breaker_info: brkForLoad + " / " + (st.panelAmp || "160A"),
        name: st.panelName,
        panel_code: st.panelCode,
        main_breaker_rating: st.panelAmp || "160A",
        rated_current_a: st.panelAmp || "160A",
        hall: locText,
        floor: "الدور الأرضي",
        department: st.busCode === "LV PANEL 6" ? "قسم الطباعة" : "قسم القص",
        outgoing_breakers: [],
        stage_photos: {}
      });

      if (!pRes.ok || !pRes.data || !pRes.data.ok) {
        st.msg = "تعذر حفظ اللوحة: " + ((pRes.data && pRes.data.error) || ("HTTP " + pRes.status));
        st.msgKind = "err";
      } else {
        await loadPanels();
        st.msg = "✅ تم إنشاء (" + st.panelCode + ") وربطها عبر (" + parentForLoad + ") حتى محول 2!";
        st.msgKind = "ok";
        st.panelCode = ""; st.panelName = "";
        if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.reload === "function") {
          try { window.__JADE_BRIDGE__.reload(); } catch (_) {}
        }
      }
    } catch (e) {
      st.msg = "خطأ: " + String(e && e.message || e); st.msgKind = "err";
    } finally {
      st.busy = false; render();
    }
  };

  var moTimer = null;
  function checkMount() {
    var step2 = document.getElementById("jep86-step-card-2");
    if (!step2) return;
    var isTr2 = (step2.textContent || "").indexOf("(على محول 2)") !== -1;
    var ex = document.getElementById("jt2-cascade-host-v135");
    if (!isTr2) { if (ex) ex.remove(); return; }
    if (ex) return;
    injectStyle();
    var host = document.createElement("div");
    host.id = "jt2-cascade-host-v135";
    step2.parentNode.insertBefore(host, step2);
    loadPanels().then(render);
  }

  var obs = new MutationObserver(function () { clearTimeout(moTimer); moTimer = setTimeout(checkMount, 120); });
  if (document.body) { obs.observe(document.body, { childList: true, subtree: true }); checkMount(); }
  else document.addEventListener("DOMContentLoaded", function () { obs.observe(document.body, { childList: true, subtree: true }); checkMount(); });
})();
