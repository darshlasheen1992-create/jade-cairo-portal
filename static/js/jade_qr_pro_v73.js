/* === JADE_V73_PRO_FULLSCREEN_QR_SCANNER === */
(function setupJadeProQrScannerV73() {
  if (window.__JADE_QR_PRO_V73__) return;
  window.__JADE_QR_PRO_V73__ = true;

  const I18N_QR = {
    ar: {
      title: "مسح رمز QR ضوئيًا",
      uploadLbl: "رفع صورة QR",
      torchLbl: "الكشاف",
      manualLbl: "إدخال يدوي",
      readingImg: "جاري فحص صورة رمز QR...",
      foundToast: "✓ تم قراءة الرمز بنجاح: ",
      notFoundImg: "لم يتم العثور على رمز QR واضح في الصورة — جرّب صورة أقرب وأوضح للملصق",
      panelNotFound: "لم يتم العثور على لوحة مطابقة لهذا الرمز: ",
      torchUnsupported: "الكشاف غير مدعوم مباشرة من المتصفح على هذه الكاميرا",
      camBlockedTitle: "البث المباشر للكاميرا مقيد على اتصال الشبكة غير المشفر (HTTP)",
      camBlockedSub: "يمكنك رفع صورة QR من الهاتف أو التقاط صورة الملصق مباشرة للبحث فوراً:",
      pickOrSnapBtn: "🖼️ اختيار صورة QR من الهاتف / الكاميرا",
      manualPrompt: "أدخل كود اللوحة أو قيمة QR للبحث المباشر:"
    },
    tr: {
      title: "QR Kodunu Tara",
      uploadLbl: "Galeriden QR",
      torchLbl: "Fener",
      manualLbl: "Kod Gir",
      readingImg: "QR görüntüsü okunuyor...",
      foundToast: "✓ QR okundu: ",
      notFoundImg: "Görüntüde net bir QR kodu bulunamadı",
      panelNotFound: "Bu QR koduna ait pano bulunamadı: ",
      torchUnsupported: "Bu cihaz/tarayıcı flaş kontrolünü desteklemiyor",
      camBlockedTitle: "Canlı kamera HTTP bağlantısında kısıtlı",
      camBlockedSub: "Telefondan bir QR resmi yükleyerek hemen arama yapabilirsiniz:",
      pickOrSnapBtn: "🖼️ Telefondan QR Resmi Seç",
      manualPrompt: "Pano kodunu veya QR değerini girin:"
    },
    en: {
      title: "Scan QR Code",
      uploadLbl: "Upload QR",
      torchLbl: "Flash",
      manualLbl: "Enter Code",
      readingImg: "Reading QR image...",
      foundToast: "✓ QR scanned: ",
      notFoundImg: "No clear QR code found in the selected image",
      panelNotFound: "No matching panel found for: ",
      torchUnsupported: "Flashlight control is not supported on this browser/camera",
      camBlockedTitle: "Use instant camera capture or gallery QR scan",
      camBlockedSub: "You can upload a QR image from your phone to search right away:",
      pickOrSnapBtn: "🖼️ Upload QR Image from Phone",
      manualPrompt: "Enter panel code or QR value:"
    }
  };

  function getLang() {
    const raw = (localStorage.getItem("jade_active_lang") || document.documentElement.lang || "ar").toLowerCase();
    return I18N_QR[raw] ? raw : "ar";
  }

  function L(key) {
    const lg = getLang();
    return (I18N_QR[lg] && I18N_QR[lg][key]) || I18N_QR.ar[key] || key;
  }

  function toast(msg) {
    if (typeof window.showToast === "function") {
      window.showToast(msg);
    } else {
      alert(msg);
    }
  }

  // Inject Full-Screen Scanner Styles matching the sleek golden-laser aesthetic
  const styleEl = document.createElement("style");
  styleEl.textContent = `
    #jade-pro-qr-overlay-v73 {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #000;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    #jade-pro-qr-overlay-v73.hidden {
      display: none !important;
    }
    #jade-pro-qr-video-v73 {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      background: #070B14;
    }
    .jade-qr-vignette-v73 {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(circle at 50% 48%, rgba(0,0,0,0.02) 28%, rgba(0,0,0,0.52) 92%);
    }
    .jade-qr-topbar-v73 {
      position: relative;
      z-index: 4;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 42px 20px 16px;
      background: linear-gradient(180deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0) 100%);
      color: #FFFFFF;
    }
    .jade-qr-title-v73 {
      flex: 1;
      text-align: center;
      font-size: 17px;
      font-weight: 700;
      letter-spacing: 0.2px;
      color: #FFFFFF;
      text-shadow: 0 2px 8px rgba(0,0,0,0.75);
    }
    .jade-qr-icon-top-v73 {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: none;
      background: rgba(255,255,255,0.14);
      color: #FFFFFF;
      font-size: 20px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .jade-qr-icon-top-v73:active {
      background: rgba(255,255,255,0.28);
    }
    .jade-qr-scan-stage-v73 {
      position: relative;
      z-index: 3;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }
    .jade-qr-laser-zone-v73 {
      position: relative;
      width: min(88vw, 420px);
      height: min(68vw, 300px);
    }
    @keyframes jadeQrGoldenLaserV73 {
      0%   { top: 10%; opacity: 0.55; }
      50%  { top: 52%; opacity: 1; }
      100% { top: 88%; opacity: 0.6; }
    }
    .jade-qr-laser-line-v73 {
      position: absolute;
      left: -4%;
      right: -4%;
      height: 3px;
      border-radius: 999px;
      background: linear-gradient(90deg, rgba(245,158,11,0) 0%, #FBBF24 20%, #FDE68A 50%, #FBBF24 80%, rgba(245,158,11,0) 100%);
      box-shadow:
        0 -8px 22px 4px rgba(245, 158, 11, 0.48),
        0 4px 16px 2px rgba(251, 191, 36, 0.42);
      animation: jadeQrGoldenLaserV73 2.3s ease-in-out infinite alternate;
    }
    .jade-qr-laser-glow-v73 {
      position: absolute;
      left: 2%;
      right: 2%;
      top: -24px;
      height: 26px;
      background: linear-gradient(180deg, rgba(251,191,36,0) 0%, rgba(245,158,11,0.34) 100%);
      filter: blur(2px);
    }
    .jade-qr-fallback-box-v73 {
      pointer-events: auto;
      max-width: 340px;
      margin: 0 18px;
      padding: 20px 18px;
      border-radius: 18px;
      background: rgba(15, 23, 42, 0.92);
      border: 1px solid rgba(251, 191, 36, 0.45);
      color: #F8FAFC;
      text-align: center;
      box-shadow: 0 14px 34px rgba(0,0,0,0.65);
    }
    .jade-qr-Fallback-btn-v73 {
      margin-top: 14px;
      width: 100%;
      padding: 12px 14px;
      border-radius: 12px;
      border: none;
      background: #F59E0B;
      color: #0F172A;
      font-weight: 800;
      font-size: 14px;
      cursor: pointer;
    }
    .jade-qr-bottombar-v73 {
      position: relative;
      z-index: 4;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 34px;
      padding: 18px 24px 44px;
      background: linear-gradient(0deg, rgba(0,0,0,0.76) 0%, rgba(0,0,0,0) 100%);
    }
    .jade-qr-action-col-v73 {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
    }
    .jade-qr-circle-btn-v73 {
      width: 58px;
      height: 58px;
      border-radius: 50%;
      border: 1.5px solid rgba(255,255,255,0.28);
      background: rgba(38, 46, 58, 0.78);
      color: #FFFFFF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(0,0,0,0.5);
      transition: transform 0.14s ease, background 0.18s ease, border-color 0.18s ease;
    }
    .jade-qr-circle-btn-v73:active {
      transform: scale(0.93);
    }
    .jade-qr-circle-btn-v73.active-torch {
      background: #F59E0B;
      color: #0F172A;
      border-color: #FDE68A;
      box-shadow: 0 0 22px rgba(245, 158, 11, 0.75);
    }
    .jade-qr-action-lbl-v73 {
      font-size: 12px;
      font-weight: 700;
      color: rgba(255,255,255,0.9);
      text-shadow: 0 1px 4px rgba(0,0,0,0.85);
    }
    .jade-qr-status-pill-v73 {
      position: absolute;
      bottom: 122px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 5;
      background: rgba(15, 23, 42, 0.88);
      color: #FDE68A;
      border: 1px solid rgba(251, 191, 36, 0.5);
      padding: 7px 16px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
    }
    .jade-qr-status-pill-v73.hidden {
      display: none !important;
    }
  `;
  document.head.appendChild(styleEl);

  let _stream = null;
  let _videoTrack = null;
  let _torchOn = false;
  let _scanActive = false;
  let _rafId = 0;
  let _busyResolving = false;

  function ensureOverlayDom() {
    let ov = document.getElementById("jade-pro-qr-overlay-v73");
    if (ov) return ov;

    ov = document.createElement("div");
    ov.id = "jade-pro-qr-overlay-v73";
    ov.className = "hidden";
    ov.innerHTML = `
      <video id="jade-pro-qr-video-v73" playsinline muted autoplay></video>
      <div class="jade-qr-vignette-v73"></div>

      <div class="jade-qr-topbar-v73">
        <button type="button" class="jade-qr-icon-top-v73" id="jade-qr-btn-close-v73" aria-label="Close">&#10005;</button>
        <div class="jade-qr-title-v73" id="jade-qr-title-txt-v73">مسح رمز QR ضوئيًا</div>
        <button type="button" class="jade-qr-icon-top-v73" id="jade-qr-btn-manual-v73" title="إدخال كود">&#9000;</button>
      </div>

      <div class="jade-qr-scan-stage-v73">
        <div class="jade-qr-laser-zone-v73" id="jade-qr-laser-zone-v73">
          <div class="jade-qr-laser-line-v73">
            <div class="jade-qr-laser-glow-v73"></div>
          </div>
        </div>
        <div class="jade-qr-fallback-box-v73 hidden" id="jade-qr-cam-fallback-v73">
          <div style="font-size:15px;font-weight:800;color:#FBBF24;margin-bottom:6px;" id="jade-qr-fb-title-v73"></div>
          <div style="font-size:12.5px;line-height:1.6;color:#E2E8F0;" id="jade-qr-fb-sub-v73"></div>
          <button type="button" class="jade-qr-Fallback-btn-v73" id="jade-qr-fb-snap-v73b" style="margin-bottom:8px;background:#22C55E;color:#fff;">📷 تصوير رمز QR بالكاميرا الآن</button>
          <button type="button" class="jade-qr-Fallback-btn-v73" id="jade-qr-fb-pick-v73"></button>
        </div>
      </div>

      <div class="jade-qr-status-pill-v73 hidden" id="jade-qr-status-pill-v73"></div>

      <div class="jade-qr-bottombar-v73">
        <div class="jade-qr-action-col-v73">
          <button type="button" class="jade-qr-circle-btn-v73" id="jade-qr-btn-torch-v73" aria-label="Flashlight">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 2h10v4l-2 3v11a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V9L7 6V2zm2 2v1.4l2 3V20h2V8.4l2-3V4H9zm3 7.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"/>
            </svg>
          </button>
          <span class="jade-qr-action-lbl-v73" id="jade-qr-lbl-torch-v73">الكشاف</span>
        </div>

        <div class="jade-qr-action-col-v73">
          <button type="button" class="jade-qr-circle-btn-v73" id="jade-qr-btn-gallery-v73" aria-label="Upload QR Image">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" ry="3"></rect>
              <circle cx="8.5" cy="8.5" r="1.6"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
          </button>
          <span class="jade-qr-action-lbl-v73" id="jade-qr-lbl-gallery-v73">رفع صورة QR</span>
        </div>
      </div>

      <input type="file" id="jade-pro-qr-file-v73" accept="image/*" style="position:fixed;left:-9999px;width:1px;height:1px;opacity:0.01;" style="display:none;" />
      <input type="file" id="jade-pro-qr-camcap-v73b" accept="image/*" capture="environment" style="position:fixed;left:-9999px;width:1px;height:1px;opacity:0.01;" style="display:none;" />
    `;
    document.body.appendChild(ov);

    document.getElementById("jade-qr-btn-close-v73").onclick = function () {
      window.closeProQrScannerV73();
    };
    document.getElementById("jade-qr-btn-torch-v73").onclick = toggleTorchV73;
    document.getElementById("jade-qr-btn-gallery-v73").onclick = function () {
      const fi = document.getElementById("jade-pro-qr-file-v73");
      if (fi) { fi.value = ""; fi.click(); }
    };
    document.getElementById("jade-qr-fb-pick-v73").onclick = function () {
      const fi = document.getElementById("jade-pro-qr-file-v73");
      if (fi) { fi.value = ""; fi.click(); }
    };
    document.getElementById("jade-qr-btn-manual-v73").onclick = function () {
      const val = window.prompt(L("manualPrompt"), "");
      if (val && val.trim()) {
        resolveScannedQrValueV73(val.trim());
      }
    };
    const snapBtn = document.getElementById("jade-qr-fb-snap-v73b");
    if (snapBtn) {
      snapBtn.onclick = function () {
        const ci = document.getElementById("jade-pro-qr-camcap-v73b");
        if (ci) { ci.value = ""; ci.click(); }
      };
    }
    const camInp = document.getElementById("jade-pro-qr-camcap-v73b");
    if (camInp) {
      camInp.onchange = function (ev) {
        const f = ev.target && ev.target.files && ev.target.files[0];
        if (f) handleUploadedQrFileV73(f);
      };
    }
    document.getElementById("jade-pro-qr-file-v73").onchange = function (ev) {
      const file = ev.target && ev.target.files && ev.target.files[0];
      if (file) handleUploadedQrFileV73(file);
    };

    return ov;
  }

  function refreshScannerLabels() {
    const isRtl = getLang() === "ar";
    const ov = ensureOverlayDom();
    ov.style.direction = isRtl ? "rtl" : "ltr";
    document.getElementById("jade-qr-title-txt-v73").textContent = L("title");
    document.getElementById("jade-qr-lbl-torch-v73").textContent = L("torchLbl");
    document.getElementById("jade-qr-lbl-gallery-v73").textContent = L("uploadLbl");
    document.getElementById("jade-qr-fb-title-v73").textContent = L("camBlockedTitle");
    document.getElementById("jade-qr-fb-sub-v73").textContent = L("camBlockedSub");
    document.getElementById("jade-qr-fb-pick-v73").textContent = L("pickOrSnapBtn");
  }

  function setStatusPill(text) {
    const pill = document.getElementById("jade-qr-status-pill-v73");
    if (!pill) return;
    if (text) {
      pill.textContent = text;
      pill.classList.remove("hidden");
    } else {
      pill.classList.add("hidden");
    }
  }

  function extractCleanQrTarget(rawStr) {
    const mJade = String(rawStr || "").match(/JADE-QR:[^\r\n|]+/i);
    if (mJade) return mJade[0].trim();
    let val = String(rawStr || "").trim();
    if (!val) return "";
    // If QR encodes a full URL like http://.../index.html?qr=LV%20PANEL%2055 or ?panel=...
    if (/^https?:\/\//i.test(val)) {
      try {
        const u = new URL(val);
        const qp = u.searchParams.get("qr") || u.searchParams.get("panel") || u.searchParams.get("code");
        if (qp) return qp.trim();
        const parts = u.pathname.split("/").filter(Boolean);
        if (parts.length) return decodeURIComponent(parts[parts.length - 1]).trim();
      } catch (_) {}
    }
    return val;
  }

  async function resolveScannedQrValueV73(rawDecoded) {
    if (_busyResolving) return;
    const cleaned = extractCleanQrTarget(rawDecoded);
    if (!cleaned) return;

    _busyResolving = true;
    try {
      if (navigator.vibrate) {
        try { navigator.vibrate(70); } catch (_) {}
      }

      const tok = localStorage.getItem("jade_session_token") || "";
      const hdrs = { "Authorization": "Bearer " + tok, "Accept": "application/json" };

      // 1) Try /api/panels/scan/<val> if JADE-QR: or try both scan and direct panel_code
      const candidates = cleaned.startsWith("JADE-QR:")
        ? [`/api/panels/scan/${encodeURIComponent(cleaned)}`, `/api/panels/${encodeURIComponent(cleaned.replace(/^JADE-QR:/i, "").trim())}`]
        : [`/api/panels/${encodeURIComponent(cleaned)}`, `/api/panels/scan/${encodeURIComponent("JADE-QR:" + cleaned)}`, `/api/panels/scan/${encodeURIComponent(cleaned)}`];

      // === JADE_V150_QR_OFFLINE_FAST_START ===
      let matchedCode = "";
      if (typeof window.__JADE_FIND_PANEL_BY_QR_OFFLINE_V150__ === "function") {
        const instantHit = window.__JADE_FIND_PANEL_BY_QR_OFFLINE_V150__(rawDecoded)
          || window.__JADE_FIND_PANEL_BY_QR_OFFLINE_V150__(cleaned);
        if (instantHit && instantHit.panel_code) {
          matchedCode = instantHit.panel_code;
        }
      }
      // === JADE_V150_QR_OFFLINE_FAST_END ===
      if (!matchedCode && navigator.onLine !== false) {
      for (const url of candidates) {
        try {
          const r = await window.fetch(url, { headers: hdrs, cache: "no-store" });
          if (r.ok) {
            const d = await r.json();
            if (d && d.panel_code) {
              matchedCode = d.panel_code;
              break;
            }
          }
        } catch (_) {}
      }

      }

      // 2) Fallback: case-insensitive match against loaded cached panels in memory / localStorage
      if (!matchedCode) {
        try {
          const cached = JSON.parse(localStorage.getItem("jade_cached_panels") || "[]");
          const norm = cleaned.replace(/^JADE-QR:/i, "").trim().toLowerCase();
          const hit = cached.find((p) =>
            String(p.panel_code || "").trim().toLowerCase() === norm ||
            String(p.qr_code_value || "").trim().toLowerCase() === cleaned.toLowerCase() ||
            String(p.name || "").trim().toLowerCase() === norm
          );
          if (hit && hit.panel_code) matchedCode = hit.panel_code;
        } catch (_) {}
      }

      if (matchedCode) {
        window.closeProQrScannerV73();
        const legacyInp = document.getElementById("inp-qr-lookup");
        if (legacyInp) legacyInp.value = matchedCode;
        toast(L("foundToast") + matchedCode);
        if (typeof window.openPanelDetail === "function") {
          await window.openPanelDetail(matchedCode);
        } else if (typeof window.lookupPanelByQrInput === "function") {
          await window.lookupPanelByQrInput();
        }
      } else {
        toast(L("panelNotFound") + cleaned);
      }
    } finally {
      setTimeout(() => { _busyResolving = false; }, 900);
    }
  }

  async function toggleTorchV73() {
    const btn = document.getElementById("jade-qr-btn-torch-v73");
    if (!_videoTrack) {
      toast(L("torchUnsupported"));
      return;
    }
    try {
      const caps = (_videoTrack.getCapabilities && _videoTrack.getCapabilities()) || {};
      if (!caps.torch) {
        toast(L("torchUnsupported"));
        return;
      }
      _torchOn = !_torchOn;
      await _videoTrack.applyConstraints({ advanced: [{ torch: _torchOn }] });
      if (btn) btn.classList.toggle("active-torch", _torchOn);
    } catch (_) {
      _torchOn = false;
      if (btn) btn.classList.remove("active-torch");
      toast(L("torchUnsupported"));
    }
  }

  // Multi-scale + multi-threshold + crop QR image decoder for uploaded phone photos
  async function decodeUploadedImageV73(file) {
    // === JADE_V151_ULTRA_DECODE_HOOK_START ===
    if (typeof window.__JADE_DECODE_QR_FILE_V151__ === 'function') {
      const ultraRes = await window.__JADE_DECODE_QR_FILE_V151__(file);
      if (ultraRes) return ultraRes;
    }
    // === JADE_V151_ULTRA_DECODE_HOOK_END ===



    const img = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); resolve(im); };
      im.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      im.src = url;
    });

    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH) return "";

    const det = ("BarcodeDetector" in window) ? new BarcodeDetector({ formats: ["qr_code"] }) : null;
    if (det) {
      try {
        const directCodes = await det.detect(img);
        if (directCodes && directCodes.length && directCodes[0].rawValue) {
          return directCodes[0].rawValue.trim();
        }
      } catch (_) {}
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    // Pass 1: Multiple resolutions + contrast thresholds + white quiet-zone padding
    const sizes = [1200, 850, 1600, 600];
    for (const maxD of sizes) {
      const scale = Math.min(1, maxD / Math.max(origW, origH));
      const w = Math.max(1, Math.round(origW * scale));
      const h = Math.max(1, Math.round(origH * scale));
      const pad = 24;
      canvas.width = w + pad * 2;
      canvas.height = h + pad * 2;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, pad, pad, w, h);

      if (det) {
        try {
          const codes = await det.detect(canvas);
          if (codes && codes.length && codes[0].rawValue) return codes[0].rawValue.trim();
        } catch (_) {}
      }

      if (typeof window.jsQR === "function") {
        const baseData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const res1 = window.jsQR(baseData.data, canvas.width, canvas.height, { inversionAttempts: "attemptBoth" });
        if (res1 && res1.data) return res1.data.trim();

        for (const thresh of [128, 160, 96]) {
          const copy = new Uint8ClampedArray(baseData.data);
          for (let i = 0; i < copy.length; i += 4) {
            const lum = 0.299 * copy[i] + 0.587 * copy[i + 1] + 0.114 * copy[i + 2];
            const bw = lum > thresh ? 255 : 0;
            copy[i] = copy[i + 1] = copy[i + 2] = bw;
          }
          const resBw = window.jsQR(copy, canvas.width, canvas.height, { inversionAttempts: "attemptBoth" });
          if (resBw && resBw.data) return resBw.data.trim();
        }
      }
    }

    // Pass 2: Center crops (65% and 45%) for photos where QR sticker is small inside a wider cabinet shot
    if (typeof window.jsQR === "function") {
      for (const ratio of [0.65, 0.45]) {
        const cw = Math.round(origW * ratio);
        const ch = Math.round(origH * ratio);
        const sx = Math.round((origW - cw) / 2);
        const sy = Math.round((origH - ch) / 2);
        const scale = Math.min(1, 900 / Math.max(cw, ch));
        canvas.width = Math.max(1, Math.round(cw * scale));
        canvas.height = Math.max(1, Math.round(ch * scale));
        ctx.drawImage(img, sx, sy, cw, ch, 0, 0, canvas.width, canvas.height);

        if (det) {
          try {
            const cCodes = await det.detect(canvas);
            if (cCodes && cCodes.length && cCodes[0].rawValue) return cCodes[0].rawValue.trim();
          } catch (_) {}
        }
        const cData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const cRes = window.jsQR(cData.data, canvas.width, canvas.height, { inversionAttempts: "attemptBoth" });
        if (cRes && cRes.data) return cRes.data.trim();
      }
    }
    return "";
  }

  async function handleUploadedQrFileV73(file) {
    setStatusPill(L("readingImg"));
    try {
      const decoded = await decodeUploadedImageV73(file);
      setStatusPill("");
      if (decoded) {
        await resolveScannedQrValueV73(decoded);
      } else {
        toast(L("notFoundImg"));
      }
    } catch (_) {
      setStatusPill("");
      toast(L("notFoundImg"));
    }
  }

  function stopProCameraStream() {
    _scanActive = false;
    if (_rafId) {
      cancelAnimationFrame(_rafId);
      _rafId = 0;
    }
    _torchOn = false;
    const tBtn = document.getElementById("jade-qr-btn-torch-v73");
    if (tBtn) tBtn.classList.remove("active-torch");
    _videoTrack = null;
    if (_stream) {
      try { _stream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      _stream = null;
    }
    const video = document.getElementById("jade-pro-qr-video-v73");
    if (video) {
      try { video.srcObject = null; } catch (_) {}
    }
  }

  window.closeProQrScannerV73 = function () {
    stopProCameraStream();
    setStatusPill("");
    const ov = document.getElementById("jade-pro-qr-overlay-v73");
    if (ov) ov.classList.add("hidden");
  };

  window.openProQrScannerV73 = async function () {
    // Stop any legacy inline camera if running
    if (typeof window.stopQrCamera === "function") {
      try { window.stopQrCamera(); } catch (_) {}
    }
    stopProCameraStream();

    const ov = ensureOverlayDom();
    refreshScannerLabels();
    const fbBox = document.getElementById("jade-qr-cam-fallback-v73");
    const laserZone = document.getElementById("jade-qr-laser-zone-v73");
    fbBox.classList.add("hidden");
    laserZone.classList.remove("hidden");
    ov.classList.remove("hidden");

    // Push light history entry so Android Back button closes scanner cleanly
    try {
      if (!window.history.state || !window.history.state.__jadeQrScannerV73) {
        window.history.pushState({ __jadeQrScannerV73: true }, "");
      }
    } catch (_) {}

    const video = document.getElementById("jade-pro-qr-video-v73");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      laserZone.classList.add("hidden");
      fbBox.classList.remove("hidden");
      return;
    }

    try {
      _stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      video.srcObject = _stream;
      const tracks = _stream.getVideoTracks();
      _videoTrack = tracks && tracks.length ? tracks[0] : null;
      await video.play();

      _scanActive = true;
      const det = ("BarcodeDetector" in window) ? new BarcodeDetector({ formats: ["qr_code"] }) : null;
      const vCanvas = document.createElement("canvas");
      const vCtx = vCanvas.getContext("2d", { willReadFrequently: true });
      let lastTick = 0;

      const scanLoop = async (now) => {
        if (!_scanActive || !_stream) return;
        if (!now || now - lastTick > 150) {
          lastTick = now || performance.now();
          if (!_busyResolving && video.readyState >= 2 && video.videoWidth > 0) {
            let found = "";
            if (det) {
              try {
                const codes = await det.detect(video);
                if (codes && codes.length && codes[0].rawValue) found = codes[0].rawValue;
              } catch (_) {}
            }
            if (!found && typeof window.jsQR === "function") {
              const vw = video.videoWidth, vh = video.videoHeight;
              const scale = Math.min(1, 680 / Math.max(vw, vh));
              vCanvas.width = Math.max(1, Math.round(vw * scale));
              vCanvas.height = Math.max(1, Math.round(vh * scale));
              vCtx.drawImage(video, 0, 0, vCanvas.width, vCanvas.height);
              const imgData = vCtx.getImageData(0, 0, vCanvas.width, vCanvas.height);
              const res = window.jsQR(imgData.data, vCanvas.width, vCanvas.height, { inversionAttempts: "attemptBoth" });
              if (res && res.data) found = res.data;
            }
            if (found) {
              await resolveScannedQrValueV73(found);
              if (!_scanActive) return;
            }
          }
        }
        _rafId = requestAnimationFrame(scanLoop);
      };
      _rafId = requestAnimationFrame(scanLoop);
    } catch (_) {
      laserZone.classList.add("hidden");
      fbBox.classList.remove("hidden");
    }
  };

  // Close scanner cleanly if user presses Android hardware/gesture Back
  window.addEventListener("popstate", function () {
    const ov = document.getElementById("jade-pro-qr-overlay-v73");
    if (ov && !ov.classList.contains("hidden")) {
      window.closeProQrScannerV73();
    }
  });

  // Intercept clicks on "بحث بـ QR" (#jw-btn-qr-quick-scan), bottom nav "مسح QR" (#nav-btn-qr),
  // and hero QR button (#btn-hero-qr) to launch the Pro Full-Screen Scanner directly!
  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest
      ? e.target.closest("#jw-btn-qr-quick-scan, #nav-btn-qr, #btn-hero-qr")
      : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    window.openProQrScannerV73();
  }, true);
})();
