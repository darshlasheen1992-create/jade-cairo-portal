/* JADE CAIRO PANELS - Add & Edit Capabilities Inside All 4 Panel Hub Cards */
(function () {
  "use strict";

  function bridge() { return window.__JADE_BRIDGE__ || null; }
  function appState() { const b = bridge(); return b ? b.getState() : {}; }
  function activePanel() { return (appState() && appState().activePanel) || null; }
  function getMe() {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.me === "function" && window.JADE_RBAC.me()) {
      return window.JADE_RBAC.me();
    }
    const st = appState();
    return (st && st.me) || window.__JADE_ME__ || null;
  }
  function isAdminRole() {
    const me = getMe();
    return Boolean(me && me.role === "admin");
  }
  function hasPerm(perm) {
    const me = getMe();
    if (!me || me.role === "visitor") return false;
    if (me.role === "admin") return true;
    const list = Array.isArray(me.permissions) ? me.permissions : [];
    return list.includes(perm);
  }
  function canPanel() { return hasPerm("edit_all_panels") || hasPerm("add_panel"); }
  function canPhoto() { return hasPerm("edit_all_panels") || hasPerm("photograph_panel"); }
  function canInspectCreate() { return hasPerm("create_inspection") || hasPerm("inspect_panel") || hasPerm("submit_readings"); }
  function canInspectEdit() { return hasPerm("edit_inspection") || hasPerm("inspect_panel"); }
  function canInspect() { return canInspectCreate() || canInspectEdit(); }
  function canMaint() { return hasPerm("create_inspection") || hasPerm("perform_maintenance"); }
  function canFault() { return hasPerm("report_fault"); }
  function canNote() { return hasPerm("add_note"); }
  function rbacStamp() {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.stamp === "function") return window.JADE_RBAC.stamp();
    const me = getMe();
    if (!me) return "anon";
    return [me.role, Array.isArray(me.permissions) ? me.permissions.slice().sort().join(",") : ""].join("|");
  }
  function canEditCards() {
    return canPanel() || canPhoto() || canInspect() || canMaint() || canFault() || canNote();
  }
  async function saveCardRecordMutation(recordType, op, item, editIndex) {
    const p = activePanel();
    if (!p) throw new Error("لم يتم تحديد اللوحة");
    const res = await apiCall("/api/panels/" + encodeURIComponent(p.panel_code) + "/card-record", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ record_type: recordType, op: op || "add", item: item || {}, edit_index: typeof editIndex === "number" ? editIndex : -1 })
    });
    if (!res || !res.ok) {
      const msg = (res && res.data && res.data.error) || ("HTTP " + (res ? res.status : "ERR"));
      throw new Error("تعذر حفظ السجل: " + msg);
    }
    const updated = (res.data && res.data.panel) || null;
    if (updated) {
      const st = appState();
      if (st) {
        st.activePanel = updated;
        if (Array.isArray(st.panels)) {
          const idx = st.panels.findIndex((x) => x.panel_code === p.panel_code);
          if (idx >= 0) st.panels[idx] = updated;
        }
      }
      const b = bridge();
      if (b && b.populatePanel) b.populatePanel(updated);
      if (b && b.refreshOperationalData) b.refreshOperationalData();
    }
    setTimeout(injectAll4CardToolbars, 40);
    return updated;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  async function apiCall(path, opts) {
    const b = bridge();
    if (b && b.apiFetch) {
      const o2 = Object.assign({}, opts || {});
      if (typeof o2.body === "string" && o2.json === undefined) {
        try { o2.json = JSON.parse(o2.body); } catch (_) {}
      }
      return await b.apiFetch(path, o2);
    }
    const r = await fetch(path, opts);
    const d = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data: d };
  }

  async function savePanelPatch(patchPayload) {
    const p = activePanel();
    if (!p) throw new Error("لم يتم تحديد اللوحة");
    const res = await apiCall("/api/panels/" + encodeURIComponent(p.panel_code), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patchPayload)
    });
    if (!res || !res.ok) {
      const msg = (res && res.data && res.data.error) || ("HTTP " + (res ? res.status : "ERR"));
      throw new Error("تعذر حفظ التعديلات: " + msg);
    }
    const updated = (res.data && (res.data.panel || (res.data.panel_code ? res.data : null))) || Object.assign({}, p, patchPayload);
    const st = appState();
    if (st) {
      st.activePanel = updated;
      if (Array.isArray(st.panels)) {
        const idx = st.panels.findIndex((x) => x.panel_code === p.panel_code);
        if (idx >= 0) st.panels[idx] = updated;
      }
    }
    const b = bridge();
    if (b && b.populatePanel) b.populatePanel(updated);
    if (b && b.refreshOperationalData) b.refreshOperationalData();
    setTimeout(injectAll4CardToolbars, 40);
    return updated;
  }

  // Reusable dynamic Sheet Modal for all 4 Cards
  let modalPhotoDraft = null;
  let modalPhotoDraft2 = null;

  function ensureCardModal() {
    let m = document.getElementById("jc-dynamic-modal");
    if (m) return m;
    m = document.createElement("div");
    m.id = "jc-dynamic-modal";
    m.className = "jc-modal-overlay hidden";
    m.innerHTML = `
      <div class="jc-modal-sheet">
        <div class="jc-modal-hdr">
          <h3 id="jc-m-title"></h3>
          <button type="button" class="jw-back-btn" style="width:32px;height:32px;font-size:15px;" onclick="jcCloseModal()">&#10005;</button>
        </div>
        <div class="jc-modal-body">
          <div id="jc-m-err" class="jw-err-banner hidden"></div>
          <div id="jc-m-content"></div>
        </div>
        <div class="jc-modal-ftr">
          <button type="button" class="jw-btn jw-btn-primary" id="jc-m-save-btn">حفظ</button>
          <button type="button" class="jw-btn jw-btn-secondary" onclick="jcCloseModal()">إلغاء</button>
        </div>
      </div>
    `;
    document.body.appendChild(m);
    return m;
  }

  function openCardModal(title, htmlContent, onSaveFn, saveBtnLabel) {
    const m = ensureCardModal();
    modalPhotoDraft = null;
    modalPhotoDraft2 = null;
    document.getElementById("jc-m-title").textContent = title;
    const errBox = document.getElementById("jc-m-err");
    errBox.classList.add("hidden");
    errBox.textContent = "";
    const contentBox = document.getElementById("jc-m-content");
    contentBox.innerHTML = htmlContent;
    if (window.__JW_HYDRATE_IMGS__) window.__JW_HYDRATE_IMGS__(contentBox);
    const saveBtn = document.getElementById("jc-m-save-btn");
    saveBtn.disabled = false;
    saveBtn.textContent = saveBtnLabel || "حفظ";
    saveBtn.onclick = async function () {
      errBox.classList.add("hidden");
      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";
      try {
        await onSaveFn();
        window.jcCloseModal();
      } catch (e) {
        errBox.textContent = e.message || "حدث خطأ أثناء الحفظ";
        errBox.classList.remove("hidden");
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = oldTxt;
      }
    };
    m.classList.remove("hidden");
  }

  window.jcCloseModal = function () {
    const m = document.getElementById("jc-dynamic-modal");
    if (m) m.classList.add("hidden");
  };

  window.jcPickPhoto = async function (inp, slotNum, previewId) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    const prep = await jcCompressPhotoFallbackV150(f);
    if (!prep) return;
    if (slotNum === 2) modalPhotoDraft2 = prep;
    else modalPhotoDraft = prep;
    const prev = document.getElementById(previewId);
    if (prev && prep.dataUrl) {
      prev.innerHTML = `<img src="${esc(prep.dataUrl)}" style="width:100%;height:100%;object-fit:cover;">`;
    }
  };

  async function resolveDraftUpload(draft, existingObj, caption) {
    if (draft && window.__JW_UPLOAD_PHOTO__) {
      return await window.__JW_UPLOAD_PHOTO__(draft, caption);
    }
    return {
      media_id: (existingObj && existingObj.media_id) || "",
      inline_src: (existingObj && existingObj.inline_src) || ""
    };
  }

  function renderImg(obj, st) {
    if (window.__JW_RENDER_IMG__) return window.__JW_RENDER_IMG__(obj, st || "width:100%;height:100%;object-fit:cover;");
    return "";
  }

  // ==================== CARD 1: TECHNICAL SPECS & INSPECTIONS ====================
  window.jcOpenEditSpecsModal = function () {
    if (!canPanel()) return;
    const p = activePanel();
    if (!p) return;
    const sp = p.stage_photos || {};
    openCardModal("تعديل البيانات الفنية والأساسية", `
      <div class="jw-card" style="margin-bottom:10px;">
        <div class="jw-field"><label class="jw-label">اسم اللوحة *</label><input id="jc-sp-name" class="jw-inp" value="${esc(p.name)}"></div>
        <div class="jw-grid-2">
          <div class="jw-field"><label class="jw-label">نوع اللوحة</label>
            <select id="jc-sp-type" class="jw-select" onchange="var ci=document.getElementById('jc-sp-type-custom');if(ci)ci.style.display=(this.value==='__custom_v86__'?'block':'none');">
              ${(() => {
                const stdOpts = [
                  { v: "لوحة رئيسية للمحول", l: "1. لوحة رئيسية للمحول" },
                  { v: "لوحة توزيع داخل غرفة المحول", l: "2. لوحة توزيع داخل غرفة المحول" },
                  { v: "لوحة توزيع خارج غرفة المحول", l: "3. لوحة توزيع خارج غرفة المحول" },
                  { v: "لوحة فرعية", l: "4. لوحة فرعية" }
                ];
                const legMap = {
                  main: "لوحة رئيسية للمحول",
                  "لوحة عمومي المحول": "لوحة رئيسية للمحول",
                  "لوحة توزيع في غرفة المحول": "لوحة توزيع داخل غرفة المحول",
                  distribution: "لوحة توزيع خارج غرفة المحول",
                  sub: "لوحة فرعية"
                };
                const curNorm = legMap[p.panel_type] || p.panel_type || "لوحة فرعية";
                const isStd = stdOpts.some((o) => o.v === curNorm);
                return stdOpts.map((o) => `<option value="${esc(o.v)}" ${curNorm === o.v ? "selected" : ""}>${esc(o.l)}</option>`).join("")
                  + `<option value="__custom_v86__" ${!isStd ? "selected" : ""}>5. أخرى (نوع مخصص)</option>`;
              })()}
            </select>
            <input id="jc-sp-type-custom" class="jw-inp" style="margin-top:6px;display:${["لوحة رئيسية للمحول","لوحة عمومي المحول","main","لوحة توزيع داخل غرفة المحول","لوحة توزيع في غرفة المحول","لوحة توزيع خارج غرفة المحول","distribution","لوحة فرعية","sub"].includes(p.panel_type) ? "none" : "block"};" placeholder="اكتب نوع اللوحة..." value="${["لوحة رئيسية للمحول","لوحة عمومي المحول","main","لوحة توزيع داخل غرفة المحول","لوحة توزيع في غرفة المحول","لوحة توزيع خارج غرفة المحول","distribution","لوحة فرعية","sub"].includes(p.panel_type) ? "" : esc(p.panel_type || "")}">
          </div>
          <div class="jw-field"><label class="jw-label">الموقع / المبنى *</label><input id="jc-sp-hall" class="jw-inp" value="${esc(p.hall)}"></div>
          <div class="jw-field"><label class="jw-label">الدور *</label><input id="jc-sp-floor" class="jw-inp" value="${esc(p.floor)}"></div>
          <div class="jw-field"><label class="jw-label">القسم *</label><input id="jc-sp-dept" class="jw-inp" value="${esc(p.department)}"></div>
        </div>
      </div>
      <div class="jw-card" style="margin-bottom:0;">
        <div class="jw-grid-2">
          <div class="jw-field"><label class="jw-label">الجهد المقنن *</label><input id="jc-sp-volt" class="jw-inp" value="${esc(p.voltage_rating || "400 / 230 فولت")}"></div>
          <div class="jw-field"><label class="jw-label">التيار المقنن</label><input id="jc-sp-amp" class="jw-inp" value="${esc(p.rated_current_a || "")}"></div>
          <div class="jw-field"><label class="jw-label">القاطع الرئيسي *</label><input id="jc-sp-mbrk" class="jw-inp" value="${esc(p.main_breaker_rating || "")}"></div>
          <div class="jw-field"><label class="jw-label">الشركة المصنعة</label><input id="jc-sp-mfg" class="jw-inp" value="${esc(sp.manufacturer || "")}"></div>
          <div class="jw-field"><label class="jw-label">الموديل</label><input id="jc-sp-mod" class="jw-inp" value="${esc(sp.model || "")}"></div>
          <div class="jw-field"><label class="jw-label">المخزن / المنطقة</label><input id="jc-sp-wh" class="jw-inp" value="${esc(cleanOptVal(p.warehouse))}"></div>
        </div>
        <div class="jw-field" style="margin-top:8px;"><label class="jw-label">بيانات الكابل والملاحظات الفنية</label><textarea id="jc-sp-cbl" class="jw-textarea" rows="2">${esc(p.cable_and_description || "")}</textarea></div>
      </div>
    `, async () => {
      const name = document.getElementById("jc-sp-name").value.trim();
      const hall = document.getElementById("jc-sp-hall").value.trim();
      const floor = document.getElementById("jc-sp-floor").value.trim();
      const dept = document.getElementById("jc-sp-dept").value.trim();
      if (!name || !hall || !floor || !dept) throw new Error("يرجى ملء الاسم والموقع والدور والقسم");
      const newSp = Object.assign({}, p.stage_photos || {}, {
        manufacturer: document.getElementById("jc-sp-mfg").value.trim(),
        model: document.getElementById("jc-sp-mod").value.trim()
      });
      const ampVal = document.getElementById("jc-sp-amp").value.trim();
      await savePanelPatch({
        name,
        panel_type: (() => {
          const sv = document.getElementById("jc-sp-type").value;
          if (sv === "__custom_v86__") {
            const cv = (document.getElementById("jc-sp-type-custom") || {}).value || "";
            if (!cv.trim()) throw new Error("يرجى كتابة نوع اللوحة المخصص");
            return cv.trim();
          }
          return sv;
        })(),
        hall, floor, department: dept,
        warehouse: document.getElementById("jc-sp-wh").value.trim(),
        voltage_rating: document.getElementById("jc-sp-volt").value.trim() || "400 / 230 فولت",
        rated_current_a: ampVal,
        main_breaker_rating: document.getElementById("jc-sp-mbrk").value.trim() || ampVal || "قياسي",
        cable_and_description: document.getElementById("jc-sp-cbl").value.trim(),
        stage_photos: (() => {
          const c = Object.assign({}, newSp);
          if (c.panel_thresholds_v87 && !(c.panel_thresholds_v87.customized === true && c.panel_thresholds_v87.updated_at_ar)) {
            delete c.panel_thresholds_v87;
          }
          return c;
        })()
      });
      if (typeof window.jadeClearPanelSpecsCacheV104 === "function") {
        window.jadeClearPanelSpecsCacheV104(p.panel_code);
      }
      if (typeof window.jadeLoadPanelSpecsV87 === "function") {
        window.jadeLoadPanelSpecsV87();
      }
    }, "حفظ التعديلات");
  };

  window.jcOpenCustomSpecModal = function (editIdx) {
    if (!canPanel()) return;
    const p = activePanel();
    if (!p) return;
    const sp = p.stage_photos || {};
    const list = Array.isArray(sp.custom_specs) ? sp.custom_specs.slice() : [];
    const cur = editIdx >= 0 && list[editIdx] ? list[editIdx] : { label: "", value: "" };
    openCardModal(editIdx >= 0 ? "تعديل مواصفة فنية" : "إضافة مواصفة فنية جديدة", `
      <div class="jw-card">
        <div class="jw-field"><label class="jw-label">اسم المواصفة / البند *</label><input id="jc-cs-k" class="jw-inp" placeholder="مثال: درجة الحماية IP / التردد / تيار القصر" value="${esc(cur.label)}"></div>
        <div class="jw-field"><label class="jw-label">القيمة *</label><input id="jc-cs-v" class="jw-inp" placeholder="مثال: IP55 / 50Hz / 36kA" value="${esc(cur.value)}"></div>
      </div>
    `, async () => {
      const k = document.getElementById("jc-cs-k").value.trim();
      const v = document.getElementById("jc-cs-v").value.trim();
      if (!k || !v) throw new Error("يرجى إدخال اسم البند والقيمة");
      if (editIdx >= 0) list[editIdx] = { label: k, value: v };
      else list.push({ label: k, value: v });
      await savePanelPatch({ stage_photos: Object.assign({}, sp, { custom_specs: list }) });
    });
  };

  window.jcDeleteCustomSpec = async function (idx) {
    if (!canPanel()) return;
    const p = activePanel();
    if (!p) return;
    const sp = Object.assign({}, p.stage_photos || {});
    const list = Array.isArray(sp.custom_specs) ? sp.custom_specs.slice() : [];
    list.splice(idx, 1);
    sp.custom_specs = list;
    await savePanelPatch({ stage_photos: sp });
  };

  window.jcOpenInspectionModal = function (editIdx) {
    const p = activePanel();
    if (!p) return;
    const sp = p.stage_photos || {};
    const list = Array.isArray(sp.card_inspections) ? sp.card_inspections.slice() : [];
    const cur = editIdx >= 0 && list[editIdx] ? list[editIdx] : {
      temp_c: "", i_l1: "", i_l2: "", i_l3: "", v_ll: "400", earth_ohm: "", bolts_ok: "سليم", notes: "", media_id: "", inline_src: ""
    };
    const prevImg = renderImg(cur, "width:100%;height:100%;object-fit:cover;") || "&#128247;";
    openCardModal(editIdx >= 0 ? "تعديل سجل الفحص" : "إضافة فحص فني جديد للوحة", `
      <div class="jw-card">
        <div class="jw-grid-2">
          <div class="jw-field"><label class="jw-label">حرارة القاطع (°C)</label><input id="jc-in-temp" type="number" step="0.1" class="jw-inp" placeholder="مثال: 42.5" value="${esc(cur.temp_c)}"></div>
          <div class="jw-field"><label class="jw-label">مقاومة الأرضي (Ω)</label><input id="jc-in-earth" type="number" step="0.01" class="jw-inp" placeholder="مثال: 1.8" value="${esc(cur.earth_ohm)}"></div>
          <div class="jw-field"><label class="jw-label">تيار L1 (A)</label><input id="jc-in-l1" type="number" step="0.1" class="jw-inp" value="${esc(cur.i_l1)}"></div>
          <div class="jw-field"><label class="jw-label">تيار L2 (A)</label><input id="jc-in-l2" type="number" step="0.1" class="jw-inp" value="${esc(cur.i_l2)}"></div>
          <div class="jw-field"><label class="jw-label">تيار L3 (A)</label><input id="jc-in-l3" type="number" step="0.1" class="jw-inp" value="${esc(cur.i_l3)}"></div>
          <div class="jw-field"><label class="jw-label">الجهد المقاس (V)</label><input id="jc-in-vll" type="number" step="0.1" class="jw-inp" value="${esc(cur.v_ll)}"></div>
        </div>
        <div class="jw-field" style="margin-top:8px;">
          <label class="jw-label">حالة ربط المسامير والبسبارات</label>
          <select id="jc-in-bolts" class="jw-select">
            <option value="سليم" ${cur.bolts_ok !== "يحتاج ربط" ? "selected" : ""}>سليم ومربوط جيداً</option>
            <option value="يحتاج ربط" ${cur.bolts_ok === "يحتاج ربط" ? "selected" : ""}>يحتاج إعادة ربط / مراجعة</option>
          </select>
        </div>
        <div class="jw-field"><label class="jw-label">ملاحظات الفحص</label><textarea id="jc-in-notes" class="jw-textarea" rows="2" placeholder="أي ملاحظات أثناء الفحص...">${esc(cur.notes)}</textarea></div>
        <div class="jw-field">
          <label class="jw-label">صورة الفحص (اختياري)</label>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="jw-step-thumb" id="jc-in-prev" style="width:74px;height:58px;">${prevImg}</div>
            <label for="jc-in-file" class="jw-mini-photo-btn" style="padding:8px 12px;">&#128247; إرفاق صورة</label>
            <input id="jc-in-file" type="file" accept="image/*" class="hidden" onchange="jcPickPhoto(this, 1, 'jc-in-prev')">
          </div>
        </div>
      </div>
    `, async () => {
      const up = await resolveDraftUpload(modalPhotoDraft, cur, "فحص لوحة " + p.panel_code);
      const item = {
        date: cur.date || new Date().toLocaleString("ar-EG"),
        temp_c: document.getElementById("jc-in-temp").value.trim(),
        earth_ohm: document.getElementById("jc-in-earth").value.trim(),
        i_l1: document.getElementById("jc-in-l1").value.trim(),
        i_l2: document.getElementById("jc-in-l2").value.trim(),
        i_l3: document.getElementById("jc-in-l3").value.trim(),
        v_ll: document.getElementById("jc-in-vll").value.trim(),
        bolts_ok: document.getElementById("jc-in-bolts").value,
        notes: document.getElementById("jc-in-notes").value.trim(),
        media_id: up.media_id,
        inline_src: up.inline_src
      };
      if (editIdx >= 0) list[editIdx] = item;
      else {
        list.unshift(item);
        // Also sync to backend InspectionRecord table
        apiCall("/api/panels/" + encodeURIComponent(p.panel_code) + "/card-record", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ record_type: "inspection", item })
        }).catch(() => {});
      }
      await savePanelPatch({ stage_photos: Object.assign({}, sp, { card_inspections: list }) });
    }, "حفظ الفحص");
  };

  window.jcDeleteInspection = async function (idx) {
    const p = activePanel();
    if (!p) return;
    const sp = Object.assign({}, p.stage_photos || {});
    const list = Array.isArray(sp.card_inspections) ? sp.card_inspections.slice() : [];
    list.splice(idx, 1);
    sp.card_inspections = list;
    await savePanelPatch({ stage_photos: sp });
  };


  // ================= MONTHLY 6-POINT INSPECTION LOGBOOK (WITH PHOTO PER POINT) =================
  const ARABIC_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const SIX_POINTS_META = [
    { key: "temp",    num: 1, title: "فحص درجة الحرارة",   ico: "🌡️", photoLbl: "صورة فحص الحرارة" },
    { key: "ampere",  num: 2, title: "فحص الأمبير (A~)",    ico: "⚡", photoLbl: "صورة فحص الأمبير" },
    { key: "voltage", num: 3, title: "فحص الفولت (380V~)", ico: "🔌", photoLbl: "صورة فحص الفولت" },
    { key: "neutral", num: 4, title: "فحص النيوترال (220V~)", ico: "⚖️", photoLbl: "صورة فحص النيوترال" },
    { key: "earth",   num: 5, title: "فحص الإيرث والتأريض", ico: "🌍", photoLbl: "صورة فحص الإيرث" },
    { key: "bolts",   num: 6, title: "تربيط المسامير والبسبارات", ico: "🔩", photoLbl: "صورة فحص التربيط" }
  ];

  let jmlPointPhotoDrafts = {};
  let jmlBoltState = { l1: true, l2: true, l3: true, n: true, pe: true };
  const FIELD_PHOTOS_META = [
    { key: "temp_c",    point: "temp",    label: "شاشة الحرارة (°C)",    legacy: "temp" },
    { key: "amp_l1",    point: "ampere",  label: "شاشة قياس L1 (A)",     legacy: "ampere" },
    { key: "amp_l2",    point: "ampere",  label: "شاشة قياس L2 (A)",     legacy: null },
    { key: "amp_l3",    point: "ampere",  label: "شاشة قياس L3 (A)",     legacy: null },
    { key: "v_l12",     point: "voltage", label: "شاشة قياس L1-L2",      legacy: "voltage" },
    { key: "v_l13",     point: "voltage", label: "شاشة قياس L1-L3",      legacy: null },
    { key: "v_l32",     point: "voltage", label: "شاشة قياس L3-L2",      legacy: null },
    { key: "v_l1n",     point: "neutral", label: "شاشة قياس L1-N",       legacy: "neutral" },
    { key: "v_l2n",     point: "neutral", label: "شاشة قياس L2-N",       legacy: null },
    { key: "v_l3n",     point: "neutral", label: "شاشة قياس L3-N",       legacy: null },
    { key: "v_le",      point: "earth",   label: "شاشة قياس L-E",        legacy: "earth" },
    { key: "v_ne",      point: "earth",   label: "شاشة قياس N-E",        legacy: null },
    { key: "earth_ohm", point: "earth",   label: "شاشة قياس المقاومة Ω", legacy: null },
    { key: "bolts",     point: "bolts",   label: "حالة الربط / البسبارات", legacy: null }
  ];

  function getPointPhotoList(photosObj, pointKey) {
    const out = [];
    const seen = new Set();
    const ph = photosObj || {};
    FIELD_PHOTOS_META.filter((f) => f.point === pointKey).forEach((f) => {
      const obj = ph[f.key] || (f.legacy ? ph[f.legacy] : null);
      if (obj && (obj.media_id || obj.inline_src)) {
        const sig = obj.media_id || obj.inline_src;
        if (!seen.has(sig)) {
          seen.add(sig);
          out.push({ label: f.label, obj });
        }
      }
    });
    if (!out.length && ph[pointKey] && (ph[pointKey].media_id || ph[pointKey].inline_src)) {
      out.push({ label: pointKey, obj: ph[pointKey] });
    }
    return out;
  }

  function countAllMonthlyPhotos(photosObj) {
    const seen = new Set();
    const ph = photosObj || {};
    Object.values(ph).forEach((obj) => {
      if (obj && (obj.media_id || obj.inline_src)) {
        seen.add(obj.media_id || obj.inline_src);
      }
    });
    return seen.size;
  }

  const jmlExpandedIds = {};
  let jmlActiveTechSubTab = "tech";
  window.jmlSwitchTechSubTab = function (tab) {
    if (tab === "specs87") {
      if (typeof window.openPanelHubSection === "function") window.openPanelHubSection("maint");
      if (typeof window.jcSwitchCard4LogTabV94 === "function") window.jcSwitchCard4LogTabV94("alarms");
      return;
    }
    jmlActiveTechSubTab = (tab === "monthly") ? "monthly" : "tech";
    const pTech = document.getElementById("jml-pane-tech");
    const pMon = document.getElementById("jml-pane-monthly");
    const bTech = document.getElementById("jml-tab-btn-tech");
    const bMon = document.getElementById("jml-tab-btn-monthly");
    if (pTech) pTech.style.display = jmlActiveTechSubTab === "tech" ? "block" : "none";
    if (pMon) pMon.style.display = jmlActiveTechSubTab === "monthly" ? "block" : "none";
    if (bTech) bTech.classList.toggle("active", jmlActiveTechSubTab === "tech");
    if (bMon) bMon.classList.toggle("active", jmlActiveTechSubTab === "monthly");
  };

  function formatInspectionDateTime(raw) {
    if (!raw) return "-";
    const s = String(raw).trim();
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime()) && /T|\d{4}-\d{2}-\d{2}/.test(s)) {
      try {
        return dt.toLocaleString("ar-EG", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
      } catch (_) {}
    }
    return s;
  }

  function currentYearMonthStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${d.getFullYear()}-${m}`;
  }

  function formatArabicMonthLabel(ym) {
    if (!ym || !ym.includes("-")) return ym || "";
    const parts = ym.split("-");
    const y = parts[0];
    const mIdx = parseInt(parts[1], 10) - 1;
    const mName = ARABIC_MONTHS[mIdx] || parts[1];
    return `فحص شهر ${mName} ${y}`;
  }

  function getPanelMonthlyLogs(p) {
    const sp = (p && p.stage_photos) || {};
    if (Array.isArray(sp.monthly_inspections) && sp.monthly_inspections.length) {
      return sp.monthly_inspections;
    }
    // Migrate any earlier card_inspections seamlessly if present
    if (Array.isArray(sp.card_inspections) && sp.card_inspections.length) {
      return sp.card_inspections.map((old, i) => ({
        id: "leg_" + i,
        month_ym: currentYearMonthStr(),
        month_label: "فحص سابق",
        created_at: old.date || "",
        inspector: "",
        temp_c: old.temp_c || "",
        amp_l1: old.i_l1 || "", amp_l2: old.i_l2 || "", amp_l3: old.i_l3 || "",
        v_l12: old.v_ll || "", v_l13: "", v_l32: "",
        v_l1n: "", v_l2n: "", v_l3n: "",
        v_le: "", v_ne: "", earth_ohm: old.earth_ohm || "",
        bolts: { l1: old.bolts_ok !== "يحتاج ربط", l2: true, l3: true, n: true, pe: true },
        notes: old.notes || "",
        photos: { temp: { media_id: old.media_id || "", inline_src: old.inline_src || "" } }
      }));
    }
    return [];
  }

  window.jmlToggleSpecsCollapse = function () {
    const el = document.getElementById("jml-specs-collapsible");
    if (el) el.classList.toggle("hidden");
  };

  window.jmlToggleLogExpand = function (recId) {
    jmlExpandedIds[recId] = !jmlExpandedIds[recId];
    injectAll4CardToolbars();
  };

  function ensureLightbox() {
    let lb = document.getElementById("jml-photo-lightbox");
    if (lb) return lb;
    lb = document.createElement("div");
    lb.id = "jml-photo-lightbox";
    lb.className = "jml-lightbox hidden";
    lb.onclick = function () { lb.classList.add("hidden"); };
    lb.innerHTML = `
      <div style="color:#FFF;font-weight:800;font-size:14.5px;margin-bottom:10px;" id="jml-lb-caption"></div>
      <img id="jml-lb-img" alt="">
      <button type="button" class="jw-btn jw-btn-secondary" style="margin-top:14px;min-width:130px;" onclick="document.getElementById('jml-photo-lightbox').classList.add('hidden')">إغلاق</button>
    `;
    document.body.appendChild(lb);
    return lb;
  }

  window.jmlZoomPhoto = function (srcOrMediaId, caption) {
    if (!srcOrMediaId) return;
    const lb = ensureLightbox();
    document.getElementById("jml-lb-caption").textContent = caption || "";
    const img = document.getElementById("jml-lb-img");
    if (srcOrMediaId.startsWith("data:") || srcOrMediaId.startsWith("http") || srcOrMediaId.startsWith("/")) {
      img.src = srcOrMediaId;
    } else {
      img.removeAttribute("data-loaded");
      img.setAttribute("data-media-id", srcOrMediaId);
      if (window.__JW_HYDRATE_IMGS__) window.__JW_HYDRATE_IMGS__(lb);
    }
    lb.classList.remove("hidden");
  };

  function hasPointWarning(rec) {
    const t = parseFloat(rec.temp_c);
    if (!isNaN(t) && t >= 70) return true;
    const vn = [rec.v_l1n, rec.v_l2n, rec.v_l3n].map(parseFloat).filter((x) => !isNaN(x));
    if (vn.some((v) => v < 195 || v > 250)) return true;
    if (vn.length >= 2 && (Math.max(...vn) - Math.min(...vn) > 18)) return true;
    const eOhm = parseFloat(rec.earth_ohm);
    if (!isNaN(eOhm) && eOhm > 5) return true;
    const b = rec.bolts || {};
    if (b.l1 === false || b.l2 === false || b.l3 === false || b.n === false || b.pe === false) return true;
    return false;
  }

    function jcCurrentMeV79() {
    if (typeof getMe === "function") {
      const m0 = getMe();
      if (m0 && (m0.id || m0.user_id || m0.username)) return m0;
    }
    const rbacMe = window.JADE_RBAC && typeof window.JADE_RBAC.me === "function" ? window.JADE_RBAC.me() : null;
    if (rbacMe && (rbacMe.id || rbacMe.user_id || rbacMe.username)) return rbacMe;
    const st = appState();
    return (st && st.me) || null;
  }

  function jcIsStrictAuthorV79(rec) {
    // التعديل حصري للحساب الذي أنشأ السجل فقط (حتى الأدمن لا يعدل سجل حساب آخر)
    if (!rec || typeof rec !== "object") return false;
    const me = jcCurrentMeV79();
    if (!me) return false;
    const myId = String(me.id || me.user_id || "").trim();
    const myUn = String(me.username || "").trim().toLowerCase();
    const recId = String(rec.recorded_by_user_id || rec.reported_by_user_id || rec.created_by_user_id || "").trim();
    const recUn = String(rec.recorded_by_username || rec.username || "").trim().toLowerCase();
    if (recId && myId) return recId === myId;
    if (recUn && myUn) return recUn === myUn;
    return false;
  }

  function jcCanDeleteRecV79(rec) {
    return isAdminRole() || jcIsStrictAuthorV79(rec);
  }

  function jcFormatAuthorLineV79(rec, roleLabel) {
    if (!rec || typeof rec !== "object") return "";
    const disp = String(rec.recorded_by_name || rec.created_by_name || rec.inspector || rec.recorded_by_username || "").trim();
    const un = String(rec.recorded_by_username || "").trim();
    if (!disp && !un) return "";
    const handle = (un && !disp.toLowerCase().includes(un.toLowerCase())) ? ` (@${un})` : "";
    return `<div style="font-size:12px;color:#0F294A;font-weight:700;margin-bottom:4px;">&#128100; ${roleLabel}: <span style="color:#004AAD;">${esc(disp || un)}${esc(handle)}</span></div>`;
  }

  function renderMonthlyLogEntryCard(rec, idx, editable, isAdmin) {
    const recId = rec.id || ("idx_" + idx);
    const expanded = Boolean(jmlExpandedIds[recId]);
    const accDisplay = String(
      rec.recorded_by_name ||
      rec.created_by_name ||
      rec.inspector ||
      rec.recorded_by_username ||
      rec.username ||
      "-"
    ).trim();
    const accHandle = rec.recorded_by_username && !accDisplay.includes(rec.recorded_by_username)
      ? ` (@${rec.recorded_by_username})`
      : "";
    const dtDisplay = formatInspectionDateTime(rec.created_at || rec.inspected_at || "");
    const warn = hasPointWarning(rec);
    const photos = rec.photos || {};

    const hasVal = (v) => v !== "" && v != null && String(v).trim() !== "" && String(v).trim() !== "-";
    const fmt3 = (a, b, c, u) => ([a, b, c].some(hasVal)
      ? `${hasVal(a) ? a : "-"} / ${hasVal(b) ? b : "-"} / ${hasVal(c) ? c : "-"} ${u}`
      : "");
    const bObj = rec.bolts || {};
    const hasExplicitBolts = rec.bolts && typeof rec.bolts === "object" && Object.keys(rec.bolts).length > 0;
    const boltsAllOk = !(bObj.l1 === false || bObj.l2 === false || bObj.l3 === false || bObj.n === false || bObj.pe === false);

    const earthParts = [];
    if (hasVal(rec.v_le)) earthParts.push(`L-E: ${rec.v_le}V`);
    if (hasVal(rec.v_ne)) earthParts.push(`N-E: ${rec.v_ne}V`);
    if (hasVal(rec.earth_ohm)) earthParts.push(`${rec.earth_ohm} Ω`);

    const ptValues = {
      temp:    hasVal(rec.temp_c) ? `${rec.temp_c} °C` : "",
      ampere:  fmt3(rec.amp_l1, rec.amp_l2, rec.amp_l3, "A"),
      voltage: fmt3(rec.v_l12, rec.v_l13, rec.v_l32, "V"),
      neutral: fmt3(rec.v_l1n, rec.v_l2n, rec.v_l3n, "V"),
      earth:   earthParts.join(" | "),
      bolts:   hasExplicitBolts ? (boltsAllOk ? "جميع المسامير سليمة ✓" : "يوجد مسمار يحتاج تربيط ⚠️") : ""
    };

    const photoCount = countAllMonthlyPhotos(photos);

    // عرض البنود التي تحتوي قراءة فعلية أو صورة مرفقة فقط
    const activePointsMeta = SIX_POINTS_META.filter((m) => {
      const listPh = getPointPhotoList(photos, m.key);
      return Boolean(ptValues[m.key]) || listPh.length > 0;
    });

    const miniGridHtml = activePointsMeta.map((m) => {
      const listPh = getPointPhotoList(photos, m.key);
      const hasPh = listPh.length > 0;
      const dispVal = ptValues[m.key] || `مرفق صورة (${listPh.length})`;
      return `<div class="jml-pt-pill">
        <div class="jml-pt-pill-hdr">
          <span>${m.ico} ${esc(m.title)}</span>
          ${hasPh ? `<span style="color:#005CE6;" title="توجد صور شاشة القياس">&#128247; ${listPh.length}</span>` : ""}
        </div>
        <div class="jml-pt-pill-val">${esc(dispVal)}</div>
      </div>`;
    }).join("");

    let expandedHtml = "";
    if (expanded) {
      expandedHtml = `<div class="jml-pt-details">` +
        (activePointsMeta.length ? activePointsMeta.map((m, visIdx) => {
          const listPh = getPointPhotoList(photos, m.key);
          const dispVal = ptValues[m.key] || "تم إرفاق صورة الفحص";
          const thumbsHtml = listPh.length
            ? `<div class="jml-pt-thumbs-wrap">` + listPh.map((item) => {
                const zoomArg = item.obj.inline_src || item.obj.media_id || "";
                return `<div class="jml-pt-thumb-chip" onclick="jmlZoomPhoto('${esc(zoomArg)}', '${esc(item.label + " - " + (rec.month_label || ""))}')">
                  <div class="jml-pt-photo-thumb">${renderImg(item.obj)}</div>
                  <span>${esc(item.label.replace("شاشة قياس ", "").replace("شاشة ", ""))}</span>
                </div>`;
              }).join("") + `</div>`
            : "";
          return `<div class="jml-pt-detail-row" style="flex-wrap:wrap;gap:8px;">
            <div style="flex:1;min-width:140px;">
              <div style="font-size:12.6px;font-weight:800;color:#004AAD;margin-bottom:3px;">${visIdx + 1}. ${m.ico} ${esc(m.title)}</div>
              <div style="font-size:13px;font-weight:800;color:#0F294A;" dir="ltr">${esc(dispVal)}</div>
            </div>
            ${thumbsHtml}
          </div>`;
        }).join("") : `<div style="font-size:12.5px;color:#64748B;padding:8px 10px;text-align:center;">لا توجد قراءات مسجلة في هذا السجل</div>`) +
        (rec.notes ? `<div style="background:#FFF;border:1px solid #E2ECF9;border-radius:10px;padding:9px 11px;font-size:12.5px;color:#1E293B;"><strong>&#128221; ملاحظات الفحص:</strong> ${esc(rec.notes)}</div>` : "") +
      `</div>`;
    }

    const specViolations = Array.isArray(rec.spec_violations) ? rec.spec_violations : [];
    const hasSpecAlarm = Boolean(rec.spec_alarm || specViolations.length > 0);
    const specAlarmBanner = specViolations.length
      ? `<div style="margin-top:9px;background:#FEF2F2;border:1.5px solid #FCA5A5;border-radius:11px;padding:8px 11px;font-size:12px;color:#991B1B;">
           <div style="font-weight:900;margin-bottom:3px;">🚨 إنذار فحص غير مناسب لمواصفات اللوحة:</div>
           <ul style="margin:0;padding-right:16px;line-height:1.55;font-weight:700;">${specViolations.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>
         </div>`
      : "";
    const statusCircleStyle = hasSpecAlarm
      ? "width:56px;height:56px;border-radius:50%;background:#FEE2E2;border:2px solid #EF4444;color:#B91C1C;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10.8px;font-weight:900;line-height:1.2;flex-shrink:0;"
      : (warn
      ? "width:54px;height:54px;border-radius:50%;background:#FEF3C7;border:1.5px solid #FCD34D;color:#B45309;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11.5px;font-weight:900;line-height:1.25;flex-shrink:0;"
      : "width:54px;height:54px;border-radius:50%;background:#DCFCE7;border:1.5px solid #BBF7D0;color:#15803D;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12.5px;font-weight:900;line-height:1.25;flex-shrink:0;");

    const innerBodyHtml = expanded ? `
      <div class="jml-accordion-body-v77" style="margin-top:12px;padding-top:12px;border-top:1.5px dashed #DCE7F7;">
        ${((editable && jcIsStrictAuthorV79(rec)) || isAdmin) ? `
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;background:#F8FAFE;padding:7px 10px;border-radius:10px;border:1px solid #E2ECF9;">
            <span style="font-size:12px;font-weight:800;color:#334155;">تفاصيل بنود الفحص المسجلة (${activePointsMeta.length})</span>
            <div class="jw-icon-btns" style="display:flex;gap:6px;">
              ${(editable && jcIsStrictAuthorV79(rec)) ? `<button type="button" class="jw-icon-btn edit" style="width:32px;height:32px;" title="تعديل الفحص" onclick="event.stopPropagation(); jmlOpenMonthlyInspectionModal(${idx})">&#9998;</button>` : ""}
              ${isAdmin ? `<button type="button" class="jw-icon-btn del" style="width:32px;height:32px;" title="حذف الفحص" onclick="event.stopPropagation(); jmlDeleteMonthlyInspection('${esc(recId)}', ${idx})">&#128465;</button>` : ""}
            </div>
          </div>
        ` : ""}
        <div class="jml-pts-mini-grid">${miniGridHtml}</div>
        ${expandedHtml}
      </div>
    ` : "";

    return `<div class="jml-entry-card ${(warn || hasSpecAlarm) ? "warn" : ""}" style="padding:14px 15px;border-radius:16px;transition:box-shadow 0.15s ease;${expanded ? "border-color:#93C5FD;box-shadow:0 6px 18px rgba(0,74,173,0.09);" : ""}">
      <div class="jml-entry-top" role="button" tabindex="0"
           onclick="jmlToggleLogExpand('${esc(recId)}')"
           style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:12px;user-select:none;-webkit-tap-highlight-color:transparent;">
        <div style="flex:1;min-width:0;">
          <div class="jml-month-title" style="display:flex;align-items:center;gap:6px;font-size:16px;font-weight:900;color:#0F294A;">
            <span>&#128197; ${esc(rec.month_label || formatArabicMonthLabel(rec.month_ym) || "فحص شهري")}</span>
            <span style="font-size:12px;color:#005CE6;margin-inline-start:4px;">${expanded ? "&#9652;" : "&#9662;"}</span>
          </div>
          <div class="jml-meta-sub" style="display:flex;flex-direction:column;gap:3px;margin-top:6px;font-size:12.5px;color:#475569;">
            <div>&#128339; <strong>وقت وتاريخ الفحص:</strong> ${esc(dtDisplay)}</div>
            <div>&#128100; <strong>اسم الحساب:</strong> ${esc(accDisplay)}${esc(accHandle)}</div>
            ${photoCount ? `<div style="color:#005CE6;font-weight:700;font-size:11.8px;">&#128247; مرفق (${photoCount}) صور قياس — ${expanded ? "اضغط لطي التفاصيل" : "اضغط لعرض التفاصيل"}</div>` : `<div style="color:#64748B;font-size:11.5px;">${expanded ? "اضغط لطي تفاصيل الفحص" : "اضغط لعرض القراءات والتفاصيل"}</div>`}
          </div>
        </div>
        <div style="${statusCircleStyle}">
          <span>${hasSpecAlarm ? "&#128680;" : (warn ? "&#9888;" : "&#10003;")}</span>
          <span>${hasSpecAlarm ? "مخالف" : (warn ? "مراجعة" : "سليم")}</span>
        </div>
      </div>
      ${specAlarmBanner}
      ${innerBodyHtml}
    </div>`;
  }

  function setCapturedPointPhoto(ptKey, prep) {
    if (!prep || !prep.dataUrl) return;
    prep.capture_source = "in_app_camera";
    prep.captured_at = new Date().toISOString();
    jmlPointPhotoDrafts[ptKey] = prep;
    const prev = document.getElementById("jml-prev-" + ptKey);
    if (prev) {
      prev.innerHTML = `<img src="${esc(prep.dataUrl)}" style="width:100%;height:100%;object-fit:cover;">`;
    }
  }

  window.jmlOpenLiveCamera = async function (ptKey, labelTxt) {
    const title = labelTxt || "تصوير شاشة القياس";
    const existing = document.getElementById("jml-live-cam-modal");
    if (existing) existing.remove();

    // Strict live camera only: try navigator.mediaDevices.getUserMedia first
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // Fallback strictly with capture="environment" (camera-only, no gallery attribute)
      const camInp = document.createElement("input");
      camInp.type = "file";
      camInp.accept = "image/*";
      camInp.setAttribute("capture", "environment");
      camInp.onchange = async function () {
        const f = camInp.files && camInp.files[0];
        if (!f || !window.__JW_COMPRESS_IMG__) return;
        const prep = await window.__JW_COMPRESS_IMG__(f);
        setCapturedPointPhoto(ptKey, prep);
      };
      camInp.click();
      return;
    }

    let activeStream = null;
    const overlay = document.createElement("div");
    overlay.id = "jml-live-cam-modal";
    overlay.className = "jml-cam-overlay";
    overlay.innerHTML = `
      <div class="jml-cam-card">
        <div class="jml-cam-hdr">
          <span>&#128247; ${esc(title)} (كاميرا التطبيق فقط)</span>
          <button type="button" id="jml-cam-close-top" style="background:transparent;border:none;color:#FFF;font-size:18px;font-weight:900;cursor:pointer;">&times;</button>
        </div>
        <div class="jml-cam-view">
          <video id="jml-cam-video" autoplay playsinline muted></video>
          <div class="jml-cam-frame"></div>
          <div id="jml-cam-err" style="display:none;position:absolute;inset:0;background:rgba(15,23,42,0.9);padding:18px;text-align:center;color:#FCA5A5;font-size:13px;font-weight:700;align-items:center;justify-content:center;flex-direction:column;gap:10px;"></div>
        </div>
        <div style="padding:8px 14px 0;font-size:11.5px;color:#93C5FD;text-align:center;">
          وجّه الكاميرا مباشرة نحو شاشة القياس — الرفع من معرض الهاتف غير مسموح
        </div>
        <div class="jml-cam-actions">
          <button type="button" id="jml-cam-snap" class="btn btn-blue" style="flex:1;padding:11px;font-weight:900;font-size:14px;">&#128248; التقاط الصورة</button>
          <button type="button" id="jml-cam-cancel" class="btn btn-outline" style="color:#FFF;border-color:#475569;padding:11px 16px;">إلغاء</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    function stopAndClose() {
      if (activeStream) {
        try { activeStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
        activeStream = null;
      }
      overlay.remove();
    }

    document.getElementById("jml-cam-close-top").onclick = stopAndClose;
    document.getElementById("jml-cam-cancel").onclick = stopAndClose;

    const videoEl = document.getElementById("jml-cam-video");
    const errEl = document.getElementById("jml-cam-err");
    const snapBtn = document.getElementById("jml-cam-snap");

    try {
      activeStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      videoEl.srcObject = activeStream;
      await videoEl.play();
    } catch (e) {
      snapBtn.disabled = true;
      errEl.style.display = "flex";
      errEl.innerHTML = `
        <div>تعذّر فتح الكاميرا داخل التطبيق.<br>يرجى السماح بصلاحية الكاميرا للمتصفح ثم المحاولة مجدداً.</div>
        <button type="button" id="jml-cam-native-fallback" class="btn btn-blue" style="font-size:12.5px;padding:8px 14px;">&#128247; فتح كاميرا الهاتف مباشرة</button>
      `;
      const fb = document.getElementById("jml-cam-native-fallback");
      if (fb) {
        fb.onclick = () => {
          stopAndClose();
          const camInp = document.createElement("input");
          camInp.type = "file";
          camInp.accept = "image/*";
          camInp.setAttribute("capture", "environment");
          camInp.onchange = async function () {
            const f = camInp.files && camInp.files[0];
            if (!f || !window.__JW_COMPRESS_IMG__) return;
            const prep = await window.__JW_COMPRESS_IMG__(f);
            setCapturedPointPhoto(ptKey, prep);
          };
          camInp.click();
        };
      }
      return;
    }

    snapBtn.onclick = async function () {
      if (!videoEl.videoWidth || !videoEl.videoHeight) return;
      const canvas = document.createElement("canvas");
      const maxW = 1280;
      const scale = Math.min(1, maxW / videoEl.videoWidth);
      canvas.width = Math.round(videoEl.videoWidth * scale);
      canvas.height = Math.round(videoEl.videoHeight * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      canvas.toBlob(async (blob) => {
        let prep = { dataUrl, file: blob ? new File([blob], `${ptKey}_${Date.now()}.jpg`, { type: "image/jpeg" }) : null };
        if (blob && window.__JW_COMPRESS_IMG__) {
          try {
            prep = await window.__JW_COMPRESS_IMG__(prep.file);
          } catch (_) {}
        }
        setCapturedPointPhoto(ptKey, prep);
        stopAndClose();
      }, "image/jpeg", 0.85);
    };
  };

  window.jmlToggleBolt = function (bKey, el) {
    jmlBoltState[bKey] = !jmlBoltState[bKey];
    const ok = jmlBoltState[bKey];
    el.classList.toggle("bad", !ok);
    el.innerHTML = `${bKey.toUpperCase()} ${ok ? "&#10003;" : "&#10007;"}`;
  };

  window.jmlCheckNeutralLive = function () {
    const vals = ["jml-v-l1n", "jml-v-l2n", "jml-v-l3n"]
      .map((id) => parseFloat((document.getElementById(id) || {}).value))
      .filter((n) => !isNaN(n));
    const box = document.getElementById("jml-neutral-alert");
    if (!box) return;
    const bad = vals.some((v) => v < 195 || v > 250) || (vals.length >= 2 && (Math.max(...vals) - Math.min(...vals) > 18));
    box.classList.toggle("hidden", !bad);
  };

  function buildPointPhotoWidget(ptKey, labelTxt, existingPhotoObj) {
    const allowUpload = canInspect() || canPhoto();
    const hasImg = Boolean(existingPhotoObj && (existingPhotoObj.media_id || existingPhotoObj.inline_src));
    if (!allowUpload) {
      if (!hasImg) return "";
      return `<div class="jml-pt-photo-bar">
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="jw-step-thumb" id="jml-prev-${ptKey}" style="width:66px;height:52px;">${renderImg(existingPhotoObj)}</div>
          <span style="font-size:11.6px;color:#475569;font-weight:700;">${esc(labelTxt)}</span>
        </div>
      </div>`;
    }
    const imgHtml = renderImg(existingPhotoObj) || "&#128247;";
    return `<div class="jml-pt-photo-bar">
      <div style="display:flex;align-items:center;gap:8px;">
        <div class="jw-step-thumb" id="jml-prev-${ptKey}" style="width:66px;height:52px;">${imgHtml}</div>
        <span style="font-size:11.6px;color:#475569;font-weight:700;">${esc(labelTxt)}</span>
      </div>
      <button type="button" class="jw-mini-photo-btn jml-pt-photo-pick-btn" style="padding:7px 11px;font-size:11.8px;white-space:nowrap;" onclick="jmlOpenLiveCamera('${ptKey}', '${esc(labelTxt)}')">&#128247; تصوير شاشة القياس</button>
    </div>`;
  }

  function buildMiniFieldPhotoSlot(ptKey, existingPhotoObj) {
    const allowUpload = canInspect() || canPhoto();
    const imgHtml = renderImg(existingPhotoObj) || "&#128247;";
    if (!allowUpload) {
      const hasImg = Boolean(existingPhotoObj && (existingPhotoObj.media_id || existingPhotoObj.inline_src));
      return hasImg ? `<div class="jml-mini-screen-bar"><div class="jml-mini-screen-thumb" id="jml-prev-${ptKey}">${imgHtml}</div></div>` : "";
    }
    return `<div class="jml-mini-screen-bar">
      <div class="jml-mini-screen-thumb" id="jml-prev-${ptKey}">${imgHtml}</div>
      <button type="button" class="jml-mini-screen-btn" onclick="jmlOpenLiveCamera('${ptKey}', 'تصوير شاشة القياس')">&#128247; تصوير الشاشة</button>
    </div>`;
  }

  window.jmlOpenMonthlyInspectionModal = function (editIdx) {
    if (editIdx >= 0 ? !canInspectEdit() : !canInspectCreate()) return;
    const p = activePanel();
    if (!p) return;
    const logs = getPanelMonthlyLogs(p);
    if (editIdx >= 0 && logs[editIdx] && !jcIsStrictAuthorV79(logs[editIdx])) {
      toast("لا يمكن تعديل الفحص الشهري إلا بواسطة الحساب الذي قام بتسجيله");
      return;
    }
    const me = jcCurrentMeV79() || {};
    const defaultInspector = me.display_name || me.username || "";

    const cur = (editIdx >= 0 && logs[editIdx]) ? logs[editIdx] : {
      id: "mi_" + Date.now(),
      month_ym: currentYearMonthStr(),
      inspector: defaultInspector,
      temp_c: "",
      amp_l1: "", amp_l2: "", amp_l3: "",
      v_l12: "", v_l13: "", v_l32: "",
      v_l1n: "", v_l2n: "", v_l3n: "",
      v_le: "", v_ne: "", earth_ohm: "",
      bolts: { l1: true, l2: true, l3: true, n: true, pe: true },
      notes: "",
      photos: {}
    };

    jmlPointPhotoDrafts = {};
    jmlBoltState = Object.assign({ l1: true, l2: true, l3: true, n: true, pe: true }, cur.bolts || {});
    const phs = cur.photos || {};

    const formHtml = `
      <div class="jml-form-pt" style="background:#EFF6FF;border-color:#BFDBFE;">
        <div class="jw-grid-2">
          <div class="jw-field">
            <label class="jw-label">شهر الفحص الدوري *</label>
            <input id="jml-month-ym" type="month" class="jw-inp" value="${esc(cur.month_ym || currentYearMonthStr())}">
          </div>
          <div class="jw-field">
            <label class="jw-label">القائم بالفحص</label>
            <input id="jml-inspector" type="text" class="jw-inp" placeholder="اسم المهندس / الفني" value="${esc(cur.inspector || defaultInspector)}">
          </div>
        </div>
      </div>

      <!-- 1. درجة الحرارة -->
      <div class="jml-form-pt">
        <div class="jml-form-pt-hdr">
          <span class="jml-form-pt-title">1. &#127777;&#65039; فحص درجة الحرارة (°C)</span>
        </div>
        <input id="jml-temp-c" type="number" step="0.1" class="jw-inp" dir="ltr" style="text-align:right;" placeholder="درجة حرارة القاطع (°C) مثال: 42.5" value="${esc(cur.temp_c)}">
        ${buildPointPhotoWidget("temp_c", "صورة شاشة القياس (الحرارة)", phs.temp_c || phs.temp)}
      </div>

      <!-- 2. الأمبير -->
      <div class="jml-form-pt">
        <div class="jml-form-pt-hdr">
          <span class="jml-form-pt-title">2. &#9889; فحص الأمبير L1 / L2 / L3 (A~)</span>
        </div>
        <div class="jml-inp-3">
          <div class="jml-field-photo-col">
            <input id="jml-amp-l1" type="number" step="0.1" class="jw-inp" placeholder="L1 (A)" value="${esc(cur.amp_l1)}">
            ${buildMiniFieldPhotoSlot("amp_l1", phs.amp_l1 || phs.ampere)}
          </div>
          <div class="jml-field-photo-col">
            <input id="jml-amp-l2" type="number" step="0.1" class="jw-inp" placeholder="L2 (A)" value="${esc(cur.amp_l2)}">
            ${buildMiniFieldPhotoSlot("amp_l2", phs.amp_l2)}
          </div>
          <div class="jml-field-photo-col">
            <input id="jml-amp-l3" type="number" step="0.1" class="jw-inp" placeholder="L3 (A)" value="${esc(cur.amp_l3)}">
            ${buildMiniFieldPhotoSlot("amp_l3", phs.amp_l3)}
          </div>
        </div>
      </div>

      <!-- 3. الفولت 380V -->
      <div class="jml-form-pt">
        <div class="jml-form-pt-hdr">
          <span class="jml-form-pt-title">3. &#128268; فحص الفولت خط-خط (380V~)</span>
        </div>
        <div class="jml-inp-3">
          <div class="jml-field-photo-col">
            <input id="jml-v-l12" type="number" step="0.1" class="jw-inp" placeholder="L1-L2" value="${esc(cur.v_l12)}">
            ${buildMiniFieldPhotoSlot("v_l12", phs.v_l12 || phs.voltage)}
          </div>
          <div class="jml-field-photo-col">
            <input id="jml-v-l13" type="number" step="0.1" class="jw-inp" placeholder="L1-L3" value="${esc(cur.v_l13)}">
            ${buildMiniFieldPhotoSlot("v_l13", phs.v_l13)}
          </div>
          <div class="jml-field-photo-col">
            <input id="jml-v-l32" type="number" step="0.1" class="jw-inp" placeholder="L3-L2" value="${esc(cur.v_l32)}">
            ${buildMiniFieldPhotoSlot("v_l32", phs.v_l32)}
          </div>
        </div>
      </div>

      <!-- 4. النيوترال 220V -->
      <div class="jml-form-pt">
        <div class="jml-form-pt-hdr">
          <span class="jml-form-pt-title">4. &#9878;&#65039; فحص النيوترال فاز-نيوترال (220V~)</span>
        </div>
        <div class="jml-inp-3">
          <div class="jml-field-photo-col">
            <input id="jml-v-l1n" type="number" step="0.1" class="jw-inp" placeholder="L1-N" value="${esc(cur.v_l1n)}" oninput="jmlCheckNeutralLive()">
            ${buildMiniFieldPhotoSlot("v_l1n", phs.v_l1n || phs.neutral)}
          </div>
          <div class="jml-field-photo-col">
            <input id="jml-v-l2n" type="number" step="0.1" class="jw-inp" placeholder="L2-N" value="${esc(cur.v_l2n)}" oninput="jmlCheckNeutralLive()">
            ${buildMiniFieldPhotoSlot("v_l2n", phs.v_l2n)}
          </div>
          <div class="jml-field-photo-col">
            <input id="jml-v-l3n" type="number" step="0.1" class="jw-inp" placeholder="L3-N" value="${esc(cur.v_l3n)}" oninput="jmlCheckNeutralLive()">
            ${buildMiniFieldPhotoSlot("v_l3n", phs.v_l3n)}
          </div>
        </div>
        <div id="jml-neutral-alert" class="jw-err-banner hidden" style="margin-top:7px;margin-bottom:0;">&#9888; تنبيه: عدم اتزان في قراءات النيوترال! يرجى مراجعة ربط النيوترال.</div>
      </div>

      <!-- 5. الإيرث والتأريض -->
      <div class="jml-form-pt">
        <div class="jml-form-pt-hdr">
          <span class="jml-form-pt-title">5. &#127757; فحص الإيرث والتأريض (L-E / N-E / Ω)</span>
        </div>
        <div class="jml-inp-3">
          <div class="jml-field-photo-col">
            <input id="jml-v-le" type="number" step="0.1" class="jw-inp" placeholder="L-E (V)" value="${esc(cur.v_le)}">
            ${buildMiniFieldPhotoSlot("v_le", phs.v_le || phs.earth)}
          </div>
          <div class="jml-field-photo-col">
            <input id="jml-v-ne" type="number" step="0.1" class="jw-inp" placeholder="N-E (V)" value="${esc(cur.v_ne)}">
            ${buildMiniFieldPhotoSlot("v_ne", phs.v_ne)}
          </div>
          <div class="jml-field-photo-col">
            <input id="jml-earth-ohm" type="number" step="0.01" class="jw-inp" placeholder="المقاومة Ω" value="${esc(cur.earth_ohm)}">
            ${buildMiniFieldPhotoSlot("earth_ohm", phs.earth_ohm)}
          </div>
        </div>
      </div>

      <!-- 6. تربيط المسامير والبسبارات -->
      <div class="jml-form-pt">
        <div class="jml-form-pt-hdr">
          <span class="jml-form-pt-title">6. &#128297; تربيط المسامير والبسبارات والملاحظات</span>
        </div>
        <div style="font-size:11.6px;color:#64748B;margin-bottom:6px;">اضغط على أي فاز لتغيير حالته بين سليم (&#10003;) أو يحتاج ربط (&#10007;):</div>
        <div class="jml-bolt-grid">
          ${["l1", "l2", "l3", "n", "pe"].map((bk) => {
            const ok = jmlBoltState[bk] !== false;
            return `<div class="jml-bolt-chk ${ok ? "" : "bad"}" onclick="jmlToggleBolt('${bk}', this)">${bk.toUpperCase()} ${ok ? "&#10003;" : "&#10007;"}</div>`;
          }).join("")}
        </div>
        <div class="jw-field" style="margin-top:9px;">
          <textarea id="jml-notes" class="jw-textarea" rows="2" placeholder="ملاحظات الفحص الشهري...">${esc(cur.notes || "")}</textarea>
        </div>
        ${buildPointPhotoWidget("bolts", "صورة حالة الربط / البسبارات", phs.bolts)}
      </div>
    `;

    openCardModal(
      editIdx >= 0 ? "تعديل الفحص الشهري (6 نقاط)" : "إضافة فحص شهري جديد (6 نقاط بالصور)",
      formHtml,
      async () => {
        const ym = document.getElementById("jml-month-ym").value.trim() || currentYearMonthStr();
        const uploadedPhotos = {};
        for (const f of FIELD_PHOTOS_META) {
          const draft = jmlPointPhotoDrafts[f.key];
          const prevObj = phs[f.key] || (f.legacy ? phs[f.legacy] : null) || {};
          const resObj = await resolveDraftUpload(draft, prevObj, `${f.label} - ${p.panel_code} (${ym})`);
          if (resObj && (resObj.media_id || resObj.inline_src)) {
            uploadedPhotos[f.key] = resObj;
          }
        }

        const recordPayload = {
          id: cur.id || ("mi_" + Date.now()),
          month_ym: ym,
          month_label: formatArabicMonthLabel(ym),
          created_at: cur.created_at || new Date().toISOString(),
          inspector: document.getElementById("jml-inspector").value.trim() || defaultInspector,
          recorded_by_user_id: cur.recorded_by_user_id || me.id || me.user_id || "",
          recorded_by_name: cur.recorded_by_name || (window.JADE_RBAC && window.JADE_RBAC.me && (window.JADE_RBAC.me().display_name || window.JADE_RBAC.me().full_name || window.JADE_RBAC.me().username)) || defaultInspector,
          recorded_by_username: cur.recorded_by_username || (window.JADE_RBAC && window.JADE_RBAC.me && window.JADE_RBAC.me().username) || "",
          temp_c: document.getElementById("jml-temp-c").value.trim(),
          amp_l1: document.getElementById("jml-amp-l1").value.trim(),
          amp_l2: document.getElementById("jml-amp-l2").value.trim(),
          amp_l3: document.getElementById("jml-amp-l3").value.trim(),
          v_l12: document.getElementById("jml-v-l12").value.trim(),
          v_l13: document.getElementById("jml-v-l13").value.trim(),
          v_l32: document.getElementById("jml-v-l32").value.trim(),
          v_l1n: document.getElementById("jml-v-l1n").value.trim(),
          v_l2n: document.getElementById("jml-v-l2n").value.trim(),
          v_l3n: document.getElementById("jml-v-l3n").value.trim(),
          v_le: document.getElementById("jml-v-le").value.trim(),
          v_ne: document.getElementById("jml-v-ne").value.trim(),
          earth_ohm: document.getElementById("jml-earth-ohm").value.trim(),
          bolts: Object.assign({}, jmlBoltState),
          notes: document.getElementById("jml-notes").value.trim(),
          photos: uploadedPhotos
        };

        // Save via dedicated endpoint (works for BOTH Technician and Admin!)
        const res = await apiCall("/api/panels/" + encodeURIComponent(p.panel_code) + "/monthly-inspections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            edit_index: editIdx,
            record: recordPayload
          })
        });

        if (!res || !res.ok) {
          const errTxt = (res && res.data && res.data.error) || ("HTTP " + (res ? res.status : "ERR"));
          throw new Error("تعذر حفظ الفحص الشهري: " + errTxt);
        }

        const updatedPanel = (res.data && res.data.panel) || null;
        if (updatedPanel) {
          const st = appState();
          if (st) {
            st.activePanel = updatedPanel;
            if (Array.isArray(st.panels)) {
              const pi = st.panels.findIndex((x) => x.panel_code === p.panel_code);
              if (pi >= 0) st.panels[pi] = updatedPanel;
            }
          }
          const b = bridge();
          if (b && b.populatePanel) b.populatePanel(updatedPanel);
        }
        jmlExpandedIds[recordPayload.id] = true;
        setTimeout(injectAll4CardToolbars, 35);
      },
      "حفظ الفحص الشهري في السجل"
    );
  };

  window.jmlDeleteMonthlyInspection = async function (recId, idx) {
    if (!isAdminRole()) return;
    const p = activePanel();
    if (!p) return;
    const res = await apiCall("/api/panels/" + encodeURIComponent(p.panel_code) + "/monthly-inspections/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: recId, index: idx })
    });
    if (res && res.ok && res.data && res.data.panel) {
      const st = appState();
      if (st) {
        st.activePanel = res.data.panel;
        if (Array.isArray(st.panels)) {
          const pi = st.panels.findIndex((x) => x.panel_code === p.panel_code);
          if (pi >= 0) st.panels[pi] = res.data.panel;
        }
      }
      setTimeout(injectAll4CardToolbars, 35);
    }
  };

  // ==================== CARD 2 HELPERS & STEP-PHOTO GRANULAR RBAC MODAL ====================
  function cleanOptVal(v) {
    if (v == null) return "";
    const s = String(v).trim();
    if (!s || ["none", "null", "undefined"].includes(s.toLowerCase())) return "";
    return s;
  }

  function parseJsonSafe(val, fallback) {
    if (val == null) return fallback;
    if (Array.isArray(fallback)) {
      if (Array.isArray(val)) return val;
      if (typeof val === "string") {
        try { const p = JSON.parse(val); return Array.isArray(p) ? p : fallback; } catch (_) { return fallback; }
      }
      return fallback;
    }
    if (typeof val === "object" && !Array.isArray(val)) return val;
    if (typeof val === "string") {
      try { const p = JSON.parse(val); return (p && typeof p === "object" && !Array.isArray(p)) ? p : fallback; } catch (_) { return fallback; }
    }
    return fallback;
  }

  const CARD2_STEP_TYPE_META = {
    transformer_unified: { badge: "غرفة المحول والمحول", codeLbl: "رقم المحول والغرفة", ico: "⚡" },
    main_tr_panel:       { badge: "غرفة ولوحة توزيع المحول", codeLbl: "كود اللوحة", ico: "🎛️" },
    dataplate:   { badge: "Data Plate المحول", codeLbl: "لوحة بيانات المحول", ico: "🏷️" },
    transformer: { badge: "محول", codeLbl: "رقم المحول", ico: "⚡" },
    tr_room:     { badge: "غرفة محول", codeLbl: "رقم الغرفة", ico: "🏠" },
    breaker:     { badge: "قاطع مغذي", codeLbl: "الرمز / التيار", ico: "🔌" },
    panel:       { badge: "لوحة تغذية", codeLbl: "كود اللوحة", ico: "🎛️" },
    cable:       { badge: "كابل", codeLbl: "مقاس / رقم الكابل", ico: "🔗" },
    other:       { badge: "عنصر تغذية", codeLbl: "الرمز", ico: "➕" }
  };

  function normalizeCard2StepPhotos(stepObj) {
    if (!stepObj || typeof stepObj !== "object") return [];
    const out = [];
    const seen = new Set();
    if (Array.isArray(stepObj.photos)) {
      stepObj.photos.forEach((ph) => {
        if (!ph || typeof ph !== "object") return;
        const mid = cleanOptVal(ph.media_id || ph.photo_id);
        const inl = cleanOptVal(ph.inline_src || ph.previewUrl);
        if (!mid && !inl) return;
        const sig = mid || inl;
        if (seen.has(sig)) return;
        seen.add(sig);
        out.push({
          media_id: mid,
          inline_src: inl,
          note: cleanOptVal(ph.note != null ? ph.note : (ph.description || ph.caption || ""))
        });
      });
    }
    if (!out.length) {
      const legMid = cleanOptVal(stepObj.media_id || stepObj.photo_id);
      const legInl = cleanOptVal(stepObj.inline_src || stepObj.previewUrl);
      if (legMid || legInl) {
        out.push({
          media_id: legMid,
          inline_src: legInl,
          note: cleanOptVal(stepObj.photo_note || stepObj.note || "")
        });
      }
    }
    return out;
  }




  // === JADE_V150_FEEDER_STEP_PHOTOS_FIX_START ===
  function jcStepStableKeyV150(st) {
    if (!st || typeof st !== "object") return "step:unknown";
    const et = String(st.element_type || "").trim().toLowerCase();
    const cd = String(st.code || "").trim().toUpperCase();
    const tt = String(st.title || "").trim();
    if (et === "breaker" || /القاطع المغذي|قاطع مغذي/i.test(tt)) {
      return cd ? ("breaker:" + cd) : "breaker:primary";
    }
    if (["tr_room", "transformer", "dataplate", "transformer_unified"].includes(et) || /غرفة المحول|المحول الرئيسي/i.test(tt)) {
      return "transformer_unified";
    }
    if (cd) return "panel:" + cd;
    return "title:" + tt;
  }

  async function jcCompressPhotoFallbackV150(file) {
    if (window.__JW_COMPRESS_IMG__) {
      try {
        const res = await window.__JW_COMPRESS_IMG__(file);
        if (res && (res.blob || res.dataUrl)) return res;
      } catch (_) {}
    }
    return await new Promise((resolve) => {
      try {
        const reader = new FileReader();
        reader.onload = function () {
          const rawDataUrl = String(reader.result || "");
          const img = new Image();
          img.onload = function () {
            try {
              const maxDim = 1280;
              let w = img.naturalWidth || img.width || 800;
              let h = img.naturalHeight || img.height || 600;
              if (Math.max(w, h) > maxDim) {
                const sc = maxDim / Math.max(w, h);
                w = Math.round(w * sc);
                h = Math.round(h * sc);
              }
              const cv = document.createElement("canvas");
              cv.width = Math.max(1, w);
              cv.height = Math.max(1, h);
              const ctx = cv.getContext("2d");
              ctx.fillStyle = "#FFFFFF";
              ctx.fillRect(0, 0, cv.width, cv.height);
              ctx.drawImage(img, 0, 0, cv.width, cv.height);
              const jpegUrl = cv.toDataURL("image/jpeg", 0.82);
              cv.toBlob(function (blob) {
                resolve({ blob: blob, dataUrl: jpegUrl, mimeType: "image/jpeg" });
              }, "image/jpeg", 0.82);
            } catch (_) {
              resolve({ blob: file, dataUrl: rawDataUrl, mimeType: file.type || "image/jpeg" });
            }
          };
          img.onerror = function () {
            resolve({ blob: file, dataUrl: rawDataUrl, mimeType: file.type || "image/jpeg" });
          };
          img.src = rawDataUrl;
        };
        reader.onerror = function () { resolve(null); };
        reader.readAsDataURL(file);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function jcHydrateFeedingPathsWithSavedPhotosV150(p, sp, feedingPaths) {
    if (!Array.isArray(feedingPaths)) return;
    const keyMap = (sp && typeof sp.step_photos_by_key_v150 === "object" && sp.step_photos_by_key_v150)
      ? sp.step_photos_by_key_v150
      : {};
    feedingPaths.forEach((fp) => {
      if (!fp || !Array.isArray(fp.steps)) return;
      fp.steps.forEach((st, sIdx) => {
        if (!st || typeof st !== "object") return;
        st.orig_idx = sIdx;
        const sKey = jcStepStableKeyV150(st);
        const savedForKey = Array.isArray(keyMap[sKey]) ? keyMap[sKey]
          : (sKey.startsWith("breaker:") && Array.isArray(keyMap["breaker:primary"]) ? keyMap["breaker:primary"] : null);
        if (savedForKey && savedForKey.length) {
          const existing = Array.isArray(st.photos) ? st.photos : [];
          const seen = new Set(existing.map((x) => x && (x.media_id || x.inline_src)).filter(Boolean));
          const merged = existing.slice();
          savedForKey.forEach((ph) => {
            const sig = ph && (ph.media_id || ph.inline_src);
            if (sig && !seen.has(sig)) {
              seen.add(sig);
              merged.push(ph);
            }
          });
          st.photos = merged;
        }
      });
    });
    window.__JC_LIVE_FEEDING_PATHS_V150__ = {
      panel_code: p && p.panel_code ? String(p.panel_code) : "",
      paths: feedingPaths
    };
  }
  // === JADE_V150_FEEDER_STEP_PHOTOS_FIX_END ===

  function extractCard2FeedingPaths(p, sp) {
    const rawPaths = (Array.isArray(sp.feeding_paths) && sp.feeding_paths.length)
      ? sp.feeding_paths
      : ((Array.isArray(sp.paths) && sp.paths.length) ? sp.paths : []);
    if (rawPaths.length) {
      return rawPaths.map((fp, idx) => ({
        name: cleanOptVal(fp && fp.name) || ("المسار رقم " + (idx + 1)),
        role: (fp && fp.role === "backup") ? "backup" : "main",
        cascade_v92: Boolean(fp && fp.cascade_v92),
        note: cleanOptVal(fp && fp.note),
        tree_link: (fp && fp.tree_link && typeof fp.tree_link === "object") ? fp.tree_link : null,
        steps: Array.isArray(fp && fp.steps) ? fp.steps.map((s, si) => ({
          orig_idx: si,
          element_type: (s && s.element_type) || "other",
          title: cleanOptVal(s && s.title) || ("خطوة " + (si + 1)),
          code: cleanOptVal(s && s.code),
          description: cleanOptVal(s && s.description),
          step_meta_v93: (s && typeof s.step_meta_v93 === "object") ? s.step_meta_v93 : null,
          photos: normalizeCard2StepPhotos(s)
        })) : []
      }));
    }
    const fpt = parseJsonSafe(p && p.feeder_photo_table, []);
    if (fpt.length) {
      const grouped = {};
      fpt.forEach((row, i) => {
        if (!row || typeof row !== "object") return;
        const pIdx = parseInt(row.path_index || "1", 10) || 1;
        if (!grouped[pIdx]) {
          grouped[pIdx] = {
            name: "المسار رقم " + pIdx,
            role: row.path_role === "backup" ? "backup" : "main",
            note: "",
            tree_link: null,
            steps: []
          };
        }
        grouped[pIdx].steps.push({
          orig_idx: grouped[pIdx].steps.length,
          element_type: row.element_type || "other",
          title: cleanOptVal(row.title || row.label) || ("خطوة " + (i + 1)),
          code: cleanOptVal(row.code),
          description: cleanOptVal(row.description || row.caption),
          photos: normalizeCard2StepPhotos(row)
        });
      });
      return Object.keys(grouped).sort((a, b) => Number(a) - Number(b)).map((k) => grouped[k]);
    }
    return [];
  }


  function computeStepHierarchyRankV69(step, targetPanelCode) {
    if (!step) return 1;
    const tCode = String(targetPanelCode || "").trim().toUpperCase();
    const sCode = String(step.code || "").trim().toUpperCase();
    const sTitle = String(step.title || "").trim();
    const eType = String(step.element_type || "").trim().toLowerCase();
    // Rank 0: Target Load Panel (لوحة الحمل)
    if ((tCode && sCode && sCode === tCode) || /اللوحة المستهدفة|لوحة الحمل/.test(sTitle)) {
      return 0;
    }
    // Rank 5: Transformer Data Plate (نهاية مسار التتبع)
    if (eType === "dataplate" || /data\s*plate|لوحة بيانات المحول/i.test(sTitle + " " + sCode)) {
      return 5;
    }
    // Rank 4: Main Transformer / Busbar (المحول الرئيسي)
    if (eType === "transformer" || /^TR\s*[1-9]\d*$/i.test(sCode) || /البسبار الرئيسي للمحول|المحول الرئيسي/.test(sTitle)) {
      return 4;
    }
    // Rank 3: Transformer Room (غرفة المحول)
    if (eType === "tr_room" || /غرفة المحول|غرفة محول/.test(sTitle + " " + sCode)) {
      return 3;
    }
    // Rank 2: Main Transformer LV Panel (لوحة المحول العمومية / لوحة توزيع المحول)
    if (/لوحة المحول|لوحة محول|عمومي المحول|لوحة توزيع المحول/.test(sTitle) || (sCode === "LV PANEL 1" && tCode !== "LV PANEL 1")) {
      return 2;
    }
    // Rank 1: Intermediate feeding breakers, cables, and sub-distribution panels
    return 1;
  }

  function orderStepsLoadToTransformerV69(stepsArr, targetPanelCode) {
    if (!Array.isArray(stepsArr) || stepsArr.length <= 1) {
      return Array.isArray(stepsArr) ? stepsArr.slice() : [];
    }
    const firstRank = computeStepHierarchyRankV69(stepsArr[0], targetPanelCode);
    const lastRank = computeStepHierarchyRankV69(stepsArr[stepsArr.length - 1], targetPanelCode);
    if (firstRank > lastRank) {
      return stepsArr.slice().reverse();
    }
    return stepsArr.slice();
  }

  let jcStepPhotosDraftList = [];

  function renderStepPhotosDraftEditor() {
    const host = document.getElementById("jc-step-photos-editor-host");
    if (!host) return;
    if (!jcStepPhotosDraftList.length) {
      host.innerHTML = `<div style="text-align:center;padding:18px 12px;background:#F8FAFE;border:1.5px dashed #CBD5E1;border-radius:12px;color:#64748B;font-size:12.8px;">
        لا توجد صور مرفقة لهذه الخطوة حالياً.<br>اضغط <strong>+ إضافة صورة للخطوة</strong> بالأسفل لالتقاط أو إرفاق صورة مع ملاحظتها.
      </div>`;
      return;
    }
    host.innerHTML = jcStepPhotosDraftList.map((ph, idx) => {
      const imgHtml = ph.previewDataUrl
        ? `<img src="${esc(ph.previewDataUrl)}" style="width:100%;height:100%;object-fit:cover;display:block;" alt="">`
        : renderImg(ph, "width:100%;height:100%;object-fit:cover;display:block;");
      return `<div style="border:1px solid #DCE7F7;border-radius:12px;padding:10px;background:#F8FAFE;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">
          <span style="font-size:12px;font-weight:800;color:#0A4D9C;">صورة الخطوة #${idx + 1}</span>
          <button type="button" class="jw-icon-btn del" style="width:28px;height:28px;font-size:12px;" onclick="jcRemoveStepPhotoDraft(${idx})" title="حذف الصورة">&#128465;</button>
        </div>
        <div class="jw-photo-preview" style="height:155px;margin-bottom:8px;border-radius:10px;overflow:hidden;background:#E2E8F0;">${imgHtml}</div>
        <input type="text" class="jw-inp" placeholder="اكتب ملاحظة توضيحية تحت هذه الصورة..." value="${esc(ph.note || "")}" oninput="jcUpdateStepPhotoDraftNote(${idx}, this.value)">
      </div>`;
    }).join("");
    if (window.__JW_HYDRATE_IMGS__) window.__JW_HYDRATE_IMGS__(host);
  }

  window.jcRemoveStepPhotoDraft = function (idx) {
    if (idx >= 0 && idx < jcStepPhotosDraftList.length) {
      jcStepPhotosDraftList.splice(idx, 1);
      renderStepPhotosDraftEditor();
    }
  };

  window.jcUpdateStepPhotoDraftNote = function (idx, val) {
    if (jcStepPhotosDraftList[idx]) {
      jcStepPhotosDraftList[idx].note = String(val == null ? "" : val);
    }
  };

  window.jcAddFilesToStepPhotosDraft = async function (inp) {
    const files = Array.from((inp && inp.files) || []);
    if (inp) inp.value = "";
    if (!files.length || !window.__JW_COMPRESS_IMG__) return;
    for (const f of files) {
      const prep = await window.__JW_COMPRESS_IMG__(f);
      jcStepPhotosDraftList.push({
        draftPrep: prep,
        previewDataUrl: prep.dataUrl || "",
        media_id: "",
        inline_src: "",
        note: ""
      });
    }
    renderStepPhotosDraftEditor();
  };

  // === JADE_V150_STEP_MODAL_START ===
  let modalFeederBrkPhotoDraftV151 = null;

  window.jcPickFeederBrkDirectPhotoV151 = async function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (inp) inp.value = "";
    if (!f) return;
    const prev = document.getElementById("jc-fd-brk-photo-prev-v151");
    if (prev) prev.innerHTML = `<span style="font-size:11px;color:#1D4ED8;font-weight:800;">جاري تجهيز...</span>`;
    const prep = await jcCompressPhotoFallbackV150(f);
    if (!prep || (!prep.dataUrl && !prep.blob)) return;
    modalFeederBrkPhotoDraftV151 = prep;
    if (prev && prep.dataUrl) {
      prev.innerHTML = `<img src="${esc(prep.dataUrl)}" style="width:100%;height:100%;object-fit:cover;display:block;">`;
    }
  };

  window.jcAddFilesToStepPhotosDraft = async function (inp) {
    const files = Array.from((inp && inp.files) || []);
    if (inp) inp.value = "";
    if (!files.length) return;
    const host = document.getElementById("jc-step-photos-editor-host");
    if (host && !jcStepPhotosDraftList.length) {
      host.innerHTML = `<div style="padding:12px;text-align:center;color:#1D4ED8;font-weight:800;font-size:12.5px;">جاري تجهيز الصورة...</div>`;
    }
    for (const f of files) {
      const prep = await jcCompressPhotoFallbackV150(f);
      if (!prep || (!prep.dataUrl && !prep.blob)) continue;
      jcStepPhotosDraftList.push({
        draftPrep: prep,
        previewDataUrl: prep.dataUrl || "",
        media_id: "",
        inline_src: "",
        note: ""
      });
    }
    renderStepPhotosDraftEditor();
  };

  window.jcOpenStepPhotosModal = function (pathIdx, stepIdx) {
    if (!canPhoto()) return;
    const p = activePanel();
    if (!p) return;
    const sp = parseJsonSafe(p.stage_photos, {});
    let paths = extractCard2FeedingPaths(p, sp);
    const liveSnap = window.__JC_LIVE_FEEDING_PATHS_V150__;
    if (
      (!paths[pathIdx] || !paths[pathIdx].steps || !paths[pathIdx].steps[stepIdx]) &&
      liveSnap && liveSnap.panel_code === String(p.panel_code) && Array.isArray(liveSnap.paths)
    ) {
      paths = liveSnap.paths;
    } else if (
      liveSnap && liveSnap.panel_code === String(p.panel_code) &&
      Array.isArray(liveSnap.paths) && liveSnap.paths[pathIdx] && liveSnap.paths[pathIdx].cascade_v92
    ) {
      paths = liveSnap.paths;
    }
    const targetPath = paths[pathIdx];
    const targetStep = targetPath && targetPath.steps && targetPath.steps[stepIdx];
    if (!targetStep) return;

    jcHydrateFeedingPathsWithSavedPhotosV150(p, sp, paths);

    jcStepPhotosDraftList = (targetStep.photos || []).map((ph) => ({
      draftPrep: null,
      previewDataUrl: "",
      media_id: ph.media_id || "",
      inline_src: ph.inline_src || "",
      note: ph.note || ph.description || ""
    }));

    const offscreenInpStyle = "position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0.01;";

    openCardModal(
      `صور الخطوة: ${targetStep.title}`,
      `<div class="jw-card" style="margin-bottom:0;direction:rtl;">
        <div style="font-size:12.4px;color:#475569;margin-bottom:10px;">
          <strong>${esc(targetPath.name || "المسار الرئيسي")}</strong> ${targetStep.code ? `— <span dir="ltr">${esc(targetStep.code)}</span>` : ""}
        </div>
        <div id="jc-step-photos-editor-host"></div>
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="jw-slot-add-btn" style="flex:1;min-width:150px;text-align:center;cursor:pointer;" onclick="var el=document.getElementById('jc-step-photos-file-inp');if(el){el.value='';el.click();}">&#128247; + اختيار صورة من الهاتف</button>
          <button type="button" class="jw-slot-add-btn" style="flex:1;min-width:140px;text-align:center;cursor:pointer;background:#EFF6FF;border-color:#93C5FD;color:#1D4ED8;" onclick="if(window.jadeOpenLiveWebRtcSnapV152){window.jadeOpenLiveWebRtcSnapV152(function(prep){jcStepPhotosDraftList.push({draftPrep:prep,previewDataUrl:prep.dataUrl||'',media_id:'',inline_src:'',note:''});renderStepPhotosDraftEditor();});}else{var el=document.getElementById('jc-step-photos-cam-inp');if(el){el.value='';el.click();}}">&#128248; تصوير مباشر بالكاميرا</button>
          <input id="jc-step-photos-file-inp" type="file" accept="image/*" style="${offscreenInpStyle}" onchange="jcAddFilesToStepPhotosDraft(this)">
          <input id="jc-step-photos-cam-inp" type="file" accept="image/*" capture="environment" style="${offscreenInpStyle}" onchange="jcAddFilesToStepPhotosDraft(this)">
        </div>
      </div>`,
      async () => {
        const uploaded = [];
        for (let i = 0; i < jcStepPhotosDraftList.length; i++) {
          const item = jcStepPhotosDraftList[i];
          const noteClean = String(item.note || "").trim();
          if (item.draftPrep) {
            let up = null;
            if (window.__JW_UPLOAD_PHOTO__ && navigator.onLine !== false) {
              try {
                up = await window.__JW_UPLOAD_PHOTO__(item.draftPrep, noteClean || `${targetStep.title} (${i + 1})`);
              } catch (_) { up = null; }
            }
            if (up && (up.media_id || up.inline_src)) {
              uploaded.push({ media_id: up.media_id || "", inline_src: up.inline_src || "", note: noteClean, description: noteClean });
            } else if (item.draftPrep.dataUrl || item.previewDataUrl) {
              uploaded.push({ media_id: "", inline_src: item.draftPrep.dataUrl || item.previewDataUrl, note: noteClean, description: noteClean });
            }
          } else if (item.media_id || item.inline_src) {
            uploaded.push({ media_id: item.media_id || "", inline_src: item.inline_src || "", note: noteClean, description: noteClean });
          }
        }

        const stepKey = jcStepStableKeyV150(targetStep);
        const materializedPaths = paths.map((fp, p_i) => ({
          name: fp.name || ("المسار رقم " + (p_i + 1)),
          role: fp.role === "backup" ? "backup" : "main",
          cascade_v92: Boolean(fp.cascade_v92),
          note: fp.note || "",
          tree_link: fp.tree_link || null,
          steps: (fp.steps || []).map((s_obj, s_i) => ({
            step_order: s_i + 1,
            element_type: s_obj.element_type || "other",
            title: s_obj.title || ("خطوة " + (s_i + 1)),
            code: s_obj.code || "",
            description: s_obj.description || "",
            step_meta_v93: s_obj.step_meta_v93 || null,
            photos: (p_i === pathIdx && s_i === stepIdx) ? uploaded : (Array.isArray(s_obj.photos) ? s_obj.photos : [])
          }))
        }));

        const nextKeyMap = Object.assign({}, (sp && sp.step_photos_by_key_v150) || {});
        nextKeyMap[stepKey] = uploaded;
        if (stepKey.startsWith("breaker:")) nextKeyMap["breaker:primary"] = uploaded;
        targetStep.photos = uploaded;

        const applyLocalUpdate = () => {
          const nextSp = Object.assign({}, sp, {
            feeding_paths: materializedPaths,
            step_photos_by_key_v150: nextKeyMap
          });
          p.stage_photos = nextSp;
          const st = appState();
          if (st) {
            st.activePanel = p;
            if (Array.isArray(st.panels)) {
              const ix = st.panels.findIndex((x) => x && x.panel_code === p.panel_code);
              if (ix >= 0) st.panels[ix] = p;
            }
          }
          if (window.__JADE_TURBO_STATE_V142__ && window.__JADE_TURBO_STATE_V142__.panelsByCode) {
            window.__JADE_TURBO_STATE_V142__.panelsByCode.set(p.panel_code, p);
          }
          const b = bridge();
          if (b && b.populatePanel) b.populatePanel(p);
        };

        if (navigator.onLine === false) {
          applyLocalUpdate();
          try { await savePanelPatch({ stage_photos: p.stage_photos }); } catch (_) {}
          return;
        }

        try {
          await saveCardRecordMutation("feeder_step_photos", "edit", {
            path_idx: pathIdx,
            step_idx: stepIdx,
            step_key: stepKey,
            full_feeding_paths: materializedPaths,
            photos: uploaded
          }, -1);
        } catch (err) {
          applyLocalUpdate();
          await savePanelPatch({ stage_photos: p.stage_photos });
        }
      },
      "حفظ صور الخطوة"
    );
    renderStepPhotosDraftEditor();
  };
  // === JADE_V150_STEP_MODAL_END ===

  // ==================== CARD 2: FEEDING & EARTHING PIT ====================
  // === JADE_V151_FEEDING_MODAL_START ===
  window.jcOpenFeedingAndEarthingModal = function () {
    if (!canPanel()) return;
    const p = activePanel();
    if (!p) return;
    modalFeederBrkPhotoDraftV151 = null;
    const sp = parseJsonSafe(p.stage_photos, {});
    const keyMap = (sp && typeof sp.step_photos_by_key_v150 === "object" && sp.step_photos_by_key_v150) ? sp.step_photos_by_key_v150 : {};
    let existingBrkPh = (Array.isArray(keyMap["breaker:primary"]) && keyMap["breaker:primary"][0]) ? keyMap["breaker:primary"][0] : null;
    if (!existingBrkPh && sp.feeder_breaker_photo && (sp.feeder_breaker_photo.media_id || sp.feeder_breaker_photo.inline_src)) {
      existingBrkPh = sp.feeder_breaker_photo;
    }
    if (!existingBrkPh) {
      const liveSnap = window.__JC_LIVE_FEEDING_PATHS_V150__;
      const candPaths = (liveSnap && liveSnap.panel_code === String(p.panel_code) && Array.isArray(liveSnap.paths))
        ? liveSnap.paths
        : extractCard2FeedingPaths(p, sp);
      for (const fp of (candPaths || [])) {
        for (const st of ((fp && fp.steps) || [])) {
          if (jcStepStableKeyV150(st).startsWith("breaker:") && Array.isArray(st.photos) && st.photos[0]) {
            existingBrkPh = st.photos[0];
            break;
          }
        }
        if (existingBrkPh) break;
      }
    }
    existingBrkPh = existingBrkPh || {};

    const ep = p.earthing_pit_data || {};
    const epPhotos = Array.isArray(ep.photos) ? ep.photos : [];
    const ph1 = epPhotos[0] ? (typeof epPhotos[0] === "string" ? { media_id: epPhotos[0] } : epPhotos[0]) : {};
    const ph2 = epPhotos[1] ? (typeof epPhotos[1] === "string" ? { media_id: epPhotos[1] } : epPhotos[1]) : {};
    const offStyle = "position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0.01;";

    openCardModal("تعديل بيانات الربط والقاطع المغذي وبئر الأرضي", `
      <div class="jw-card" style="margin-bottom:10px;">
        <div class="jw-sec-hdr" style="margin-bottom:8px;"><span class="jw-sec-icon">&#128268;</span><span>مصدر التغذية المباشر والقاطع المغذي للوحة الحمل</span></div>
        <div class="jw-grid-2">
          <div class="jw-field">
            <label class="jw-label">رقم المحول (1-6)</label>
            <select id="jc-fd-tr" class="jw-select">
              <option value="">مستقل / مولد</option>
              ${[1,2,3,4,5,6].map((n) => `<option value="${n}" ${p.transformer_number === n ? "selected" : ""}>محول TR-${n}</option>`).join("")}
            </select>
          </div>
          <div class="jw-field">
            <label class="jw-label">القاطع المغذي</label>
            <input id="jc-fd-brk" class="jw-inp" placeholder="مثال: QF-01 / 630A" value="${esc(p.feeder_breaker_info || "")}">
          </div>
        </div>
        <div class="jw-field" style="margin-top:8px;">
          <label class="jw-label">كابل التغذية ومساره</label>
          <input id="jc-fd-cbl" class="jw-inp" placeholder="مثال: 4x150mm² + PE" value="${esc(p.cable_and_description || "")}">
        </div>
        ${canPhoto() ? `<div class="jw-field" style="margin-top:10px;padding-top:10px;border-top:1px dashed #CBD5E1;">
          <label class="jw-label">صورة القاطع المغذي للوحة الحمل</label>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="jw-step-thumb" id="jc-fd-brk-photo-prev-v151" style="width:84px;height:64px;border-radius:8px;overflow:hidden;">${renderImg(existingBrkPh) || "&#128247;"}</div>
            <button type="button" class="jw-mini-photo-btn" style="padding:8px 12px;cursor:pointer;" onclick="var el=document.getElementById('jc-fd-brk-file-v151');if(el){el.value='';el.click();}">&#128247; اختيار صورة القاطع المغذي</button>
            <button type="button" class="jw-mini-photo-btn" style="padding:8px 12px;cursor:pointer;background:#EFF6FF;border-color:#93C5FD;color:#1D4ED8;" onclick="if(window.jadeOpenLiveWebRtcSnapV152){window.jadeOpenLiveWebRtcSnapV152(function(prep){modalFeederBrkPhotoDraftV151=prep;var pv=document.getElementById('jc-fd-brk-photo-prev-v151');if(pv&&prep.dataUrl)pv.innerHTML='<img src=&quot;'+prep.dataUrl+'&quot; style=&quot;width:100%;height:100%;object-fit:cover;display:block;&quot;>';});}else{var el=document.getElementById('jc-fd-brk-cam-v151');if(el){el.value='';el.click();}}">&#128248; تصوير فوري</button>
            <input id="jc-fd-brk-file-v151" type="file" accept="image/*" style="${offStyle}" onchange="jcPickFeederBrkDirectPhotoV151(this)">
            <input id="jc-fd-brk-cam-v151" type="file" accept="image/*" capture="environment" style="${offStyle}" onchange="jcPickFeederBrkDirectPhotoV151(this)">
          </div>
        </div>` : ""}
      </div>

      <div class="jw-card" style="margin-bottom:0;">
        <div class="jw-sec-hdr" style="margin-bottom:8px;"><span class="jw-sec-icon">&#9889;</span><span>بيانات وصور بئر الأرضي (Earthing)</span></div>
        <div class="jw-grid-2">
          <div class="jw-field"><label class="jw-label">رقم / موقع بئر الأرضي</label><input id="jc-ep-code" class="jw-inp" placeholder="مثال: EP-01" value="${esc(ep.pit_code || "")}"></div>
          <div class="jw-field"><label class="jw-label">قيمة المقاومة (Ω)</label><input id="jc-ep-ohm" class="jw-inp" placeholder="مثال: 1.5 أوم" value="${esc(ep.resistance_ohm || "")}"></div>
        </div>
        <div class="jw-field" style="margin-top:8px;"><label class="jw-label">وصف وملاحظات التأريض</label><input id="jc-ep-desc" class="jw-inp" placeholder="وصف حالة بئر الأرضي وكابل التأريض..." value="${esc(ep.description || "")}"></div>
        <div class="jw-grid-2" style="margin-top:10px;">
          <div>
            <div class="jw-step-thumb" id="jc-ep-p1" style="width:100%;height:78px;margin-bottom:6px;">${renderImg(ph1) || "صورة 1"}</div>
            ${canPhoto() ? `<button type="button" class="jw-mini-photo-btn" style="display:block;width:100%;cursor:pointer;" onclick="var el=document.getElementById('jc-ep-f1');if(el){el.value='';el.click();}">&#128247; صورة البئر 1</button>` : ""}
            <input id="jc-ep-f1" type="file" accept="image/*" style="${offStyle}" onchange="jcPickPhoto(this, 1, 'jc-ep-p1')">
          </div>
          <div>
            <div class="jw-step-thumb" id="jc-ep-p2" style="width:100%;height:78px;margin-bottom:6px;">${renderImg(ph2) || "صورة 2"}</div>
            ${canPhoto() ? `<button type="button" class="jw-mini-photo-btn" style="display:block;width:100%;cursor:pointer;" onclick="var el=document.getElementById('jc-ep-f2');if(el){el.value='';el.click();}">&#128247; صورة البئر 2</button>` : ""}
            <input id="jc-ep-f2" type="file" accept="image/*" style="${offStyle}" onchange="jcPickPhoto(this, 2, 'jc-ep-p2')">
          </div>
        </div>
      </div>
    `, async () => {
      let brkPhotoObj = existingBrkPh;
      if (modalFeederBrkPhotoDraftV151) {
        let upBrk = null;
        if (window.__JW_UPLOAD_PHOTO__ && navigator.onLine !== false) {
          try { upBrk = await window.__JW_UPLOAD_PHOTO__(modalFeederBrkPhotoDraftV151, "القاطع المغذي - " + p.panel_code); } catch (_) { upBrk = null; }
        }
        if (upBrk && (upBrk.media_id || upBrk.inline_src)) {
          brkPhotoObj = { media_id: upBrk.media_id || "", inline_src: upBrk.inline_src || "", note: "القاطع المغذي", description: "القاطع المغذي" };
        } else if (modalFeederBrkPhotoDraftV151.dataUrl) {
          brkPhotoObj = { media_id: "", inline_src: modalFeederBrkPhotoDraftV151.dataUrl, note: "القاطع المغذي", description: "القاطع المغذي" };
        }
      }

      const up1 = await resolveDraftUpload(modalPhotoDraft, ph1, "بئر أرضي 1 - " + p.panel_code);
      const up2 = await resolveDraftUpload(modalPhotoDraft2, ph2, "بئر أرضي 2 - " + p.panel_code);
      const photosOut = [];
      if (up1.media_id || up1.inline_src) photosOut.push(up1);
      if (up2.media_id || up2.inline_src) photosOut.push(up2);

      const brkInfoStr = document.getElementById("jc-fd-brk").value.trim();
      const nextSp = Object.assign({}, sp);
      if (brkPhotoObj && (brkPhotoObj.media_id || brkPhotoObj.inline_src)) {
        const nextKMap = Object.assign({}, nextSp.step_photos_by_key_v150 || {});
        nextKMap["breaker:primary"] = [brkPhotoObj];
        if (brkInfoStr) nextKMap["breaker:" + brkInfoStr.toUpperCase()] = [brkPhotoObj];
        nextSp.step_photos_by_key_v150 = nextKMap;
        nextSp.feeder_breaker_photo = brkPhotoObj;
      }

      const trVal = document.getElementById("jc-fd-tr").value;
      await savePanelPatch({
        transformer_number: trVal ? parseInt(trVal, 10) : null,
        feeder_breaker_info: brkInfoStr,
        cable_and_description: document.getElementById("jc-fd-cbl").value.trim(),
        stage_photos: nextSp,
        earthing_pit_data: {
          pit_code: document.getElementById("jc-ep-code").value.trim(),
          resistance_ohm: document.getElementById("jc-ep-ohm").value.trim(),
          description: document.getElementById("jc-ep-desc").value.trim(),
          photos: photosOut
        }
      });
    }, "حفظ التغذية والأرضي");
  };
  // === JADE_V151_FEEDING_MODAL_END ===

  // ==================== CARD 3: PANEL CIRCUIT BREAKERS ====================
  window.jcOpenBreakerModal = function (editIdx) {
    if (!canPanel()) return;
    const p = activePanel();
    if (!p) return;
    const list = Array.isArray(p.outgoing_breakers) ? p.outgoing_breakers.slice() : [];
    const cur = editIdx >= 0 && list[editIdx] ? list[editIdx] : {
      code: "", rating: "", label: "", target_panel_code: "", cable: "", notes: "", media_id: "", inline_src: ""
    };
    openCardModal(editIdx >= 0 ? "تعديل بيانات القاطع" : "إضافة قاطع جديد للوحة", `
      <div class="jw-card">
        <div class="jw-grid-2">
          <div class="jw-field"><label class="jw-label">رمز / رقم القاطع *</label><input id="jc-bk-code" class="jw-inp" placeholder="مثال: QF-01 أو -Q2" value="${esc(cur.code)}"></div>
          <div class="jw-field"><label class="jw-label">نوع وسعة القاطع *</label><input id="jc-bk-rat" class="jw-inp" placeholder="مثال: MCCB 3P 250A" value="${esc(cur.rating)}"></div>
        </div>
        <div class="jw-field" style="margin-top:8px;"><label class="jw-label">اسم الدائرة / الحمل المغذى *</label><input id="jc-bk-lbl" class="jw-inp" placeholder="مثال: خط إنتاج الغزل 1 / إنارة" value="${esc(cur.label)}"></div>
        <div class="jw-grid-2">
          <div class="jw-field"><label class="jw-label">اللوحات المغذاة من القاطع (لوحة أو أكثر بفاصلة)</label><input id="jc-bk-trg" class="jw-inp" placeholder="مثال: DB-01, DB-02" value="${esc((Array.isArray(cur.target_panel_codes) && cur.target_panel_codes.length) ? cur.target_panel_codes.join(' ، ') : (cur.target_panel_code || ''))}"></div>
          <div class="jw-field"><label class="jw-label">مقاس الكابل (اختياري)</label><input id="jc-bk-cbl" class="jw-inp" placeholder="مثال: 4x70mm²" value="${esc(cur.cable || "")}"></div>
        </div>
        <div class="jw-field" style="margin-top:8px;"><label class="jw-label">ملاحظات الدائرة</label><input id="jc-bk-nts" class="jw-inp" placeholder="أي تفاصيل إضافية..." value="${esc(cur.notes || "")}"></div>
        <div class="jw-field">
          <label class="jw-label">صورة القاطع (اختياري)</label>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="jw-step-thumb" id="jc-bk-prev" style="width:74px;height:58px;">${renderImg(cur) || "&#128247;"}</div>
            ${canPhoto() ? `<button type="button" class="jw-mini-photo-btn" style="padding:8px 12px;cursor:pointer;" onclick="var el=document.getElementById('jc-bk-file');if(el){el.value='';el.click();}">&#128247; اختيار صورة</button>` : ""}
            <input id="jc-bk-file" type="file" accept="image/*" style="position:fixed;left:-9999px;width:1px;height:1px;opacity:0.01;" onchange="jcPickPhoto(this, 1, 'jc-bk-prev')">
          </div>
        </div>
      </div>
    `, async () => {
      const code = document.getElementById("jc-bk-code").value.trim();
      const rating = document.getElementById("jc-bk-rat").value.trim();
      const label = document.getElementById("jc-bk-lbl").value.trim();
      if (!code || !rating || !label) throw new Error("يرجى إدخال رمز القاطع وسعته واسم الدائرة");
      const up = await resolveDraftUpload(modalPhotoDraft, cur, "قاطع " + code);
      const rawTrgStr = document.getElementById("jc-bk-trg").value.trim();
      const trgArr = rawTrgStr ? rawTrgStr.split(/[,،;|]+/).map((s) => s.trim()).filter(Boolean) : [];
      const item = {
        code, rating, label,
        target_panel_codes: trgArr,
        target_panel_code: trgArr.length ? trgArr.join(" ، ") : "",
        is_spare: Boolean(cur.is_spare) && trgArr.length === 0,
        cable: document.getElementById("jc-bk-cbl").value.trim(),
        notes: document.getElementById("jc-bk-nts").value.trim(),
        media_id: up.media_id,
        inline_src: up.inline_src
      };
      if (editIdx >= 0) list[editIdx] = item;
      else list.push(item);
      await savePanelPatch({ outgoing_breakers: list });
    }, "حفظ القاطع");
  };

  window.jcDeleteBreaker = async function (idx) {
    if (!canPanel()) return;
    const p = activePanel();
    if (!p) return;
    const list = Array.isArray(p.outgoing_breakers) ? p.outgoing_breakers.slice() : [];
    list.splice(idx, 1);
    await savePanelPatch({ outgoing_breakers: list });
  };

  // ==================== CARD 4 (v94): DEDICATED LOGBOOKS + MANDATORY ACCOUNT, DATE & TIME ====================
  function ensureCleanLogsCssV94() {
    if (document.getElementById("jade-v94-clean-logs-css")) return;
    const st = document.createElement("style");
    st.id = "jade-v94-clean-logs-css";
    st.textContent = `
      /* Permanently hide legacy "الصيانة والصور والتقارير" upload box & legacy "Schedule" English forms */
      #maint-action-tabs,
      #subview-pm,
      #subview-fault,
      #subview-cr,
      #subview-insp,
      #panel-insp-history-box,
      #panel-maint-overview-box > :not(.jc-card4-wrap),
      #panel-specs-box > :not(.jc-card1-wrap):not(.jw-detail-extras),
      #panel-feeding-box > :not(.jc-card2-wrap) {
        display: none !important;
      }
      /* === v100: Hide Language Switchers Everywhere Except Login View & Personal Profile Card === */
      #app-shell .jad-hdr-lang-pills,
      #jade-header-lang-stack .jad-hdr-lang-pills,
      #app-shell #settings-lang-switch,
      #app-shell .lang-switch:not(.jade-profile-lang-keep-v100) {
        display: none !important;
      }
      #view-login #login-lang-switch {
        display: inline-flex !important;
      }
      /* === v103: Clean Login Screen & Email Recovery Modal === */
      #view-login #lbl-brand-sub,
      #view-login #btn-admin-recovery,
      #view-login #wrap-admin-recovery-hidden,
      #view-login div:has(> #btn-admin-recovery),
      #jade-v54-email-rec-modal > div > p {
        display: none !important;
      }
      #view-login .jade-login-cover {
        margin-bottom: 14px !important;
      }
      .jade-prof-lang-wrap-v100 {
        background: #F8FAFE;
        border: 1.4px solid #DCE7F7;
        border-radius: 12px;
        padding: 10px 11px;
        margin-bottom: 11px;
        direction: rtl;
      }
      .jade-prof-lang-grid-v100 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 7px;
        margin-top: 7px;
      }
      .jade-prof-lang-btn-v100 {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 8px 6px;
        border-radius: 10px;
        border: 1.5px solid #CBD9EE;
        background: #FFFFFF;
        color: #1E3A8A;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.14s ease;
      }
      .jade-prof-lang-btn-v100.active {
        background: linear-gradient(135deg, #004AAD 0%, #0066FF 100%);
        color: #FFFFFF;
        border-color: #004AAD;
        box-shadow: 0 3px 10px rgba(0, 74, 173, 0.22);
      }

      /* === v100: Full-Space Panel-Hub-Styled Home Transformer Cards (1..6) & Bottom-Anchored Cover === */
      #tab-home .pending-banner,
      #tab-home .card.pending-banner,
      #tab-home [onclick*="handlePendingBannerClick"] {
        display: none !important;
      }
      #tab-home #jade-official-cover-banner.jade-official-cover {
        margin: 0 0 10px 0 !important;
        width: 100% !important;
        height: clamp(142px, 22.8dvh, 184px) !important;
        border-radius: 15px !important;
        overflow: hidden !important;
        background: linear-gradient(135deg, #0652A8 0%, #0A4D9C 100%) !important;
        box-shadow: 0 5px 15px rgba(10, 77, 156, 0.15) !important;
        border: 1px solid rgba(10, 77, 156, 0.16) !important;
        flex: 0 0 auto !important;
      }
      #tab-home #jade-official-cover-banner.jade-official-cover img {
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
        object-position: center bottom !important;
        display: block !important;
      }
      #tab-home > .sec-head {
        margin: 0 2px 9px 2px !important;
        padding: 0 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        flex: 0 0 auto !important;
      }
      #tab-home > .sec-head h3 {
        font-size: clamp(13.8px, 3.8vw, 15.6px) !important;
        font-weight: 900 !important;
        color: #0F294A !important;
        margin: 0 !important;
        line-height: 1.3 !important;
      }
      #tab-home > .sec-head .sync-ok {
        font-size: 11.8px !important;
      }
      #tab-home #tr-cards-grid {
        flex: 1 1 auto !important;
        min-height: 230px !important;
        max-height: 440px !important;
        display: grid !important;
        grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
        grid-template-rows: repeat(2, minmax(0, 1fr)) !important;
        gap: 10px !important;
        margin: 0 !important;
        padding-bottom: 6px !important;
        box-sizing: border-box !important;
      }
      #tab-home #tr-cards-grid .tr-card {
        height: 100% !important;
        box-sizing: border-box !important;
        background: #FFFFFF !important;
        border: 1.5px solid #DCE7F7 !important;
        border-top: 3.8px solid #0D6EFD !important;
        border-radius: 17px !important;
        box-shadow: 0 6px 18px rgba(13, 71, 161, 0.07) !important;
        padding: clamp(11px, 1.85dvh, 16px) 10px !important;
        min-height: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: stretch !important;
        justify-content: space-between !important;
        text-align: right !important;
        direction: rtl !important;
        gap: 6px !important;
        transition: transform 0.12s ease, box-shadow 0.12s ease !important;
      }
      #tab-home #tr-cards-grid .tr-card:active {
        transform: scale(0.985) !important;
      }
      #tab-home #tr-cards-grid .tr-card .tr-hub-top-v99 {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 4px !important;
      }
      html[dir="ltr"] #tab-home #tr-cards-grid .tr-card {
        direction: ltr !important;
        text-align: left !important;
      }
      html[dir="ltr"] #tab-home #tr-cards-grid .tr-card .tr-hub-main-v99,
      html[dir="ltr"] #tab-home #tr-cards-grid .tr-card .tr-title,
      html[dir="ltr"] #tab-home #tr-cards-grid .tr-card .tr-hub-sub-v99 {
        text-align: left !important;
      }
      .jade-sld-fs-header {
        flex: 0 0 auto !important;
        height: auto !important;
        min-height: 0 !important;
      }
      #tab-home #tr-cards-grid .tr-card .tr-hub-icon-v99,
      #tab-home #tr-cards-grid .tr-card .icon-box {
        width: clamp(34px, 4.8dvh, 41px) !important;
        height: clamp(34px, 4.8dvh, 41px) !important;
        min-width: 34px !important;
        min-height: 34px !important;
        flex-shrink: 0 !important;
        border-radius: 12px !important;
        background: #EFF6FF !important;
        border: 1px solid #DBEAFE !important;
        color: #0D6EFD !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      #tab-home #tr-cards-grid .tr-card .tr-hub-tag-v99 {
        font-size: 10px !important;
        font-weight: 900 !important;
        color: #0D6EFD !important;
        background: #F0F7FF !important;
        border: 1px solid #DBEAFE !important;
        border-radius: 7px !important;
        padding: 2px 5.5px !important;
        letter-spacing: 0.15px !important;
        white-space: nowrap !important;
        flex-shrink: 0 !important;
      }
      #tab-home #tr-cards-grid .tr-card .tr-hub-main-row-v105 {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 4px !important;
        min-width: 0 !important;
      }
      .jade-tr-edit-name-btn-v105 {
        width: 23px !important;
        height: 23px !important;
        min-width: 23px !important;
        min-height: 23px !important;
        border-radius: 7px !important;
        border: 1px solid #BFDBFE !important;
        background: #EFF6FF !important;
        color: #0A4D9C !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 0 !important;
        margin: 0 !important;
        cursor: pointer !important;
        flex-shrink: 0 !important;
        box-shadow: 0 1px 3px rgba(10, 77, 156, 0.10) !important;
        transition: background 0.12s ease, transform 0.12s ease !important;
      }
      .jade-tr-edit-name-btn-v105:hover,
      .jade-tr-edit-name-btn-v105:active {
        background: #DBEAFE !important;
        border-color: #60A5FA !important;
        transform: scale(1.06) !important;
      }
      #tab-home #tr-cards-grid .tr-card .tr-hub-txt-v99 {
        display: flex !important;
        flex-direction: column !important;
        justify-content: center !important;
        gap: 4px !important;
        min-width: 0 !important;
        flex: 1 1 auto !important;
      }
      #tab-home #tr-cards-grid .tr-card .tr-hub-main-v99,
      #tab-home #tr-cards-grid .tr-card .tr-title {
        font-size: clamp(12.6px, 3.45vw, 14.8px) !important;
        font-weight: 900 !important;
        color: #0F294A !important;
        line-height: 1.25 !important;
        margin: 0 !important;
        text-align: right !important;
      }
      #tab-home #tr-cards-grid .tr-card .tr-hub-sub-v99 {
        font-size: clamp(10.8px, 2.85vw, 12.2px) !important;
        font-weight: 700 !important;
        color: #64748B !important;
        line-height: 1.32 !important;
        margin: 0 !important;
        display: -webkit-box !important;
        -webkit-line-clamp: 2 !important;
        -webkit-box-orient: vertical !important;
        overflow: hidden !important;
      }
      #tab-home #tr-cards-grid .tr-card .tr-hub-pill-v99,
      #tab-home #tr-cards-grid .tr-card .tr-badge {
        display: block !important;
        width: 100% !important;
        box-sizing: border-box !important;
        background: #F0F7FF !important;
        color: #0A4D9C !important;
        border: 1px solid #CFE2FF !important;
        border-radius: 999px !important;
        padding: clamp(5px, 0.95dvh, 8px) 6px !important;
        font-size: clamp(10.2px, 2.65vw, 11.5px) !important;
        font-weight: 800 !important;
        line-height: 1.25 !important;
        text-align: center !important;
        margin: 0 !important;
      }
      /* Lock Home Screen cleanly inside mobile viewport (no unnecessary vertical scroll) */
      @media (min-height: 480px) {
        html.jade-home-fixed-html-v98-disabled,
        body.jade-home-fixed-v98-disabled {
          height: 100vh !important;
          height: 100dvh !important;
          max-height: 100dvh !important;
          overflow: hidden !important;
          overscroll-behavior: none !important;
        }
        body.jade-home-fixed-v98-disabled #app-shell {
          display: flex !important;
          flex-direction: column !important;
          height: 100vh !important;
          height: 100dvh !important;
          max-height: 100dvh !important;
          overflow: hidden !important;
        }
        body.jade-home-fixed-v98-disabled .top-bar {
          flex: 0 0 auto !important;
        }
        body.jade-home-fixed-v98-disabled main.container {
          flex: 1 1 auto !important;
          min-height: 0 !important;
          overflow: hidden !important;
          padding-top: 10px !important;
          padding-bottom: calc(68px + env(safe-area-inset-bottom, 0px)) !important;
          display: flex !important;
          flex-direction: column !important;
        }
        body.jade-home-fixed-v98-disabled #tab-home {
          flex: 1 1 auto !important;
          min-height: 0 !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
      }

      .jc-c4-tabs-v94 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
        margin-bottom: 13px;
        direction: rtl;
      }
      .jc-c4-tab-btn-v94 {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 9px 5px;
        border-radius: 13px;
        border: 1.5px solid #DCE7F7;
        background: #FFFFFF;
        color: #1E3A8A;
        font-family: inherit;
        font-size: 11.4px;
        line-height: 1.3;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.15s ease;
        text-align: center;
        min-width: 0;
      }
      .jc-c4-tab-btn-v94.active {
        background: linear-gradient(135deg, #004AAD 0%, #0066FF 100%);
        color: #FFFFFF;
        border-color: #004AAD;
        box-shadow: 0 4px 12px rgba(0, 74, 173, 0.22);
      }
      .jc-c4-tab-cnt-v94 {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 22px;
        height: 22px;
        padding: 0 6px;
        border-radius: 999px;
        font-size: 11.2px;
        font-weight: 900;
        background: #EFF6FF;
        color: #0A4D9C;
      }
      .jc-c4-tab-btn-v94.active .jc-c4-tab-cnt-v94 {
        background: rgba(255, 255, 255, 0.24);
        color: #FFFFFF;
      }
      .jc-log-sec-v94 {
        background: #FFFFFF;
        border-radius: 16px;
        border: 1.6px solid #DCE7F7;
        padding: 13px;
        margin-bottom: 14px;
        box-shadow: 0 3px 12px rgba(15, 41, 74, 0.05);
        direction: rtl;
      }
      .jc-log-sec-hdr-v94 {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 9px 11px;
        border-radius: 12px;
        margin-bottom: 11px;
      }
      .jc-log-entry-v94 {
        border: 1.3px solid #E2ECF9;
        border-radius: 13px;
        padding: 11px 12px;
        background: #FCFDFE;
        margin-bottom: 10px;
      }
      .jc-log-entry-v94:last-child {
        margin-bottom: 0;
      }
      .jc-audit-strip-v94 {
        background: #F1F6FD;
        border: 1px solid #D5E4FA;
        border-radius: 10px;
        padding: 7px 10px;
        margin: 7px 0 9px 0;
        font-size: 11.9px;
        color: #1E293B;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .jc-audit-dt-grid-v94 {
        display: flex;
        flex-wrap: wrap;
        gap: 10px 16px;
        align-items: center;
        color: #334155;
        font-size: 11.6px;
      }
    `;
    document.head.appendChild(st);
  }
  ensureCleanLogsCssV94();

  const TR_HUB_SVG_V100 = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0D6EFD" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';

  function getActiveLangV100() {
    const st = appState();
    const raw = (st && st.lang) || localStorage.getItem("jade_active_lang") || localStorage.getItem("jade_lang") || document.documentElement.lang || "ar";
    return (raw === "en" || raw === "tr") ? raw : "ar";
  }

  window.jadeSwitchProfileLangV100 = function (code) {
    const lang = (code === "en" || code === "tr") ? code : "ar";
    try {
      localStorage.setItem("jade_active_lang", lang);
      localStorage.setItem("jade_lang", lang);
      localStorage.setItem("lang", lang);
    } catch (_) {}
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    if (typeof window.setLang === "function") {
      try { window.setLang(lang); } catch (_) {}
    }
    ensureProfileLanguageControlV100(true);
    setTimeout(() => {
      decorateHomeTrCardsLikePanelHubV99(true);
      ensureProfileLanguageControlV100(true);
    }, 35);
    const msgs = {
      ar: "✓ تم تغيير لغة التطبيق إلى العربية",
      en: "✓ Application language changed to English",
      tr: "✓ Uygulama dili Türkçe olarak değiştirildi"
    };
    if (typeof window.showToast === "function") window.showToast(msgs[lang] || msgs.ar);
  };

  function ensureProfileLanguageControlV100(forceRefresh) {
    // 1. Hide standalone top settings-lang-switch card if outside #jade-my-profile-card
    const oldSetLangSw = document.getElementById("settings-lang-switch");
    if (oldSetLangSw && !oldSetLangSw.closest("#jade-my-profile-card")) {
      const parentCard = oldSetLangSw.closest(".card");
      if (parentCard && parentCard.id !== "jade-my-profile-card" && parentCard.id !== "admin-workspace") {
        parentCard.style.setProperty("display", "none", "important");
      }
    }

    // 2. Inject clean 3-language selector inside Personal Account Settings (#jade-my-profile-card)
    const profCard = document.getElementById("jade-my-profile-card");
    if (!profCard) return;

    let box = document.getElementById("jade-profile-lang-box-v100");
    if (!box) {
      box = document.createElement("div");
      box.id = "jade-profile-lang-box-v100";
      box.className = "jade-prof-lang-wrap-v100";
      const saveBtn = profCard.querySelector("#btn-jad-save-profile");
      if (saveBtn && saveBtn.parentElement === profCard) {
        profCard.insertBefore(box, saveBtn);
      } else {
        profCard.appendChild(box);
      }
      forceRefresh = true;
    }

    const curLang = getActiveLangV100();
    if (!forceRefresh && box.getAttribute("data-lang") === curLang) return;
    box.setAttribute("data-lang", curLang);

    box.innerHTML = `
      <div style="font-size:12.6px;font-weight:900;color:#0F294A;">&#127760; لغة التطبيق / واجهة الحساب</div>
      <div class="jade-prof-lang-grid-v100">
        <button type="button" class="jade-prof-lang-btn-v100 ${curLang === "ar" ? "active" : ""}" onclick="jadeSwitchProfileLangV100('ar')">
          ${curLang === "ar" ? "&#10003; " : ""}العربية (AR)
        </button>
        <button type="button" class="jade-prof-lang-btn-v100 ${curLang === "en" ? "active" : ""}" onclick="jadeSwitchProfileLangV100('en')">
          ${curLang === "en" ? "&#10003; " : ""}English (EN)
        </button>
        <button type="button" class="jade-prof-lang-btn-v100 ${curLang === "tr" ? "active" : ""}" onclick="jadeSwitchProfileLangV100('tr')">
          ${curLang === "tr" ? "&#10003; " : ""}Türkçe (TR)
        </button>
      </div>
    `;
  }
  window.jadeEnsureProfileLanguageControlV100 = ensureProfileLanguageControlV100;

  function isStrictAdminV105() {
    try {
      if (window.JADE_RBAC && typeof window.JADE_RBAC.me === "function") {
        const m = window.JADE_RBAC.me();
        if (m && m.role) return String(m.role).toLowerCase() === "admin";
      }
      const st = appState();
      if (st && st.me && st.me.role) {
        return String(st.me.role).toLowerCase() === "admin";
      }
      if (window.__JADE_ME__ && window.__JADE_ME__.role) {
        return String(window.__JADE_ME__.role).toLowerCase() === "admin";
      }
    } catch (_) {}
    return false;
  }
  window.jadeIsStrictAdminV105 = isStrictAdminV105;

  const DEFAULT_TR_MAP_V106 = {
    1: { ar: "محول 1 - المبنى الإداري", en: "Transformer 1 - Admin Building", tr: "Trafo 1 - İdari Bina" },
    2: { ar: "محول 2 - القص والطباعة", en: "Transformer 2 - Cutting & Printing", tr: "Trafo 2 - Kesim ve Baskı" },
    3: { ar: "محول 3 - الإنتاج الجديد", en: "Transformer 3 - New Production", tr: "Trafo 3 - Yeni Üretim" },
    4: { ar: "محول 4 - الإنتاج القديم", en: "Transformer 4 - Old Production", tr: "Trafo 4 - Eski Üretim" },
    5: { ar: "محول 5 - الكندية", en: "Transformer 5 - El-Kanadiya", tr: "Trafo 5 - Kanadiya" },
    6: { ar: "محول 6 - المصنع الجديد", en: "Transformer 6 - New Factory", tr: "Trafo 6 - Yeni Fabrika" }
  };

  const AR_PHRASES_V106 = [
    ["المبنى الإداري", "Admin Building", "İdari Bina"],
    ["المبني الاداري", "Admin Building", "İdari Bina"],
    ["القص والطباعة", "Cutting & Printing", "Kesim ve Baskı"],
    ["القص والطباعه", "Cutting & Printing", "Kesim ve Baskı"],
    ["الإنتاج الجديد", "New Production", "Yeni Üretim"],
    ["الانتاج الجديد", "New Production", "Yeni Üretim"],
    ["الإنتاج القديم", "Old Production", "Eski Üretim"],
    ["الانتاج القديم", "Old Production", "Eski Üretim"],
    ["المصنع الجديد", "New Factory", "Yeni Fabrika"],
    ["المصنع القديم", "Old Factory", "Eski Fabrika"],
    ["التعبئة والتغليف", "Packing & Packaging", "Paketleme"],
    ["محطة المياه", "Water Station", "Su İstasyonu"],
    ["معالجة المياه", "Water Treatment", "Su Arıtma"],
    ["غرفة المحول", "Transformer Room", "Trafo Odası"],
    ["الكندية", "El-Kanadiya", "Kanadiya"],
    ["الكنديه", "El-Kanadiya", "Kanadiya"],
    ["الإدارة", "Administration", "İdare"],
    ["الاداره", "Administration", "İdare"],
    ["الغزل", "Spinning", "İplik"],
    ["النسيج", "Weaving", "Dokuma"],
    ["التريكو", "Knitting", "Örme"],
    ["الحياكة", "Knitting", "Örme"],
    ["الصباغة", "Dyeing", "Boyahane"],
    ["الصباغه", "Dyeing", "Boyahane"],
    ["التجهيز", "Finishing", "Terbiye"],
    ["الخياطة", "Sewing", "Dikim"],
    ["التفصيل", "Tailoring", "Kesim-Dikim"],
    ["الطباعة", "Printing", "Baskı"],
    ["القص", "Cutting", "Kesim"],
    ["التعبئة", "Packing", "Paketleme"],
    ["المخازن", "Warehouses", "Depolar"],
    ["المخزن", "Warehouse", "Depo"],
    ["الجودة", "Quality", "Kalite"],
    ["الصيانة", "Maintenance", "Bakım"],
    ["الغلايات", "Boilers", "Kazan Dairesi"],
    ["الكمبروسرات", "Compressors", "Kompresör"],
    ["التكييف", "HVAC", "Klima"],
    ["التشيلر", "Chiller", "Chiller"],
    ["المولدات", "Generators", "Jeneratörler"],
    ["المولد", "Generator", "Jeneratör"],
    ["الطوارئ", "Emergency", "Acil"],
    ["الإنارة", "Lighting", "Aydınlatma"],
    ["الاناره", "Lighting", "Aydınlatma"],
    ["عنبر", "Hall", "Salon"],
    ["صالة", "Hall", "Salon"],
    ["صاله", "Hall", "Salon"],
    ["مبنى", "Building", "Bina"],
    ["مبني", "Building", "Bina"],
    ["قسم", "Dept.", "Bölüm"],
    ["خط", "Line", "Hat"],
    ["رقم", "No.", "No."],
    ["الرئيسية", "Main", "Ana"],
    ["رئيسية", "Main", "Ana"],
    ["الرئيسي", "Main", "Ana"],
    ["رئيسي", "Main", "Ana"],
    ["الفرعية", "Sub", "Tali"],
    ["فرعية", "Sub", "Tali"],
    ["الفرعي", "Sub", "Tali"],
    ["فرعي", "Sub", "Tali"],
    ["الجديدة", "New", "Yeni"],
    ["جديدة", "New", "Yeni"],
    ["الجديد", "New", "Yeni"],
    ["جديد", "New", "Yeni"],
    ["القديمة", "Old", "Eski"],
    ["قديمة", "Old", "Eski"],
    ["القديم", "Old", "Eski"],
    ["قديم", "Old", "Eski"],
    ["جاد", "Jade", "Jade"]
  ].sort((a, b) => b[0].length - a[0].length);

  const AR_CHAR_MAP_V106 = {
    "ا":"a","أ":"a","إ":"e","آ":"a","ب":"b","ت":"t","ث":"th","ج":"g","ح":"h","خ":"kh",
    "د":"d","ذ":"z","ر":"r","ز":"z","س":"s","ش":"sh","ص":"s","ض":"d","ط":"t","ظ":"z",
    "ع":"a","غ":"gh","ف":"f","ق":"q","ك":"k","ل":"l","م":"m","ن":"n","ه":"h","ة":"a",
    "و":"w","ي":"y","ى":"a","ئ":"e","ؤ":"o","ء":""
  };

  function toAsciiDigitsV106(s) {
    return String(s || "")
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  }

  function hasArabicV106(s) {
    return /[\u0600-\u06FF]/.test(String(s || ""));
  }

  function translateArSegmentV106(seg, targetLang, isMain, trNum) {
    let clean = toAsciiDigitsV106(seg).trim();
    if (!clean) return "";
    if (!hasArabicV106(clean)) return clean;
    if (typeof window.jadeTranslateText === "function" && (targetLang === "en" || targetLang === "tr")) {
      const viaLex = String(window.jadeTranslateText(clean, targetLang) || "").trim();
      if (viaLex && !hasArabicV106(viaLex)) return viaLex;
    }

    const mTr = clean.match(/^(?:ال)?محول(?:\s+رقم)?\s*(\d+)$/);
    if (mTr) {
      return targetLang === "tr" ? ("Trafo " + mTr[1]) : ("Transformer " + mTr[1]);
    }
    let out = clean;
    for (let i = 0; i < AR_PHRASES_V106.length; i++) {
      const [arP, enP, trP] = AR_PHRASES_V106[i];
      if (out.includes(arP)) {
        out = out.split(arP).join(" " + (targetLang === "tr" ? trP : enP) + " ");
      }
    }
    out = out.replace(/(?:ال)?محول/g, targetLang === "tr" ? " Trafo " : " Transformer ");
    if (hasArabicV106(out)) {
      out = out.split(/\s+/).map((tok) => {
        if (!hasArabicV106(tok)) return tok;
        const stripped = tok.replace(/^ال/, "");
        const lat = Array.from(stripped).map((ch) => (ch in AR_CHAR_MAP_V106 ? AR_CHAR_MAP_V106[ch] : ch)).join("");
        return lat ? (lat.charAt(0).toUpperCase() + lat.slice(1)) : "";
      }).filter(Boolean).join(" ");
    }
    out = out.replace(/\s+/g, " ").replace(/^[-–—\s]+|[-–—\s]+$/g, "").trim();
    if (!out && isMain) return targetLang === "tr" ? ("Trafo " + trNum) : ("Transformer " + trNum);
    return out;
  }

  function splitTrTitlePartsV106(rawTitle, trNum, langCode) {
    const lg = langCode || getActiveLangV100();
    const fallbackMain = lg === "tr" ? ("Trafo " + trNum) : (lg === "en" ? ("Transformer " + trNum) : ("محول " + trNum));
    const clean = String(rawTitle || "").trim() || fallbackMain;
    // Split ONLY on spaced hyphen (" - ") or en/em dash so "TR-1" never splits into "TR" and "1"!
    const dashParts = clean.split(/\s+[-–—]\s+|\s*[–—]\s*/).filter(Boolean);
    if (dashParts.length >= 2) {
      return {
        main: dashParts[0].trim(),
        sub: dashParts.slice(1).join(" - ").trim()
      };
    }
    const mLeg = clean.match(/^(TR-\d+|Transformer\s+\d+|Trafo\s+\d+|محول\s+\d+)\s+(.+)$/i);
    if (mLeg) {
      const subClean = mLeg[2].replace(/\s*\(\d+\s*A\)\s*$/i, "").trim();
      const mainNorm = /^TR-(\d+)$/i.test(mLeg[1]) && lg === "en"
        ? ("Transformer " + mLeg[1].split("-")[1])
        : mLeg[1].trim();
      return { main: mainNorm, sub: subClean };
    }
    return { main: clean, sub: "" };
  }

  function resolveLiveTransformerTitleV106(trNumInt, explicitLang) {
    const n = Number(trNumInt) || 1;
    const lg = explicitLang || getActiveLangV100();
    const st = appState() || {};
    const list = Array.isArray(st.transformers) ? st.transformers : [];
    const found = list.find((x) => Number(x && x.room_number) === n);
    const defs = DEFAULT_TR_MAP_V106[n] || { ar: "محول " + n, en: "Transformer " + n, tr: "Trafo " + n };

    if (found) {
      const arRaw = String(found.title_ar || defs.ar).trim();
      if (lg === "ar") return arRaw;

      const targetRaw = String((lg === "tr" ? found.title_tr : found.title_en) || "").trim();
      // If target language string is missing or accidentally contains Arabic script, auto-translate from arRaw on the fly!
      if (!targetRaw || hasArabicV106(targetRaw)) {
        const arParts = splitTrTitlePartsV106(arRaw, n, "ar");
        const tMain = translateArSegmentV106(arParts.main, lg, true, n);
        const tSub = arParts.sub ? translateArSegmentV106(arParts.sub, lg, false, n) : "";
        return tSub ? `${tMain} - ${tSub}` : tMain;
      }
      // Clean legacy "TR-1 Admin Building (1600A)" format into "Transformer 1 - Admin Building"
      if (lg === "en" && /^TR-\d+\s+.+\(\d+A\)$/i.test(targetRaw)) {
        const p = splitTrTitlePartsV106(targetRaw, n, "en");
        return p.sub ? `${p.main} - ${p.sub}` : p.main;
      }
      return targetRaw;
    }
    return defs[lg] || defs.ar;
  }

  const TR_EDIT_PENCIL_SVG_V105 = `<svg width="12.5" height="12.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`;

  function decorateHomeTrCardsLikePanelHubV99(forceRedecorate) {
    const grid = document.getElementById("tr-cards-grid");
    if (!grid) return;
    const isAdminNow = isStrictAdminV105();
    const lg = getActiveLangV100();
    const cards = grid.querySelectorAll(".tr-card");
    cards.forEach((card, idx) => {
      const oc = card.getAttribute("onclick") || "";
      const mNum = oc.match(/openTransformerRoomModal\(\s*(\d+)\s*\)/);
      const trNum = mNum ? mNum[1] : String(idx + 1);
      const liveTitle = resolveLiveTransformerTitleV106(Number(trNum), lg);
      const prevRoleTag = card.getAttribute("data-v105-adm") || "";
      const prevLangTag = card.getAttribute("data-v106-lang") || "";
      const prevTitleTag = card.getAttribute("data-v99-raw-title") || "";
      const wantRoleTag = isAdminNow ? "1" : "0";

      if (
        !forceRedecorate &&
        card.getAttribute("data-v99-styled") === "1" &&
        prevRoleTag === wantRoleTag &&
        prevLangTag === lg &&
        prevTitleTag === liveTitle
      ) {
        return;
      }

      card.setAttribute("data-v99-raw-title", liveTitle);
      card.setAttribute("data-v105-adm", wantRoleTag);
      card.setAttribute("data-v106-lang", lg);

      const badgeTxt = lg === "tr" ? "Şemayı Gör" : (lg === "en" ? "View Diagram" : "عرض الصورة");
      const editTip = lg === "tr" ? "Trafo adını düzenle (Yalnızca Admin)" : (lg === "en" ? "Edit transformer name (Admin only)" : "تعديل اسم المحول (للأدمن فقط)");

      const parts = splitTrTitlePartsV106(liveTitle, trNum, lg);
      const mainT = parts.main;
      const subT = parts.sub;

      const adminEditBtnHtml = isAdminNow
        ? `<button type="button" class="jade-tr-edit-name-btn-v105" data-tr-edit-num="${esc(trNum)}" onclick="event.preventDefault();event.stopPropagation();window.jadeOpenRenameTrModalV105(${Number(trNum)});return false;" title="${esc(editTip)}" aria-label="${esc(editTip)}">${TR_EDIT_PENCIL_SVG_V105}</button>`
        : "";

      const existingLock = card.querySelector(".jade-tr-card-lock-pill-v71");
      card.innerHTML = `
        <div class="tr-hub-top-v99">
          <div class="tr-hub-icon-v99">${TR_HUB_SVG_V100}</div>
          <span class="tr-hub-tag-v99" dir="ltr">TR-${esc(trNum)}</span>
        </div>
        <div class="tr-hub-txt-v99">
          <div class="tr-hub-main-row-v105">
            <div class="tr-hub-main-v99" style="flex:1;min-width:0;">${esc(mainT)}</div>
            ${adminEditBtnHtml}
          </div>
          ${subT ? `<div class="tr-hub-sub-v99">${esc(subT)}</div>` : ""}
        </div>
        <span class="tr-hub-pill-v99">&#9889; ${esc(badgeTxt)}</span>
      `;
      if (existingLock) card.appendChild(existingLock);
      card.setAttribute("data-v99-styled", "1");
    });

    // Also keep open #tr-modal-title localized cleanly (without injecting any SVG or extra wrapper inside #modal-tr-image header!)
    const trModal = document.getElementById("modal-tr-image");
    const trTitleEl = document.getElementById("tr-modal-title");
    if (trModal && trTitleEl && !trModal.classList.contains("hidden")) {
      const activeRoom = Number((appState() && appState().activeTrRoom) || trTitleEl.getAttribute("data-tr-num") || 0);
      if (activeRoom >= 1 && activeRoom <= 6) {
        trTitleEl.setAttribute("data-tr-num", String(activeRoom));
        trTitleEl.textContent = resolveLiveTransformerTitleV106(activeRoom, lg);
      }
    }
  }
  window.jadeDecorateHomeTrCardsV99 = decorateHomeTrCardsLikePanelHubV99;

  // Capture-phase guard so tapping the Admin pencil button on a .tr-card NEVER opens the SLD modal
  document.addEventListener("click", function (ev) {
    const editBtn = ev.target && ev.target.closest ? ev.target.closest(".jade-tr-edit-name-btn-v105") : null;
    if (!editBtn) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
    const trNum = parseInt(editBtn.getAttribute("data-tr-edit-num") || "0", 10);
    if (trNum >= 1 && trNum <= 6 && isStrictAdminV105()) {
      window.jadeOpenRenameTrModalV105(trNum);
    }
  }, true);

  const RENAME_MODAL_I18N_V106 = {
    ar: {
      dir: "rtl", align: "right",
      hdr: "تعديل اسم المحول",
      admOnly: "🔒 للأدمن فقط",
      prevLbl: "معاينة شكل الكارت في الشاشة الرئيسية:",
      mainLbl: "الاسم الرئيسي للمحول",
      mainPh: "مثال: محول 1",
      subLbl: "الوصف / المبنى أو القسم (اختياري)",
      subPh: "مثال: المبنى الإداري",
      autoTrNote: "🌐 الترجمة التلقائية للإنجليزية والتركية (تتحدث تلقائياً ويمكنك تعديلها):",
      saveBtn: "💾 حفظ اسم المحول",
      resetBtn: "↺ الافتراضي",
      cancelBtn: "إلغاء",
      savedToast: "✓ تم تحديث اسم المحول بنجاح",
      resetToast: "✓ تمت استعادة الاسم الافتراضي للمحول"
    },
    en: {
      dir: "ltr", align: "left",
      hdr: "Edit Transformer Name",
      admOnly: "🔒 Admin Only",
      prevLbl: "Home Screen Card Preview:",
      mainLbl: "Transformer Main Name",
      mainPh: "e.g. Transformer 1",
      subLbl: "Subtitle / Building or Dept. (optional)",
      subPh: "e.g. Admin Building",
      autoTrNote: "🌐 Arabic & Turkish Translations (auto-synced or customize):",
      saveBtn: "💾 Save Name",
      resetBtn: "↺ Default",
      cancelBtn: "Cancel",
      savedToast: "✓ Transformer name updated",
      resetToast: "✓ Default transformer name restored"
    },
    tr: {
      dir: "ltr", align: "left",
      hdr: "Trafo Adını Düzenle",
      admOnly: "🔒 Yalnızca Admin",
      prevLbl: "Ana Ekran Kart Önizlemesi:",
      mainLbl: "Trafo Ana Adı",
      mainPh: "Örn: Trafo 1",
      subLbl: "Bölüm / Bina Açıklaması (isteğe bağlı)",
      subPh: "Örn: İdari Bina",
      autoTrNote: "🌐 Arapça ve İngilizce Karşılıkları (otomatik veya düzenleyin):",
      saveBtn: "💾 Kaydet",
      resetBtn: "↺ Varsayılan",
      cancelBtn: "İptal",
      savedToast: "✓ Trafo adı güncellendi",
      resetToast: "✓ Varsayılan trafo adı geri yüklendi"
    }
  };

  let _jtr106TouchedEn = false;
  let _jtr106TouchedTr = false;
  let _jtr106TouchedAr = false;

  function ensureRenameTrModalDomV105() {
    let modal = document.getElementById("jade-modal-rename-tr-v105");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "jade-modal-rename-tr-v105";
    modal.className = "modal-backdrop hidden";
    modal.style.cssText = "z-index:10060;padding:14px;";
    modal.onclick = function (ev) {
      if (ev.target === modal) window.jadeCloseRenameTrModalV105();
    };
    modal.innerHTML = `
      <div id="jtr105-modal-box" class="modal-box" onclick="event.stopPropagation()" style="max-width:415px;width:100%;border-radius:18px;padding:15px 16px;box-shadow:0 18px 46px rgba(15,23,42,0.28);border:1.5px solid #BFDBFE;max-height:92dvh;overflow-y:auto;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <h3 id="jtr105-modal-hdr" style="margin:0;font-size:15.5px;font-weight:900;color:#0A4D9C;"></h3>
            <span id="jtr105-adm-pill" style="font-size:10.5px;font-weight:900;background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;border-radius:999px;padding:2px 8px;"></span>
          </div>
          <button type="button" onclick="jadeCloseRenameTrModalV105()" style="background:none;border:none;font-size:21px;line-height:1;color:#64748B;cursor:pointer;padding:2px 6px;">&times;</button>
        </div>

        <input type="hidden" id="jtr105-room-num" value="1">
        <input type="hidden" id="jtr105-src-lang" value="ar">

        <div style="background:#F8FAFE;border:1.3px solid #DCE7F7;border-radius:13px;padding:9px 12px;margin-bottom:11px;">
          <div id="jtr105-prev-lbl" style="font-size:10.8px;font-weight:800;color:#64748B;margin-bottom:4px;"></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div id="jtr105-prev-main" style="font-size:14px;font-weight:900;color:#0F294A;"></div>
              <div id="jtr105-prev-sub" style="font-size:11.6px;font-weight:700;color:#64748B;margin-top:2px;"></div>
            </div>
            <span id="jtr105-prev-tag" dir="ltr" style="font-size:11px;font-weight:900;color:#0D6EFD;background:#EFF6FF;border:1px solid #DBEAFE;border-radius:8px;padding:3px 8px;">TR-1</span>
          </div>
        </div>

        <div style="margin-bottom:9px;">
          <label for="jtr105-inp-main" style="display:block;font-size:12.2px;font-weight:800;color:#0F294A;margin-bottom:3px;"><span id="jtr105-lbl-main"></span> <span style="color:#DC2626;">*</span></label>
          <input id="jtr105-inp-main" type="text" maxlength="80" class="jw-inp" style="width:100%;box-sizing:border-box;" oninput="jadeOnPrimaryTrNameInputV106()">
        </div>

        <div style="margin-bottom:10px;">
          <label id="jtr105-lbl-sub" for="jtr105-inp-sub" style="display:block;font-size:12.2px;font-weight:800;color:#0F294A;margin-bottom:3px;"></label>
          <input id="jtr105-inp-sub" type="text" maxlength="80" class="jw-inp" style="width:100%;box-sizing:border-box;" oninput="jadeOnPrimaryTrNameInputV106()">
        </div>

        <div style="margin-bottom:11px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:9px 10px;">
          <div id="jtr105-i18n-note" style="font-size:11.2px;font-weight:800;color:#334155;margin-bottom:7px;"></div>
          <div id="jtr105-wrap-ar" style="margin-bottom:7px;">
            <label style="display:block;font-size:10.8px;font-weight:800;color:#475569;margin-bottom:2px;">العربية (AR)</label>
            <input id="jtr105-inp-ar" type="text" maxlength="120" dir="rtl" class="jw-inp" style="width:100%;box-sizing:border-box;text-align:right;font-size:12.2px;padding:7px 9px;" oninput="jadeMarkTrLangTouchedV106('ar')">
          </div>
          <div id="jtr105-wrap-en" style="margin-bottom:7px;">
            <label style="display:block;font-size:10.8px;font-weight:800;color:#475569;margin-bottom:2px;">English (EN)</label>
            <input id="jtr105-inp-en" type="text" maxlength="120" dir="ltr" class="jw-inp" style="width:100%;box-sizing:border-box;text-align:left;font-size:12.2px;padding:7px 9px;" oninput="jadeMarkTrLangTouchedV106('en')">
          </div>
          <div id="jtr105-wrap-tr">
            <label style="display:block;font-size:10.8px;font-weight:800;color:#475569;margin-bottom:2px;">Türkçe (TR)</label>
            <input id="jtr105-inp-tr" type="text" maxlength="120" dir="ltr" class="jw-inp" style="width:100%;box-sizing:border-box;text-align:left;font-size:12.2px;padding:7px 9px;" oninput="jadeMarkTrLangTouchedV106('tr')">
          </div>
        </div>

        <div id="jtr105-err-box" class="hidden" style="margin-bottom:10px;background:#FEF2F2;border:1px solid #FECACA;color:#B91C1C;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:800;"></div>

        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
          <button type="button" id="jtr105-btn-save" class="btn btn-blue" style="flex:1.5;padding:10px 13px;font-size:13px;font-weight:900;" onclick="jadeSubmitRenameTrV105()"></button>
          <button type="button" id="jtr105-btn-reset" class="btn btn-outline" style="padding:10px 10px;font-size:11.6px;font-weight:800;" onclick="jadeResetDefaultTrNameV105()"></button>
          <button type="button" id="jtr105-btn-cancel" class="btn btn-outline" style="padding:10px 11px;font-size:12px;" onclick="jadeCloseRenameTrModalV105()"></button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  window.jadeMarkTrLangTouchedV106 = function (which) {
    if (which === "en") _jtr106TouchedEn = true;
    if (which === "tr") _jtr106TouchedTr = true;
    if (which === "ar") _jtr106TouchedAr = true;
  };

  window.jadeOnPrimaryTrNameInputV106 = function () {
    const num = parseInt((document.getElementById("jtr105-room-num") || {}).value || "1", 10) || 1;
    const srcLang = ((document.getElementById("jtr105-src-lang") || {}).value || "ar").toLowerCase();
    const fallbackMain = srcLang === "tr" ? ("Trafo " + num) : (srcLang === "en" ? ("Transformer " + num) : ("محول " + num));
    const mainVal = ((document.getElementById("jtr105-inp-main") || {}).value || "").trim() || fallbackMain;
    const subVal = ((document.getElementById("jtr105-inp-sub") || {}).value || "").trim();

    const pMain = document.getElementById("jtr105-prev-main");
    const pSub = document.getElementById("jtr105-prev-sub");
    const pTag = document.getElementById("jtr105-prev-tag");
    if (pMain) pMain.textContent = mainVal;
    if (pSub) {
      pSub.textContent = subVal;
      pSub.style.display = subVal ? "block" : "none";
    }
    if (pTag) pTag.textContent = "TR-" + num;

    const arInp = document.getElementById("jtr105-inp-ar");
    const enInp = document.getElementById("jtr105-inp-en");
    const trInp = document.getElementById("jtr105-inp-tr");

    if (srcLang === "ar") {
      if (!_jtr106TouchedEn && enInp) {
        const em = translateArSegmentV106(mainVal, "en", true, num);
        const es = subVal ? translateArSegmentV106(subVal, "en", false, num) : "";
        enInp.value = es ? `${em} - ${es}` : em;
      }
      if (!_jtr106TouchedTr && trInp) {
        const tm = translateArSegmentV106(mainVal, "tr", true, num);
        const ts = subVal ? translateArSegmentV106(subVal, "tr", false, num) : "";
        trInp.value = ts ? `${tm} - ${ts}` : tm;
      }
    } else if (srcLang === "en") {
      const fullEn = subVal ? `${mainVal} - ${subVal}` : mainVal;
      if (!_jtr106TouchedTr && trInp) {
        trInp.value = fullEn.replace(/^Transformer\b/i, "Trafo");
      }
      if (!_jtr106TouchedAr && arInp && !arInp.value.trim()) {
        arInp.value = "محول " + num + (subVal ? (" - " + subVal) : "");
      }
    } else if (srcLang === "tr") {
      const fullTr = subVal ? `${mainVal} - ${subVal}` : mainVal;
      if (!_jtr106TouchedEn && enInp) {
        enInp.value = fullTr.replace(/^Trafo\b/i, "Transformer");
      }
      if (!_jtr106TouchedAr && arInp && !arInp.value.trim()) {
        arInp.value = "محول " + num + (subVal ? (" - " + subVal) : "");
      }
    }
  };

  window.jadeCloseRenameTrModalV105 = function () {
    const m = document.getElementById("jade-modal-rename-tr-v105");
    if (m) m.classList.add("hidden");
  };

  window.jadeOpenRenameTrModalV105 = function (roomNum) {
    const lg = getActiveLangV100();
    const L = RENAME_MODAL_I18N_V106[lg] || RENAME_MODAL_I18N_V106.ar;
    if (!isStrictAdminV105()) {
      toast("تعديل اسم المحول متاح لحساب الأدمن فقط");
      return;
    }
    const n = parseInt(String(roomNum || "1"), 10);
    if (!(n >= 1 && n <= 6)) return;
    const modal = ensureRenameTrModalDomV105();

    _jtr106TouchedEn = false;
    _jtr106TouchedTr = false;
    _jtr106TouchedAr = false;

    const box = document.getElementById("jtr105-modal-box");
    if (box) {
      box.style.direction = L.dir;
      box.style.textAlign = L.align;
    }
    document.getElementById("jtr105-room-num").value = String(n);
    document.getElementById("jtr105-src-lang").value = lg;
    document.getElementById("jtr105-modal-hdr").textContent = `${L.hdr} (TR-${n})`;
    document.getElementById("jtr105-adm-pill").textContent = L.admOnly;
    document.getElementById("jtr105-prev-lbl").textContent = L.prevLbl;
    document.getElementById("jtr105-lbl-main").textContent = L.mainLbl;
    document.getElementById("jtr105-inp-main").placeholder = L.mainPh;
    document.getElementById("jtr105-lbl-sub").textContent = L.subLbl;
    document.getElementById("jtr105-inp-sub").placeholder = L.subPh;
    document.getElementById("jtr105-i18n-note").textContent = L.autoTrNote;
    document.getElementById("jtr105-btn-save").textContent = L.saveBtn;
    document.getElementById("jtr105-btn-reset").textContent = L.resetBtn;
    document.getElementById("jtr105-btn-cancel").textContent = L.cancelBtn;

    // Show the OTHER two language inputs so Admin sees live auto-translations without duplication
    document.getElementById("jtr105-wrap-ar").style.display = lg === "ar" ? "none" : "block";
    document.getElementById("jtr105-wrap-en").style.display = lg === "en" ? "none" : "block";
    document.getElementById("jtr105-wrap-tr").style.display = lg === "tr" ? "none" : "block";

    const curAr = resolveLiveTransformerTitleV106(n, "ar");
    const curEn = resolveLiveTransformerTitleV106(n, "en");
    const curTr = resolveLiveTransformerTitleV106(n, "tr");
    const primaryStr = lg === "tr" ? curTr : (lg === "en" ? curEn : curAr);
    const parts = splitTrTitlePartsV106(primaryStr, n, lg);

    document.getElementById("jtr105-inp-main").value = parts.main;
    document.getElementById("jtr105-inp-sub").value = parts.sub;
    document.getElementById("jtr105-inp-ar").value = curAr;
    document.getElementById("jtr105-inp-en").value = curEn;
    document.getElementById("jtr105-inp-tr").value = curTr;

    const errBox = document.getElementById("jtr105-err-box");
    if (errBox) { errBox.classList.add("hidden"); errBox.textContent = ""; }

    window.jadeOnPrimaryTrNameInputV106();
    modal.classList.remove("hidden");
    setTimeout(() => {
      const inp = document.getElementById("jtr105-inp-main");
      if (inp) { try { inp.focus(); inp.select(); } catch (_) {} }
    }, 60);
  };

  async function applyRenamedTransformersToClientStateV105(roomNum, data) {
    const st = appState();
    if (st) {
      if (Array.isArray(data.transformers) && data.transformers.length) {
        st.transformers = data.transformers;
      } else if (data.transformer) {
        if (!Array.isArray(st.transformers)) st.transformers = [];
        const idx = st.transformers.findIndex((x) => Number(x && x.room_number) === Number(roomNum));
        if (idx >= 0) st.transformers[idx] = data.transformer;
        else st.transformers.push(data.transformer);
      }
    }
    const grid = document.getElementById("tr-cards-grid");
    if (grid) {
      grid.querySelectorAll(".tr-card").forEach((c) => {
        c.removeAttribute("data-v99-raw-title");
        c.removeAttribute("data-v106-lang");
      });
    }
    decorateHomeTrCardsLikePanelHubV99(true);
    try {
      const b = bridge();
      if (b && typeof b.refreshOperationalData === "function") {
        await b.refreshOperationalData();
        decorateHomeTrCardsLikePanelHubV99(true);
      }
    } catch (_) {}
  }

  window.jadeSubmitRenameTrV105 = async function (resetDefaultFlag) {
    const lg = getActiveLangV100();
    const L = RENAME_MODAL_I18N_V106[lg] || RENAME_MODAL_I18N_V106.ar;
    if (!isStrictAdminV105()) {
      toast("تعديل اسم المحول متاح لحساب الأدمن فقط");
      return;
    }
    const num = parseInt((document.getElementById("jtr105-room-num") || {}).value || "0", 10);
    const srcLang = ((document.getElementById("jtr105-src-lang") || {}).value || lg || "ar").toLowerCase();
    const mainName = ((document.getElementById("jtr105-inp-main") || {}).value || "").trim();
    const subName = ((document.getElementById("jtr105-inp-sub") || {}).value || "").trim();
    const titleAr = ((document.getElementById("jtr105-inp-ar") || {}).value || "").trim();
    const titleEn = ((document.getElementById("jtr105-inp-en") || {}).value || "").trim();
    const titleTr = ((document.getElementById("jtr105-inp-tr") || {}).value || "").trim();
    const errBox = document.getElementById("jtr105-err-box");
    const saveBtn = document.getElementById("jtr105-btn-save");
    const resetBtn = document.getElementById("jtr105-btn-reset");

    const showErr = (msg) => {
      if (errBox) {
        errBox.textContent = "⚠️ " + msg;
        errBox.classList.remove("hidden");
      } else {
        toast(msg);
      }
    };

    if (!(num >= 1 && num <= 6)) {
      showErr("Invalid transformer number");
      return;
    }
    if (!resetDefaultFlag && !mainName) {
      showErr(lg === "en" ? "Please enter the main transformer name" : (lg === "tr" ? "Lütfen trafo adını girin" : "يرجى كتابة الاسم الرئيسي للمحول"));
      const inp = document.getElementById("jtr105-inp-main");
      if (inp) inp.focus();
      return;
    }

    const fullPrimary = subName ? `${mainName} - ${subName}` : mainName;
    const payload = resetDefaultFlag
      ? { reset_default: true }
      : {
          source_lang: srcLang,
          main_name: mainName,
          sub_name: subName,
          title_ar: srcLang === "ar" ? fullPrimary : titleAr,
          title_en: srcLang === "en" ? fullPrimary : titleEn,
          title_tr: srcLang === "tr" ? fullPrimary : titleTr
        };

    if (saveBtn) saveBtn.disabled = true;
    if (resetBtn) resetBtn.disabled = true;
    try {
      const tok = (appState() && appState().token) || localStorage.getItem("jade_session_token") || localStorage.getItem("jade_token") || "";
      const hdrs = { "Content-Type": "application/json", "Accept": "application/json" };
      if (tok) hdrs["Authorization"] = "Bearer " + tok;
      const resp = await window.fetch(`/api/admin/transformers/${num}/rename-v105`, {
        method: "POST",
        headers: hdrs,
        body: JSON.stringify(payload)
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        showErr(data.message || data.error || "Save failed");
        return;
      }
      await applyRenamedTransformersToClientStateV105(num, data);
      window.jadeCloseRenameTrModalV105();
      toast(resetDefaultFlag ? `${L.resetToast} (TR-${num})` : `${L.savedToast} (TR-${num})`);
    } catch (_) {
      showErr("Network error while saving");
    } finally {
      if (saveBtn) saveBtn.disabled = false;
      if (resetBtn) resetBtn.disabled = false;
    }
  };

  window.jadeResetDefaultTrNameV105 = function () {
    return window.jadeSubmitRenameTrV105(true);
  };

  function syncHomeFixedViewportV98() {
    try {
      const shell = document.getElementById("app-shell");
      const home = document.getElementById("tab-home");
      const det = document.getElementById("view-panel-detail");
      const qr = document.getElementById("tab-qr");
      const pnls = document.getElementById("tab-panels");
      const sets = document.getElementById("tab-settings");

      const pendTitle = document.getElementById("lbl-pending-title");
      if (pendTitle) {
        const pCard = pendTitle.closest(".pending-banner, .card");
        if (pCard) pCard.style.setProperty("display", "none", "important");
      }

      decorateHomeTrCardsLikePanelHubV99(false);
      ensureProfileLanguageControlV100(false);

      const isHomeActive = Boolean(
        shell && !shell.classList.contains("hidden") &&
        home && !home.classList.contains("hidden") &&
        (!det || det.classList.contains("hidden")) &&
        (!qr || qr.classList.contains("hidden")) &&
        (!pnls || pnls.classList.contains("hidden")) &&
        (!sets || sets.classList.contains("hidden"))
      );

      document.documentElement.classList.toggle("jade-home-fixed-html-v98", isHomeActive);
      document.body.classList.toggle("jade-home-fixed-v98", isHomeActive);
      if (isHomeActive && window.scrollY > 0) {
        window.scrollTo(0, 0);
      }
    } catch (_) {}
  }
  window.jadeSyncHomeFixedViewportV98 = syncHomeFixedViewportV98;

  function installHomeViewportHooksV98() {
    syncHomeFixedViewportV98();
    if (typeof window.openTransformerRoomModal === "function" && !window.openTransformerRoomModal.__v106TitleWrapped) {
      const origOpenTr = window.openTransformerRoomModal;
      const wrappedOpenTr = function (roomNum) {
        const res = origOpenTr.apply(this, arguments);
        const titleEl = document.getElementById("tr-modal-title");
        if (titleEl && roomNum >= 1 && roomNum <= 6) {
          titleEl.setAttribute("data-tr-num", String(roomNum));
          titleEl.textContent = resolveLiveTransformerTitleV106(Number(roomNum));
        }
        return res;
      };
      wrappedOpenTr.__v106TitleWrapped = true;
      window.openTransformerRoomModal = wrappedOpenTr;
    }
    ["switchTab", "openPanelDetail", "closePanelDetail", "setLang", "jadeOpenAdminSection"].forEach((fn) => {
      if (typeof window[fn] === "function" && !window[fn].__v100HomeWrapped) {
        const orig = window[fn];
        const wrapped = function () {
          const r = orig.apply(this, arguments);
          syncHomeFixedViewportV98();
          setTimeout(() => {
            syncHomeFixedViewportV98();
            ensureProfileLanguageControlV100(true);
          }, 40);
          return r;
        };
        wrapped.__v100HomeWrapped = true;
        window[fn] = wrapped;
      }
    });
    const watchIds = ["app-shell", "tab-home", "tab-qr", "tab-panels", "tab-settings", "view-panel-detail"];
    const homeAttrObs = new MutationObserver(() => syncHomeFixedViewportV98());
    watchIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) homeAttrObs.observe(el, { attributes: true, attributeFilter: ["class", "style"] });
    });
    const trGrid = document.getElementById("tr-cards-grid");
    if (trGrid) {
      const gridObs = new MutationObserver(() => decorateHomeTrCardsLikePanelHubV99(false));
      gridObs.observe(trGrid, { childList: true });
    }
    const tabSet = document.getElementById("tab-settings");
    if (tabSet) {
      const setObs = new MutationObserver(() => ensureProfileLanguageControlV100(false));
      setObs.observe(tabSet, { childList: true, subtree: true });
    }
    window.addEventListener("resize", syncHomeFixedViewportV98);
    window.addEventListener("orientationchange", () => setTimeout(syncHomeFixedViewportV98, 80));
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(installHomeViewportHooksV98, 50));
  } else {
    setTimeout(installHomeViewportHooksV98, 50);
  }


  let jcActiveCard4TabV94 = "photos";
  window.jcSwitchCard4LogTabV94 = function (tabKey) {
    jcActiveCard4TabV94 = ["photos", "notes", "faults", "alarms", "report", "maint"].includes(tabKey) ? tabKey : "photos";
    injectAll4CardToolbars();
    if (jcActiveCard4TabV94 === "alarms" && typeof window.jadeLoadPanelSpecsV87 === "function") {
      setTimeout(() => { try { window.jadeLoadPanelSpecsV87(); } catch (_) {} }, 20);
    }
  };

  function jcBuildFullPanelReportTextV97(p, sp) {
    if (!p) return "";
    const me = jcCurrentMeV79() || {};
    const meName = String(me.display_name || me.username || "مستخدم النظام").trim();
    const meUn = String(me.username || "").trim();
    const meFull = (meUn && !meName.toLowerCase().includes(meUn.toLowerCase())) ? `${meName} (@${meUn})` : meName;
    const nowP = jcNowDateTimePartsV94();

    const typeMap = {
      sub: "لوحة فرعية",
      main: "لوحة رئيسية للمحول",
      "لوحة عمومي المحول": "لوحة رئيسية للمحول",
      "لوحة توزيع في غرفة المحول": "لوحة توزيع داخل غرفة المحول",
      distribution: "لوحة توزيع خارج غرفة المحول",
      ups: "لوحة UPS",
      generator: "لوحة المولد"
    };
    const pTypeAr = typeMap[p.panel_type] || cleanOptVal(p.panel_type) || "لوحة كهربائية";

    const gallery = Array.isArray(sp.extra_gallery) ? sp.extra_gallery : [];
    const nLogs = Array.isArray(sp.card_notes) ? sp.card_notes : [];
    const fLogs = Array.isArray(sp.card_reports) ? sp.card_reports : [];
    const monthlyLogs = getPanelMonthlyLogs(p);
    const latestInsp = monthlyLogs.length ? monthlyLogs[0] : null;
    const openFaults = fLogs.filter((f) => f && f.status !== "تم الإصلاح" && f.status !== "مكتملة");
    const urgentFaults = openFaults.filter((f) => f.sub_type === "عاجل");

    const th = (typeof window.jadeGetPanelThresholdsLocalV97 === "function" && window.jadeGetPanelThresholdsLocalV97(p)) || {
      alarm_enabled: true,
      breaker_rated_a: p.rated_current_a || p.main_breaker_rating || "-",
      temp_safe_max_c: 45,
      temp_alarm_max_c: 55,
      temp_critical_c: 70,
      current_safe_max_a: "-",
      current_alarm_max_a: "-",
      v380_min_v: 360,
      v380_max_v: 415,
      v220_min_v: 200,
      v220_max_v: 242,
      neutral_unbalance_max_v: 18,
      earthing_le_min_v: 195,
      earthing_le_max_v: 245,
      earthing_ne_max_v: 5,
      earth_resistance_max_ohm: 5,
      alarm_on_loose_bolts: true
    };

    const hasInspAlarm = Boolean(latestInsp && (latestInsp.spec_alarm || (Array.isArray(latestInsp.spec_violations) && latestInsp.spec_violations.length) || hasPointWarning(latestInsp)));
    let overallHealth = "سليمة ومستقرة (مطابقة للمواصفات)";
    if (urgentFaults.length || (latestInsp && latestInsp.spec_alarm)) {
      overallHealth = "إنذار نشط — تحتاج تدخل ومراجعة فنية فورية";
    } else if (openFaults.length || hasInspAlarm) {
      overallHealth = "تحتاج متابعة فنية (يوجد بلاغ مفتوح أو ملاحظة قراءة)";
    } else if (!latestInsp) {
      overallHealth = "لم يتم تسجيل فحص شهري بعد (لا توجد أعطال مفتوحة)";
    }

    const lines = [];
    lines.push("========================================");
    lines.push("JADE TEXTILE CAIRO. ELECTRICAL PANELS. — تقرير حالة وبيانات اللوحة الكهربائية");
    lines.push("========================================");
    lines.push(`• تاريخ استخراج التقرير: ${nowP.date_str} | الوقت: ${nowP.time_str}`);
    lines.push(`• مستخرج التقرير: ${meFull}`);
    lines.push(`• التقييم العام لحالة اللوحة: ${overallHealth}`);
    lines.push("");

    lines.push("أولاً: البيانات الأساسية والفنية للوحة");
    lines.push(`• كود اللوحة: ${cleanOptVal(p.panel_code) || "-"}`);
    lines.push(`• اسم اللوحة: ${cleanOptVal(p.name) || "-"}`);
    lines.push(`• تصنيف اللوحة: ${pTypeAr}`);
    lines.push(`• المحول المغذي: ${p.transformer_number ? ("محول TR-" + p.transformer_number) : "غير محدد"}`);
    lines.push(`• الموقع / المبنى: ${cleanOptVal(p.hall) || "-"} | الدور: ${cleanOptVal(p.floor) || "-"} | القسم: ${cleanOptVal(p.department) || "-"}`);
    if (cleanOptVal(p.warehouse)) lines.push(`• المخزن / المنطقة: ${cleanOptVal(p.warehouse)}`);
    lines.push(`• الجهد المقنن: ${cleanOptVal(p.voltage_rating) || "-"}`);
    lines.push(`• التيار / القاطع الرئيسي: ${[cleanOptVal(p.main_breaker_rating), cleanOptVal(p.rated_current_a)].filter(Boolean).join(" | ") || "-"}`);
    if (cleanOptVal(sp.manufacturer) || cleanOptVal(sp.model)) {
      lines.push(`• الشركة المصنعة / الموديل: ${[cleanOptVal(sp.manufacturer), cleanOptVal(sp.model)].filter(Boolean).join(" - ")}`);
    }
    if (cleanOptVal(p.cable_and_description)) {
      lines.push(`• بيانات الكابل والوصف: ${cleanOptVal(p.cable_and_description)}`);
    }
    const cSpecs = Array.isArray(sp.custom_specs) ? sp.custom_specs : [];
    cSpecs.forEach((cs) => {
      if (cs && cs.label) lines.push(`• ${cs.label}: ${cs.value || "-"}`);
    });
    const ep = parseJsonSafe(p.earthing_pit_data, {});
    if (cleanOptVal(ep.pit_code) || cleanOptVal(ep.resistance_ohm) || cleanOptVal(ep.description)) {
      lines.push(`• بئر الأرضي: كود (${cleanOptVal(ep.pit_code) || "-"}) | المقاومة (${cleanOptVal(ep.resistance_ohm) || "-"} Ω) | ${cleanOptVal(ep.description) || ""}`);
    }
    lines.push("");

    lines.push("ثانياً: مسار التغذية والربط");
    const fedParent = cleanOptVal(p.fed_from_panel_code);
    lines.push(`• تتغذى من: ${(!fedParent || fedParent.toUpperCase() === "TR") ? ("مباشر من المحول TR-" + (p.transformer_number || 1)) : fedParent}${cleanOptVal(p.feeder_breaker_info) ? (" عبر القاطع (" + cleanOptVal(p.feeder_breaker_info) + ")") : ""}`);
    const feedingPaths = extractCard2FeedingPaths(p, sp);
    if (feedingPaths.length) {
      feedingPaths.forEach((fp, pi) => {
        const chainTxt = (fp.tree_link && fp.tree_link.chain_text) ? fp.tree_link.chain_text : (fp.steps || []).map((s) => s.title || s.code).filter(Boolean).join(" <- ");
        const stepPhCnt = (fp.steps || []).reduce((a, s) => a + ((s.photos && s.photos.length) || 0), 0);
        lines.push(`• مسار (${pi + 1}) [${fp.role === "backup" ? "احتياطي" : "رئيسي"}]: ${chainTxt || "-"} (صور المسار: ${stepPhCnt})`);
      });
    }
    lines.push("");

    const brks = Array.isArray(p.outgoing_breakers) ? p.outgoing_breakers : [];
    lines.push(`ثالثاً: القواطع والدوائر الفرعية باللوحة (${brks.length} قاطع)`);
    if (brks.length) {
      brks.forEach((b, bi) => {
        const targets = (Array.isArray(b.target_panel_codes) && b.target_panel_codes.length)
          ? b.target_panel_codes.join("، ")
          : cleanOptVal(b.target_panel_code);
        lines.push(`  ${bi + 1}. [${b.code || ("Q" + (bi + 1))}] ${b.label || "دائرة فرعية"} — السعة: ${b.rating || "-"}${targets ? (" — يغذي: " + targets) : ""}${b.cable ? (" — كابل: " + b.cable) : ""}`);
      });
    } else {
      lines.push("• لا توجد قواطع فرعية مسجلة حالياً.");
    }
    lines.push("");

    lines.push("رابعاً: مواصفات وحدود الإنذار المعتمدة لهذه اللوحة");
    lines.push(`• حالة الإنذار التلقائي (رقم 5): ${th.alarm_enabled !== false ? "مفعّل" : "متوقف"}`);
    lines.push(`• حدود الحرارة: آمن حتى ${th.temp_safe_max_c}°C | إنذار عند ${th.temp_alarm_max_c}°C | حرج عند ${th.temp_critical_c}°C`);
    lines.push(`• حدود الأمبير: آمن حتى ${th.current_safe_max_a}A | إنذار عند ${th.current_alarm_max_a}A`);
    lines.push(`• حدود الجهد: خط 380V (${th.v380_min_v}V – ${th.v380_max_v}V) | فاز 220V (${th.v220_min_v}V – ${th.v220_max_v}V) | أقصى عدم اتزان نيوترال (${th.neutral_unbalance_max_v}V)`);
    lines.push(`• حدود الأرضي: L-E (${th.earthing_le_min_v}V – ${th.earthing_le_max_v}V) | أقصى N-E (${th.earthing_ne_max_v}V) | أقصى مقاومة (${th.earth_resistance_max_ohm} Ω)`);
    lines.push("");

    lines.push(`خامساً: الفحص الدوري للوحة (إجمالي الفحوصات المسجلة: ${monthlyLogs.length})`);
    if (latestInsp) {
      const iWho = latestInsp.recorded_by_name || latestInsp.inspector || latestInsp.recorded_by_username || "-";
      const iDt = formatInspectionDateTime(latestInsp.created_at || latestInsp.inspected_at || "");
      const bObj = latestInsp.bolts || {};
      const boltsOk = !(bObj.l1 === false || bObj.l2 === false || bObj.l3 === false || bObj.n === false || bObj.pe === false);
      lines.push(`• آخر فحص: ${latestInsp.month_label || "فحص شهري"} | التاريخ والوقت: ${iDt} | الحساب: ${iWho}`);
      lines.push(`• الحرارة: ${latestInsp.temp_c || "-"} °C | الأمبير (L1/L2/L3): ${latestInsp.amp_l1 || "-"} / ${latestInsp.amp_l2 || "-"} / ${latestInsp.amp_l3 || "-"} A`);
      lines.push(`• جهد 380V: ${latestInsp.v_l12 || "-"} / ${latestInsp.v_l13 || "-"} / ${latestInsp.v_l32 || "-"} V | جهد 220V: ${latestInsp.v_l1n || "-"} / ${latestInsp.v_l2n || "-"} / ${latestInsp.v_l3n || "-"} V`);
      lines.push(`• الأرضي: L-E=${latestInsp.v_le || "-"}V | N-E=${latestInsp.v_ne || "-"}V | المقاومة=${latestInsp.earth_ohm || "-"}Ω | التربيط: ${boltsOk ? "سليم" : "يحتاج تربيط"}`);
      if (Array.isArray(latestInsp.spec_violations) && latestInsp.spec_violations.length) {
        lines.push(`• مخالفات حدود الإنذار المرصودة: ${latestInsp.spec_violations.join(" | ")}`);
      }
      if (latestInsp.notes) lines.push(`• ملاحظات الفحص: ${latestInsp.notes}`);
    } else {
      lines.push("• لا يوجد فحص شهري مسجل لهذه اللوحة حتى الآن.");
    }
    lines.push("");

    lines.push("سادساً: السجلات وبلاغات الأعطال والملاحظات والصور");
    lines.push(`• سجل الصور والمخططات: (${gallery.length}) عنصر مسجل`);
    gallery.slice(0, 5).forEach((g, gi) => {
      const a = jcExtractEntryAuditV94(g);
      lines.push(`   - [${gi + 1}] ${g.title || "صورة/مخطط"}${g.description ? (" (" + g.description + ")") : ""} | الحساب: ${a.accountFull} | ${a.dateStr} ${a.timeStr}`);
    });
    lines.push(`• سجل بلاغات الأعطال: (${fLogs.length}) بلاغ — منها (${openFaults.length}) قيد المتابعة`);
    fLogs.slice(0, 5).forEach((f, fi) => {
      const a = jcExtractEntryAuditV94(f);
      lines.push(`   - [${fi + 1}] (${f.sub_type || "متوسط"} - ${f.status || "قيد المتابعة"}) ${f.title}: ${f.details || "-"} | الحساب: ${a.accountFull} | ${a.dateStr} ${a.timeStr}`);
    });
    lines.push(`• سجل الملاحظات الفنية: (${nLogs.length}) ملاحظة`);
    nLogs.slice(0, 5).forEach((nt, ni) => {
      const a = jcExtractEntryAuditV94(nt);
      lines.push(`   - [${ni + 1}] ${nt.title}: ${nt.details || "-"} | الحساب: ${a.accountFull} | ${a.dateStr} ${a.timeStr}`);
    });
    lines.push("========================================");
    return lines.join("\n");
  }

  window.jcCopyFullPanelReportV97 = async function () {
    const p = activePanel();
    if (!p) return;
    const sp = parseJsonSafe(p.stage_photos, {});
    const ta = document.getElementById("jc-full-panel-report-ta-v97");
    const txt = (ta && ta.value) ? ta.value : jcBuildFullPanelReportTextV97(p, sp);
    if (ta) ta.value = txt;

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(txt);
        copied = true;
      } catch (_) {}
    }
    if (!copied && ta) {
      try {
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, txt.length);
        copied = Boolean(document.execCommand("copy"));
      } catch (_) {}
    }
    const okBanner = document.getElementById("jc-report-copy-ok-v97");
    if (okBanner) {
      okBanner.style.display = "block";
      okBanner.innerHTML = copied
        ? "✅ تم نسخ التقرير الشامل لحالة وبيانات اللوحة إلى الحافظة بنجاح — يمكنك لصقه الآن مباشرة."
        : "ℹ️ تم تحديد نص التقرير بالكامل — اضغط مطولاً واختر «نسخ».";
    }
    toast(copied ? "✅ تم نسخ تقرير اللوحة بالكامل للحافظة" : "تم تحديد نص التقرير للنسخ");
  };

  window.jcRefreshFullPanelReportV97 = function () {
    const p = activePanel();
    if (!p) return;
    const sp = parseJsonSafe(p.stage_photos, {});
    const ta = document.getElementById("jc-full-panel-report-ta-v97");
    if (ta) {
      ta.value = jcBuildFullPanelReportTextV97(p, sp);
      toast("تم تحديث بيانات التقرير");
    }
  };


  function jcNowDateTimePartsV94(dtObj) {
    const d = (dtObj instanceof Date && !Number.isNaN(dtObj.getTime())) ? dtObj : new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const dateStr = `${yyyy}/${mm}/${dd}`;
    let h = d.getHours();
    const ampm = h >= 12 ? "م" : "ص";
    h = h % 12;
    if (h === 0) h = 12;
    const hh = String(h).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    const timeStr = `${hh}:${mi}:${ss} ${ampm}`;
    return {
      iso: d.toISOString(),
      date_str: dateStr,
      time_str: timeStr,
      combined: `${dateStr} — ${timeStr}`
    };
  }

  function jcBuildClientAuditFieldsV94(cur, isEdit) {
    const me = jcCurrentMeV79() || {};
    const nowP = jcNowDateTimePartsV94();
    const myId = String(me.id || me.user_id || "").trim();
    const myUn = String(me.username || "").trim();
    const myName = String(me.display_name || myUn || "مستخدم").trim();
    if (!isEdit || !cur) {
      return {
        created_at: nowP.iso,
        date_str: nowP.date_str,
        time_str: nowP.time_str,
        date: nowP.combined,
        recorded_by_user_id: myId,
        recorded_by_username: myUn,
        recorded_by_name: myName
      };
    }
    const exAudit = jcExtractEntryAuditV94(cur);
    const keepDate = (exAudit.dateStr && exAudit.dateStr !== "-") ? exAudit.dateStr : nowP.date_str;
    const keepTime = (exAudit.timeStr && exAudit.timeStr !== "-") ? exAudit.timeStr : nowP.time_str;
    return {
      created_at: cur.created_at || nowP.iso,
      date_str: keepDate,
      time_str: keepTime,
      date: `${keepDate} — ${keepTime}`,
      recorded_by_user_id: cur.recorded_by_user_id || myId,
      recorded_by_username: cur.recorded_by_username || myUn,
      recorded_by_name: cur.recorded_by_name || myName,
      updated_at: nowP.combined,
      updated_date_str: nowP.date_str,
      updated_time_str: nowP.time_str,
      updated_by_name: myName,
      updated_by_username: myUn
    };
  }

  function jcExtractEntryAuditV94(rec) {
    if (!rec || typeof rec !== "object") {
      return { accountFull: "غير محدد", dateStr: "-", timeStr: "-", updatedStr: "" };
    }
    const disp = String(rec.recorded_by_name || rec.created_by_name || rec.inspector || rec.recorded_by_username || "").trim();
    const un = String(rec.recorded_by_username || rec.username || "").trim();
    let accountFull = disp || un || "غير محدد";
    if (un && disp && !disp.toLowerCase().includes(un.toLowerCase())) {
      accountFull = `${disp} (@${un})`;
    }

    let dateStr = String(rec.date_str || "").trim();
    let timeStr = String(rec.time_str || "").trim();

    if ((!dateStr || !timeStr) && rec.created_at) {
      const dt = new Date(String(rec.created_at));
      if (!Number.isNaN(dt.getTime())) {
        const p = jcNowDateTimePartsV94(dt);
        dateStr = dateStr || p.date_str;
        timeStr = timeStr || p.time_str;
      }
    }

    if ((!dateStr || !timeStr) && rec.date) {
      const raw = String(rec.date).trim();
      const seps = ["—", " - ", "،", ","];
      for (let i = 0; i < seps.length; i++) {
        if (raw.includes(seps[i])) {
          const pts = raw.split(seps[i]);
          const left = (pts[0] || "").trim();
          const right = pts.slice(1).join(seps[i]).trim();
          if (left && !dateStr) dateStr = left;
          if (right && !timeStr) timeStr = right;
          break;
        }
      }
      if (!dateStr) dateStr = raw;
    }

    let updatedStr = "";
    if (rec.updated_date_str && rec.updated_time_str) {
      const uBy = rec.updated_by_name ? ` (${rec.updated_by_name})` : "";
      updatedStr = `${rec.updated_date_str} — ${rec.updated_time_str}${uBy}`;
    } else if (rec.updated_at) {
      updatedStr = String(rec.updated_at);
    }

    return {
      accountFull,
      dateStr: dateStr || "-",
      timeStr: timeStr || "-",
      updatedStr
    };
  }

  function jcRenderAuditStripHtmlV94(rec, actionRoleLabel) {
    const a = jcExtractEntryAuditV94(rec);
    const lbl = actionRoleLabel || "اسم الحساب";
    return `<div class="jc-audit-strip-v94">
      <div style="font-weight:800;color:#0F294A;">&#128100; ${esc(lbl)}: <span style="color:#004AAD;">${esc(a.accountFull)}</span></div>
      <div class="jc-audit-dt-grid-v94">
        <span>&#128197; التاريخ: <strong dir="ltr" style="color:#0F294A;">${esc(a.dateStr)}</strong></span>
        <span>&#128338; الوقت: <strong style="color:#0F294A;">${esc(a.timeStr)}</strong></span>
      </div>
      ${a.updatedStr ? `<div style="font-size:11px;color:#64748B;">&#9998; آخر تعديل: ${esc(a.updatedStr)}</div>` : ""}
    </div>`;
  }

  function jcModalLiveAuditPreviewHtmlV94() {
    const me = jcCurrentMeV79() || {};
    const disp = String(me.display_name || me.username || "الحساب الحالي").trim();
    const un = String(me.username || "").trim();
    const who = (un && !disp.toLowerCase().includes(un.toLowerCase())) ? `${disp} (@${un})` : disp;
    const nowP = jcNowDateTimePartsV94();
    return `<div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:8px 10px;margin-bottom:10px;font-size:11.8px;color:#1E3A8A;">
      <div>&#128100; <strong>الحساب المسجل:</strong> ${esc(who)}</div>
      <div style="margin-top:2px;">&#128197; <strong>التاريخ:</strong> <span dir="ltr">${esc(nowP.date_str)}</span> &nbsp;|&nbsp; &#128338; <strong>الوقت:</strong> ${esc(nowP.time_str)}</div>
    </div>`;
  }

  window.jcOpenExtraPhotoModal = function (editIdx) {
    if (!canPhoto()) return;
    const p = activePanel();
    if (!p) return;
    const sp = p.stage_photos || {};
    const list = Array.isArray(sp.extra_gallery) ? sp.extra_gallery.slice() : [];
    const isEdit = editIdx >= 0 && Boolean(list[editIdx]);
    if (isEdit && (list[editIdx].recorded_by_user_id || list[editIdx].recorded_by_username) && !jcIsStrictAuthorV79(list[editIdx])) {
      toast("لا يمكن تعديل هذا السجل إلا بواسطة الحساب الذي قام بإضافته");
      return;
    }
    const cur = isEdit ? list[editIdx] : { title: "", description: "", media_id: "", inline_src: "" };
    openCardModal(isEdit ? "تعديل سجل الصورة / المخطط" : "إضافة سجل جديد — الصور والمخططات", `
      <div class="jw-card">
        ${jcModalLiveAuditPreviewHtmlV94()}
        <div class="jw-field"><label class="jw-label">عنوان الصورة / المخطط *</label><input id="jc-ph-ttl" class="jw-inp" placeholder="مثال: مخطط Single Line / لوحة البيانات" value="${esc(cur.title)}"></div>
        <div class="jw-field"><label class="jw-label">الوصف (اختياري — قابل للتعديل في أي وقت)</label><textarea id="jc-ph-dsc" class="jw-textarea" rows="2" placeholder="وصف مختصر للصورة أو المخطط...">${esc(cur.description || "")}</textarea></div>
        <div class="jw-field">
          <label class="jw-label">ملف الصورة / المخطط *</label>
          <div style="display:flex;align-items:center;gap:12px;">
            <div class="jw-step-thumb" id="jc-ph-prev" style="width:96px;height:76px;">${renderImg(cur) || "&#128247;"}</div>
            <label for="jc-ph-file" class="jw-mini-photo-btn" style="padding:9px 14px;">&#128247; اختيار صورة</label>
            <input id="jc-ph-file" type="file" accept="image/*" class="hidden" onchange="jcPickPhoto(this, 1, 'jc-ph-prev')">
          </div>
        </div>
      </div>
    `, async () => {
      const title = document.getElementById("jc-ph-ttl").value.trim();
      if (!title) throw new Error("يرجى إدخال عنوان الصورة أو المخطط");
      const up = await resolveDraftUpload(modalPhotoDraft, cur, title);
      if (!up.media_id && !up.inline_src) throw new Error("يرجى اختيار صورة");
      const auditFields = jcBuildClientAuditFieldsV94(cur, isEdit);
      const item = Object.assign({
        title,
        description: document.getElementById("jc-ph-dsc").value.trim(),
        media_id: up.media_id,
        inline_src: up.inline_src
      }, auditFields);
      await saveCardRecordMutation("extra_photo", isEdit ? "edit" : "add", item, editIdx);
    }, "حفظ في السجل");
  };

  window.jcDeleteExtraPhoto = async function (idx) {
    if (!canPhoto()) return;
    const pChk = activePanel();
    const spChk = (pChk && pChk.stage_photos) || {};
    const targetRec = Array.isArray(spChk.extra_gallery) ? spChk.extra_gallery[idx] : null;
    if (targetRec && (targetRec.recorded_by_user_id || targetRec.recorded_by_username) && !jcCanDeleteRecV79(targetRec)) {
      toast("لا يمكن حذف هذا السجل إلا بواسطة صاحبه أو الأدمن");
      return;
    }
    await saveCardRecordMutation("extra_photo", "delete", {}, idx);
  };

  window.jcOpenMaintReportModal = function (kind, editIdx) {
    const isFault = kind === "fault";
    const isNote = kind === "note";
    if (isFault && !canFault()) return;
    if (isNote && !canNote()) return;
    if (!isFault && !isNote && !canMaint()) return;

    const p = activePanel();
    if (!p) return;
    const sp = p.stage_photos || {};
    const key = isNote ? "card_notes" : (isFault ? "card_reports" : "card_maintenance");
    const list = Array.isArray(sp[key]) ? sp[key].slice() : [];
    const isEdit = editIdx >= 0 && Boolean(list[editIdx]);
    if (isEdit && !jcIsStrictAuthorV79(list[editIdx])) {
      toast("لا يمكن تعديل هذا السجل إلا بواسطة الحساب الذي قام به");
      return;
    }
    const cur = isEdit ? list[editIdx] : {
      title: "",
      sub_type: isNote ? "ملاحظة فنية" : (isFault ? "متوسط" : "شهرية"),
      status: isNote ? "مسجلة" : (isFault ? "قيد المتابعة" : "مكتملة"),
      details: "",
      media_id: "",
      inline_src: ""
    };

    const modalTitle = isEdit
      ? (isNote ? "تعديل سجل الملاحظة الفنية" : (isFault ? "تعديل سجل بلاغ العطل" : "تعديل سجل الصيانة"))
      : (isNote ? "إضافة سجل جديد — الملاحظات الفنية" : (isFault ? "إضافة سجل جديد — بلاغات الأعطال" : "إضافة سجل صيانة"));

    const photoFieldHtml = `<div class="jw-field jc-photo-pick-wrap">
      <label class="jw-label">صورة مرفقة (اختياري)</label>
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="jw-step-thumb" id="jc-mr-prev" style="width:74px;height:58px;">${renderImg(cur) || "&#128247;"}</div>
        <label for="jc-mr-file" class="jw-mini-photo-btn" style="padding:8px 12px;">&#128247; إرفاق صورة</label>
        <input id="jc-mr-file" type="file" accept="image/*" class="hidden" onchange="jcPickPhoto(this, 1, 'jc-mr-prev')">
      </div>
    </div>`;

    openCardModal(
      modalTitle,
      `<div class="jw-card">
        ${jcModalLiveAuditPreviewHtmlV94()}
        <div class="jw-field"><label class="jw-label">${isNote ? "عنوان الملاحظة الفنية *" : (isFault ? "عنوان بلاغ العطل *" : "عنوان أعمال الصيانة *")}</label>
          <input id="jc-mr-ttl" class="jw-inp" placeholder="${isNote ? "مثال: توصية مراجعة حمل خط الغزل" : (isFault ? "مثال: ارتفاع حرارة قاطع QF-02" : "مثال: صيانة وقائية ونظافة وتربيط")}" value="${esc(cur.title)}">
        </div>
        ${isNote ? "" : `<div class="jw-grid-2">
          <div class="jw-field"><label class="jw-label">${isFault ? "درجة الأهمية" : "نوع الدورية"}</label>
            <select id="jc-mr-sub" class="jw-select">
              ${isFault
                ? ["عادي", "متوسط", "عاجل"].map((x) => `<option value="${x}" ${cur.sub_type === x ? "selected" : ""}>${x}</option>`).join("")
                : ["يومية", "أسبوعية", "شهرية", "ربع سنوية", "سنوية"].map((x) => `<option value="${x}" ${cur.sub_type === x ? "selected" : ""}>${x}</option>`).join("")}
            </select>
          </div>
          <div class="jw-field"><label class="jw-label">الحالة</label>
            <select id="jc-mr-st" class="jw-select">
              ${["قيد المتابعة", "تم الإصلاح", "مكتملة"].map((x) => `<option value="${x}" ${cur.status === x ? "selected" : ""}>${x}</option>`).join("")}
            </select>
          </div>
        </div>`}
        <div class="jw-field" style="margin-top:8px;"><label class="jw-label">التفاصيل والملاحظات *</label>
          <textarea id="jc-mr-det" class="jw-textarea" rows="3" placeholder="اكتب التفاصيل بوضوح...">${esc(cur.details)}</textarea>
        </div>
        ${photoFieldHtml}
      </div>`,
      async () => {
        const title = document.getElementById("jc-mr-ttl").value.trim();
        const details = document.getElementById("jc-mr-det").value.trim();
        if (!title || !details) throw new Error("يرجى إدخال العنوان والتفاصيل");
        const up = await resolveDraftUpload(modalPhotoDraft, cur, title);
        const subEl = document.getElementById("jc-mr-sub");
        const stEl = document.getElementById("jc-mr-st");
        const auditFields = jcBuildClientAuditFieldsV94(cur, isEdit);
        const item = Object.assign({
          title,
          sub_type: isNote ? "ملاحظة فنية" : (subEl ? subEl.value : cur.sub_type),
          status: isNote ? "مسجلة" : (stEl ? stEl.value : cur.status),
          details,
          notes: details,
          media_id: up.media_id,
          inline_src: up.inline_src
        }, auditFields);
        const recType = isNote ? "note" : (isFault ? "fault" : "maintenance");
        await saveCardRecordMutation(recType, isEdit ? "edit" : "add", item, editIdx);
      },
      "حفظ في السجل"
    );
  };

  window.jcDeleteMaintReport = async function (kind, idx) {
    const isFault = kind === "fault";
    const isNote = kind === "note";
    const pChk = activePanel();
    const spChk = (pChk && pChk.stage_photos) || {};
    const keyChk = isNote ? "card_notes" : (isFault ? "card_reports" : "card_maintenance");
    const targetRec = Array.isArray(spChk[keyChk]) ? spChk[keyChk][idx] : null;
    if (!jcCanDeleteRecV79(targetRec)) {
      toast("لا يمكن حذف هذا السجل إلا بواسطة صاحبه أو الأدمن");
      return;
    }
    const recType = isNote ? "note" : (isFault ? "fault" : "maintenance");
    await saveCardRecordMutation(recType, "delete", {}, idx);
  };

  // ==================== INJECT TOOLBARS & EDITABLE LISTS INTO ALL 4 CARDS (GRANULAR RBAC) ====================
  function injectAll4CardToolbars() {
    const isAdmin = isAdminRole();
    const allowPanel = canPanel();
    const allowPhoto = canPhoto();
    const allowInspect = canInspect();
    const allowMaint = canMaint();
    const allowFault = canFault();
    const allowNote = canNote();
    const p = activePanel();

    // 0. Decorate each of the 4 Hub Tiles ONLY if user holds write permission for THAT specific card!
    const tileCanWrite = [
      allowPanel || allowInspect,                         // Card 1: Specs & Monthly Inspections
      allowPanel || allowPhoto,                           // Card 2: Feeding Paths, Photos & Earthing Pit
      allowPanel,                                         // Card 3: Circuit Breakers
      allowPhoto || allowMaint || allowFault || allowNote // Card 4: Photos, Maintenance, Faults, Notes
    ];
    if (typeof window.jadeApplyCard4HubTitleV97 === "function") {
      window.jadeApplyCard4HubTitleV97();
    } else {
      const t4El = document.getElementById("hub-t4-title");
      const s4El = document.getElementById("hub-t4-sub");
      if (t4El && (t4El.textContent.includes("الصيانة") || !t4El.textContent.trim())) {
        t4El.textContent = "الصيانة والإنذار والصور والتقارير";
      }
      if (s4El && (s4El.textContent.includes("التقارير") || !s4El.textContent.trim())) {
        s4El.textContent = "السجلات ومواصفات الإنذار ونسخ التقرير";
      }
    }
    const hubTiles = document.querySelectorAll("#panel-hub-view .panel-hub-tile");
    hubTiles.forEach((tile, idx) => {
      let b = tile.querySelector(".jc-hub-badge");
      const canThisTile = Boolean(tileCanWrite[idx]);
      if (canThisTile) {
        if (!b) {
          b = document.createElement("div");
          b.className = "jc-hub-badge";
          b.innerHTML = "&#9998; تعديل / + إضافة";
          tile.appendChild(b);
        }
      } else if (b) {
        b.remove();
      }
    });

    if (!p) return;
    const sp = parseJsonSafe(p.stage_photos, {});

    const detNameEl = document.getElementById("det-panel-name");
    const detMetaEl = document.getElementById("det-panel-meta");
    if (detNameEl && !detNameEl.textContent.trim()) {
      detNameEl.textContent = `${p.panel_code} — ${p.name || ""}`;
    }
    if (detMetaEl && (!detMetaEl.textContent.trim() || detMetaEl.textContent.includes("None"))) {
      detMetaEl.textContent = [p.hall, p.floor, p.department].map(cleanOptVal).filter(Boolean).join(" | ");
    }

    // Hide legacy always-open English "فحص 6 نقاط" inline form card safely
    const specsRef = document.getElementById("panel-specs-box");
    const legacyV1n = document.getElementById("insp-v1n");
    if (legacyV1n && specsRef) {
      let box = legacyV1n;
      while (box.parentElement && box.parentElement !== document.body && !box.parentElement.contains(specsRef)) {
        box = box.parentElement;
      }
      if (box && !box.contains(specsRef)) {
        box.style.display = "none";
      }
    }
    const oldHistBox = document.getElementById("panel-insp-history-box");
    if (oldHistBox) oldHistBox.style.display = "none";

    // -------- CARD 1: #panel-specs-box (Compact Specs + Monthly 6-Point Inspection Logbook) --------
    const specsBox = document.getElementById("panel-specs-box");
    if (specsBox) {
      Array.from(specsBox.children).forEach((ch) => {
        if (!ch.classList.contains("jc-card1-wrap") && !ch.classList.contains("jw-detail-extras")) {
          ch.style.display = "none";
        }
      });

      specsBox.querySelector(".jc-card1-wrap")?.remove();
      const wrap1 = document.createElement("div");
      wrap1.className = "jc-card1-wrap";

      const typeMap = { sub: "لوحة فرعية", main: "لوحة رئيسية للمحول", "لوحة عمومي المحول": "لوحة رئيسية للمحول", "لوحة توزيع في غرفة المحول": "لوحة توزيع داخل غرفة المحول", distribution: "لوحة توزيع خارج غرفة المحول", ups: "لوحة UPS", generator: "لوحة المولد" };
      const cSpecs = Array.isArray(sp.custom_specs) ? sp.custom_specs : [];
      let specsHtml = `<div class="jml-specs-summary">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:14px;font-weight:800;color:#0F294A;">&#9889; البيانات الفنية الأساسية (${esc(p.panel_code)})</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="jw-mini-photo-btn" onclick="jmlToggleSpecsCollapse()">التفاصيل &#9662;</button>
            ${allowPanel ? `<button type="button" class="jw-mini-photo-btn" style="background:#005CE6;color:#FFF;border-color:#005CE6;" onclick="jcOpenEditSpecsModal()">&#9998; تعديل</button>` : ""}
          </div>
        </div>
        <div id="jml-specs-collapsible" class="jml-specs-grid">
          <div class="jml-spec-chip"><span>نوع اللوحة</span><strong>${esc(typeMap[p.panel_type] || p.panel_type || "-")}</strong></div>
          <div class="jml-spec-chip"><span>الموقع / الدور</span><strong>${esc([p.hall, p.floor].filter(Boolean).join(" - ") || "-")}</strong></div>
          <div class="jml-spec-chip"><span>الجهد المقنن</span><strong>${esc(p.voltage_rating || "-")}</strong></div>
          <div class="jml-spec-chip"><span>التيار / القاطع</span><strong>${esc(p.rated_current_a || p.main_breaker_rating || "-")}</strong></div>
          ${(sp.manufacturer || sp.model) ? `<div class="jml-spec-chip"><span>الشركة / الموديل</span><strong>${esc([sp.manufacturer, sp.model].filter(Boolean).join(" - "))}</strong></div>` : ""}
          <div class="jml-spec-chip"><span>القسم</span><strong>${esc(p.department || "-")}</strong></div>
          ${cSpecs.map((cs, i) => `<div class="jml-spec-chip" style="display:flex;justify-content:space-between;align-items:center;">
            <div><span>${esc(cs.label)}</span><strong>${esc(cs.value)}</strong></div>
            ${allowPanel ? `<span style="display:flex;gap:3px;"><button type="button" class="jw-icon-btn edit" style="width:22px;height:22px;font-size:11px;" onclick="jcOpenCustomSpecModal(${i})">&#9998;</button><button type="button" class="jw-icon-btn del" style="width:22px;height:22px;font-size:11px;" onclick="jcDeleteCustomSpec(${i})">&#128465;</button></span>` : ""}
          </div>`).join("")}
        </div>
        ${allowPanel ? `<div style="margin-top:8px;text-align:left;"><button type="button" class="jw-mini-photo-btn" onclick="jcOpenCustomSpecModal(-1)">+ إضافة بند مواصفة فنية</button></div>` : ""}
      </div>`;

      const monthlyLogs = getPanelMonthlyLogs(p);
      let logHtml = `<div class="jml-log-shell">
        <div class="jml-log-header">
          <div class="jml-log-title">&#128203; سجل الفحص الشهري للوحة</div>
          <span class="jml-count-badge">${monthlyLogs.length} فحص مسجل</span>
        </div>
        ${canInspectCreate() ? `<button type="button" class="jml-add-monthly-btn" onclick="jmlOpenMonthlyInspectionModal(-1)">+ إضافة فحص شهري جديد (6 نقاط بالصور)</button>` : ""}
      `;

      if (!monthlyLogs.length) {
        logHtml += `<div style="text-align:center;padding:22px 12px;color:#64748B;font-size:13px;background:#F8FAFE;border-radius:13px;border:1px dashed #CBD9EE;">
          لا توجد سجلات فحص شهري محفوظة لهذه اللوحة حتى الآن.
          ${allowInspect ? `<br>اضغط <strong>+ إضافة فحص شهري جديد</strong> لتسجيل قراءات نقاط الفحص الـ 6.` : ""}
        </div>`;
      } else {
        logHtml += monthlyLogs.map((rec, idx) => renderMonthlyLogEntryCard(rec, idx, canInspectEdit(), isAdmin)).join("");
      }
      logHtml += `</div>`;

      if (jmlActiveTechSubTab !== "monthly") jmlActiveTechSubTab = "tech";
      const subTabsBarHtml = `
        <div class="jml-subtabs-bar" role="tablist" style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
          <button type="button" id="jml-tab-btn-tech" class="jml-subtab-btn ${jmlActiveTechSubTab === "tech" ? "active" : ""}" style="font-size:12.4px;padding:9px 8px;" onclick="jmlSwitchTechSubTab('tech')">
            &#9889; البيانات الفنية
          </button>
          <button type="button" id="jml-tab-btn-monthly" class="jml-subtab-btn ${jmlActiveTechSubTab === "monthly" ? "active" : ""}" style="font-size:12.4px;padding:9px 8px;" onclick="jmlSwitchTechSubTab('monthly')">
            &#128203; الفحص الشهري <span class="jml-subtab-cnt">${monthlyLogs.length}</span>
          </button>
        </div>
      `;
      wrap1.innerHTML =
        subTabsBarHtml +
        `<div id="jml-pane-tech" style="display:${jmlActiveTechSubTab === "tech" ? "block" : "none"};">${specsHtml}</div>` +
        `<div id="jml-pane-monthly" style="display:${jmlActiveTechSubTab === "monthly" ? "block" : "none"};">${logHtml}</div>`;
      specsBox.insertBefore(wrap1, specsBox.firstChild);
      if (window.__JW_HYDRATE_IMGS__) window.__JW_HYDRATE_IMGS__(wrap1);
    }

    // -------- CARD 2: #panel-feeding-box (Unified RBAC-Strict Feeding Paths, Step Photos, Exterior/Interior Photos, Tree Link & Earthing) --------
    const feedBox = document.getElementById("panel-feeding-box");
    if (feedBox) {
      // Hide legacy duplicate lineage card written by populateAllPanelSections
      Array.from(feedBox.children).forEach((ch) => {
        if (!ch.classList.contains("jc-card2-wrap")) {
          ch.style.display = "none";
        }
      });

      feedBox.querySelector(".jc-card2-wrap")?.remove();
      const wrap2 = document.createElement("div");
      wrap2.className = "jc-card2-wrap";
      wrap2.style.direction = "rtl";
      let html2 = "";

      // 1. Granular RBAC Action Toolbar
      const card2Buttons = [];
      if (allowPanel) {
        card2Buttons.push(`<button type="button" class="jc-tbtn jc-tbtn-blue" onclick="jwOpenFeederEditorOnly(true)">+ إضافة مسار تغذية</button>`);
        card2Buttons.push(`<button type="button" class="jc-tbtn jc-tbtn-soft" onclick="jwOpenFeederEditorOnly(false)">&#9998; تعديل المسارات</button>`);
        card2Buttons.push(`<button type="button" class="jc-tbtn jc-tbtn-soft" onclick="jcOpenFeedingAndEarthingModal()">&#9889; الربط وبئر الأرضي</button>`);
        card2Buttons.push(`<button type="button" class="jc-tbtn jc-tbtn-soft" onclick="jcOpenEditSpecsModal()">&#9998; تعريف ووصف اللوحة</button>`);
      }
      if (allowPhoto) {
        card2Buttons.push(`<button type="button" class="jc-tbtn jc-tbtn-soft" style="border-color:#93C5FD;background:#EFF6FF;color:#0A4D9C;font-weight:800;" onclick="jwOpenPhotosEditorOnly()">&#128247; صور الخارج والداخل</button>`);
      }
      if (card2Buttons.length > 0) {
        html2 += `<div class="jc-toolbar">
          <div class="jc-toolbar-hdr"><span>&#128268; صور التغذية والربط وإدارة مسارات اللوحة</span></div>
          <div class="jc-toolbar-btns">${card2Buttons.join("")}</div>
        </div>`;
      } else {
        html2 += `<div style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:12px;padding:9px 12px;margin-bottom:10px;font-size:12.2px;font-weight:700;color:#475569;">
          &#128065;&#65039; وضع المشاهدة فقط — يمكنك استعراض مسارات التغذية وكافة صور الربط واللوحة حسب صلاحيات حسابك.
        </div>`;
      }

      // 2. Live Transformer SLD Tree Link Slot (populated immediately by jade_feeder_tree_v65.js)
      html2 += `<div id="jade-card2-tree-banner-v65" class="jft65-card2-box" style="display:none;"></div>`;

      // Extract all photos & feeder paths cleanly
      const extractSlotList = window.__JW_EXTRACT_SLOT_PHOTOS__ || function (spObj, sl) {
        const lk = sl + "_photos";
        if (Array.isArray(spObj[lk]) && spObj[lk].length) {
          return spObj[lk].filter((x) => x && (x.media_id || x.photo_id || x.inline_src));
        }
        if (spObj[sl] && (spObj[sl].media_id || spObj[sl].photo_id || spObj[sl].inline_src)) {
          return [{ media_id: spObj[sl].media_id || spObj[sl].photo_id || "", inline_src: spObj[sl].inline_src || "", note: spObj[sl].note || spObj[sl].description || "" }];
        }
        return [];
      };
      const extSlotList = extractSlotList(sp, "exterior").slice();
      const intSlotList = extractSlotList(sp, "interior").slice();
      const feedingPaths = extractCard2FeedingPaths(p, sp);
      // Rescue any photos attached to a legacy self-step (`code === p.panel_code`) into Load Panel gallery ('أولاً')!
      const seenLoadSigs = new Set([...extSlotList, ...intSlotList].map((x) => x.media_id || x.inline_src).filter(Boolean));
      const pCodeUp92 = String(p.panel_code || "").trim().toUpperCase();
      feedingPaths.forEach((fp) => {
        (fp.steps || []).forEach((st) => {
          const scUp = String(st.code || "").trim().toUpperCase();
          if ((pCodeUp92 && scUp === pCodeUp92) || /لوحة الحمل|اللوحة المستهدفة/.test(String(st.title || ""))) {
            (st.photos || []).forEach((ph) => {
              const sig = ph.media_id || ph.inline_src;
              if (sig && !seenLoadSigs.has(sig)) {
                seenLoadSigs.add(sig);
                extSlotList.push(ph);
              }
            });
          }
        });
      });
      const totalStepPhotos = feedingPaths.reduce(
        (acc, fp) => acc + (fp.steps || []).reduce((sAcc, st) => sAcc + ((st.photos && st.photos.length) || 0), 0),
        0
      );

      // 3. Visual Summary Counters Bar (shows exact photo & path counts immediately above the fold!)
      html2 += `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px;">
        <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:11px;padding:7px 6px;text-align:center;">
          <div style="font-size:15px;font-weight:900;color:#0A4D9C;">${feedingPaths.length}</div>
          <div style="font-size:10.8px;font-weight:800;color:#1E3A8A;">مسارات التغذية</div>
        </div>
        <div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:11px;padding:7px 6px;text-align:center;">
          <div style="font-size:15px;font-weight:900;color:#047857;">${totalStepPhotos}</div>
          <div style="font-size:10.8px;font-weight:800;color:#065F46;">صور الربط والمسار</div>
        </div>
        <div style="background:#F8FAFE;border:1px solid #DCE7F7;border-radius:11px;padding:7px 6px;text-align:center;">
          <div style="font-size:15px;font-weight:900;color:#0F294A;">${extSlotList.length}</div>
          <div style="font-size:10.8px;font-weight:800;color:#334155;">صور الخارج</div>
        </div>
        <div style="background:#F8FAFE;border:1px solid #DCE7F7;border-radius:11px;padding:7px 6px;text-align:center;">
          <div style="font-size:15px;font-weight:900;color:#0F294A;">${intSlotList.length}</div>
          <div style="font-size:10.8px;font-weight:800;color:#334155;">صور الداخل</div>
        </div>
      </div>`;

      // 4. FIRST: Load Panel Identity, Specs, Earthing & Exterior/Interior Photos ('بيانات وصور لوحة الحمل أولاً')
      const feedTypeMap = { sub: "لوحة فرعية", main: "لوحة رئيسية للمحول", "لوحة عمومي المحول": "لوحة رئيسية للمحول", "لوحة توزيع في غرفة المحول": "لوحة توزيع داخل غرفة المحول", distribution: "لوحة توزيع خارج غرفة المحول", ups: "لوحة UPS", generator: "لوحة المولد" };
      const panelLocParts = [p.hall, p.floor, p.department, p.warehouse].map(cleanOptVal).filter(Boolean).join(" | ");
      const panelDescText = cleanOptVal(p.cable_and_description) || cleanOptVal(sp.description) || cleanOptVal(sp.panel_description);
      const panelElecParts = [cleanOptVal(p.main_breaker_rating), cleanOptVal(p.voltage_rating)].filter(Boolean).join(" | ");
      const ep = parseJsonSafe(p.earthing_pit_data, {});
      const hasEarthing = Boolean(
        cleanOptVal(ep.pit_code) ||
        cleanOptVal(ep.resistance_ohm) ||
        cleanOptVal(ep.description) ||
        (Array.isArray(ep.photos) && ep.photos.length)
      );

      const renderLoadPanelSlotGallery = (secTitle, arr) => {
        if (!arr.length) return "";
        return `<div style="margin-top:10px;padding-top:10px;border-top:1px dashed #CBD5E1;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap;">
            <span style="font-size:12.6px;font-weight:800;color:#0F294A;">&#128247; ${secTitle} (${arr.length})</span>
            ${allowPhoto ? `<button type="button" class="jw-mini-photo-btn" onclick="jwOpenPhotosEditorOnly()">&#128247; إضافة / تعديل</button>` : ""}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${arr.map((ph, i) => {
              const noteVal = cleanOptVal(ph.note != null ? ph.note : (ph.description || ""));
              const safeNoteJs = esc(noteVal).replace(/'/g, "\'");
              return `<div style="border:1px solid #E2ECF9;border-radius:12px;padding:10px;background:#F8FAFE;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <span style="font-size:11.5px;font-weight:800;color:#0A4D9C;">#${i + 1}</span>
                  <span style="font-size:10.8px;color:#64748B;">اضغط للتكبير &#128269;</span>
                </div>
                <div class="jw-photo-preview" style="height:190px;border-radius:10px;overflow:hidden;background:#EBF3FF;cursor:zoom-in;" onclick="var im=this.querySelector('img');if(im&&im.src&&window.jwOpenFullscreenImgSrc)jwOpenFullscreenImgSrc(im.src, '${safeNoteJs}', '${secTitle} #${i + 1}')">${renderImg(ph, "width:100%;height:100%;object-fit:cover;display:block;")}</div>
                ${noteVal ? `<div style="margin-top:8px;background:#FFFFFF;border:1px solid #E2ECF9;border-radius:9px;padding:7px 10px;font-size:12.5px;color:#1E293B;"><strong>ملاحظة:</strong> ${esc(noteVal)}</div>` : ""}
              </div>`;
            }).join("")}
          </div>
        </div>`;
      };

      let earthingInlineHtml = "";
      if (hasEarthing) {
        const epImgs = (ep.photos || []).map((ph, epi) => {
          const obj = typeof ph === "string" ? { media_id: ph } : ph;
          return `<div class="jw-photo-preview" style="height:125px;border-radius:10px;overflow:hidden;cursor:zoom-in;" onclick="var im=this.querySelector('img');if(im&&im.src&&window.jwOpenFullscreenImgSrc)jwOpenFullscreenImgSrc(im.src, '', 'صورة بئر الأرضي #${epi + 1}')">${renderImg(obj, "width:100%;height:100%;object-fit:cover;display:block;")}</div>`;
        }).join("");
        earthingInlineHtml = `<div style="margin-top:10px;padding-top:10px;border-top:1px dashed #CBD5E1;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-size:12.4px;font-weight:800;color:#0F294A;">&#9889; بيانات بئر الأرضي ${cleanOptVal(ep.pit_code) ? `(${esc(cleanOptVal(ep.pit_code))})` : ""}</span>
            ${allowPanel ? `<button type="button" class="jw-mini-photo-btn" onclick="jcOpenFeedingAndEarthingModal()">&#9998; تعديل الأرضي</button>` : ""}
          </div>
          ${cleanOptVal(ep.resistance_ohm) ? `<div class="jw-kv-row"><span class="jw-kv-k">مقاومة الأرضي</span><span class="jw-kv-v">${esc(cleanOptVal(ep.resistance_ohm))}</span></div>` : ""}
          ${cleanOptVal(ep.description) ? `<div class="jw-kv-row"><span class="jw-kv-k">وصف الأرضي</span><span class="jw-kv-v">${esc(cleanOptVal(ep.description))}</span></div>` : ""}
          ${epImgs ? `<div class="jw-grid-2" style="margin-top:8px;">${epImgs}</div>` : ""}
        </div>`;
      }

      html2 += `<div class="jc-item-card jc-load-panel-first-card" style="border:1.8px solid #10B981;background:#FFFFFF;">
        <div class="jc-item-top" style="margin-bottom:8px;flex-wrap:wrap;gap:6px;">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <span class="jc-item-title" style="color:#065F46;">&#127919; ${(!cleanOptVal(p.fed_from_panel_code) || String(p.fed_from_panel_code).trim().toUpperCase() === "TR") ? "أولاً: بيانات وصور غرفة ولوحة توزيع المحول" : "أولاً: بيانات وصور لوحة الحمل"}</span>
            <span class="jw-badge" style="background:#ECFDF5;color:#047857;border:1px solid #6EE7B7;">بداية التتبع من الحمل</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${allowPanel ? `<button type="button" class="jw-mini-photo-btn" onclick="jcOpenEditSpecsModal()">&#9998; تعديل البيانات</button>` : ""}
            ${allowPhoto ? `<button type="button" class="jw-mini-photo-btn" onclick="jwOpenPhotosEditorOnly()">&#128247; صور اللوحة</button>` : ""}
          </div>
        </div>
        <div class="jw-kv-row"><span class="jw-kv-k">اسم لوحة الحمل</span><span class="jw-kv-v">${esc(cleanOptVal(p.name) || "-")}</span></div>
        <div class="jw-kv-row"><span class="jw-kv-k">كود وتعريف اللوحة</span><span class="jw-kv-v">${esc(cleanOptVal(p.panel_code) || "-")} (${esc(feedTypeMap[p.panel_type] || cleanOptVal(p.panel_type) || "لوحة توزيع")})</span></div>
        ${panelElecParts ? `<div class="jw-kv-row"><span class="jw-kv-k">القاطع الرئيسي / الجهد</span><span class="jw-kv-v" dir="ltr">${esc(panelElecParts)}</span></div>` : ""}
        <div class="jw-kv-row"><span class="jw-kv-k">الموقع / القسم</span><span class="jw-kv-v">${esc(panelLocParts || "-")}</span></div>
        <div class="jw-kv-row"><span class="jw-kv-k">وصف اللوحة والكابل</span><span class="jw-kv-v">${esc(panelDescText || "لا يوجد وصف مسجل")}</span></div>
        ${renderLoadPanelSlotGallery("صور لوحة الحمل من الخارج", extSlotList)}
        ${renderLoadPanelSlotGallery("صور لوحة الحمل من الداخل", intSlotList)}
        ${(!extSlotList.length && !intSlotList.length) ? `<div style="margin-top:10px;padding:10px;border-radius:10px;background:#F8FAFE;border:1px dashed #CBD5E1;text-align:center;font-size:12.2px;color:#64748B;">
          لم يتم إرفاق صور للوحة الحمل من الخارج أو الداخل بعد.
          ${allowPhoto ? `<div style="margin-top:7px;"><button type="button" class="jw-mini-photo-btn" onclick="jwOpenPhotosEditorOnly()">&#128247; + إضافة صور الخارج والداخل</button></div>` : ""}
        </div>` : ""}
        ${earthingInlineHtml}
      </div>`;

      // 5. SECOND: All Feeder Path Steps & Photos ordered strictly FROM LOAD TO TRANSFORMER ('من الحمل حتى المحول')
      jcHydrateFeedingPathsWithSavedPhotosV150(p, sp, feedingPaths);
      if (feedingPaths.length > 0) {
        html2 += feedingPaths.map((fp, pi) => {
          const isMain = fp.role !== "backup";
          const pathNote = cleanOptVal(fp.note);
          const tl = fp.tree_link;
          const baseSteps92 = fp.cascade_v92 ? (fp.steps || []).slice() : orderStepsLoadToTransformerV69(fp.steps || [], p.panel_code);
          const pageStepPhotoSeen = new Set(seenLoadSigs);
          // Merge any legacy separate tr_room + transformer + dataplate steps on cached paths into ONE unified Transformer step & deduplicate all photos!
          const filteredRaw93 = [];
          let unifiedTrAcc = null;
          baseSteps92.forEach((st) => {
            const scUp = String(st.code || "").trim().toUpperCase();
            const etLow = String(st.element_type || "").toLowerCase();
            if (pCodeUp92 && scUp === pCodeUp92 && etLow !== "breaker") return;
            if (/^لوحة الحمل$|^اللوحة المستهدفة$/.test(String(st.title || "").trim())) return;
            const isTrPart = ["tr_room", "transformer", "dataplate", "transformer_unified"].includes(etLow)
              || /غرفة المحول|غرفة محول|المحول الرئيسي|data\s*plate|لوحة بيانات المحول/i.test(String(st.title || "") + " " + scUp);
            const uniquePhs = [];
            (st.photos || []).forEach((ph) => {
              const sig = ph.media_id || ph.inline_src;
              if (sig && !pageStepPhotoSeen.has(sig)) {
                pageStepPhotoSeen.add(sig);
                uniquePhs.push(ph);
              }
            });
            if (isTrPart) {
              if (!unifiedTrAcc) {
                unifiedTrAcc = Object.assign({}, st, {
                  element_type: "transformer_unified",
                  title: etLow === "transformer_unified" ? st.title : `غرفة المحول والمحول الرئيسي رقم ${p.transformer_number || 1}`,
                  code: `TR ${p.transformer_number || 1}`,
                  photos: uniquePhs
                });
              } else {
                if (etLow === "transformer" && st.description) unifiedTrAcc.description = st.description;
                unifiedTrAcc.photos = unifiedTrAcc.photos.concat(uniquePhs);
              }
            } else {
              filteredRaw93.push(Object.assign({}, st, { photos: uniquePhs }));
            }
          });
          if (unifiedTrAcc) filteredRaw93.push(unifiedTrAcc);
          const orderedSteps = filteredRaw93;
          const chainBanner = (tl && tl.chain_text)
            ? `<div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:9px;padding:6px 10px;margin-bottom:8px;font-size:11.6px;font-weight:800;color:#1E40AF;direction:rtl;">مخطط مسار المحول (من المحول &#11013; الحمل): <span>${esc(tl.chain_text)}</span>${tl.branch_amp ? ` <span dir="ltr" style="color:#C2410C;">[${esc(tl.branch_amp)}]</span>` : ""}</div>`
            : "";

          const directionNotice = `<div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:9px;padding:6px 10px;margin-bottom:10px;font-size:11.8px;font-weight:800;color:#9A3412;">
            &#129517; مسار ذكي بدون تكرار صور: من بعد لوحة الحمل &#11013; غرفة ولوحة توزيع المحول &#11013; غرفة المحول والمحول
          </div>`;

          const stepsHtml = orderedSteps.map((s, dispIdx) => {
            const realStepIdx = (typeof s.orig_idx === "number") ? s.orig_idx : dispIdx;
            const meta = CARD2_STEP_TYPE_META[s.element_type] || CARD2_STEP_TYPE_META.other;
            const arrow = dispIdx < orderedSteps.length - 1
              ? `<div class="jw-arrow-down" style="text-align:center;font-size:12px;font-weight:800;color:#2563EB;margin:6px 0;">&#8595; يتغذى من (رجوعاً نحو المحول) &#8595;</div>`
              : "";
            const stepPhotos = s.photos || [];
            let galleryHtml = "";
            if (stepPhotos.length > 0) {
              const cards = stepPhotos.map((ph, phi) => {
                const phNote = cleanOptVal(ph.note);
                const safeNoteJs = esc(phNote).replace(/'/g, "\'");
                const safeTitleJs = esc(`${s.title} — صورة #${phi + 1}`).replace(/'/g, "\'");
                return `<div style="border:1px solid #DCE7F7;border-radius:12px;padding:9px;background:#FFFFFF;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <span style="font-size:11.5px;font-weight:800;color:#0A4D9C;">&#128248; صورة الخطوة #${phi + 1}</span>
                    <span style="font-size:10.8px;color:#64748B;">اضغط للتكبير &#128269;</span>
                  </div>
                  <div class="jw-photo-preview" style="height:190px;border-radius:10px;overflow:hidden;background:#EBF3FF;cursor:zoom-in;" onclick="var im=this.querySelector('img');if(im&&im.src&&window.jwOpenFullscreenImgSrc)jwOpenFullscreenImgSrc(im.src, '${safeNoteJs}', '${safeTitleJs}')">${renderImg(ph, "width:100%;height:100%;object-fit:cover;display:block;")}</div>
                  ${phNote ? `<div style="margin-top:7px;background:#F8FAFE;border:1px solid #E2ECF9;border-radius:8px;padding:6px 9px;font-size:12.4px;color:#1E293B;"><strong>ملاحظة:</strong> ${esc(phNote)}</div>` : ""}
                </div>`;
              }).join("");
              galleryHtml = `<div style="margin-top:10px;padding-top:10px;border-top:1px dashed #CBD5E1;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap;">
                  <span style="font-size:12.4px;font-weight:800;color:#0F294A;">&#128248; صور الربط والتغذية لهذه الخطوة (${stepPhotos.length})</span>
                  ${allowPhoto ? `<button type="button" class="jw-mini-photo-btn" onclick="jcOpenStepPhotosModal(${pi}, ${realStepIdx})">&#128247; تعديل / إضافة صور</button>` : ""}
                </div>
                <div style="display:flex;flex-direction:column;gap:9px;">${cards}</div>
              </div>`;
            } else if (allowPhoto) {
              galleryHtml = `<div style="margin-top:9px;padding-top:8px;border-top:1px dashed #E2E8F0;display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:11.6px;color:#64748B;">لا توجد صور مرفقة لهذه الخطوة</span>
                <button type="button" class="jw-mini-photo-btn" onclick="jcOpenStepPhotosModal(${pi}, ${realStepIdx})">&#128247; + إرفاق صورة الخطوة</button>
              </div>`;
            }

            return `<div>
              <div class="jw-timeline-step" style="background:${s.element_type === "transformer_unified" ? "#FFFBEB" : (s.element_type === "main_tr_panel" ? "#EFF6FF" : "#F8FAFE")};border:1.5px solid ${s.element_type === "transformer_unified" ? "#F59E0B" : (s.element_type === "main_tr_panel" ? "#60A5FA" : "#DCE7F7")};border-radius:13px;padding:11px;">
                <div class="jw-step-hdr" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px;">
                  <div class="jw-step-num-wrap" style="display:flex;align-items:center;gap:7px;">
                    <span class="jw-step-num">${dispIdx + 1}</span>
                    <span class="jw-step-heading" style="font-weight:800;color:#0F294A;">${esc(s.title)}</span>
                  </div>
                  <span class="jw-badge jw-badge-main">${meta.ico} ${esc(meta.badge)}</span>
                </div>
                ${(() => {
                  const m93 = s.step_meta_v93;
                  if (!m93) {
                    return (s.code ? `<div class="jw-kv-row"><span class="jw-kv-k">${esc(meta.codeLbl)}</span><span class="jw-kv-v" dir="ltr">${esc(s.code)}</span></div>` : "")
                      + (s.description ? `<div class="jw-kv-row"><span class="jw-kv-k">البيانات والموقع</span><span class="jw-kv-v">${esc(s.description)}</span></div>` : "");
                  }
                  if (m93.kind === "breaker") {
                    return `<div class="jw-kv-row"><span class="jw-kv-k">رمز وسعة القاطع</span><span class="jw-kv-v" dir="ltr">${esc(s.code)}</span></div>`
                      + `<div class="jw-kv-row"><span class="jw-kv-k">موجود داخل اللوحة</span><span class="jw-kv-v">${esc(m93.inside_panel)}</span></div>`
                      + `<div class="jw-kv-row"><span class="jw-kv-k">يغذي اللوحة</span><span class="jw-kv-v">${esc(m93.feeds_panel)}</span></div>`
                      + (m93.circuit_label ? `<div class="jw-kv-row"><span class="jw-kv-k">بيان الدائرة</span><span class="jw-kv-v">${esc(m93.circuit_label)}</span></div>` : "")
                      + (m93.cable ? `<div class="jw-kv-row"><span class="jw-kv-k">مقاس الكابل</span><span class="jw-kv-v" dir="ltr">${esc(m93.cable)}</span></div>` : "")
                      + ((m93.shared_panels && m93.shared_panels.length > 1) ? `<div class="jw-kv-row"><span class="jw-kv-k">خروج مشترك يغذي</span><span class="jw-kv-v">${esc(m93.shared_panels.join(" ، "))}</span></div>` : "");
                  }
                  if (m93.kind === "panel" || m93.kind === "main_tr_panel") {
                    return `<div class="jw-kv-row"><span class="jw-kv-k">كود وتصنيف اللوحة</span><span class="jw-kv-v">${esc(s.code)} (${esc(m93.panel_type)})</span></div>`
                      + `<div class="jw-kv-row"><span class="jw-kv-k">القاطع الرئيسي / الجهد</span><span class="jw-kv-v" dir="ltr">${esc(m93.main_breaker)}</span></div>`
                      + `<div class="jw-kv-row"><span class="jw-kv-k">الغرفة / الموقع</span><span class="jw-kv-v">${esc(m93.location)}</span></div>`
                      + `<div class="jw-kv-row"><span class="jw-kv-k">دورها في المسار</span><span class="jw-kv-v">${esc(m93.feeds_downstream)}</span></div>`;
                  }
                  if (m93.kind === "transformer_unified") {
                    return `<div class="jw-kv-row"><span class="jw-kv-k">الغرفة والمحول</span><span class="jw-kv-v">${esc(m93.room_and_tr)}</span></div>`
                      + `<div class="jw-kv-row"><span class="jw-kv-k">بيانات المحول (Data Plate)</span><span class="jw-kv-v" dir="ltr">${esc(m93.electrical_specs)}</span></div>`
                      + `<div class="jw-kv-row"><span class="jw-kv-k">يغذي لوحة المحول</span><span class="jw-kv-v">${esc(m93.feeds_main_panel)}</span></div>`;
                  }
                  return "";
                })()}
                ${galleryHtml}
              </div>${arrow}
            </div>`;
          }).join("");

          return `<div class="jc-item-card jc-feeder-path-reverse-card" style="border:1.5px solid ${isMain ? "#93C5FD" : "#CBD5E1"};">
            <div class="jc-item-top" style="margin-bottom:8px;flex-wrap:wrap;gap:6px;">
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                <span class="jc-item-title">&#128268; ثانياً: صور ومسار التغذية — ${esc(fp.name || ("المسار رقم " + (pi + 1)))}</span>
                <span class="jw-badge ${isMain ? "jw-badge-main" : "jw-badge-backup"}">${isMain ? "المسار الرئيسي" : "مسار احتياطي"}</span>
              </div>
              ${allowPanel ? `<button type="button" class="jw-mini-photo-btn" onclick="jwOpenFeederEditorOnly(false)">&#9998; تعديل المسار</button>` : ""}
            </div>
            ${directionNotice}
            ${chainBanner}
            ${pathNote ? `<div class="jw-path-note-banner" style="margin-bottom:10px;"><strong>&#128221; ملاحظة المسار:</strong> ${esc(pathNote)}</div>` : ""}
            <div style="display:flex;flex-direction:column;gap:4px;">
              ${stepsHtml || `<div style="font-size:12.3px;color:#64748B;padding:8px;">لم تتم إضافة خطوات تفصيلية داخل هذا المسار بعد.</div>`}
            </div>
          </div>`;
        }).join("");
      } else {
        html2 += `<div class="jc-item-card" style="text-align:center;padding:16px 12px;background:#F8FAFE;border:1.5px dashed #BFDBFE;">
          <div style="font-size:13px;font-weight:800;color:#1E3A8A;margin-bottom:4px;">&#128268; لم يتم تسجيل مسار تغذية تفصيلي بالخطوات لهذه اللوحة بعد</div>
          <div style="font-size:11.8px;color:#64748B;margin-bottom:${allowPanel ? "10px" : "0"};">يمكنك ربط اللوحة بمخطط مسار المحول وتوليد صور وخطوات المسار بالترتيب من الحمل حتى المحول تلقائياً.</div>
          ${allowPanel ? `<button type="button" class="jc-tbtn jc-tbtn-blue" onclick="jwOpenFeederEditorOnly(true)">+ إضافة مسار تغذية مرتبط بمخطط مسار المحول</button>` : ""}
        </div>`;
      }

      wrap2.innerHTML = html2;
      feedBox.insertBefore(wrap2, feedBox.firstChild);
      if (window.__JW_HYDRATE_IMGS__) window.__JW_HYDRATE_IMGS__(wrap2);
      if (typeof window.jadeRefreshCard2TreeBannerV65 === "function") {
        setTimeout(() => { try { window.jadeRefreshCard2TreeBannerV65(); } catch (_) {} }, 15);
      }
    }

    // -------- CARD 3: #panel-breakers-box (Breakers -> allowPanel) --------
    const brkBox = document.getElementById("panel-breakers-box");
    if (brkBox) {
      brkBox.querySelector(".jc-card3-wrap")?.remove();
      const wrap3 = document.createElement("div");
      wrap3.className = "jc-card3-wrap";
      const brks = Array.isArray(p.outgoing_breakers) ? p.outgoing_breakers : [];
      let html3 = "";
      if (allowPanel) {
        html3 += `<div class="jc-toolbar">
          <div class="jc-toolbar-hdr"><span>&#9638; إدارة القواطع والدوائر (${brks.length})</span></div>
          <div class="jc-toolbar-btns">
            <button type="button" class="jc-tbtn jc-tbtn-blue" onclick="jcOpenBreakerModal(-1)">+ إضافة قاطع جديد للوحة</button>
          </div>
        </div>`;
      }
      // === JADE_CARD3_V148_START ===
      if (brks.length) {
        const findPNameV148 = (codeStr) => {
          const cClean = String(codeStr || "").trim();
          if (!cClean) return "";
          const stPanels = (window.state && Array.isArray(window.state.panels)) ? window.state.panels : [];
          let found = stPanels.find((x) => x && String(x.panel_code).trim() === cClean);
          if (!found && window.__JADE_TURBO_STATE_V142__ && window.__JADE_TURBO_STATE_V142__.panelsByCode) {
            found = window.__JADE_TURBO_STATE_V142__.panelsByCode.get(cClean);
          }
          const rawT = found ? (found.panel_name || found.name_ar || found.name || found.title || found.label || "") : "";
          return rawT ? String(rawT).trim() : "";
        };
        const parseQCard3V149 = (b, idx) => {
          const norm = String((b && (b.code || b.label)) || "")
            .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
            .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
          const m = norm.match(/(?:^|[^A-Za-z0-9])-?Q[\s._-]*0*(\d+)/i);
          if (m) return parseInt(m[1], 10);
          const mF = norm.match(/(?:^|[^A-Za-z0-9])-?F[\s._-]*0*(\d+)/i);
          if (mF) return 10000 + parseInt(mF[1], 10);
          return 500000 + idx;
        };
        const sortedBrksV149 = brks
          .map((b, origIdx) => ({ b, origIdx, qNum: parseQCard3V149(b, origIdx) }))
          .sort((a, c) => (a.qNum !== c.qNum ? a.qNum - c.qNum : a.origIdx - c.origIdx));

        const card3Rows = [];
        sortedBrksV149.forEach((entry) => {
          const b = entry.b;
          const idx = entry.origIdx;
          const codes = (Array.isArray(b.target_panel_codes) && b.target_panel_codes.length)
            ? b.target_panel_codes.map((x) => String(x || "").trim()).filter(Boolean)
            : (b.target_panel_code ? String(b.target_panel_code).split(/[,،;|]+/).map((x) => x.trim()).filter(Boolean) : []);
          if (codes.length >= 2) {
            const lblParts = String(b.label || "").split(/\s*\+\s*/).map((s) => s.trim()).filter(Boolean);
            codes.forEach((cCode, cIdx) => {
              card3Rows.push({
                b: b,
                origIdx: idx,
                dispTitle: findPNameV148(cCode) || lblParts[cIdx] || b.label || cCode,
                singleCode: cCode,
                isShared: true
              });
            });
          } else {
            card3Rows.push({
              b: b,
              origIdx: idx,
              dispTitle: b.label || (codes[0] ? findPNameV148(codes[0]) : "") || "دائرة فرعية",
              singleCode: codes[0] || "",
              isShared: false
            });
          }
        });
        html3 += card3Rows.map((row) => {
          const b = row.b;
          const idx = row.origIdx;
          const qCode = b.code || ("Q-" + (idx + 1));
          const jsTarget = String(row.singleCode || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
          return `<div class="jc-item-card" style="${row.isShared ? "border-right:3.5px solid #2563EB;" : ""}">
          <div class="jc-item-top">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
              <span class="jw-badge jw-badge-main" dir="ltr" style="display:inline-block;direction:ltr;unicode-bidi:isolate;">${esc(qCode)}</span>
              <span class="jc-item-title">${esc(row.dispTitle)}</span>
              ${row.isShared ? `<span style="background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;border-radius:999px;padding:1.5px 8px;font-size:10.5px;font-weight:800;">⚡ مشترك على <b dir="ltr">${esc(qCode)}</b></span>` : ""}
            </div>
            ${allowPanel ? `<div class="jw-icon-btns">
              <button type="button" class="jw-icon-btn edit" style="width:30px;height:30px;" onclick="jcOpenBreakerModal(${idx})" title="تعديل">&#9998;</button>
              <button type="button" class="jw-icon-btn del" style="width:30px;height:30px;" onclick="jcDeleteBreaker(${idx})" title="حذف">&#128465;</button>
            </div>` : ""}
          </div>
          <div class="jw-kv-row"><span class="jw-kv-k">سعة ونوع القاطع</span><span class="jw-kv-v" dir="ltr">${esc(b.rating || "-")}</span></div>
          ${row.singleCode ? `<div class="jw-kv-row"><span class="jw-kv-k">اللوحة المغذاة</span><span class="jw-kv-v"><button type="button" class="btn btn-blue" dir="ltr" style="padding:4px 10px;font-size:11.5px;font-weight:800;" onclick="openPanelDetail('${esc(jsTarget)}')">→ ${esc(row.singleCode)}</button></span></div>` : ""}
          ${b.cable ? `<div class="jw-kv-row"><span class="jw-kv-k">مقاس الكابل</span><span class="jw-kv-v">${esc(b.cable)}</span></div>` : ""}
          ${b.notes ? `<div class="jw-kv-row"><span class="jw-kv-k">ملاحظات</span><span class="jw-kv-v">${esc(b.notes)}</span></div>` : ""}
          ${(b.media_id || b.inline_src) ? `<div class="jw-photo-preview" style="height:110px;margin-top:8px;">${renderImgTag(b.media_id, b.inline_src)}</div>` : ""}
        </div>`;
        }).join("");
      }
      // === JADE_CARD3_V148_END ===
      wrap3.innerHTML = html3;
      brkBox.insertBefore(wrap3, brkBox.firstChild);
      if (window.__JW_HYDRATE_IMGS__) window.__JW_HYDRATE_IMGS__(wrap3);
    }

    // -------- CARD 4 (v94): DEDICATED LOGBOOKS (Photos & Schematics Log, Technical Notes Log, Fault Reports Log) --------
    // Strictly hide legacy "الصيانة والصور والتقارير" upload box and legacy "Schedule" (#subview-pm / #maint-action-tabs)
    ["maint-action-tabs", "subview-pm", "subview-fault", "subview-cr", "subview-insp", "panel-insp-history-box"].forEach((legId) => {
      const legEl = document.getElementById(legId);
      if (legEl) legEl.style.setProperty("display", "none", "important");
    });

    const maintBox = document.getElementById("panel-maint-overview-box");
    if (maintBox) {
      Array.from(maintBox.children).forEach((ch) => {
        if (!ch.classList.contains("jc-card4-wrap")) {
          ch.style.setProperty("display", "none", "important");
        }
      });

      maintBox.querySelector(".jc-card4-wrap")?.remove();
      const wrap4 = document.createElement("div");
      wrap4.className = "jc-card4-wrap";
      wrap4.style.direction = "rtl";

      const gallery = Array.isArray(sp.extra_gallery) ? sp.extra_gallery : [];
      const nLogs = Array.isArray(sp.card_notes) ? sp.card_notes : [];
      const fLogs = Array.isArray(sp.card_reports) ? sp.card_reports : [];
      const mLogs = Array.isArray(sp.card_maintenance) ? sp.card_maintenance : [];
      if (!["photos", "notes", "faults", "alarms", "report", "maint"].includes(jcActiveCard4TabV94) || (jcActiveCard4TabV94 === "maint" && !mLogs.length)) {
        jcActiveCard4TabV94 = "photos";
      }

      let html4 = "";

      // 1. Row 1: Three Side-by-Side Dedicated Log Tabs
      html4 += `<div class="jc-c4-tabs-v94" role="tablist" style="margin-bottom:7px;">
        <button type="button" class="jc-c4-tab-btn-v94 ${jcActiveCard4TabV94 === "photos" ? "active" : ""}" onclick="jcSwitchCard4LogTabV94('photos')">
          <div style="display:flex;align-items:center;gap:4px;"><span>&#128247;</span><span class="jc-c4-tab-cnt-v94">${gallery.length}</span></div>
          <span>سجل الصور والمخططات</span>
        </button>
        <button type="button" class="jc-c4-tab-btn-v94 ${jcActiveCard4TabV94 === "notes" ? "active" : ""}" onclick="jcSwitchCard4LogTabV94('notes')">
          <div style="display:flex;align-items:center;gap:4px;"><span>&#128221;</span><span class="jc-c4-tab-cnt-v94">${nLogs.length}</span></div>
          <span>سجل الملاحظات الفنية</span>
        </button>
        <button type="button" class="jc-c4-tab-btn-v94 ${jcActiveCard4TabV94 === "faults" ? "active" : ""}" onclick="jcSwitchCard4LogTabV94('faults')">
          <div style="display:flex;align-items:center;gap:4px;"><span>&#128680;</span><span class="jc-c4-tab-cnt-v94">${fLogs.length}</span></div>
          <span>سجل بلاغات الأعطال</span>
        </button>
      </div>`;

      // 2. Row 2: Two Side-by-Side Tabs for Per-Panel Alarm Specs & Copy Full Panel Report
      html4 += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:13px;direction:rtl;">
        <button type="button" class="jc-c4-tab-btn-v94 ${jcActiveCard4TabV94 === "alarms" ? "active" : ""}" style="flex-direction:row;justify-content:center;gap:6px;padding:10px 8px;font-size:12px;" onclick="jcSwitchCard4LogTabV94('alarms')">
          <span>&#127919;</span>
          <span>مواصفات وحدود الإنذار</span>
        </button>
        <button type="button" class="jc-c4-tab-btn-v94 ${jcActiveCard4TabV94 === "report" ? "active" : ""}" style="flex-direction:row;justify-content:center;gap:6px;padding:10px 8px;font-size:12px;" onclick="jcSwitchCard4LogTabV94('report')">
          <span>&#128203;</span>
          <span>نسخ تقرير حالة اللوحة</span>
        </button>
        ${mLogs.length ? `<button type="button" class="jc-c4-tab-btn-v94 ${jcActiveCard4TabV94 === "maint" ? "active" : ""}" style="grid-column:1 / -1;flex-direction:row;justify-content:space-between;padding:8px 11px;" onclick="jcSwitchCard4LogTabV94('maint')">
          <span>&#128295; سجل الصيانة المسجلة سابقاً</span>
          <span class="jc-c4-tab-cnt-v94">${mLogs.length}</span>
        </button>` : ""}
      </div>`;

      // 2. LOGBOOK 1: سجل الصور والمخططات
      if (jcActiveCard4TabV94 === "photos") {
        const photosEntriesHtml = gallery.length
          ? gallery.map((g, i) => {
              const hasExplicitOwner = Boolean(g && (g.recorded_by_user_id || g.recorded_by_username));
              const isOwnerG = !hasExplicitOwner || jcIsStrictAuthorV79(g);
              const canEditG = allowPhoto && isOwnerG;
              const canDelG = isAdmin || (allowPhoto && isOwnerG);
              const safeDescJs = esc(g.description || "").replace(/'/g, "\'");
              const safeTtlJs = esc(g.title || ("صورة / مخطط #" + (i + 1))).replace(/'/g, "\'");
              return `<div class="jc-log-entry-v94">
                <div class="jc-item-top" style="margin-bottom:4px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="jw-badge jw-badge-main">صورة / مخطط #${i + 1}</span>
                    <span class="jc-item-title">${esc(g.title || "صورة / مخطط")}</span>
                  </div>
                  ${(canEditG || canDelG) ? `<div class="jw-icon-btns">
                    ${canEditG ? `<button type="button" class="jw-icon-btn edit" style="width:29px;height:29px;" title="تعديل الصورة أو الوصف" onclick="jcOpenExtraPhotoModal(${i})">&#9998;</button>` : ""}
                    ${canDelG ? `<button type="button" class="jw-icon-btn del" style="width:29px;height:29px;" title="حذف من السجل" onclick="jcDeleteExtraPhoto(${i})">&#128465;</button>` : ""}
                  </div>` : ""}
                </div>
                ${jcRenderAuditStripHtmlV94(g, "اسم الحساب")}
                <div style="display:flex;justify-content:flex-end;margin-bottom:5px;">
                  <span style="font-size:10.8px;color:#64748B;">اضغط على الصورة للتكبير &#128269;</span>
                </div>
                <div class="jw-photo-preview" style="height:190px;border-radius:11px;overflow:hidden;background:#EBF3FF;cursor:zoom-in;" onclick="var im=this.querySelector('img');if(im&&im.src&&window.jwOpenFullscreenImgSrc)jwOpenFullscreenImgSrc(im.src, '${safeDescJs}', '${safeTtlJs}')">${renderImg(g, "width:100%;height:100%;object-fit:cover;display:block;")}</div>
                ${g.description ? `<div style="margin-top:8px;background:#FFFFFF;border:1px solid #DCE7F7;border-radius:9px;padding:7px 10px;font-size:12.5px;color:#1E293B;"><strong>&#128221; الوصف:</strong> ${esc(g.description)}</div>` : ""}
              </div>`;
            }).join("")
          : `<div style="text-align:center;padding:14px 10px;border-radius:11px;background:#F8FAFE;border:1px dashed #CBD9EE;font-size:12.3px;color:#64748B;">لا توجد صور أو مخططات مسجلة في هذا السجل حتى الآن.</div>`;

        html4 += `<div class="jc-log-sec-v94" style="border-color:#93C5FD;">
          <div class="jc-log-sec-hdr-v94" style="background:#EFF6FF;border:1px solid #BFDBFE;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:14.2px;font-weight:900;color:#0A4D9C;">&#128247; سجل الصور والمخططات</span>
              <span class="jw-badge" style="background:#FFFFFF;color:#0A4D9C;border:1px solid #93C5FD;">${gallery.length} سجل</span>
            </div>
            ${allowPhoto ? `<button type="button" class="jc-tbtn jc-tbtn-blue" style="padding:6px 12px;font-size:12px;" onclick="jcOpenExtraPhotoModal(-1)">+ إضافة صورة / مخطط</button>` : ""}
          </div>
          ${photosEntriesHtml}
        </div>`;
      }

      // 3. LOGBOOK 2: سجل الملاحظات الفنية
      if (jcActiveCard4TabV94 === "notes") {
        const notesEntriesHtml = nLogs.length
          ? nLogs.map((nt, i) => {
              const isOwnerN = jcIsStrictAuthorV79(nt);
              const canEditN = allowNote && isOwnerN;
              const canDelN = isAdmin || (allowNote && isOwnerN);
              const safeNtDetJs = esc(nt.details || "").replace(/'/g, "\'");
              const safeNtTtlJs = esc(nt.title || ("ملاحظة فنية #" + (i + 1))).replace(/'/g, "\'");
              return `<div class="jc-log-entry-v94" style="border-color:#CCFBF1;">
                <div class="jc-item-top" style="margin-bottom:4px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="jw-badge" style="background:#CCFBF1;color:#0F766E;border:1px solid #5EEAD4;">ملاحظة فنية #${i + 1}</span>
                    <span class="jc-item-title">${esc(nt.title)}</span>
                  </div>
                  ${(canEditN || canDelN) ? `<div class="jw-icon-btns">
                    ${canEditN ? `<button type="button" class="jw-icon-btn edit" style="width:29px;height:29px;" title="تعديل الملاحظة" onclick="jcOpenMaintReportModal('note', ${i})">&#9998;</button>` : ""}
                    ${canDelN ? `<button type="button" class="jw-icon-btn del" style="width:29px;height:29px;" title="حذف الملاحظة" onclick="jcDeleteMaintReport('note', ${i})">&#128465;</button>` : ""}
                  </div>` : ""}
                </div>
                ${jcRenderAuditStripHtmlV94(nt, "اسم الحساب")}
                <div style="background:#FFFFFF;border:1px solid #E2ECF9;border-radius:9px;padding:8px 10px;font-size:12.8px;color:#1E293B;white-space:pre-wrap;">${esc(nt.details)}</div>
                ${(nt.media_id || nt.inline_src) ? `<div class="jw-photo-preview" style="height:170px;margin-top:8px;border-radius:10px;overflow:hidden;cursor:zoom-in;" onclick="var im=this.querySelector('img');if(im&&im.src&&window.jwOpenFullscreenImgSrc)jwOpenFullscreenImgSrc(im.src, '${safeNtDetJs}', '${safeNtTtlJs}')">${renderImg(nt, "width:100%;height:100%;object-fit:cover;display:block;")}</div>` : ""}
              </div>`;
            }).join("")
          : `<div style="text-align:center;padding:14px 10px;border-radius:11px;background:#F8FAFE;border:1px dashed #CBD9EE;font-size:12.3px;color:#64748B;">لا توجد ملاحظات فنية مسجلة في هذا السجل حتى الآن.</div>`;

        html4 += `<div class="jc-log-sec-v94" style="border-color:#5EEAD4;">
          <div class="jc-log-sec-hdr-v94" style="background:#F0FDFA;border:1px solid #99F6E4;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:14.2px;font-weight:900;color:#0F766E;">&#128221; سجل الملاحظات الفنية</span>
              <span class="jw-badge" style="background:#FFFFFF;color:#0F766E;border:1px solid #5EEAD4;">${nLogs.length} سجل</span>
            </div>
            ${allowNote ? `<button type="button" class="jc-tbtn" style="background:#0F766E;color:#FFFFFF;border:1px solid #0F766E;padding:6px 12px;font-size:12px;" onclick="jcOpenMaintReportModal('note', -1)">+ إضافة ملاحظة فنية</button>` : ""}
          </div>
          ${notesEntriesHtml}
        </div>`;
      }

      // 4. LOGBOOK 3: سجل بلاغات الأعطال
      if (jcActiveCard4TabV94 === "faults") {
        const faultsEntriesHtml = fLogs.length
          ? fLogs.map((f, i) => {
              const isOwnerF = jcIsStrictAuthorV79(f);
              const canEditF = allowFault && isOwnerF;
              const canDelF = isAdmin || (allowFault && isOwnerF);
              const isUrg = f.sub_type === "عاجل";
              const sevStyle = isUrg
                ? "background:#FEE2E2;color:#B91C1C;border:1px solid #FCA5A5;"
                : "background:#FEF3C7;color:#B45309;border:1px solid #FCD34D;";
              const safeFDetJs = esc(f.details || "").replace(/'/g, "\'");
              const safeFTtlJs = esc(f.title || ("بلاغ عطل #" + (i + 1))).replace(/'/g, "\'");
              return `<div class="jc-log-entry-v94" style="border-color:${isUrg ? "#FCA5A5" : "#FDE68A"};">
                <div class="jc-item-top" style="margin-bottom:4px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="jw-badge" style="${sevStyle}">بلاغ عطل #${i + 1} (${esc(f.sub_type || "متوسط")})</span>
                    <span class="jw-badge" style="background:#F1F5F9;color:#334155;border:1px solid #CBD5E1;">الحالة: ${esc(f.status || "قيد المتابعة")}</span>
                    <span class="jc-item-title">${esc(f.title)}</span>
                  </div>
                  ${(canEditF || canDelF) ? `<div class="jw-icon-btns">
                    ${canEditF ? `<button type="button" class="jw-icon-btn edit" style="width:29px;height:29px;" title="تعديل البلاغ" onclick="jcOpenMaintReportModal('fault', ${i})">&#9998;</button>` : ""}
                    ${canDelF ? `<button type="button" class="jw-icon-btn del" style="width:29px;height:29px;" title="حذف البلاغ" onclick="jcDeleteMaintReport('fault', ${i})">&#128465;</button>` : ""}
                  </div>` : ""}
                </div>
                ${jcRenderAuditStripHtmlV94(f, "اسم الحساب")}
                <div style="background:#FFFFFF;border:1px solid #E2ECF9;border-radius:9px;padding:8px 10px;font-size:12.8px;color:#1E293B;white-space:pre-wrap;">${esc(f.details)}</div>
                ${(f.media_id || f.inline_src) ? `<div class="jw-photo-preview" style="height:170px;margin-top:8px;border-radius:10px;overflow:hidden;cursor:zoom-in;" onclick="var im=this.querySelector('img');if(im&&im.src&&window.jwOpenFullscreenImgSrc)jwOpenFullscreenImgSrc(im.src, '${safeFDetJs}', '${safeFTtlJs}')">${renderImg(f, "width:100%;height:100%;object-fit:cover;display:block;")}</div>` : ""}
              </div>`;
            }).join("")
          : `<div style="text-align:center;padding:14px 10px;border-radius:11px;background:#F8FAFE;border:1px dashed #CBD9EE;font-size:12.3px;color:#64748B;">لا توجد بلاغات أعطال مسجلة في هذا السجل حتى الآن.</div>`;

        html4 += `<div class="jc-log-sec-v94" style="border-color:#FCD34D;">
          <div class="jc-log-sec-hdr-v94" style="background:#FFFBEB;border:1px solid #FDE68A;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:14.2px;font-weight:900;color:#B45309;">&#128680; سجل بلاغات الأعطال</span>
              <span class="jw-badge" style="background:#FFFFFF;color:#B45309;border:1px solid #FCD34D;">${fLogs.length} سجل</span>
            </div>
            ${allowFault ? `<button type="button" class="jc-tbtn" style="background:#D97706;color:#FFFFFF;border:1px solid #D97706;padding:6px 12px;font-size:12px;" onclick="jcOpenMaintReportModal('fault', -1)">+ إضافة بلاغ عطل</button>` : ""}
          </div>
          ${faultsEntriesHtml}
        </div>`;
      }

      // 5. Optional legacy maintenance log ONLY if panel already has historical sp.card_maintenance items
      if (mLogs.length > 0 && jcActiveCard4TabV94 === "maint") {
        const maintEntriesHtml = mLogs.map((m, i) => {
          const isOwnerM = jcIsStrictAuthorV79(m);
          const canEditM = allowMaint && isOwnerM;
          const canDelM = isAdmin || (allowMaint && isOwnerM);
          return `<div class="jc-log-entry-v94">
            <div class="jc-item-top" style="margin-bottom:4px;">
              <div><span class="jw-badge jw-badge-green" style="margin-left:6px;">صيانة #${i + 1} (${esc(m.sub_type || "دورية")})</span><span class="jc-item-title">${esc(m.title)}</span></div>
              ${(canEditM || canDelM) ? `<div class="jw-icon-btns">
                ${canEditM ? `<button type="button" class="jw-icon-btn edit" style="width:28px;height:28px;" title="تعديل" onclick="jcOpenMaintReportModal('maint', ${i})">&#9998;</button>` : ""}
                ${canDelM ? `<button type="button" class="jw-icon-btn del" style="width:28px;height:28px;" title="حذف" onclick="jcDeleteMaintReport('maint', ${i})">&#128465;</button>` : ""}
              </div>` : ""}
            </div>
            ${jcRenderAuditStripHtmlV94(m, "اسم الحساب")}
            <div style="font-size:12.8px;color:#1E293B;">${esc(m.details)}</div>
            ${(m.media_id || m.inline_src) ? `<div class="jw-photo-preview" style="height:155px;margin-top:8px;">${renderImg(m)}</div>` : ""}
          </div>`;
        }).join("");
        html4 += `<div class="jc-log-sec-v94" style="border-color:#A7F3D0;">
          <div class="jc-log-sec-hdr-v94" style="background:#ECFDF5;border:1px solid #A7F3D0;">
            <span style="font-size:13.8px;font-weight:900;color:#047857;">&#128295; سجل الصيانة المسجلة سابقاً (${mLogs.length})</span>
          </div>
          ${maintEntriesHtml}
        </div>`;
      }

      // 6. TAB: مواصفات وحدود الفحص والإنذار الخاصة بهذه اللوحة (Moved from Card 1 with full capabilities)
      if (jcActiveCard4TabV94 === "alarms") {
        const alarmCardInner = (typeof window.jadeRenderPanelSpecsCardV87 === "function")
          ? window.jadeRenderPanelSpecsCardV87(p, isAdmin)
          : `<div style="padding:18px;text-align:center;color:#0A4D9C;font-weight:800;">جاري تحميل مواصفات وحدود الإنذار...</div>`;
        html4 += `<div id="jc-c4-specs87-host">${alarmCardInner}</div>`;
      }

      // 7. TAB: نسخ تقرير شامل عن حالة وبيانات اللوحة بالكامل
      if (jcActiveCard4TabV94 === "report") {
        const fullReportTxt = jcBuildFullPanelReportTextV97(p, sp);
        const openFaultCnt = fLogs.filter((f) => f && f.status !== "تم الإصلاح" && f.status !== "مكتملة").length;
        const mLogsCnt = getPanelMonthlyLogs(p).length;
        html4 += `<div class="jc-log-sec-v94" style="border-color:#60A5FA;">
          <div class="jc-log-sec-hdr-v94" style="background:#EFF6FF;border:1px solid #BFDBFE;">
            <div>
              <div style="font-size:14.2px;font-weight:900;color:#0A4D9C;">&#128203; تقرير شامل عن حالة اللوحة وبياناتها بالكامل</div>
              <div style="font-size:11.3px;color:#475569;margin-top:2px;">يشمل البيانات الفنية، مسار التغذية، القواطع، حدود الإنذار، آخر فحص، والسجلات والأعطال</div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;text-align:center;">
            <div style="background:#F8FAFE;border:1px solid #DCE7F7;border-radius:10px;padding:6px;">
              <div style="font-size:14px;font-weight:900;color:#0A4D9C;">${mLogsCnt}</div>
              <div style="font-size:10.6px;font-weight:800;color:#475569;">الفحوصات المسجلة</div>
            </div>
            <div style="background:${openFaultCnt ? "#FEF2F2" : "#ECFDF5"};border:1px solid ${openFaultCnt ? "#FCA5A5" : "#A7F3D0"};border-radius:10px;padding:6px;">
              <div style="font-size:14px;font-weight:900;color:${openFaultCnt ? "#B91C1C" : "#047857"};">${openFaultCnt}</div>
              <div style="font-size:10.6px;font-weight:800;color:#475569;">أعطال قيد المتابعة</div>
            </div>
            <div style="background:#F8FAFE;border:1px solid #DCE7F7;border-radius:10px;padding:6px;">
              <div style="font-size:14px;font-weight:900;color:#0F766E;">${gallery.length + nLogs.length}</div>
              <div style="font-size:10.6px;font-weight:800;color:#475569;">صور وملاحظات</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-bottom:9px;flex-wrap:wrap;">
            <button type="button" class="btn btn-blue" style="flex:1.5;padding:11px 14px;font-size:13.2px;font-weight:900;" onclick="jcCopyFullPanelReportV97()">&#128203; نسخ تقرير اللوحة بالكامل</button>
            <button type="button" class="jw-mini-photo-btn" style="padding:10px 12px;font-size:12px;" onclick="jcRefreshFullPanelReportV97()">&#128260; تحديث</button>
          </div>
          <div id="jc-report-copy-ok-v97" style="display:none;margin-bottom:9px;background:#ECFDF5;border:1px solid #6EE7B7;color:#065F46;padding:8px 11px;border-radius:10px;font-size:12px;font-weight:800;"></div>
          <textarea id="jc-full-panel-report-ta-v97" class="jw-textarea" rows="15" readonly style="width:100%;font-family:inherit;font-size:12px;line-height:1.65;background:#F8FAFE;border:1.3px solid #CBD9EE;border-radius:12px;padding:11px;color:#0F294A;direction:rtl;">${esc(fullReportTxt)}</textarea>
        </div>`;
      }

      wrap4.innerHTML = html4;
      maintBox.insertBefore(wrap4, maintBox.firstChild);
      if (window.__JW_HYDRATE_IMGS__) window.__JW_HYDRATE_IMGS__(wrap4);
    }
  }

  window.__JW_REFRESH_4CARDS__ = injectAll4CardToolbars;

  let lastPanelStamp = "";
  let jcObsTimer = null;
  const obs = new MutationObserver(() => {
    const det = document.getElementById("view-panel-detail");
    if (!det || det.classList.contains("hidden")) return;
    const p = activePanel();
    if (!p) return;
    const hasToolbar = Boolean(document.querySelector(".jc-card1-wrap") && document.querySelector(".jc-card2-wrap"));
    const tokPart = ((appState() && appState().token) || "").slice(0, 10);
    const curStamp = p.panel_code + "_" + (hasToolbar ? "1" : "0") + "_" + rbacStamp() + "_" + tokPart;
    if (curStamp !== lastPanelStamp || !hasToolbar) {
      clearTimeout(jcObsTimer);
      jcObsTimer = setTimeout(() => {
        const p2 = activePanel();
        if (!p2) return;
        injectAll4CardToolbars();
        const okNow = Boolean(document.querySelector(".jc-card1-wrap") && document.querySelector(".jc-card2-wrap"));
        const tokNow = ((appState() && appState().token) || "").slice(0, 10);
        lastPanelStamp = p2.panel_code + "_" + (okNow ? "1" : "0") + "_" + rbacStamp() + "_" + tokNow;
      }, 35);
    }
  });

  window.addEventListener("DOMContentLoaded", () => {
    setTimeout(injectAll4CardToolbars, 120);
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();



