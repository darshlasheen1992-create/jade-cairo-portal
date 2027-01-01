/* === JADE_V124_BLUE_BANNER_QR_BUTTON_STICKER_PRINT_DOWNLOAD === */
(function setupJadeBlueBannerQrV124() {
  "use strict";
  if (window.__JADE_BLUE_BANNER_QR_V124__) return;
  window.__JADE_BLUE_BANNER_QR_V124__ = true;

  var I18N_V124 = {
    ar: {
      dir: "rtl",
      btnTitle: "عرض وطباعة وتحميل باركود QR للوحة",
      modalTitle: "باركود اللوحة (QR)",
      downloadBtn: "⬇️ تحميل الصورة",
      printBtn: "🖨️ طباعة الملصق",
      shareBtn: "📲 مشاركة الملصق",
      downloading: "جاري تجهيز وحفظ صورة الباركود...",
      downloadedOk: "✓ تم تحميل صورة QR: ",
      savedHostOk: "✓ تم حفظ صورة QR في التنزيلات: ",
      printingToast: "جاري فتح نافذة الطباعة...",
      noPanel: "يرجى فتح لوحة أولاً لعرض الباركود",
      stickerBrand: "JADE TEXTILE CAIRO • ELECTRICAL PANELS",
      codeLbl: "كود اللوحة",
      trLbl: "المحول",
      locLbl: "الموقع",
      scanHint: "امسح الرمز لفتح بطاقة اللوحة مباشرة"
    },
    en: {
      dir: "ltr",
      btnTitle: "View, print & download Panel QR Code",
      modalTitle: "Panel QR Code",
      downloadBtn: "⬇️ Download PNG",
      printBtn: "🖨️ Print Label",
      shareBtn: "📲 Share Label",
      downloading: "Preparing QR image download...",
      downloadedOk: "✓ QR image downloaded: ",
      savedHostOk: "✓ Saved to Downloads: ",
      printingToast: "Opening print dialog...",
      noPanel: "Please open a panel first",
      stickerBrand: "JADE TEXTILE CAIRO • ELECTRICAL PANELS",
      codeLbl: "Panel Code",
      trLbl: "Transformer",
      locLbl: "Location",
      scanHint: "Scan QR code to open panel card directly"
    },
    tr: {
      dir: "ltr",
      btnTitle: "Pano QR kodunu görüntüle, yazdır ve indir",
      modalTitle: "Pano QR Kodu",
      downloadBtn: "⬇️ PNG İndir",
      printBtn: "🖨️ Etiketi Yazdır",
      shareBtn: "📲 Etiketi Paylaş",
      downloading: "QR görüntüsü hazırlanıyor...",
      downloadedOk: "✓ QR görüntüsü indirildi: ",
      savedHostOk: "✓ İndirilenlere kaydedildi: ",
      printingToast: "Yazdırma penceresi açılıyor...",
      noPanel: "Lütfen önce bir pano açın",
      stickerBrand: "JADE TEXTILE CAIRO • ELECTRICAL PANELS",
      codeLbl: "Pano Kodu",
      trLbl: "Trafo",
      locLbl: "Konum",
      scanHint: "Pano kartını açmak için QR kodu tarayın"
    }
  };

  function getLang() {
    var root = document.getElementById("html-root") || document.documentElement;
    var l = ((root && root.lang) || localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    return I18N_V124[l] ? l : "ar";
  }

  function L(k) {
    var pack = I18N_V124[getLang()] || I18N_V124.ar;
    return pack[k] || I18N_V124.ar[k] || k;
  }

  function getToken() {
    return (localStorage.getItem("jade_session_token") || "").trim();
  }

  function notify(msg) {
    if (typeof window.showToast === "function") {
      window.showToast(msg);
    }
  }

  // -------------------------------------------------------------------------
  // Pure-JS ISO/IEC 18004 QR Code Generator (Byte Mode, EC Level M, v1..v10)
  // Instant 0ms local rendering (works 100% offline & verified with OpenCV/jsQR)
  // -------------------------------------------------------------------------
  var QR_V_EC_M = [
    null,
    [16, 10, 1, 16, 0, 0, []],
    [28, 16, 1, 28, 0, 0, [6, 18]],
    [44, 26, 1, 44, 0, 0, [6, 22]],
    [64, 18, 2, 32, 0, 0, [6, 26]],
    [86, 24, 2, 43, 0, 0, [6, 30]],
    [108, 16, 4, 27, 0, 0, [6, 34]],
    [124, 18, 4, 31, 0, 0, [6, 22, 38]],
    [154, 22, 2, 38, 2, 39, [6, 24, 42]],
    [182, 22, 3, 36, 2, 37, [6, 26, 46]],
    [216, 26, 4, 43, 1, 44, [6, 28, 50]]
  ];

  var GF_EXP = new Uint8Array(512);
  var GF_LOG = new Uint8Array(256);
  (function initGf() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1).fill(0);
      var root = GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    var gen = rsGeneratorPoly(ecLen);
    var rem = new Array(ecLen).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ rem[0];
      rem.shift();
      rem.push(0);
      if (factor !== 0) {
        for (var j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function buildLocalQrMatrix(text) {
    var bytes = utf8Bytes(String(text || "JADE-PANEL"));
    var ver = 1;
    while (ver <= 10) {
      var cap = QR_V_EC_M[ver][0];
      var hdrBytes = ver < 10 ? 2 : 3;
      if (bytes.length + hdrBytes <= cap) break;
      ver++;
    }
    if (ver > 10) return null;

    var spec = QR_V_EC_M[ver];
    var totalData = spec[0], ecPerBlock = spec[1];
    var g1Blocks = spec[2], g1Data = spec[3], g2Blocks = spec[4], g2Data = spec[5];
    var aligns = spec[6];

    var bits = [];
    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }
    pushBits(0x4, 4);
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (var bi = 0; bi < bytes.length; bi++) pushBits(bytes[bi], 8);

    var maxBits = totalData * 8;
    var term = Math.min(4, maxBits - bits.length);
    pushBits(0, term);
    while (bits.length % 8 !== 0) bits.push(0);

    var dataCw = [];
    for (var k = 0; k < bits.length; k += 8) {
      var b = 0;
      for (var b2 = 0; b2 < 8; b2++) b = (b << 1) | bits[k + b2];
      dataCw.push(b);
    }
    var padIdx = 0;
    while (dataCw.length < totalData) {
      dataCw.push(padIdx % 2 === 0 ? 0xec : 0x11);
      padIdx++;
    }

    var blocksData = [], blocksEc = [], offset = 0;
    for (var b1 = 0; b1 < g1Blocks; b1++) {
      var sl1 = dataCw.slice(offset, offset + g1Data);
      offset += g1Data;
      blocksData.push(sl1);
      blocksEc.push(rsEncode(sl1, ecPerBlock));
    }
    for (var b3 = 0; b3 < g2Blocks; b3++) {
      var sl2 = dataCw.slice(offset, offset + g2Data);
      offset += g2Data;
      blocksData.push(sl2);
      blocksEc.push(rsEncode(sl2, ecPerBlock));
    }

    var interleaved = [];
    var maxBlockLen = Math.max(g1Data, g2Data);
    for (var ci = 0; ci < maxBlockLen; ci++) {
      for (var blk = 0; blk < blocksData.length; blk++) {
        if (ci < blocksData[blk].length) interleaved.push(blocksData[blk][ci]);
      }
    }
    for (var ei = 0; ei < ecPerBlock; ei++) {
      for (var eblk = 0; eblk < blocksEc.length; eblk++) {
        interleaved.push(blocksEc[eblk][ei]);
      }
    }

    var size = ver * 4 + 17;
    var mod = Array.from({ length: size }, function () { return new Int8Array(size); });
    var isFunc = Array.from({ length: size }, function () { return new Uint8Array(size); });

    function setFunc(x, y, dark) {
      if (x >= 0 && y >= 0 && x < size && y < size) {
        mod[y][x] = dark ? 1 : 0;
        isFunc[y][x] = 1;
      }
    }

    function placeFinder(ox, oy) {
      for (var dy = -1; dy <= 7; dy++) {
        for (var dx = -1; dx <= 7; dx++) {
          var xx = ox + dx, yy = oy + dy;
          if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
          var inOuter = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
          var onBorder = dx === 0 || dx === 6 || dy === 0 || dy === 6;
          var inCore = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
          setFunc(xx, yy, inOuter && (onBorder || inCore));
        }
      }
    }

    placeFinder(0, 0);
    placeFinder(size - 7, 0);
    placeFinder(0, size - 7);

    for (var ti = 8; ti < size - 8; ti++) {
      if (!isFunc[6][ti]) setFunc(ti, 6, ti % 2 === 0);
      if (!isFunc[ti][6]) setFunc(6, ti, ti % 2 === 0);
    }

    for (var ai = 0; ai < aligns.length; ai++) {
      for (var aj = 0; aj < aligns.length; aj++) {
        if ((ai === 0 && aj === 0) || (ai === 0 && aj === aligns.length - 1) || (ai === aligns.length - 1 && aj === 0)) continue;
        var cx = aligns[ai], cy = aligns[aj];
        for (var ady = -2; ady <= 2; ady++) {
          for (var adx = -2; adx <= 2; adx++) {
            setFunc(cx + adx, cy + ady, Math.max(Math.abs(adx), Math.abs(ady)) !== 1);
          }
        }
      }
    }

    for (var fi = 0; fi < 9; fi++) {
      if (!isFunc[8][fi]) setFunc(fi, 8, false);
      if (!isFunc[fi][8]) setFunc(8, fi, false);
    }
    for (var fi2 = 0; fi2 < 8; fi2++) {
      setFunc(size - 1 - fi2, 8, false);
      setFunc(8, size - 1 - fi2, false);
    }
    setFunc(8, size - 8, true);

    if (ver >= 7) {
      var remV = ver;
      for (var vi = 0; vi < 12; vi++) remV = (remV << 1) ^ ((remV >>> 11) * 0x1f25);
      var vBits = (ver << 12) | remV;
      for (var vb = 0; vb < 18; vb++) {
        var bit = ((vBits >>> vb) & 1) !== 0;
        var va = size - 11 + (vb % 3), vbPos = Math.floor(vb / 3);
        setFunc(vbPos, va, bit);
        setFunc(va, vbPos, bit);
      }
    }

    var allBits = [];
    for (var cwIdx = 0; cwIdx < interleaved.length; cwIdx++) {
      for (var sh = 7; sh >= 0; sh--) allBits.push((interleaved[cwIdx] >>> sh) & 1);
    }
    var bitPtr = 0;
    var upward = true;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        var yy2 = upward ? (size - 1 - vert) : vert;
        for (var lr = 0; lr < 2; lr++) {
          var xx2 = right - lr;
          if (!isFunc[yy2][xx2]) {
            var darkBit = bitPtr < allBits.length ? allBits[bitPtr++] === 1 : false;
            if ((xx2 + yy2) % 2 === 0) darkBit = !darkBit;
            mod[yy2][xx2] = darkBit ? 1 : 0;
          }
        }
      }
      upward = !upward;
    }

    var fmtBits = 0x5412;
    for (var f0 = 0; f0 <= 5; f0++) setFunc(8, f0, ((fmtBits >>> f0) & 1) === 1);
    setFunc(8, 7, ((fmtBits >>> 6) & 1) === 1);
    setFunc(8, 8, ((fmtBits >>> 7) & 1) === 1);
    setFunc(7, 8, ((fmtBits >>> 8) & 1) === 1);
    for (var f1 = 9; f1 < 15; f1++) setFunc(14 - f1, 8, ((fmtBits >>> f1) & 1) === 1);

    for (var f2 = 0; f2 < 8; f2++) setFunc(size - 1 - f2, 8, ((fmtBits >>> f2) & 1) === 1);
    for (var f3 = 8; f3 < 15; f3++) setFunc(8, size - 15 + f3, ((fmtBits >>> f3) & 1) === 1);
    setFunc(8, size - 8, true);

    return mod;
  }

  function drawMatrixToCanvas(canvas, matrix, quietModules, darkColor) {
    if (!canvas || !matrix || !matrix.length) return false;
    var n = matrix.length;
    var q = quietModules == null ? 3 : quietModules;
    var total = n + q * 2;
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, w);
    var cell = w / total;
    ctx.fillStyle = darkColor || "#081E3F";
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (matrix[y][x]) {
          var px = Math.floor((x + q) * cell);
          var py = Math.floor((y + q) * cell);
          var pw = Math.ceil((x + q + 1) * cell) - px;
          var ph = Math.ceil((y + q + 1) * cell) - py;
          ctx.fillRect(px, py, pw, ph);
        }
      }
    }
    return true;
  }

  // -------------------------------------------------------------------------
  // Active Panel Detection
  // -------------------------------------------------------------------------
  function getActivePanelMeta() {
    var p = null;
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getActivePanel === "function") {
        p = window.__JADE_BRIDGE__.getActivePanel();
      }
    } catch (_) {}

    var domCode = "";
    var spanLtr = document.querySelector("#hub-panel-heading span[dir='ltr']");
    if (spanLtr && spanLtr.textContent) domCode = spanLtr.textContent.trim();

    if ((!p || !p.panel_code) && domCode) {
      try {
        var cached = JSON.parse(localStorage.getItem("jade_cached_panels") || "[]");
        if (Array.isArray(cached)) {
          p = cached.find(function (item) {
            return item && String(item.panel_code || "").trim().toLowerCase() === domCode.toLowerCase();
          }) || null;
        }
      } catch (_) {}
    }

    var code = (p && p.panel_code) ? String(p.panel_code).trim() : domCode;
    var name = (p && p.name) ? String(p.name).trim() : "";
    if (!name) {
      var hEl = document.getElementById("hub-panel-heading");
      if (hEl) {
        var clone = hEl.cloneNode(true);
        clone.querySelectorAll("button, .jade-banner-pills-row-v124").forEach(function (el) { el.remove(); });
        name = (clone.textContent || "").trim();
      }
    }
    var qrVal = (p && p.qr_code_value) ? String(p.qr_code_value).trim() : (code ? ("JADE-PANEL:" + code) : "");
    var trNum = (p && p.transformer_number) ? p.transformer_number : null;
    var locParts = p ? [p.department, p.floor, p.hall] : [];
    var loc = locParts.map(function (s) { return String(s || "").trim(); })
      .filter(function (s) { return s && s !== "-"; })
      .join(" / ");

    return {
      panel_code: code,
      name: name || code,
      qr_value: qrVal,
      transformer_number: trNum,
      transformer_label: trNum ? ("TR-" + trNum) : "",
      location: loc,
      main_breaker_rating: (p && p.main_breaker_rating) ? String(p.main_breaker_rating).trim() : ""
    };
  }

  // -------------------------------------------------------------------------
  // Inject & Sync the `QR` Button inside the Blue Rectangle (.panel-hub-banner)
  // -------------------------------------------------------------------------
  var syncingBanner = false;

  function ensureStylesV124() {
    if (document.getElementById("jade-style-banner-qr-v124")) return;
    var st = document.createElement("style");
    st.id = "jade-style-banner-qr-v124";
    st.textContent = [
      ".jade-banner-pills-row-v124 {",
      "  display: flex !important;",
      "  align-items: center !important;",
      "  justify-content: center !important;",
      "  gap: 9px !important;",
      "  flex-wrap: wrap !important;",
      "  margin-top: 8px !important;",
      "}",
      "#jade-banner-qr-btn-v124 {",
      "  display: inline-flex !important;",
      "  align-items: center !important;",
      "  justify-content: center !important;",
      "  gap: 7px !important;",
      "  padding: 5px 14px 5px 10px !important;",
      "  border-radius: 999px !important;",
      "  background: linear-gradient(180deg, #FFFFFF 0%, #EFF6FF 100%) !important;",
      "  color: #083874 !important;",
      "  border: 1.5px solid #FFFFFF !important;",
      "  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22) !important;",
      "  font-size: 13.5px !important;",
      "  font-weight: 900 !important;",
      "  font-family: inherit !important;",
      "  cursor: pointer !important;",
      "  transition: transform 0.12s ease, box-shadow 0.12s ease !important;",
      "  line-height: 1 !important;",
      "}",
      "#jade-banner-qr-btn-v124:active {",
      "  transform: scale(0.95) !important;",
      "}",
      "#modal-panel-qr.hidden { display: none !important; }",
      "#jade-banner-mini-qr-cv-v124 {",
      "  width: 24px !important;",
      "  height: 24px !important;",
      "  border-radius: 5px !important;",
      "  background: #FFFFFF !important;",
      "  border: 1px solid #CBD5E1 !important;",
      "  display: block !important;",
      "  flex-shrink: 0 !important;",
      "}",
      "@media screen {",
      "  #jade-qr-print-sheet-v124 { display: none !important; }",
      "}",
      "@media print {",
      "  body > *:not(#jade-qr-print-sheet-v124) { display: none !important; }",
      "  html, body { background: #FFFFFF !important; margin: 0 !important; padding: 0 !important; }",
      "  #jade-qr-print-sheet-v124 {",
      "    display: flex !important;",
      "    align-items: center !important;",
      "    justify-content: center !important;",
      "    width: 100% !important;",
      "    padding: 8mm !important;",
      "    background: #FFFFFF !important;",
      "  }",
      "  #jade-qr-print-sheet-v124 img {",
      "    max-width: 92mm !important;",
      "    width: 100% !important;",
      "    height: auto !important;",
      "  }",
      "}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function renderMiniBannerQr(qrText, panelCode) {
    var cv = document.getElementById("jade-banner-mini-qr-cv-v124");
    if (!cv) return;
    var mat = buildLocalQrMatrix(qrText || ("JADE-PANEL:" + (panelCode || "PANEL")));
    if (mat) {
      drawMatrixToCanvas(cv, mat, 2, "#082F63");
    }
    var tok = getToken();
    if (tok && panelCode) {
      var img = new Image();
      img.onload = function () {
        try {
          var ctx = cv.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
        } catch (_) {}
      };
      img.src = "/api/v124/panel-qr.png?code=" + encodeURIComponent(panelCode) + "&scale=4&token=" + encodeURIComponent(tok);
    }
  }

  function injectOrUpdateBlueBannerQrButton() {
    if (syncingBanner) return;
    var banner = document.querySelector(".panel-hub-banner");
    var headingEl = document.getElementById("hub-panel-heading");
    if (!banner || !headingEl) return;

    var meta = getActivePanelMeta();
    if (!meta.panel_code) return;

    syncingBanner = true;
    try {
      ensureStylesV124();

      var codeBtn = null;
      var btns = headingEl.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].id !== "jade-banner-qr-btn-v124") {
          codeBtn = btns[i];
          break;
        }
      }

      var qrBtn = document.getElementById("jade-banner-qr-btn-v124");
      if (!qrBtn) {
        qrBtn = document.createElement("button");
        qrBtn.type = "button";
        qrBtn.id = "jade-banner-qr-btn-v124";
        qrBtn.setAttribute("aria-label", "QR");
        qrBtn.innerHTML =
          '<canvas id="jade-banner-mini-qr-cv-v124" width="64" height="64"></canvas>' +
          '<b style="font-weight:900;letter-spacing:0.4px;color:#083874;">QR</b>';
        qrBtn.addEventListener("click", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          window.openPanelQrModalV124();
        });
      }
      qrBtn.title = L("btnTitle");

      if (codeBtn) {
        var parent = codeBtn.parentElement;
        if (!parent || !parent.classList.contains("jade-banner-pills-row-v124")) {
          var row = document.createElement("div");
          row.className = "jade-banner-pills-row-v124";
          codeBtn.parentNode.insertBefore(row, codeBtn);
          codeBtn.style.marginTop = "0px";
          row.appendChild(codeBtn);
          row.appendChild(qrBtn);
        } else if (!parent.contains(qrBtn)) {
          parent.appendChild(qrBtn);
        }
      } else {
        var fallbackRow = banner.querySelector(".jade-banner-pills-row-v124");
        if (!fallbackRow) {
          fallbackRow = document.createElement("div");
          fallbackRow.className = "jade-banner-pills-row-v124";
          banner.appendChild(fallbackRow);
        }
        if (!fallbackRow.contains(qrBtn)) {
          fallbackRow.appendChild(qrBtn);
        }
      }

      if (qrBtn.getAttribute("data-qr-code") !== meta.panel_code) {
        qrBtn.setAttribute("data-qr-code", meta.panel_code);
        renderMiniBannerQr(meta.qr_value, meta.panel_code);
      }
    } finally {
      syncingBanner = false;
    }
  }

  // -------------------------------------------------------------------------
  // High-Resolution Industrial Sticker Builder (Canvas 720x880 PNG)
  // -------------------------------------------------------------------------
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loadServerQrImage(panelCode, qrValue) {
    return new Promise(function (resolve) {
      var tok = getToken();
      if (!tok) return resolve(null);
      var url = "/api/v124/panel-qr.png?code=" + encodeURIComponent(panelCode) +
        "&qr=" + encodeURIComponent(qrValue || "") +
        "&scale=14&token=" + encodeURIComponent(tok);
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; resolve(null); }
      }, 3500);
      img.onload = function () {
        if (!done) { done = true; clearTimeout(timer); resolve(img); }
      };
      img.onerror = function () {
        if (!done) { done = true; clearTimeout(timer); resolve(null); }
      };
      img.src = url;
    });
  }

  async function buildStickerDataUrlV124(meta) {
    var W = 720, H = 880;
    var cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext("2d");

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#0A3D7A";
    ctx.lineWidth = 6;
    roundRectPath(ctx, 16, 16, W - 32, H - 32, 28);
    ctx.stroke();

    var grad = ctx.createLinearGradient(24, 24, 24, 188);
    grad.addColorStop(0, "#093368");
    grad.addColorStop(1, "#0E4F9E");
    ctx.fillStyle = grad;
    roundRectPath(ctx, 26, 26, W - 52, 168, 22);
    ctx.fill();

    ctx.fillStyle = "#EA6A15";
    ctx.fillRect(46, 189, W - 92, 6);

    ctx.fillStyle = "#BFDBFE";
    ctx.font = "800 18px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(L("stickerBrand"), W / 2, 64);

    var dispName = String(meta.name || meta.panel_code || "").trim();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 34px system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif";
    if (ctx.measureText(dispName).width > W - 110) {
      ctx.font = "900 26px system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif";
    }
    ctx.fillText(dispName, W / 2, 114, W - 96);

    var codeStr = String(meta.panel_code || "").trim();
    ctx.font = "900 24px ui-monospace, 'SFMono-Regular', Consolas, monospace";
    var cw = Math.min(W - 120, Math.max(230, ctx.measureText(codeStr).width + 64));
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    roundRectPath(ctx, (W - cw) / 2, 132, cw, 44, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(codeStr, W / 2, 162, cw - 24);

    var qrBoxSize = 480;
    var qrX = (W - qrBoxSize) / 2;
    var qrY = 224;
    ctx.fillStyle = "#FFFFFF";
    roundRectPath(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 20);
    ctx.fill();
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 3;
    ctx.stroke();

    var qrImg = await loadServerQrImage(meta.panel_code, meta.qr_value);
    if (qrImg) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qrImg, qrX + 18, qrY + 18, qrBoxSize - 36, qrBoxSize - 36);
    } else {
      var qrSubCv = document.createElement("canvas");
      qrSubCv.width = 444;
      qrSubCv.height = 444;
      var mat = buildLocalQrMatrix(meta.qr_value || ("JADE-PANEL:" + meta.panel_code));
      if (mat) {
        drawMatrixToCanvas(qrSubCv, mat, 4, "#081E3F");
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(qrSubCv, qrX + 18, qrY + 18, qrBoxSize - 36, qrBoxSize - 36);
      }
    }

    var subMetaParts = [];
    if (meta.transformer_label) subMetaParts.push(L("trLbl") + ": " + meta.transformer_label);
    if (meta.location) subMetaParts.push(meta.location);
    if (meta.main_breaker_rating && meta.main_breaker_rating !== "-") {
      subMetaParts.push(meta.main_breaker_rating);
    }
    var subLine = subMetaParts.join("   |   ");
    var nextY = 744;
    if (subLine) {
      ctx.fillStyle = "#1E3A5F";
      ctx.font = "800 21px system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif";
      ctx.fillText(subLine, W / 2, nextY, W - 90);
      nextY += 38;
    }

    ctx.fillStyle = "#475569";
    ctx.font = "700 17px ui-monospace, Consolas, monospace";
    ctx.fillText(meta.qr_value || ("JADE-PANEL:" + meta.panel_code), W / 2, nextY, W - 90);

    ctx.fillStyle = "#0A4D9C";
    ctx.font = "800 19px system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif";
    ctx.fillText(L("scanHint"), W / 2, H - 42, W - 90);

    return cv.toDataURL("image/png");
  }

  // -------------------------------------------------------------------------
  // Unified QR Modal using #modal-panel-qr (Seamless with jade_back_nav.js!)
  // -------------------------------------------------------------------------
  var modalState = {
    open: false,
    meta: null,
    dataUrl: "",
    stagedInfo: null
  };

  function ensureModalDomV124() {
    ensureStylesV124();
    if (!document.getElementById("jade-qr-print-sheet-v124")) {
      var ps = document.createElement("div");
      ps.id = "jade-qr-print-sheet-v124";
      ps.innerHTML = '<img id="jade-qr-print-img-v124" alt="QR Print">';
      document.body.appendChild(ps);
    }

    var ov = document.getElementById("modal-panel-qr");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "modal-panel-qr";
      ov.className = "hidden";
      document.body.appendChild(ov);
    }

    if (!ov.getAttribute("data-upgraded-v124")) {
      ov.setAttribute("data-upgraded-v124", "1");
      ov.style.cssText =
        "position:fixed;inset:0;z-index:100060;background:rgba(7,22,48,0.72);" +
        "backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);" +
        "display:flex;align-items:center;justify-content:center;padding:14px;overflow-y:auto;";
      ov.innerHTML =
        '<div id="jade-qr-card-v124" style="background:#FFFFFF;color:#10243E;width:100%;max-width:400px;border-radius:22px;padding:16px 16px 18px;box-shadow:0 20px 50px rgba(0,0,0,0.35);border:1px solid #DCE5F2;text-align:center;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
            '<h3 id="jqr124-title" style="font-size:16.5px;font-weight:900;color:#0A3D7A;margin:0;"></h3>' +
            '<button type="button" id="jqr124-close-x" style="border:none;background:#F1F5F9;color:#1E293B;width:34px;height:34px;border-radius:50%;font-size:18px;font-weight:900;cursor:pointer;line-height:1;">&times;</button>' +
          '</div>' +
          '<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:16px;padding:10px;margin-bottom:12px;">' +
            '<img id="jqr124-preview-img" alt="QR Code" style="width:100%;max-width:310px;height:auto;border-radius:12px;display:block;margin:0 auto;box-shadow:0 4px 14px rgba(10,45,95,0.10);">' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:9px;">' +
            '<button type="button" id="jqr124-btn-download" style="border:none;border-radius:13px;padding:12px 10px;font-size:14px;font-weight:900;font-family:inherit;background:#0A4D9C;color:#FFFFFF;cursor:pointer;box-shadow:0 4px 12px rgba(10,77,156,0.24);"></button>' +
            '<button type="button" id="jqr124-btn-print" style="border:none;border-radius:13px;padding:12px 10px;font-size:14px;font-weight:900;font-family:inherit;background:#EA6A15;color:#FFFFFF;cursor:pointer;box-shadow:0 4px 12px rgba(234,106,21,0.24);"></button>' +
          '</div>' +
          '<button type="button" id="jqr124-btn-share" style="width:100%;border:1.5px solid #CBD5E1;border-radius:12px;padding:9px 12px;font-size:13px;font-weight:800;font-family:inherit;background:#F8FAFC;color:#0F294A;cursor:pointer;"></button>' +
        '</div>';

      ov.addEventListener("click", function (ev) {
        if (ev.target === ov) window.closePanelQrModalV124();
      });
      document.getElementById("jqr124-close-x").addEventListener("click", function () {
        window.closePanelQrModalV124();
      });
      document.getElementById("jqr124-btn-download").addEventListener("click", handleDownloadQrV124);
      document.getElementById("jqr124-btn-print").addEventListener("click", handlePrintQrV124);
      document.getElementById("jqr124-btn-share").addEventListener("click", handleShareQrV124);
    }

    return ov;
  }

  async function stageStickerOnServer(saveHostCopy) {
    if (!modalState.dataUrl || !modalState.meta) return null;
    if (modalState.stagedInfo && !saveHostCopy) return modalState.stagedInfo;
    var tok = getToken();
    if (!tok) return null;
    try {
      var res = await window.fetch("/api/v124/qr-stage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + tok
        },
        body: JSON.stringify({
          panel_code: modalState.meta.panel_code,
          data_url: modalState.dataUrl,
          save_host_copy: Boolean(saveHostCopy)
        })
      });
      if (!res.ok) return null;
      var info = await res.json();
      if (info && info.ok) {
        modalState.stagedInfo = info;
        return info;
      }
    } catch (_) {}
    return null;
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(",");
    var bin = atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: "image/png" });
  }

  async function handleDownloadQrV124() {
    if (!modalState.dataUrl || !modalState.meta) return;
    var cleanCode = String(modalState.meta.panel_code || "PANEL").replace(/[^A-Za-z0-9._-]+/g, "_");
    var fname = "QR_" + cleanCode + ".png";

    notify(L("downloading"));
    var staged = await stageStickerOnServer(true);
    if (staged && staged.download_url) {
      var a = document.createElement("a");
      a.href = staged.download_url;
      a.download = staged.filename || fname;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (staged.saved_host_path) {
        notify(L("savedHostOk") + (staged.filename || fname));
      } else {
        notify(L("downloadedOk") + (staged.filename || fname));
      }
      return;
    }

    try {
      var blob = dataUrlToBlob(modalState.dataUrl);
      var bUrl = URL.createObjectURL(blob);
      var a2 = document.createElement("a");
      a2.href = bUrl;
      a2.download = fname;
      document.body.appendChild(a2);
      a2.click();
      a2.remove();
      setTimeout(function () { URL.revokeObjectURL(bUrl); }, 5000);
      notify(L("downloadedOk") + fname);
    } catch (_) {}
  }

  async function handlePrintQrV124() {
    if (!modalState.dataUrl || !modalState.meta) return;
    var printImg = document.getElementById("jade-qr-print-img-v124");
    if (printImg) printImg.src = modalState.dataUrl;

    var ua = navigator.userAgent || "";
    var isAndroidWebView = /;\s*wv\)/i.test(ua);

    if (isAndroidWebView && navigator.onLine !== false) {
      var staged = await stageStickerOnServer(false);
      if (staged && staged.print_url) {
        var opened = window.open(staged.print_url, "_blank");
        if (opened) return;
      }
    }

    notify(L("printingToast"));
    setTimeout(function () {
      try {
        window.print();
      } catch (_) {}
    }, 120);
  }

  async function handleShareQrV124() {
    if (!modalState.dataUrl || !modalState.meta) return;
    var cleanCode = String(modalState.meta.panel_code || "PANEL").replace(/[^A-Za-z0-9._-]+/g, "_");
    var fname = "QR_" + cleanCode + ".png";
    try {
      if (navigator.share) {
        var blob = dataUrlToBlob(modalState.dataUrl);
        var file = new File([blob], fname, { type: "image/png" });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "QR — " + modalState.meta.panel_code,
            text: (modalState.meta.name || "") + " (" + modalState.meta.panel_code + ")",
            files: [file]
          });
          return;
        }
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
    await handleDownloadQrV124();
  }

  window.closePanelQrModalV124 = function () {
    modalState.open = false;
    var ov = document.getElementById("modal-panel-qr");
    if (ov) {
      ov.classList.add("hidden");
      ov.style.setProperty("display", "none", "important");
    }
    var uni = document.getElementById("jade-unified-qr-overlay");
    if (uni) uni.classList.add("hidden");
  };

  window.closePanelQrModal = function () {
    window.closePanelQrModalV124();
  };

  window.openPanelQrModalV124 = async function (explicitPanelCode) {
    var meta = getActivePanelMeta();
    if (explicitPanelCode && typeof explicitPanelCode === "string") {
      meta.panel_code = explicitPanelCode.trim();
    }
    if (!meta.panel_code) {
      notify(L("noPanel"));
      return;
    }

    var ov = ensureModalDomV124();
    ov.dir = (I18N_V124[getLang()] || I18N_V124.ar).dir;
    document.getElementById("jqr124-title").textContent = L("modalTitle");
    document.getElementById("jqr124-btn-download").textContent = L("downloadBtn");
    document.getElementById("jqr124-btn-print").textContent = L("printBtn");
    document.getElementById("jqr124-btn-share").textContent = L("shareBtn");

    modalState.open = true;
    modalState.meta = meta;
    modalState.stagedInfo = null;

    var previewEl = document.getElementById("jqr124-preview-img");
    ov.classList.remove("hidden");
    ov.style.setProperty("display", "flex", "important");

    var initialUrl = await buildStickerDataUrlV124(meta);
    modalState.dataUrl = initialUrl;
    if (previewEl) previewEl.src = initialUrl;
    var printImg = document.getElementById("jade-qr-print-img-v124");
    if (printImg) printImg.src = initialUrl;

    var tok = getToken();
    if (tok && navigator.onLine !== false) {
      try {
        var r = await window.fetch("/api/v124/panel-qr-meta?code=" + encodeURIComponent(meta.panel_code), {
          headers: { "Authorization": "Bearer " + tok }
        });
        if (r.ok) {
          var srv = await r.json();
          if (srv && srv.ok && modalState.open && modalState.meta && modalState.meta.panel_code === meta.panel_code) {
            var enriched = {
              panel_code: srv.panel_code || meta.panel_code,
              name: srv.name || meta.name,
              qr_value: srv.qr_value || meta.qr_value,
              transformer_number: srv.transformer_number || meta.transformer_number,
              transformer_label: srv.transformer_label || meta.transformer_label,
              location: srv.location || meta.location,
              main_breaker_rating: srv.main_breaker_rating || meta.main_breaker_rating
            };
            modalState.meta = enriched;
            modalState.stagedInfo = null;
            var hdUrl = await buildStickerDataUrlV124(enriched);
            modalState.dataUrl = hdUrl;
            if (previewEl) previewEl.src = hdUrl;
            if (printImg) printImg.src = hdUrl;
          }
        }
      } catch (_) {}
    }
  };

  function hookModalTriggers() {
    var origOpenModal = window.openModal;
    if (typeof origOpenModal === "function" && !origOpenModal.__jade_v124_hooked__) {
      var wrapped = function (id) {
        if (id === "modal-panel-qr") {
          window.openPanelQrModalV124();
          return;
        }
        return origOpenModal.apply(this, arguments);
      };
      wrapped.__jade_v124_hooked__ = true;
      window.openModal = wrapped;
    }
    window.printPanelQrLabel = function () {
      window.openPanelQrModalV124();
    };
  }

  function startBannerObserver() {
    hookModalTriggers();
    injectOrUpdateBlueBannerQrButton();

    var headingEl = document.getElementById("hub-panel-heading");
    if (headingEl && !headingEl.__jade_v124_obs__) {
      var obs = new MutationObserver(function () {
        if (!syncingBanner) {
          injectOrUpdateBlueBannerQrButton();
        }
      });
      obs.observe(headingEl, { childList: true, subtree: true });
      headingEl.__jade_v124_obs__ = obs;
    }

    var origOpenDetail = window.openPanelDetail;
    if (typeof origOpenDetail === "function" && !origOpenDetail.__jade_v124_hooked__) {
      var wrappedDetail = async function () {
        var res = await origOpenDetail.apply(this, arguments);
        setTimeout(injectOrUpdateBlueBannerQrButton, 20);
        setTimeout(injectOrUpdateBlueBannerQrButton, 180);
        return res;
      };
      wrappedDetail.__jade_v124_hooked__ = true;
      window.openPanelDetail = wrappedDetail;
    }
  }

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && modalState.open) {
      window.closePanelQrModalV124();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startBannerObserver);
  } else {
    startBannerObserver();
  }
  window.addEventListener("load", function () {
    hookModalTriggers();
    injectOrUpdateBlueBannerQrButton();
  });
})();
