/* JADE CAIRO PANELS - Multi-Step Panel Creation & Feeder Paths Wizard */
(function () {
  "use strict";

  const TYPE_META = {
    transformer: { badge: "محول", heading: "مصدر التغذية", codeLbl: "رقم المحول", ico: "⚡" },
    tr_room:     { badge: "غرفة محول", heading: "غرفة المحول", codeLbl: "رقم الغرفة", ico: "🏠" },
    breaker:     { badge: "قاطع", heading: "القاطع المغذي", codeLbl: "الرمز / التيار", ico: "🔌" },
    panel:       { badge: "لوحة", heading: "لوحة وسيطة", codeLbl: "رقم اللوحة", ico: "🎛️" },
    cable:       { badge: "كابل", heading: "مسار الكابل", codeLbl: "مقاس / رقم الكابل", ico: "🔗" },
    other:       { badge: "أخرى", heading: "عنصر تغذية", codeLbl: "الرقم أو الرمز", ico: "➕" }
  };

  const mediaBlobCache = {};

  const wiz = {
    editCode: "",
    existingPanel: null,
    screen: 1,
    saving: false,
    photos: {
      exterior: { file: null, previewUrl: "", media_id: "", description: "" },
      interior: { file: null, previewUrl: "", media_id: "", description: "" }
    },
    photoLists: {
      exterior: [],
      interior: []
    },
    paths: [],
    activePathIdx: -1,
    editingStepIdx: -1,
    quickPhotoStepIdx: -1,
    stepDraft: {
      element_type: "breaker",
      title: "",
      code: "",
      description: "",
      file: null,
      previewUrl: "",
      media_id: ""
    }
  };

  function bridge() {
    return window.__JADE_BRIDGE__ || null;
  }

  function appState() {
    const b = bridge();
    return b ? b.getState() : { panels: [], activePanel: null };
  }

  function findAuthToken() {
    const st = appState() || {};
    if (typeof st.token === "string" && st.token.trim().length > 8) {
      return st.token.trim();
    }
    try {
      const primary = localStorage.getItem("jade_session_token");
      if (primary && primary.trim().length > 8) return primary.trim();
    } catch (_) {}
    for (const k of Object.keys(st)) {
      if (/token/i.test(k) && typeof st[k] === "string" && st[k].trim().length > 8) return st[k].trim();
    }
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const lk = localStorage.key(i);
        if (/token|session/i.test(lk)) {
          const lv = localStorage.getItem(lk);
          if (lv && lv.trim().length > 8 && lv.indexOf("{") === -1) return lv.trim();
        }
      }
    } catch (_) {}
    return "";
  }

  window.addEventListener("jade:session-changed", () => {
    Object.keys(mediaBlobCache).forEach((k) => {
      try { URL.revokeObjectURL(mediaBlobCache[k]); } catch (_) {}
      delete mediaBlobCache[k];
    });
    document.querySelectorAll("img[data-media-id]").forEach((im) => {
      im.removeAttribute("data-loaded");
      im.removeAttribute("data-loaded-tok");
      im.removeAttribute("data-retry-stage");
    });
  });

  async function apiCall(path, opts) {
    const b = bridge();
    if (b && b.apiFetch) return await b.apiFetch(path, opts);
    const tok = findAuthToken();
    const headers = Object.assign({}, (opts && opts.headers) || {});
    if (tok && !headers.Authorization) headers.Authorization = "Bearer " + tok;
    const r = await fetch(path, Object.assign({}, opts, { headers }));
    const d = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data: d };
  }

  const MISSING_MEDIA_SVG_DATA_URI = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="220" viewBox="0 0 420 220">' +
    '<rect width="420" height="220" rx="14" fill="#F1F5F9"/>' +
    '<text x="210" y="98" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#64748B">📷</text>' +
    '<text x="210" y="132" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#475569">ملف الصورة غير متوفر على وحدة التخزين</text>' +
    '</svg>'
  );

  async function fetchAuthMediaBlobUrl(mediaId, tok) {
    const cleanId = String(mediaId || "").trim();
    if (!cleanId) throw new Error("EMPTY_MEDIA_ID");
    const activeTok = (
      tok ||
      localStorage.getItem("jade_access_token") ||
      localStorage.getItem("jade_token") ||
      localStorage.getItem("access_token") ||
      sessionStorage.getItem("jade_access_token") ||
      ""
    ).trim();
    const cacheKey = (activeTok ? activeTok.slice(0, 12) : "anon") + ":" + cleanId;
    if (mediaBlobCache[cacheKey]) return mediaBlobCache[cacheKey];
    const headers = activeTok ? { Authorization: "Bearer " + activeTok } : {};
    const mediaUrl = "/api/media/" + encodeURIComponent(cleanId) + (activeTok ? ("?token=" + encodeURIComponent(activeTok)) : "");
    const r = await fetch(mediaUrl, {
      headers,
      credentials: "same-origin",
      cache: "no-store"
    });
    if (!r.ok) {
      const err = new Error("HTTP_" + r.status);
      err.status = r.status;
      throw err;
    }
    const blob = await r.blob();
    if (!blob || blob.size === 0) throw new Error("EMPTY_BLOB");
    const url = URL.createObjectURL(blob);
    mediaBlobCache[cacheKey] = url;
    return url;
  }

  async function loadAuthImg(imgEl, mediaId) {
    if (!imgEl || !mediaId) return;
    const cleanId = String(mediaId).trim();
    if (!cleanId) return;
    if (cleanId.startsWith("data:") || cleanId.startsWith("blob:")) {
      imgEl.src = cleanId;
      return;
    }
    const tok = findAuthToken();
    const tokSig = tok ? tok.slice(0, 12) : "notok";
    imgEl.setAttribute("data-loaded", "1");
    imgEl.setAttribute("data-loaded-tok", tokSig);
    imgEl.removeAttribute("loading");

    const wantFull = imgEl.getAttribute("data-full") === "1";
    imgEl.onerror = async function () {
      const stage = parseInt(imgEl.getAttribute("data-retry-stage") || "0", 10);
      const freshTok = findAuthToken();
      if (stage === 0 && !wantFull && freshTok) {
        imgEl.setAttribute("data-retry-stage", "1");
        imgEl.src = "/api/media/" + encodeURIComponent(cleanId) + "?token=" + encodeURIComponent(freshTok) + "&t=" + Date.now();
        return;
      }
      if (stage <= 1) {
        imgEl.setAttribute("data-retry-stage", "2");
        try {
          const blobUrl = await fetchAuthMediaBlobUrl(cleanId, freshTok);
          imgEl.onerror = null;
          imgEl.src = blobUrl;
          return;
        } catch (e) {
          imgEl.onerror = null;
          imgEl.style.objectFit = "contain";
          imgEl.src = MISSING_MEDIA_SVG_DATA_URI;
          return;
        }
      }
      imgEl.onerror = null;
      imgEl.style.objectFit = "contain";
      imgEl.src = MISSING_MEDIA_SVG_DATA_URI;
    };

    if (tok) {
      const thumbParam = wantFull ? "" : "&thumb=1";
      imgEl.setAttribute("data-retry-stage", "0");
      imgEl.src = "/api/media/" + encodeURIComponent(cleanId) + "?token=" + encodeURIComponent(tok) + thumbParam;
      return;
    }
    try {
      const blobUrl = await fetchAuthMediaBlobUrl(cleanId, "");
      imgEl.src = blobUrl;
    } catch (_) {
      imgEl.style.objectFit = "contain";
      imgEl.src = MISSING_MEDIA_SVG_DATA_URI;
    }
  }

  function hydrateAuthImages(root) {
    const tok = findAuthToken();
    const tokSig = tok ? tok.slice(0, 12) : "notok";
    (root || document).querySelectorAll("img[data-media-id]").forEach((img) => {
      const mid = (img.getAttribute("data-media-id") || "").trim();
      if (!mid) return;
      const prevSig = img.getAttribute("data-loaded-tok") || "";
      const curSrc = img.getAttribute("src") || "";
      if (prevSig !== tokSig || !curSrc) {
        img.removeAttribute("data-retry-stage");
        loadAuthImg(img, mid);
      }
    });
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showErr(msg) {
    const box = document.getElementById("jw-error-box");
    if (!box) return;
    if (!msg) {
      box.textContent = "";
      box.classList.add("hidden");
    } else {
      box.textContent = msg;
      box.classList.remove("hidden");
      const sb = document.getElementById("jw-scroll-body");
      if (sb) sb.scrollTop = 0;
    }
  }

  function setSelectOrCustom(prefix, val) {
    const sel = document.getElementById("jw-" + prefix + "-sel");
    const inp = document.getElementById("jw-" + prefix + "-custom");
    if (!sel || !inp) return;
    const clean = (val || "").trim();
    if (!clean) {
      sel.selectedIndex = 0;
      inp.value = "";
      inp.classList.toggle("hidden", sel.value !== "__custom__");
      return;
    }
    const found = Array.from(sel.options).some((o) => o.value === clean);
    if (found) {
      sel.value = clean;
      inp.value = "";
      inp.classList.add("hidden");
    } else {
      sel.value = "__custom__";
      inp.value = clean;
      inp.classList.remove("hidden");
    }
  }

  function getSelectOrCustom(prefix) {
    const sel = document.getElementById("jw-" + prefix + "-sel");
    const inp = document.getElementById("jw-" + prefix + "-custom");
    if (!sel) return "";
    return sel.value === "__custom__" ? (inp ? inp.value.trim() : "") : sel.value.trim();
  }

  window.jwToggleCustomInput = function (prefix) {
    const sel = document.getElementById("jw-" + prefix + "-sel");
    const inp = document.getElementById("jw-" + prefix + "-custom");
    if (!sel || !inp) return;
    const isCustom = sel.value === "__custom__";
    inp.classList.toggle("hidden", !isCustom);
    if (isCustom) inp.focus();
  };

  function normalizeDigitsToAscii(str) {
    return String(str == null ? "" : str)
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  }

  function parseValidTrNum(val) {
    const clean = normalizeDigitsToAscii(val).trim();
    const m = clean.match(/^[1-6]$/) || clean.match(/[1-6]/);
    if (!m) return null;
    const n = parseInt(m[0], 10);
    return n >= 1 && n <= 6 ? n : null;
  }

  function getAllowedTrRoomsForWizard() {
    const rooms = [];
    for (let r = 1; r <= 6; r++) {
      if (!window.JADE_RBAC || typeof window.JADE_RBAC.allowsTransformer !== "function" || window.JADE_RBAC.allowsTransformer(r)) {
        rooms.push(r);
      }
    }
    return rooms.length ? rooms : [1, 2, 3, 4, 5, 6];
  }

  function detectActiveTrFilter() {
    try {
      const st = appState() || {};
      for (const k of ["panelFilter", "activeFilter", "selectedTransformer", "trFilter"]) {
        if (st[k]) {
          const parsed = parseValidTrNum(st[k]);
          if (parsed) return parsed;
        }
      }
    } catch (_) {}
    return null;
  }

  function ensureTransformerSelectField(preferredTr) {
    let sel = document.getElementById("jw-tr-num");
    if (!sel) {
      const typeSel = document.getElementById("jw-type");
      const typeField = typeSel && typeSel.closest ? typeSel.closest(".jw-field") : null;
      if (typeField && typeField.parentNode) {
        const wrap = document.createElement("div");
        wrap.className = "jw-field";
        wrap.id = "jw-tr-field-wrap";
        wrap.innerHTML =
          '<label class="jw-label" for="jw-tr-num"><span class="jw-req">*</span>غرفة المحول التابع لها اللوحة</label>' +
          '<select id="jw-tr-num" class="jw-select"></select>';
        typeField.parentNode.insertBefore(wrap, typeField.nextSibling);
        sel = document.getElementById("jw-tr-num");
      }
    }
    if (!sel) return;

    const allowed = getAllowedTrRoomsForWizard();
    const pref = parseValidTrNum(preferredTr);
    const activeFlt = detectActiveTrFilter();
    const roomsToRender = pref && !allowed.includes(pref) ? [pref, ...allowed] : allowed;

    sel.innerHTML = roomsToRender
      .map((r) => `<option value="${r}">غرفة محول ${r} (TR ${r})</option>`)
      .join("");

    if (pref && roomsToRender.includes(pref)) {
      sel.value = String(pref);
    } else if (activeFlt && roomsToRender.includes(activeFlt)) {
      sel.value = String(activeFlt);
    } else {
      sel.value = String(roomsToRender[0]);
    }
  }

  function resetWizardState(panel) {
    wiz.screen = 1;
    wiz.saving = false;
    wiz.activePathIdx = -1;
    wiz.editingStepIdx = -1;
    wiz.quickPhotoStepIdx = -1;
    showErr("");

    if (!panel) {
      wiz.editCode = "";
      wiz.existingPanel = null;
      document.getElementById("jw-name").value = "";
      document.getElementById("jw-code").value = "";
      document.getElementById("jw-code").disabled = false;
      (window.jwSetPanelTypeV57 ? window.jwSetPanelTypeV57("sub") : (document.getElementById("jw-type").value = "sub"));
      ensureTransformerSelectField(null);
      setSelectOrCustom("hall", "مبنى الإنتاج");
      setSelectOrCustom("floor", "الدور الأول");
      setSelectOrCustom("dept", "قسم الغزل");
      document.getElementById("jw-volt").value = "400 / 230 فولت";
      document.getElementById("jw-amp").value = "";
      document.getElementById("jw-mfg").value = "";
      document.getElementById("jw-model").value = "";
      wiz.photos = {
        exterior: { file: null, previewUrl: "", media_id: "", description: "" },
        interior: { file: null, previewUrl: "", media_id: "", description: "" }
      };
      wiz.photoLists = { exterior: [], interior: [] };
      const dExt = document.getElementById("jw-desc-ext");
      const dInt = document.getElementById("jw-desc-int");
      if (dExt) dExt.value = "";
      if (dInt) dInt.value = "";
      wiz.paths = [];
    } else {
      wiz.editCode = panel.panel_code;
      wiz.existingPanel = panel;
      const sp = panel.stage_photos || {};
      document.getElementById("jw-name").value = panel.name || "";
      document.getElementById("jw-code").value = panel.panel_code || "";
      document.getElementById("jw-code").disabled = true;
      (window.jwSetPanelTypeV57 ? window.jwSetPanelTypeV57(panel.panel_type || "sub") : (document.getElementById("jw-type").value = panel.panel_type || "sub"));
      ensureTransformerSelectField(panel.transformer_number || 1);
      setSelectOrCustom("hall", panel.hall || "مبنى الإنتاج");
      setSelectOrCustom("floor", panel.floor || "الدور الأول");
      setSelectOrCustom("dept", panel.department || "قسم الغزل");
      document.getElementById("jw-volt").value = panel.voltage_rating || "400 / 230 فولت";
      document.getElementById("jw-amp").value = panel.rated_current_a || panel.main_breaker_rating || "";
      document.getElementById("jw-mfg").value = sp.manufacturer || "";
      document.getElementById("jw-model").value = sp.model || "";

      wiz.photoLists = {
        exterior: extractSlotPhotoList(sp, "exterior"),
        interior: extractSlotPhotoList(sp, "interior")
      };
      syncLegacyPrimarySlot("exterior");
      syncLegacyPrimarySlot("interior");
      const dExt = document.getElementById("jw-desc-ext");
      const dInt = document.getElementById("jw-desc-int");
      if (dExt) dExt.value = wiz.photos.exterior.description || "";
      if (dInt) dInt.value = wiz.photos.interior.description || "";

      if (Array.isArray(sp.feeding_paths) && sp.feeding_paths.length) {
        wiz.paths = JSON.parse(JSON.stringify(sp.feeding_paths));
      } else if (Array.isArray(panel.feeder_photo_table) && panel.feeder_photo_table.length) {
        wiz.paths = [{
          name: "المسار رقم 1",
          role: "main",
          steps: panel.feeder_photo_table.map((row, i) => ({
            element_type: row.element_type || "other",
            title: row.title || row.label || ("خطوة " + (i + 1)),
            code: row.code || "",
            description: row.description || row.caption || "",
            media_id: row.media_id || row.photo_id || "",
            photos: Array.isArray(row.photos) ? row.photos : undefined
          }))
        }];
      } else {
        wiz.paths = [];
      }
      wiz.paths.forEach((p) => (p.steps || []).forEach(normalizeStepPhotos));
    }

    if (window.jwUpdateLiveQrTag) window.jwUpdateLiveQrTag();
    renderSlotPhotoList("exterior");
    renderSlotPhotoList("interior");
    goToScreen(1);
  }

  function readAndCompressImage(fileObj) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("تعذر قراءة ملف الصورة"));
      reader.onload = () => {
        const rawDataUrl = reader.result;
        const img = new Image();
        img.onerror = () => {
          fetch(rawDataUrl).then((r) => r.blob()).then((b) => resolve({ blob: b, dataUrl: rawDataUrl })).catch(() => resolve({ blob: fileObj, dataUrl: rawDataUrl }));
        };
        img.onload = () => {
          try {
            const MAX_DIM = 1600;
            let w = img.naturalWidth || img.width || 800;
            let h = img.naturalHeight || img.height || 600;
            if (w > MAX_DIM || h > MAX_DIM) {
              if (w >= h) { h = Math.round((h * MAX_DIM) / w); w = MAX_DIM; }
              else { w = Math.round((w * MAX_DIM) / h); h = MAX_DIM; }
            }
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            let outMime = "image/webp";
            let compressedDataUrl = canvas.toDataURL("image/webp", 0.78);
            if (!compressedDataUrl.startsWith("data:image/webp")) {
              outMime = "image/jpeg";
              compressedDataUrl = canvas.toDataURL("image/jpeg", 0.78);
            }
            canvas.toBlob((blob) => {
              resolve({ blob: blob || fileObj, dataUrl: compressedDataUrl, mimeType: outMime });
            }, outMime, 0.78);
          } catch (_) {
            resolve({ blob: fileObj, dataUrl: rawDataUrl });
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(fileObj);
    });
  }

  function renderImgTag(obj, extraStyle) {
    const baseStyle = extraStyle || "width:100%;height:100%;object-fit:cover;display:block;";
    const st = ` style="${baseStyle}"`;
    if (!obj) return "";
    const mid = obj.media_id || obj.photo_id || "";
    if (obj.previewUrl) return `<img decoding="async" src="${esc(obj.previewUrl)}"${st} alt="صورة اللوحة">`;
    if (obj.inline_src) return `<img decoding="async" src="${esc(obj.inline_src)}"${st} alt="صورة اللوحة">`;
    if (mid) return `<img decoding="async" data-media-id="${esc(mid)}"${st} alt="صورة اللوحة">`;
    return "";
  }

  function extractSlotPhotoList(sp, slot) {
    if (!sp || typeof sp !== "object") return [];
    const listKey = slot + "_photos";
    const out = [];
    if (Array.isArray(sp[listKey]) && sp[listKey].length > 0) {
      sp[listKey].forEach((item) => {
        if (!item || typeof item !== "object") return;
        const mid = item.media_id || item.photo_id || "";
        const inl = item.inline_src || "";
        if (!mid && !inl) return;
        out.push({
          blob: null,
          dataUrl: "",
          previewUrl: inl,
          inline_src: inl,
          media_id: mid,
          note: String(item.note != null ? item.note : (item.description || ""))
        });
      });
    }
    if (!out.length && sp[slot] && typeof sp[slot] === "object") {
      const leg = sp[slot];
      const mid = leg.media_id || leg.photo_id || "";
      const inl = leg.inline_src || "";
      if (mid || inl) {
        out.push({
          blob: null,
          dataUrl: "",
          previewUrl: inl,
          inline_src: inl,
          media_id: mid,
          note: String(leg.note != null ? leg.note : (leg.description || ""))
        });
      }
    }
    return out;
  }

  window.__JW_EXTRACT_SLOT_PHOTOS__ = extractSlotPhotoList;

  function syncLegacyPrimarySlot(slot) {
    const list = (wiz.photoLists && wiz.photoLists[slot]) || [];
    const first = list[0];
    if (first) {
      wiz.photos[slot] = {
        file: null,
        blob: first.blob || null,
        dataUrl: first.dataUrl || "",
        previewUrl: first.previewUrl || first.inline_src || "",
        inline_src: first.inline_src || "",
        media_id: first.media_id || "",
        description: first.note || ""
      };
    } else {
      wiz.photos[slot] = { file: null, blob: null, dataUrl: "", previewUrl: "", inline_src: "", media_id: "", description: "" };
    }
  }

  function formatArabicPhotoCount(n) {
    if (n === 0) return "0 صور";
    if (n === 1) return "صورة واحدة";
    if (n === 2) return "صورتان";
    return n + " صور";
  }

  function renderSlotPhotoList(slot) {
    const isExt = slot === "exterior";
    const listEl = document.getElementById(isExt ? "jw-ext-photos-list" : "jw-int-photos-list");
    const badgeEl = document.getElementById(isExt ? "jw-ext-count-badge" : "jw-int-count-badge");
    const addBtnEl = document.getElementById(isExt ? "jw-btn-add-ext-photo" : "jw-btn-add-int-photo");
    const list = (wiz.photoLists && wiz.photoLists[slot]) || [];

    if (badgeEl) badgeEl.textContent = formatArabicPhotoCount(list.length);
    if (addBtnEl) {
      addBtnEl.innerHTML = isExt
        ? (list.length ? "&#128247; + إضافة صورة أخرى للوحة من الخارج" : "&#128247; + إضافة صورة للوحة من الخارج")
        : (list.length ? "&#128247; + إضافة صورة أخرى للوحة من الداخل" : "&#128247; + إضافة صورة للوحة من الداخل");
    }
    if (!listEl) return;

    if (!list.length) {
      listEl.innerHTML = `<div class="jw-slot-empty">${
        isExt
          ? "لم تتم إضافة صور للوحة من الخارج بعد.<br>يمكنك إضافة صورة واحدة أو أكثر مع ملاحظة تحت كل صورة."
          : "لم تتم إضافة صور للوحة من الداخل بعد.<br>يمكنك إضافة صورة واحدة أو أكثر مع ملاحظة تحت كل صورة."
      }</div>`;
      return;
    }

    const badgePrefix = isExt ? "صورة خارجية" : "صورة داخلية";
    const placeholderTxt = isExt
      ? "اكتب ملاحظة تحت هذه الصورة (مثال: واجهة اللوحة ومكان تركيبها)..."
      : "اكتب ملاحظة تحت هذه الصورة (مثال: القواطع والبسبارات والمكونات الداخلية)...";

    listEl.innerHTML = `<div class="jw-slot-photo-list">` + list.map((ph, idx) => `
      <div class="jw-slot-photo-item">
        <div class="jw-slot-item-top">
          <span class="jw-slot-item-badge">${badgePrefix} #${idx + 1}</span>
          <div class="jw-slot-item-actions">
            <button type="button" class="jw-mini-photo-btn" onclick="jwPickSlotPhotos('${slot}', ${idx})">&#128247; تغيير الصورة</button>
            <button type="button" class="jw-icon-btn del" style="width:30px;height:30px;font-size:13px;" onclick="jwRemoveSlotPhoto('${slot}', ${idx})" title="حذف الصورة">&#128465;</button>
          </div>
        </div>
        <div class="jw-slot-img-box" onclick="jwOpenSinglePhotoViewer(this, '${slot}', ${idx})">
          ${renderImgTag(ph, "")}
        </div>
        <div class="jw-field" style="margin-bottom:0;">
          <label class="jw-label" style="margin-bottom:4px;">ملاحظة تحت الصورة</label>
          <input
            type="text"
            class="jw-inp"
            value="${esc(ph.note || "")}"
            placeholder="${placeholderTxt}"
            oninput="jwUpdateSlotPhotoNote('${slot}', ${idx}, this.value)"
          >
        </div>
      </div>
    `).join("") + `</div>`;

    hydrateAuthImages(listEl);
  }

  let _slotPickerState = { slot: "exterior", replaceIdx: -1 };
  function ensureSlotMultiFileInput() {
    let inp = document.getElementById("jw-slot-multi-file-inp");
    if (!inp) {
      inp = document.createElement("input");
      inp.type = "file";
      inp.id = "jw-slot-multi-file-inp";
      inp.accept = "image/*";
      inp.className = "hidden";
      inp.style.display = "none";
      inp.addEventListener("change", async function () {
        const files = Array.from(inp.files || []);
        inp.value = "";
        if (!files.length) return;
        const slot = _slotPickerState.slot;
        const repIdx = _slotPickerState.replaceIdx;
        if (!wiz.photoLists[slot]) wiz.photoLists[slot] = [];
        try {
          for (let i = 0; i < files.length; i++) {
            const prep = await readAndCompressImage(files[i]);
            if (repIdx >= 0 && repIdx < wiz.photoLists[slot].length && i === 0) {
              const prevNote = wiz.photoLists[slot][repIdx].note || "";
              wiz.photoLists[slot][repIdx] = {
                blob: prep.blob,
                dataUrl: prep.dataUrl,
                previewUrl: prep.dataUrl,
                inline_src: "",
                media_id: "",
                note: prevNote
              };
            } else {
              wiz.photoLists[slot].push({
                blob: prep.blob,
                dataUrl: prep.dataUrl,
                previewUrl: prep.dataUrl,
                inline_src: "",
                media_id: "",
                note: ""
              });
            }
          }
          syncLegacyPrimarySlot(slot);
          renderSlotPhotoList(slot);
        } catch (e) {
          showErr((e && e.message) || "تعذر قراءة الصورة");
        }
      });
      document.body.appendChild(inp);
    }
    return inp;
  }

  window.jwPickSlotPhotos = function (slot, replaceIdx) {
    _slotPickerState = { slot: slot === "interior" ? "interior" : "exterior", replaceIdx: typeof replaceIdx === "number" ? replaceIdx : -1 };
    const inp = ensureSlotMultiFileInput();
    inp.multiple = _slotPickerState.replaceIdx < 0;
    inp.value = "";
    inp.click();
  };

  window.jwUpdateSlotPhotoNote = function (slot, idx, val) {
    const list = wiz.photoLists && wiz.photoLists[slot];
    if (!list || !list[idx]) return;
    list[idx].note = String(val == null ? "" : val);
    if (idx === 0) syncLegacyPrimarySlot(slot);
  };

  window.jwRemoveSlotPhoto = function (slot, idx) {
    const list = wiz.photoLists && wiz.photoLists[slot];
    if (!list || idx < 0 || idx >= list.length) return;
    list.splice(idx, 1);
    syncLegacyPrimarySlot(slot);
    renderSlotPhotoList(slot);
  };

  window.jwOpenFullscreenImgSrc = function (imgSrc, noteText, titleText) {
    if (!imgSrc) return;
    imgSrc = String(imgSrc).replace(/([?&])thumb=1(&|$)/, function (_, p1, p2) {
      return p1 === "?" && p2 === "&" ? "?" : (p2 === "&" ? p1 : "");
    });
    const old = document.getElementById("jw-fullscreen-photo-modal");
    if (old) old.remove();
    const wrap = document.createElement("div");
    wrap.id = "jw-fullscreen-photo-modal";
    wrap.className = "jw-fullscreen-viewer";
    wrap.onclick = function (ev) {
      if (ev.target === wrap) wrap.remove();
    };
    wrap.innerHTML = `
      <div style="width:100%;max-width:520px;display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;color:#FFF;">
        <strong style="font-size:14px;">${esc(titleText || "معاينة الصورة")}</strong>
        <button type="button" class="jw-btn jw-btn-secondary" style="min-width:auto;padding:6px 13px;font-size:13px;" onclick="document.getElementById('jw-fullscreen-photo-modal').remove()">إغلاق &#10005;</button>
      </div>
      <img src="${esc(imgSrc)}" alt="">
      ${noteText ? `<div style="margin-top:12px;max-width:520px;width:100%;background:rgba(255,255,255,0.95);color:#0F294A;padding:10px 14px;border-radius:12px;font-size:13.2px;font-weight:700;text-align:right;">&#128221; ${esc(noteText)}</div>` : ""}
    `;
    document.body.appendChild(wrap);
  };

  window.jwOpenSinglePhotoViewer = function (boxEl, slot, idx) {
    const img = boxEl && boxEl.querySelector("img");
    if (!img || !img.src) return;
    const list = (wiz.photoLists && wiz.photoLists[slot]) || [];
    const item = list[idx] || {};
    const ttl = (slot === "exterior" ? "صورة اللوحة من الخارج #" : "صورة اللوحة من الداخل #") + (idx + 1);
    window.jwOpenFullscreenImgSrc(img.src, item.note || "", ttl);
  };

  window.jwHandlePanelPhoto = async function (slot, inputEl) {
    const files = Array.from((inputEl && inputEl.files) || []);
    if (!files.length) return;
    if (!wiz.photoLists[slot]) wiz.photoLists[slot] = [];
    for (const f of files) {
      const prep = await readAndCompressImage(f);
      wiz.photoLists[slot].push({
        blob: prep.blob,
        dataUrl: prep.dataUrl,
        previewUrl: prep.dataUrl,
        inline_src: "",
        media_id: "",
        note: ""
      });
    }
    syncLegacyPrimarySlot(slot);
    renderSlotPhotoList(slot);
  };

  async function uploadAllSlotPhotos(slot) {
    const rawList = (wiz.photoLists && wiz.photoLists[slot]) || [];
    const defaultLabel = slot === "exterior" ? "صورة اللوحة من الخارج" : "صورة اللوحة من الداخل";
    const cleanList = [];
    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      const noteClean = String(item.note || "").trim();
      const up = await uploadPreparedPhoto(item, noteClean || `${defaultLabel} (${i + 1})`);
      item.media_id = up.media_id || "";
      item.inline_src = up.inline_src || "";
      item.blob = null;
      if (item.media_id || item.inline_src) {
        cleanList.push({
          media_id: item.media_id,
          inline_src: item.inline_src,
          note: noteClean,
          description: noteClean
        });
      }
    }
    wiz.photoLists[slot] = cleanList.map((c) => ({
      blob: null,
      dataUrl: "",
      previewUrl: c.inline_src || "",
      inline_src: c.inline_src || "",
      media_id: c.media_id || "",
      note: c.note || ""
    }));
    syncLegacyPrimarySlot(slot);
    return cleanList;
  }

  function goToScreen(n) {
    wiz.screen = n;
    showErr("");
    [1, 2, 3, 4, 5, 6].forEach((idx) => {
      const el = document.getElementById("jw-screen-" + idx);
      if (el) el.classList.toggle("hidden", idx !== n);
    });

    const titleEl = document.getElementById("jw-topbar-title");
    const stepEl = document.getElementById("jw-step-indicator");
    const footer = document.getElementById("jw-footer-bar");

    if (n === 1) {
      titleEl.textContent = wiz.editCode ? "تعديل بيانات اللوحة" : "إنشاء لوحة جديدة";
      stepEl.textContent = "1 / 3";
      footer.innerHTML = `<button type="button" class="jw-btn jw-btn-primary" onclick="jwNextFromStep1()">التالي</button>`;
    } else if (n === 2) {
      titleEl.textContent = "إضافة صور اللوحة";
      stepEl.textContent = "2 / 3";
      footer.innerHTML = `
        <button type="button" class="jw-btn jw-btn-primary" onclick="jwNextFromStep2()">التالي</button>
        <button type="button" class="jw-btn jw-btn-secondary" onclick="jwGoScreen(1)">السابق</button>
      `;
    } else if (n === 3) {
      titleEl.textContent = "إنشاء مسار التغذية بالصور";
      stepEl.textContent = "3 / 3";
      renderPathsList();
      footer.innerHTML = `
        <button type="button" class="jw-btn jw-btn-primary" id="jw-btn-final-save" onclick="jwSubmitWizard()">${wiz.saving ? "جاري الحفظ..." : "حفظ اللوحة"}</button>
        <button type="button" class="jw-btn jw-btn-secondary" onclick="jwGoScreen(2)">السابق</button>
      `;
    } else if (n === 4) {
      const pNum = wiz.activePathIdx + 1;
      titleEl.textContent = "تفاصيل مسار التغذية - المسار رقم " + pNum;
      stepEl.textContent = "مسار " + pNum;
      renderActivePathSteps();
      footer.innerHTML = `
        <button type="button" class="jw-btn jw-btn-primary" onclick="jwOpenAddStep()">+ إضافة خطوة جديدة</button>
        <button type="button" class="jw-btn jw-btn-secondary" onclick="jwGoScreen(3)">تم</button>
      `;
    } else if (n === 5) {
      titleEl.textContent = wiz.editingStepIdx >= 0 ? "تعديل خطوة في المسار" : "إضافة خطوة جديدة لمسار التغذية";
      stepEl.textContent = "خطوة";
      footer.innerHTML = `<button type="button" class="jw-btn jw-btn-primary" onclick="jwSaveStep()">حفظ</button>`;
    } else if (n === 6) {
      titleEl.textContent = "بطاقة رمز الـ QR للوحة";
      stepEl.textContent = "QR";
      footer.innerHTML = `<button type="button" class="jw-btn jw-btn-primary" onclick="jwCloseQrAndFinish()">تم — العودة للوحات</button>`;
    }

    const sb = document.getElementById("jw-scroll-body");
    if (sb) sb.scrollTop = 0;
  }

  window.jwGoScreen = goToScreen;

  window.jwHandleTopBack = function () {
    if (wiz.screen === 6) return window.jwCloseQrAndFinish();
    if (wiz.screen === 5) return goToScreen(4);
    if (wiz.screen === 4) return goToScreen(3);
    if (wiz.screen === 3) return goToScreen(2);
    if (wiz.screen === 2) return goToScreen(1);
    const b = bridge();
    if (b && b.closeModal) b.closeModal("modal-add-panel");
    else document.getElementById("modal-add-panel").classList.add("hidden");
  };

  window.jwNextFromStep1 = function () {
    const name = document.getElementById("jw-name").value.trim();
    const code = document.getElementById("jw-code").value.trim();
    const hall = getSelectOrCustom("hall");
    ensureTransformerSelectField(document.getElementById("jw-tr-num") && document.getElementById("jw-tr-num").value);
    const trPicked = parseValidTrNum(document.getElementById("jw-tr-num") && document.getElementById("jw-tr-num").value);
    if (!name) return showErr("يرجى إدخال اسم اللوحة.");
    if (!code) return showErr("يرجى إدخال كود اللوحة (مثال: DB-001).");
    if (!trPicked) return showErr("يرجى اختيار غرفة المحول (من TR 1 إلى TR 6).");
    if (!hall) return showErr("يرجى اختيار أو كتابة الموقع.");
    goToScreen(2);
  };

  window.jwNextFromStep2 = function () {
    syncLegacyPrimarySlot("exterior");
    syncLegacyPrimarySlot("interior");
    goToScreen(3);
  };

  function summarizePath(path) {
    const steps = path.steps || [];
    if (!steps.length) return "لم تتم إضافة خطوات بعد (0 خطوات)";
    const first = steps[0].title || steps[0].code || "المصدر";
    const last = steps[steps.length - 1].title || steps[steps.length - 1].code || "اللوحة";
    const photoTotal = steps.reduce((acc, st) => acc + normalizeStepPhotos(Object.assign({}, st)).length, 0);
    const photoSuffix = photoTotal ? ` • ${formatArabicPhotoCount(photoTotal)}` : "";
    if (steps.length === 1) return `${first} (خطوة واحدة${photoSuffix})`;
    return `من ${first} إلى ${last} (${steps.length} خطوات${photoSuffix})`;
  }

  function renderPathsList() {
    const box = document.getElementById("jw-paths-container");
    if (!box) return;
    if (!wiz.paths.length) {
      box.innerHTML = `<div class="jw-card" style="text-align:center; color:#64748B; font-size:13px; padding:22px 14px;">
        لا توجد مسارات تغذية مضافة حتى الآن.<br>اضغط <strong>+ إضافة مسار جديد</strong> لإضافة المسار بالصور والملاحظات، أو اضغط <strong>حفظ اللوحة</strong> مباشرة.
      </div>`;
      return;
    }
    box.innerHTML = wiz.paths.map((p, idx) => {
      const isMain = p.role !== "backup";
      const badgeCls = isMain ? "jw-badge jw-badge-main" : "jw-badge jw-badge-backup";
      const badgeTxt = isMain ? "المسار الرئيسي" : "مسار احتياطي";
      return `<div class="jw-path-card jw-card" style="margin-bottom:12px;">
        <div class="jw-path-top" style="gap:8px;">
          <span class="jw-path-name" onclick="jwEditPath(${idx})" style="cursor:pointer;">المسار رقم ${idx + 1}</span>
          <span class="${badgeCls}">${badgeTxt}</span>
        </div>
        <div class="jw-path-summary" onclick="jwEditPath(${idx})" style="cursor:pointer;font-weight:600;color:#334155;">${esc(summarizePath(p))}</div>
        <div class="jw-field" style="margin:8px 0 10px;">
          <label class="jw-label" style="font-size:12px;margin-bottom:4px;">ملاحظة على المسار (اختياري)</label>
          <input
            type="text"
            class="jw-inp"
            value="${esc(p.note || "")}"
            placeholder="اكتب ملاحظة خاصة بهذا المسار..."
            oninput="jwUpdatePathNoteByIdx(${idx}, this.value)"
          >
        </div>
        <div class="jw-path-actions">
          <button type="button" class="jw-step-edit-pill" onclick="jwEditPath(${idx})">&#9998; تفاصيل وصور الخطوات (${(p.steps || []).length})</button>
          <div class="jw-icon-btns">
            <button type="button" class="jw-icon-btn edit" onclick="jwEditPath(${idx})" title="تعديل المسار">&#9998;</button>
            <button type="button" class="jw-icon-btn del" onclick="jwDeletePath(${idx})" title="حذف المسار">&#128465;</button>
          </div>
        </div>
      </div>`;
    }).join("");
  }

  window.__JADE_WIZ_BRIDGE__ = { getWiz: function () { return wiz; }, goToScreen: function (s) { return goToScreen(s); }, renderPathsList: function () { return renderPathsList(); }, renderActivePathSteps: function () { return renderActivePathSteps(); } };
  window.jwCreateNewPath = function () {
    const role = wiz.paths.length === 0 ? "main" : "backup";
    wiz.paths.push({
      name: "المسار رقم " + (wiz.paths.length + 1),
      role: role,
      note: "",
      steps: []
    });
    wiz.activePathIdx = wiz.paths.length - 1;
    goToScreen(4);
  };

  window.jwEditPath = function (idx) {
    wiz.activePathIdx = idx;
    goToScreen(4);
  };

  window.jwDeletePath = function (idx) {
    wiz.paths.splice(idx, 1);
    wiz.paths.forEach((p, i) => { if (!p.tree_link) p.name = "المسار رقم " + (i + 1); });
    renderPathsList();
  };

  window.jwMovePath = function (fromIdx, toIdx) {
    if (!Array.isArray(wiz.paths)) return;
    if (fromIdx < 0 || fromIdx >= wiz.paths.length || toIdx < 0 || toIdx >= wiz.paths.length || fromIdx === toIdx) return;
    const moved = wiz.paths.splice(fromIdx, 1)[0];
    wiz.paths.splice(toIdx, 0, moved);
    wiz.paths.forEach((p, i) => { if (!p.tree_link) p.name = "المسار رقم " + (i + 1); });
    if (wiz.activePathIdx === fromIdx) wiz.activePathIdx = toIdx;
    renderPathsList();
    setTimeout(() => {
      const slots = document.querySelectorAll(".jw-path-slot");
      if (slots[toIdx]) slots[toIdx].classList.add("jw-just-moved");
    }, 30);
  };

  window.jwUpdateActivePathRole = function (roleVal) {
    const p = wiz.paths[wiz.activePathIdx];
    if (p) p.role = roleVal;
  };

  window.jwUpdateActivePathNote = function (val) {
    const p = wiz.paths[wiz.activePathIdx];
    if (p) p.note = String(val == null ? "" : val);
  };

  window.jwUpdatePathNoteByIdx = function (idx, val) {
    const p = wiz.paths && wiz.paths[idx];
    if (p) p.note = String(val == null ? "" : val);
  };

  function buildTargetPanelStepObjectV68() {
    const st = appState();
    const actP = (st && st.activePanel) || null;
    const codeEl = document.getElementById("jw-code");
    const nameEl = document.getElementById("jw-name");
    const code = ((codeEl && codeEl.value) || (actP && actP.panel_code) || "").trim();
    const name = ((nameEl && nameEl.value) || (actP && actP.name) || "").trim();
    const hallVal = (getSelectOrCustom("hall") || (actP && actP.hall) || "").trim();
    const extCopies = ((wiz.photoLists && wiz.photoLists.exterior) || []).map((ph) => ({
      blob: ph.blob || null,
      dataUrl: ph.dataUrl || "",
      inline_src: ph.inline_src || "",
      previewUrl: ph.previewUrl || ph.inline_src || "",
      media_id: ph.media_id || "",
      note: ph.note || ""
    }));
    const newStep = {
      element_type: "panel",
      title: name || code || "اللوحة المستهدفة",
      code: code,
      description: hallVal,
      photos: extCopies
    };
    syncPrimaryFromPhotos(newStep);
    return newStep;
  }

  function flashInsertedTargetStepV68(stepIdx) {
    setTimeout(() => {
      const slots = document.querySelectorAll("#jw-steps-timeline .jw-step-slot");
      const el = slots[stepIdx];
      if (el) {
        el.classList.add("jw-just-moved");
        if (typeof el.scrollIntoView === "function") {
          try { el.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) {}
        }
      }
    }, 35);
  }

  window.jwPrependTargetPanelStep = function () {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.canPanel === "function" && !window.JADE_RBAC.canPanel()) return;
    const p = wiz.paths[wiz.activePathIdx];
    if (!p) return;
    if (!Array.isArray(p.steps)) p.steps = [];
    const newStep = buildTargetPanelStepObjectV68();
    p.steps.unshift(newStep);
    renderActivePathSteps();
    flashInsertedTargetStepV68(0);
    if (typeof window.showToast === "function") {
      window.showToast("✓ تم إدراج اللوحة المستهدفة كأول خطوة في المسار");
    }
  };

  window.jwAppendTargetPanelStep = function () {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.canPanel === "function" && !window.JADE_RBAC.canPanel()) return;
    const p = wiz.paths[wiz.activePathIdx];
    if (!p) return;
    if (!Array.isArray(p.steps)) p.steps = [];
    const newStep = buildTargetPanelStepObjectV68();
    p.steps.push(newStep);
    renderActivePathSteps();
    flashInsertedTargetStepV68(p.steps.length - 1);
    if (typeof window.showToast === "function") {
      window.showToast("✓ تم إدراج اللوحة المستهدفة كآخر خطوة في المسار");
    }
  };

  function normalizeStepPhotos(s) {
    if (!s || typeof s !== "object") return [];
    let arr = [];
    if (Array.isArray(s.photos) && s.photos.length) {
      arr = s.photos
        .filter((ph) => ph && (ph.media_id || ph.photo_id || ph.inline_src || ph.previewUrl || ph.dataUrl || ph.blob))
        .map((ph) => ({
          blob: ph.blob || null,
          dataUrl: ph.dataUrl || "",
          inline_src: ph.inline_src || "",
          previewUrl: ph.previewUrl || ph.dataUrl || ph.inline_src || "",
          media_id: ph.media_id || ph.photo_id || "",
          note: String(ph.note != null ? ph.note : (ph.description || ph.caption || ""))
        }));
    }
    const legMid = s.media_id || s.photo_id || "";
    const legSrc = s.previewUrl || s.dataUrl || s.inline_src || "";
    if (!arr.length && (legMid || legSrc || s.blob)) {
      arr.push({
        blob: s.blob || null,
        dataUrl: s.dataUrl || "",
        inline_src: s.inline_src || "",
        previewUrl: legSrc,
        media_id: legMid,
        note: String(s.photo_note || "")
      });
    }
    s.photos = arr;
    const p0 = arr[0] || {};
    s.media_id = p0.media_id || "";
    s.inline_src = p0.inline_src || "";
    s.previewUrl = p0.previewUrl || p0.inline_src || "";
    s.dataUrl = p0.dataUrl || "";
    s.blob = p0.blob || null;
    return arr;
  }

  function syncPrimaryFromPhotos(obj) {
    const arr = Array.isArray(obj.photos) ? obj.photos : [];
    const p0 = arr[0] || {};
    obj.media_id = p0.media_id || "";
    obj.inline_src = p0.inline_src || "";
    obj.previewUrl = p0.previewUrl || p0.dataUrl || p0.inline_src || "";
    obj.dataUrl = p0.dataUrl || "";
    obj.blob = p0.blob || null;
  }

  let _mpPickerCtx = { mode: "timeline", stepIdx: -1, slotIdx: -1 };
  function ensureMultiPhotoFileInput() {
    let inp = document.getElementById("jw-multi-photo-file-inp");
    if (!inp) {
      inp = document.createElement("input");
      inp.type = "file";
      inp.id = "jw-multi-photo-file-inp";
      inp.accept = "image/*";
      inp.multiple = true;
      inp.style.display = "none";
      inp.addEventListener("change", async function () {
        const files = Array.from(inp.files || []);
        inp.value = "";
        if (!files.length) return;
        try {
          const preppedList = [];
          for (const f of files) {
            const prep = await readAndCompressImage(f);
            preppedList.push({
              blob: prep.blob,
              dataUrl: prep.dataUrl,
              previewUrl: prep.dataUrl,
              inline_src: "",
              media_id: "",
              note: ""
            });
          }
          if (_mpPickerCtx.mode === "form") {
            if (!Array.isArray(wiz.stepDraft.photos)) normalizeStepPhotos(wiz.stepDraft);
            if (_mpPickerCtx.slotIdx >= 0 && _mpPickerCtx.slotIdx < wiz.stepDraft.photos.length && preppedList.length >= 1) {
              const oldNote = wiz.stepDraft.photos[_mpPickerCtx.slotIdx].note || "";
              preppedList[0].note = oldNote;
              wiz.stepDraft.photos[_mpPickerCtx.slotIdx] = preppedList[0];
              if (preppedList.length > 1) {
                wiz.stepDraft.photos.push(...preppedList.slice(1));
              }
            } else {
              wiz.stepDraft.photos.push(...preppedList);
            }
            syncPrimaryFromPhotos(wiz.stepDraft);
            renderStepFormPreview();
          } else {
            const p = wiz.paths[wiz.activePathIdx];
            const st = p && p.steps && p.steps[_mpPickerCtx.stepIdx];
            if (!st) return;
            normalizeStepPhotos(st);
            if (_mpPickerCtx.slotIdx >= 0 && _mpPickerCtx.slotIdx < st.photos.length && preppedList.length >= 1) {
              const oldNote = st.photos[_mpPickerCtx.slotIdx].note || "";
              preppedList[0].note = oldNote;
              st.photos[_mpPickerCtx.slotIdx] = preppedList[0];
              if (preppedList.length > 1) {
                st.photos.push(...preppedList.slice(1));
              }
            } else {
              st.photos.push(...preppedList);
            }
            syncPrimaryFromPhotos(st);
            renderActivePathSteps();
          }
        } catch (err) {
          showErr("تعذر قراءة الصور المختارة");
        }
      });
      document.body.appendChild(inp);
    }
    return inp;
  }

  window.jwPickStepPhoto = function (stepIdx, slotIdx) {
    _mpPickerCtx = { mode: "timeline", stepIdx: stepIdx, slotIdx: typeof slotIdx === "number" ? slotIdx : -1 };
    const inp = ensureMultiPhotoFileInput();
    inp.multiple = (_mpPickerCtx.slotIdx < 0);
    inp.click();
  };

  window.jwRemoveStepPhoto = function (stepIdx, slotIdx) {
    const p = wiz.paths[wiz.activePathIdx];
    const st = p && p.steps && p.steps[stepIdx];
    if (!st) return;
    normalizeStepPhotos(st);
    if (slotIdx >= 0 && slotIdx < st.photos.length) {
      st.photos.splice(slotIdx, 1);
      syncPrimaryFromPhotos(st);
      renderActivePathSteps();
    }
  };

  window.jwUpdateStepPhotoNote = function (stepIdx, slotIdx, val) {
    const p = wiz.paths[wiz.activePathIdx];
    const st = p && p.steps && p.steps[stepIdx];
    if (!st) return;
    if (!Array.isArray(st.photos)) normalizeStepPhotos(st);
    if (st.photos[slotIdx]) {
      st.photos[slotIdx].note = String(val == null ? "" : val);
    }
  };

  window.jwPickDraftPhoto = function (slotIdx) {
    _mpPickerCtx = { mode: "form", stepIdx: -1, slotIdx: typeof slotIdx === "number" ? slotIdx : -1 };
    const inp = ensureMultiPhotoFileInput();
    inp.multiple = (_mpPickerCtx.slotIdx < 0);
    inp.click();
  };

  window.jwRemoveDraftPhoto = function (slotIdx) {
    if (!Array.isArray(wiz.stepDraft.photos)) normalizeStepPhotos(wiz.stepDraft);
    if (slotIdx >= 0 && slotIdx < wiz.stepDraft.photos.length) {
      wiz.stepDraft.photos.splice(slotIdx, 1);
      syncPrimaryFromPhotos(wiz.stepDraft);
      renderStepFormPreview();
    }
  };

  window.jwUpdateDraftPhotoNote = function (slotIdx, val) {
    if (!Array.isArray(wiz.stepDraft.photos)) normalizeStepPhotos(wiz.stepDraft);
    if (wiz.stepDraft.photos[slotIdx]) {
      wiz.stepDraft.photos[slotIdx].note = String(val == null ? "" : val);
    }
  };

  function buildStackedStepPhotosHtml(photosArr, mode, stepIdx) {
    const isTimeline = mode === "timeline";
    const addCall = isTimeline ? `jwPickStepPhoto(${stepIdx}, -1)` : `jwPickDraftPhoto(-1)`;
    const addLabel = photosArr.length
      ? "&#128247; + إضافة صورة أخرى لهذه الخطوة"
      : "&#128247; + إضافة صورة لهذه الخطوة";

    if (!photosArr.length) {
      return `
        <div class="jw-slot-empty" style="padding:14px 12px;margin-bottom:10px;">
          لم تتم إضافة صور لهذه الخطوة بعد.<br>اضغط الزر بالأسفل لإضافة صورة أو أكثر مع كتابة ملاحظة تحت كل صورة.
        </div>
        <button type="button" class="jw-slot-add-btn" onclick="${addCall}">${addLabel}</button>
      `;
    }

    const cards = photosArr.map((ph, pi) => {
      let imgTag = "";
      const noteText = String(ph.note || "");
      if (ph.previewUrl || ph.dataUrl || ph.inline_src) {
        imgTag = `<img src="${esc(ph.previewUrl || ph.dataUrl || ph.inline_src)}" data-note="${esc(noteText)}" alt="صورة ${pi + 1}">`;
      } else if (ph.media_id) {
        imgTag = `<img data-media-id="${esc(ph.media_id)}" data-note="${esc(noteText)}" alt="صورة ${pi + 1}">`;
      }
      const repCall = isTimeline ? `jwPickStepPhoto(${stepIdx}, ${pi})` : `jwPickDraftPhoto(${pi})`;
      const delCall = isTimeline ? `jwRemoveStepPhoto(${stepIdx}, ${pi})` : `jwRemoveDraftPhoto(${pi})`;
      const noteCall = isTimeline
        ? `jwUpdateStepPhotoNote(${stepIdx}, ${pi}, this.value)`
        : `jwUpdateDraftPhotoNote(${pi}, this.value)`;

      return `
        <div class="jw-slot-photo-item">
          <div class="jw-slot-item-top">
            <span class="jw-slot-item-badge">صورة الخطوة #${pi + 1}</span>
            <div class="jw-slot-item-actions">
              <button type="button" class="jw-mini-photo-btn" onclick="event.stopPropagation(); ${repCall}">&#128247; تغيير الصورة</button>
              <button type="button" class="jw-icon-btn del" style="width:30px;height:30px;font-size:13px;" onclick="event.stopPropagation(); ${delCall}" title="حذف الصورة">&#128465;</button>
            </div>
          </div>
          <div class="jw-slot-img-box" style="height:178px;" onclick="var im=this.querySelector('img');if(im&&im.src)jwOpenFullscreenImgSrc(im.src, this.parentElement.querySelector('input')?this.parentElement.querySelector('input').value:'', 'صورة الخطوة #${pi + 1}')">
            ${imgTag}
          </div>
          <div class="jw-field" style="margin-bottom:0;">
            <label class="jw-label" style="margin-bottom:4px;">ملاحظة تحت الصورة</label>
            <input
              type="text"
              class="jw-inp"
              value="${esc(noteText)}"
              placeholder="اكتب ملاحظة توضيحية تحت هذه الصورة..."
              oninput="${noteCall}"
            >
          </div>
        </div>
      `;
    }).join("");

    return `
      <div class="jw-slot-photo-list">${cards}</div>
      <button type="button" class="jw-slot-add-btn" onclick="${addCall}">${addLabel}</button>
    `;
  }

  function renderActivePathSteps() {
    const p = wiz.paths[wiz.activePathIdx];
    const box = document.getElementById("jw-steps-timeline");
    const roleSel = document.getElementById("jw-path-role-sel");
    const noteInp = document.getElementById("jw-path-note-inp");
    if (!p || !box) return;
    if (roleSel) roleSel.value = p.role === "backup" ? "backup" : "main";
    if (noteInp) noteInp.value = p.note || "";

    const steps = p.steps || [];
    if (!steps.length) {
      box.innerHTML = `<div class="jw-card" style="text-align:center; color:#64748B; font-size:13.2px; padding:26px 14px;">
        المسار فارغ حالياً.<br>اضغط <strong>+ إضافة خطوة جديدة</strong> بالأسفل لإضافة عناصر المسار (محول / غرفة محول / قاطع / لوحة / كابل) بالصور والملاحظات.
      </div>`;
      return;
    }

    const targetCode = document.getElementById("jw-code").value.trim().toUpperCase();
    box.innerHTML = steps.map((s, idx) => {
      const photosArr = normalizeStepPhotos(s);
      const meta = TYPE_META[s.element_type] || TYPE_META.other;
      const isTarget = targetCode && s.code && s.code.trim().toUpperCase() === targetCode;
      const heading = isTarget ? "اللوحة المستهدفة" : meta.heading;
      const badgeCls = isTarget ? "jw-badge jw-badge-green" : "jw-badge jw-badge-main";
      const badgeTxt = isTarget ? "اللوحة" : meta.badge;
      const arrow = idx < steps.length - 1 ? `<div class="jw-arrow-down">&#8595;</div>` : "";
      const stackedPhotosHtml = buildStackedStepPhotosHtml(photosArr, "timeline", idx);

      return `<div class="jw-step-slot" data-step-idx="${idx}">
        <div class="jw-timeline-step" style="padding:14px;">
          <div class="jw-step-hdr" style="margin-bottom:10px;">
            <div class="jw-step-num-wrap">
              <span class="jw-step-num">${idx + 1}</span>
              <span class="jw-step-heading">الخطوة ${idx + 1}: ${esc(heading)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <span class="jw-drag-handle" title="اسحب بإصبعك لتغيير الترتيب">&#8942;&#8942; اسحب</span>
              <span class="${badgeCls}">${esc(badgeTxt)}</span>
            </div>
          </div>

          <div class="jw-step-specs-box">
            <div class="jw-kv-row"><span class="jw-kv-k">المسمى</span><span class="jw-kv-v">${esc(s.title)}</span></div>
            ${s.code ? `<div class="jw-kv-row"><span class="jw-kv-k">${esc(meta.codeLbl)}</span><span class="jw-kv-v">${esc(s.code)}</span></div>` : ""}
            ${s.description ? `<div class="jw-kv-row"><span class="jw-kv-k">الوصف</span><span class="jw-kv-v">${esc(s.description)}</span></div>` : ""}
          </div>

          <div class="jw-step-toolbar-row">
            <button type="button" class="jw-step-edit-pill" onclick="jwOpenEditStep(${idx})">&#9998; تعديل البيانات</button>
            <div class="jw-step-order-group">
              <button type="button" class="jw-move-quick-btn" onclick="jwMoveStep(${idx},${idx - 1})" ${idx === 0 ? "disabled" : ""} title="نقل لأعلى">&#9650;</button>
              <button type="button" class="jw-move-quick-btn" onclick="jwMoveStep(${idx},${idx + 1})" ${idx === steps.length - 1 ? "disabled" : ""} title="نقل لأسفل">&#9660;</button>
              <button type="button" class="jw-icon-btn del" style="width:30px;height:30px;font-size:13px;" onclick="jwDeleteStep(${idx})" title="حذف الخطوة">&#128465;</button>
            </div>
          </div>

          <div>
            <div class="jw-slot-hdr-row" style="margin-bottom:9px;">
              <span style="font-size:13px;font-weight:800;color:#0F294A;">&#128248; صور الخطوة والملاحظات</span>
              <span class="jw-slot-count-pill">${formatArabicPhotoCount(photosArr.length)}</span>
            </div>
            ${stackedPhotosHtml}
          </div>
        </div>${arrow}
      </div>`;
    }).join("");
    hydrateAuthImages(box);
  }

  window.jwQuickStepPhoto = function (stepIdx) {
    window.jwPickStepPhoto(stepIdx, -1);
  };

  window.jwHandleQuickStepPhoto = async function (inp) {
    const files = Array.from((inp && inp.files) || []);
    const p = wiz.paths[wiz.activePathIdx];
    if (!files.length || !p || !p.steps[wiz.quickPhotoStepIdx]) return;
    try {
      const st = p.steps[wiz.quickPhotoStepIdx];
      normalizeStepPhotos(st);
      for (const f of files) {
        const prep = await readAndCompressImage(f);
        st.photos.push({ blob: prep.blob, dataUrl: prep.dataUrl, previewUrl: prep.dataUrl, inline_src: "", media_id: "", note: "" });
      }
      syncPrimaryFromPhotos(st);
      renderActivePathSteps();
    } catch (e) {
      showErr("تعذر قراءة الصورة");
    }
  };

  window.jwSelectStepType = function (t) {
    wiz.stepDraft.element_type = t;
    document.querySelectorAll("#jw-type-grid .jw-type-tile").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-type") === t);
    });
    const meta = TYPE_META[t] || TYPE_META.other;
    const lbl = document.getElementById("jw-step-code-lbl");
    if (lbl) lbl.textContent = meta.codeLbl;
  };

  function renderStepFormPreview() {
    const prev = document.getElementById("jw-step-form-prev");
    if (!prev) return;
    // Strip any legacy 76x60 inline styles or jw-step-thumb class if still present in DOM
    prev.classList.remove("jw-step-thumb");
    prev.classList.add("jw-pro-photos-host");
    prev.style.width = "100%";
    prev.style.height = "auto";
    if (prev.parentElement && prev.parentElement.style && prev.parentElement.style.display === "flex") {
      prev.parentElement.style.display = "block";
      const oldLbl = prev.parentElement.querySelector('label[for="jw-step-form-file"]');
      if (oldLbl) oldLbl.style.display = "none";
    }
    const photosArr = normalizeStepPhotos(wiz.stepDraft);
    const cntEl = document.getElementById("jw-step-form-photo-count");
    if (cntEl) cntEl.textContent = formatArabicPhotoCount(photosArr.length);
    prev.onclick = null;
    prev.innerHTML = buildStackedStepPhotosHtml(photosArr, "form", -1);
    hydrateAuthImages(prev);
  }

  window.jwOpenAddStep = function () {
    wiz.editingStepIdx = -1;
    const p = wiz.paths[wiz.activePathIdx];
    const defaultType = (p && p.steps.length === 0) ? "transformer" : "breaker";
    wiz.stepDraft = { element_type: defaultType, title: "", code: "", description: "", file: null, previewUrl: "", media_id: "", photos: [] };
    document.getElementById("jw-step-title").value = "";
    document.getElementById("jw-step-code").value = "";
    document.getElementById("jw-step-desc").value = "";
    window.jwSelectStepType(defaultType);
    renderStepFormPreview();
    goToScreen(5);
  };

  window.jwOpenEditStep = function (stepIdx) {
    const p = wiz.paths[wiz.activePathIdx];
    if (!p || !p.steps[stepIdx]) return;
    wiz.editingStepIdx = stepIdx;
    const s = p.steps[stepIdx];
    const clonedPhotos = normalizeStepPhotos(s).map((ph) => Object.assign({}, ph));
    wiz.stepDraft = {
      element_type: s.element_type || "other",
      title: s.title || "",
      code: s.code || "",
      description: s.description || "",
      blob: s.blob || null,
      dataUrl: s.dataUrl || "",
      inline_src: s.inline_src || "",
      previewUrl: s.previewUrl || s.inline_src || "",
      media_id: s.media_id || "",
      photos: clonedPhotos
    };
    document.getElementById("jw-step-title").value = wiz.stepDraft.title;
    document.getElementById("jw-step-code").value = wiz.stepDraft.code;
    document.getElementById("jw-step-desc").value = wiz.stepDraft.description;
    window.jwSelectStepType(wiz.stepDraft.element_type);
    renderStepFormPreview();
    goToScreen(5);
  };

  window.jwDeleteStep = function (stepIdx) {
    const p = wiz.paths[wiz.activePathIdx];
    if (!p) return;
    p.steps.splice(stepIdx, 1);
    renderActivePathSteps();
  };

  window.jwMoveStep = function (fromIdx, toIdx) {
    const p = wiz.paths[wiz.activePathIdx];
    if (!p || !Array.isArray(p.steps)) return;
    if (fromIdx < 0 || fromIdx >= p.steps.length || toIdx < 0 || toIdx >= p.steps.length || fromIdx === toIdx) return;
    const moved = p.steps.splice(fromIdx, 1)[0];
    p.steps.splice(toIdx, 0, moved);
    renderActivePathSteps();
    setTimeout(() => {
      const box = document.getElementById("jw-steps-timeline");
      if (box) {
        const slots = box.querySelectorAll(".jw-step-slot");
        if (slots[toIdx]) slots[toIdx].classList.add("jw-just-moved");
      }
    }, 30);
  };

  window.jwHandleStepFormPhoto = async function (inp) {
    const files = Array.from((inp && inp.files) || []);
    if (!files.length) return;
    try {
      normalizeStepPhotos(wiz.stepDraft);
      for (const f of files) {
        const prep = await readAndCompressImage(f);
        wiz.stepDraft.photos.push({ blob: prep.blob, dataUrl: prep.dataUrl, previewUrl: prep.dataUrl, inline_src: "", media_id: "", note: "" });
      }
      syncPrimaryFromPhotos(wiz.stepDraft);
      renderStepFormPreview();
    } catch (e) {
      showErr("تعذر قراءة الصورة");
    }
  };

  window.jwSaveStep = function () {
    const title = document.getElementById("jw-step-title").value.trim();
    if (!title) return showErr("يرجى إدخال المسمى للخطوة.");
    const p = wiz.paths[wiz.activePathIdx];
    if (!p) return goToScreen(3);

    const savedPhotos = normalizeStepPhotos(wiz.stepDraft).map((ph) => Object.assign({}, ph));
    const saved = {
      element_type: wiz.stepDraft.element_type,
      title: title,
      code: document.getElementById("jw-step-code").value.trim(),
      description: document.getElementById("jw-step-desc").value.trim(),
      photos: savedPhotos
    };
    syncPrimaryFromPhotos(saved);

    if (wiz.editingStepIdx >= 0) {
      p.steps[wiz.editingStepIdx] = saved;
    } else {
      p.steps.push(saved);
    }
    goToScreen(4);
  };
  function extractMediaId(res) {
    if (!res || !res.ok || !res.data) return "";
    return res.data.id || res.data.media_id || (res.data.media && res.data.media.id) || (res.data.asset && res.data.asset.id) || "";
  }

  async function uploadPreparedPhoto(photoObj, caption) {
    if (!photoObj) return { media_id: "", inline_src: (photoObj && photoObj.dataUrl) ? photoObj.dataUrl : "" };
    if (!photoObj.blob && !photoObj.dataUrl) {
      return { media_id: photoObj.media_id || "", inline_src: photoObj.inline_src || "" };
    }
    // Strategy 1: Multipart FormData using server's native default category/entity_type
    if (photoObj.blob) {
      try {
        const fd = new FormData();
        const isWebp = (photoObj.blob.type || photoObj.mimeType || "").includes("webp");
        fd.append("file", photoObj.blob, isWebp ? "panel_photo.webp" : "panel_photo.jpg");
        if (caption) fd.append("caption", caption);
        const r1 = await apiCall("/api/media/upload", { method: "POST", body: fd });
        const id1 = extractMediaId(r1);
        if (id1) return { media_id: id1, inline_src: "" };
      } catch (_) {}
    }
    // Strategy 2: JSON base64 upload endpoint branch in upload_media()
    if (photoObj.dataUrl) {
      try {
        const r2 = await apiCall("/api/media/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_base64: photoObj.dataUrl,
            filename: (photoObj.dataUrl || "").startsWith("data:image/webp") ? "panel_photo.webp" : "panel_photo.jpg",
            mime_type: (photoObj.dataUrl || "").startsWith("data:image/webp") ? "image/webp" : "image/jpeg",
            caption: caption || ""
          })
        });
        const id2 = extractMediaId(r2);
        if (id2) return { media_id: id2, inline_src: "" };
      } catch (_) {}
    }
    // Strategy 3: Guaranteed inline compressed JPEG fallback inside stage_photos JSON
    if (photoObj.dataUrl) {
      return { media_id: "", inline_src: photoObj.dataUrl };
    }
    return { media_id: photoObj.media_id || "", inline_src: photoObj.inline_src || "" };
  }

  function extractTrAndUpstream(panelCode) {
    const primary = wiz.paths.find((p) => p.role !== "backup") || wiz.paths[0];
    const trSelEl = document.getElementById("jw-tr-num");
    let trNum = parseValidTrNum(trSelEl && trSelEl.value);
    if (!trNum && wiz.existingPanel) {
      trNum = parseValidTrNum(wiz.existingPanel.transformer_number);
    }
    let fedCode = null;
    let brkInfo = null;

    if (primary && Array.isArray(primary.steps)) {
      for (const s of primary.steps) {
        if ((s.element_type === "transformer" || s.element_type === "tr_room") && !trNum) {
          const parsedStepTr = parseValidTrNum((s.code || "") + " " + (s.title || ""));
          if (parsedStepTr) trNum = parsedStepTr;
        }
        if (s.element_type === "breaker" && !brkInfo) {
          brkInfo = [s.title, s.code].filter(Boolean).join(" - ").slice(0, 120);
        }
        if (s.element_type === "panel" && s.code) {
          const candidate = s.code.trim();
          if (candidate.toUpperCase() !== panelCode.toUpperCase()) {
            const existingPanels = (appState().panels || []);
            const match = existingPanels.find((ep) => ep.panel_code === candidate);
            if (match && (trNum == null || match.transformer_number === trNum)) {
              fedCode = match.panel_code;
            }
          }
        }
      }
    }
    if (!trNum) {
      const allowed = getAllowedTrRoomsForWizard();
      trNum = allowed[0] || 1;
    }
    return { trNum, fedCode, brkInfo };
  }

  window.jwSubmitWizard = async function () {
    if (wiz.saving) return;
    showErr("");

    const name = document.getElementById("jw-name").value.trim();
    const code = (wiz.editCode || document.getElementById("jw-code").value).trim();
    const ptype = (window.jwGetPanelTypeV57 ? window.jwGetPanelTypeV57() : document.getElementById("jw-type").value);
    const hall = getSelectOrCustom("hall") || "مبنى الإنتاج";
    const floor = getSelectOrCustom("floor") || "الدور الأرضي";
    const dept = getSelectOrCustom("dept") || "عام";
    const volt = document.getElementById("jw-volt").value.trim() || "400 / 230 فولت";
    const amp = document.getElementById("jw-amp").value.trim();
    const mfg = document.getElementById("jw-mfg").value.trim();
    const model = document.getElementById("jw-model").value.trim();

    syncLegacyPrimarySlot("exterior");
    syncLegacyPrimarySlot("interior");

    if (!name || !code) {
      goToScreen(1);
      return showErr("يرجى استكمال اسم اللوحة وكود اللوحة.");
    }

    wiz.saving = true;
    const saveBtn = document.getElementById("jw-btn-final-save");
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "جاري الحفظ..."; }

    try {
      const cleanExteriorPhotos = await uploadAllSlotPhotos("exterior");
      const cleanInteriorPhotos = await uploadAllSlotPhotos("interior");

      const cleanPaths = [];
      const flatPhotoTable = [];

      for (let pi = 0; pi < wiz.paths.length; pi++) {
        const p = wiz.paths[pi];
        const cleanSteps = [];
        for (let si = 0; si < (p.steps || []).length; si++) {
          const s = p.steps[si];
          const rawPhotos = normalizeStepPhotos(s);
          const cleanPhotos = [];
          for (let phi = 0; phi < rawPhotos.length; phi++) {
            const ph = rawPhotos[phi];
            const phNote = String(ph.note || "").trim();
            const phUp = await uploadPreparedPhoto(ph, phNote || `${s.title} (${phi + 1})`);
            ph.media_id = phUp.media_id;
            ph.inline_src = phUp.inline_src;
            ph.blob = null;
            if (ph.media_id || ph.inline_src) {
              cleanPhotos.push({
                media_id: ph.media_id || "",
                inline_src: ph.inline_src || "",
                note: phNote,
                description: phNote
              });
            }
          }
          s.photos = cleanPhotos.map((cp) => Object.assign({}, cp));
          syncPrimaryFromPhotos(s);

          const meta = TYPE_META[s.element_type] || TYPE_META.other;
          const item = {
            step_order: si + 1,
            element_type: s.element_type,
            type_label: meta.badge,
            title: s.title,
            code: s.code || "",
            description: s.description || "",
            media_id: s.media_id || "",
            inline_src: s.inline_src || "",
            photos: cleanPhotos
          };
          cleanSteps.push(item);
          flatPhotoTable.push({
            path_index: pi + 1,
            path_role: p.role || "main",
            step_order: si + 1,
            element_type: s.element_type,
            label: `${p.name} - ${meta.badge}: ${s.title}`,
            title: s.title,
            code: s.code || "",
            description: s.description || "",
            photo_id: s.media_id || "",
            media_id: s.media_id || "",
            photos: cleanPhotos
          });
        }
        cleanPaths.push({
          name: "المسار رقم " + (pi + 1),
          role: p.role === "backup" ? "backup" : "main",
          role_label: p.role === "backup" ? "مسار احتياطي" : "المسار الرئيسي",
          note: String(p.note || "").trim(),
          steps: cleanSteps
        });
      }

      const primaryExt = cleanExteriorPhotos[0] || { media_id: "", inline_src: "", note: "", description: "" };
      const primaryInt = cleanInteriorPhotos[0] || { media_id: "", inline_src: "", note: "", description: "" };
      const stagePhotos = Object.assign({}, (wiz.existingPanel && wiz.existingPanel.stage_photos) || {}, {
        exterior_photos: cleanExteriorPhotos,
        interior_photos: cleanInteriorPhotos,
        exterior: primaryExt,
        interior: primaryInt,
        manufacturer: mfg,
        model: model,
        feeding_paths: cleanPaths
      });

      const { trNum, fedCode, brkInfo } = extractTrAndUpstream(code);
      const mfgSummary = [mfg, model].filter(Boolean).join(" - ");

      const payload = {
        panel_number: (wiz.existingPanel && wiz.existingPanel.panel_number) || code,
        panel_code: code,
        name: name,
        panel_type: ptype,
        department: dept,
        floor: floor,
        hall: hall,
        warehouse: (wiz.existingPanel && wiz.existingPanel.warehouse) || null,
        transformer_number: trNum,
        fed_from_panel_code: fedCode,
        feeder_breaker_info: brkInfo || (wiz.existingPanel && wiz.existingPanel.feeder_breaker_info) || null,
        rated_current_a: amp || null,
        voltage_rating: volt,
        main_breaker_rating: amp || (wiz.existingPanel && wiz.existingPanel.main_breaker_rating) || "قياسي",
        cable_and_description: mfgSummary || (wiz.existingPanel && wiz.existingPanel.cable_and_description) || null,
        stage_photos: stagePhotos,
        feeder_photo_table: flatPhotoTable
      };

      const url = wiz.editCode ? ("/api/panels/" + encodeURIComponent(wiz.editCode)) : "/api/panels";
      const method = wiz.editCode ? "PATCH" : "POST";
      const res = await apiCall(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errCode = (res.data && res.data.error) || ("HTTP " + res.status);
        const errMap = {
          duplicate_panel_code: "كود اللوحة موجود بالفعل، اختر كوداً مختلفاً.",
          missing_required_panel_fields: "يرجى استكمال الحقول الأساسية المطلوبة.",
          invalid_panel_type: "نوع اللوحة غير صالح.",
          transformer_number_required: "يرجى اختيار غرفة المحول (من TR 1 إلى TR 6) في البيانات الأساسية.",
          invalid_transformer_number: "رقم غرفة المحول غير صالح (اختر من TR 1 إلى TR 6).",
          outside_access_scope: "غرفة المحول المختارة خارج نطاق المحولات المسموح لحسابك.",
          permission_denied: "حسابك الحالي لا يملك صلاحية إنشاء أو تعديل بيانات اللوحة."
        };
        if (errCode === "transformer_number_required" || errCode === "invalid_transformer_number" || errCode === "outside_access_scope" || errCode === "duplicate_panel_code") {
          goToScreen(1);
        }
        throw new Error(errMap[errCode] || ("تعذر الحفظ: " + errCode));
      }

      const b = bridge();
      if (b && b.refreshOperationalData) await b.refreshOperationalData();
      enhanceDirectoryInPlace();

      const updatedObj = (res.data && (res.data.panel || (res.data.panel_code ? res.data : null))) || null;
      if (wiz.editCode) {
        const stNow = appState();
        const fresh = updatedObj || ((stNow.panels || []).find((x) => x.panel_code === code)) || stNow.activePanel;
        if (fresh && stNow) {
          stNow.activePanel = fresh;
          if (b && b.populatePanel) b.populatePanel(fresh);
        }
        jwQuickEditReturnMode = false;
        window.jwCloseQrAndFinish();
        if (window.__JW_REFRESH_4CARDS__) window.__JW_REFRESH_4CARDS__();
      } else {
        const savedQrVal = (res.data && (res.data.qr_code_value || (res.data.panel && res.data.panel.qr_code_value))) || ("JADE-QR:" + code);
        jwShowPanelQrScreen(code, name, savedQrVal, true);
      }
    } catch (err) {
      showErr(err.message || "حدث خطأ أثناء حفظ اللوحة.");
    } finally {
      wiz.saving = false;
      const btn = document.getElementById("jw-btn-final-save");
      if (btn) { btn.disabled = false; btn.textContent = "حفظ اللوحة"; }
    }
  };


  let jwLiveQrTimer = null;

  function getPreviewQrUrl(code, name, qrVal) {
    const c = (code || "PANEL").trim();
    const q = (qrVal || ("JADE-QR:" + c)).trim();
    const n = (name || c).trim();
    return `/api/qr-preview.png?code=${encodeURIComponent(c)}&qr=${encodeURIComponent(q)}&name=${encodeURIComponent(n)}&t=${Date.now()}`;
  }

  // رسم ملصق صناعي احترافي عالي الدقة (PNG HD) يدعم العربية والإنجليزية وكود اللوحة والمحول
  async function buildProArabicStickerDataUrl(qrImgSrc, meta) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = qrImgSrc;
    });
    const W = 680, H = 820;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#0A4D9C";
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.fillStyle = "#0A4D9C";
    ctx.fillRect(18, 18, W - 36, 86);

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("JADE TEXTILE CAIRO.", W / 2, 52);
    ctx.font = "bold 21px sans-serif";
    ctx.fillText("ELECTRICAL PANELS.", W / 2, 84);

    // قص جزء الباركود النظيف من الأعلى ورسمه في منتصف الملصق بجودة حادة
    ctx.imageSmoothingEnabled = false;
    const cropH = Math.min(img.width, img.height - 70 > 120 ? img.height - 78 : img.height);
    const qrBox = 400;
    const qrX = (W - qrBox) / 2;
    const qrY = 128;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(qrX - 10, qrY - 10, qrBox + 20, qrBox + 20);
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 3;
    ctx.strokeRect(qrX - 10, qrY - 10, qrBox + 20, qrBox + 20);
    ctx.drawImage(img, 0, 0, img.width, cropH, qrX, qrY, qrBox, qrBox);

    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(meta.panelCode || "", W / 2, 585);

    ctx.fillStyle = "#004AAD";
    ctx.font = "bold 27px sans-serif";
    ctx.fillText((meta.panelName || "").slice(0, 42), W / 2, 632);

    if (meta.locationOrTr) {
      ctx.fillStyle = "#334155";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(meta.locationOrTr.slice(0, 52), W / 2, 675);
    }

    ctx.fillStyle = "#EFF6FF";
    ctx.fillRect(70, 706, W - 140, 58);
    ctx.strokeStyle = "#93C5FD";
    ctx.lineWidth = 2;
    ctx.strokeRect(70, 706, W - 140, 58);

    ctx.fillStyle = "#1D4ED8";
    ctx.font = "bold 22px monospace";
    ctx.fillText(meta.qrValue || ("JADE-QR:" + (meta.panelCode || "")), W / 2, 743);

    return cv.toDataURL("image/png");
  }

  window.__JADE_BUILD_PRO_QR_STICKER__ = buildProArabicStickerDataUrl;

  window.jwUpdateLiveQrTag = function () {
    const codeEl = document.getElementById("jw-code");
    const valEl = document.getElementById("jw-live-qr-val");
    const thumbEl = document.getElementById("jw-live-qr-thumb");
    const phEl = document.getElementById("jw-live-qr-placeholder");
    const stEl = document.getElementById("jw-live-qr-status");
    const actEl = document.getElementById("jw-live-qr-actions");
    if (!codeEl || !valEl) return;

    const c = codeEl.value.trim();
    const qrVal = c ? ("JADE-QR:" + c) : "JADE-QR:---";
    valEl.textContent = qrVal;

    if (jwLiveQrTimer) clearTimeout(jwLiveQrTimer);
    if (!c) {
      if (thumbEl) { thumbEl.style.display = "none"; thumbEl.removeAttribute("src"); }
      if (phEl) phEl.style.display = "inline";
      if (stEl) stEl.textContent = "اكتب كود اللوحة لتوليد الباركود تلقائياً";
      if (actEl) actEl.classList.add("hidden");
      return;
    }

    if (stEl) stEl.textContent = "جاري توليد رمز QR القياسي...";
    jwLiveQrTimer = setTimeout(() => {
      const nm = (document.getElementById("jw-name") || {}).value || c;
      const url = getPreviewQrUrl(c, nm, qrVal);
      if (thumbEl) {
        thumbEl.onload = () => {
          thumbEl.style.display = "block";
          if (phEl) phEl.style.display = "none";
          if (stEl) { stEl.style.color = "#059669"; stEl.textContent = "✓ رمز QR جاهز ومفعل للمسح والطباعة"; }
          if (actEl) actEl.classList.remove("hidden");
        };
        thumbEl.src = url;
      }
    }, 180);
  };

  // ربط تحديث الاسم أيضاً بالمعاينة
  document.addEventListener("input", function (ev) {
    if (ev.target && ev.target.id === "jw-name") {
      const c = (document.getElementById("jw-code") || {}).value;
      if (c && c.trim() && window.jwUpdateLiveQrTag) window.jwUpdateLiveQrTag();
    }
  });

  window.jwDownloadLivePreviewQr = async function () {
    const c = ((document.getElementById("jw-code") || {}).value || "").trim();
    if (!c) return;
    const nm = ((document.getElementById("jw-name") || {}).value || c).trim();
    const tr = ((document.getElementById("jw-tr-num") || {}).value || "").trim();
    const hall = ((document.getElementById("jw-hall") || {}).value || "").trim();
    const qrVal = "JADE-QR:" + c;
    const rawUrl = getPreviewQrUrl(c, nm, qrVal);
    try {
      const stickerUrl = await buildProArabicStickerDataUrl(rawUrl, {
        panelCode: c,
        panelName: nm,
        locationOrTr: [tr ? ("TR " + tr) : "", hall].filter(Boolean).join(" | "),
        qrValue: qrVal
      });
      const a = document.createElement("a");
      a.href = stickerUrl;
      a.download = "JADE_QR_" + c.replace(/[^a-zA-Z0-9_-]+/g, "_") + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (_) {
      window.open(rawUrl, "_blank");
    }
  };

  window.jwPrintLivePreviewQr = async function () {
    const c = ((document.getElementById("jw-code") || {}).value || "").trim();
    if (!c) return;
    const nm = ((document.getElementById("jw-name") || {}).value || c).trim();
    const tr = ((document.getElementById("jw-tr-num") || {}).value || "").trim();
    const hall = ((document.getElementById("jw-hall") || {}).value || "").trim();
    const qrVal = "JADE-QR:" + c;
    const rawUrl = getPreviewQrUrl(c, nm, qrVal);
    let finalImg = rawUrl;
    try {
      finalImg = await buildProArabicStickerDataUrl(rawUrl, {
        panelCode: c,
        panelName: nm,
        locationOrTr: [tr ? ("TR " + tr) : "", hall].filter(Boolean).join(" | "),
        qrValue: qrVal
      });
    } catch (_) {}
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>QR ${esc(c)}</title><style>@page{margin:8mm;}body{margin:0;display:flex;justify-content:center;align-items:center;min-height:95vh;font-family:sans-serif;background:#fff;}img{max-width:92mm;width:100%;height:auto;border-radius:8px;}</style></head><body><img src="${finalImg}" onload="setTimeout(()=>window.print(),250)"></body></html>`);
    w.document.close();
  };

  let activeQrCodePanel = "";
  let activeQrBlobUrl = "";

  function getQrEndpointUrl(panelCode, panelName, qrVal) {
    const tok = findAuthToken();
    if (tok) {
      return "/api/panels/" + encodeURIComponent(panelCode) + "/qr.png?token=" + encodeURIComponent(tok) + "&t=" + Date.now();
    }
    return getPreviewQrUrl(panelCode, panelName || panelCode, qrVal || ("JADE-QR:" + panelCode));
  }

  function jwShowPanelQrScreen(panelCode, panelName, qrValue, justSaved) {
    activeQrCodePanel = panelCode;
    const banner = document.getElementById("jw-qr-saved-banner");
    if (banner) banner.classList.toggle("hidden", !justSaved);
    const nmEl = document.getElementById("jw-qr-panel-name");
    const cdEl = document.getElementById("jw-qr-panel-code");
    const vrEl = document.getElementById("jw-qr-value-txt");
    const imgEl = document.getElementById("jw-qr-img");
    const finalQrVal = qrValue || ("JADE-QR:" + panelCode);
    if (nmEl) nmEl.textContent = panelName || panelCode;
    if (cdEl) cdEl.textContent = "كود اللوحة: " + panelCode;
    if (vrEl) vrEl.textContent = finalQrVal;
    if (imgEl) {
      const primaryUrl = getQrEndpointUrl(panelCode, panelName, finalQrVal);
      const fallbackUrl = getPreviewQrUrl(panelCode, panelName, finalQrVal);
      imgEl.onerror = function () {
        imgEl.onerror = null;
        imgEl.src = fallbackUrl;
      };
      imgEl.src = primaryUrl;
    }
    goToScreen(6);
  }

  window.jwOpenPanelQrModal = function (ev, panelCode) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    const panels = (appState() && appState().panels) || [];
    const found = panels.find((p) => p.panel_code === panelCode);
    const b = bridge();
    if (b && b.openModal) b.openModal("modal-add-panel");
    else document.getElementById("modal-add-panel").classList.remove("hidden");
    jwShowPanelQrScreen(
      panelCode,
      found ? found.name : panelCode,
      found ? found.qr_code_value : ("JADE-QR:" + panelCode),
      false
    );
  };

  window.jwDownloadQrPng = async function () {
    if (!activeQrCodePanel) return;
    const nm = (document.getElementById("jw-qr-panel-name") || {}).textContent || activeQrCodePanel;
    const qv = (document.getElementById("jw-qr-value-txt") || {}).textContent || ("JADE-QR:" + activeQrCodePanel);
    const rawUrl = getPreviewQrUrl(activeQrCodePanel, nm, qv);
    try {
      const stickerUrl = await buildProArabicStickerDataUrl(rawUrl, {
        panelCode: activeQrCodePanel,
        panelName: nm,
        locationOrTr: "",
        qrValue: qv
      });
      const a = document.createElement("a");
      a.href = stickerUrl;
      a.download = "JADE_QR_" + activeQrCodePanel.replace(/[^a-zA-Z0-9_-]+/g, "_") + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (_) {
      window.open(rawUrl, "_blank");
    }
  };

  window.jwPrintQrCard = async function () {
    if (!activeQrCodePanel) return;
    const nm = (document.getElementById("jw-qr-panel-name") || {}).textContent || activeQrCodePanel;
    const qv = (document.getElementById("jw-qr-value-txt") || {}).textContent || ("JADE-QR:" + activeQrCodePanel);
    const rawUrl = getPreviewQrUrl(activeQrCodePanel, nm, qv);
    let finalImg = rawUrl;
    try {
      finalImg = await buildProArabicStickerDataUrl(rawUrl, {
        panelCode: activeQrCodePanel,
        panelName: nm,
        locationOrTr: "",
        qrValue: qv
      });
    } catch (_) {}
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>QR ${esc(activeQrCodePanel)}</title><style>@page{margin:8mm;}body{margin:0;display:flex;justify-content:center;align-items:center;min-height:95vh;font-family:sans-serif;background:#fff;}img{max-width:92mm;width:100%;height:auto;border-radius:8px;}</style></head><body><img src="${finalImg}" onload="setTimeout(()=>window.print(),250)"></body></html>`);
    w.document.close();
  };

  window.jwCloseQrAndFinish = function () {
    const b = bridge();
    if (b && b.closeModal) b.closeModal("modal-add-panel");
    else document.getElementById("modal-add-panel").classList.add("hidden");
  };

  window.openAddPanelModal = function () {
    resetWizardState(null);
    const b = bridge();
    if (b && b.openModal) b.openModal("modal-add-panel");
    else document.getElementById("modal-add-panel").classList.remove("hidden");
  };

  window.__JW_COMPRESS_IMG__ = readAndCompressImage;
  window.__JW_UPLOAD_PHOTO__ = uploadPreparedPhoto;
  window.__JW_RENDER_IMG__ = renderImgTag;
  window.__JW_HYDRATE_IMGS__ = hydrateAuthImages;

  let jwQuickEditReturnMode = false;

  window.openEditPanelInfoModal = function () {
    const st = appState();
    if (!st || !st.activePanel) return;
    jwQuickEditReturnMode = false;
    resetWizardState(st.activePanel);
    const b = bridge();
    if (b && b.openModal) b.openModal("modal-add-panel");
    else document.getElementById("modal-add-panel").classList.remove("hidden");
  };

  window.jwOpenPhotosEditorOnly = function () {
    const st = appState();
    if (!st || !st.activePanel) return;
    jwQuickEditReturnMode = true;
    resetWizardState(st.activePanel);
    const b = bridge();
    if (b && b.openModal) b.openModal("modal-add-panel");
    else document.getElementById("modal-add-panel").classList.remove("hidden");
    goToScreen(2);
    const footer = document.getElementById("jw-footer-bar");
    if (footer) {
      footer.innerHTML = `
        <button type="button" class="jw-btn jw-btn-primary" id="jw-btn-final-save" onclick="jwSubmitWizard()">حفظ صور اللوحة</button>
        <button type="button" class="jw-btn jw-btn-secondary" onclick="jwCloseQrAndFinish()">إلغاء</button>
      `;
    }
  };

  window.jwOpenFeederEditorOnly = function (startNewPath) {
    const st = appState();
    if (!st || !st.activePanel) return;
    jwQuickEditReturnMode = true;
    resetWizardState(st.activePanel);
    const b = bridge();
    if (b && b.openModal) b.openModal("modal-add-panel");
    else document.getElementById("modal-add-panel").classList.remove("hidden");
    if (startNewPath) {
      window.jwCreateNewPath();
    } else {
      goToScreen(3);
    }
  };

  // In-place directory enhancement: keeps original onclick & badges 100% intact while adding exterior photo thumbnail & button styling

  // ================= ADMIN ARCHIVE & DELETE PANELS =================
  let jwDirectoryMode = "active"; // "active" | "archived"
  let jwPendingConfirmAction = null;

  function isAdminUser() {
    const st = appState();
    return Boolean(st && st.me && st.me.role === "admin");
  }

  function isPanelArchived(p) {
    if (!p) return false;
    if (p.is_archived === true) return true;
    return Boolean(p.stage_photos && p.stage_photos.is_archived === true);
  }

  function ensureConfirmModal() {
    let el = document.getElementById("jw-admin-confirm-modal");
    if (el) return el;
    el = document.createElement("div");
    el.id = "jw-admin-confirm-modal";
    el.className = "jw-confirm-overlay hidden";
    el.innerHTML = `
      <div class="jw-confirm-box">
        <div id="jw-conf-icon" style="font-size:34px; margin-bottom:8px;"></div>
        <h3 id="jw-conf-title" style="margin:0 0 8px; font-size:16.5px; color:#0F294A;"></h3>
        <p id="jw-conf-msg" style="margin:0 0 14px; font-size:13.2px; color:#475569; line-height:1.55;"></p>
        <div id="jw-conf-err" class="jw-err-banner hidden" style="text-align:right;"></div>
        <div style="display:flex; gap:10px;">
          <button type="button" id="jw-conf-ok-btn" class="jw-btn" style="flex:1; color:#FFF;" onclick="jwRunConfirmedAdminAction()"></button>
          <button type="button" class="jw-btn jw-btn-secondary" onclick="jwCloseAdminConfirm()">إلغاء</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    return el;
  }

  window.jwCloseAdminConfirm = function () {
    const el = document.getElementById("jw-admin-confirm-modal");
    if (el) el.classList.add("hidden");
    jwPendingConfirmAction = null;
  };

  window.jwPromptArchivePanel = function (ev, panelCode, makeArchived) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!isAdminUser()) return;
    const panels = (appState() && appState().panels) || [];
    const p = panels.find((x) => x.panel_code === panelCode) || (appState() && appState().activePanel);
    const pName = p ? p.name : panelCode;

    const modal = ensureConfirmModal();
    document.getElementById("jw-conf-err").classList.add("hidden");
    const okBtn = document.getElementById("jw-conf-ok-btn");
    okBtn.disabled = false;

    if (makeArchived) {
      document.getElementById("jw-conf-icon").innerHTML = "&#128230;";
      document.getElementById("jw-conf-title").textContent = "أرشفة اللوحة: " + panelCode;
      document.getElementById("jw-conf-msg").textContent =
        `سيتم نقل "${pName}" إلى قسم الأرشيف وإخفاؤها من القائمة النشطة مع الاحتفاظ بكل صورها وسجلاتها، ويمكنك استعادتها في أي وقت.`;
      okBtn.style.background = "#D97706";
      okBtn.textContent = "تأكيد الأرشفة";
    } else {
      document.getElementById("jw-conf-icon").innerHTML = "&#8617;&#65039;";
      document.getElementById("jw-conf-title").textContent = "استعادة اللوحة: " + panelCode;
      document.getElementById("jw-conf-msg").textContent =
        `سيتم استعادة "${pName}" من الأرشيف وإعادتها للقائمة النشطة لجميع المستخدمين المصرح لهم.`;
      okBtn.style.background = "#059669";
      okBtn.textContent = "استعادة اللوحة";
    }

    jwPendingConfirmAction = { type: "archive", panelCode: panelCode, archived: Boolean(makeArchived) };
    modal.classList.remove("hidden");
  };

  window.jwPromptDeletePanel = function (ev, panelCode) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!isAdminUser() && !(window.JADE_RBAC && window.JADE_RBAC.canDeletePanel && window.JADE_RBAC.canDeletePanel())) return;
    const panels = (appState() && appState().panels) || [];
    const p = panels.find((x) => x.panel_code === panelCode) || (appState() && appState().activePanel);
    const pName = p ? p.name : panelCode;

    const modal = ensureConfirmModal();
    document.getElementById("jw-conf-err").classList.add("hidden");
    document.getElementById("jw-conf-icon").innerHTML = "&#128465;&#65039;";
    document.getElementById("jw-conf-title").textContent = "حذف اللوحة نهائياً: " + panelCode;
    document.getElementById("jw-conf-msg").textContent =
      `تحذير: هل أنت متأكد من حذف "${pName}" (${panelCode}) نهائياً مع كافة سجلاتها؟ لا يمكن التراجع عن الحذف النهائي (للإخفاء المؤقت استخدم الأرشفة).`;
    const okBtn = document.getElementById("jw-conf-ok-btn");
    okBtn.disabled = false;
    okBtn.style.background = "#DC2626";
    okBtn.textContent = "حذف نهائي";

    jwPendingConfirmAction = { type: "delete", panelCode: panelCode };
    modal.classList.remove("hidden");
  };

  window.jwRunConfirmedAdminAction = async function () {
    if (!jwPendingConfirmAction) return;
    const act = jwPendingConfirmAction;
    const okBtn = document.getElementById("jw-conf-ok-btn");
    const errEl = document.getElementById("jw-conf-err");
    okBtn.disabled = true;
    const prevTxt = okBtn.textContent;
    okBtn.textContent = "جاري التنفيذ...";
    errEl.classList.add("hidden");

    try {
      let res;
      if (act.type === "archive") {
        res = await apiCall("/api/admin/panels/" + encodeURIComponent(act.panelCode) + "/archive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ archived: act.archived })
        });
      } else {
        res = await apiCall("/api/admin/panels/" + encodeURIComponent(act.panelCode), {
          method: "DELETE"
        });
      }

      if (!res || !res.ok) {
        const msg = (res && res.data && res.data.error) || ("HTTP " + (res ? res.status : "ERR"));
        throw new Error("تعذر تنفيذ العملية: " + msg);
      }

      window.jwCloseAdminConfirm();

      // If currently viewing this panel in detail view, close detail view on delete or refresh state on archive
      const st = appState();
      if (st && st.activePanel && st.activePanel.panel_code === act.panelCode) {
        if (act.type === "delete" || act.archived) {
          if (typeof window.closePanelDetail === "function") window.closePanelDetail();
          else document.getElementById("view-panel-detail")?.classList.add("hidden");
        }
      }

      const b = bridge();
      if (b && b.refreshOperationalData) await b.refreshOperationalData();
      enhanceDirectoryInPlace();
      enhancePanelDetailView();
    } catch (e) {
      errEl.textContent = e.message || "حدث خطأ غير متوقع";
      errEl.classList.remove("hidden");
      okBtn.disabled = false;
      okBtn.textContent = prevTxt;
    }
  };

  window.jwSetDirectoryMode = function (mode) {
    jwDirectoryMode = mode === "archived" ? "archived" : "active";
    const listEl = document.getElementById("panels-directory-list");
    if (listEl) {
      Array.from(listEl.children).forEach((c) => c.removeAttribute("data-jw-thumb"));
    }
    enhanceDirectoryInPlace();
  };

  function enhanceDirectoryInPlace() {
    const addBtn = document.getElementById("btn-add-panel");
    if (addBtn) {
      addBtn.classList.add("jw-create-btn");
      if (appState().lang !== "en" && appState().lang !== "tr") {
        addBtn.textContent = "+ إنشاء لوحة جديدة";
      }
    }
    const searchInp = document.getElementById("inp-panel-search");
    if (searchInp && !document.getElementById("jw-btn-qr-quick-scan")) {
      if (appState().lang !== "en" && appState().lang !== "tr") {
        searchInp.placeholder = "بحث باسم اللوحة أو الكود أو QR...";
      }
      const qrScanBtn = document.createElement("button");
      qrScanBtn.type = "button";
      qrScanBtn.id = "jw-btn-qr-quick-scan";
      qrScanBtn.className = "jw-mini-photo-btn";
      qrScanBtn.style.cssText = "padding:9px 12px;font-size:12.5px;border-radius:10px;white-space:nowrap;margin-inline-start:6px;";
      qrScanBtn.innerHTML = "&#9635; بحث بـ QR";
      qrScanBtn.onclick = function () {
        if (typeof window.openProQrScannerV73 === "function") {
          window.openProQrScannerV73();
        } else if (typeof window.switchTab === "function") {
          window.switchTab("qr");
        }
      };
      if (searchInp.parentNode) {
        searchInp.parentNode.insertBefore(qrScanBtn, searchInp.nextSibling);
      }
    }
    const listEl = document.getElementById("panels-directory-list");
    const panels = (appState() && appState().panels) || [];
    if (!listEl) return;

    const adminFlag = isAdminUser() || Boolean(window.JADE_RBAC && window.JADE_RBAC.canDeletePanel && window.JADE_RBAC.canDeletePanel());
    if (!adminFlag) jwDirectoryMode = "active";

    // Render / update Admin Active vs Archive filter bar right above #panels-directory-list
    let archBar = document.getElementById("jw-admin-archive-bar");
    if (adminFlag) {
      const archCount = panels.filter((p) => isPanelArchived(p)).length;
      const actCount = panels.length - archCount;
      if (!archBar) {
        archBar = document.createElement("div");
        archBar.id = "jw-admin-archive-bar";
        archBar.className = "jw-admin-filter-bar";
        listEl.parentNode.insertBefore(archBar, listEl);
      }
      archBar.innerHTML = `
        <button type="button" class="jw-filter-pill ${jwDirectoryMode === "active" ? "active-main" : ""}" onclick="jwSetDirectoryMode('active')">
          &#9638; اللوحات النشطة (${actCount})
        </button>
        <button type="button" class="jw-filter-pill ${jwDirectoryMode === "archived" ? "active-arch" : ""}" onclick="jwSetDirectoryMode('archived')">
          &#128230; الأرشيف (${archCount})
        </button>
      `;
    } else if (archBar) {
      archBar.remove();
    }

    if (!panels.length) return;

    let visibleCards = 0;
    Array.from(listEl.children).forEach((card) => {
      if (card.id === "jw-empty-arch-msg") return;
      const txt = card.textContent || "";
      const matched = panels.find((p) => p.panel_code && txt.includes(p.panel_code));
      if (!matched) return;

      const archived = isPanelArchived(matched);
      const shouldShow = jwDirectoryMode === "archived" ? archived : !archived;

      if (!shouldShow) {
        card.style.display = "none";
        return;
      }
      visibleCards++;
      if (card.style.display === "none") {
        card.style.display = card.getAttribute("data-jw-flex") === "1" ? "flex" : "";
      }

      // Rebuild action bar cleanly when role or archive mode changes
      const curStamp = `${adminFlag ? "A" : "U"}_${archived ? "1" : "0"}`;
      if (card.getAttribute("data-jw-stamp") !== curStamp) {
        card.setAttribute("data-jw-stamp", curStamp);
        card.querySelector(".jw-card-actions-row")?.remove();

        const actRow = document.createElement("div");
        actRow.className = "jw-card-actions-row";
        actRow.style.cssText = "margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;direction:rtl;";

        let btnsHtml = `<button type="button" class="jw-mini-photo-btn jw-card-qr-btn" onclick="jwOpenPanelQrModal(event, '${esc(matched.panel_code)}')">&#9635; عرض QR</button>`;
        if (adminFlag) {
          if (archived) {
            btnsHtml = `<span class="jw-arch-tag">&#128230; مؤرشفة</span>` + btnsHtml +
              `<button type="button" class="jw-act-btn jw-act-restore" onclick="jwPromptArchivePanel(event, '${esc(matched.panel_code)}', false)">&#8617; استعادة</button>` +
              `<button type="button" class="jw-act-btn jw-act-del" onclick="jwPromptDeletePanel(event, '${esc(matched.panel_code)}')">&#128465; حذف نهائي</button>`;
          } else {
            btnsHtml +=
              `<button type="button" class="jw-act-btn jw-act-arch" onclick="jwPromptArchivePanel(event, '${esc(matched.panel_code)}', true)">&#128230; أرشفة</button>` +
              `<button type="button" class="jw-act-btn jw-act-del" onclick="jwPromptDeletePanel(event, '${esc(matched.panel_code)}')">&#128465; حذف</button>`;
          }
        }
        actRow.innerHTML = btnsHtml;

        const targetContainer = card.querySelector(".jw-card-text-wrap") || card;
        targetContainer.appendChild(actRow);
      }

      if (card.getAttribute("data-jw-thumb") !== "1") {
        card.setAttribute("data-jw-thumb", "1");
        const extList = matched.stage_photos ? extractSlotPhotoList(matched.stage_photos, "exterior") : [];
      const extObj = extList[0] || (matched.stage_photos && matched.stage_photos.exterior);
        if (extObj && (extObj.media_id || extObj.inline_src)) {
          card.setAttribute("data-jw-flex", "1");
          card.style.display = shouldShow ? "flex" : "none";
          card.style.alignItems = "center";
          card.style.gap = "12px";
          const wrap = document.createElement("div");
          wrap.className = "jw-card-text-wrap";
          wrap.style.cssText = "flex:1;min-width:0;";
          while (card.firstChild) wrap.appendChild(card.firstChild);
          const th = document.createElement("div");
          th.style.cssText = "width:58px;height:58px;border-radius:11px;overflow:hidden;flex-shrink:0;background:#EBF3FF;border:1px solid #D5E4FA;";
          th.innerHTML = renderImgTag(extObj, "width:100%;height:100%;object-fit:cover;");
          card.appendChild(th);
          card.appendChild(wrap);
          hydrateAuthImages(th);
        }
      }
    });

    let emptyMsg = document.getElementById("jw-empty-arch-msg");
    if (visibleCards === 0 && jwDirectoryMode === "archived") {
      if (!emptyMsg) {
        emptyMsg = document.createElement("div");
        emptyMsg.id = "jw-empty-arch-msg";
        emptyMsg.className = "jw-card";
        emptyMsg.style.cssText = "text-align:center;color:#64748B;font-size:13.2px;padding:22px 14px;direction:rtl;";
        listEl.appendChild(emptyMsg);
      }
      emptyMsg.textContent = "لا توجد لوحات مؤرشفة حالياً.";
    } else if (emptyMsg) {
      emptyMsg.remove();
    }
  }

  function enhancePanelDetailView() {
    const st = appState();
    const p = st && st.activePanel;
    if (!p) return;

    // Inject Admin Archive / Delete / QR control strip inside #panel-hub-view
    const hub = document.getElementById("panel-hub-view");
    if (hub) {
      let admStrip = document.getElementById("jw-hub-admin-strip");
      const adminFlag = isAdminUser();
      const archived = isPanelArchived(p);
      const stamp = `${p.panel_code}_${adminFlag ? "A" : "U"}_${archived ? "1" : "0"}`;
      if (!admStrip) {
        admStrip = document.createElement("div");
        admStrip.id = "jw-hub-admin-strip";
        admStrip.style.cssText = "margin:10px 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;direction:rtl;";
        const subEl = document.getElementById("hub-panel-subname");
        if (subEl && subEl.parentNode) subEl.parentNode.insertBefore(admStrip, subEl.nextSibling);
        else hub.insertBefore(admStrip, hub.firstChild);
      }
      if (admStrip.getAttribute("data-stamp") !== stamp) {
        admStrip.setAttribute("data-stamp", stamp);
        let h = `<button type="button" class="jw-mini-photo-btn" style="padding:6px 12px;font-size:12px;" onclick="jwOpenPanelQrModal(event, '${esc(p.panel_code)}')">&#9635; بطاقة QR</button>`;
        if (adminFlag) {
          if (archived) {
            h = `<span class="jw-arch-tag">&#128230; هذه اللوحة مؤرشفة</span>` + h +
              `<button type="button" class="jw-act-btn jw-act-restore" style="padding:6px 12px;font-size:12px;" onclick="jwPromptArchivePanel(event, '${esc(p.panel_code)}', false)">&#8617; استعادة من الأرشيف</button>` +
              `<button type="button" class="jw-act-btn jw-act-del" style="padding:6px 12px;font-size:12px;" onclick="jwPromptDeletePanel(event, '${esc(p.panel_code)}')">&#128465; حذف اللوحة نهائياً</button>`;
          } else {
            h +=
              `<button type="button" class="jw-act-btn jw-act-arch" style="padding:6px 12px;font-size:12px;" onclick="jwPromptArchivePanel(event, '${esc(p.panel_code)}', true)">&#128230; أرشفة اللوحة</button>` +
              `<button type="button" class="jw-act-btn jw-act-del" style="padding:6px 12px;font-size:12px;" onclick="jwPromptDeletePanel(event, '${esc(p.panel_code)}')">&#128465; حذف اللوحة</button>`;
          }
        }
        admStrip.innerHTML = h;
      }
    }

    if (!p.stage_photos) return;
    const sp = p.stage_photos;

    const specsBox = document.getElementById("panel-specs-box");
    if (specsBox) {
      const extPhotos = extractSlotPhotoList(sp, "exterior");
      const intPhotos = extractSlotPhotoList(sp, "interior");
      const extrasStamp = [
        p.panel_code,
        sp.manufacturer || "",
        sp.model || "",
        extPhotos.map((x) => (x.media_id || x.inline_src.slice(0, 24)) + ":" + (x.note || "")).join("|"),
        intPhotos.map((x) => (x.media_id || x.inline_src.slice(0, 24)) + ":" + (x.note || "")).join("|")
      ].join("::");
      const existingExtras = specsBox.querySelector(".jw-detail-extras");
      if (!existingExtras || existingExtras.getAttribute("data-stamp") !== extrasStamp) {
        if (existingExtras) existingExtras.remove();
        let extra = "";
        const renderStackedGroup = (title, items) => {
          if (!items.length) return "";
          return `<div class="jw-card" style="margin-top:10px; direction:rtl;">
            <div class="jw-slot-hdr-row" style="margin-bottom:10px;">
              <span style="font-weight:800;font-size:13.8px;color:#0F294A;">&#128247; ${title}</span>
              <span class="jw-slot-count-pill">${formatArabicPhotoCount(items.length)}</span>
            </div>
            <div class="jw-stacked-view-list">
              ${items.map((ph, idx) => `
                <div class="jw-stacked-view-card">
                  <div style="font-size:11.5px;font-weight:800;color:#0A4D9C;margin-bottom:6px;">#${idx + 1}</div>
                  <div class="jw-stacked-view-img" onclick="var im=this.querySelector('img');if(im&&im.src)jwOpenFullscreenImgSrc(im.src, '${esc(ph.note || "").replace(/'/g, "\'")}', '${title} #${idx + 1}')">
                    ${renderImgTag(ph, "")}
                  </div>
                  ${ph.note ? `<div class="jw-stacked-view-note"><strong>ملاحظة:</strong> ${esc(ph.note)}</div>` : ""}
                </div>
              `).join("")}
            </div>
          </div>`;
        };
        // صور الخارج والداخل معروضة الآن داخل قسم التغذية والربط فقط
        if (extra) {
          specsBox.insertAdjacentHTML("beforeend", `<div class="jw-detail-extras" data-stamp="${esc(extrasStamp)}">${extra}</div>`);
          hydrateAuthImages(specsBox);
        }
      }
    }

    const feedBox = document.getElementById("panel-feeding-box");
    if (feedBox) {
      // Unified Card 2 renderer in jade_cards_edit.js handles feeding_paths, step photos, and RBAC cleanly
      feedBox.querySelectorAll(".jw-detail-paths").forEach((el) => el.remove());
      hydrateAuthImages(feedBox);
    }
  }

  let obsTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(obsTimer);
    obsTimer = setTimeout(() => {
      enhanceDirectoryInPlace();
      enhancePanelDetailView();
    }, 60);
  });

  window.addEventListener("DOMContentLoaded", () => {
    enhanceDirectoryInPlace();
    observer.observe(document.body, { childList: true, subtree: true });
  });

  // === JADE_WIZARD_RBAC_V5 ===
  (function () {
    const _origAdd = window.openAddPanelModal;
    const _origEdit = window.openEditPanelInfoModal;
    const _origFeeder = window.jwOpenFeederEditorOnly;
    const _origPhotos = window.jwOpenPhotosEditorOnly;
    const _origBack = window.jwHandleTopBack;
    let _quickModeV5 = "";

    function _canP() { return !window.JADE_RBAC || window.JADE_RBAC.canPanel(); }
    function _canPh() { return !window.JADE_RBAC || window.JADE_RBAC.canPhoto(); }

    window.openAddPanelModal = function () {
      if (!_canP()) return;
      _quickModeV5 = "";
      return _origAdd && _origAdd.apply(this, arguments);
    };
    window.openEditPanelInfoModal = function () {
      if (!_canP()) return;
      _quickModeV5 = "";
      return _origEdit && _origEdit.apply(this, arguments);
    };
    window.jwOpenFeederEditorOnly = function () {
      if (!_canP()) return;
      _quickModeV5 = "feeder";
      const out = _origFeeder && _origFeeder.apply(this, arguments);
      const ftr = document.getElementById("jw-footer-bar");
      if (ftr && wiz.screen === 3) {
        ftr.innerHTML = `
          <button type="button" class="jw-btn jw-btn-primary" id="jw-btn-final-save" onclick="jwSubmitWizard()">حفظ المسارات</button>
          <button type="button" class="jw-btn jw-btn-secondary" onclick="jwCloseQrAndFinish()">إلغاء</button>
        `;
      }
      return out;
    };
    window.jwOpenPhotosEditorOnly = function () {
      if (!_canPh()) return;
      _quickModeV5 = "photos";
      const out = _origPhotos && _origPhotos.apply(this, arguments);
      const ftr = document.getElementById("jw-footer-bar");
      if (ftr) {
        ftr.innerHTML = `
          <button type="button" class="jw-btn jw-btn-primary" id="jw-btn-final-save" onclick="jwSavePhotosOnlyV5()">حفظ صور اللوحة</button>
          <button type="button" class="jw-btn jw-btn-secondary" onclick="jwCloseQrAndFinish()">إلغاء</button>
        `;
      }
      return out;
    };
    window.jwSavePhotosOnlyV5 = async function () {
      const st = appState();
      const p = st && st.activePanel;
      if (!p) return;
      const btn = document.getElementById("jw-btn-final-save");
      if (btn) { btn.disabled = true; btn.textContent = "جاري حفظ الصور..."; }
      try {
        const cleanExt = await uploadAllSlotPhotos("exterior");
        const cleanInt = await uploadAllSlotPhotos("interior");
        const pExt = cleanExt[0] || { media_id: "", inline_src: "", note: "", description: "" };
        const pInt = cleanInt[0] || { media_id: "", inline_src: "", note: "", description: "" };
        const res = await apiCall("/api/panels/" + encodeURIComponent(p.panel_code) + "/card-record", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            record_type: "panel_photos",
            op: "edit",
            item: {
              exterior_photos: cleanExt,
              interior_photos: cleanInt,
              exterior: pExt,
              interior: pInt
            }
          })
        });
        if (!res || !res.ok) {
          throw new Error((res && res.data && res.data.error) || "تعذر حفظ الصور");
        }
        if (res.data && res.data.panel && st) {
          st.activePanel = res.data.panel;
          const b = bridge();
          if (b && b.populatePanel) b.populatePanel(res.data.panel);
          if (b && b.refreshOperationalData) await b.refreshOperationalData();
        }
        _quickModeV5 = "";
        window.jwCloseQrAndFinish();
        if (window.__JW_REFRESH_4CARDS__) window.__JW_REFRESH_4CARDS__();
      } catch (e) {
        showErr(e.message || "حدث خطأ أثناء حفظ الصور");
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "حفظ صور اللوحة"; }
      }
    };
    window.jwHandleTopBack = function () {
      if (_quickModeV5 === "photos" && wiz.screen === 2) {
        _quickModeV5 = "";
        return window.jwCloseQrAndFinish();
      }
      if (_quickModeV5 === "feeder" && wiz.screen === 3) {
        _quickModeV5 = "";
        return window.jwCloseQrAndFinish();
      }
      return _origBack && _origBack.apply(this, arguments);
    };
  })();
  // === END_JADE_WIZARD_RBAC_V5 ===

})();


/* === JADE UNIFIED RELIABLE QR CARD MODAL (V61) === */
(function () {
  function resolveCurrentPanel(explicitCode) {
    const st = (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.getState && window.__JADE_BRIDGE__.getState()) || null;
    const panels = (st && Array.isArray(st.panels)) ? st.panels : [];
    if (explicitCode && typeof explicitCode === "string") {
      const found = panels.find((x) => x && x.panel_code === explicitCode);
      if (found) return found;
      if (window.__JADE_ACTIVE_PANEL__ && window.__JADE_ACTIVE_PANEL__.panel_code === explicitCode) {
        return window.__JADE_ACTIVE_PANEL__;
      }
      return { panel_code: explicitCode, name: explicitCode, qr_code_value: "JADE-QR:" + explicitCode };
    }
    if (st && st.activePanel && st.activePanel.panel_code) return st.activePanel;
    if (window.__JADE_ACTIVE_PANEL__ && window.__JADE_ACTIVE_PANEL__.panel_code) return window.__JADE_ACTIVE_PANEL__;

    // Fallback من عناصر الصفحة
    const qm = document.getElementById("qr-modal-code");
    if (qm && qm.textContent.trim()) {
      const c = qm.textContent.trim();
      return panels.find((x) => x && x.panel_code === c) || { panel_code: c, name: c, qr_code_value: "JADE-QR:" + c };
    }
    const detName = document.getElementById("det-panel-name");
    if (detName && detName.textContent.includes("—")) {
      const c = detName.textContent.split("—")[0].trim();
      if (c) return panels.find((x) => x && x.panel_code === c) || { panel_code: c, name: c, qr_code_value: "JADE-QR:" + c };
    }
    return null;
  }

  window.closePanelQrModal = function () {
    const m1 = document.getElementById("modal-panel-qr");
    if (m1) {
      m1.classList.add("hidden");
      m1.style.setProperty("display", "none", "important");
    }
    const m2 = document.getElementById("jade-unified-qr-overlay");
    if (m2) m2.remove();
  };

  window.jadeOpenUnifiedQrCard = async function (explicitCode) {
    const p = resolveCurrentPanel(explicitCode);
    if (!p || !p.panel_code) {
      alert("يرجى فتح لوحة أولاً لعرض بطاقة الـ QR الخاصة بها.");
      return;
    }

    // إغلاق أي نسخة قديمة
    const old = document.getElementById("jade-unified-qr-overlay");
    if (old) old.remove();

    const code = String(p.panel_code).trim();
    const name = String(p.name || code).trim();
    const qrVal = String(p.qr_code_value || ("JADE-QR:" + code)).trim();
    const loc = [
      p.transformer_number ? ("TR " + p.transformer_number) : "",
      p.hall,
      p.floor,
      p.department
    ].filter(Boolean).join(" | ");

    const overlay = document.createElement("div");
    overlay.id = "jade-unified-qr-overlay";
    overlay.dir = "rtl";
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:rgba(10,25,55,0.68);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(2px);";

    overlay.innerHTML = `
      <div style="background:#FFFFFF;width:100%;max-width:390px;border-radius:20px;padding:18px 16px;box-shadow:0 20px 50px rgba(0,0,0,0.32);text-align:center;font-family:inherit;max-height:92vh;overflow-y:auto;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;font-size:16px;font-weight:800;color:#0A4D9C;">&#9635; بطاقة رمز اللوحة (QR)</h3>
          <button type="button" id="juqr-close-x" style="border:none;background:#F1F5F9;color:#334155;width:34px;height:34px;border-radius:50%;font-size:18px;font-weight:800;cursor:pointer;">&times;</button>
        </div>
        <div style="font-size:15px;font-weight:800;color:#0F172A;margin-bottom:3px;" dir="ltr">${code}</div>
        <div style="font-size:13.5px;font-weight:700;color:#004AAD;margin-bottom:4px;">${name}</div>
        ${loc ? `<div style="font-size:11.8px;color:#64748B;margin-bottom:10px;">${loc}</div>` : ""}
        <div id="juqr-box" style="min-height:230px;display:flex;align-items:center;justify-content:center;background:#F8FAFC;border:1.5px dashed #CBD5E1;border-radius:14px;padding:10px;margin-bottom:12px;">
          <span id="juqr-loading" style="font-size:13px;color:#475569;font-weight:700;">جاري توليد بطاقة الـ QR...</span>
          <img id="juqr-img" alt="QR" style="display:none;max-width:100%;max-height:310px;border-radius:8px;margin:0 auto;">
        </div>
        <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:7px 10px;font-size:12px;color:#1E3A8A;margin-bottom:12px;">
          كود المسح: <strong dir="ltr">${qrVal}</strong>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
          <button type="button" id="juqr-dl" style="padding:11px 10px;border:none;border-radius:11px;background:#005CE6;color:#FFF;font-weight:800;font-size:13.5px;cursor:pointer;">&#11015; تحميل PNG</button>
          <button type="button" id="juqr-pr" style="padding:11px 10px;border:none;border-radius:11px;background:#EA580C;color:#FFF;font-weight:800;font-size:13.5px;cursor:pointer;">&#128424; طباعة البطاقة</button>
        </div>
        <button type="button" id="juqr-close-btn" style="width:100%;padding:10px;border:1px solid #CBD5E1;border-radius:11px;background:#FFFFFF;color:#334155;font-weight:800;font-size:13px;cursor:pointer;">إغلاق</button>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeFn = () => overlay.remove();
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeFn(); });
    overlay.querySelector("#juqr-close-x").onclick = closeFn;
    overlay.querySelector("#juqr-close-btn").onclick = closeFn;

    const previewUrl = `/api/qr-preview.png?code=${encodeURIComponent(code)}&qr=${encodeURIComponent(qrVal)}&name=${encodeURIComponent(name)}&t=${Date.now()}`;
    let finalDataUrl = previewUrl;

    try {
      if (typeof window.__JADE_BUILD_PRO_QR_STICKER__ === "function") {
        finalDataUrl = await window.__JADE_BUILD_PRO_QR_STICKER__(previewUrl, {
          panelCode: code,
          panelName: name,
          locationOrTr: loc,
          qrValue: qrVal
        });
      }
      const imgEl = overlay.querySelector("#juqr-img");
      const ldEl = overlay.querySelector("#juqr-loading");
      imgEl.onload = () => {
        ldEl.style.display = "none";
        imgEl.style.display = "block";
      };
      imgEl.onerror = () => {
        if (imgEl.src !== previewUrl) {
          imgEl.src = previewUrl;
        } else {
          ldEl.style.color = "#DC2626";
          ldEl.textContent = "تعذر عرض الصورة — تأكد من اتصال السيرفر";
        }
      };
      imgEl.src = finalDataUrl;
    } catch (_) {
      const imgEl = overlay.querySelector("#juqr-img");
      const ldEl = overlay.querySelector("#juqr-loading");
      ldEl.style.display = "none";
      imgEl.style.display = "block";
      imgEl.src = previewUrl;
    }

    overlay.querySelector("#juqr-dl").onclick = () => {
      const a = document.createElement("a");
      a.href = finalDataUrl;
      a.download = "JADE_QR_" + code.replace(/[^a-zA-Z0-9_-]+/g, "_") + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    };

    overlay.querySelector("#juqr-pr").onclick = () => {
      const w = window.open("", "_blank");
      if (!w) return;
      w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>QR ${code}</title><style>@page{margin:8mm;}body{margin:0;display:flex;justify-content:center;align-items:center;min-height:95vh;background:#fff;}img{max-width:92mm;width:100%;height:auto;}</style></head><body><img src="${finalDataUrl}" onload="setTimeout(()=>window.print(),250)"></body></html>`);
      w.document.close();
    };
  };

  // ربط جميع دوال وأزرار بطاقة QR في المشروع بهذه النافذة المضمونة + إخفاء أي زر "ملصق QR" متبقٍ
  function hijackAllQrTriggers() {
    const oldTopQrBtn = document.getElementById("btn-open-qr-modal");
    if (oldTopQrBtn) oldTopQrBtn.remove();

    // حذف أي زر يحمل النص "ملصق QR" في شريط تفاصيل اللوحة العلوي
    document.querySelectorAll("#view-panel-detail button, .top-actions button").forEach((btn) => {
      const txt = (btn.textContent || "").trim();
      if (txt === "ملصق QR" || txt === "QR Label" || txt === "QR Etiket") {
        btn.remove();
      }
    });

    const origOpen = window.openModal;
    if (typeof origOpen === "function" && !origOpen._juqrV61) {
      const wrapped = function (id) {
        if (id === "modal-panel-qr") {
          window.jadeOpenUnifiedQrCard();
          return;
        }
        return origOpen.apply(this, arguments);
      };
      wrapped._juqrV61 = true;
      window.openModal = wrapped;
    }

    window.jwOpenPanelQrModal = function (ev, panelCode) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (ev && ev.preventDefault) ev.preventDefault();
      window.jadeOpenUnifiedQrCard(panelCode);
    };

    window.printPanelQrLabel = function () {
      window.jadeOpenUnifiedQrCard();
    };
  }

  // التقاط أي ضغطة على زر "بطاقة QR" في أي مكان بالصفحة حتى لو تم توليده ديناميكياً
  document.addEventListener("click", function (ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest("button, a, [role='button']") : null;
    if (!btn) return;
    if (btn.id && btn.id.startsWith("juqr-")) return;
    const txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
    const oc = btn.getAttribute("onclick") || "";
    if (
      txt.includes("بطاقة QR") ||
      txt === "QR Card" ||
      oc.includes("modal-panel-qr") ||
      oc.includes("jwOpenPanelQrModal")
    ) {
      ev.preventDefault();
      ev.stopPropagation();
      const m = oc.match(/jwOpenPanelQrModal\([^,]*,\s*['"]([^'"]+)['"]\)/);
      window.jadeOpenUnifiedQrCard(m && m[1] ? m[1] : undefined);
    }
  }, true);

  hijackAllQrTriggers();
  document.addEventListener("DOMContentLoaded", hijackAllQrTriggers);
  setTimeout(hijackAllQrTriggers, 400);
  setTimeout(hijackAllQrTriggers, 1200);
})();


/* === JADE BANNER PANEL NAME & CODE LIVE SYNC (V62) === */
(function () {
  function syncHubBannerTitle() {
    const hub = document.getElementById("panel-hub-view");
    if (!hub || hub.offsetParent === null) return;
    const st = (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.getState && window.__JADE_BRIDGE__.getState()) || null;
    const p = (st && st.activePanel) || window.__JADE_ACTIVE_PANEL__;
    if (!p || !p.panel_code) return;

    const brandEl = hub.querySelector(".panel-hub-brand");
    if (brandEl) brandEl.style.setProperty("display", "none", "important");

    const hEl = document.getElementById("hub-panel-heading");
    const sEl = document.getElementById("hub-panel-subname");
    const stamp = (p.panel_code || "") + "||" + (p.name || "");

    if (hEl && hEl.getAttribute("data-panel-stamp") !== stamp) {
      hEl.setAttribute("data-panel-stamp", stamp);
      const safeName = String(p.name || p.panel_code).replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const safeCode = String(p.panel_code).replace(/</g, "&lt;").replace(/>/g, "&gt;");
      hEl.style.setProperty("display", "block", "important");
      hEl.innerHTML = `${safeName}<span dir="ltr" style="display:none;">${safeCode}</span>`;

      if (sEl) {
        sEl.style.setProperty("display", "block", "important");
        sEl.innerHTML = `<button type="button" onclick="window.jadeJumpToPanelInTrTree && window.jadeJumpToPanelInTrTree()" title="اضغط لعرض موقع اللوحة في مخطط مسار المحول" style="cursor:pointer;display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,0.18);border:1.5px solid rgba(255,255,255,0.48);padding:6px 15px;border-radius:999px;font-size:13.5px;font-weight:800;color:#FFFFFF;font-family:inherit;box-shadow:0 3px 10px rgba(0,0,0,0.14);"><span>&#9889; كود اللوحة:</span><span dir="ltr" style="text-decoration:underline;text-underline-offset:3px;">${safeCode}</span><span style="font-size:11.5px;opacity:0.92;">&#8599;</span></button>`;
      }
    }
  }
  setInterval(syncHubBannerTitle, 350);
  document.addEventListener("click", () => setTimeout(syncHubBannerTitle, 80));
})();


/* === JADE JUMP FROM PANEL CODE TO TRANSFORMER SLD TREE & HIGHLIGHT (V63) === */
(function () {
  function injectHighlightCss() {
    if (document.getElementById("jade-sld-focus-css-v63")) return;
    const st = document.createElement("style");
    st.id = "jade-sld-focus-css-v63";
    st.textContent = `
      @keyframes jadeSldPulseV63 {
        0%, 100% { stroke: #FACC15; stroke-width: 4.5px; filter: drop-shadow(0 0 10px rgba(250, 204, 21, 0.95)); }
        50% { stroke: #F97316; stroke-width: 6px; filter: drop-shadow(0 0 18px rgba(249, 115, 22, 1)); }
      }
      g.jade-sld-target-focus-v63 > rect {
        animation: jadeSldPulseV63 0.95s ease-in-out 7 !important;
        stroke: #FACC15 !important;
        stroke-width: 4.5px !important;
      }
      .jade-tree-row-focus-v63 {
        outline: 3px solid #F97316 !important;
        background: #FFF7ED !important;
        box-shadow: 0 0 16px rgba(249, 115, 22, 0.35) !important;
      }
    `;
    document.head.appendChild(st);
  }

  function highlightNodeInsideSld(panelCode) {
    injectHighlightCss();
    const targetLower = String(panelCode || "").trim().toLowerCase();
    if (!targetLower) return false;

    // البحث داخل مخطط الـ SVG التفاعلي أولاً
    const groups = Array.from(document.querySelectorAll("#jade-sld-viewport-v39 g.jade-sld-node-group"));
    let matchedGroup = groups.find((g) => {
      const c1 = (g.getAttribute("data-panel-code") || "").trim().toLowerCase();
      const c2 = (g.getAttribute("data-display-code") || "").trim().toLowerCase();
      const oc = (g.getAttribute("onclick") || "").toLowerCase();
      return c1 === targetLower || c2 === targetLower || oc.includes("'" + targetLower + "'");
    });

    if (matchedGroup) {
      groups.forEach((g) => g.classList.remove("jade-sld-target-focus-v63"));
      matchedGroup.classList.add("jade-sld-target-focus-v63");

      // تمرير الـ Viewport أفقياً وعمودياً ليتوسط صندوق اللوحة الشاشة
      const vp = document.getElementById("jade-sld-viewport-v39");
      const rectEl = matchedGroup.querySelector("rect");
      if (vp && rectEl) {
        try {
          matchedGroup.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
        } catch (_) {}
        try {
          const gBox = rectEl.getBoundingClientRect();
          const vpBox = vp.getBoundingClientRect();
          vp.scrollLeft += (gBox.left + gBox.width / 2) - (vpBox.left + vpBox.width / 2);
          vp.scrollTop += (gBox.top + gBox.height / 2) - (vpBox.top + vpBox.height / 2);
        } catch (_) {}
      }

      // وكذلك تمييزها في القائمة الهندسية أسفل المخطط إن وجدت
      document.querySelectorAll("#tr-network-tree-box .tree-branch > div").forEach((row) => {
        const strong = row.querySelector("strong");
        if (strong && strong.textContent.trim().toLowerCase() === targetLower) {
          row.classList.add("jade-tree-row-focus-v63");
        } else {
          row.classList.remove("jade-tree-row-focus-v63");
        }
      });
      return true;
    }
    return false;
  }

  window.jadeJumpToPanelInTrTree = async function (explicitCode) {
    const st = (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.getState && window.__JADE_BRIDGE__.getState()) || null;
    const panels = (st && Array.isArray(st.panels)) ? st.panels : [];
    let p = null;
    if (explicitCode) {
      p = panels.find((x) => x && x.panel_code === explicitCode) || null;
    }
    if (!p) {
      p = (st && st.activePanel) || window.__JADE_ACTIVE_PANEL__;
    }
    if (!p || !p.panel_code) return;

    const trNum = Number(p.transformer_number) || 1;
    const code = p.panel_code;

    if (typeof window.openTransformerRoomModal === "function") {
      await window.openTransformerRoomModal(trNum);
    }

    if (typeof window.showToast === "function") {
      window.showToast("⚡ محول TR " + trNum + " — تحديد موقع اللوحة: " + code);
    }

    // محاولة التمرير والتظليل فور اكتمال رسم الـ SVG (حتى 12 محاولة خلال ثانيتين)
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      const ok = highlightNodeInsideSld(code);
      if (ok || tries >= 14) {
        clearInterval(timer);
      }
    }, 150);
  };
})();


