/* ============================================================================
 * JADE_CAIRO_PANELS — v147 Ultimate Speed, Photo Healer & Zero-False-Offline Engine
 * 1. Instant 0ms Local-First Panel, Feeding, Thresholds & Diagram Display.
 * 2. Zero False "⚠️ تعذر الوصول للسيرفر حالياً" Banners:
 *    - Only enters dead-tunnel mode after 2+ genuine Ngrok HTML/502/network failures.
 *    - Immediately hides any false red offline banner as soon as server responds!
 * 3. Global Panel Photo Auto-Healer:
 *    - Intercepts any broken <img> (/api/media/*, /image, qr.png) and reloads via
 *      fetch() with `ngrok-skip-browser-warning: 1` -> Blob ObjectURL!
 * 4. User-Interaction Bandwidth Priority: pauses background sync when user taps panels.
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__JADE_TURBO_V142_ACTIVE__) return;
  window.__JADE_TURBO_V142_ACTIVE__ = true;

  const BUILD_TAG = "v153_1798651911";
  const LS_OFFLINE_ME = "jade_armor_me_v143";
  const LS_ARMOR_TOAST = "jade_armor_notified_tag_v143";
  const FALSE_OFFLINE_RE = /تعذر\s*الوصول\s*للسيرفر|يعمل\s*بكامل\s*بياناته\s*المحفوظة\s*أوفلاين/;

  const TURBO_STATE = {
    lastServerFp: "",
    lastHeartbeatAt: 0,
    lastMutationAt: 0,
    lastBootstrapAt: 0,
    lastUserTapAt: 0,
    consecutiveDeadHits: 0,
    tunnelDeadUntil: 0,
    serverConfirmedOnline: true,
    swShellReady: false,
    dataReplicaReady: false,
    bootstrapPromise: null,
    meJson: null,
    thresholdsJson: null,
    lookupsJson: null,
    panelsListJson: null,
    transformersJson: null,
    panelsByCode: new Map(),
    panelsByQr: new Map(),
    diagramsByTr: new Map(),
    extraApiCache: new Map(),
    inflightGets: new Map(),
    idb: null
  };
  window.__JADE_TURBO_STATE_V142__ = TURBO_STATE;

  try {
    const savedMe = localStorage.getItem(LS_OFFLINE_ME) || localStorage.getItem("jade_cached_me_v128");
    if (savedMe && savedMe.indexOf("{") === 0) TURBO_STATE.meJson = savedMe;
  } catch (_) {}

  window.addEventListener("pointerdown", function () {
    TURBO_STATE.lastUserTapAt = Date.now();
  }, { passive: true });

  function markFrontendServerAlive() {
    TURBO_STATE.consecutiveDeadHits = 0;
    TURBO_STATE.tunnelDeadUntil = 0;
    TURBO_STATE.serverConfirmedOnline = true;
    hideFalseOfflineBanners();
  }

  function noteFrontendTunnelError() {
    TURBO_STATE.consecutiveDeadHits += 1;
    if (navigator.onLine === false || TURBO_STATE.consecutiveDeadHits >= 6) {
      TURBO_STATE.tunnelDeadUntil = Date.now() + 3000;
      TURBO_STATE.serverConfirmedOnline = false;
    }
  }

  function hideFalseOfflineBanners() {
    if (!TURBO_STATE.serverConfirmedOnline || navigator.onLine === false) return;
    try {
      const nodes = document.querySelectorAll("div, section, aside, p");
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (!el || el.children.length > 4) continue;
        const txt = (el.textContent || "").trim();
        if (txt && txt.length < 180 && FALSE_OFFLINE_RE.test(txt)) {
          el.style.setProperty("display", "none", "important");
        }
      }
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
   * PART 1: Smart setInterval Governor
   * ------------------------------------------------------------------------ */
  const _origSetInterval = window.setInterval.bind(window);

  function isSldModalVisible() {
    const svg = document.querySelector(".jade-sld-fs-modal:not(.hidden), #jade-sld-viewport-v39");
    return !!(svg && svg.offsetParent !== null);
  }

  window.setInterval = function (fn, delay) {
    const extraArgs = Array.prototype.slice.call(arguments, 2);
    const ms = Number(delay) || 0;
    if (typeof fn !== "function") return _origSetInterval.apply(window, arguments);

    const src = Function.prototype.toString.call(fn);

    if (/BarcodeDetector|jsQR|videoWidth|getImageData|qr.*scan|camera/i.test(src)) {
      return _origSetInterval.apply(window, arguments);
    }

    if (src.indexOf("updateLockedHeaderState") !== -1) {
      return _origSetInterval(function () {
        if (document.hidden) return;
        hideFalseOfflineBanners();
        try { fn.apply(this, extraArgs); } catch (_) {}
      }, 2000);
    }

    if (src.indexOf("syncHubBannerTitle") !== -1 || (ms > 0 && ms <= 450)) {
      return _origSetInterval(function () {
        if (document.hidden) return;
        try { fn.apply(this, extraArgs); } catch (_) {}
      }, Math.max(ms, 1800));
    }

    if (src.indexOf("installOpenTrInterceptor") !== -1) {
      setTimeout(function () { try { fn.apply(null, extraArgs); } catch (_) {} }, 200);
      return _origSetInterval(function () {
        if (document.hidden) return;
        try { fn.apply(this, extraArgs); } catch (_) {}
      }, 6000);
    }

    if (src.indexOf("pollEditingStatusAndSync") !== -1 || src.indexOf("editing-status") !== -1) {
      return _origSetInterval(function () {
        if (document.hidden || navigator.onLine === false || !isSldModalVisible()) return;
        try { fn.apply(this, extraArgs); } catch (_) {}
      }, 9000);
    }

    if (src.indexOf("checkServerBuild") !== -1 || src.indexOf("build-version") !== -1) {
      return _origSetInterval(function () {
        if (document.hidden || navigator.onLine === false) return;
        try { fn.apply(this, extraArgs); } catch (_) {}
      }, 60000);
    }

    if (
      /pollAdminLiveApprovals|runSilentSync|ops-notifications|portal-ping|pulse-v128|live-summary/i.test(src) ||
      (ms >= 2000 && ms < 25000 && /fetch|apiFetch|sync|poll|ping/i.test(src))
    ) {
      const targetMs = Math.max(ms, 30000);
      return _origSetInterval(function () {
        if (document.hidden || navigator.onLine === false) return;
        // Yield bandwidth for 5s while user is actively tapping/opening panels!
        if (Date.now() - TURBO_STATE.lastUserTapAt < 5000) return;
        try { fn.apply(this, extraArgs); } catch (_) {}
      }, targetMs);
    }

    return _origSetInterval.apply(window, arguments);
  };

  /* ------------------------------------------------------------------------
   * PART 2: Global Panel Photo Auto-Healer (Fixes broken <img> over Ngrok!)
   * ------------------------------------------------------------------------ */
  function installPhotoAutoHealer() {
    window.addEventListener("error", function (ev) {
      const img = ev && ev.target;
      if (!img || img.tagName !== "IMG") return;
      const rawSrc = img.getAttribute("src") || img.src || "";
      if (!rawSrc || rawSrc.indexOf("blob:") === 0 || rawSrc.indexOf("data:") === 0) return;
      if (!/\/api\/media\/|\/uploads\/|\/image|qr\.png|panel-qr/i.test(rawSrc)) return;

      const tries = Number(img.getAttribute("data-jade-heal-tries") || "0");
      if (tries >= 2) return;
      img.setAttribute("data-jade-heal-tries", String(tries + 1));

      setTimeout(function () {
        const hdrs = { "ngrok-skip-browser-warning": "1" };
        const tok = getStoredAuthToken();
        let healUrl = rawSrc;
        try {
          const u = new URL(rawSrc, window.location.origin);
          if (tok) {
            hdrs["Authorization"] = "Bearer " + tok;
            if (u.pathname.indexOf("/api/media/") === 0 || u.searchParams.has("token")) {
              u.searchParams.set("token", tok);
            }
          }
          healUrl = u.pathname + u.search;
        } catch (_) {}
        fetch(healUrl, { method: "GET", headers: hdrs, credentials: "same-origin" })
          .then(function (r) {
            const ct = (r && r.headers && r.headers.get("content-type") || "").toLowerCase();
            if (r && r.ok && ct.indexOf("image/") === 0) return r.blob();
            return null;
          })
          .then(function (blob) {
            if (blob && blob.size > 40) {
              const objUrl = URL.createObjectURL(blob);
              img.src = objUrl;
            }
          })
          .catch(function () {});
      }, 450 * (tries + 1));
    }, true);
  }
  installPhotoAutoHealer();

  /* ------------------------------------------------------------------------
   * v150: Universal Offline-First QR Matcher & 147-Panel QR Index
   * ------------------------------------------------------------------------ */
  function normalizeQrLookupKeyV150(raw) {
    return String(raw || "")
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
  }

  function compactAlnumKeyV150(raw) {
    return normalizeQrLookupKeyV150(raw).replace(/[^A-Z0-9\u0600-\u06FF]+/g, "");
  }

  function registerQrAliasV150(alias, panelObj) {
    const norm = normalizeQrLookupKeyV150(alias);
    if (!norm || !panelObj) return;
    TURBO_STATE.panelsByQr.set(norm, panelObj);
    TURBO_STATE.panelsByQr.set(String(alias).trim(), panelObj);
    const comp = compactAlnumKeyV150(norm);
    if (comp) TURBO_STATE.panelsByQr.set("COMP:" + comp, panelObj);
  }

  function indexPanelAllQrKeysV150(p) {
    if (!p || !p.panel_code) return;
    const code = String(p.panel_code).trim();
    registerQrAliasV150(code, p);
    registerQrAliasV150("JADE-QR:" + code, p);
    if (p.qr_code_value) registerQrAliasV150(p.qr_code_value, p);
    if (p.qr_code) registerQrAliasV150(p.qr_code, p);
    if (p.qr_serial_code) {
      registerQrAliasV150(p.qr_serial_code, p);
      registerQrAliasV150("JADE-QR:" + p.qr_serial_code, p);
    }
    // Also index LV PANEL 055 <-> LV PANEL 55 <-> 055 LV PANEL variants!
    const mNum = code.match(/^(.*?)\s*0*(\d+)$/);
    if (mNum && mNum[1]) {
      const base = mNum[1].trim().toUpperCase();
      const nInt = parseInt(mNum[2], 10);
      const pad3 = String(nInt).padStart(3, "0");
      registerQrAliasV150(base + " " + nInt, p);
      registerQrAliasV150(base + " " + pad3, p);
      registerQrAliasV150(pad3 + " " + base, p);
      registerQrAliasV150("JADE-QR:" + base + " " + nInt, p);
      registerQrAliasV150("JADE-QR:" + pad3 + " " + base, p);
    }
  }

  function extractTargetFromAnyQrPayloadV150(rawStr) {
    let s = String(rawStr || "").trim();
    if (!s) return "";
    if (s.charAt(0) === "{" && s.indexOf("}") !== -1) {
      try {
        const j = JSON.parse(s);
        const jc = j.qr_code_value || j.qr_value || j.panel_code || j.code || j.qr;
        if (jc) s = String(jc).trim();
      } catch (_) {}
    }
    const mJade = s.match(/JADE-QR:\s*([^\r\n|]+)/i);
    if (mJade) return "JADE-QR:" + mJade[1].trim();
    if (/^https?:\/\//i.test(s)) {
      try {
        const u = new URL(s);
        const qp = u.searchParams.get("qr") || u.searchParams.get("panel") || u.searchParams.get("code") || u.searchParams.get("panel_code");
        if (qp) return decodeURIComponent(qp).trim();
        const parts = u.pathname.split("/").filter(Boolean);
        if (parts.length) return decodeURIComponent(parts[parts.length - 1]).trim();
      } catch (_) {}
    }
    return s;
  }

  function findPanelOfflineByAnyQrV150(rawDecoded) {
    const target = extractTargetFromAnyQrPayloadV150(rawDecoded);
    if (!target) return null;
    const stripped = target.replace(/^JADE-QR:\s*/i, "").trim();

    for (const cand of [target, stripped, "JADE-QR:" + stripped]) {
      if (!cand) continue;
      const exact = TURBO_STATE.panelsByQr.get(cand)
        || TURBO_STATE.panelsByQr.get(normalizeQrLookupKeyV150(cand))
        || TURBO_STATE.panelsByCode.get(cand)
        || TURBO_STATE.panelsByQr.get("COMP:" + compactAlnumKeyV150(cand));
      if (exact && exact.panel_code) return exact;
    }

    // Fallback scan across window.state.panels & localStorage["jade_cached_panels"]
    const pools = [];
    if (window.state && Array.isArray(window.state.panels) && window.state.panels.length) pools.push(window.state.panels);
    if (TURBO_STATE.panelsByCode.size > 0) pools.push(Array.from(TURBO_STATE.panelsByCode.values()));
    try {
      const lsArr = JSON.parse(localStorage.getItem("jade_cached_panels") || "[]");
      if (Array.isArray(lsArr) && lsArr.length) pools.push(lsArr);
    } catch (_) {}

    const normStrip = normalizeQrLookupKeyV150(stripped);
    const compStrip = compactAlnumKeyV150(stripped);
    const normFull = normalizeQrLookupKeyV150(target);

    for (let pi = 0; pi < pools.length; pi++) {
      const arr = pools[pi];
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i];
        if (!p || !p.panel_code) continue;
        const pCodeNorm = normalizeQrLookupKeyV150(p.panel_code);
        const pQrNorm = normalizeQrLookupKeyV150(p.qr_code_value || p.qr_code || "");
        const pNameNorm = normalizeQrLookupKeyV150(p.panel_name || p.name || "");
        if (
          pCodeNorm === normStrip ||
          pQrNorm === normFull ||
          pQrNorm === normStrip ||
          (compStrip && compactAlnumKeyV150(p.panel_code) === compStrip) ||
          (normStrip.length >= 3 && pNameNorm === normStrip)
        ) {
          return TURBO_STATE.panelsByCode.get(p.panel_code) || p;
        }
      }
    }
    return null;
  }
  window.__JADE_FIND_PANEL_BY_QR_OFFLINE_V150__ = findPanelOfflineByAnyQrV150;

  /* ------------------------------------------------------------------------
   * v151: 18-Pass Offline/Online Phone Image QR Decoder (Screenshots, Stickers & Camera Photos)
   * - Uses FileReader DataURL (never revokes blob URL prematurely in Android WebView!)
   * - Caps BarcodeDetector at 550ms so offline Android WebView MLKit never hangs!
   * - Runs 4 full scales + 9 smart sub-crops + block-adaptive glare binarization + 90/180/270 rotations via jsQR!
   * ------------------------------------------------------------------------ */
  function loadFileAsDecodedImageV151(fileOrBlob) {
    return new Promise(function (resolve, reject) {
      if (!fileOrBlob) { reject(new Error("no_file")); return; }
      const finishWithSrc = function (srcStr, revokeFn) {
        const im = new Image();
        im.onload = function () {
          const done = function () { resolve({ img: im, cleanup: revokeFn || function () {} }); };
          if (typeof im.decode === "function") {
            im.decode().then(done, done);
          } else {
            done();
          }
        };
        im.onerror = function (e) {
          if (revokeFn) revokeFn();
          reject(e || new Error("img_load_err"));
        };
        im.src = srcStr;
      };

      try {
        const reader = new FileReader();
        reader.onload = function () {
          const res = String(reader.result || "");
          if (res.indexOf("data:") === 0) {
            finishWithSrc(res, null);
          } else {
            const u = URL.createObjectURL(fileOrBlob);
            finishWithSrc(u, function () { try { URL.revokeObjectURL(u); } catch (_) {} });
          }
        };
        reader.onerror = function () {
          const u = URL.createObjectURL(fileOrBlob);
          finishWithSrc(u, function () { try { URL.revokeObjectURL(u); } catch (_) {} });
        };
        reader.readAsDataURL(fileOrBlob);
      } catch (_) {
        const u = URL.createObjectURL(fileOrBlob);
        finishWithSrc(u, function () { try { URL.revokeObjectURL(u); } catch (_) {} });
      }
    });
  }

  function tryNativeBarcodeDetectorWithTimeoutV151(det, source, timeoutMs) {
    if (!det) return Promise.resolve("");
    return new Promise(function (resolve) {
      let settled = false;
      const timer = setTimeout(function () {
        if (!settled) { settled = true; resolve(""); }
      }, timeoutMs || 550);
      try {
        det.detect(source).then(function (codes) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (codes && codes.length && codes[0] && codes[0].rawValue) {
            resolve(String(codes[0].rawValue).trim());
          } else {
            resolve("");
          }
        }).catch(function () {
          if (!settled) { settled = true; clearTimeout(timer); resolve(""); }
        });
      } catch (_) {
        if (!settled) { settled = true; clearTimeout(timer); resolve(""); }
      }
    });
  }

  function tryJsQrOnCanvasWithAdaptiveThresholdV151(ctx, w, h) {
    if (typeof window.jsQR !== "function" || w < 16 || h < 16) return "";
    let imgData;
    try {
      imgData = ctx.getImageData(0, 0, w, h);
    } catch (_) {
      return "";
    }
    const rawHit = window.jsQR(imgData.data, w, h, { inversionAttempts: "attemptBoth" });
    if (rawHit && rawHit.data && String(rawHit.data).trim()) {
      return String(rawHit.data).trim();
    }

    // Block-adaptive 8x8 local threshold pass (defeats shadows, flashlight glare & grey backgrounds!)
    const src = imgData.data;
    const bw = new Uint8ClampedArray(src.length);
    const gx = 8, gy = 8;
    const cellW = Math.max(1, Math.ceil(w / gx));
    const cellH = Math.max(1, Math.ceil(h / gy));
    const sums = new Float64Array(gx * gy);
    const cnts = new Int32Array(gx * gy);

    for (let y = 0; y < h; y++) {
      const cy = Math.min(gy - 1, (y / cellH) | 0);
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x++) {
        const cx = Math.min(gx - 1, (x / cellW) | 0);
        const p = rowOff + x * 4;
        const lum = src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114;
        const bi = cy * gx + cx;
        sums[bi] += lum;
        cnts[bi] += 1;
      }
    }
    const thresh = new Float64Array(gx * gy);
    for (let i = 0; i < gx * gy; i++) {
      const mean = cnts[i] > 0 ? (sums[i] / cnts[i]) : 128;
      thresh[i] = Math.max(55, Math.min(215, mean * 0.91));
    }

    for (let y = 0; y < h; y++) {
      const cy = Math.min(gy - 1, (y / cellH) | 0);
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x++) {
        const cx = Math.min(gx - 1, (x / cellW) | 0);
        const p = rowOff + x * 4;
        const lum = src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114;
        const v = lum < thresh[cy * gx + cx] ? 0 : 255;
        bw[p] = v;
        bw[p + 1] = v;
        bw[p + 2] = v;
        bw[p + 3] = 255;
      }
    }
    const bwHit = window.jsQR(bw, w, h, { inversionAttempts: "attemptBoth" });
    if (bwHit && bwHit.data && String(bwHit.data).trim()) {
      return String(bwHit.data).trim();
    }
    return "";
  }

  async function ensureJsQrLoadedV151() {
    if (typeof window.jsQR === "function") return true;
    return await new Promise(function (resolve) {
      try {
        const s = document.createElement("script");
        s.src = "/static/js/vendor/jsqr.min.js";
        s.onload = function () { resolve(typeof window.jsQR === "function"); };
        s.onerror = function () { resolve(false); };
        document.head.appendChild(s);
      } catch (_) { resolve(false); }
    });
  }

  async function decodeQrFileUltraV151(fileOrBlob) {
    await ensureJsQrLoadedV151();
    let loaded = null;
    try {
      loaded = await loadFileAsDecodedImageV151(fileOrBlob);
      const img = loaded.img;
      const origW = img.naturalWidth || img.width || 0;
      const origH = img.naturalHeight || img.height || 0;
      if (!origW || !origH) return "";

      let det = null;
      if ("BarcodeDetector" in window) {
        try { det = new BarcodeDetector({ formats: ["qr_code"] }); } catch (_) { det = null; }
      }

      // Quick 500ms-max native check first (never hangs offline!)
      if (det) {
        const fastNative = await tryNativeBarcodeDetectorWithTimeoutV151(det, img, 500);
        if (fastNative) return fastNative;
      }

      const cv = document.createElement("canvas");
      const ctx = cv.getContext("2d", { willReadFrequently: true });
      ctx.imageSmoothingEnabled = true;

      const drawCropAndScan = async function (sx, sy, sw, sh, targetMaxDim, checkNative) {
        if (sw < 16 || sh < 16) return "";
        const scale = Math.min(1.5, targetMaxDim / Math.max(sw, sh));
        const dw = Math.max(24, Math.round(sw * scale));
        const dh = Math.max(24, Math.round(sh * scale));
        const pad = 28;
        cv.width = dw + pad * 2;
        cv.height = dh + pad * 2;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, sx, sy, sw, sh, pad, pad, dw, dh);
        const jsHit = tryJsQrOnCanvasWithAdaptiveThresholdV151(ctx, cv.width, cv.height);
        if (jsHit) return jsHit;
        if (checkNative && det) {
          const natHit = await tryNativeBarcodeDetectorWithTimeoutV151(det, cv, 350);
          if (natHit) return natHit;
        }
        return "";
      };

      // Group 1: Full-frame multi-scale passes (handles standard QR images & stickers!)
      for (const maxD of [960, 1450, 620, 2000]) {
        const hit = await drawCropAndScan(0, 0, origW, origH, maxD, maxD === 960);
        if (hit) return hit;
      }

      // Group 2: 9 Smart Sub-Crops (handles phone screenshots of QR modals, Pro Stickers & distant panel-door photos!)
      const crops = [
        [0.18, 0.18, 0.64, 0.64], // Center 64%
        [0.28, 0.28, 0.44, 0.44], // Tight center 44% (distant camera shot)
        [0.14, 0.10, 0.72, 0.54], // Upper-middle (QR modal & Pro Sticker QR zone!)
        [0.14, 0.34, 0.72, 0.54], // Lower-middle
        [0.18, 0.03, 0.64, 0.46], // Top zone
        [0.00, 0.00, 0.62, 0.62], // Top-left quadrant
        [0.38, 0.00, 0.62, 0.62], // Top-right quadrant
        [0.00, 0.38, 0.62, 0.62], // Bottom-left quadrant
        [0.38, 0.38, 0.62, 0.62]  // Bottom-right quadrant
      ];
      for (let i = 0; i < crops.length; i++) {
        const c = crops[i];
        const hit = await drawCropAndScan(
          Math.round(origW * c[0]),
          Math.round(origH * c[1]),
          Math.round(origW * c[2]),
          Math.round(origH * c[3]),
          820,
          i < 3
        );
        if (hit) return hit;
      }

      // Group 3: 90 / 180 / 270 degree rotation passes (sideways camera photos!)
      const rotMax = 880;
      const rScale = Math.min(1, rotMax / Math.max(origW, origH));
      const rw = Math.max(24, Math.round(origW * rScale));
      const rh = Math.max(24, Math.round(origH * rScale));
      const rPad = 24;
      for (const deg of [90, 180, 270]) {
        const swap = deg === 90 || deg === 270;
        cv.width = (swap ? rh : rw) + rPad * 2;
        cv.height = (swap ? rw : rh) + rPad * 2;
        ctx.save();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.translate(cv.width / 2, cv.height / 2);
        ctx.rotate((deg * Math.PI) / 180);
        ctx.drawImage(img, -rw / 2, -rh / 2, rw, rh);
        ctx.restore();
        const rHit = tryJsQrOnCanvasWithAdaptiveThresholdV151(ctx, cv.width, cv.height);
        if (rHit) return rHit;
      }

      return "";
    } finally {
      if (loaded && loaded.cleanup) loaded.cleanup();
    }
  }
  window.__JADE_DECODE_QR_FILE_V151__ = decodeQrFileUltraV151;

  /* ------------------------------------------------------------------------
   * v152: In-App Instant WebRTC Camera Capture (Works directly inside WebView!)
   * ------------------------------------------------------------------------ */
  window.jadeOpenLiveWebRtcSnapV152 = async function (onCaptureBlobAndDataUrl) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (typeof window.showToast === "function") window.showToast("الكاميرا المباشرة غير متاحة — استخدم زر اختيار صورة");
      return;
    }
    let stream = null;
    const ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:100050;background:#050B16;display:flex;flex-direction:column;justify-content:space-between;direction:rtl;";
    ov.innerHTML = `
      <div style="padding:16px;display:flex;justify-content:space-between;align-items:center;color:#FFF;background:rgba(0,0,0,0.6);z-index:2;">
        <strong style="font-size:15px;">&#128248; تصوير القاطع / اللوحة مباشرة</strong>
        <button type="button" id="jade-wrtc-close-v152" style="background:rgba(255,255,255,0.18);color:#FFF;border:none;border-radius:999px;padding:7px 14px;font-weight:800;cursor:pointer;">إغلاق &#10005;</button>
      </div>
      <video id="jade-wrtc-vid-v152" autoplay playsinline muted style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1;"></video>
      <div style="padding:20px;display:flex;justify-content:center;align-items:center;background:rgba(0,0,0,0.65);z-index:2;">
        <button type="button" id="jade-wrtc-snap-v152" style="background:#EA6A15;color:#FFF;border:3px solid #FFF;border-radius:999px;padding:12px 28px;font-size:15px;font-weight:900;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,0.45);">&#128247; التقاط الصورة الآن</button>
      </div>
    `;
    document.body.appendChild(ov);
    const cleanup = function () {
      if (stream) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (_) {}
        stream = null;
      }
      if (ov.parentNode) ov.parentNode.removeChild(ov);
    };
    ov.querySelector("#jade-wrtc-close-v152").onclick = cleanup;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } }
      });
      const vid = ov.querySelector("#jade-wrtc-vid-v152");
      vid.srcObject = stream;
      await vid.play();
      ov.querySelector("#jade-wrtc-snap-v152").onclick = function () {
        const vw = vid.videoWidth || 1280;
        const vh = vid.videoHeight || 960;
        const maxD = 1280;
        const sc = Math.min(1, maxD / Math.max(vw, vh));
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(vw * sc));
        cv.height = Math.max(1, Math.round(vh * sc));
        const ctx = cv.getContext("2d");
        ctx.drawImage(vid, 0, 0, cv.width, cv.height);
        const dataUrl = cv.toDataURL("image/jpeg", 0.84);
        cv.toBlob(function (blob) {
          cleanup();
          if (typeof onCaptureBlobAndDataUrl === "function") {
            onCaptureBlobAndDataUrl({ blob: blob, dataUrl: dataUrl, mimeType: "image/jpeg" });
          }
        }, "image/jpeg", 0.84);
      };
    } catch (_) {
      cleanup();
      if (typeof window.showToast === "function") window.showToast("تعذر فتح الكاميرا المباشرة — استخدم زر اختيار صورة");
    }
  };



  function buildLocalQrMetaJsonV150(searchStr) {
    try {
      const sp = new URLSearchParams(searchStr || "");
      const code = (sp.get("code") || sp.get("panel_code") || "").trim();
      if (!code) return null;
      const p = findPanelOfflineByAnyQrV150(code);
      if (!p || !p.panel_code) return null;
      const trNum = p.transformer_number || (String(p.transformer_room || "").match(/(\d+)/) || [])[1] || 1;
      const loc = [p.hall, p.floor, p.department].map(function (x) { return String(x || "").trim(); }).filter(Boolean).join(" • ");
      return JSON.stringify({
        ok: true,
        panel_code: p.panel_code,
        name: p.panel_name || p.name || p.panel_code,
        qr_value: p.qr_code_value || p.qr_code || ("JADE-QR:" + p.panel_code),
        transformer_number: Number(trNum) || 1,
        transformer_label: "TR " + (Number(trNum) || 1),
        location: loc || (p.location || ""),
        main_breaker_rating: p.main_breaker_rating || ""
      });
    } catch (_) {
      return null;
    }
  }


  function syncTokenToServiceWorkerV149(tok) {
    const clean = String(tok || "").trim();
    if (!clean || clean === "undefined" || clean === "null") return;
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "JADE_SET_AUTH_TOKEN_V149", token: clean });
      }
    } catch (_) {}
  }

  let _photoPrewarmStartedV149 = false;
  function scheduleIdlePhotoPrewarmV149() {
    if (_photoPrewarmStartedV149) return;
    _photoPrewarmStartedV149 = true;
    setTimeout(async function () {
      try {
        if (navigator.onLine === false || !window.caches) return;
        const tok = getStoredAuthToken();
        if (!tok) return;
        syncTokenToServiceWorkerV149(tok);
        const mCache = await caches.open("jade-pwa-media-v147");
        const urls = [];
        const seen = new Set();
        TURBO_STATE.panelsByCode.forEach(function (p) {
          const phs = (p && Array.isArray(p.panel_photos)) ? p.panel_photos : [];
          phs.forEach(function (ph) {
            const u = ph && ph.url ? String(ph.url).split("?")[0].trim() : "";
            if (u && u.indexOf("/api/media/") === 0 && !seen.has(u)) {
              seen.add(u);
              urls.push(u);
            }
          });
          const brks = (p && Array.isArray(p.outgoing_breakers)) ? p.outgoing_breakers : [];
          brks.forEach(function (b) {
            if (b && b.media_id) {
              const u2 = "/api/media/" + String(b.media_id).trim();
              if (!seen.has(u2)) { seen.add(u2); urls.push(u2); }
            }
          });
        });
        for (let i = 0; i < urls.length; i++) {
          if (navigator.onLine === false) break;
          // Yield completely whenever user is actively tapping
          while (Date.now() - TURBO_STATE.lastUserTapAt < 4000) {
            await new Promise(function (r) { setTimeout(r, 1500); });
          }
          const pathOnly = urls[i];
          const hit = await mCache.match(pathOnly);
          if (hit) continue;
          try {
            const r = await fetch(pathOnly + "?token=" + encodeURIComponent(tok), {
              method: "GET",
              headers: { "Authorization": "Bearer " + tok, "ngrok-skip-browser-warning": "1" },
              credentials: "same-origin"
            });
            const ct = (r && r.headers && r.headers.get("content-type") || "").toLowerCase();
            if (r && r.ok && ct.indexOf("image/") === 0) {
              await mCache.put(pathOnly, r.clone());
            }
          } catch (_) {}
          await new Promise(function (r) { setTimeout(r, 350); });
        }
      } catch (_) {}
    }, 3200);
  }


  /* ------------------------------------------------------------------------
   * PART 3: Persistent IndexedDB Offline & Instant-Open Vault
   * ------------------------------------------------------------------------ */
  const IDB_NAME = "jade_turbo_cache_v142";
  const IDB_STORE = "kv";

  function openTurboIdb() {
    if (TURBO_STATE.idb) return Promise.resolve(TURBO_STATE.idb);
    if (!window.indexedDB) return Promise.resolve(null);
    return new Promise(function (resolve) {
      try {
        const req = window.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function () {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
        };
        req.onsuccess = function () { TURBO_STATE.idb = req.result; resolve(TURBO_STATE.idb); };
        req.onerror = function () { resolve(null); };
      } catch (_) { resolve(null); }
    });
  }

  function saveSnapshotToIdb(snap) {
    openTurboIdb().then(function (db) {
      if (!db) return;
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(snap, "bootstrap_v147");
      } catch (_) {}
    });
  }

  function hydrateFromIdb() {
    return openTurboIdb().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(IDB_STORE, "readonly");
          const store = tx.objectStore(IDB_STORE);
          const req = store.get("bootstrap_v147");
          req.onsuccess = function () {
            if (req.result && !TURBO_STATE.panelsListJson) {
              ingestBootstrapPayload(req.result, false);
              resolve();
            } else {
              const reqOld = store.get("bootstrap_v143");
              reqOld.onsuccess = function () {
                if (reqOld.result && !TURBO_STATE.panelsListJson) ingestBootstrapPayload(reqOld.result, false);
                resolve();
              };
              reqOld.onerror = function () { resolve(); };
            }
          };
          req.onerror = function () { resolve(); };
        } catch (_) { resolve(); }
      });
    });
  }

  function clearVolatileMemoryOnly() {
    TURBO_STATE.panelsListJson = null;
    TURBO_STATE.transformersJson = null;
    TURBO_STATE.extraApiCache.clear();
  }

  function ingestPanelsArray(arr) {
    if (!Array.isArray(arr) || !arr.length) return;
    TURBO_STATE.panelsListJson = JSON.stringify(arr);
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      if (p && p.panel_code) {
        const code = String(p.panel_code).trim();
        const prev = TURBO_STATE.panelsByCode.get(code);
        const merged = (prev && prev.recent_inspections && !p.recent_inspections)
          ? Object.assign({}, prev, p)
          : p;
        TURBO_STATE.panelsByCode.set(code, merged);
        indexPanelAllQrKeysV150(merged);
      }
    }
    // Persist lightweight 147-panel index in localStorage["jade_cached_panels"] for offline QR scanners!
    try {
      const lightQrList = Array.from(TURBO_STATE.panelsByCode.values()).map(function (p) {
        return {
          panel_code: p.panel_code,
          name: p.name || p.panel_name || "",
          panel_name: p.panel_name || p.name || "",
          qr_code_value: p.qr_code_value || p.qr_code || ("JADE-QR:" + p.panel_code),
          transformer_number: p.transformer_number || 1,
          hall: p.hall || "",
          floor: p.floor || "",
          department: p.department || "",
          main_breaker_rating: p.main_breaker_rating || ""
        };
      });
      if (lightQrList.length) localStorage.setItem("jade_cached_panels", JSON.stringify(lightQrList));
    } catch (_) {}
    // Keep window.state.panels synchronized in-place so UI renders with 0 delay!
    try {
      if (window.state && Array.isArray(window.state.panels) && window.state.panels.length === 0) {
        window.state.panels = arr.slice();
      }
    } catch (_) {}
    TURBO_STATE.dataReplicaReady = true;
    maybeNotifyOfflineArmorReady();
  }

  function saveOfflineMe(meObj) {
    if (!meObj || typeof meObj !== "object" || (!meObj.id && !meObj.username && !meObj.user)) return;
    const s = JSON.stringify(meObj);
    TURBO_STATE.meJson = s;
    try { localStorage.setItem(LS_OFFLINE_ME, s); } catch (_) {}
  }

  function ingestBootstrapPayload(data, persist) {
    if (!data || typeof data !== "object") return;
    if (data.state_fp) TURBO_STATE.lastServerFp = String(data.state_fp);
    if (data.me) saveOfflineMe(data.me);
    if (data.thresholds) TURBO_STATE.thresholdsJson = JSON.stringify(data.thresholds);
    if (data.lookups) TURBO_STATE.lookupsJson = JSON.stringify(data.lookups);
    if (Array.isArray(data.panels) && data.panels.length) ingestPanelsArray(data.panels);
    if (Array.isArray(data.transformers) && data.transformers.length) {
      TURBO_STATE.transformersJson = JSON.stringify(data.transformers);
    }
    if (data.diagrams && typeof data.diagrams === "object") {
      Object.keys(data.diagrams).forEach(function (k) {
        if (data.diagrams[k]) TURBO_STATE.diagramsByTr.set(String(k), JSON.stringify(data.diagrams[k]));
      });
    }
    TURBO_STATE.lastBootstrapAt = Date.now();
    if (persist && Array.isArray(data.panels) && data.panels.length) {
      const diagObjs = {};
      TURBO_STATE.diagramsByTr.forEach(function (val, key) {
        try { diagObjs[key] = JSON.parse(val); } catch (_) {}
      });
      saveSnapshotToIdb({
        state_fp: TURBO_STATE.lastServerFp,
        me: data.me || (TURBO_STATE.meJson ? JSON.parse(TURBO_STATE.meJson) : null),
        thresholds: data.thresholds || null,
        lookups: data.lookups || null,
        panels: data.panels,
        transformers: data.transformers || [],
        diagrams: Object.keys(diagObjs).length ? diagObjs : (data.diagrams || {}),
        ts: Date.now()
      });
      TURBO_STATE.dataReplicaReady = true;
      maybeNotifyOfflineArmorReady();
    }
  }

  const idbHydratePromise = hydrateFromIdb();

  function maybeNotifyOfflineArmorReady() {
    if (!TURBO_STATE.swShellReady || !TURBO_STATE.dataReplicaReady) return;
    try {
      if (localStorage.getItem(LS_ARMOR_TOAST) === BUILD_TAG) return;
      localStorage.setItem(LS_ARMOR_TOAST, BUILD_TAG);
    } catch (_) {}
  }

  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener("message", function (ev) {
      if (ev && ev.data && ev.data.type === "JADE_OFFLINE_ARMOR_READY_V143") {
        TURBO_STATE.swShellReady = true;
        maybeNotifyOfflineArmorReady();
      }
    });
  }

  /* ------------------------------------------------------------------------
   * PART 4: 0ms Local-First Fetch Engine + False-Offline Prevention
   * ------------------------------------------------------------------------ */
  function makeJsonResponse(jsonStr, sourceTag) {
    return new Response(jsonStr, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "X-Jade-Build": BUILD_TAG,
        "X-Jade-Turbo-V147": sourceTag
      }
    });
  }

  const LS_OFFLINE_TOKEN_V153 = "jade_armor_token_v153";
  const LS_AUTH_ACTIVE_V153 = "jade_auth_session_active_v153";

  function hasActiveAuthSessionFlagV153() {
    try {
      if (getStoredAuthToken()) return true;
      if (localStorage.getItem(LS_AUTH_ACTIVE_V153) === "1" && TURBO_STATE.meJson) return true;
    } catch (_) {}
    return false;
  }
  window.__JADE_HAS_ACTIVE_SESSION_V153__ = hasActiveAuthSessionFlagV153;

  function getStoredAuthToken() {
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        const bs = window.__JADE_BRIDGE__.getState();
        if (bs && bs.token && String(bs.token).trim().length > 10 && String(bs.token) !== "null" && String(bs.token) !== "undefined") {
          return String(bs.token).trim();
        }
      }
      if (window.state && window.state.token && String(window.state.token).trim().length > 10 && String(window.state.token) !== "null" && String(window.state.token) !== "undefined") {
        return String(window.state.token).trim();
      }
      const priorityKeys = ["jade_token", "token", "auth_token", "jade_auth_token", "jade_session_token_v128", LS_OFFLINE_TOKEN_V153];
      for (let pi = 0; pi < priorityKeys.length; pi++) {
        const pv = (localStorage.getItem(priorityKeys[pi]) || "").trim();
        if (pv && pv !== "null" && pv !== "undefined" && pv.length > 10 && pv.indexOf("{") !== 0 && pv.indexOf("[") !== 0) {
          return pv;
        }
      }
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (k === LS_OFFLINE_TOKEN_V153) continue;
        if (/token|session|auth/i.test(k) && !/notified|toast|fp|sig|me/i.test(k)) {
          const v = (localStorage.getItem(k) || "").trim();
          if (!v || v === "null" || v === "undefined") continue;
          if (v.indexOf("{") === 0) {
            try {
              const parsed = JSON.parse(v);
              const jt = parsed && (parsed.token || parsed.session_token || parsed.access_token);
              if (jt && String(jt).trim().length > 10) return String(jt).trim();
            } catch (_) {}
          } else if (v.length > 12 && v.indexOf("[") !== 0) {
            return v;
          }
        }
      }
    } catch (_) {}
    return "";
  }
  window.__JADE_GET_STORED_AUTH_TOKEN_V153__ = getStoredAuthToken;

  function purgeAllAuthStorageV153() {
    TURBO_STATE.meJson = null;
    try {
      const rmKeys = [LS_OFFLINE_ME, LS_OFFLINE_TOKEN_V153, LS_AUTH_ACTIVE_V153, "jade_cached_me_v128", "jade_token", "token", "auth_token", "jade_auth_token", "jade_session_token_v128"];
      for (let i = 0; i < rmKeys.length; i++) localStorage.removeItem(rmKeys[i]);
      for (let j = localStorage.length - 1; j >= 0; j--) {
        const k = localStorage.key(j) || "";
        if (/token|session_token/i.test(k)) localStorage.removeItem(k);
      }
    } catch (_) {}
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "JADE_SET_AUTH_TOKEN_V149", token: "" });
      }
    } catch (_) {}
    try {
      document.documentElement.setAttribute("data-jade-unauth-v153", "1");
      if (document.body) document.body.setAttribute("data-jade-unauth-v153", "1");
      if (typeof window.__JADE_SYNC_AUTH_GATE_V153__ === "function") window.__JADE_SYNC_AUTH_GATE_V153__();
    } catch (_) {}
  }
  window.__JADE_PURGE_AUTH_V153__ = purgeAllAuthStorageV153;

  function captureLoginSuccessV153(payloadObj) {
    if (!payloadObj || typeof payloadObj !== "object") return;
    try { localStorage.setItem(LS_AUTH_ACTIVE_V153, "1"); } catch (_) {}
    const tokVal = String(payloadObj.token || payloadObj.session_token || payloadObj.access_token || "").trim();
    if (tokVal && tokVal.length > 10 && tokVal !== "null" && tokVal !== "undefined") {
      try { localStorage.setItem(LS_OFFLINE_TOKEN_V153, tokVal); } catch (_) {}
      syncTokenToServiceWorkerV149(tokVal);
    }
    const uObj = payloadObj.user || payloadObj.me || ((payloadObj.id || payloadObj.username) ? payloadObj : null);
    if (uObj && typeof uObj === "object" && (uObj.id || uObj.username)) {
      const dualShape = payloadObj.user ? Object.assign({}, uObj, { ok: true, user: uObj }) : Object.assign({}, uObj, { user: uObj });
      saveOfflineMe(dualShape);
    }
    setTimeout(function () {
      if (typeof window.__JADE_SYNC_AUTH_GATE_V153__ === "function") window.__JADE_SYNC_AUTH_GATE_V153__();
    }, 0);
  }
  const _origSaveOfflineMeV147 = saveOfflineMe;
  saveOfflineMe = function (meObj) {
    _origSaveOfflineMeV147(meObj);
    if (TURBO_STATE.meJson) {
      try { localStorage.setItem(LS_AUTH_ACTIVE_V153, "1"); } catch (_) {}
    }
  };
  window.__JADE_SAVE_OFFLINE_ME_V153__ = saveOfflineMe;

  function isRealServerResponse(res, pathname) {
    if (!res) return false;
    if (res.headers && res.headers.get("X-Jade-SW-Offline") === "1") return false;
    if (res.headers && res.headers.get("X-Jade-Build")) return true;
    if (res.headers && res.headers.get("X-Jade-Local-Replica")) return true;
    if (res.status === 502 || res.status === 503 || res.status === 504) return false;
    const ct = (res.headers && res.headers.get("content-type") || "").toLowerCase();
    // Genuine Flask API responses are application/json or image/*, NEVER Ngrok text/html!
    if (pathname.indexOf("/api/") === 0) {
      return ct.indexOf("application/json") !== -1 || ct.indexOf("image/") !== -1 || ct.indexOf("text/csv") !== -1;
    }
    return !ct.includes("text/html") || res.ok;
  }

  function lookupInstantMemoryHit(path, searchStr) {
    if (path === "/api/panels" && !searchStr) {
      if (TURBO_STATE.panelsListJson) return TURBO_STATE.panelsListJson;
      if (TURBO_STATE.panelsByCode.size > 0) return JSON.stringify(Array.from(TURBO_STATE.panelsByCode.values()));
    }
    if (path === "/api/transformers" && !searchStr && TURBO_STATE.transformersJson) {
      return TURBO_STATE.transformersJson;
    }
    if ((path === "/api/thresholds" || path === "/api/admin/thresholds") && TURBO_STATE.thresholdsJson) {
      return TURBO_STATE.thresholdsJson;
    }
    if (path === "/api/lookups/panel-fields-v57" && TURBO_STATE.lookupsJson) {
      return TURBO_STATE.lookupsJson;
    }
    const trMatch = path.match(/^\/api\/transformers\/([1-6])\/diagram$/);
    if (trMatch && TURBO_STATE.diagramsByTr.has(trMatch[1])) {
      return TURBO_STATE.diagramsByTr.get(trMatch[1]);
    }
    if (path.indexOf("/api/panels/scan/") === 0) {
      let qrRaw = path.slice("/api/panels/scan/".length);
      try { qrRaw = decodeURIComponent(qrRaw); } catch (_) {}
      const hitQr = findPanelOfflineByAnyQrV150(qrRaw);
      if (hitQr) return JSON.stringify(hitQr);
    }
    if (path === "/api/v124/panel-qr-meta") {
      const cachedMeta = TURBO_STATE.extraApiCache.get(path + (searchStr || ""));
      if (cachedMeta) return cachedMeta;
      const synthMeta = buildLocalQrMetaJsonV150(searchStr);
      if (synthMeta) return synthMeta;
    }
    if (path === "/api/panels/next-qr-serial" && (navigator.onLine === false || Date.now() < TURBO_STATE.tunnelDeadUntil)) {
      const nextNum = Math.max(148, TURBO_STATE.panelsByCode.size + 1);
      const nextCode = "LV PANEL " + nextNum;
      return JSON.stringify({ ok: true, serial_number: nextNum, qr_serial_code: nextCode, qr_value: "JADE-QR:" + nextCode });
    }
    if (
      path.indexOf("/api/panels/") === 0 &&
      path.indexOf("/api/panels/scan/") !== 0 &&
      path.indexOf("/api/panels/hierarchy-") !== 0 &&
      path.indexOf("/api/panels/next-") !== 0 &&
      !path.endsWith("/qr.png")
    ) {
      if (path.indexOf("/spec-thresholds") !== -1) {
        return TURBO_STATE.extraApiCache.get(path) || null;
      }
      const seg = path.slice("/api/panels/".length);
      if (seg && seg.indexOf("/") === -1) {
        let pCode = seg;
        try { pCode = decodeURIComponent(seg); } catch (_) {}
        const pObj = TURBO_STATE.panelsByCode.get(pCode) || findPanelOfflineByAnyQrV150(pCode);
        if (pObj) return JSON.stringify(pObj);
      }
    }
    if (
      path.indexOf("/api/v124/panel-qr-meta") === 0 ||
      (path.indexOf("/api/transformers/") === 0 && path.endsWith("/feeder-options")) ||
      path === "/api/panels/hierarchy-options-v86"
    ) {
      return TURBO_STATE.extraApiCache.get(path + (searchStr || "")) || null;
    }
    return null;
  }

  function lookupOfflineOnlyFallback(path, searchStr) {
    const mem = lookupInstantMemoryHit(path, searchStr);
    if (mem) return makeJsonResponse(mem, "OFFLINE-MEM");
    if (path === "/api/auth/me") {
      if (hasActiveAuthSessionFlagV153() && TURBO_STATE.meJson) {
        return makeJsonResponse(TURBO_STATE.meJson, "OFFLINE-ME");
      }
      return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json; charset=utf-8", "X-Jade-Build": BUILD_TAG }
      });
    }
    if (path === "/api/approvals/live-summary") {
      return makeJsonResponse(JSON.stringify({ pending_count: 0, offline: true }), "OFFLINE-SUMMARY");
    }
    if (path === "/api/transformers/editing-status") {
      return makeJsonResponse(JSON.stringify({ editors: {}, offline: true }), "OFFLINE-EDITORS");
    }
    return null;
  }

  let _fetchTurboInstalled = false;
  function installFetchTurboWrapper() {
    if (_fetchTurboInstalled) return;
    _fetchTurboInstalled = true;
    const baseFetch = window.fetch.bind(window);

    function backgroundRefreshBootstrap(authHeader) {
      if (navigator.onLine === false) return Promise.resolve();
      if (TURBO_STATE.bootstrapPromise) return TURBO_STATE.bootstrapPromise;
      const hdrs = {
        "X-Jade-Bypass-Cache": "1",
        "ngrok-skip-browser-warning": "1",
        "Accept": "application/json"
      };
      const tok = authHeader || (getStoredAuthToken() ? "Bearer " + getStoredAuthToken() : "");
      if (tok) hdrs["Authorization"] = tok;

      TURBO_STATE.bootstrapPromise = baseFetch("/api/sync/bootstrap-fast-v142", {
        method: "GET",
        headers: hdrs,
        credentials: "same-origin"
      })
        .then(function (r) {
          if (r && r.ok && isRealServerResponse(r, "/api/sync/bootstrap-fast-v142")) {
            markFrontendServerAlive();
            return r.json();
          }
          return null;
        })
        .then(function (d) {
          if (d && d.ok) ingestBootstrapPayload(d, true);
        })
        .catch(function () {})
        .finally(function () {
          TURBO_STATE.bootstrapPromise = null;
        });
      return TURBO_STATE.bootstrapPromise;
    }

    function backgroundRevalidateSingle(urlStr, path, searchStr, initObj) {
      if (navigator.onLine === false || Date.now() < TURBO_STATE.tunnelDeadUntil) return;
      const hdrs = new Headers((initObj && initObj.headers) || {});
      hdrs.set("X-Jade-Bypass-Cache", "1");
      hdrs.set("ngrok-skip-browser-warning", "1");
      baseFetch(urlStr, Object.assign({}, initObj || {}, { headers: hdrs }))
        .then(function (r) {
          if (r && r.ok && isRealServerResponse(r, path)) {
            markFrontendServerAlive();
            return r.text();
          }
          return null;
        })
        .then(function (txt) {
          if (!txt) return;
          recordFreshGetText(path, searchStr, txt);
        })
        .catch(function () {});
    }

    function recordFreshGetText(path, searchStr, txt) {
      try {
        if (path === "/api/panels" && !searchStr) {
          ingestPanelsArray(JSON.parse(txt));
        } else if (path === "/api/transformers" && !searchStr) {
          TURBO_STATE.transformersJson = txt;
        } else if (path === "/api/thresholds" || path === "/api/admin/thresholds") {
          TURBO_STATE.thresholdsJson = txt;
        } else if (path === "/api/lookups/panel-fields-v57") {
          TURBO_STATE.lookupsJson = txt;
        } else {
          const trM = path.match(/^\/api\/transformers\/([1-6])\/diagram$/);
          if (trM) {
            TURBO_STATE.diagramsByTr.set(trM[1], txt);
          } else if (
            path.indexOf("/api/panels/") === 0 &&
            path.indexOf("/spec-thresholds") === -1 &&
            !path.endsWith("/qr.png")
          ) {
            const seg = path.slice("/api/panels/".length);
            if (seg && seg.indexOf("/") === -1) {
              const obj = JSON.parse(txt);
              if (obj && obj.panel_code) {
                TURBO_STATE.panelsByCode.set(obj.panel_code, obj);
                indexPanelAllQrKeysV150(obj);
                if (window.state && window.state.activePanel && window.state.activePanel.panel_code === obj.panel_code) {
                  window.state.activePanel = obj;
                }
              }
            }
          } else if (
            path.indexOf("/spec-thresholds") !== -1 ||
            path.indexOf("/api/v124/panel-qr-meta") === 0 ||
            path.endsWith("/feeder-options") ||
            path === "/api/panels/hierarchy-options-v86"
          ) {
            TURBO_STATE.extraApiCache.set(path + (searchStr || ""), txt);
          }
        }
      } catch (_) {}
    }

    function attachNgrokHeader(init, input) {
      try {
        const hdrs = new Headers((init && init.headers) || (input instanceof Request ? input.headers : undefined) || {});
        if (!hdrs.has("ngrok-skip-browser-warning")) hdrs.set("ngrok-skip-browser-warning", "1");
        return Object.assign({}, init || {}, { headers: hdrs });
      } catch (_) { return init; }
    }

    function extractAuthHeader(input, init) {
      try {
        const h = new Headers((init && init.headers) || (input instanceof Request ? input.headers : undefined) || {});
        return h.get("Authorization") || "";
      } catch (_) { return ""; }
    }

    const turboFetch = async function (input, init) {
      let urlStr = "";
      let method = "GET";
      try {
        urlStr = typeof input === "string" ? input : (input && input.url) || String(input);
        method = ((init && init.method) || (input instanceof Request && input.method) || "GET").toUpperCase();
      } catch (_) {
        return baseFetch(input, init);
      }

      let parsed;
      try { parsed = new URL(urlStr, window.location.origin); } catch (_) { return baseFetch(input, init); }
      if (parsed.origin !== window.location.origin) return baseFetch(input, init);

      const path = parsed.pathname;
      const safeInit = attachNgrokHeader(init, input);
      const authHdr = extractAuthHeader(input, safeInit);

      if (path === "/api/auth/logout") {
        purgeAllAuthStorageV153();
        try {
          const lRes = await baseFetch(input, safeInit);
          return lRes;
        } catch (_) {
          return makeJsonResponse(JSON.stringify({ ok: true, offline_logout: true }), "OFFLINE-LOGOUT");
        }
      }

      // Mutations clear volatile memory cache so post-save UI reads live changes immediately
      if (method !== "GET" && method !== "HEAD") {
        TURBO_STATE.lastMutationAt = Date.now();
        clearVolatileMemoryOnly();
        const res = await baseFetch(input, safeInit);
        if (res && isRealServerResponse(res, path)) {
          markFrontendServerAlive();
          if (res.ok && path === "/api/auth/login") {
            res.clone().json().then(captureLoginSuccessV153).catch(function () {});
          }
          if (res.ok && path !== "/api/auth/logout") {
            setTimeout(function () { backgroundRefreshBootstrap(authHdr); }, 250);
          }
        }
        return res;
      }

      if (!TURBO_STATE.panelsListJson && path.indexOf("/api/") === 0) {
        await idbHydratePromise;
      }

      let bypass = false;
      try {
        const h = new Headers((safeInit && safeInit.headers) || {});
        if (h.get("X-Jade-Bypass-Cache") === "1") bypass = true;
      } catch (_) {}

      const isDead = navigator.onLine === false || Date.now() < TURBO_STATE.tunnelDeadUntil;
      const recentlyMutated = !isDead && (Date.now() - TURBO_STATE.lastMutationAt) < 6000;

      if (!bypass && isDead && method === "GET") {
        const offResp = lookupOfflineOnlyFallback(path, parsed.search);
        if (offResp) return offResp;
      }

      // 0ms Instant Session Restore for Authenticated Accounts (Works Online & 100% Offline for BOTH Token & Cookie Auth!)
      if (!bypass && method === "GET" && path === "/api/auth/me") {
        const activeTok = getStoredAuthToken();
        const activeFlag = hasActiveAuthSessionFlagV153();
        if (!activeFlag && !authHdr && navigator.onLine === false) {
          return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json; charset=utf-8", "X-Jade-Build": BUILD_TAG }
          });
        }
        if (activeFlag && TURBO_STATE.meJson) {
          if (navigator.onLine !== false && Date.now() >= TURBO_STATE.tunnelDeadUntil) {
            const vHdrs = new Headers((safeInit && safeInit.headers) || {});
            vHdrs.set("X-Jade-Bypass-Cache", "1");
            vHdrs.set("ngrok-skip-browser-warning", "1");
            if (activeTok && !vHdrs.has("Authorization")) vHdrs.set("Authorization", "Bearer " + activeTok);
            baseFetch(urlStr, Object.assign({}, safeInit || {}, { headers: vHdrs }))
              .then(function (r) {
                if (!r || !isRealServerResponse(r, "/api/auth/me")) return;
                markFrontendServerAlive();
                if (r.status === 401) {
                  purgeAllAuthStorageV153();
                  window.location.reload();
                } else if (r.ok) {
                  r.json().then(function (meObj) { saveOfflineMe(meObj); }).catch(function () {});
                }
              })
              .catch(function () {});
          }
          return makeJsonResponse(TURBO_STATE.meJson, "MEM-0MS-ME");
        }
      }

      // 0ms Instant Memory Serve for ALL Panel, Threshold, QR-meta, Feeder & Diagram reads!
      if (!bypass && !recentlyMutated && method === "GET") {
        const instantJson = lookupInstantMemoryHit(path, parsed.search);
        if (instantJson) {
          backgroundRevalidateSingle(urlStr, path, parsed.search, safeInit);
          return makeJsonResponse(instantJson, "MEM-0MS");
        }
      }

      const dedupKey = method === "GET" && !bypass ? (path + parsed.search + "|" + authHdr.slice(-16)) : "";
      if (dedupKey && TURBO_STATE.inflightGets.has(dedupKey)) {
        return TURBO_STATE.inflightGets.get(dedupKey).then(function (r) { return r.clone(); });
      }

      const netPromise = (async function () {
        try {
          const res = await baseFetch(input, safeInit);
          if (res && res.status === 401 && isRealServerResponse(res, path)) {
            markFrontendServerAlive();
            return res;
          }

          if (!res || !isRealServerResponse(res, path)) {
            noteFrontendTunnelError();
            const fallback = lookupOfflineOnlyFallback(path, parsed.search);
            if (fallback) return fallback;
            // Even for pulse/ping probes: if we haven't hit 3 consecutive failures yet and server was online,
            // prevent v128/v129 from flashing a false red "تعذر الوصول للسيرفر" banner on 1 momentary lag!
            if (TURBO_STATE.consecutiveDeadHits < 3 && navigator.onLine !== false && (path === "/api/sync/pulse-v128" || path === "/api/portal-ping-v120")) {
              return makeJsonResponse(JSON.stringify({ ok: true, transient_shield: true }), "TRANSIENT-SHIELD");
            }
            return res;
          }

          markFrontendServerAlive();

          if (res.ok && method === "GET") {
            if (path === "/api/auth/me") {
              res.clone().json().then(function (meObj) {
                saveOfflineMe(meObj);
                if (!TURBO_STATE.dataReplicaReady) {
                  setTimeout(function () { backgroundRefreshBootstrap(authHdr); }, 150);
                }
              }).catch(function () {});
            } else {
              res.clone().text().then(function (t) {
                recordFreshGetText(path, parsed.search, t);
                if (path === "/api/panels" && TURBO_STATE.diagramsByTr.size < 6) {
                  setTimeout(function () { backgroundRefreshBootstrap(authHdr); }, 200);
                }
              }).catch(function () {});
            }
          }
          return res;
        } catch (err) {
          noteFrontendTunnelError();
          const fallback = lookupOfflineOnlyFallback(path, parsed.search);
          if (fallback) return fallback;
          throw err;
        } finally {
          if (dedupKey) TURBO_STATE.inflightGets.delete(dedupKey);
        }
      })();

      if (dedupKey) TURBO_STATE.inflightGets.set(dedupKey, netPromise);
      return netPromise;
    };

    turboFetch.__jadeTurboV142 = true;
    window.fetch = turboFetch;
    const ensureOutermostTurboFetchV152 = function () {
      if (window.fetch && !window.fetch.__jadeTurboV142) {
        const downstreamFetch = window.fetch.bind(window);
        const layeredFetch = function (inp, ini) {
          const m = ((ini && ini.method) || (inp && inp.method) || "GET").toUpperCase();
          // Non-GET mutations go through offline_queue wrapper so offline mutation queueing works seamlessly,
          // while clearing TURBO_STATE volatile cache immediately!
          let reqPath = "";
          try { reqPath = new URL(typeof inp === "string" ? inp : (inp && inp.url) || String(inp), window.location.origin).pathname; } catch (_) {}
          if (reqPath === "/api/auth/logout") {
            purgeAllAuthStorageV153();
            return downstreamFetch(inp, ini).catch(function () {
              return makeJsonResponse(JSON.stringify({ ok: true, offline_logout: true }), "OFFLINE-LOGOUT");
            });
          }
          if (m !== "GET" && m !== "HEAD") {
            TURBO_STATE.lastMutationAt = Date.now();
            clearVolatileMemoryOnly();
            return downstreamFetch(inp, ini).then(function (r) {
              if (r && r.ok) {
                markFrontendServerAlive();
                if (reqPath === "/api/auth/login") {
                  r.clone().json().then(captureLoginSuccessV153).catch(function () {});
                }
                const tok = getStoredAuthToken();
                if (tok) setTimeout(function () { backgroundRefreshBootstrap("Bearer " + tok); }, 250);
              }
              return r;
            });
          }
          return turboFetch(inp, ini);
        };
        layeredFetch.__jadeTurboV142 = true;
        window.fetch = layeredFetch;
      }
    };
    window.__JADE_ENSURE_OUTERMOST_FETCH_V153__ = ensureOutermostTurboFetchV152;
    document.addEventListener("DOMContentLoaded", function () { ensureOutermostTurboFetchV152(); setTimeout(ensureOutermostTurboFetchV152, 15); });
    window.addEventListener("load", function () { ensureOutermostTurboFetchV152(); setTimeout(ensureOutermostTurboFetchV152, 30); });

    // Immediate warmup right after startup so all 147 panels & 6 TRs are in 0ms RAM immediately!
    const runImmediateWarmup = function () {
      const tok = getStoredAuthToken();
      if (tok) {
        syncTokenToServiceWorkerV149(tok);
        if (navigator.onLine !== false) {
          backgroundRefreshBootstrap("Bearer " + tok);
          scheduleIdlePhotoPrewarmV149();
        }
      }
    };
    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        syncTokenToServiceWorkerV149(getStoredAuthToken());
      });
    }
    setTimeout(runImmediateWarmup, 120);
    window.addEventListener("load", function () { setTimeout(runImmediateWarmup, 400); }, { once: true });

    function checkHeartbeatDelta() {
      if (document.hidden || navigator.onLine === false) return;
      if (Date.now() - TURBO_STATE.lastUserTapAt < 4000) return;
      if (Date.now() - TURBO_STATE.lastHeartbeatAt < 10000) return;
      TURBO_STATE.lastHeartbeatAt = Date.now();
      baseFetch("/api/sync/turbo-heartbeat-v142", {
        method: "GET",
        headers: { "X-Jade-Bypass-Cache": "1", "ngrok-skip-browser-warning": "1" },
        credentials: "same-origin"
      })
        .then(function (r) {
          if (r && r.ok && isRealServerResponse(r, "/api/sync/turbo-heartbeat-v142")) {
            markFrontendServerAlive();
            return r.json();
          }
          noteFrontendTunnelError();
          return null;
        })
        .then(function (hb) {
          if (hb && hb.state_fp && hb.state_fp !== TURBO_STATE.lastServerFp) {
            const tok = getStoredAuthToken();
            if (tok) backgroundRefreshBootstrap("Bearer " + tok);
          }
        })
        .catch(function () {
          noteFrontendTunnelError();
        });
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) checkHeartbeatDelta();
    });
    window.addEventListener("online", function () {
      markFrontendServerAlive();
      checkHeartbeatDelta();
    });
    _origSetInterval(checkHeartbeatDelta, 25000);
  }

  // Install synchronously in <head> BEFORE jade_local_engine_v129.js & jade_app.js execute!
  installFetchTurboWrapper();
})();
