/* JADE_CAIRO_PANELS v104 - Smart Main-Breaker-Calibrated Thresholds (Earthing, Neutral, Voltage, Current, Temp) & 5 Critical Notifications UI */
(function () {
  "use strict";

  const EVENT_META = [
    { num: 1, type: "panel_created",          ico: "⚡", title: "1. تم إنشاء لوحة جديدة",            color: "#0A4D9C", bg: "#EFF6FF", bd: "#93C5FD" },
    { num: 2, type: "panel_deleted",          ico: "🗑️", title: "2. تم حذف لوحة",                    color: "#B45309", bg: "#FFFBEB", bd: "#FCD34D" },
    { num: 3, type: "panel_path_modified",    ico: "🔌", title: "3. تم تعديل مسار لوحة",             color: "#4338CA", bg: "#EEF2FF", bd: "#A5B4FC" },
    { num: 4, type: "tr_diagram_modified",    ico: "⚡", title: "4. تم تعديل في مخطط مسار محول",     color: "#C2410C", bg: "#FFF7ED", bd: "#FDBA74" },
    { num: 5, type: "inspection_out_of_spec", ico: "🚨", title: "5. إنذار بفحص غير مناسب للمواصفات", color: "#B91C1C", bg: "#FEF2F2", bd: "#FCA5A5" }
  ];
  const EVENT_BY_TYPE = {};
  EVENT_META.forEach((m) => { EVENT_BY_TYPE[m.type] = m; });

  const opsState = {
    filter: "all",
    showToggles: false,
    data: null,
    loading: false,
    panelSpecsCache: {}
  };

  function bridge() { return window.__JADE_BRIDGE__ || null; }
  function appState() { const b = bridge(); return b ? b.getState() : (window.state || {}); }
  function getToken() {
    const st = appState();
    return (st && st.token) || localStorage.getItem("jade_session_token") || "";
  }
  function isAdminNow() {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.me === "function" && window.JADE_RBAC.me()) {
      return window.JADE_RBAC.me().role === "admin";
    }
    const st = appState();
    return Boolean(st && st.me && st.me.role === "admin");
  }
  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function normDigits(v) {
    return String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();
  }
  function toast(msg) {
    if (typeof window.showToast === "function") window.showToast(msg);
  }

  window.jadeClearPanelSpecsCacheV104 = function (panelCode) {
    if (panelCode) {
      delete opsState.panelSpecsCache[panelCode];
    } else {
      opsState.panelSpecsCache = {};
    }
  };

  function applyCard4HubTitleV97() {
    if (window.JADE_I18N) {
      if (window.JADE_I18N.ar) {
        window.JADE_I18N.ar.hub_t4_title = "الصيانة والإنذار والصور والتقارير";
        window.JADE_I18N.ar.hub_t4_sub = "السجلات ومواصفات الإنذار ونسخ التقرير";
      }
      if (window.JADE_I18N.en) {
        window.JADE_I18N.en.hub_t4_title = "Maintenance, Alarms, Photos & Reports";
        window.JADE_I18N.en.hub_t4_sub = "Logs, Alarm Limits & Full Panel Report";
      }
      if (window.JADE_I18N.tr) {
        window.JADE_I18N.tr.hub_t4_title = "Bakım, Alarm, Fotoğraf ve Raporlar";
        window.JADE_I18N.tr.hub_t4_sub = "Kayıtlar, Alarm Limitleri ve Pano Raporu";
      }
    }
    const st = appState();
    const lang = (st && st.lang) || localStorage.getItem("jade_active_lang") || "ar";
    const t4 = document.getElementById("hub-t4-title");
    const s4 = document.getElementById("hub-t4-sub");
    if (t4) {
      t4.textContent = (window.JADE_I18N && window.JADE_I18N[lang] && window.JADE_I18N[lang].hub_t4_title)
        || "الصيانة والإنذار والصور والتقارير";
    }
    if (s4) {
      s4.textContent = (window.JADE_I18N && window.JADE_I18N[lang] && window.JADE_I18N[lang].hub_t4_sub)
        || "السجلات ومواصفات الإنذار ونسخ التقرير";
    }
  }
  window.jadeApplyCard4HubTitleV97 = applyCard4HubTitleV97;

  async function apiJson87(url, method, bodyObj) {
    const tok = getToken();
    const headers = {
      "Accept": "application/json",
      "Content-Type": "application/json"
    };
    if (tok) {
      headers["Authorization"] = "Bearer " + tok;
      headers["X-Session-Token"] = tok;
    }
    const init = { method: method || "GET", headers, cache: "no-store" };
    if (bodyObj !== undefined && init.method !== "GET") {
      init.body = JSON.stringify(bodyObj);
    }
    const r = await window.fetch(url, init);
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  }

  // =========================================================================
  // PART 1: v104 SMART MAIN-BREAKER PARSER & AUTO-CALIBRATION ENGINE (1:1 WITH BACKEND)
  // =========================================================================
  function parseRatedAmpGuessV104(p) {
    const fields = [p && p.main_breaker_rating, p && p.rated_current_a, p && p.feeder_breaker_info];
    for (let i = 0; i < fields.length; i++) {
      const raw = normDigits(fields[i]);
      if (!raw) continue;
      const reA = /(\d+(?:\.\d+)?)\s*(?:A|AMP|AMPS|أمبير|امبير)(?![A-Za-z])/gi;
      const matches = [];
      let m;
      while ((m = reA.exec(raw)) !== null) {
        const v = parseFloat(m[1]);
        if (v >= 5 && v <= 10000) matches.push(v);
      }
      if (matches.length) return Math.max(...matches);
    }
    const excluded = new Set([1, 2, 3, 4, 50, 60, 220, 230, 240, 380, 400, 415]);
    for (let i = 0; i < fields.length; i++) {
      const raw = normDigits(fields[i]).replace(/\b[1-4]\s*P\b/gi, " ");
      if (!raw) continue;
      const nums = (raw.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter((n) => n >= 6 && n <= 6300 && !excluded.has(n));
      if (nums.length) return Math.max(...nums);
    }
    return 250;
  }

  function computeAutoCalibratedThresholdsV104(p) {
    const ratedA = Math.round(parseRatedAmpGuessV104(p) * 10) / 10;
    const mbrk = normDigits(p && p.main_breaker_rating);
    const rcur = normDigits(p && p.rated_current_a);
    const fbrk = normDigits(p && p.feeder_breaker_info);
    const vrat = normDigits(p && p.voltage_rating);
    const ptype = normDigits(p && p.panel_type);
    const combinedBrk = [mbrk, rcur, fbrk].filter(Boolean).join(" ");

    const hasRcd = /\b(?:ELCB|RCD|RCBO|RCCB)\b|EARTH\s*LEAKAGE|تسريب|ايلسب|إيرث\s*ليكدج/i.test(combinedBrk);

    let btype = "MCCB";
    if (/\bACB\b|هوائي/i.test(combinedBrk)) btype = "ACB";
    else if (/\bMCCB\b|مقولب/i.test(combinedBrk)) btype = "MCCB";
    else if (/\bMCB\b|منمنم/i.test(combinedBrk)) btype = "MCB";
    else if (/\b(?:ELCB|RCBO|RCCB|RCD)\b/i.test(combinedBrk)) btype = "ELCB/RCD";
    else if (/\b(?:FUSE|NH\d*)\b|فيوز|مصهر/i.test(combinedBrk)) btype = "FUSE";
    else if (ratedA >= 1000) btype = "ACB";
    else if (ratedA >= 100) btype = "MCCB";
    else btype = "MCB";

    let poles = "3P";
    if (/\b4\s*P\b|4\s*أقطاب|رباعي/i.test(combinedBrk)) poles = "4P";
    else if (/\b2\s*P\b|ثنائي/i.test(combinedBrk)) poles = "2P";
    else if (/\b1\s*P\b|أحادي|سنجل/i.test(combinedBrk) || ((vrat.includes("220") || vrat.includes("230")) && !vrat.includes("380") && !vrat.includes("400") && !vrat.includes("3"))) {
      poles = "1P";
    }

    const vmode = (vrat.includes("380") && !vrat.includes("400")) ? "380_220" : "400_230";
    const isMainType = ["main", "لوحة رئيسية للمحول", "لوحة عمومي المحول"].includes(ptype);
    const isDistType = ["distribution", "لوحة توزيع خارج غرفة المحول", "لوحة توزيع داخل غرفة المحول", "لوحة توزيع في غرفة المحول"].includes(ptype);

    let tier = "sub_mccb";
    let tierAr = "فئة لوحة قوى فرعية";
    if (btype === "ACB" || ratedA >= 1000 || isMainType) {
      tier = "main_acb";
      tierAr = "فئة لوحة محول رئيسية";
    } else if (ratedA >= 400 || (ratedA >= 250 && isDistType)) {
      tier = "dist_mccb";
      tierAr = "فئة لوحة توزيع رئيسية/وسيطة";
    } else if (ratedA >= 100) {
      tier = "sub_mccb";
      tierAr = "فئة لوحة قوى فرعية";
    } else {
      tier = "light_mcb";
      tierAr = "فئة لوحة إنارة وأحمال خفيفة";
    }

    let tSafe = 45, tAlarm = 55, tCrit = 70;
    if (btype === "ACB" || ratedA >= 1000) { tSafe = 50; tAlarm = 60; tCrit = 75; }
    else if (btype === "MCB" || ratedA < 100) { tSafe = 42; tAlarm = 52; tCrit = 65; }

    let cSafe, cAlarm;
    if (btype === "ACB" || ratedA >= 1000) {
      cSafe = Math.round(ratedA * 0.80 * 10) / 10;
      cAlarm = Math.round(ratedA * 0.92 * 10) / 10;
    } else if (btype === "MCB" || btype === "ELCB/RCD" || ratedA < 100) {
      cSafe = Math.round(ratedA * 0.75 * 10) / 10;
      cAlarm = Math.round(ratedA * 0.88 * 10) / 10;
    } else {
      cSafe = Math.round(ratedA * 0.80 * 10) / 10;
      cAlarm = Math.round(ratedA * 0.90 * 10) / 10;
    }

    let v380Min, v380Max, v220Min, v220Max;
    if (tier === "main_acb") {
      if (vmode === "380_220") { v380Min = 362; v380Max = 405; v220Min = 208; v220Max = 236; }
      else { v380Min = 370; v380Max = 415; v220Min = 210; v220Max = 240; }
    } else if (tier === "dist_mccb") {
      if (vmode === "380_220") { v380Min = 358; v380Max = 408; v220Min = 205; v220Max = 238; }
      else { v380Min = 365; v380Max = 415; v220Min = 205; v220Max = 240; }
    } else if (tier === "sub_mccb") {
      if (vmode === "380_220") { v380Min = 352; v380Max = 410; v220Min = 200; v220Max = 240; }
      else { v380Min = 360; v380Max = 415; v220Min = 200; v220Max = 242; }
    } else {
      if (vmode === "380_220") { v380Min = 348; v380Max = 410; v220Min = 198; v220Max = 240; }
      else { v380Min = 356; v380Max = 415; v220Min = 198; v220Max = 242; }
    }

    let eOhm, neMax, leMin, leMax, nUnb;
    if (tier === "main_acb") {
      eOhm = 0.35; neMax = 2.0;
      leMin = vmode === "380_220" ? 203 : 205;
      leMax = vmode === "380_220" ? 236 : 240;
      nUnb = 12.0;
    } else if (tier === "dist_mccb") {
      eOhm = hasRcd ? 1.20 : 0.50; neMax = 3.0;
      leMin = vmode === "380_220" ? 202 : 205;
      leMax = vmode === "380_220" ? 238 : 240;
      nUnb = 15.0;
    } else if (tier === "sub_mccb") {
      eOhm = hasRcd ? 1.50 : 0.80; neMax = 4.0;
      leMin = 200;
      leMax = vmode === "380_220" ? 240 : 242;
      nUnb = 15.0;
    } else {
      eOhm = hasRcd ? 2.50 : 1.50; neMax = 5.0;
      leMin = 198;
      leMax = vmode === "380_220" ? 240 : 242;
      nUnb = 18.0;
    }

    const rcdNote = (hasRcd && btype !== "ELCB/RCD") ? " + حماية تسريب أرضي" : "";
    const ampDisp = Number.isInteger(ratedA) ? ratedA : ratedA.toFixed(1);
    const specSummary = `${poles} / ${btype}${rcdNote} / ${ampDisp}A — ${tierAr}`;

    return {
      alarm_enabled: true,
      breaker_rated_a: ratedA,
      breaker_type: btype,
      breaker_poles: poles,
      breaker_tier_key: tier,
      breaker_tier_ar: tierAr,
      breaker_spec_summary_ar: specSummary,
      temp_safe_max_c: tSafe,
      temp_alarm_max_c: tAlarm,
      temp_critical_c: tCrit,
      current_safe_max_a: cSafe,
      current_alarm_max_a: cAlarm,
      v380_min_v: v380Min,
      v380_max_v: v380Max,
      v220_min_v: v220Min,
      v220_max_v: v220Max,
      neutral_unbalance_max_v: nUnb,
      earthing_le_min_v: leMin,
      earthing_le_max_v: leMax,
      earthing_ne_max_v: neMax,
      earth_resistance_max_ohm: eOhm,
      alarm_on_loose_bolts: true,
      customized: false,
      updated_at_ar: "",
      updated_by: ""
    };
  }
  window.jadeComputeAutoBreakerThresholdsV104 = computeAutoCalibratedThresholdsV104;

  function isManuallyCustomizedV104(saved) {
    if (!saved || typeof saved !== "object") return false;
    if (saved.customized === false) return false;
    return Boolean(String(saved.updated_at_ar || "").trim());
  }

  function extractLocalPanelThresholds(p) {
    const sp = (p && typeof p.stage_photos === "object" && p.stage_photos) ? p.stage_photos : {};
    const saved = (sp && typeof sp.panel_thresholds_v87 === "object" && sp.panel_thresholds_v87) ? sp.panel_thresholds_v87 : null;
    const autoBase = computeAutoCalibratedThresholdsV104(p);
    const autoSnap = Object.assign({}, autoBase);
    delete autoSnap.customized;
    delete autoSnap.updated_at_ar;
    delete autoSnap.updated_by;

    if (isManuallyCustomizedV104(saved)) {
      return Object.assign({}, autoBase, saved, {
        breaker_rated_a: autoBase.breaker_rated_a,
        breaker_type: autoBase.breaker_type,
        breaker_poles: autoBase.breaker_poles,
        breaker_tier_key: autoBase.breaker_tier_key,
        breaker_tier_ar: autoBase.breaker_tier_ar,
        breaker_spec_summary_ar: autoBase.breaker_spec_summary_ar,
        customized: true,
        auto_defaults: autoSnap
      });
    }
    return Object.assign({}, autoBase, { customized: false, auto_defaults: autoSnap });
  }

  window.jadeGetPanelThresholdsLocalV97 = function (p) {
    if (!p) return null;
    return opsState.panelSpecsCache[p.panel_code] || extractLocalPanelThresholds(p);
  };

  window.jadeFillAutoCalibratedInputsV104 = function (panelCode) {
    const st = appState();
    const p = (st && (st.panels || []).find((x) => x.panel_code === panelCode)) || (st && st.activePanel) || window.__JADE_ACTIVE_PANEL__;
    if (!p) return;
    const auto = computeAutoCalibratedThresholdsV104(p);
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v;
    };
    setVal("jsp87-temp-safe", auto.temp_safe_max_c);
    setVal("jsp87-temp-max", auto.temp_alarm_max_c);
    setVal("jsp87-temp-crit", auto.temp_critical_c);
    setVal("jsp87-amp-safe", auto.current_safe_max_a);
    setVal("jsp87-amp-max", auto.current_alarm_max_a);
    setVal("jsp87-v380-min", auto.v380_min_v);
    setVal("jsp87-v380-max", auto.v380_max_v);
    setVal("jsp87-v220-min", auto.v220_min_v);
    setVal("jsp87-v220-max", auto.v220_max_v);
    setVal("jsp87-le-min", auto.earthing_le_min_v);
    setVal("jsp87-le-max", auto.earthing_le_max_v);
    setVal("jsp87-nunb-max", auto.neutral_unbalance_max_v);
    setVal("jsp87-ne-max", auto.earthing_ne_max_v);
    setVal("jsp87-ohm-max", auto.earth_resistance_max_ohm);
    toast("⚡ تم ملء جميع الحدود تلقائياً حسب مواصفات القاطع الرئيسي (" + auto.breaker_spec_summary_ar + ")");
  };

  window.jadeRenderPanelSpecsCardV87 = function (p, isAdmin) {
    if (!p) return "";
    const th = opsState.panelSpecsCache[p.panel_code] || extractLocalPanelThresholds(p);
    const auto = th.auto_defaults || computeAutoCalibratedThresholdsV104(p);
    const ro = isAdmin ? "" : "disabled";
    const specSummary = th.breaker_spec_summary_ar || auto.breaker_spec_summary_ar || (th.breaker_rated_a + " A");

    return `
      <div id="jade-panel-specs-mount-v87" style="background:#FFFFFF;border:1.6px solid #93C5FD;border-radius:16px;padding:14px;direction:rtl;box-shadow:0 3px 12px rgba(15,41,74,0.05);">
        <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:10px 12px;margin-bottom:11px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div>
              <div style="font-size:14.2px;font-weight:900;color:#0A4D9C;">🎯 مواصفات وحدود الفحص والإنذار الخاصة باللوحة (${esc(p.panel_code)})</div>
              <div style="font-size:11.6px;color:#1E3A8A;margin-top:4px;font-weight:800;">⚡ القاطع الرئيسي المكتشف: <span dir="ltr" style="background:#FFFFFF;border:1px solid #93C5FD;padding:1px 7px;border-radius:6px;">${esc(p.main_breaker_rating || p.rated_current_a || (th.breaker_rated_a + "A"))}</span> — ${esc(th.breaker_tier_ar || auto.breaker_tier_ar || "")}</div>
              <div style="font-size:11.2px;color:#475569;margin-top:3px;">تتم معايرة حدود الأمبير والفولت والإيرث والنيوترال تلقائياً حسب مواصفات القاطع الرئيسي وجهد اللوحة (${esc(p.voltage_rating || "400 / 230 فولت")})، مع إمكانية تعديل أي خانة يدوياً وحفظها.</div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <span style="font-size:10.8px;font-weight:800;padding:3px 9px;border-radius:999px;${th.customized ? "background:#DBEAFE;color:#1E40AF;border:1px solid #93C5FD;" : "background:#ECFDF5;color:#047857;border:1px solid #6EE7B7;"}">
                ${th.customized ? "⚙️ حدود معدّلة يدوياً للوحة" : "⚡ معايرة تلقائية ذكية حسب القاطع"}
              </span>
              <span style="font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;${th.alarm_enabled ? "background:#DCFCE7;color:#15803D;border:1px solid #86EFAC;" : "background:#FEE2E2;color:#991B1B;border:1px solid #FCA5A5;"}">
                ${th.alarm_enabled ? "🔔 الإنذار رقم 5 مفعّل" : "🔕 الإنذار متوقف"}
              </span>
            </div>
          </div>
        </div>

        ${isAdmin ? `
          <label style="display:flex;align-items:center;gap:8px;background:#F8FAFE;border:1px solid #CBD9EE;border-radius:11px;padding:8px 11px;margin-bottom:11px;font-size:12.3px;font-weight:800;color:#1E3A8A;cursor:pointer;">
            <input type="checkbox" id="jsp87-alarm-en" ${th.alarm_enabled ? "checked" : ""} style="width:17px;height:17px;">
            <span>تفعيل الإرسال الفوري للإنذار رقم 5 («إنذار بفحص غير مناسب للمواصفات») للأدمن عند مخالفة أي حد لهذه اللوحة</span>
          </label>
        ` : ""}

        <!-- 1. الحرارة -->
        <div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:10px;margin-bottom:9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;margin-bottom:7px;">
            <span style="font-size:12.3px;font-weight:900;color:#9A3412;">🌡️ 1. حدود درجة حرارة القاطع (${esc(th.breaker_type || auto.breaker_type || "MCCB")})</span>
            <span style="font-size:10.6px;font-weight:700;color:#9A3412;">تلقائي للقاطع: ${esc(auto.temp_safe_max_c)}° / ${esc(auto.temp_alarm_max_c)}° / ${esc(auto.temp_critical_c)}°C</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;">
            <div>
              <label style="display:block;font-size:10.9px;font-weight:800;color:#334155;margin-bottom:3px;">حد الأمان (°C)</label>
              <input id="jsp87-temp-safe" type="number" step="0.5" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.temp_safe_max_c)}" ${ro}>
            </div>
            <div>
              <label style="display:block;font-size:10.9px;font-weight:800;color:#B45309;margin-bottom:3px;">حد الإنذار (°C)</label>
              <input id="jsp87-temp-max" type="number" step="0.5" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.temp_alarm_max_c)}" ${ro}>
            </div>
            <div>
              <label style="display:block;font-size:10.9px;font-weight:800;color:#B91C1C;margin-bottom:3px;">الحد الحرج (°C)</label>
              <input id="jsp87-temp-crit" type="number" step="0.5" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.temp_critical_c)}" ${ro}>
            </div>
          </div>
        </div>

        <!-- 2. الأمبير حسب القاطع -->
        <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:10px;margin-bottom:9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;margin-bottom:7px;">
            <span style="font-size:12.3px;font-weight:900;color:#1E3A8A;">⚡ 2. حدود الأمبير لكل فاز على حدة (L1 / L2 / L3) حسب القاطع (${esc(th.breaker_rated_a)} A)</span>
            <span style="font-size:10.6px;font-weight:700;color:#1E40AF;">تلقائي للقاطع: آمن ${esc(auto.current_safe_max_a)}A | إنذار ${esc(auto.current_alarm_max_a)}A</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label style="display:block;font-size:11px;font-weight:800;color:#334155;margin-bottom:3px;">حد التحميل الآمن (A~)</label>
              <input id="jsp87-amp-safe" type="number" step="0.5" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.current_safe_max_a)}" ${ro}>
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:800;color:#B91C1C;margin-bottom:3px;">أقصى أمبير قبل الإنذار (A~)</label>
              <input id="jsp87-amp-max" type="number" step="0.5" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.current_alarm_max_a)}" ${ro}>
            </div>
          </div>
        </div>

        <!-- 3. جهد 380V وجهد 220V -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:9px;">
          <div style="background:#F8FAFE;border:1px solid #DCE7F7;border-radius:12px;padding:9px;">
            <label style="display:block;font-size:11.4px;font-weight:900;color:#0F294A;margin-bottom:3px;">🔌 3. حدود 380V~ بين الفازات (L1-L2 / L1-L3 / L3-L2)</label>
            <div style="font-size:10.3px;color:#475569;margin-bottom:5px;font-weight:700;">تلقائي: ${esc(auto.v380_min_v)} – ${esc(auto.v380_max_v)} V</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
              <input id="jsp87-v380-min" type="number" step="1" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" placeholder="أدنى" value="${esc(th.v380_min_v)}" ${ro}>
              <input id="jsp87-v380-max" type="number" step="1" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" placeholder="أقصى" value="${esc(th.v380_max_v)}" ${ro}>
            </div>
          </div>

          <div style="background:#F8FAFE;border:1px solid #DCE7F7;border-radius:12px;padding:9px;">
            <label style="display:block;font-size:11.4px;font-weight:900;color:#0F294A;margin-bottom:3px;">⚖️ 4. جهد كل فاز 220V~ مع النيوترال (L1-N / L2-N / L3-N)</label>
            <div style="font-size:10.3px;color:#475569;margin-bottom:5px;font-weight:700;">تلقائي: ${esc(auto.v220_min_v)} – ${esc(auto.v220_max_v)} V</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
              <input id="jsp87-v220-min" type="number" step="1" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" placeholder="أدنى" value="${esc(th.v220_min_v)}" ${ro}>
              <input id="jsp87-v220-max" type="number" step="1" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" placeholder="أقصى" value="${esc(th.v220_max_v)}" ${ro}>
            </div>
          </div>
        </div>

        <!-- 4. اتزان النيوترال والأرضي (الأربعة حدود المعايرة هندسياً حسب القاطع) -->
        <div style="background:#F0FDFA;border:1px solid #99F6E4;border-radius:12px;padding:10px;margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;margin-bottom:7px;">
            <span style="font-size:12.2px;font-weight:900;color:#0F766E;">🌍 5. حدود الإيرث والنيوترال الأربعة (L-N-E) وتربيط المسامير</span>
            <span style="font-size:10.5px;font-weight:800;color:#0F766E;">تلقائي للقاطع: ${esc(auto.earth_resistance_max_ohm)} Ω | N-E ${esc(auto.earthing_ne_max_v)}V | اتزان ${esc(auto.neutral_unbalance_max_v)}V</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
            <div>
              <label style="display:block;font-size:10.9px;font-weight:800;color:#334155;margin-bottom:3px;">جهد L-E المسموح (أدنى – أقصى V)</label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
                <input id="jsp87-le-min" type="number" step="1" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.earthing_le_min_v)}" ${ro}>
                <input id="jsp87-le-max" type="number" step="1" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.earthing_le_max_v)}" ${ro}>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:10.9px;font-weight:800;color:#334155;margin-bottom:3px;">أقصى فرق عدم اتزان نيوترال (V)</label>
              <input id="jsp87-nunb-max" type="number" step="0.5" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.neutral_unbalance_max_v)}" ${ro}>
            </div>
            <div>
              <label style="display:block;font-size:10.9px;font-weight:800;color:#334155;margin-bottom:3px;">أقصى جهد تسريب N-E (فولت)</label>
              <input id="jsp87-ne-max" type="number" step="0.5" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.earthing_ne_max_v)}" ${ro}>
            </div>
            <div>
              <label style="display:block;font-size:10.9px;font-weight:800;color:#334155;margin-bottom:3px;">أقصى مقاومة الإيرث L-N-E (Ω)</label>
              <input id="jsp87-ohm-max" type="number" step="0.05" class="jw-inp" dir="ltr" style="text-align:center;font-weight:800;" value="${esc(th.earth_resistance_max_ohm)}" ${ro}>
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:11.9px;font-weight:800;color:#0F294A;">
            <input type="checkbox" id="jsp87-bolts-chk" ${th.alarm_on_loose_bolts !== false ? "checked" : ""} ${ro}>
            <span>إطلاق إنذار إذا كان أي مسمار أو بسبار (L1 / L2 / L3 / N / PE) غير مربوط جيداً</span>
          </label>
        </div>

        ${(th.customized && th.updated_at_ar) ? `<div style="font-size:11.2px;color:#475569;margin-bottom:9px;background:#F8FAFC;padding:6px 10px;border-radius:8px;">🕒 آخر تعديل يدوي خاص لهذه اللوحة: <strong>${esc(th.updated_at_ar)}</strong> — بواسطة: <strong>${esc(th.updated_by || "الأدمن")}</strong></div>` : ""}

        ${isAdmin ? `
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-blue" style="flex:1.3;padding:10px 12px;font-size:12.8px;font-weight:900;" onclick="jadeSavePanelSpecsV87('${esc(p.panel_code)}')">💾 حفظ مواصفات وحدود هذه اللوحة</button>
              <button type="button" class="btn btn-outline" style="flex:1;padding:10px 12px;font-size:12.2px;font-weight:800;border-color:#EF4444;color:#B91C1C;background:#FEF2F2;" onclick="jadeSimulatePanelAlarmV87('${esc(p.panel_code)}')">🚨 معاينة / محاكاة الإنذار للأدمن</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:7px;">
              <button type="button" class="jw-mini-photo-btn" style="font-size:11.4px;background:#ECFDF5;color:#047857;border-color:#6EE7B7;font-weight:800;" onclick="jadeFillAutoCalibratedInputsV104('${esc(p.panel_code)}')">⚡ ملء القيم التلقائية حسب القاطع (${esc(specSummary)})</button>
              ${th.customized ? `<button type="button" class="jw-mini-photo-btn" style="font-size:11.4px;" onclick="jadeResetPanelSpecsV87('${esc(p.panel_code)}')">↺ إعادة تفعيل المعايرة التلقائية المستمرة للقاطع</button>` : ""}
            </div>
          </div>
        ` : `
          <div style="font-size:11.8px;color:#475569;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:8px 10px;font-weight:700;">
            👁️ هذه الحدود معتمدة ومعايرة حسب مواصفات القاطع الرئيسي لهذه اللوحة، ويتم فحص القراءات المسجلة عليها تلقائياً بدقة.
          </div>
        `}
        <div id="jsp87-feedback-box" style="margin-top:9px;display:none;"></div>
      </div>
    `;
  };

  window.jadeLoadPanelSpecsV87 = async function () {
    const st = appState();
    const p = (st && st.activePanel) || window.__JADE_ACTIVE_PANEL__;
    if (!p || !p.panel_code) return;
    const res = await apiJson87("/api/panels/" + encodeURIComponent(p.panel_code) + "/spec-thresholds-v87", "GET");
    if (res && res.ok && res.data && res.data.thresholds) {
      opsState.panelSpecsCache[p.panel_code] = res.data.thresholds;
      const host4 = document.getElementById("jc-c4-specs87-host");
      if (host4) host4.innerHTML = window.jadeRenderPanelSpecsCardV87(p, isAdminNow());
      const pane1 = document.getElementById("jml-pane-specs87");
      if (pane1) pane1.innerHTML = window.jadeRenderPanelSpecsCardV87(p, isAdminNow());
    }
  };

  window.jadeSavePanelSpecsV87 = async function (panelCode) {
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : null;
    };
    const chk = (id) => {
      const el = document.getElementById(id);
      return el ? Boolean(el.checked) : true;
    };
    const payload = {
      alarm_enabled: chk("jsp87-alarm-en"),
      temp_safe_max_c: val("jsp87-temp-safe"),
      temp_alarm_max_c: val("jsp87-temp-max"),
      temp_critical_c: val("jsp87-temp-crit"),
      current_safe_max_a: val("jsp87-amp-safe"),
      current_alarm_max_a: val("jsp87-amp-max"),
      v380_min_v: val("jsp87-v380-min"),
      v380_max_v: val("jsp87-v380-max"),
      v220_min_v: val("jsp87-v220-min"),
      v220_max_v: val("jsp87-v220-max"),
      neutral_unbalance_max_v: val("jsp87-nunb-max"),
      earthing_le_min_v: val("jsp87-le-min"),
      earthing_le_max_v: val("jsp87-le-max"),
      earthing_ne_max_v: val("jsp87-ne-max"),
      earth_resistance_max_ohm: val("jsp87-ohm-max"),
      alarm_on_loose_bolts: chk("jsp87-bolts-chk")
    };
    const res = await apiJson87("/api/panels/" + encodeURIComponent(panelCode) + "/spec-thresholds-v87", "POST", payload);
    const fb = document.getElementById("jsp87-feedback-box");
    if (!res || !res.ok || !res.data || !res.data.ok) {
      toast((res && res.data && res.data.error) || "تعذر حفظ المواصفات");
      return;
    }
    opsState.panelSpecsCache[panelCode] = res.data.thresholds;
    if (res.data.panel) {
      const st = appState();
      if (st) {
        st.activePanel = res.data.panel;
        const idx = (st.panels || []).findIndex((x) => x.panel_code === panelCode);
        if (idx >= 0) st.panels[idx] = res.data.panel;
      }
    }
    const host4 = document.getElementById("jc-c4-specs87-host");
    const stNow = appState();
    if (host4 && stNow && stNow.activePanel) {
      host4.innerHTML = window.jadeRenderPanelSpecsCardV87(stNow.activePanel, isAdminNow());
    }
    toast("تم حفظ مواصفات وحدود الإنذار المخصصة لهذه اللوحة بنجاح");
    const fbAfter = document.getElementById("jsp87-feedback-box");
    if (fbAfter || fb) {
      const box = fbAfter || fb;
      box.style.display = "block";
      box.innerHTML = `<div style="background:#ECFDF5;border:1px solid #6EE7B7;color:#065F46;padding:9px 11px;border-radius:10px;font-size:12px;font-weight:800;">✅ تم حفظ الحدود اليدوية المخصصة لهذه اللوحة بنجاح — ويمكنك دائماً استعادة المعايرة التلقائية للقاطع بضغطة زر.</div>`;
    }
  };

  window.jadeResetPanelSpecsV87 = async function (panelCode) {
    const res = await apiJson87("/api/panels/" + encodeURIComponent(panelCode) + "/spec-thresholds-v87", "POST", { reset_defaults: true });
    if (!res || !res.ok || !res.data || !res.data.ok) {
      toast("تعذر استعادة الحدود التلقائية");
      return;
    }
    opsState.panelSpecsCache[panelCode] = res.data.thresholds;
    if (res.data.panel) {
      const st = appState();
      if (st) {
        st.activePanel = res.data.panel;
        const idx = (st.panels || []).findIndex((x) => x.panel_code === panelCode);
        if (idx >= 0) st.panels[idx] = res.data.panel;
      }
    }
    const host4 = document.getElementById("jc-c4-specs87-host");
    const st = appState();
    if (host4 && st && st.activePanel) {
      host4.innerHTML = window.jadeRenderPanelSpecsCardV87(st.activePanel, isAdminNow());
    }
    toast("⚡ تم تفعيل المعايرة التلقائية الذكية حسب مواصفات القاطع الرئيسي");
  };

  window.jadeSimulatePanelAlarmV87 = async function (panelCode) {
    const res = await apiJson87("/api/panels/" + encodeURIComponent(panelCode) + "/simulate-spec-alarm-v87", "POST", {});
    if (!res || !res.ok || !res.data || !res.data.ok) {
      toast((res && res.data && res.data.error) || "تعذر إرسال محاكاة الإنذار");
      return;
    }
    toast("🚨 تم إرسال معاينة الإنذار رقم 5 (فحص غير مناسب للمواصفات) إلى إشعارات الأدمن");
    const fb = document.getElementById("jsp87-feedback-box");
    if (fb) {
      fb.style.display = "block";
      fb.innerHTML = `
        <div style="background:#FEF2F2;border:1.5px solid #FCA5A5;color:#991B1B;padding:10px 12px;border-radius:11px;font-size:12.1px;font-weight:800;">
          🚨 تم إرسال معاينة الإنذار رقم 5 للأدمن بنجاح:<br>
          <span style="font-weight:700;">${esc((res.data.violations || []).join(" | "))}</span>
          <div style="margin-top:7px;">
            <button type="button" class="jw-mini-photo-btn" style="background:#B91C1C;color:#FFF;border-color:#B91C1C;" onclick="jadeJumpToOpsNotificationsV87()">فتح مركز إشعارات وإنذارات الأدمن الآن ⬅</button>
          </div>
        </div>
      `;
    }
    window.jadeRefreshOpsNotificationsCenterV87();
  };

  window.jadeJumpToOpsNotificationsV87 = function () {
    if (typeof window.switchTab === "function") window.switchTab("settings");
    setTimeout(() => {
      if (typeof window.jadeOpenAdminSection === "function") {
        window.jadeOpenAdminSection("operations");
      }
      window.jadeRefreshOpsNotificationsCenterV87();
    }, 120);
  };

  // =========================================================================
  // PART 2: ADMIN SETTINGS -> إعدادات التشغيل والاعتمادات (5 CRITICAL NOTIFICATIONS)
  // =========================================================================
  function mountOpsNotificationsCenterDom() {
    const adminWs = document.getElementById("admin-workspace");
    if (!adminWs || !isAdminNow()) return null;

    const thMetric = document.getElementById("th-metric");
    if (thMetric) {
      const legacyThCard = thMetric.closest(".card");
      if (legacyThCard) {
        legacyThCard.setAttribute("data-jade-adm-sec", "legacy_hidden");
        legacyThCard.style.setProperty("display", "none", "important");
      }
    }

    const pendList = document.getElementById("admin-pending-list");
    if (pendList) {
      const pendCard = pendList.closest(".card");
      if (pendCard) {
        pendCard.setAttribute("data-jade-adm-sec", "operations");
        pendCard.style.direction = "rtl";
        const h3 = pendCard.querySelector("h3");
        if (h3 && h3.textContent.includes("Pending Approvals")) {
          h3.innerHTML = "✅ طلبات الاعتماد المعلقة من الفنيين (تتطلب رمز PIN للأدمن)";
        }
      }
    }

    let host = document.getElementById("jade-ops-notifications-center-v87");
    if (!host) {
      host = document.createElement("div");
      host.id = "jade-ops-notifications-center-v87";
      host.className = "card";
      host.setAttribute("data-jade-adm-sec", "operations");
      host.style.cssText = "direction:rtl; border:1.6px solid #BFDBFE; background:#FFFFFF; margin-bottom:12px;";
      const refNode = pendList ? pendList.closest(".card") : adminWs.firstChild;
      adminWs.insertBefore(host, refNode);
      if (typeof window.__JADE_SYNC_ADMIN_HUB__ === "function") {
        try { window.__JADE_SYNC_ADMIN_HUB__(); } catch (_) {}
      }
    }

    const liveBtn = document.getElementById("jade-adm-appr-btn-v76");
    if (liveBtn && !liveBtn.__v87Hooked) {
      liveBtn.__v87Hooked = true;
      liveBtn.onclick = function () {
        window.jadeJumpToOpsNotificationsV87();
      };
    }

    return host;
  }

  function renderOpsCenterHtml() {
    const host = mountOpsNotificationsCenterDom();
    if (!host) return;

    const d = opsState.data;
    if (!d) {
      host.innerHTML = `<div style="padding:18px;text-align:center;font-weight:800;color:#0A4D9C;">⏳ جاري تحميل الإشعارات المهمة...</div>`;
      return;
    }

    const enabled = d.enabled_types || {};
    const unreadByType = d.unread_by_type || {};
    const countsByType = d.counts_by_type || {};
    const allItems = Array.isArray(d.items) ? d.items : [];

    const filteredItems = allItems.filter((it) => {
      if (opsState.filter === "unread") return Boolean(it.unread);
      if (opsState.filter === "alarms") return it.event_type === "inspection_out_of_spec";
      if (opsState.filter !== "all") return it.event_type === opsState.filter;
      return true;
    });

    const togglesHtml = opsState.showToggles ? `
      <div style="background:#F8FAFE;border:1.5px solid #DCE7F7;border-radius:14px;padding:12px;margin-bottom:12px;">
        <div style="font-size:12.8px;font-weight:900;color:#0F294A;margin-bottom:8px;">⚙️ تخصيص الإشعارات المهمة الـ 5 (تفعيل / إيقاف):</div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${EVENT_META.map((m) => `
            <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#FFFFFF;border:1px solid #E2ECF9;border-radius:10px;padding:8px 11px;cursor:pointer;">
              <div style="display:flex;align-items:center;gap:7px;font-size:12.6px;font-weight:800;color:#0F294A;">
                <span>${m.ico}</span>
                <span>${esc(m.title)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <span style="font-size:11px;color:#64748B;font-weight:700;">(${countsByType[m.type] || 0})</span>
                <input type="checkbox" ${enabled[m.type] !== false ? "checked" : ""} onchange="jadeToggleOpsEventTypeV87('${m.type}', this.checked)" style="width:18px;height:18px;">
              </div>
            </label>
          `).join("")}
        </div>
      </div>
    ` : "";

    const filterPillsHtml = `
      <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:10px;">
        <button type="button" class="jw-mini-photo-btn" style="${opsState.filter === "all" ? "background:#0A4D9C;color:#FFF;border-color:#0A4D9C;" : ""}" onclick="jadeSetOpsFilterV87('all')">الكل (${allItems.length})</button>
        <button type="button" class="jw-mini-photo-btn" style="${opsState.filter === "unread" ? "background:#005CE6;color:#FFF;border-color:#005CE6;" : ""}" onclick="jadeSetOpsFilterV87('unread')">غير مقروء (${d.unread_total || 0})</button>
        <button type="button" class="jw-mini-photo-btn" style="${opsState.filter === "alarms" ? "background:#B91C1C;color:#FFF;border-color:#B91C1C;" : "color:#B91C1C;border-color:#FCA5A5;background:#FEF2F2;"}" onclick="jadeSetOpsFilterV87('alarms')">🚨 إنذارات الفحص (${unreadByType.inspection_out_of_spec || 0})</button>
        ${EVENT_META.slice(0, 4).map((m) => `
          <button type="button" class="jw-mini-photo-btn" style="white-space:nowrap;${opsState.filter === m.type ? "background:#0F294A;color:#FFF;border-color:#0F294A;" : ""}" onclick="jadeSetOpsFilterV87('${m.type}')">${m.ico} ${esc(m.title.replace(/^\d+\.\s*/, ""))}</button>
        `).join("")}
      </div>
    `;

    const itemsHtml = filteredItems.length ? filteredItems.map((it) => {
      const m = EVENT_BY_TYPE[it.event_type] || EVENT_META[0];
      const isAlarm = it.event_type === "inspection_out_of_spec";
      const cardBorder = it.unread ? (isAlarm ? "#EF4444" : m.bd) : "#E2E8F0";
      const cardBg = it.unread ? m.bg : "#F8FAFC";

      let jumpBtn = "";
      if (it.panel_code && it.event_type !== "panel_deleted") {
        jumpBtn = `<button type="button" class="jw-mini-photo-btn" style="background:${isAlarm ? "#B91C1C" : "#005CE6"};color:#FFF;border-color:transparent;" onclick="jadeOpenEventTargetV87('${esc(it.id)}', '${esc(it.panel_code)}', 0, ${isAlarm ? "true" : "false"})">${isAlarm ? "🔍 مراجعة فحص اللوحة" : "فتح اللوحة"}</button>`;
      } else if (it.tr_num) {
        jumpBtn = `<button type="button" class="jw-mini-photo-btn" style="background:#0A4D9C;color:#FFF;border-color:transparent;" onclick="jadeOpenEventTargetV87('${esc(it.id)}', '', ${Number(it.tr_num)}, false)">فتح مخطط مسار محول ${Number(it.tr_num)}</button>`;
      }

      return `
        <div style="border:1.6px solid ${cardBorder};background:${cardBg};border-radius:13px;padding:11px 12px;margin-bottom:8px;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
            <div style="flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span style="font-size:11px;font-weight:900;color:${m.color};background:#FFFFFF;border:1px solid ${m.bd};border-radius:999px;padding:2px 8px;">${m.ico} ${esc(it.title_ar || m.title)}</span>
                ${it.unread ? `<span style="background:#DC2626;color:#FFF;font-size:10px;font-weight:900;padding:1px 7px;border-radius:999px;">جديد</span>` : ""}
              </div>
              <div style="font-size:13.2px;font-weight:900;color:#0F294A;margin-top:5px;">${esc(it.summary_ar)}</div>
              ${it.details_ar ? `<div style="font-size:12px;color:${isAlarm ? "#991B1B" : "#334155"};font-weight:${isAlarm ? "800" : "600"};margin-top:3px;">${esc(it.details_ar)}</div>` : ""}
              <div style="font-size:11px;color:#64748B;margin-top:5px;">👤 بواسطة: <strong>${esc(it.actor_name || "-")}</strong> &nbsp;|&nbsp; 🕒 ${esc(it.created_at_ar || "")}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end;">
              ${jumpBtn}
              ${it.unread ? `<button type="button" class="jw-mini-photo-btn" style="font-size:10.8px;" onclick="jadeMarkOpsNotifV87('mark_one', '${esc(it.id)}')">✓ مقروء</button>` : ""}
            </div>
          </div>
        </div>
      `;
    }).join("") : `
      <div style="text-align:center;padding:22px 12px;background:#F8FAFE;border:1.5px dashed #CBD5E1;border-radius:13px;color:#64748B;font-size:12.8px;font-weight:700;">
        لا توجد إشعارات ضمن هذا التصنيف حالياً.<br>
        <span style="font-size:11.5px;font-weight:500;">يتم هنا تسجيل الإشعارات الـ 5 المهمة فقط (إنشاء لوحة، حذف لوحة، تعديل مسار لوحة، تعديل مخطط محول، وإنذار فحص غير مناسب للمواصفات).</span>
      </div>
    `;

    host.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div>
          <h3 style="margin:0;font-size:15.5px;font-weight:900;color:#0A4D9C;">🔔 مركز الإشعارات المهمة والإنذارات (${d.unread_total || 0} غير مقروء)</h3>
          <div style="font-size:11.5px;color:#475569;margin-top:2px;">مقتصر على الأحداث التشغيلية الـ 5 الأهم فقط لمنع الإزعاج</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="jw-mini-photo-btn" onclick="jadeToggleOpsSettingsDrawerV87()">⚙️ إعداد الـ 5 إشعارات</button>
          ${(d.unread_total > 0) ? `<button type="button" class="jw-mini-photo-btn" onclick="jadeMarkOpsNotifV87('mark_all_read')">✓ تحديد الكل كمقروء</button>` : ""}
          ${(allItems.length > (d.unread_total || 0)) ? `<button type="button" class="jw-mini-photo-btn" onclick="jadeMarkOpsNotifV87('clear_read')">🗑️ مسح المقروء</button>` : ""}
        </div>
      </div>
      ${togglesHtml}
      ${filterPillsHtml}
      <div>${itemsHtml}</div>
    `;
  }

  window.jadeRefreshOpsNotificationsCenterV87 = async function () {
    if (!isAdminNow() || opsState.loading) return;
    mountOpsNotificationsCenterDom();
    opsState.loading = true;
    try {
      const res = await apiJson87("/api/admin/ops-notifications-v87", "GET");
      if (res && res.ok && res.data && res.data.ok) {
        opsState.data = res.data;
        renderOpsCenterHtml();
        if (typeof window.jadeSyncHeaderFromOpsDataV112 === "function") {
          window.jadeSyncHeaderFromOpsDataV112(res.data);
        }
      }
    } catch (_) {
    } finally {
      opsState.loading = false;
    }
  };

  window.jadeToggleOpsSettingsDrawerV87 = function () {
    opsState.showToggles = !opsState.showToggles;
    renderOpsCenterHtml();
  };

  window.jadeSetOpsFilterV87 = function (flt) {
    opsState.filter = flt || "all";
    renderOpsCenterHtml();
  };

  window.jadeToggleOpsEventTypeV87 = async function (evType, isChecked) {
    if (!opsState.data) return;
    const nextMap = Object.assign({}, opsState.data.enabled_types || {});
    nextMap[evType] = Boolean(isChecked);
    opsState.data.enabled_types = nextMap;
    await apiJson87("/api/admin/ops-notifications-v87/settings", "POST", { enabled_types: nextMap });
    await window.jadeRefreshOpsNotificationsCenterV87();
  };

  window.jadeMarkOpsNotifV87 = async function (action, id) {
    await apiJson87("/api/admin/ops-notifications-v87/mark-read", "POST", { action, id: id || "" });
    await window.jadeRefreshOpsNotificationsCenterV87();
    if (typeof window.jadeRefreshHeaderAlertsV112 === "function") {
      window.jadeRefreshHeaderAlertsV112(true);
    }
  };

  window.jadeOpenEventTargetV87 = async function (evId, panelCode, trNum, openMonthlyTab) {
    if (evId) {
      apiJson87("/api/admin/ops-notifications-v87/mark-read", "POST", { action: "mark_one", id: evId }).catch(() => {});
    }
    if (panelCode) {
      if (typeof window.openPanelDetailByCode === "function") {
        await window.openPanelDetailByCode(panelCode);
      } else if (bridge() && typeof bridge().openPanelByCode === "function") {
        await bridge().openPanelByCode(panelCode);
      }
      if (openMonthlyTab) {
        setTimeout(() => {
          const firstTile = document.querySelector("#panel-hub-view .panel-hub-tile");
          if (firstTile) firstTile.click();
          setTimeout(() => {
            if (typeof window.jmlSwitchTechSubTab === "function") window.jmlSwitchTechSubTab("monthly");
          }, 120);
        }, 180);
      }
      return;
    }
    if (trNum && typeof window.openTransformerRoomModal === "function") {
      window.openTransformerRoomModal(Number(trNum));
    }
  };

  function bootV87() {
    applyCard4HubTitleV97();
    if (typeof window.setLang === "function" && !window.setLang.__v97Wrapped) {
      const origSetLang = window.setLang;
      const wrappedLang = function () {
        const r = origSetLang.apply(this, arguments);
        applyCard4HubTitleV97();
        return r;
      };
      wrappedLang.__v97Wrapped = true;
      window.setLang = wrappedLang;
    }
    if (isAdminNow()) {
      window.jadeRefreshOpsNotificationsCenterV87();
    }
    if (typeof window.jadeOpenAdminSection === "function" && !window.jadeOpenAdminSection.__v87Wrapped) {
      const origOpenSec = window.jadeOpenAdminSection;
      const wrappedSec = function (sec) {
        const out = origOpenSec.apply(this, arguments);
        if (sec === "operations") {
          setTimeout(() => window.jadeRefreshOpsNotificationsCenterV87(), 40);
        }
        return out;
      };
      wrappedSec.__v87Wrapped = true;
      window.jadeOpenAdminSection = wrappedSec;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(bootV87, 250));
  } else {
    setTimeout(bootV87, 250);
  }
  window.addEventListener("jade:session-changed", () => setTimeout(bootV87, 250));
  setInterval(() => {
    const tabSet = document.getElementById("tab-settings");
    if (tabSet && !tabSet.classList.contains("hidden") && isAdminNow()) {
      window.jadeRefreshOpsNotificationsCenterV87();
    }
  }, 10000);
})();
