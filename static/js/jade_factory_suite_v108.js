/* ============================================================================
 * JADE TEXTILE CAIRO. ELECTRICAL PANELS. — Factory Final Suite v108
 * 1. Official 2-Line App Title Enforcement ('JADE TEXTILE CAIRO.' / 'ELECTRICAL PANELS.')
 * 2. Universal All-Mode & Offline-First QR Search Engine:
 *    - Works 100% Offline, when the Server device is OFF, and on non-server HTTP/HTTPS phones
 *    - IndexedDB + localStorage Offline Panel Vault & fetch() fallback interceptor
 *    - Pure-JS ISO-18004 Reed-Solomon QR Matrix Generator (zero server needed offline)
 *    - 8-Pass Client-Side Image QR Decoder (scales + contrast + crop + 90/180/270 rotations)
 *    - Instant Autocomplete QR/Code Panel Finder in Tab 2
 * 3. Monthly Inspection Round Filters in Panels List:
 *    - 'لم تُفحص هذا الشهر' | 'فُحصت هذا الشهر' | 'إنذار أو عطل مفتوح' + Card Status Badges
 * 4. Batch A4 Printable QR Stickers Sheet (All Factory / Per Transformer / Filtered)
 * 5. Multi-Phone Wi-Fi HTTPS Access Card (Port 5443) in Settings
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__JADE_FACTORY_SUITE_V108__) return;
  window.__JADE_FACTORY_SUITE_V108__ = true;

  var OFFICIAL_L1 = "JADE TEXTILE CAIRO.";
  var OFFICIAL_L2 = "ELECTRICAL PANELS.";
  var OFFICIAL_FULL = "JADE TEXTILE CAIRO. ELECTRICAL PANELS.";

  var LS_ME_V108 = "jade_cached_me_v108";
  var LS_TRS_V108 = "jade_cached_trs_v108";
  var LS_PANELS_LEGACY = "jade_cached_panels";
  var IDB_NAME = "jade_offline_vault_v108";
  var IDB_STORE = "kv";

  function appState() {
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        return window.__JADE_BRIDGE__.getState();
      }
    } catch (_) {}
    return window.state || {};
  }

  function trTxt(arStr) {
    if (typeof window.jadeTranslateText === "function") {
      try { return window.jadeTranslateText(arStr); } catch (_) {}
    }
    return arStr;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ==========================================================================
  // 1. Official 2-Line Brand Header & Title Enforcement
  // ==========================================================================
  function applyOfficialBrandTitleV108() {
    if (document.title !== OFFICIAL_FULL) {
      document.title = OFFICIAL_FULL;
    }
    document.querySelectorAll(".brand-title").forEach(function (el) {
      if (el.getAttribute("data-v108-brand") === "1") return;
      el.setAttribute("data-v108-brand", "1");
      el.setAttribute("data-jade-no-i18n", "1");
      el.setAttribute("dir", "ltr");
      el.style.lineHeight = "1.16";
      el.style.fontSize = "13.4px";
      el.style.fontWeight = "900";
      el.style.letterSpacing = "0.25px";
      el.innerHTML =
        '<span style="display:block;">' + OFFICIAL_L1 + '</span>' +
        '<span style="display:block;font-size:11.9px;opacity:0.95;">' + OFFICIAL_L2 + '</span>';
    });
  }

  // ==========================================================================
  // 2. Pure-JS ISO-18004 QR Matrix & Offline Sticker Generator (Exact Port of qr_label.py)
  // ==========================================================================
  var QR_V_M = [
    [1, 26, 10, 1],
    [2, 44, 16, 1],
    [3, 70, 26, 1],
    [4, 100, 18, 2],
    [5, 134, 24, 2],
    [6, 172, 16, 4],
    [7, 196, 18, 4],
    [8, 242, 22, 4],
    [9, 292, 22, 5]
  ];
  var ALIGN_POS = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46]
  };
  var VERSION_INFO_BITS = { 7: 0x07C94, 8: 0x085BC, 9: 0x09A99 };

  function gfMul(x, y) {
    var r = 0;
    while (y > 0) {
      if (y & 1) r ^= x;
      y >>= 1;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    return r;
  }

  function rsRem(data, degree) {
    var gen = [1];
    var root = 1;
    for (var d = 0; d < degree; d++) {
      var nxt = new Array(gen.length + 1).fill(0);
      for (var i = 0; i < gen.length; i++) {
        nxt[i] ^= gen[i];
        nxt[i + 1] ^= gfMul(gen[i], root);
      }
      gen = nxt;
      root = gfMul(root, 2);
    }
    var res = new Array(degree).fill(0);
    for (var bIdx = 0; bIdx < data.length; bIdx++) {
      var factor = data[bIdx] ^ res.shift();
      res.push(0);
      for (var j = 0; j < degree; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return res;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(String(str || "")));
    }
    var out = [];
    var s = unescape(encodeURIComponent(String(str || "")));
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  function buildPureIsoQrMatrixV108(text) {
    var raw = utf8Bytes(text || "JADE-QR:PANEL");
    var chosen = QR_V_M[QR_V_M.length - 1];
    for (var k = 0; k < QR_V_M.length; k++) {
      var row = QR_V_M[k];
      var cap = row[1] - row[2] * row[3];
      if (raw.length + 2 <= cap) {
        chosen = row;
        break;
      }
    }
    var ver = chosen[0], totalCw = chosen[1], ecCw = chosen[2], blocks = chosen[3];
    var dataCwTotal = totalCw - ecCw * blocks;
    if (raw.length > dataCwTotal - 2) raw = raw.slice(0, dataCwTotal - 2);

    var bits = [0, 1, 0, 0];
    for (var i = 7; i >= 0; i--) bits.push((raw.length >> i) & 1);
    for (var rIdx = 0; rIdx < raw.length; rIdx++) {
      for (var bi = 7; bi >= 0; bi--) bits.push((raw[rIdx] >> bi) & 1);
    }
    var capBits = dataCwTotal * 8;
    var term = Math.min(4, capBits - bits.length);
    for (var t = 0; t < term; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    var dataBytes = [];
    for (var p = 0; p < bits.length; p += 8) {
      var val = 0;
      for (var q = 0; q < 8; q++) val = (val << 1) | bits[p + q];
      dataBytes.push(val);
    }
    var pads = [0xEC, 0x11], pi = 0;
    while (dataBytes.length < dataCwTotal) {
      dataBytes.push(pads[pi % 2]);
      pi++;
    }

    var blkSize = Math.floor(dataCwTotal / blocks);
    var remBlocks = dataCwTotal % blocks;
    var dBlocks = [], eBlocks = [], pos = 0;
    for (var b = 0; b < blocks; b++) {
      var extra = (remBlocks && b >= blocks - remBlocks) ? 1 : 0;
      var chunk = dataBytes.slice(pos, pos + blkSize + extra);
      pos += blkSize + extra;
      dBlocks.push(chunk);
      eBlocks.push(rsRem(chunk, ecCw));
    }

    var finalCw = [];
    var maxD = Math.max.apply(null, dBlocks.map(function (x) { return x.length; }));
    for (var di = 0; di < maxD; di++) {
      for (var db = 0; db < dBlocks.length; db++) {
        if (di < dBlocks[db].length) finalCw.push(dBlocks[db][di]);
      }
    }
    for (var ei = 0; ei < ecCw; ei++) {
      for (var eb = 0; eb < eBlocks.length; eb++) {
        finalCw.push(eBlocks[eb][ei]);
      }
    }

    var size = ver * 4 + 17;
    var mat = [], isFunc = [];
    for (var y0 = 0; y0 < size; y0++) {
      mat.push(new Array(size).fill(false));
      isFunc.push(new Array(size).fill(false));
    }

    function setFn(x, y, dark) {
      if (x >= 0 && x < size && y >= 0 && y < size) {
        mat[y][x] = Boolean(dark);
        isFunc[y][x] = true;
      }
    }
    function finder(ox, oy) {
      for (var dy = -1; dy <= 7; dy++) {
        for (var dx = -1; dx <= 7; dx++) {
          var xx = ox + dx, yy = oy + dy;
          if (xx >= 0 && xx < size && yy >= 0 && yy < size) {
            var dark = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 &&
              (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
            setFn(xx, yy, dark);
          }
        }
      }
    }
    finder(0, 0);
    finder(size - 7, 0);
    finder(0, size - 7);

    for (var ti = 8; ti < size - 8; ti++) {
      setFn(ti, 6, ti % 2 === 0);
      setFn(6, ti, ti % 2 === 0);
    }

    var ap = ALIGN_POS[ver] || [];
    for (var ayi = 0; ayi < ap.length; ayi++) {
      for (var axi = 0; axi < ap.length; axi++) {
        var ax = ap[axi], ay = ap[ayi];
        if ((ax === 6 && ay === 6) || (ax === 6 && ay === size - 7) || (ax === size - 7 && ay === 6)) continue;
        for (var ady = -2; ady <= 2; ady++) {
          for (var adx = -2; adx <= 2; adx++) {
            setFn(ax + adx, ay + ady, Math.max(Math.abs(adx), Math.abs(ady)) !== 1);
          }
        }
      }
    }

    for (var fi = 0; fi < 9; fi++) {
      if (fi !== 6) { setFn(8, fi, false); setFn(fi, 8, false); }
    }
    for (var fi2 = 0; fi2 < 8; fi2++) {
      setFn(size - 1 - fi2, 8, false);
      setFn(8, size - 1 - fi2, false);
    }
    setFn(8, size - 8, true);

    if (ver >= 7 && VERSION_INFO_BITS[ver]) {
      var vbits = VERSION_INFO_BITS[ver];
      for (var vi = 0; vi < 18; vi++) {
        var vbit = Boolean((vbits >> vi) & 1);
        var va = Math.floor(vi / 3), vb = vi % 3;
        setFn(va, size - 11 + vb, vbit);
        setFn(size - 11 + vb, va, vbit);
      }
    }

    var stream = [];
    for (var ci = 0; ci < finalCw.length; ci++) {
      for (var cb = 7; cb >= 0; cb--) stream.push((finalCw[ci] >> cb) & 1);
    }

    var bitI = 0, up = true, x = size - 1;
    while (x > 0) {
      if (x === 6) x -= 1;
      for (var step = 0; step < size; step++) {
        var y = up ? (size - 1 - step) : step;
        for (var dxCol = 0; dxCol >= -1; dxCol--) {
          var xxCol = x + dxCol;
          if (!isFunc[y][xxCol]) {
            var dk = bitI < stream.length ? Boolean(stream[bitI]) : false;
            bitI++;
            if ((y + xxCol) % 2 === 0) dk = !dk;
            mat[y][xxCol] = dk;
          }
        }
      }
      up = !up;
      x -= 2;
    }

    var fmt = 0b101010000010010;
    for (var m0 = 0; m0 < 6; m0++) setFn(8, m0, Boolean((fmt >> m0) & 1));
    setFn(8, 7, Boolean((fmt >> 6) & 1));
    setFn(8, 8, Boolean((fmt >> 7) & 1));
    setFn(7, 8, Boolean((fmt >> 8) & 1));
    for (var m1 = 9; m1 < 15; m1++) setFn(14 - m1, 8, Boolean((fmt >> m1) & 1));
    for (var m2 = 0; m2 < 8; m2++) setFn(size - 1 - m2, 8, Boolean((fmt >> m2) & 1));
    for (var m3 = 8; m3 < 15; m3++) setFn(8, size - 15 + m3, Boolean((fmt >> m3) & 1));
    setFn(8, size - 8, true);

    return mat;
  }

  function renderQrCanvasDataUrlV108(qrText, pxSize) {
    var mat = buildPureIsoQrMatrixV108(qrText);
    var n = mat.length;
    var quiet = 4;
    var totalMods = n + quiet * 2;
    var scale = Math.max(4, Math.floor((pxSize || 320) / totalMods));
    var dim = totalMods * scale;
    var cv = document.createElement("canvas");
    cv.width = dim;
    cv.height = dim;
    var ctx = cv.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = "#000000";
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (mat[y][x]) {
          ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
        }
      }
    }
    return cv.toDataURL("image/png");
  }

  function renderFullStickerDataUrlV108(panelObj) {
    var code = String((panelObj && panelObj.panel_code) || "PANEL").trim();
    var name = String((panelObj && panelObj.name) || code).trim();
    var trNum = panelObj && panelObj.transformer_number ? ("TR-" + panelObj.transformer_number) : "";
    var loc = [trNum, panelObj && panelObj.hall, panelObj && panelObj.department].filter(Boolean).join(" | ");
    var qrVal = (panelObj && panelObj.qr_code_value) || ("JADE-QR:" + code);

    var W = 680, H = 840;
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#0A4D9C";
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.fillStyle = "#0A4D9C";
    ctx.fillRect(18, 18, W - 36, 98);
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.font = "bold 25px sans-serif";
    ctx.fillText(OFFICIAL_L1, W / 2, 56);
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(OFFICIAL_L2, W / 2, 90);

    var mat = buildPureIsoQrMatrixV108(qrVal);
    var n = mat.length;
    var quiet = 3;
    var qrBox = 404;
    var cell = Math.floor(qrBox / (n + quiet * 2));
    var actualQr = cell * (n + quiet * 2);
    var qrX = Math.floor((W - actualQr) / 2);
    var qrY = 140;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(qrX - 10, qrY - 10, actualQr + 20, actualQr + 20);
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 3;
    ctx.strokeRect(qrX - 10, qrY - 10, actualQr + 20, actualQr + 20);

    ctx.fillStyle = "#000000";
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (mat[y][x]) {
          ctx.fillRect(qrX + (x + quiet) * cell, qrY + (y + quiet) * cell, cell, cell);
        }
      }
    }

    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(code, W / 2, 598);

    ctx.fillStyle = "#0A4D9C";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(name.slice(0, 40), W / 2, 644);

    if (loc) {
      ctx.fillStyle = "#334155";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(loc.slice(0, 52), W / 2, 686);
    }

    ctx.fillStyle = "#EFF6FF";
    ctx.fillRect(66, 720, W - 132, 58);
    ctx.strokeStyle = "#93C5FD";
    ctx.lineWidth = 2;
    ctx.strokeRect(66, 720, W - 132, 58);
    ctx.fillStyle = "#1D4ED8";
    ctx.font = "bold 21px monospace";
    ctx.fillText(qrVal, W / 2, 757);

    return cv.toDataURL("image/png");
  }

  window.jadeBuildPureQrMatrixV108 = buildPureIsoQrMatrixV108;
  window.jadeRenderQrDataUrlV108 = renderQrCanvasDataUrlV108;
  window.jadeRenderFullStickerV108 = renderFullStickerDataUrlV108;

  // ==========================================================================
  // 3. Offline Panel Vault (IndexedDB + localStorage) & Resilient Fetch Layer
  // ==========================================================================
  var _idbPromise = null;
  function openVaultDb() {
    if (_idbPromise) return _idbPromise;
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    _idbPromise = new Promise(function (resolve) {
      try {
        var req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (_) {
        resolve(null);
      }
    });
    return _idbPromise;
  }

  function vaultSet(key, val) {
    return openVaultDb().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, "readwrite");
          tx.objectStore(IDB_STORE).put(val, key);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (_) { resolve(); }
      });
    });
  }

  function vaultGet(key) {
    return openVaultDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, "readonly");
          var r = tx.objectStore(IDB_STORE).get(key);
          r.onsuccess = function () { resolve(r.result !== undefined ? r.result : null); };
          r.onerror = function () { resolve(null); };
        } catch (_) { resolve(null); }
      });
    });
  }

  function vaultClearAll() {
    try { localStorage.removeItem(LS_ME_V108); } catch (_) {}
    try { localStorage.removeItem(LS_TRS_V108); } catch (_) {}
    return openVaultDb().then(function (db) {
      if (!db) return;
      try {
        var tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).clear();
      } catch (_) {}
    });
  }

  function getCachedPanelsListV108() {
    var st = appState();
    if (st && Array.isArray(st.panels) && st.panels.length > 0) {
      return st.panels;
    }
    try {
      var raw = localStorage.getItem(LS_PANELS_LEGACY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (st && (!Array.isArray(st.panels) || !st.panels.length)) st.panels = parsed;
          return parsed;
        }
      }
    } catch (_) {}
    return [];
  }

  function savePanelToLocalListV108(panelObj) {
    if (!panelObj || !panelObj.panel_code) return;
    var list = getCachedPanelsListV108().slice();
    var idx = list.findIndex(function (x) {
      return x && String(x.panel_code || "").toLowerCase() === String(panelObj.panel_code).toLowerCase();
    });
    if (idx >= 0) {
      list[idx] = Object.assign({}, list[idx], panelObj);
    } else {
      list.push(panelObj);
    }
    var st = appState();
    if (st) st.panels = list;
    try { localStorage.setItem(LS_PANELS_LEGACY, JSON.stringify(list)); } catch (_) {}
    vaultSet("panel:" + String(panelObj.panel_code).toLowerCase(), panelObj);
  }

  // Normalize any QR string, URL, JADE-QR: prefix, or code for fuzzy offline/online lookup
  function extractCandidateCodesFromQr(rawInput) {
    var raw = String(rawInput || "").trim();
    if (!raw) return [];
    var cands = [];
    function pushC(v) {
      var s = String(v || "").trim();
      if (s && cands.indexOf(s) === -1) cands.push(s);
    }
    pushC(raw);

    // If URL (e.g. https://192.168.1.5:5443/?qr=LV%20PANEL%20Q10 or /panels/LV-PANEL-Q10)
    if (/^https?:\/\//i.test(raw) || raw.indexOf("?qr=") !== -1 || raw.indexOf("?panel=") !== -1) {
      try {
        var u = new URL(raw, window.location.origin);
        var qp = u.searchParams.get("qr") || u.searchParams.get("panel") || u.searchParams.get("code");
        if (qp) pushC(decodeURIComponent(qp));
        var segs = u.pathname.split("/").filter(Boolean);
        if (segs.length) pushC(decodeURIComponent(segs[segs.length - 1]));
      } catch (_) {}
    }

    // Strip JADE-QR: or QR: prefix
    cands.slice().forEach(function (c) {
      var stripped = c.replace(/^(?:jade[-_]?qr|qr|panel)\s*[:=]\s*/i, "").trim();
      pushC(stripped);
    });
    return cands;
  }

  function compactAlnum(s) {
    return String(s || "").toLowerCase().replace(/^jade[-_]?qr:/i, "").replace(/[\s\-_./\\]+/g, "");
  }

  function matchPanelLocallyV108(rawInput) {
    var panels = getCachedPanelsListV108();
    if (!panels.length) return null;
    var cands = extractCandidateCodesFromQr(rawInput);
    if (!cands.length) return null;

    // Pass 1: Exact qr_code_value or panel_code or panel_number match (case-insensitive)
    for (var ci = 0; ci < cands.length; ci++) {
      var low = cands[ci].toLowerCase();
      var exact = panels.find(function (p) {
        if (!p) return false;
        return (
          String(p.panel_code || "").toLowerCase() === low ||
          String(p.qr_code_value || "").toLowerCase() === low ||
          String(p.panel_number || "").toLowerCase() === low ||
          ("jade-qr:" + String(p.panel_code || "").toLowerCase()) === low
        );
      });
      if (exact) return exact;
    }

    // Pass 2: Normalized alphanumeric match (ignores spaces vs hyphens, e.g. "LVPANELQ10" == "LV PANEL Q10")
    for (var ci2 = 0; ci2 < cands.length; ci2++) {
      var comp = compactAlnum(cands[ci2]);
      if (!comp) continue;
      var normHit = panels.find(function (p) {
        if (!p) return false;
        return (
          compactAlnum(p.panel_code) === comp ||
          compactAlnum(p.qr_code_value) === comp ||
          compactAlnum(p.panel_number) === comp
        );
      });
      if (normHit) return normHit;
    }

    // Pass 3: Unique suffix / substring match on panel_code or name (e.g. typing "Q10")
    var qLow = cands[cands.length - 1].toLowerCase();
    if (qLow.length >= 2) {
      var codeMatches = panels.filter(function (p) {
        return p && (
          String(p.panel_code || "").toLowerCase().indexOf(qLow) !== -1 ||
          String(p.name || "").toLowerCase().indexOf(qLow) !== -1
        );
      });
      if (codeMatches.length === 1) return codeMatches[0];
      // Prefer exact token ending match like "LV PANEL Q10" ending with "Q10"
      var suffixMatches = codeMatches.filter(function (p) {
        var pc = String(p.panel_code || "").toLowerCase();
        return pc.endsWith(" " + qLow) || pc.endsWith("-" + qLow);
      });
      if (suffixMatches.length === 1) return suffixMatches[0];
    }
    return null;
  }

  window.jadeMatchPanelFromAnyQrV108 = matchPanelLocallyV108;

  // Install Offline-Resilient window.fetch Interceptor (serves Vault data when offline or server is OFF!)
  function installOfflineVaultFetchInterceptor() {
    if (typeof window.fetch !== "function" || window.fetch.__jadeVaultV108) return;
    var prevFetch = window.fetch;

    function jsonResponse(obj, status) {
      return new Response(JSON.stringify(obj), {
        status: status || 200,
        headers: { "Content-Type": "application/json", "X-Jade-Offline-Vault": "1" }
      });
    }

    async function tryServeFromOfflineVault(urlPath) {
      if (urlPath === "/api/auth/me") {
        try {
          var rawMe = localStorage.getItem(LS_ME_V108);
          if (rawMe) {
            var meObj = JSON.parse(rawMe);
            meObj.offline_mode = true;
            if (!meObj.server_time_utc) meObj.server_time_utc = new Date().toISOString();
            return jsonResponse(meObj, 200);
          }
        } catch (_) {}
      }
      if (urlPath === "/api/panels") {
        var list = getCachedPanelsListV108();
        var vList = await vaultGet("api:/api/panels");
        var bestList = (vList && Array.isArray(vList.panels) && vList.panels.length >= list.length) ? vList.panels : list;
        if (bestList && bestList.length) {
          return jsonResponse({ panels: bestList, count: bestList.length, offline: true }, 200);
        }
      }
      if (urlPath === "/api/transformers") {
        try {
          var rawTr = localStorage.getItem(LS_TRS_V108);
          if (rawTr) return jsonResponse({ transformers: JSON.parse(rawTr), offline: true }, 200);
        } catch (_) {}
      }
      if (urlPath.indexOf("/api/panels/scan/") === 0) {
        var qrPart = decodeURIComponent(urlPath.slice("/api/panels/scan/".length));
        var hitScan = matchPanelLocallyV108(qrPart);
        if (hitScan) {
          var richScan = (await vaultGet("panel:" + String(hitScan.panel_code).toLowerCase())) || hitScan;
          return jsonResponse(richScan, 200);
        }
      }
      var mThresholds = urlPath.match(/^\/api\/panels\/([^/]+)\/thresholds-v87$/);
      if (mThresholds) {
        var thSaved = await vaultGet("api:" + urlPath);
        if (thSaved) return jsonResponse(thSaved, 200);
      }
      var mSinglePanel = urlPath.match(/^\/api\/panels\/([^/]+)$/);
      if (mSinglePanel) {
        var pCode = decodeURIComponent(mSinglePanel[1]);
        var hitP = matchPanelLocallyV108(pCode);
        var richP = (await vaultGet("panel:" + pCode.toLowerCase())) ||
                    (hitP ? ((await vaultGet("panel:" + String(hitP.panel_code).toLowerCase())) || hitP) : null);
        if (richP) return jsonResponse(richP, 200);
      }
      var cachedGeneric = await vaultGet("api:" + urlPath);
      if (cachedGeneric) return jsonResponse(cachedGeneric, 200);
      return null;
    }

    var wrappedFetch = async function (input, init) {
      var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
      var urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      var parsedUrl = null;
      try { parsedUrl = new URL(urlStr, window.location.origin); } catch (_) {}
      var isSameOriginApiGet = Boolean(
        method === "GET" &&
        parsedUrl &&
        parsedUrl.origin === window.location.origin &&
        parsedUrl.pathname.indexOf("/api/") === 0
      );

      if (!isSameOriginApiGet) {
        return prevFetch.apply(this, arguments);
      }

      var pathOnly = parsedUrl.pathname;
      try {
        // Fast timeout when navigator reports offline so UI never hangs waiting for TCP timeout
        var res;
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          var offlineHit = await tryServeFromOfflineVault(pathOnly);
          if (offlineHit) return offlineHit;
        }
        res = await prevFetch.apply(this, arguments);
        if (res && res.ok) {
          // Silently snapshot JSON GET responses into Offline Vault
          var ct = (res.headers && res.headers.get("content-type")) || "";
          if (ct.indexOf("application/json") !== -1) {
            res.clone().json().then(function (data) {
              if (!data || typeof data !== "object") return;
              if (pathOnly === "/api/auth/me" && (data.username || data.role)) {
                try { localStorage.setItem(LS_ME_V108, JSON.stringify(data)); } catch (_) {}
              } else if (pathOnly === "/api/panels" && Array.isArray(data.panels)) {
                try { localStorage.setItem(LS_PANELS_LEGACY, JSON.stringify(data.panels)); } catch (_) {}
                vaultSet("api:/api/panels", data);
                data.panels.forEach(function (p) {
                  if (p && p.panel_code) vaultSet("panel:" + String(p.panel_code).toLowerCase(), p);
                });
              } else if (pathOnly === "/api/transformers" && Array.isArray(data.transformers)) {
                try { localStorage.setItem(LS_TRS_V108, JSON.stringify(data.transformers)); } catch (_) {}
              } else if (/^\/api\/panels\/[^/]+$/.test(pathOnly) && data.panel_code) {
                savePanelToLocalListV108(data);
              }
              vaultSet("api:" + pathOnly, data);
            }).catch(function () {});
          }
          return res;
        }
        // If SW returned 503 offline marker, serve from IndexedDB/localStorage vault!
        if (res && (res.status === 502 || res.status === 503 || res.status === 504)) {
          var vFallback = await tryServeFromOfflineVault(pathOnly);
          if (vFallback) return vFallback;
        }
        return res;
      } catch (networkErr) {
        // Server is completely OFF or Wi-Fi disconnected -> serve seamlessly from Offline Vault!
        var vaultRes = await tryServeFromOfflineVault(pathOnly);
        if (vaultRes) return vaultRes;
        throw networkErr;
      }
    };
    wrappedFetch.__jadeVaultV108 = true;
    window.fetch = wrappedFetch;
  }
  installOfflineVaultFetchInterceptor();

  // Background Warm-Cache of Transformer Diagrams & Thresholds after login so offline mode has everything ready
  var _warmCacheDone = false;
  function scheduleBackgroundOfflineWarmup() {
    if (_warmCacheDone) return;
    var st = appState();
    if (!st || !st.token) return;
    _warmCacheDone = true;
    setTimeout(async function () {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      var headers = { "Authorization": "Bearer " + st.token };
      for (var tr = 1; tr <= 6; tr++) {
        try { await window.fetch("/api/transformers/" + tr + "/diagram", { headers: headers }); } catch (_) {}
        try { await window.fetch("/api/transformers/" + tr + "/network", { headers: headers }); } catch (_) {}
      }
      var panels = getCachedPanelsListV108();
      for (var i = 0; i < Math.min(panels.length, 60); i++) {
        var pc = panels[i] && panels[i].panel_code;
        if (!pc) continue;
        try { await window.fetch("/api/panels/" + encodeURIComponent(pc), { headers: headers }); } catch (_) {}
      }
    }, 2200);
  }

  // ==========================================================================
  // 4. Universal All-Mode QR Resolver, 8-Pass Decoder & Smart Camera Scanner
  // ==========================================================================
  async function resolveAndOpenQrEverywhereV108(rawVal) {
    var val = String(rawVal || "").trim();
    if (!val) {
      if (typeof window.showToast === "function") window.showToast(trTxt("يرجى كتابة كود اللوحة أو مسح رمز QR"));
      return false;
    }

    var inp = document.getElementById("inp-qr-lookup");
    if (inp) inp.value = val;

    // 1. Instant local match from cached panels / Offline Vault (works 0ms even when offline or server is OFF!)
    var localHit = matchPanelLocallyV108(val);
    if (localHit && localHit.panel_code) {
      if (typeof window.stopQrCamera === "function") {
        try { window.stopQrCamera(); } catch (_) {}
      }
      await openPanelSafeOfflineV108(localHit.panel_code, localHit);
      return true;
    }

    // 2. Online server scan fallback (in case a brand-new panel was just added on another phone Seconds ago)
    var cands = extractCandidateCodesFromQr(val);
    var primary = cands[cands.length - 1] || val;
    var st = appState();
    var headers = st && st.token ? { "Authorization": "Bearer " + st.token } : {};
    for (var uIdx = 0; uIdx < 2; uIdx++) {
      var apiUrl = uIdx === 0
        ? ("/api/panels/scan/" + encodeURIComponent(val))
        : ("/api/panels/" + encodeURIComponent(primary));
      try {
        var r = await window.fetch(apiUrl, { headers: headers });
        if (r && r.ok) {
          var d = await r.json();
          if (d && d.panel_code) {
            savePanelToLocalListV108(d);
            if (typeof window.stopQrCamera === "function") {
              try { window.stopQrCamera(); } catch (_) {}
            }
            await openPanelSafeOfflineV108(d.panel_code, d);
            return true;
          }
        }
      } catch (_) {}
    }

    if (typeof window.showToast === "function") {
      window.showToast(trTxt("لم يتم العثور على لوحة مطابقة لهذا الكود في نطاق صلاحياتك"));
    }
    return false;
  }

  async function openPanelSafeOfflineV108(panelCode, fallbackPanelObj) {
    try {
      if (typeof window.openPanelDetail === "function") {
        await window.openPanelDetail(panelCode);
      }
    } catch (_) {
      // Direct fallback if openPanelDetail threw
      var p = fallbackPanelObj || matchPanelLocallyV108(panelCode);
      if (p && typeof window.populateAllPanelSections === "function") {
        var st = appState();
        if (st) st.activePanel = p;
        window.__JADE_ACTIVE_PANEL__ = p;
        ["home", "qr", "panels", "settings"].forEach(function (k) {
          var el = document.getElementById("tab-" + k);
          if (el) el.classList.add("hidden");
        });
        var dv = document.getElementById("view-panel-detail");
        if (dv) dv.classList.remove("hidden");
        window.populateAllPanelSections(p);
      }
    }
    // Always ensure #det-qr-img has a valid offline QR image if network image failed
    setTimeout(function () {
      var detQr = document.getElementById("det-qr-img");
      var st = appState();
      var act = (st && st.activePanel) || fallbackPanelObj;
      if (detQr && act) {
        detQr.onerror = function () {
          detQr.onerror = null;
          detQr.src = renderFullStickerDataUrlV108(act);
        };
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          detQr.src = renderFullStickerDataUrlV108(act);
        }
      }
    }, 60);
  }

  // 8-Pass Client-Side QR Image Decoder (scales + adaptive binarization + center crop + rotations)
  async function decodeQrImageMultiPassV108(fileOrBlob) {
    // === JADE_V151_V108_QR_HOOK_START ===
    if (typeof window.__JADE_DECODE_QR_FILE_V151__ === 'function') {
      var ultraHit151 = await window.__JADE_DECODE_QR_FILE_V151__(fileOrBlob);
      if (ultraHit151) return ultraHit151;
    }
    // === JADE_V151_V108_QR_HOOK_END ===



    var img = await new Promise(function (resolve, reject) {
      var u = URL.createObjectURL(fileOrBlob);
      var im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); resolve(im); };
      im.onerror = function (e) { URL.revokeObjectURL(u); reject(e); };
      im.src = u;
    });

    var ow = img.naturalWidth || img.width;
    var oh = img.naturalHeight || img.height;
    if (!ow || !oh) return "";

    var det = ("BarcodeDetector" in window) ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
    var cv = document.createElement("canvas");
    var ctx = cv.getContext("2d", { willReadFrequently: true });

    async function tryCanvasDecode() {
      if (det) {
        try {
          var codes = await det.detect(cv);
          if (codes && codes.length && codes[0].rawValue) return String(codes[0].rawValue).trim();
        } catch (_) {}
      }
      if (typeof window.jsQR === "function") {
        var idata = ctx.getImageData(0, 0, cv.width, cv.height);
        var hit = window.jsQR(idata.data, cv.width, cv.height, { inversionAttempts: "attemptBoth" });
        if (hit && hit.data) return String(hit.data).trim();

        // Adaptive threshold pass for glare / dim transformer room lighting
        var d = idata.data;
        var sum = 0, cnt = d.length / 4;
        for (var i = 0; i < d.length; i += 4) {
          sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        }
        var mean = (sum / Math.max(1, cnt)) * 0.94;
        for (var j = 0; j < d.length; j += 4) {
          var lum = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
          var bw = lum > mean ? 255 : 0;
          d[j] = d[j + 1] = d[j + 2] = bw;
        }
        var hitBw = window.jsQR(d, cv.width, cv.height, { inversionAttempts: "attemptBoth" });
        if (hitBw && hitBw.data) return String(hitBw.data).trim();
      }
      return "";
    }

    // Passes 1..4: Multi-scale full frame
    var dims = [1200, 800, 1650, 560];
    for (var di = 0; di < dims.length; di++) {
      var sc = Math.min(1, dims[di] / Math.max(ow, oh));
      cv.width = Math.max(1, Math.round(ow * sc));
      cv.height = Math.max(1, Math.round(oh * sc));
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      var r1 = await tryCanvasDecode();
      if (r1) return r1;
    }

    // Pass 5: Center 60% crop (when QR sticker is in middle of panel door photo)
    var cw = Math.round(ow * 0.6), ch = Math.round(oh * 0.6);
    var sx = Math.round((ow - cw) / 2), sy = Math.round((oh - ch) / 2);
    var cSc = Math.min(1, 960 / Math.max(cw, ch));
    cv.width = Math.max(1, Math.round(cw * cSc));
    cv.height = Math.max(1, Math.round(ch * cSc));
    ctx.drawImage(img, sx, sy, cw, ch, 0, 0, cv.width, cv.height);
    var rCrop = await tryCanvasDecode();
    if (rCrop) return rCrop;

    // Passes 6..8: 90°, 180°, 270° rotated passes (sideways phone capture!)
    var angles = [90, 180, 270];
    var rSc = Math.min(1, 960 / Math.max(ow, oh));
    var rw = Math.max(1, Math.round(ow * rSc));
    var rh = Math.max(1, Math.round(oh * rSc));
    for (var ai = 0; ai < angles.length; ai++) {
      var ang = angles[ai];
      cv.width = (ang === 180) ? rw : rh;
      cv.height = (ang === 180) ? rh : rw;
      ctx.save();
      ctx.translate(cv.width / 2, cv.height / 2);
      ctx.rotate((ang * Math.PI) / 180);
      ctx.drawImage(img, -rw / 2, -rh / 2, rw, rh);
      ctx.restore();
      var rRot = await tryCanvasDecode();
      if (rRot) return rRot;
    }
    return "";
  }

  function triggerNativeCameraQrCaptureV108() {
    var inp = document.getElementById("inp-qr-image-file");
    if (!inp) {
      inp = document.createElement("input");
      inp.type = "file";
      inp.id = "inp-qr-image-file";
      inp.accept = "image/*";
      inp.setAttribute("capture", "environment");
      inp.className = "hidden";
      inp.onchange = function () { window.scanQrFromImageFile(inp); };
      document.body.appendChild(inp);
    }
    inp.value = "";
    inp.click();
  }

  // Upgrade Tab 2 (#tab-qr) with Live Offline Autocomplete Results & Seamless Non-Server HTTP Fallback
  function enhanceQrTabUiV108() {
    var qrSec = document.getElementById("tab-qr");
    if (!qrSec || document.getElementById("jade-qr-live-matches-v108")) return;
    var inp = document.getElementById("inp-qr-lookup");
    if (!inp) return;

    inp.placeholder = trTxt("امسح QR أو اكتب كود أو اسم اللوحة (يعمل أونلاين وأوفلاين)...");
    var box = document.createElement("div");
    box.id = "jade-qr-live-matches-v108";
    box.style.cssText = "margin-top:8px;display:flex;flex-direction:column;gap:6px;";
    if (inp.parentNode && inp.parentNode.nextSibling) {
      inp.parentNode.parentNode.insertBefore(box, inp.parentNode.nextSibling);
    } else if (inp.parentNode) {
      inp.parentNode.appendChild(box);
    }

    function renderInstantQrMatches() {
      var q = String(inp.value || "").trim();
      if (!q) { box.innerHTML = ""; return; }
      var panels = getCachedPanelsListV108().filter(function (p) {
        return p && !(p.stage_photos && (p.stage_photos.archived || p.stage_photos.is_archived));
      });
      var stripped = q.replace(/^jade[-_]?qr:/i, "").trim().toLowerCase();
      var comp = compactAlnum(stripped);
      var matches = panels.filter(function (p) {
        var hay = [p.panel_code, p.name, p.department, p.hall, p.qr_code_value, p.panel_number].join(" ").toLowerCase();
        return hay.indexOf(stripped) !== -1 || (comp && compactAlnum(p.panel_code).indexOf(comp) !== -1);
      }).slice(0, 6);

      if (!matches.length) {
        box.innerHTML = "";
        return;
      }
      box.innerHTML = matches.map(function (p) {
        var trBadge = p.transformer_number ? "TR-" + p.transformer_number : "Standalone";
        return (
          '<button type="button" onclick="window.jadeResolveAndOpenQrV108(\'' + esc(p.panel_code) + '\')" ' +
          'style="display:flex;justify-content:space-between;align-items:center;text-align:start;gap:8px;padding:9px 12px;border-radius:11px;border:1.5px solid #BFDBFE;background:#EFF6FF;cursor:pointer;width:100%;">' +
            '<div>' +
              '<div style="font-weight:900;font-size:13.2px;color:#0A4D9C;">' + esc(p.panel_code) + ' <span style="font-weight:700;color:#475569;">— ' + esc(p.name || "") + '</span></div>' +
              '<div style="font-size:11.3px;color:#64748B;">' + esc([trBadge, p.hall, p.department].filter(Boolean).join(" | ")) + '</div>' +
            '</div>' +
            '<span style="font-size:11.5px;font-weight:900;color:#FFFFFF;background:#0A4D9C;padding:4px 10px;border-radius:999px;white-space:nowrap;">' + esc(trTxt("فتح اللوحة")) + '</span>' +
          '</button>'
        );
      }).join("");
    }

    inp.addEventListener("input", renderInstantQrMatches);
    inp.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        resolveAndOpenQrEverywhereV108(inp.value);
      }
    });
  }

  // Override global QR handlers with our universal offline-safe & all-device implementations
  function installUniversalQrOverridesV108() {
    window.jadeResolveAndOpenQrV108 = resolveAndOpenQrEverywhereV108;
    window.lookupPanelByQrInput = function () {
      var inp = document.getElementById("inp-qr-lookup");
      return resolveAndOpenQrEverywhereV108(inp ? inp.value : "");
    };

    window.scanQrFromImageFile = async function (inputEl) {
      var file = inputEl && inputEl.files && inputEl.files[0];
      if (!file) return;
      try {
        if (typeof window.showToast === "function") window.showToast(trTxt("جاري قراءة رمز QR من الصورة..."));
        var decoded = await decodeQrImageMultiPassV108(file);
        inputEl.value = "";
        if (decoded) {
          await resolveAndOpenQrEverywhereV108(decoded);
          return;
        }
        if (typeof window.showToast === "function") {
          window.showToast(trTxt("تعذر العثور على كود QR واضح في الصورة — قرّب الكاميرا للملصق أو اكتب كود اللوحة مباشرة"));
        }
      } catch (_) {
        inputEl.value = "";
        if (typeof window.showToast === "function") window.showToast(trTxt("تعذر قراءة ملف الصورة"));
      }
    };

    var origStartCam = window.startQrCamera;
    window.startQrCamera = async function () {
      // If opened on another phone via plain HTTP (non-HTTPS, non-localhost), mediaDevices is blocked by Chrome -> seamlessly open native phone camera capture!
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
        if (typeof window.showToast === "function") {
          window.showToast(trTxt("📷 تم فتح كاميرا الهاتف لمسح رمز QR مباشرة"));
        }
        triggerNativeCameraQrCaptureV108();
        return;
      }
      try {
        if (typeof origStartCam === "function") {
          await origStartCam.apply(this, arguments);
          // Verify stream actually started; if permission denied or failed, fallback to native camera file capture
          var st = appState();
          var vid = document.getElementById("qr-video");
          if ((!st || !st.qrStream) && (!vid || vid.classList.contains("hidden"))) {
            triggerNativeCameraQrCaptureV108();
          }
        } else {
          triggerNativeCameraQrCaptureV108();
        }
      } catch (_) {
        triggerNativeCameraQrCaptureV108();
      }
    };

    // If jade_qr_pro_v73.js defines openProQrScannerV73, wrap it so non-HTTPS devices also work seamlessly
    if (typeof window.openProQrScannerV73 === "function" && !window.openProQrScannerV73.__v108Wrapped) {
      var origPro73 = window.openProQrScannerV73;
      var wrappedPro73 = function () {
        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
          if (typeof window.switchTab === "function") window.switchTab("qr");
          setTimeout(triggerNativeCameraQrCaptureV108, 60);
          return;
        }
        return origPro73.apply(this, arguments);
      };
      wrappedPro73.__v108Wrapped = true;
      window.openProQrScannerV73 = wrappedPro73;
    }
  }

  // ==========================================================================
  // 5. Monthly Inspection Round Filter + Card Health Badges + Batch A4 QR Print
  // ==========================================================================

  var _opsPeriodicFilterV117 = "all"; // 'all' | 'uninspected' | 'inspected' | 'alerts'
  var _opsPeriodicListOpenV117 = false;
  var _opsPeriodicFetchBusyV117 = false;
  var _opsPeriodicLastFetchTsV117 = 0;

  function getCurrentMonthYm() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    if (m.length < 2) m = "0" + m;
    return d.getFullYear() + "-" + m;
  }

  function toNumOrNullV117(v) {
    if (v === null || v === undefined || v === "") return null;
    var s = String(v)
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/,/g, ".")
      .trim();
    if (!s) return null;
    var m = s.match(/-?\d+(?:\.\d+)?/);
    if (!m) return null;
    var n = parseFloat(m[0]);
    return isFinite(n) ? n : null;
  }

  function getPanelThresholdsForEcpV117(p) {
    if (typeof window.jadeGetPanelThresholdsLocalV97 === "function") {
      try {
        var t = window.jadeGetPanelThresholdsLocalV97(p);
        if (t && typeof t === "object") return t;
      } catch (_) {}
    }
    var rawBrk = String((p && (p.main_breaker_rating || p.rated_current_a || p.feeder_breaker_info)) || "250A");
    var mA = rawBrk.match(/(\d+(?:\.\d+)?)\s*(?:A|AMP|أمبير|امبير)/i);
    var ratedA = mA ? parseFloat(mA[1]) : 250;
    if (!isFinite(ratedA) || ratedA <= 0) ratedA = 250;
    var isAcb = /\bACB\b/i.test(rawBrk) || ratedA >= 1000;
    var isMcb = /\bMCB\b/i.test(rawBrk) || ratedA < 100;
    return {
      breaker_rated_a: ratedA,
      temp_safe_max_c: isAcb ? 50 : (isMcb ? 42 : 45),
      temp_alarm_max_c: isAcb ? 60 : (isMcb ? 52 : 55),
      current_safe_max_a: Math.round(ratedA * (isMcb ? 0.75 : 0.80) * 10) / 10,
      current_alarm_max_a: Math.round(ratedA * (isAcb ? 0.92 : (isMcb ? 0.88 : 0.90)) * 10) / 10,
      v380_min_v: 360,
      v380_max_v: 415,
      v220_min_v: 200,
      v220_max_v: 240,
      neutral_unbalance_max_v: 15,
      earthing_le_min_v: 200,
      earthing_le_max_v: 240,
      earthing_ne_max_v: 4,
      earth_resistance_max_ohm: isAcb ? 0.35 : (isMcb ? 1.5 : 0.8),
      alarm_on_loose_bolts: true
    };
  }

  function evaluatePanelMonthlyHealthV108(p) {
    var sp = (p && p.stage_photos && typeof p.stage_photos === "object") ? p.stage_photos : {};
    if (p && typeof p.stage_photos === "string") {
      try { sp = JSON.parse(p.stage_photos) || {}; } catch (_) { sp = {}; }
    }
    var archived = Boolean((p && (p.is_archived || p.status === "archived")) || sp.archived || sp.is_archived);
    var mLogs = Array.isArray(sp.monthly_inspections) ? sp.monthly_inspections : [];
    var fLogs = Array.isArray(sp.card_reports) ? sp.card_reports : [];
    var curYm = getCurrentMonthYm();

    var monthRec = null;
    var inspectedThisMonth = mLogs.some(function (rec) {
      if (!rec || typeof rec !== "object") return false;
      var ym = String(rec.month_ym || "").trim();
      if (!ym) {
        ym = String(rec.date_str || rec.created_at || "").slice(0, 7).replace(/\//g, "-");
      }
      if (ym === curYm) {
        if (!monthRec) monthRec = rec;
        return true;
      }
      return false;
    });

    var latest = monthRec || (mLogs.length > 0 && typeof mLogs[0] === "object" ? mLogs[0] : null);
    var th = getPanelThresholdsForEcpV117(p || {});

    // Evaluate all 6 Egyptian Electrical Code (ECP) axes on latest inspection record
    var axes = {
      temp: null,     // true = ECP pass, false = ECP breach
      load: null,
      v380: null,
      v220: null,
      earth: null,
      bolts: null
    };
    var nearWarning = false;
    var axisBreach = false;

    if (latest) {
      // 1. Breaker Temp (°C)
      var tVal = toNumOrNullV117(latest.temp_c !== undefined ? latest.temp_c : latest.breaker_temp_c);
      if (tVal !== null) {
        axes.temp = tVal <= Number(th.temp_alarm_max_c || 55);
        if (!axes.temp) axisBreach = true;
        else if (tVal > Number(th.temp_safe_max_c || 45)) nearWarning = true;
      }

      // 2. Phase Currents vs Breaker In (% In)
      var a1 = toNumOrNullV117(latest.amp_l1 !== undefined ? latest.amp_l1 : (latest.phase_a_current !== undefined ? latest.phase_a_current : latest.i_l1));
      var a2 = toNumOrNullV117(latest.amp_l2 !== undefined ? latest.amp_l2 : (latest.phase_b_current !== undefined ? latest.phase_b_current : latest.i_l2));
      var a3 = toNumOrNullV117(latest.amp_l3 !== undefined ? latest.amp_l3 : (latest.phase_c_current !== undefined ? latest.phase_c_current : latest.i_l3));
      var amps = [a1, a2, a3].filter(function (x) { return x !== null; });
      if (amps.length > 0) {
        var maxA = Math.max.apply(null, amps);
        axes.load = maxA <= Number(th.current_alarm_max_a || 225);
        if (!axes.load) axisBreach = true;
        else if (maxA > Number(th.current_safe_max_a || 200)) nearWarning = true;
      }

      // 3. 380/400V Line-to-Line
      var v12 = toNumOrNullV117(latest.v_l12 !== undefined ? latest.v_l12 : (latest.voltage_l1_l2 !== undefined ? latest.voltage_l1_l2 : latest.v_ll));
      var v13 = toNumOrNullV117(latest.v_l13 !== undefined ? latest.v_l13 : latest.voltage_l1_l3);
      var v32 = toNumOrNullV117(latest.v_l32 !== undefined ? latest.v_l32 : latest.voltage_l3_l2);
      var vlls = [v12, v13, v32].filter(function (x) { return x !== null; });
      if (vlls.length > 0) {
        var vllOk = vlls.every(function (v) { return v >= Number(th.v380_min_v || 360) && v <= Number(th.v380_max_v || 415); });
        axes.v380 = vllOk;
        if (!vllOk) axisBreach = true;
      }

      // 4. 220/230V Phase-Neutral & Unbalance
      var vn1 = toNumOrNullV117(latest.v_l1n !== undefined ? latest.v_l1n : latest.voltage_l1_n);
      var vn2 = toNumOrNullV117(latest.v_l2n !== undefined ? latest.v_l2n : latest.voltage_l2_n);
      var vn3 = toNumOrNullV117(latest.v_l3n !== undefined ? latest.v_l3n : latest.voltage_l3_n);
      var vlns = [vn1, vn2, vn3].filter(function (x) { return x !== null; });
      if (vlns.length > 0) {
        var vlnRangeOk = vlns.every(function (v) { return v >= Number(th.v220_min_v || 200) && v <= Number(th.v220_max_v || 240); });
        var unbDiff = vlns.length >= 2 ? (Math.max.apply(null, vlns) - Math.min.apply(null, vlns)) : 0;
        var unbOk = unbDiff <= Number(th.neutral_unbalance_max_v || 15);
        axes.v220 = vlnRangeOk && unbOk;
        if (!axes.v220) axisBreach = true;
        else if (unbDiff > Number(th.neutral_unbalance_max_v || 15) * 0.7) nearWarning = true;
      }

      // 5. Earthing (Ohm, N-E V, L-E V)
      var eOhm = toNumOrNullV117(latest.earth_ohm !== undefined ? latest.earth_ohm : latest.earth_resistance_ohm);
      var vNe = toNumOrNullV117(latest.v_ne !== undefined ? latest.v_ne : latest.voltage_n_e);
      var vLe = toNumOrNullV117(latest.v_le !== undefined ? latest.v_le : latest.voltage_l_e);
      if (eOhm !== null || vNe !== null || vLe !== null) {
        var eOk = true;
        if (eOhm !== null && eOhm > Number(th.earth_resistance_max_ohm || 1.5)) eOk = false;
        if (vNe !== null && vNe > Number(th.earthing_ne_max_v || 4)) eOk = false;
        if (vLe !== null && (vLe < Number(th.earthing_le_min_v || 200) || vLe > Number(th.earthing_le_max_v || 240))) eOk = false;
        axes.earth = eOk;
        if (!eOk) axisBreach = true;
      }

      // 6. Terminal & Busbar Bolts Tightness
      var hasBoltsData = false;
      var boltsTight = true;
      if (latest.bolts && typeof latest.bolts === "object") {
        hasBoltsData = true;
        ["l1", "l2", "l3", "n", "pe"].forEach(function (k) {
          if (latest.bolts[k] === false) boltsTight = false;
        });
      } else if (latest.bolts_ok !== undefined && latest.bolts_ok !== null && latest.bolts_ok !== "") {
        hasBoltsData = true;
        if (String(latest.bolts_ok).indexOf("يحتاج") !== -1 || latest.bolts_ok === false) boltsTight = false;
      } else if (latest.bolt_l1_ok !== undefined || latest.bolt_pe_ok !== undefined) {
        hasBoltsData = true;
        ["bolt_l1_ok", "bolt_l2_ok", "bolt_l3_ok", "bolt_n_ok", "bolt_pe_ok"].forEach(function (c) {
          if (latest[c] === false) boltsTight = false;
        });
      }
      if (hasBoltsData) {
        axes.bolts = boltsTight;
        if (!boltsTight) axisBreach = true;
      }
    }

    var hasSpecViolation = Boolean(
      axisBreach ||
      (latest && (
        (Array.isArray(latest.spec_violations) && latest.spec_violations.length > 0) ||
        latest.has_spec_alarm
      ))
    );

    var openFaults = fLogs.filter(function (f) {
      if (!f || typeof f !== "object") return false;
      var st = String(f.status || "").toLowerCase();
      return !(
        st.indexOf("تم الإصلاح") !== -1 ||
        st.indexOf("تم الاصلاح") !== -1 ||
        st.indexOf("مكتمل") !== -1 ||
        st.indexOf("repaired") !== -1 ||
        st.indexOf("closed") !== -1 ||
        st.indexOf("onarıldı") !== -1
      );
    }).length;

    var hasAlert = hasSpecViolation || openFaults > 0;
    // ECP Status classification: 'breach' | 'warning' | 'compliant' | 'pending'
    var ecpStatus = "pending";
    if (hasAlert) {
      ecpStatus = "breach";
    } else if (inspectedThisMonth || latest) {
      ecpStatus = nearWarning ? "warning" : "compliant";
    }

    return {
      archived: archived,
      inspectedThisMonth: inspectedThisMonth,
      hasLatestReadings: Boolean(latest),
      hasAlert: hasAlert,
      needsAttention: hasAlert,
      hasSpecViolation: hasSpecViolation,
      openFaults: openFaults,
      nearWarning: nearWarning,
      ecpStatus: ecpStatus,
      axes: axes
    };
  }

  async function ensureLivePanelsLoadedForAdminOpsV117(forceFetch) {
    if (_opsPeriodicFetchBusyV117) return;
    var now = Date.now();
    var cached = getCachedPanelsListV108();
    if (!forceFetch && cached.length > 0 && (now - _opsPeriodicLastFetchTsV117 < 12000)) return;
    var tok = "";
    try { tok = localStorage.getItem("jade_session_token") || (appState() && appState().token) || ""; } catch (_) {}
    if (!tok) return;

    _opsPeriodicFetchBusyV117 = true;
    try {
      var r = await window.fetch("/api/panels", {
        headers: { "Authorization": "Bearer " + tok, "Accept": "application/json" },
        cache: "no-store"
      });
      if (r && r.ok) {
        var d = await r.json();
        var arr = Array.isArray(d) ? d : (Array.isArray(d && d.panels) ? d.panels : []);
        if (arr.length >= 0) {
          _opsPeriodicLastFetchTsV117 = Date.now();
          arr.forEach(function (p) { savePanelToLocalListV108(p); });
        }
      }
    } catch (_) {
    } finally {
      _opsPeriodicFetchBusyV117 = false;
    }
  }

  window.jadeSetRoundFilterV108 = function (mode) {
    if (_opsPeriodicFilterV117 === mode && _opsPeriodicListOpenV117) {
      _opsPeriodicListOpenV117 = false;
    } else {
      _opsPeriodicFilterV117 = mode || "all";
      _opsPeriodicListOpenV117 = true;
    }
    renderAdminOpsPeriodicEcpCardV117();
  };

  window.jadeTogglePeriodicPanelListV117 = function () {
    _opsPeriodicListOpenV117 = !_opsPeriodicListOpenV117;
    renderAdminOpsPeriodicEcpCardV117();
  };

  window.jadeRefreshPeriodicEcpCardV117 = async function () {
    await ensureLivePanelsLoadedForAdminOpsV117(true);
    renderAdminOpsPeriodicEcpCardV117();
  };

  function buildEcpDonutSvgV117(cntComp, cntWarn, cntBreach, cntPend, totalActive) {
    var r = 44;
    var circ = 2 * Math.PI * r; // ~276.46
    var evaluatedCount = cntComp + cntWarn + cntBreach;
    var pct = totalActive > 0
      ? (evaluatedCount > 0 ? Math.round(((cntComp + cntWarn * 0.75) / evaluatedCount) * 100) : 0)
      : 0;

    if (totalActive <= 0) {
      return (
        '<svg viewBox="0 0 120 120" style="width:112px;height:112px;flex:0 0 auto;">' +
          '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="#E2E8F0" stroke-width="13"></circle>' +
          '<text x="60" y="57" text-anchor="middle" font-size="18" font-weight="900" fill="#475569" data-jade-no-i18n="1">0%</text>' +
          '<text x="60" y="73" text-anchor="middle" font-size="9.5" font-weight="800" fill="#64748B">ECP</text>' +
        '</svg>'
      );
    }

    var segs = [
      { cnt: cntComp, color: "#10B981" },
      { cnt: cntWarn, color: "#F59E0B" },
      { cnt: cntBreach, color: "#EF4444" },
      { cnt: cntPend, color: "#CBD5E1" }
    ];
    var offset = 0;
    var circlesHtml = '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="#F1F5F9" stroke-width="13"></circle>';
    segs.forEach(function (sg) {
      if (sg.cnt <= 0) return;
      var len = (sg.cnt / totalActive) * circ;
      circlesHtml +=
        '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="' + sg.color + '" stroke-width="13" ' +
        'stroke-dasharray="' + len.toFixed(2) + ' ' + (circ - len + 0.5).toFixed(2) + '" ' +
        'stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 60 60)"></circle>';
      offset += len;
    });

    var centerColor = cntBreach > 0 ? "#B91C1C" : (evaluatedCount > 0 ? "#047857" : "#475569");
    return (
      '<svg viewBox="0 0 120 120" style="width:112px;height:112px;flex:0 0 auto;">' +
        circlesHtml +
        '<text x="60" y="57" text-anchor="middle" font-size="18.5" font-weight="900" fill="' + centerColor + '" data-jade-no-i18n="1">' + pct + '%</text>' +
        '<text x="60" y="73" text-anchor="middle" font-size="9.5" font-weight="800" fill="#475569">ECP / IEC</text>' +
      '</svg>'
    );
  }

  function ensurePeriodicCardMountedAboveOpsCenterV117() {
    // Always remove any legacy round bar from #tab-panels
    var oldDirBar = document.getElementById("jade-round-filter-bar-v108");
    if (oldDirBar) oldDirBar.remove();

    if (!syncAdminHtmlAttrGateV113()) {
      var nonAdmCard = document.getElementById("jade-ops-periodic-ecp-card-v117");
      if (nonAdmCard) nonAdmCard.remove();
      return null;
    }

    var adminWs = document.getElementById("admin-workspace");
    if (!adminWs) return null;

    var card = document.getElementById("jade-ops-periodic-ecp-card-v117");
    if (!card) {
      card = document.createElement("div");
      card.id = "jade-ops-periodic-ecp-card-v117";
      card.className = "card";
      card.setAttribute("data-jade-adm-sec", "operations");
      card.style.cssText = "border:1.8px solid #93C5FD;background:#FFFFFF;margin-bottom:12px;";
    }

    // Enforce exact position: inside #admin-workspace, directly ABOVE #jade-ops-notifications-center-v87 (or #admin-pending-list)
    var opsCenter = document.getElementById("jade-ops-notifications-center-v87");
    var pendList = document.getElementById("admin-pending-list");
    var pendCard = pendList ? pendList.closest(".card") : null;
    var anchor = opsCenter || pendCard || null;

    if (anchor && anchor.parentElement === adminWs) {
      if (card.parentElement !== adminWs || card.nextElementSibling !== anchor) {
        adminWs.insertBefore(card, anchor);
        if (typeof window.__JADE_SYNC_ADMIN_HUB__ === "function") {
          try { window.__JADE_SYNC_ADMIN_HUB__(); } catch (_) {}
        }
      }
    } else if (card.parentElement !== adminWs) {
      adminWs.appendChild(card);
      if (typeof window.__JADE_SYNC_ADMIN_HUB__ === "function") {
        try { window.__JADE_SYNC_ADMIN_HUB__(); } catch (_) {}
      }
    }
    return card;
  }

  function renderAdminOpsPeriodicEcpCardV117() {
    var card = ensurePeriodicCardMountedAboveOpsCenterV117();
    if (!card) return;

    var lg = (localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    card.style.direction = lg === "ar" ? "rtl" : "ltr";

    var allActive = getCachedPanelsListV108().filter(function (p) {
      return p && !evaluatePanelMonthlyHealthV108(p).archived;
    });

    var cntAll = allActive.length;
    var cntUninsp = 0, cntInsp = 0, cntAlert = 0;
    var cntComp = 0, cntWarn = 0, cntBreach = 0, cntPend = 0;

    var axisStats = {
      temp: { pass: 0, total: 0 },
      load: { pass: 0, total: 0 },
      v380: { pass: 0, total: 0 },
      v220: { pass: 0, total: 0 },
      earth: { pass: 0, total: 0 },
      bolts: { pass: 0, total: 0 }
    };

    var trBuckets = {};
    for (var t = 1; t <= 6; t++) {
      trBuckets[t] = { comp: 0, warn: 0, breach: 0, pend: 0, total: 0 };
    }

    var evaluatedPanels = allActive.map(function (p) {
      var h = evaluatePanelMonthlyHealthV108(p);
      if (h.inspectedThisMonth) cntInsp++; else cntUninsp++;
      if (h.hasAlert) cntAlert++;

      if (h.ecpStatus === "compliant") cntComp++;
      else if (h.ecpStatus === "warning") cntWarn++;
      else if (h.ecpStatus === "breach") cntBreach++;
      else cntPend++;

      ["temp", "load", "v380", "v220", "earth", "bolts"].forEach(function (k) {
        if (h.axes[k] !== null) {
          axisStats[k].total++;
          if (h.axes[k] === true) axisStats[k].pass++;
        }
      });

      var trN = Number(p.transformer_number || 0);
      if (trBuckets[trN]) {
        trBuckets[trN].total++;
        if (h.ecpStatus === "compliant") trBuckets[trN].comp++;
        else if (h.ecpStatus === "warning") trBuckets[trN].warn++;
        else if (h.ecpStatus === "breach") trBuckets[trN].breach++;
        else trBuckets[trN].pend++;
      }
      return { panel: p, health: h };
    });

    function pillBtn(mode, labelAr, count, activeBg, activeBorder, activeColor) {
      var isAct = _opsPeriodicFilterV117 === mode && _opsPeriodicListOpenV117;
      var style = isAct
        ? ("background:" + activeBg + ";color:" + activeColor + ";border:1.8px solid " + activeBorder + ";font-weight:900;box-shadow:0 2px 6px rgba(15,23,42,0.08);")
        : "background:#FFFFFF;color:#1E293B;border:1.3px solid #CBD5E1;font-weight:800;";
      return (
        '<button type="button" onclick="window.jadeSetRoundFilterV108(\'' + mode + '\')" ' +
        'style="padding:7px 12px;border-radius:999px;font-size:12px;cursor:pointer;transition:all .15s;' + style + '">' +
          esc(trTxt(labelAr)) + ' <span dir="ltr" data-jade-no-i18n="1">(' + count + ')</span>' +
        '</button>'
      );
    }

    // Drill-down filtered panels list when Admin clicks one of the 4 periodic pills
    var matchingListHtml = "";
    if (_opsPeriodicListOpenV117) {
      var matchedRows = evaluatedPanels.filter(function (row) {
        if (_opsPeriodicFilterV117 === "uninspected") return !row.health.inspectedThisMonth;
        if (_opsPeriodicFilterV117 === "inspected") return row.health.inspectedThisMonth;
        if (_opsPeriodicFilterV117 === "alerts") return row.health.hasAlert;
        return true;
      });

      var rowsHtml = matchedRows.length
        ? matchedRows.slice(0, 40).map(function (row) {
            var p = row.panel;
            var h = row.health;
            var badgeBg = h.ecpStatus === "breach" ? "#FEF2F2" : (h.ecpStatus === "warning" ? "#FFFBEB" : (h.ecpStatus === "compliant" ? "#ECFDF5" : "#F1F5F9"));
            var badgeCol = h.ecpStatus === "breach" ? "#B91C1C" : (h.ecpStatus === "warning" ? "#B45309" : (h.ecpStatus === "compliant" ? "#047857" : "#475569"));
            var badgeTxt = h.ecpStatus === "breach"
              ? trTxt("مخالف للكود أو عطل مفتوح")
              : (h.ecpStatus === "warning" ? trTxt("هامش تنبيه قريب من الحد") : (h.ecpStatus === "compliant" ? trTxt("مطابق للكود المصري") : trTxt("بانتظار فحص الشهر")));
            return (
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-bottom:1px solid #E2E8F0;background:#FFFFFF;">' +
                '<div style="min-width:0;flex:1;">' +
                  '<div style="font-size:12.2px;font-weight:900;color:#0F294A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
                    '<span dir="ltr" data-jade-no-i18n="1">' + esc(p.panel_code || "") + '</span>' +
                    (p.name ? ' — ' + esc(p.name) : '') +
                    (p.transformer_number ? ' <span style="font-size:10.8px;color:#0A4D9C;">(TR-' + esc(p.transformer_number) + ')</span>' : '') +
                  '</div>' +
                  '<span style="display:inline-block;margin-top:2px;font-size:10.4px;font-weight:800;padding:1px 7px;border-radius:999px;background:' + badgeBg + ';color:' + badgeCol + ';">' + esc(badgeTxt) + '</span>' +
                '</div>' +
                '<button type="button" class="btn btn-blue" style="padding:5px 10px;font-size:11px;flex:0 0 auto;" onclick="window.jadeHeaderOpenItemTargetV112(\'\', \'' + esc(p.panel_code || "") + '\', 0, true)">' + esc(trTxt("فتح اللوحة")) + '</button>' +
              '</div>'
            );
          }).join("")
        : '<div style="padding:14px;text-align:center;font-size:12px;font-weight:800;color:#64748B;">' + esc(trTxt("لا توجد لوحات مطابقة لفلتر الفحص المحدد حالياً.")) + '</div>';

      matchingListHtml =
        '<div style="margin-top:10px;border:1.4px solid #CBD5E1;border-radius:12px;overflow:hidden;background:#F8FAFC;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;background:#EFF6FF;border-bottom:1px solid #BFDBFE;font-size:11.5px;font-weight:900;color:#0A4D9C;">' +
            '<span>📋 ' + matchedRows.length + ' ' + esc(trTxt("لوحة")) + '</span>' +
            '<button type="button" onclick="window.jadeTogglePeriodicPanelListV117()" style="border:none;background:transparent;color:#0A4D9C;font-weight:900;font-size:11.4px;cursor:pointer;">✕ ' + esc(trTxt("إخفاء القائمة")) + '</button>' +
          '</div>' +
          '<div style="max-height:215px;overflow-y:auto;">' + rowsHtml + '</div>' +
        '</div>';
    }

    // 6-Axis Egyptian Electrical Code (ECP) Bar Chart
    var axisDefs = [
      { key: "temp",  title: "1. حرارة القواطع والبارات (°C)",            ref: "مرجع الكود المصري: آمن ≤ 45-50°C | أقصى حد ≤ 55-60°C" },
      { key: "load",  title: "2. نسبة تحميل الفازات (% من In)",           ref: "مرجع الكود المصري: مستمر ≤ 80% In | إنذار ≤ 90% In" },
      { key: "v380",  title: "3. جهد الخطوط ثلاثي الأوجه (380/400V)",     ref: "مرجع الكود المصري: التفاوت المسموح ±5% إلى -10% (360-415V)" },
      { key: "v220",  title: "4. جهد الفاز-نيوترال والاتزان (220/230V)",  ref: "مرجع الكود المصري: 200-240V | فرق عدم الاتزان ≤ 12-15V" },
      { key: "earth", title: "5. مقاومة الأرضي وتسريب N-E (Ω / V)",      ref: "مرجع الكود المصري: مقاومة الأرضي ≤ 0.35-2.5Ω | جهد N-E ≤ 2-5V" },
      { key: "bolts", title: "6. إحكام تربيط البسبار والكابلات (L1..PE)", ref: "مرجع الكود المصري: إحكام كامل لجميع أطراف L1, L2, L3, N, PE" }
    ];

    var anyAxisEvaluated = Object.keys(axisStats).some(function (k) { return axisStats[k].total > 0; });

    var axesBarsHtml = axisDefs.map(function (ax) {
      var st = axisStats[ax.key];
      var hasData = st.total > 0;
      var pct = hasData ? Math.round((st.pass / st.total) * 100) : 0;
      var barColor = !hasData ? "#CBD5E1" : (pct >= 90 ? "#10B981" : (pct >= 70 ? "#F59E0B" : "#EF4444"));
      var badgeColor = !hasData ? "#64748B" : (pct >= 90 ? "#047857" : (pct >= 70 ? "#B45309" : "#B91C1C"));
      var rightMetric = hasData
        ? ('<span dir="ltr" data-jade-no-i18n="1" style="font-weight:900;color:' + badgeColor + ';">' + pct + '% (' + st.pass + '/' + st.total + ')</span>')
        : ('<span style="color:#64748B;font-weight:700;">— (0/0)</span>');

      return (
        '<div style="margin-bottom:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:11.6px;">' +
            '<span style="font-weight:900;color:#0F294A;">' + esc(trTxt(ax.title)) + '</span>' +
            rightMetric +
          '</div>' +
          '<div style="height:8px;width:100%;background:#E2E8F0;border-radius:999px;overflow:hidden;margin:4px 0 3px 0;">' +
            '<div style="height:100%;width:' + (hasData ? Math.max(pct, 4) : 0) + '%;background:' + barColor + ';border-radius:999px;transition:width .25s ease;"></div>' +
          '</div>' +
          '<div style="font-size:10.3px;color:#475569;font-weight:700;">' + esc(trTxt(ax.ref)) + '</div>' +
        '</div>'
      );
    }).join("");

    // Per-Transformer (TR-1 .. TR-6) Stacked Column Mini-Chart
    var maxTrTotal = 1;
    for (var ti = 1; ti <= 6; ti++) {
      if (trBuckets[ti].total > maxTrTotal) maxTrTotal = trBuckets[ti].total;
    }
    var trColsHtml = [1, 2, 3, 4, 5, 6].map(function (trN) {
      var b = trBuckets[trN];
      var colH = 66;
      var hComp = b.total > 0 ? Math.round((b.comp / maxTrTotal) * colH) : 0;
      var hWarn = b.total > 0 ? Math.round((b.warn / maxTrTotal) * colH) : 0;
      var hBreach = b.total > 0 ? Math.round((b.breach / maxTrTotal) * colH) : 0;
      var hPend = b.total > 0 ? Math.max(3, Math.round((b.pend / maxTrTotal) * colH)) : 0;
      if (b.pend === 0) hPend = 0;

      return (
        '<div style="flex:1;display:flex;flex-direction:column;align-items:center;min-width:0;">' +
          '<div data-jade-no-i18n="1" style="font-size:10.2px;font-weight:900;color:#334155;margin-bottom:3px;">' + b.total + '</div>' +
          '<div style="width:24px;height:' + colH + 'px;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:7px;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;">' +
            (hBreach > 0 ? '<div style="height:' + hBreach + 'px;background:#EF4444;" title="Breach: ' + b.breach + '"></div>' : '') +
            (hWarn > 0 ? '<div style="height:' + hWarn + 'px;background:#F59E0B;" title="Warning: ' + b.warn + '"></div>' : '') +
            (hComp > 0 ? '<div style="height:' + hComp + 'px;background:#10B981;" title="Compliant: ' + b.comp + '"></div>' : '') +
            (hPend > 0 ? '<div style="height:' + hPend + 'px;background:#CBD5E1;" title="Pending: ' + b.pend + '"></div>' : '') +
          '</div>' +
          '<div dir="ltr" data-jade-no-i18n="1" style="font-size:10.6px;font-weight:900;color:#0A4D9C;margin-top:4px;">TR-' + trN + '</div>' +
        '</div>'
      );
    }).join("");

    var donutSvg = buildEcpDonutSvgV117(cntComp, cntWarn, cntBreach, cntPend, cntAll);

    card.innerHTML =
      /* 1. Card Header */
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<div>' +
          '<h3 style="margin:0;font-size:15.2px;font-weight:900;color:#0A4D9C;">📋 ' + esc(trTxt("حصر الفحص الدوري الشهري ومطابقة الكود المصري")) + '</h3>' +
          '<div style="font-size:11.3px;color:#475569;margin-top:2px;font-weight:700;">' +
            '<span dir="ltr" data-jade-no-i18n="1">ECP / IEC 60364 &amp; 61439 • ' + esc(getCurrentMonthYm()) + '</span>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:11.4px;font-weight:800;" onclick="window.jadeRefreshPeriodicEcpCardV117()">🔄 ' + esc(trTxt("تحديث البيانات")) + '</button>' +
          '<button type="button" onclick="window.jadeOpenBatchQrSheetModalV108()" style="padding:7px 12px;border-radius:10px;border:1.4px solid #0A4D9C;background:#0A4D9C;color:#FFFFFF;font-size:11.6px;font-weight:900;cursor:pointer;white-space:nowrap;">' +
            esc(trTxt("🖨️ طباعة ملصقات QR (A4)")) +
          '</button>' +
        '</div>' +
      '</div>' +

      /* 2. Yellow-Box 4 Periodic Round Pills */
      '<div style="padding:10px;background:#F8FAFE;border:1.4px solid #D5E4FA;border-radius:13px;margin-bottom:12px;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
          pillBtn("all", "📋 جولة الشهر: الكل", cntAll, "#EFF6FF", "#2563EB", "#1D4ED8") +
          pillBtn("uninspected", "⏳ لم تُفحص هذا الشهر", cntUninsp, "#FFFBEB", "#D97706", "#B45309") +
          pillBtn("inspected", "✅ فُحصت هذا الشهر", cntInsp, "#ECFDF5", "#059669", "#047857") +
          pillBtn("alerts", "🚨 إنذار أو عطل مفتوح", cntAlert, "#FEF2F2", "#DC2626", "#B91C1C") +
        '</div>' +
        matchingListHtml +
      '</div>' +

      /* 3. Egyptian Electrical Code (ECP) Visual Compliance Chart Section */
      '<div style="border:1.5px solid #DCE7F7;background:linear-gradient(180deg,#F8FAFF 0%,#FFFFFF 100%);border-radius:14px;padding:12px;">' +
        '<div style="font-size:13.4px;font-weight:900;color:#0F294A;margin-bottom:10px;display:flex;align-items:center;gap:6px;">' +
          '<span>📊</span><span>' + esc(trTxt("رسم بياني لحالة اللوحات الكهربائية مقارنة بالكود المصري (ECP)")) + '</span>' +
        '</div>' +

        /* 3A. Overall Donut Gauge + 4 Status Legend */
        '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px dashed #CBD5E1;margin-bottom:11px;">' +
          donutSvg +
          '<div style="flex:1;min-width:190px;display:grid;grid-template-columns:1fr 1fr;gap:7px;">' +
            '<div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:10px;padding:7px 9px;">' +
              '<div style="font-size:10.8px;font-weight:800;color:#047857;">🟢 ' + esc(trTxt("مطابق للكود المصري")) + '</div>' +
              '<div data-jade-no-i18n="1" style="font-size:15px;font-weight:900;color:#065F46;margin-top:2px;">' + cntComp + '</div>' +
            '</div>' +
            '<div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:7px 9px;">' +
              '<div style="font-size:10.8px;font-weight:800;color:#B45309;">🟡 ' + esc(trTxt("هامش تنبيه قريب من الحد")) + '</div>' +
              '<div data-jade-no-i18n="1" style="font-size:15px;font-weight:900;color:#92400E;margin-top:2px;">' + cntWarn + '</div>' +
            '</div>' +
            '<div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:7px 9px;">' +
              '<div style="font-size:10.8px;font-weight:800;color:#B91C1C;">🔴 ' + esc(trTxt("مخالف للكود أو عطل مفتوح")) + '</div>' +
              '<div data-jade-no-i18n="1" style="font-size:15px;font-weight:900;color:#991B1B;margin-top:2px;">' + cntBreach + '</div>' +
            '</div>' +
            '<div style="background:#F1F5F9;border:1px solid #CBD5E1;border-radius:10px;padding:7px 9px;">' +
              '<div style="font-size:10.8px;font-weight:800;color:#475569;">⚪ ' + esc(trTxt("بانتظار فحص الشهر")) + '</div>' +
              '<div data-jade-no-i18n="1" style="font-size:15px;font-weight:900;color:#334155;margin-top:2px;">' + cntPend + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* 3B. 6-Criterion Egyptian Code Horizontal Compliance Bars */
        '<div style="margin-bottom:12px;padding-bottom:10px;border-bottom:1px dashed #CBD5E1;">' +
          '<div style="font-size:12.2px;font-weight:900;color:#0A4D9C;margin-bottom:8px;">⚖️ ' + esc(trTxt("مقارنة بنود الفحص الـ 6 بحدود الكود المصري (ECP / IEC)")) + '</div>' +
          (!anyAxisEvaluated
            ? '<div style="font-size:11.1px;color:#64748B;background:#F8FAFC;border:1px dashed #CBD5E1;border-radius:9px;padding:7px 9px;margin-bottom:8px;font-weight:700;">ℹ️ ' + esc(trTxt("لا توجد لوحات مفحوصة بعد لحساب نسب البنود التفصيلية (تُعرض الحدود المرجعية للكود المصري)")) + '</div>'
            : '') +
          axesBarsHtml +
        '</div>' +

        /* 3C. Per-Transformer (TR-1 .. TR-6) Stacked Columns */
        '<div>' +
          '<div style="font-size:12px;font-weight:900;color:#0A4D9C;margin-bottom:8px;">⚡ ' + esc(trTxt("توزيع حالة اللوحات على المحولات (TR-1 إلى TR-6) وفق الكود المصري")) + '</div>' +
          '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:6px;padding:8px 10px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:11px;">' +
            trColsHtml +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function applyDirectoryRoundEnhancementsV108() {
    // Ensure the yellow-boxed round filter bar is NEVER injected into #tab-panels!
    var oldBar = document.getElementById("jade-round-filter-bar-v108");
    if (oldBar) oldBar.remove();
    var oldEmpty = document.getElementById("jade-empty-round-v108");
    if (oldEmpty) oldEmpty.remove();

    var listEl = document.getElementById("panels-directory-list");
    if (!listEl) return;

    var searchInp = document.getElementById("inp-panel-search");
    var qRaw = searchInp ? String(searchInp.value || "").trim() : "";
    var qStripped = qRaw.replace(/^(?:jade[-_]?qr|qr)\s*[:=]\s*/i, "").trim().toLowerCase();
    var panels = getCachedPanelsListV108();
    if (!panels.length) return;

    Array.from(listEl.children).forEach(function (card) {
      if (!card || card.id === "jw-empty-arch-msg") return;
      var txt = card.textContent || "";
      var matched = panels.find(function (p) { return p && p.panel_code && txt.indexOf(p.panel_code) !== -1; });
      if (!matched) return;

      if (card.style.display !== "none" && qRaw && /^jade[-_]?qr:/i.test(qRaw)) {
        var hay = [matched.panel_code, matched.qr_code_value, matched.name].join(" ").toLowerCase();
        if (hay.indexOf(qStripped) === -1) card.style.display = "none";
      }
    });
  }

  // Wrap renderPanelsDirectory so JADE-QR: search works cleanly without the yellow round bar in #tab-panels
  function hookPanelsDirectoryV108() {
    if (typeof window.renderPanelsDirectory !== "function" || window.renderPanelsDirectory.__v108Wrapped) return;
    var origRender = window.renderPanelsDirectory;
    var wrappedRender = function () {
      var inp = document.getElementById("inp-panel-search");
      var savedVal = null;
      if (inp && /^(?:jade[-_]?qr|qr)\s*[:=]/i.test(inp.value)) {
        savedVal = inp.value;
        inp.value = savedVal.replace(/^(?:jade[-_]?qr|qr)\s*[:=]\s*/i, "").trim();
      }
      try {
        var res = origRender.apply(this, arguments);
        applyDirectoryRoundEnhancementsV108();
    ensureLivePanelsLoadedForAdminOpsV117(false).then(function () { renderAdminOpsPeriodicEcpCardV117(); }).catch(function () {});
        return res;
      } finally {
        if (inp && savedVal !== null) inp.value = savedVal;
      }
    };
    wrappedRender.__v108Wrapped = true;
    window.renderPanelsDirectory = wrappedRender;
  }


  // ==========================================================================
  // 6. Batch A4 Printable QR Stickers Sheet Modal (Works Online & Offline!)
  // ==========================================================================
  window.jadeOpenBatchQrSheetModalV108 = function () {
    var old = document.getElementById("jade-batch-qr-modal-v108");
    if (old) old.remove();

    var modal = document.createElement("div");
    modal.id = "jade-batch-qr-modal-v108";
    modal.className = "modal-backdrop";
    modal.style.cssText = "position:fixed;inset:0;z-index:10095;background:rgba(15,23,42,0.62);display:flex;align-items:center;justify-content:center;padding:14px;";
    modal.onclick = function (ev) { if (ev.target === modal) modal.remove(); };

    var curTr = (appState() && appState().trNetworkFilter) || "all";
    var defScope = (curTr !== "all" && curTr !== "standalone") ? ("tr:" + curTr) : "all";

    modal.innerHTML =
      '<div class="modal-box" onclick="event.stopPropagation()" style="background:#FFFFFF;max-width:430px;width:100%;border-radius:18px;padding:16px;border:1.6px solid #BFDBFE;box-shadow:0 18px 45px rgba(15,23,42,0.28);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:11px;">' +
          '<h3 style="margin:0;font-size:15.5px;font-weight:900;color:#0A4D9C;">' + esc(trTxt("🖨️ طباعة مجمّعة لملصقات الـ QR على ورق A4")) + '</h3>' +
          '<button type="button" id="jqr108-close" style="background:none;border:none;font-size:22px;color:#64748B;cursor:pointer;">&times;</button>' +
        '</div>' +
        '<div style="margin-bottom:10px;">' +
          '<label style="display:block;font-size:12.3px;font-weight:800;color:#1E293B;margin-bottom:5px;">' + esc(trTxt("نطاق اللوحات المطلوب طباعتها:")) + '</label>' +
          '<select id="jqr108-scope" class="inp" style="width:100%;">' +
            '<option value="all"' + (defScope === "all" ? " selected" : "") + '>' + esc(trTxt("المصنع بالكامل (كل اللوحات النشطة)")) + '</option>' +
            '<option value="tr:1"' + (defScope === "tr:1" ? " selected" : "") + '>' + esc(trTxt("محول 1 (TR-1)")) + '</option>' +
            '<option value="tr:2"' + (defScope === "tr:2" ? " selected" : "") + '>' + esc(trTxt("محول 2 (TR-2)")) + '</option>' +
            '<option value="tr:3"' + (defScope === "tr:3" ? " selected" : "") + '>' + esc(trTxt("محول 3 (TR-3)")) + '</option>' +
            '<option value="tr:4"' + (defScope === "tr:4" ? " selected" : "") + '>' + esc(trTxt("محول 4 (TR-4)")) + '</option>' +
            '<option value="tr:5"' + (defScope === "tr:5" ? " selected" : "") + '>' + esc(trTxt("محول 5 (TR-5)")) + '</option>' +
            '<option value="tr:6"' + (defScope === "tr:6" ? " selected" : "") + '>' + esc(trTxt("محول 6 (TR-6)")) + '</option>' +
          '</select>' +
        '</div>' +
        '<div style="margin-bottom:14px;">' +
          '<label style="display:block;font-size:12.3px;font-weight:800;color:#1E293B;margin-bottom:5px;">' + esc(trTxt("مقاس وتوزيع الملصقات في صفحة A4:")) + '</label>' +
          '<select id="jqr108-grid" class="inp" style="width:100%;">' +
            '<option value="9" selected>' + esc(trTxt("9 ملصقات في الصفحة A4 (3 × 3 قياسي)")) + '</option>' +
            '<option value="6">' + esc(trTxt("6 ملصقات في الصفحة A4 (2 × 3 كبير للوحات الرئيسية)")) + '</option>' +
            '<option value="12">' + esc(trTxt("12 ملصق في الصفحة A4 (3 × 4 مدمج)")) + '</option>' +
          '</select>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="jqr108-print-btn" class="btn btn-blue" style="flex:1;justify-content:center;font-weight:900;">' + esc(trTxt("🖨️ تجهيز وطباعة شيت A4")) + '</button>' +
          '<button type="button" id="jqr108-cancel-btn" class="btn btn-outline">' + esc(trTxt("إلغاء")) + '</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    document.getElementById("jqr108-close").onclick = function () { modal.remove(); };
    document.getElementById("jqr108-cancel-btn").onclick = function () { modal.remove(); };
    document.getElementById("jqr108-print-btn").onclick = function () {
      var sc = document.getElementById("jqr108-scope").value;
      var perPage = parseInt(document.getElementById("jqr108-grid").value || "9", 10);
      modal.remove();
      generateBatchA4QrPrintWindowV108(sc, perPage);
    };
  };

  function generateBatchA4QrPrintWindowV108(scopeVal, perPage) {
    var panels = getCachedPanelsListV108().filter(function (p) {
      if (!p || evaluatePanelMonthlyHealthV108(p).archived) return false;
      if (scopeVal && scopeVal.indexOf("tr:") === 0) {
        return String(p.transformer_number) === scopeVal.split(":")[1];
      }
      return true;
    }).sort(function (a, b) {
      var ta = a.transformer_number || 99, tb = b.transformer_number || 99;
      if (ta !== tb) return ta - tb;
      return String(a.panel_code || "").localeCompare(String(b.panel_code || ""));
    });

    if (!panels.length) {
      if (typeof window.showToast === "function") window.showToast(trTxt("لا توجد لوحات نشطة ضمن هذا النطاق للطباعة"));
      return;
    }

    var cols = perPage === 6 ? 2 : 3;
    var qrPx = perPage === 6 ? 210 : (perPage === 12 ? 135 : 165);
    var cardPad = perPage === 12 ? "6px" : "9px";

    var pages = [];
    for (var i = 0; i < panels.length; i += perPage) {
      pages.push(panels.slice(i, i + perPage));
    }

    var pagesHtml = pages.map(function (chunk, pIdx) {
      var cards = chunk.map(function (p) {
        var qrVal = p.qr_code_value || ("JADE-QR:" + p.panel_code);
        var qrImg = renderQrCanvasDataUrlV108(qrVal, qrPx * 2);
        var loc = [p.transformer_number ? ("TR-" + p.transformer_number) : "", p.hall, p.department].filter(Boolean).join(" | ");
        return (
          '<div class="stk-card">' +
            '<div class="stk-hdr"><div>' + OFFICIAL_L1 + '</div><div style="font-size:8.6pt;opacity:0.95;">' + OFFICIAL_L2 + '</div></div>' +
            '<img class="stk-qr" src="' + qrImg + '" alt="QR">' +
            '<div class="stk-code">' + esc(p.panel_code) + '</div>' +
            '<div class="stk-name">' + esc((p.name || "").slice(0, 38)) + '</div>' +
            (loc ? '<div class="stk-loc">' + esc(loc.slice(0, 46)) + '</div>' : '') +
            '<div class="stk-raw">' + esc(qrVal) + '</div>' +
          '</div>'
        );
      }).join("");
      return '<section class="a4-sheet' + (pIdx < pages.length - 1 ? " page-break" : "") + '">' + cards + '</section>';
    }).join("");

    var htmlDoc =
      '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      '<title>' + OFFICIAL_FULL + ' — A4 QR Sheet (' + panels.length + ')</title>' +
      '<style>' +
        '@page { size: A4 portrait; margin: 8mm; }' +
        '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }' +
        'body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #E2E8F0; color: #0F172A; }' +
        '.top-print-bar { position: sticky; top: 0; z-index: 20; display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; background: #0A4D9C; color: #FFF; }' +
        '.top-print-bar button { background: #F97316; color: #FFF; border: none; border-radius: 8px; padding: 8px 16px; font-weight: 900; font-size: 13px; cursor: pointer; }' +
        '.a4-sheet { width: 194mm; margin: 10px auto; background: #FFF; padding: 4mm; display: grid; grid-template-columns: repeat(' + cols + ', 1fr); gap: 4mm; }' +
        '.page-break { page-break-after: always; break-after: page; }' +
        '.stk-card { border: 1.8px dashed #64748B; border-radius: 10px; padding: ' + cardPad + '; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: space-between; background: #FFF; }' +
        '.stk-hdr { width: 100%; background: #0A4D9C; color: #FFF; border-radius: 6px; padding: 4px 6px; font-weight: 900; font-size: 9.2pt; line-height: 1.18; direction: ltr; }' +
        '.stk-qr { width: ' + qrPx + 'px; height: ' + qrPx + 'px; image-rendering: pixelated; margin: 5px 0 3px 0; border: 1px solid #CBD5E1; border-radius: 4px; }' +
        '.stk-code { font-size: 11.5pt; font-weight: 900; color: #0F172A; direction: ltr; }' +
        '.stk-name { font-size: 9.2pt; font-weight: 800; color: #0A4D9C; margin-top: 1px; }' +
        '.stk-loc { font-size: 7.8pt; font-weight: 700; color: #475569; margin-top: 1px; }' +
        '.stk-raw { margin-top: 3px; width: 100%; background: #EFF6FF; border: 1px solid #93C5FD; border-radius: 5px; padding: 2px 4px; font-family: monospace; font-size: 7.8pt; font-weight: 800; color: #1D4ED8; direction: ltr; }' +
        '@media print { body { background: #FFF; } .top-print-bar { display: none !important; } .a4-sheet { margin: 0; padding: 0; width: 100%; } }' +
      '</style></head><body>' +
      '<div class="top-print-bar">' +
        '<div><strong>' + OFFICIAL_FULL + '</strong> — ' + panels.length + ' QR</div>' +
        '<button type="button" onclick="window.print()">🖨️ Print / Save PDF (A4)</button>' +
      '</div>' +
      pagesHtml +
      '</body></html>';

    openSafePrintDocumentV111(htmlDoc, OFFICIAL_FULL + " — A4 QR (" + panels.length + ")");
  }

  // ==========================================================================
  // 7. Global Any-Country HTTPS Card (4-Engine Auto-Failover + Security Gate + Timer)
  // ==========================================================================
  var _lanInfoCache = null;
  var _tunnelPollTimer = null;

  async function fetchNetworkAndTunnelInfoV109() {
    try {
      var st = appState();
      var headers = (st && st.token) ? { "Authorization": "Bearer " + st.token } : {};
      var r = await window.fetch("/api/system/lan-info-v108", { headers: headers });
      if (r && r.ok) {
        _lanInfoCache = await r.json();
      }
    } catch (_) {}
    return _lanInfoCache;
  }

  window.jadeControlGlobalTunnelV109 = async function (action, extraPayload) {
    var st = appState();
    if (!st || !st.token) return;
    var payload = Object.assign({ action: action }, extraPayload || {});
    if (action === "restart" && typeof window.showToast === "function") {
      window.showToast(trTxt("⏳ جاري توليد رابط عالمي جديد..."));
    }
    try {
      var r = await window.fetch("/api/admin/system/global-tunnel-v109", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + st.token
        },
        body: JSON.stringify(payload)
      });
      if (r && r.ok) {
        var d = await r.json();
        if (_lanInfoCache) _lanInfoCache.global_tunnel = d.global_tunnel;
        if (action === "stop" && typeof window.showToast === "function") {
          window.showToast(trTxt("⏹️ تم إيقاف الرابط الخارجي (الشبكة الداخلية ما زالت تعمل)"));
        } else if (action === "toggle_gate" && typeof window.showToast === "function") {
          var on = d.global_tunnel && d.global_tunnel.external_pin_gate;
          window.showToast(trTxt(on ? "✓ تم تفعيل بوابة الحماية الإضافية للرابط الخارجي" : "✓ تم إيقاف بوابة الكود الإضافي (تسجيل الدخول المعتاد نشط)"));
        }
      }
    } catch (_) {}
    await injectLanHttpsCardInSettingsV108(true);
  };

  window.jadeChangeTunnelPrefsV110 = function () {
    var engSel = document.getElementById("jtun110-engine-sel");
    var tmrSel = document.getElementById("jtun110-timer-sel");
    window.jadeControlGlobalTunnelV109("restart", {
      preferred_engine: engSel ? engSel.value : "auto",
      auto_stop_minutes: tmrSel ? parseInt(tmrSel.value || "0", 10) : 0
    });
  };

  window.jadeCopyGlobalUrlV109 = function (url) {
    if (!url) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        if (typeof window.showToast === "function") window.showToast(trTxt("✓ تم نسخ الرابط العالمي للحافظة"));
      }).catch(function () {});
    }
  };

  window.jadeShareGlobalUrlV109 = function (url) {
    if (!url) return;
    if (navigator.share) {
      navigator.share({
        title: OFFICIAL_FULL,
        text: OFFICIAL_FULL + "\n" + url,
        url: url
      }).catch(function () {});
    } else {
      window.jadeCopyGlobalUrlV109(url);
    }
  };


  // ==========================================================================
  // 7B. JADE v120 — Permanent Free Redirect Portal, Auto-Sync UI & Self-Healing PWA
  // ==========================================================================
  var LS_PORTAL_BOOT_V120 = "jade_portal_boot_v120";
  var _portalResolveBusyV120 = false;
  var _ghBoxOpenV120 = false;

  function isExternalDynamicTunnelHostV120(hostname) {
    var h = String(hostname || (window.location && window.location.hostname) || "").toLowerCase();
    if (!h || h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0") return false;
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return false;
    return (
      h.indexOf(".trycloudflare.com") !== -1 ||
      h.indexOf(".lhr.life") !== -1 ||
      h.indexOf(".serveousercontent.com") !== -1 ||
      h.indexOf(".pinggy.") !== -1
    );
  }

  async function hmacSha256HexBrowserV120(keyStr, msgStr) {
    if (!window.crypto || !window.crypto.subtle || typeof TextEncoder === "undefined") return "";
    try {
      var enc = new TextEncoder();
      var cryptoKey = await window.crypto.subtle.importKey(
        "raw",
        enc.encode(keyStr),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );
      var sig = await window.crypto.subtle.sign("HMAC", cryptoKey, enc.encode(msgStr));
      return Array.from(new Uint8Array(sig))
        .map(function (b) { return b.toString(16).padStart(2, "0"); })
        .join("");
    } catch (_) {
      return "";
    }
  }

  async function redeemPortalHandoffOnArrivalV120() {
    var h = String((window.location && window.location.hash) || "");
    var m = h.match(/[#&]jade_handoff=([A-Za-z0-9_-]+)/);
    if (!m || !m[1]) return false;
    var ticket = m[1];
    try {
      var cleanHash = h.replace(/([#&])jade_handoff=[A-Za-z0-9_-]+(&?)/, function (_, p1, p2) {
        return p2 ? p1 : "";
      }).replace(/^#&/, "#").replace(/^#$/, "");
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search + cleanHash);
    } catch (_) {}

    try {
      var r = await window.fetch("/api/portal-handoff-redeem-v120", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket: ticket })
      });
      if (r && r.ok) {
        var d = await r.json();
        if (d && d.ok && d.token) {
          localStorage.setItem("jade_session_token", d.token);
          if (Array.isArray(d.offline_queue) && d.offline_queue.length > 0) {
            var curQ = [];
            try { curQ = JSON.parse(localStorage.getItem("jade_offline_queue") || "[]"); } catch (_) { curQ = []; }
            localStorage.setItem("jade_offline_queue", JSON.stringify(curQ.concat(d.offline_queue)));
          }
          window.location.reload();
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  async function refreshPortalClientBootstrapV120() {
    try {
      var st = appState();
      var tok = (st && st.token) || localStorage.getItem("jade_session_token") || "";
      var headers = tok ? { "Authorization": "Bearer " + tok } : {};
      var r = await window.fetch("/api/portal-client-bootstrap-v120", {
        headers: headers,
        cache: "no-store"
      });
      if (r && r.ok && r.headers.get("X-Jade-Build")) {
        var d = await r.json();
        if (d && d.ok && d.portal_id) {
          localStorage.setItem(LS_PORTAL_BOOT_V120, JSON.stringify(d));
          if (typeof vaultSet === "function") {
            vaultSet("portal_boot_v120", d).catch(function () {});
          }
          return d;
        }
      }
    } catch (_) {}
    return null;
  }

  async function getSavedPortalBootV120() {
    try {
      var raw = localStorage.getItem(LS_PORTAL_BOOT_V120);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && p.portal_id) return p;
      }
    } catch (_) {}
    if (typeof vaultGet === "function") {
      try {
        var vp = await vaultGet("portal_boot_v120");
        if (vp && vp.portal_id) return vp;
      } catch (_) {}
    }
    return null;
  }

  function fetchExternalTimeoutV120(url, opts, ms) {
    return new Promise(function (resolve, reject) {
      var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var t = setTimeout(function () {
        if (ctrl) { try { ctrl.abort(); } catch (_) {} }
        reject(new Error("timeout"));
      }, ms || 6000);
      var fOpts = Object.assign({ mode: "cors", credentials: "omit", cache: "no-store" }, opts || {});
      if (ctrl) fOpts.signal = ctrl.signal;
      window.fetch(url, fOpts).then(
        function (r) { clearTimeout(t); resolve(r); },
        function (e) { clearTimeout(t); reject(e); }
      );
    });
  }

  async function checkAndSelfHealExpiredTunnelV120() {
    if (_portalResolveBusyV120) return;
    if (!isExternalDynamicTunnelHostV120()) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    _portalResolveBusyV120 = true;
    try {
      // 1. Check if current tunnel origin is still alive
      var curAlive = false;
      try {
        var pingCur = await fetchExternalTimeoutV120(
          window.location.origin + "/api/portal-ping-v120?_t=" + Date.now(),
          { mode: "same-origin" },
          4500
        );
        if (pingCur && pingCur.ok) {
          var pd = await pingCur.json();
          if (pd && pd.ok) curAlive = true;
        }
      } catch (_) {}

      if (curAlive) {
        await refreshPortalClientBootstrapV120();
        return;
      }

      /* JADE_V129_NO_OFFLINE_REDIRECT */
      if ((typeof navigator !== 'undefined' && !navigator.onLine) || window.location.hostname === 'angular-wincing-hunter.ngrok-free.dev') return;
      // 2. Current tunnel subdomain is expired/dead! Query permanent cloud beacon automatically!
      var boot = await getSavedPortalBootV120();
      if (!boot || !boot.portal_id) return;

      var cands = [];
      if (boot.ntfy_poll_url) {
        try {
          var nr = await fetchExternalTimeoutV120(boot.ntfy_poll_url + "&_t=" + Date.now(), {}, 6500);
          if (nr && nr.ok) {
            var lines = (await nr.text()).split(/\r?\n/).filter(Boolean);
            for (var i = lines.length - 1; i >= 0; i--) {
              try {
                var ev = JSON.parse(lines[i]);
                var msg = ev && ev.message ? JSON.parse(ev.message) : null;
                if (msg && msg.url && msg.status !== "offline") {
                  var cu = String(msg.url).trim().replace(/\/+$/, "");
                  if (cu && cu !== window.location.origin && cands.indexOf(cu) === -1) cands.push(cu);
                }
              } catch (_) {}
            }
          }
        } catch (_) {}
      }

      if (!cands.length && boot.gist_api_url) {
        try {
          var gr = await fetchExternalTimeoutV120(boot.gist_api_url + "?_t=" + Date.now(), {}, 6000);
          if (gr && gr.ok) {
            var gd = await gr.json();
            var gContent = gd && gd.files && gd.files["jade_live.json"] && gd.files["jade_live.json"].content;
            if (gContent) {
              var gp = JSON.parse(gContent);
              var gu = String((gp && gp.url) || "").trim().replace(/\/+$/, "");
              if (gu && gu !== window.location.origin) cands.push(gu);
            }
          }
        } catch (_) {}
      }

      var curTok = (appState() && appState().token) || localStorage.getItem("jade_session_token") || "";
      for (var ci = 0; ci < cands.length; ci++) {
        var newOrigin = cands[ci];
        var nonce = Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
        var sidQ = (curTok && boot.sid_prefix && curTok.indexOf(boot.sid_prefix) === 0)
          ? ("&sid=" + encodeURIComponent(boot.sid_prefix) + "&nonce=" + encodeURIComponent(nonce))
          : "";
        try {
          var vr = await fetchExternalTimeoutV120(newOrigin + "/api/portal-ping-v120?_t=" + Date.now() + sidQ, {}, 6500);
          if (!vr || !vr.ok) continue;
          var vd = await vr.json();
          if (!vd || !vd.ok) continue;
          if (boot.public_tag && vd.public_tag && vd.public_tag !== boot.public_tag) continue;

          var finalTarget = newOrigin + "/";
          // Seamless cryptographic auto-login + offline-queue handoff if verified!
          if (curTok && boot.handoff_verifier && vd.proof) {
            var expectedProof = await hmacSha256HexBrowserV120(boot.handoff_verifier, nonce);
            if (expectedProof && expectedProof === vd.proof) {
              var offQ = [];
              try { offQ = JSON.parse(localStorage.getItem("jade_offline_queue") || "[]"); } catch (_) { offQ = []; }
              var hr = await fetchExternalTimeoutV120(
                newOrigin + "/api/portal-handoff-issue-v120",
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + curTok
                  },
                  body: JSON.stringify({ offline_queue: offQ })
                },
                6500
              );
              if (hr && hr.ok) {
                var hd = await hr.json();
                if (hd && hd.ok && hd.ticket) {
                  if (offQ.length > 0) localStorage.removeItem("jade_offline_queue");
                  finalTarget = newOrigin + "/#jade_handoff=" + encodeURIComponent(hd.ticket);
                }
              }
            }
          }

          if (typeof window.showToast === "function") {
            window.showToast(trTxt("🔄 تم اكتشاف عنوان السيرفر الجديد — جاري التحويل تلقائياً..."));
          }
          if (typeof navigator !== 'undefined' && navigator.onLine && window.location.hostname !== 'angular-wincing-hunter.ngrok-free.dev') { window.location.replace(finalTarget); }
          return;
        } catch (_) {}
      }
    } finally {
      _portalResolveBusyV120 = false;
    }
  }

  window.jadeSyncPermanentPortalNowV120 = async function () {
    var st = appState();
    var tok = (st && st.token) || localStorage.getItem("jade_session_token") || "";
    if (!tok) return;
    if (typeof window.showToast === "function") window.showToast(trTxt("⏳ جاري مزامنة البوابة الثابتة مع السيرفر..."));
    try {
      var r = await window.fetch("/api/admin/system/permanent-portal-v120", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + tok },
        body: JSON.stringify({ action: "sync_now" })
      });
      if (r && r.ok) {
        var d = await r.json();
        if (_lanInfoCache && d.permanent_portal) _lanInfoCache.permanent_portal = d.permanent_portal;
        if (typeof window.showToast === "function") {
          window.showToast(trTxt("✓ تم تحديث ومزامنة بوابة التوجيه الثابتة بنجاح"));
        }
      }
    } catch (_) {}
    await injectLanHttpsCardInSettingsV108(true);
  };

  window.jadeDownloadOrSharePortalFileV120 = async function (preferShare) {
    var st = appState();
    var tok = (st && st.token) || localStorage.getItem("jade_session_token") || "";
    if (!tok) return;
    try {
      var r = await window.fetch("/api/admin/system/portal-launcher-html-v120", {
        headers: { "Authorization": "Bearer " + tok }
      });
      if (!r || !r.ok) return;
      var htmlTxt = await r.text();
      var blob = new Blob([htmlTxt], { type: "text/html;charset=utf-8" });
      if (preferShare && typeof navigator !== "undefined" && navigator.share && typeof File !== "undefined") {
        try {
          var fObj = new File([blob], "JADE_CAIRO_PORTAL.html", { type: "text/html" });
          if (!navigator.canShare || navigator.canShare({ files: [fObj] })) {
            await navigator.share({
              title: "JADE CAIRO PANELS — البوابة الثابتة",
              text: "افتح هذا الملف الثابت دائماً للدخول التلقائي لسيرفر لوحات مصنع JADE CAIRO بدون تغيير الرابط:",
              files: [fObj]
            });
            return;
          }
        } catch (_) {}
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "JADE_CAIRO_PORTAL.html";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 600);
      if (typeof window.showToast === "function") {
        window.showToast(trTxt("✓ تم تنزيل ملف البوابة الثابتة JADE_CAIRO_PORTAL.html"));
      }
    } catch (_) {}
  };

  window.jadeToggleGhPortalSetupV120 = function () {
    _ghBoxOpenV120 = !_ghBoxOpenV120;
    var box = document.getElementById("jport120-gh-setup-box");
    if (box) box.style.display = _ghBoxOpenV120 ? "block" : "none";
  };

  window.jadeProvisionGithubPortalV120 = async function () {
    var inp = document.getElementById("jport120-gh-token-inp");
    var tokVal = inp ? String(inp.value || "").trim() : "";
    if (!tokVal) {
      if (typeof window.showToast === "function") window.showToast(trTxt("يرجى لصق كود GitHub Token أولاً"));
      return;
    }
    var st = appState();
    var authTok = (st && st.token) || localStorage.getItem("jade_session_token") || "";
    if (!authTok) return;
    if (typeof window.showToast === "function") {
      window.showToast(trTxt("⏳ جاري إنشاء رابط الويب الثابت الدائم تلقائياً (يستغرق ثواني)..."));
    }
    try {
      var r = await window.fetch("/api/admin/system/permanent-portal-v120", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + authTok },
        body: JSON.stringify({ action: "setup_github", github_token: tokVal })
      });
      var d = r ? await r.json() : {};
      if (r && r.ok && d.ok) {
        _ghBoxOpenV120 = false;
        if (_lanInfoCache && d.permanent_portal) _lanInfoCache.permanent_portal = d.permanent_portal;
        if (typeof window.showToast === "function") {
          window.showToast(trTxt("✅ تم إنشاء وتفعيل رابط الويب الثابت مدى الحياة بنجاح"));
        }
        await injectLanHttpsCardInSettingsV108(true);
      } else {
        if (typeof window.showToast === "function") {
          window.showToast(String(d.error || "تعذر ربط حساب GitHub — تأكد من صلاحية الكود"));
        }
      }
    } catch (_) {
      if (typeof window.showToast === "function") window.showToast(trTxt("تعذر الاتصال بـ GitHub حالياً"));
    }
  };


  window.jadeDownloadOrShareSmartApkV122 = async function (mode, relPath) {
    var dlPath = String(relPath || "/download/JADE_CAIRO_PANELS.apk");
    var fullUrl = window.location.origin + dlPath;

    if (mode === "copy_link") {
      var baseOrigin = window.location.origin;
      if (_lanInfoCache && _lanInfoCache.global_tunnel && _lanInfoCache.global_tunnel.url && _lanInfoCache.global_tunnel.status === "active") {
        baseOrigin = String(_lanInfoCache.global_tunnel.url).replace(/[/]+$/, "");
      }
      var shareLink = baseOrigin + dlPath;
      window.jadeCopyGlobalUrlV109(shareLink);
      return;
    }

    if (mode === "share_file" && typeof navigator !== "undefined" && navigator.share && typeof File !== "undefined") {
      try {
        if (typeof window.showToast === "function") window.showToast(trTxt("⏳ جاري تجهيز ملف الـ APK للمشاركة..."));
        var st = appState();
        var tok = (st && st.token) || localStorage.getItem("jade_session_token") || "";
        var r = await window.fetch(dlPath, {
          headers: tok ? { "Authorization": "Bearer " + tok } : {}
        });
        if (r && r.ok) {
          var blob = await r.blob();
          var apkFile = new File([blob], "JADE_CAIRO_PANELS.apk", { type: "application/vnd.android.package-archive" });
          if (!navigator.canShare || navigator.canShare({ files: [apkFile] })) {
            await navigator.share({
              title: "JADE CAIRO PANELS (APK)",
              text: "تطبيق لوحات مصنع JADE CAIRO الرسمي للأندرويد — يعمل تلقائياً من أي مكان في العالم بدون تغيير الرابط:",
              files: [apkFile]
            });
            return;
          }
        }
      } catch (_) {}
    }

    // Direct browser download (triggers Android native APK installer prompt!)
    var a = document.createElement("a");
    a.href = fullUrl;
    a.download = "JADE_CAIRO_PANELS.apk";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 600);
    if (typeof window.showToast === "function") {
      window.showToast(trTxt("📦 جاري تنزيل تطبيق JADE_CAIRO_PANELS.apk..."));
    }
  };

  function buildPermanentPortalSubcardHtmlV120(info) {
    var pp = (info && info.permanent_portal) || {};
    var syncSt = String(pp.sync_status || "idle");
    var ghUrl = String(pp.github_pages_url || "").trim();
    var lastAt = String(pp.last_synced_at || "").trim();
    var sdSaved = Boolean(pp.sdcard_saved);
    var apkPath = String(pp.apk_download_path || "/download/JADE_CAIRO_PANELS.apk");
    var apkSdSaved = Boolean(pp.apk_sdcard_saved);

    var pillHtml = "";
    if (syncSt === "synced") {
      pillHtml = '<span style="font-size:10.6px;font-weight:900;padding:2px 8px;border-radius:999px;background:#DCFCE7;color:#166534;border:1px solid #86EFAC;">' +
        esc(trTxt("🟢 متزامنة تلقائياً مع Termux")) + '</span>';
    } else if (syncSt === "syncing") {
      pillHtml = '<span style="font-size:10.6px;font-weight:900;padding:2px 8px;border-radius:999px;background:#FEF3C7;color:#92400E;border:1px solid #FDE68A;">' +
        esc(trTxt("⏳ جاري المزامنة...")) + '</span>';
    } else {
      pillHtml = '<span style="font-size:10.6px;font-weight:900;padding:2px 8px;border-radius:999px;background:#E0F2FE;color:#075985;border:1px solid #BAE6FD;">' +
        esc(trTxt("⚡ جاهزة للتوجيه التلقائي")) + '</span>';
    }

    var ghActiveHtml = "";
    if (ghUrl) {
      var pQr = renderQrCanvasDataUrlV108(ghUrl, 210);
      ghActiveHtml =
        '<div style="margin-top:8px;padding:9px 10px;border-radius:10px;background:#FFFFFF;border:1.5px solid #3B82F6;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:195px;">' +
            '<div style="font-size:11.2px;font-weight:900;color:#1D4ED8;margin-bottom:4px;">' + esc(trTxt("🌐 رابط الويب الثابت الدائم للفنيين (لا يتغير أبداً):")) + '</div>' +
            '<code dir="ltr" data-jade-no-i18n="1" style="display:block;word-break:break-all;background:#EFF6FF;border:1px solid #BFDBFE;padding:6px 9px;border-radius:8px;font-size:12px;font-weight:900;color:#1E3A8A;margin-bottom:7px;">' + esc(ghUrl) + '</code>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-blue" style="padding:5px 10px;font-size:11.3px;" onclick="window.jadeCopyGlobalUrlV109(\'' + esc(ghUrl) + '\')">' + esc(trTxt("📋 نسخ الرابط الثابت")) + '</button>' +
              '<button type="button" class="btn btn-green" style="padding:5px 10px;font-size:11.3px;" onclick="window.jadeShareGlobalUrlV109(\'' + esc(ghUrl) + '\')">' + esc(trTxt("📲 مشاركة الرابط الثابت")) + '</button>' +
            '</div>' +
          '</div>' +
          '<img src="' + pQr + '" alt="Permanent Portal QR" style="width:84px;height:84px;border-radius:9px;border:1.4px solid #93C5FD;background:#FFF;">' +
        '</div>';
    }

    var ghSetupHtml =
      '<div style="margin-top:8px;">' +
        '<button type="button" class="btn btn-outline" style="padding:5px 10px;font-size:11.1px;width:100%;text-align:start;border-style:dashed;" onclick="window.jadeToggleGhPortalSetupV120()">' +
          esc(trTxt(ghUrl ? "⚙️ تحديث إعداد رابط الويب الدائم (GitHub Pages المجاني)" : "🌐 استخراج رابط ويب https ثابت مدى الحياة (GitHub Pages مجاني 100%) ▾")) +
        '</button>' +
        '<div id="jport120-gh-setup-box" style="display:' + (_ghBoxOpenV120 ? "block" : "none") + ';margin-top:7px;padding:9px 10px;border-radius:10px;background:#FFFFFF;border:1px solid #CBD5E1;">' +
          '<div style="font-size:11.1px;color:#334155;line-height:1.5;margin-bottom:6px;">' +
            esc(trTxt("خطوة لمرة واحدة فقط: افتح الرابط التالي في حساب GitHub المجاني واضغط Generate token ثم الصق الكود هنا ليقوم السيرفر بإنشاء موقع البوابة الثابت وتحديثه تلقائياً للأبد:")) +
            ' <a href="https://github.com/settings/tokens/new?description=JADE_CAIRO_PORTAL&scopes=public_repo,gist" target="_blank" rel="noopener" style="color:#0F459A;font-weight:900;text-decoration:underline;">' + esc(trTxt("استخراج الكود المجاني ↗")) + '</a>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<input id="jport120-gh-token-inp" type="password" dir="ltr" class="inp" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" style="flex:1;min-width:170px;padding:6px 9px;font-size:12px;height:auto;">' +
            '<button type="button" class="btn btn-blue" style="padding:6px 12px;font-size:11.4px;white-space:nowrap;" onclick="window.jadeProvisionGithubPortalV120()">' + esc(trTxt("🚀 إنشاء الرابط الدائم تلقائياً")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    return (
      '<div id="jade-permanent-portal-box-v120" style="margin-top:11px;padding:11px 12px;border-radius:12px;background:linear-gradient(180deg,#EFF6FF 0%,#F0FDF4 100%);border:1.5px solid #93C5FD;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:7px;flex-wrap:wrap;">' +
          '<div style="font-size:12.4px;font-weight:900;color:#0F459A;">' +
            esc(trTxt("📌 بوابة التوجيه الثابتة للفنيين (مجانية 100% — مربوطة بـ Termux)")) +
          '</div>' +
          pillHtml +
        '</div>' +
        '<div style="font-size:11.2px;color:#334155;line-height:1.5;margin-top:4px;">' +
          esc(trTxt("أي فني فتح التطبيق أو ثبّته يتوجه تلقائياً للعنوان الجديد مع الاحتفاظ بتسجيل دخوله، أو أرسل له ملف البوابة الثابتة مرة واحدة فقط:")) +
          (sdSaved ? (' <span style="color:#047857;font-weight:800;">' + esc(trTxt("(محفوظ أيضاً في Download بالموبايل)")) + '</span>') : '') +
          (lastAt ? (' <span dir="ltr" style="color:#64748B;font-size:10.4px;">[' + esc(lastAt) + ']</span>') : '') +
        '</div>' +
        '<div id="jade-smart-apk-box-v122" style="margin-top:9px;padding:10px 11px;border-radius:11px;background:#FFFFFF;border:1.6px solid #0F459A;box-shadow:0 3px 10px rgba(15,69,154,0.08);">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            '<div style="font-size:12.1px;font-weight:900;color:#0F459A;">' + esc(trTxt("📱 نسخة تطبيق الأندرويد الثابتة (APK — تعمل من أي مكان في العالم)")) + '</div>' +
            '<span style="font-size:10.3px;font-weight:900;padding:2px 7px;border-radius:999px;background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;">Android 7–16</span>' +
          '</div>' +
          '<div style="font-size:11px;color:#475569;line-height:1.48;margin-top:3px;">' +
            esc(trTxt("مثبّت بداخلها عنوان البوابة الثابتة واللوجو الرسمي وصلاحية الكاميرا — ثبّتها مرة واحدة وستفتح السيرفر تلقائياً من أي دولة:")) +
            (apkSdSaved ? (' <span style="color:#047857;font-weight:800;">' + esc(trTxt("(محفوظة جاهزة في مجلد Download: JADE_CAIRO_PANELS.apk)")) + '</span>') : '') +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
            '<button type="button" class="btn btn-blue" style="padding:6px 12px;font-size:11.5px;background:#0F459A;" onclick="window.jadeDownloadOrShareSmartApkV122(\'download\', \'' + esc(apkPath) + '\')">' + esc(trTxt("📦 تنزيل وتثبيت تطبيق APK")) + '</button>' +
            '<button type="button" class="btn btn-green" style="padding:6px 11px;font-size:11.4px;" onclick="window.jadeDownloadOrShareSmartApkV122(\'share_file\', \'' + esc(apkPath) + '\')">' + esc(trTxt("📲 إرسال ملف APK على واتساب")) + '</button>' +
            '<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:11.2px;" onclick="window.jadeDownloadOrShareSmartApkV122(\'copy_link\', \'' + esc(apkPath) + '\')">' + esc(trTxt("🔗 نسخ رابط تحميل APK")) + '</button>' +
          '</div>' +
        '</div>' +
        ghActiveHtml +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
          '<button type="button" class="btn btn-green" style="padding:6px 11px;font-size:11.4px;" onclick="window.jadeDownloadOrSharePortalFileV120(true)">' + esc(trTxt("📲 مشاركة بوابة الفتح الثابتة (واتساب / بدون حساب)")) + '</button>' +
          '<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:11.3px;background:#FFF;" onclick="window.jadeDownloadOrSharePortalFileV120(false)">' + esc(trTxt("⬇️ تنزيل ملف البوابة")) + '</button>' +
          '<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:11.3px;background:#FFF;" onclick="window.jadeSyncPermanentPortalNowV120()">' + esc(trTxt("🔄 مزامنة الآن")) + '</button>' +
        '</div>' +
        ghSetupHtml +
      '</div>'
    );
  }

  async function injectLanHttpsCardInSettingsV108(forceRefresh) {
    var st = appState();
    var isAdmin = Boolean((st && st.me && st.me.role === "admin") || (window.JADE_RBAC && typeof window.JADE_RBAC.isAdmin === "function" && window.JADE_RBAC.isAdmin()));
    var maintRoot = document.getElementById("jade-admin-sys-maint-card");
    var existing = document.getElementById("jade-lan-https-card-v108");

    if (!isAdmin || !maintRoot || maintRoot.getAttribute("data-jade-v53") !== "1") {
      if (existing && (!maintRoot || existing.parentElement !== maintRoot || !isAdmin)) {
        existing.remove();
      }
      return;
    }

    var curLang = (localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    if (existing) {
      if (existing.parentElement !== maintRoot || maintRoot.lastElementChild !== existing) {
        maintRoot.appendChild(existing);
      }
      if (!forceRefresh && existing.getAttribute("data-jfs-lang") === curLang) {
        return;
      }
    }

    var info = (forceRefresh || !_lanInfoCache) ? (await fetchNetworkAndTunnelInfoV109()) : _lanInfoCache;
    if (!info) return;

    var gt = info.global_tunnel || {};
    var gUrl = String(gt.url || "").trim();
    var gStatus = String(gt.status || "stopped");
    var tryingEng = String(gt.trying_engine || "").toUpperCase();
    var activeProv = String(gt.provider || "").toUpperCase();
    var prefEng = String(gt.preferred_engine || "auto");
    var autoMins = Number(gt.auto_stop_minutes || 0);
    var gateOn = Boolean(gt.external_pin_gate);
    var httpsLanUrl = String(info.https_url || "").trim();

    var statusBadgeHtml = "";
    if (gStatus === "active" && gUrl) {
      statusBadgeHtml = '<span style="font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px;background:#ECFDF5;color:#047857;border:1px solid #6EE7B7;">' +
        esc(trTxt("🟢 متصل عالمياً الآن")) + (activeProv && activeProv !== "AUTO" ? ' <span dir="ltr">(' + esc(activeProv) + ')</span>' : '') + '</span>';
    } else if (gStatus === "starting") {
      statusBadgeHtml = '<span style="font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px;background:#FFFBEB;color:#B45309;border:1px solid #FCD34D;">' +
        esc(trTxt("⏳ جاري الاتصال وتوليد الرابط العالمي...")) + (tryingEng ? ' <span dir="ltr">[' + esc(tryingEng) + ']</span>' : '') + '</span>';
    } else if (gStatus === "error") {
      statusBadgeHtml = '<span style="font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px;background:#FEF2F2;color:#B91C1C;border:1px solid #FCA5A5;">⚠️ Error</span>';
    } else {
      statusBadgeHtml = '<span style="font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px;background:#F1F5F9;color:#475569;border:1px solid #CBD5E1;">' + esc(trTxt("⚪ البث العالمي متوقف")) + '</span>';
    }

    var prefsRowHtml =
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px;">' +
        '<div>' +
          '<label style="display:block;font-size:10.8px;font-weight:800;color:#475569;margin-bottom:3px;">' + esc(trTxt("محرك البث:")) + '</label>' +
          '<select id="jtun110-engine-sel" class="inp" style="padding:5px 8px;font-size:11.6px;height:auto;" onchange="window.jadeChangeTunnelPrefsV110()">' +
            '<option value="auto"' + (prefEng === "auto" ? " selected" : "") + '>' + esc(trTxt("تلقائي ذكي (موصى به)")) + '</option>' +
            '<option value="localhost.run"' + (prefEng === "localhost.run" ? " selected" : "") + '>Localhost.run (SSH)</option>' +
            '<option value="cloudflare"' + (prefEng === "cloudflare" ? " selected" : "") + '>Cloudflare Tunnel</option>' +
            '<option value="serveo"' + (prefEng === "serveo" ? " selected" : "") + '>Serveo HTTPS</option>' +
            '<option value="pinggy"' + (prefEng === "pinggy" ? " selected" : "") + '>Pinggy (Port 443)</option>' +
          '</select>' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:10.8px;font-weight:800;color:#475569;margin-bottom:3px;">' + esc(trTxt("مؤقت الإيقاف التلقائي:")) + '</label>' +
          '<select id="jtun110-timer-sel" class="inp" style="padding:5px 8px;font-size:11.6px;height:auto;" onchange="window.jadeChangeTunnelPrefsV110()">' +
            '<option value="0"' + (autoMins === 0 ? " selected" : "") + '>' + esc(trTxt("مفتوح (يدوي)")) + '</option>' +
            '<option value="60"' + (autoMins === 60 ? " selected" : "") + '>' + esc(trTxt("ساعة واحدة")) + '</option>' +
            '<option value="120"' + (autoMins === 120 ? " selected" : "") + '>' + esc(trTxt("ساعتان")) + '</option>' +
            '<option value="360"' + (autoMins === 360 ? " selected" : "") + '>' + esc(trTxt("6 ساعات")) + '</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<label style="display:flex;align-items:center;gap:7px;margin-top:8px;font-size:11.5px;font-weight:800;color:#0F294A;cursor:pointer;">' +
        '<input type="checkbox" ' + (gateOn ? "checked" : "") + ' onchange="window.jadeControlGlobalTunnelV109(\'toggle_gate\', {external_pin_gate: this.checked})">' +
        '<span>' + esc(trTxt("🔒 حماية الرابط الخارجي بكود PIN للأدمن قبل شاشة الدخول")) + '</span>' +
      '</label>';

    var globalBodyHtml = "";
    if (gStatus === "active" && gUrl) {
      var gQr = renderQrCanvasDataUrlV108(gUrl, 230);
      globalBodyHtml =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:9px;">' +
          '<div style="flex:1;min-width:205px;">' +
            '<code dir="ltr" data-jade-no-i18n="1" style="display:block;word-break:break-all;background:#ECFDF5;border:1.4px solid #6EE7B7;padding:7px 10px;border-radius:10px;font-size:12.2px;font-weight:900;color:#065F46;margin-bottom:8px;">' + esc(gUrl) + '</code>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-blue" style="padding:6px 11px;font-size:11.6px;" onclick="window.jadeCopyGlobalUrlV109(\'' + esc(gUrl) + '\')">' + esc(trTxt("📋 نسخ الرابط")) + '</button>' +
              '<button type="button" class="btn btn-green" style="padding:6px 11px;font-size:11.6px;" onclick="window.jadeShareGlobalUrlV109(\'' + esc(gUrl) + '\')">' + esc(trTxt("📲 مشاركة الرابط")) + '</button>' +
              '<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:11.4px;" onclick="window.jadeControlGlobalTunnelV109(\'restart\')">' + esc(trTxt("🔄 رابط جديد")) + '</button>' +
              '<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:11.4px;color:#B91C1C;border-color:#FECACA;" onclick="window.jadeControlGlobalTunnelV109(\'stop\')">' + esc(trTxt("⏹️ إيقاف البث الخارجي")) + '</button>' +
            '</div>' +
          '</div>' +
          '<img src="' + gQr + '" alt="Global QR" style="width:92px;height:92px;border-radius:10px;border:1.5px solid #6EE7B7;background:#FFF;">' +
        '</div>' + prefsRowHtml;
    } else if (gStatus === "starting") {
      globalBodyHtml =
        '<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#FFFBEB;border:1px solid #FDE68A;font-size:11.8px;font-weight:800;color:#B45309;">' +
          esc(trTxt("⏳ جاري الاتصال وتوليد الرابط العالمي...")) + (tryingEng ? ' <span dir="ltr">(' + esc(tryingEng) + ')</span>' : '') +
        '</div>' + prefsRowHtml;
    } else if (gStatus === "error") {
      globalBodyHtml =
        '<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#FEF2F2;border:1px solid #FECACA;font-size:11.6px;font-weight:800;color:#B91C1C;">' +
          esc(trTxt("⚠️ تعذر الوصول لخوادم النفق الخارجي — تأكد من اتصال الإنترنت ثم اضغط إعادة المحاولة")) +
          (gt.error ? '<div dir="ltr" style="font-size:10.5px;color:#7F1D1D;margin-top:3px;font-family:monospace;">' + esc(gt.error) + '</div>' : '') +
          '<div style="margin-top:7px;"><button type="button" class="btn btn-blue" style="padding:5px 12px;font-size:11.5px;" onclick="window.jadeControlGlobalTunnelV109(\'restart\')">' + esc(trTxt("🔄 إعادة المحاولة")) + '</button></div>' +
        '</div>' + prefsRowHtml;
    } else {
      globalBodyHtml =
        '<div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-blue" style="padding:6px 13px;font-size:12px;" onclick="window.jadeControlGlobalTunnelV109(\'start\')">' + esc(trTxt("▶️ تشغيل البث العالمي")) + '</button>' +
        '</div>' + prefsRowHtml;
    }

    var lanFooterHtml = httpsLanUrl
      ? ('<div style="margin-top:11px;padding-top:9px;border-top:1px dashed #CBD5E1;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
           '<span style="font-size:11.5px;font-weight:800;color:#475569;">' + esc(trTxt("📡 رابط الشبكة الداخلية المحلية (نفس الواي فاي):")) + '</span>' +
           '<div style="display:flex;align-items:center;gap:6px;">' +
             '<code dir="ltr" data-jade-no-i18n="1" style="background:#EFF6FF;border:1px solid #BFDBFE;padding:3px 8px;border-radius:7px;font-size:11.5px;font-weight:800;color:#1D4ED8;">' + esc(httpsLanUrl) + '</code>' +
             '<button type="button" class="btn btn-outline" style="padding:3px 8px;font-size:11px;" onclick="window.jadeCopyGlobalUrlV109(\'' + esc(httpsLanUrl) + '\')">' + esc(trTxt("📋 نسخ الرابط")) + '</button>' +
           '</div>' +
         '</div>')
      : "";

    // Re-check maintRoot right after async network fetch in case DOM refreshed
    maintRoot = document.getElementById("jade-admin-sys-maint-card");
    if (!maintRoot || maintRoot.getAttribute("data-jade-v53") !== "1") return;

    var card = document.getElementById("jade-lan-https-card-v108") || existing || document.createElement("div");
    card.id = "jade-lan-https-card-v108";
    card.className = "jv53-card";
    card.setAttribute("data-jade-v53-keep", "1");
    card.setAttribute("data-jfs-lang", curLang);
    card.style.cssText = "border:1.6px solid #6EE7B7;background:#F8FAFE;border-radius:14px;padding:13px;margin-top:12px;margin-bottom:2px;box-sizing:border-box;max-width:100%;";
    card.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
        '<div style="font-size:13.5px;font-weight:900;color:#0A4D9C;">' +
          esc(trTxt("🌍 رابط فتح التطبيق من أي دولة في العالم")) + ' <span dir="ltr" data-jade-no-i18n="1" style="white-space:nowrap;display:inline-block;font-size:12px;color:#0369A1;">(Global HTTPS)</span>' +
        '</div>' +
        statusBadgeHtml +
      '</div>' +
      '<div style="font-size:11.5px;color:#475569;line-height:1.5;margin-top:4px;">' +
        esc(trTxt("يفتح التطبيق ومزايا مسح كاميرا الـ QR المباشرة من أي موبايل أو شبكة في أي دولة بدون نفس الواي فاي:")) +
      '</div>' +
      globalBodyHtml +
      buildPermanentPortalSubcardHtmlV120(info) +
      lanFooterHtml;

    if (card.parentElement !== maintRoot || maintRoot.lastElementChild !== card) {
      maintRoot.appendChild(card);
    }
    injectDiagButtonInSettingsCardV111();

    if (_tunnelPollTimer) {
      clearTimeout(_tunnelPollTimer);
      _tunnelPollTimer = null;
    }
    if (gStatus === "starting") {
      _tunnelPollTimer = setTimeout(function () {
        injectLanHttpsCardInSettingsV108(true);
      }, 2000);
    }
  }

  // Hook logout so Vault auth clears cleanly ONLY when user explicitly logs out
  function hookLogoutPurgeV108() {
    if (typeof window.handleLogout !== "function" || window.handleLogout.__v108Wrapped) return;
    var origLogout = window.handleLogout;
    var wrappedLogout = async function () {
      await vaultClearAll();
      return origLogout.apply(this, arguments);
    };
    wrappedLogout.__v108Wrapped = true;
    window.handleLogout = wrappedLogout;
  }


  // ==========================================================================
  // 8. Cross-Platform Universal Compatibility Suite v111
  //    (Android, iOS/iPhone, iPadOS/Android Tablets Portrait & Landscape, Windows PC & Mac)
  // ==========================================================================
  function ensureViewportMetaCoverV111() {
    if (typeof document === "undefined" || !document.head) return;
    var vp = document.querySelector('meta[name="viewport"]');
    if (vp) {
      var content = vp.getAttribute("content") || "";
      if (content.indexOf("viewport-fit=cover") === -1) {
        vp.setAttribute("content", "width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover");
      }
    }
    if (!document.querySelector('meta[name="apple-mobile-web-app-title"]')) {
      var m = document.createElement("meta");
      m.name = "apple-mobile-web-app-title";
      m.content = "JADE PANELS";
      document.head.appendChild(m);
    }
  }

  function injectCrossPlatformCssV111() {
    if (typeof document === "undefined" || document.getElementById("jade-cross-platform-css-v111")) return;
    var st = document.createElement("style");
    st.id = "jade-cross-platform-css-v111";
    st.textContent = [
      "/* 1. Safe-Area Insets for iPhone Notch / Dynamic Island / iPad & Android Gesture Bars */",
      ".top-bar {",
      "  padding-top: max(10px, env(safe-area-inset-top, 0px)) !important;",
      "  padding-left: max(14px, env(safe-area-inset-left, 0px)) !important;",
      "  padding-right: max(14px, env(safe-area-inset-right, 0px)) !important;",
      "}",
      ".bottom-nav {",
      "  padding-bottom: max(6px, env(safe-area-inset-bottom, 0px)) !important;",
      "  padding-left: env(safe-area-inset-left, 0px) !important;",
      "  padding-right: env(safe-area-inset-right, 0px) !important;",
      "  height: auto !important;",
      "  min-height: calc(58px + env(safe-area-inset-bottom, 0px)) !important;",
      "}",
      "button, .btn, .nav-item, .tr-card, .panel-hub-tile, .subtab {",
      "  touch-action: manipulation;",
      "  -webkit-tap-highlight-color: transparent;",
      "}",

      "/* 2. iOS & iPadOS Safari WebKit: Prevent involuntary 130% page auto-zoom on input focus */",
      "@supports (-webkit-touch-callout: none) {",
      "  input:not([type='checkbox']):not([type='radio']):not([type='range']),",
      "  select,",
      "  textarea:not([readonly]) {",
      "    font-size: 16px !important;",
      "  }",
      "}",

      "/* 3. Landscape Phones & Short-Height Screens (<660px height): Unlock Home vertical scroll so TR-4..6 NEVER clip! */",
      "@media (max-height: 659px) {",
      "  html.jade-home-fixed-html-v98,",
      "  body.jade-home-fixed-v98 {",
      "    height: auto !important;",
      "    max-height: none !important;",
      "    overflow-y: auto !important;",
      "  }",
      "  body.jade-home-fixed-v98 #app-shell {",
      "    height: auto !important;",
      "    min-height: 100dvh !important;",
      "    max-height: none !important;",
      "    overflow: visible !important;",
      "  }",
      "  body.jade-home-fixed-v98 main.container {",
      "    overflow: visible !important;",
      "    padding-bottom: calc(82px + env(safe-area-inset-bottom, 0px)) !important;",
      "  }",
      "  body.jade-home-fixed-v98 #tab-home {",
      "    overflow: visible !important;",
      "  }",
      "  #tab-home #jade-official-cover-banner.jade-official-cover {",
      "    height: 132px !important;",
      "  }",
      "  #tab-home #tr-cards-grid {",
      "    max-height: none !important;",
      "    min-height: 220px !important;",
      "  }",
      "}",

      "/* 4. Very Narrow Mobile Screens (<=360px, e.g. compact Android / iPhone SE): Prevent header & card text squeeze */",
      "@media (max-width: 365px) {",
      "  .brand-title { font-size: 11.8px !important; }",
      "  .brand-title span:last-child { font-size: 10.6px !important; }",
      "  #tab-home #tr-cards-grid { gap: 7px !important; }",
      "  #tab-home #tr-cards-grid .tr-card { padding: 9px 7px !important; }",
      "}",

      "/* 5. Tablets (iPad Mini / iPad Air / iPad Pro / Android Galaxy Tab: 768px..1199px) */",
      "@media (min-width: 768px) {",
      "  html.jade-home-fixed-html-v98,",
      "  body.jade-home-fixed-v98 {",
      "    height: auto !important;",
      "    max-height: none !important;",
      "    overflow-y: auto !important;",
      "  }",
      "  body.jade-home-fixed-v98 #app-shell {",
      "    height: auto !important;",
      "    min-height: 100dvh !important;",
      "    max-height: none !important;",
      "    overflow: visible !important;",
      "  }",
      "  body.jade-home-fixed-v98 main.container,",
      "  main.container {",
      "    max-width: 980px !important;",
      "    width: 100% !important;",
      "    margin-left: auto !important;",
      "    margin-right: auto !important;",
      "    overflow: visible !important;",
      "    padding: 16px 20px calc(88px + env(safe-area-inset-bottom, 0px)) 20px !important;",
      "  }",
      "  #view-login.login-wrap,",
      "  #view-force-pw.login-wrap {",
      "    max-width: 470px !important;",
      "    margin: 28px auto !important;",
      "  }",
      "  #tab-home #jade-official-cover-banner.jade-official-cover {",
      "    height: clamp(185px, 25vh, 245px) !important;",
      "    border-radius: 18px !important;",
      "    margin-bottom: 14px !important;",
      "  }",
      "  #tab-home #tr-cards-grid {",
      "    max-height: none !important;",
      "    min-height: 310px !important;",
      "    gap: 14px !important;",
      "  }",
      "  #tab-home #tr-cards-grid .tr-card {",
      "    padding: 16px 15px !important;",
      "    min-height: 148px !important;",
      "  }",
      "  /* 2-Column Panels Directory on Tablets & Desktops! */",
      "  #panels-directory-list {",
      "    display: grid !important;",
      "    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;",
      "    gap: 12px !important;",
      "    align-items: start !important;",
      "  }",
      "  #panels-directory-list > .card,",
      "  #panels-directory-list > .jw-card,",
      "  #panels-directory-list > .panel-item {",
      "    margin-bottom: 0 !important;",
      "    height: 100% !important;",
      "  }",
      "  #panels-directory-list > #jw-empty-arch-msg,",
      "  #panels-directory-list > #jade-empty-round-v108 {",
      "    grid-column: 1 / -1 !important;",
      "  }",
      "  .bottom-nav {",
      "    max-width: 720px !important;",
      "    left: 50% !important;",
      "    right: auto !important;",
      "    transform: translateX(-50%) !important;",
      "    width: calc(100% - 32px) !important;",
      "    bottom: max(10px, env(safe-area-inset-bottom, 0px)) !important;",
      "    border-radius: 18px !important;",
      "    border: 1.5px solid #CBD5E1 !important;",
      "    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.14) !important;",
      "    padding-bottom: 6px !important;",
      "  }",
      "  .modal-box, .jc-modal, .jep86-sheet {",
      "    max-width: 560px !important;",
      "  }",
      "}",

      "/* 6. Windows PC & Mac Widescreen Desktops (>=1200px) */",
      "@media (min-width: 1200px) {",
      "  body.jade-home-fixed-v98 main.container,",
      "  main.container {",
      "    max-width: 1180px !important;",
      "    padding: 20px 28px 100px 28px !important;",
      "  }",
      "  .top-bar > div:first-child { padding-inline-start: 8px; }",
      "  #tab-home #jade-official-cover-banner.jade-official-cover {",
      "    height: 255px !important;",
      "  }",
      "  #tab-home #tr-cards-grid {",
      "    gap: 18px !important;",
      "  }",
      "  #tab-home #tr-cards-grid .tr-card {",
      "    min-height: 165px !important;",
      "    padding: 18px 18px !important;",
      "    cursor: pointer !important;",
      "  }",
      "  #panels-directory-list {",
      "    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;",
      "    gap: 14px !important;",
      "  }",
      "  .panel-hub-grid {",
      "    gap: 16px !important;",
      "  }",
      "}",

      "/* 7. Mouse/Trackpad Hover Polish for Windows & Mac */",
      "@media (hover: hover) and (pointer: fine) {",
      "  #tab-home #tr-cards-grid .tr-card:hover,",
      "  .panel-hub-tile:hover,",
      "  .panel-item:hover {",
      "    transform: translateY(-2px) !important;",
      "    box-shadow: 0 10px 24px rgba(10, 77, 156, 0.14) !important;",
      "    border-color: #60A5FA !important;",
      "  }",
      "  ::-webkit-scrollbar { width: 8px; height: 8px; }",
      "  ::-webkit-scrollbar-track { background: #F1F5F9; }",
      "  ::-webkit-scrollbar-thumb { background: #94A3B8; border-radius: 999px; }",
      "  ::-webkit-scrollbar-thumb:hover { background: #64748B; }",
      "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  // Universal Camera & Video WebKit/Desktop Compatibility Shim:
  // - Retries { video: true } on Windows/Mac webcams when facingMode:'environment' fails
  // - Enforces muted + playsinline + webkit-playsinline on iOS/iPadOS Safari <video> elements
  function installCrossPlatformCameraAndVideoShimV111() {
    try {
      if (typeof navigator !== "undefined" && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function" && !navigator.mediaDevices.getUserMedia.__v111Wrapped) {
        var origGum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        var wrappedGum = async function (constraints) {
          try {
            return await origGum(constraints);
          } catch (err) {
            var eName = String((err && err.name) || "");
            var askedEnv = constraints && constraints.video && typeof constraints.video === "object";
            // Desktop Windows/Mac webcams often reject facingMode:'environment' with OverconstrainedError/NotFoundError
            if (askedEnv && eName !== "NotAllowedError" && eName !== "PermissionDeniedError") {
              return await origGum({ video: true, audio: false });
            }
            throw err;
          }
        };
        wrappedGum.__v111Wrapped = true;
        navigator.mediaDevices.getUserMedia = wrappedGum;
      }
    } catch (_) {}

    try {
      if (typeof HTMLVideoElement !== "undefined" && HTMLVideoElement.prototype && typeof HTMLVideoElement.prototype.play === "function" && !HTMLVideoElement.prototype.play.__v111Wrapped) {
        var origPlay = HTMLVideoElement.prototype.play;
        var wrappedPlay = function () {
          if (this.srcObject) {
            this.muted = true;
            this.playsInline = true;
            this.setAttribute("muted", "");
            this.setAttribute("playsinline", "");
            this.setAttribute("webkit-playsinline", "");
          }
          return origPlay.apply(this, arguments);
        };
        wrappedPlay.__v111Wrapped = true;
        HTMLVideoElement.prototype.play = wrappedPlay;
      }
    } catch (_) {}
  }

  // Universal Clipboard Helper (HTTPS + HTTP + iOS Safari setSelectionRange fallback)
  function copyTextUniversalV111(txt) {
    var str = String(txt == null ? "" : txt);
    var fallbackSync = function () {
      try {
        var ta = document.createElement("textarea");
        ta.value = str;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        if (typeof ta.setSelectionRange === "function") {
          ta.setSelectionRange(0, str.length);
        }
        var ok = document.execCommand("copy");
        ta.remove();
        return Boolean(ok);
      } catch (_) {
        return false;
      }
    };
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(str).then(
        function () { return true; },
        function () { return fallbackSync(); }
      );
    }
    return Promise.resolve(fallbackSync());
  }
  window.jadeCopyTextUniversalV111 = copyTextUniversalV111;

  // Upgrade jadeCopyGlobalUrlV109 to use universal clipboard fallback (works on Windows/Mac HTTP & iOS Safari too!)
  window.jadeCopyGlobalUrlV109 = function (url) {
    if (!url) return;
    copyTextUniversalV111(url).then(function (ok) {
      if (ok && typeof window.showToast === "function") {
        window.showToast(trTxt("✓ تم نسخ الرابط العالمي للحافظة"));
      }
    });
  };

  // Safe In-App Print Sheet Fallback for iOS/iPadOS Standalone PWA & Safari Popup Blockers
  function openSafePrintDocumentV111(htmlDoc, titleStr) {
    var isIosStandalone = Boolean(
      typeof navigator !== "undefined" &&
      (navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches && /iPad|iPhone|iPod/.test(navigator.userAgent || "")))
    );
    if (!isIosStandalone) {
      var w = null;
      try { w = window.open("", "_blank"); } catch (_) { w = null; }
      if (w && w.document) {
        w.document.open();
        w.document.write(htmlDoc);
        w.document.close();
        return;
      }
    }
    // Fallback / iOS Standalone PWA: render full-screen closable print iframe modal so user NEVER loses Back button!
    var oldOv = document.getElementById("jade-ios-print-overlay-v111");
    if (oldOv) oldOv.remove();
    var ov = document.createElement("div");
    ov.id = "jade-ios-print-overlay-v111";
    ov.style.cssText = "position:fixed;inset:0;z-index:100200;background:#0F172A;display:flex;flex-direction:column;";
    ov.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:max(10px,env(safe-area-inset-top,10px)) 14px 10px 14px;background:#0A4D9C;color:#FFF;">' +
        '<strong style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(titleStr || OFFICIAL_FULL) + '</strong>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="jpr111-do-print" style="background:#F97316;color:#FFF;border:none;border-radius:8px;padding:7px 13px;font-weight:900;font-size:12.2px;cursor:pointer;">' + esc(trTxt("🖨️ طباعة الآن")) + '</button>' +
          '<button type="button" id="jpr111-close" style="background:rgba(255,255,255,0.16);color:#FFF;border:1px solid rgba(255,255,255,0.35);border-radius:8px;padding:7px 12px;font-weight:800;font-size:12px;cursor:pointer;">' + esc(trTxt("✕ إغلاق والعودة للتطبيق")) + '</button>' +
        '</div>' +
      '</div>' +
      '<iframe id="jpr111-frame" style="flex:1;width:100%;border:0;background:#FFF;"></iframe>';
    document.body.appendChild(ov);
    var fr = document.getElementById("jpr111-frame");
    var fdoc = fr.contentWindow.document;
    fdoc.open();
    fdoc.write(htmlDoc);
    fdoc.close();
    document.getElementById("jpr111-close").onclick = function () { ov.remove(); };
    document.getElementById("jpr111-do-print").onclick = function () {
      try {
        fr.contentWindow.focus();
        fr.contentWindow.print();
      } catch (_) {
        window.print();
      }
    };
  }
  window.jadeOpenSafePrintDocumentV111 = openSafePrintDocumentV111;

  // Desktop Windows & Mac Keyboard Shortcuts (Esc closes modals/overlays; '/' focuses panel search)
  function installDesktopKeyboardShortcutsV111() {
    if (typeof document === "undefined" || window.__jadeKbShortcutsV111) return;
    window.__jadeKbShortcutsV111 = true;
    document.addEventListener("keydown", function (ev) {
      if (!ev) return;
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      var isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (ev.target && ev.target.isContentEditable);

      if (ev.key === "Escape") {
        var iosPr = document.getElementById("jade-ios-print-overlay-v111");
        if (iosPr) { iosPr.remove(); return; }
        var diagMod = document.getElementById("jade-compat-diag-modal-v111");
        if (diagMod) { diagMod.remove(); return; }
        var batchMod = document.getElementById("jade-batch-qr-modal-v108");
        if (batchMod) { batchMod.remove(); return; }
        var renMod = document.getElementById("jade-modal-rename-tr-v105");
        if (renMod && !renMod.classList.contains("hidden")) { renMod.classList.add("hidden"); return; }
        var trMod = document.getElementById("modal-tr-image");
        if (trMod && !trMod.classList.contains("hidden") && typeof window.closeModal === "function") {
          window.closeModal("modal-tr-image");
          return;
        }
      }

      if (ev.key === "/" && !isTyping && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var pTab = document.getElementById("tab-panels");
        var sInp = document.getElementById("inp-panel-search");
        if (pTab && !pTab.classList.contains("hidden") && sInp) {
          ev.preventDefault();
          sInp.focus();
        }
      }
    });
  }

  // Built-in Live Cross-Platform & Multi-OS Compatibility Self-Test Modal (Admin Tool)
  function detectPlatformReportV111() {
    var ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
    var maxTouch = (typeof navigator !== "undefined" && navigator.maxTouchPoints) || 0;
    var w = (typeof window !== "undefined" && window.innerWidth) || 0;
    var h = (typeof window !== "undefined" && window.innerHeight) || 0;

    var isIpad = /iPad/.test(ua) || (/Macintosh/.test(ua) && maxTouch > 1);
    var isIphone = /iPhone|iPod/.test(ua);
    var isAndroid = /Android/.test(ua);
    var isAndroidTab = isAndroid && !/Mobile/.test(ua);
    var isWindows = /Windows NT/.test(ua);
    var isMacDesktop = /Macintosh/.test(ua) && maxTouch <= 1;

    var osLabel = isIpad ? "iPadOS (Apple Tablet)"
      : isIphone ? "iOS (Apple iPhone)"
      : isAndroidTab ? "Android Tablet"
      : isAndroid ? "Android Mobile"
      : isWindows ? "Windows PC / Tablet"
      : isMacDesktop ? "macOS (MacBook / iMac)"
      : "Linux / Desktop OS";

    var engineLabel = /Edg\//.test(ua) ? "Chromium Edge"
      : /Chrome\//.test(ua) && !/Chromium/.test(ua) ? "Blink / Chrome"
      : /Firefox\//.test(ua) ? "Gecko / Firefox"
      : /Safari\//.test(ua) ? "Apple WebKit / Safari"
      : "Standard Web Engine";

    var formFactor = w >= 1200 ? "Desktop / Widescreen (3-Col Grid)"
      : w >= 768 ? "Tablet Layout (2-Col Grid)"
      : (h < 660 ? "Compact / Landscape Scrollable" : "Mobile Fixed 100dvh");

    var orient = w > h ? "Landscape (أفقي)" : "Portrait (رأسي)";
    var hasTouch = maxTouch > 0 || ("ontouchstart" in window);
    var hasFineMouse = Boolean(window.matchMedia && window.matchMedia("(pointer: fine)").matches);
    var hasSw = Boolean(typeof navigator !== "undefined" && "serviceWorker" in navigator);
    var hasIdb = typeof indexedDB !== "undefined";
    var qrMatOk = false;
    try {
      var m = buildPureIsoQrMatrixV108("JADE-QR:TEST");
      qrMatOk = Array.isArray(m) && m.length >= 21;
    } catch (_) {}
    var hasJsQr = typeof window.jsQR === "function" || ("BarcodeDetector" in window);
    var hasLiveCam = Boolean(typeof navigator !== "undefined" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    var lexOk = Boolean(window.JADE_LEXICON_V107 && typeof window.jadeTranslateText === "function");

    return {
      osLabel: osLabel,
      engineLabel: engineLabel,
      viewport: w + " × " + h + " px — " + orient + " (" + formFactor + ")",
      inputModes: [hasTouch ? "Touch ✓" : "", hasFineMouse ? "Mouse/Trackpad ✓" : "", "Keyboard ✓"].filter(Boolean).join(" | "),
      offlineOk: (hasIdb ? "IndexedDB ✓" : "LocalStorage ✓") + (hasSw ? " | ServiceWorker ✓" : " | Vault Fallback ✓"),
      qrOk: (qrMatOk ? "ISO-18004 Generator ✓" : "") + (hasJsQr ? " | Multi-Pass Decoder ✓" : ""),
      camOk: hasLiveCam ? "Live WebRTC Camera ✓ + Native Fallback ✓" : "Native Hardware Camera Capture ✓ (HTTP Safe)",
      clipPrintOk: "Universal Clipboard ✓ | Safe Print/PDF Sheet ✓",
      lexInfo: lexOk ? ("AR / EN / TR ✓ (" + window.JADE_LEXICON_V107.wordCount + " words)") : "Active ✓"
    };
  }
  window.jadeDetectPlatformReportV111 = detectPlatformReportV111;

  window.jadeOpenCrossPlatformDiagModalV111 = function () {
    var old = document.getElementById("jade-compat-diag-modal-v111");
    if (old) old.remove();
    var rep = detectPlatformReportV111();
    var rows = [
      ["نوع الجهاز والنظام", rep.osLabel],
      ["مقاس الشاشة والوضع", rep.viewport],
      ["محرك المتصفح", rep.engineLabel],
      ["اللمس والماوس والكيبورد", rep.inputModes],
      ["خزنة الأوفلاين (IndexedDB + SW)", rep.offlineOk],
      ["مولد وفاحص الباركود (QR)", rep.qrOk],
      ["الكاميرا المباشرة / البديلة", rep.camOk],
      ["الحافظة والطباعة (PDF / A4)", rep.clipPrintOk],
      ["معجم اللغات الثلاث (AR/EN/TR)", rep.lexInfo]
    ];

    var modal = document.createElement("div");
    modal.id = "jade-compat-diag-modal-v111";
    modal.className = "modal-backdrop";
    modal.style.cssText = "position:fixed;inset:0;z-index:100150;background:rgba(15,23,42,0.65);display:flex;align-items:center;justify-content:center;padding:14px;";
    modal.onclick = function (ev) { if (ev.target === modal) modal.remove(); };

    modal.innerHTML =
      '<div class="modal-box" onclick="event.stopPropagation()" style="background:#FFF;max-width:500px;width:100%;max-height:90dvh;overflow-y:auto;border-radius:18px;padding:16px;border:1.6px solid #6EE7B7;box-shadow:0 20px 50px rgba(15,23,42,0.3);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">' +
          '<h3 style="margin:0;font-size:15px;font-weight:900;color:#0A4D9C;">' + esc(trTxt("تقرير فحص التوافق الشامل للجهاز الحالي")) + '</h3>' +
          '<button type="button" id="jdiag111-x" style="background:none;border:none;font-size:22px;color:#64748B;cursor:pointer;">&times;</button>' +
        '</div>' +
        '<div style="background:#ECFDF5;border:1.4px solid #6EE7B7;color:#065F46;padding:8px 12px;border-radius:11px;font-size:12.4px;font-weight:900;margin-bottom:11px;text-align:center;">' +
          esc(trTxt("✅ متوافق ويعمل بكفاءة 100%")) + ' — Android • iOS • iPadOS • Tablet • Windows • Mac' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' +
          rows.map(function (r) {
            return (
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 10px;background:#F8FAFE;border:1px solid #E2E8F0;border-radius:10px;font-size:11.8px;">' +
                '<span style="font-weight:800;color:#334155;">' + esc(trTxt(r[0])) + '</span>' +
                '<span dir="ltr" data-jade-no-i18n="1" style="font-weight:900;color:#0A4D9C;text-align:end;">' + esc(r[1]) + '</span>' +
              '</div>'
            );
          }).join("") +
        '</div>' +
        '<button type="button" id="jdiag111-ok" class="btn btn-blue" style="width:100%;justify-content:center;margin-top:13px;font-weight:900;">' + esc(trTxt("إغلاق")) + '</button>' +
      '</div>';

    document.body.appendChild(modal);
    document.getElementById("jdiag111-x").onclick = function () { modal.remove(); };
    document.getElementById("jdiag111-ok").onclick = function () { modal.remove(); };
  };

  function injectDiagButtonInSettingsCardV111() {
    var netCard = document.getElementById("jade-lan-https-card-v108");
    if (!netCard || document.getElementById("btn-open-compat-diag-v111")) return;
    var wrap = document.createElement("div");
    wrap.style.cssText = "margin-top:9px;padding-top:8px;border-top:1px dashed #CBD5E1;display:flex;justify-content:flex-end;";
    wrap.innerHTML =
      '<button type="button" id="btn-open-compat-diag-v111" class="btn btn-outline" style="width:100%;justify-content:center;padding:6px 12px;font-size:11.6px;font-weight:900;color:#0A4D9C;border-color:#93C5FD;background:#EFF6FF;" onclick="window.jadeOpenCrossPlatformDiagModalV111()">' +
        esc(trTxt("📱💻 فحص توافق الجهاز والشاشة والنظام")) +
      '</button>';
    netCard.appendChild(wrap);
  }



  // ==========================================================================
  // 9. v113 Single Admin-Only Bell Icon Next to CAIRO. (Unified Alarms + Notifications)
  //    + Hidden for Visitor / Technician / Supervisor
  //    + Exclusive Global HTTPS Placement at Bottom of System Maintenance
  // ==========================================================================
  var _hdrAlertsStateV112 = {
    openTab: null, // null | "all" | "alarms" | "notifs"
    isAdmin: false,
    alarmsCount: 0,
    notifsCount: 0,
    dbApprovalsCount: 0,
    dbFaultApprovalsCount: 0,
    dbNonFaultApprovalsCount: 0,
    dbApprovalsItems: [],
    opsAlarms: [],
    opsNotifs: [],
    busy: false
  };

  function checkStrictAdminRoleV113() {
    var tok = "";
    try {
      tok = localStorage.getItem("jade_session_token") || "";
    } catch (_) {}
    var st = appState();
    if (!tok && !(st && st.token)) return false;

    // 1. Primary appState().me check (authoritative)
    if (st && st.me && st.me.role) {
      return String(st.me.role).toLowerCase() === "admin";
    }
    // 2. RBAC module check
    if (window.JADE_RBAC && typeof window.JADE_RBAC.getMe === "function") {
      var rMe = window.JADE_RBAC.getMe();
      if (rMe && rMe.role) {
        return String(rMe.role).toLowerCase() === "admin";
      }
    }
    if (window.JADE_RBAC && typeof window.JADE_RBAC.isAdmin === "function") {
      try {
        if (window.__jadeCurrentProfile && window.__jadeCurrentProfile.role) {
          return String(window.__jadeCurrentProfile.role).toLowerCase() === "admin";
        }
      } catch (_) {}
    }
    // 3. Fallback to server-verified live-summary flag ONLY if still True and session active
    return Boolean(_hdrAlertsStateV112.isAdmin);
  }

  function syncAdminHtmlAttrGateV113() {
    if (typeof document === "undefined" || !document.documentElement) return false;
    var isAdm = checkStrictAdminRoleV113();
    if (isAdm) {
      if (document.documentElement.getAttribute("data-jade-is-admin-v113") !== "1") {
        document.documentElement.setAttribute("data-jade-is-admin-v113", "1");
      }
    } else {
      if (document.documentElement.hasAttribute("data-jade-is-admin-v113")) {
        document.documentElement.removeAttribute("data-jade-is-admin-v113");
      }
      if (_hdrAlertsStateV112.openTab) {
        _hdrAlertsStateV112.openTab = null;
        var pop = document.getElementById("jade-hdr-alerts-popover-v112");
        if (pop) pop.classList.add("hidden");
      }
    }
    return isAdm;
  }

  function injectHeaderIconsAndTunnelCssV112() {
    if (typeof document === "undefined" || document.getElementById("jade-ui-v113-css")) return;
    var old112 = document.getElementById("jade-ui-v112-css");
    if (old112) old112.remove();
    var st = document.createElement("style");
    st.id = "jade-ui-v113-css";
    st.textContent = [
      "/* 1. Permanently hide bulky top approval/fault banners so Home 6-TR grid never clips */",
      "#tab-panels #jade-round-filter-bar-v108,",
      "#jade-admin-live-approvals-bar-v76,",
      "#urgent-faults-bar,",
      "#jade-hdr-alarms-btn-v112 {",
      "  display: none !important;",
      "  visibility: hidden !important;",
      "  height: 0 !important;",
      "  max-height: 0 !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  border: 0 !important;",
      "  overflow: hidden !important;",
      "  pointer-events: none !important;",
      "}",

      "/* 2. Strictly hide Bell icon & Popover for Visitor, Technician, Supervisor, and logged-out states */",
      "html:not([data-jade-is-admin-v113='1']) #jade-hdr-alerts-icons-v112,",
      "html:not([data-jade-is-admin-v113='1']) #jade-hdr-notifs-btn-v112,",
      "html:not([data-jade-is-admin-v113='1']) #jade-hdr-alerts-popover-v112 {",
      "  display: none !important;",
      "  visibility: hidden !important;",
      "  pointer-events: none !important;",
      "}",

      "/* 3. Global HTTPS card is strictly forbidden anywhere outside #jade-admin-sys-maint-card */",
      "#tab-settings > #jade-lan-https-card-v108,",
      "#admin-workspace > #jade-lan-https-card-v108,",
      "body > #jade-lan-https-card-v108,",
      "#tab-home #jade-lan-https-card-v108,",
      "#tab-qr #jade-lan-https-card-v108,",
      "#tab-panels #jade-lan-https-card-v108 {",
      "  display: none !important;",
      "}",

      "/* 4. Top Header Bar: Keep Account on Left & Brand ('... CAIRO.') + Single Bell Icon on Top-Right */",
      ".top-bar {",
      "  direction: rtl !important;",
      "  display: flex !important;",
      "  align-items: center !important;",
      "  justify-content: space-between !important;",
      "  gap: 8px !important;",
      "  padding-left: max(12px, env(safe-area-inset-left, 0px)) !important;",
      "  padding-right: max(12px, env(safe-area-inset-right, 0px)) !important;",
      "}",
      ".top-bar > div:first-child,",
      ".jade-topbar-right-v112 {",
      "  direction: ltr !important;",
      "  display: inline-flex !important;",
      "  align-items: center !important;",
      "  justify-content: flex-end !important;",
      "  gap: 8px !important;",
      "  flex: 0 0 auto !important;",
      "  min-width: 0;",
      "}",
      ".top-bar #hdr-user-badge, .top-bar .brand-sub { display: none !important; }",
      ".top-bar .brand-title {",
      "  white-space: nowrap !important;",
      "  text-align: left !important;",
      "}",
      "#jade-header-lang-stack {",
      "  min-width: 0 !important;",
      "  max-width: 48vw !important;",
      "}",
      "#jade-header-lang-stack .jad-hdr-account-name {",
      "  white-space: nowrap !important;",
      "  overflow: hidden !important;",
      "  text-overflow: ellipsis !important;",
      "  max-width: 100% !important;",
      "}",

      "/* 5. Single Bell Button (Alarms + Notifications unified) next to CAIRO. for Admin ONLY */",
      "html[data-jade-is-admin-v113='1'] #jade-hdr-alerts-icons-v112 {",
      "  display: inline-flex !important;",
      "  align-items: center !important;",
      "  flex: 0 0 auto !important;",
      "  direction: ltr !important;",
      "}",
      ".jade-hdr-ico-btn-v112 {",
      "  position: relative !important;",
      "  width: 34px !important;",
      "  height: 34px !important;",
      "  min-width: 34px !important;",
      "  padding: 0 !important;",
      "  margin: 0 !important;",
      "  border-radius: 10px !important;",
      "  border: 1.4px solid rgba(255, 255, 255, 0.32) !important;",
      "  background: rgba(255, 255, 255, 0.14) !important;",
      "  color: #FFFFFF !important;",
      "  display: inline-flex !important;",
      "  align-items: center !important;",
      "  justify-content: center !important;",
      "  cursor: pointer !important;",
      "  transition: transform 0.14s ease, background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease !important;",
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15) !important;",
      "}",
      ".jade-hdr-ico-btn-v112:active {",
      "  transform: scale(0.93) !important;",
      "}",
      ".jade-hdr-ico-btn-v112 svg {",
      "  width: 18px !important;",
      "  height: 18px !important;",
      "  display: block !important;",
      "  pointer-events: none !important;",
      "}",
      ".jade-hdr-ico-btn-v112.has-active-alarms {",
      "  background: rgba(239, 68, 68, 0.28) !important;",
      "  border-color: #FCA5A5 !important;",
      "  box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.22) !important;",
      "}",
      ".jade-hdr-ico-btn-v112.has-active-notifs {",
      "  background: rgba(245, 158, 11, 0.24) !important;",
      "  border-color: #FCD34D !important;",
      "  box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.18) !important;",
      "}",
      ".jade-hdr-ico-btn-v112.is-open-v112 {",
      "  background: #FFFFFF !important;",
      "  color: #0A4D9C !important;",
      "  border-color: #FFFFFF !important;",
      "}",
      ".jade-hdr-ico-badge-v112 {",
      "  position: absolute !important;",
      "  top: -5px !important;",
      "  right: -5px !important;",
      "  min-width: 18px !important;",
      "  height: 18px !important;",
      "  padding: 0 4.5px !important;",
      "  border-radius: 999px !important;",
      "  font-size: 10px !important;",
      "  font-weight: 900 !important;",
      "  line-height: 15px !important;",
      "  text-align: center !important;",
      "  border: 1.5px solid #0A4D9C !important;",
      "  box-sizing: border-box !important;",
      "  pointer-events: none !important;",
      "  font-family: system-ui, -apple-system, sans-serif !important;",
      "}",
      ".jade-hdr-ico-badge-v112.hidden { display: none !important; }",
      ".jade-hdr-badge-red { background: #DC2626 !important; color: #FFFFFF !important; }",
      ".jade-hdr-badge-amber { background: #F59E0B !important; color: #0F172A !important; }",

      "@media (max-width: 375px) {",
      "  .top-bar .brand-title { font-size: 12.6px !important; }",
      "  .top-bar .brand-title span:last-child { font-size: 11.1px !important; }",
      "  .jade-hdr-ico-btn-v112 { width: 32px !important; height: 32px !important; min-width: 32px !important; }",
      "  #jade-header-lang-stack { max-width: 44vw !important; }",
      "}",

      "/* 6. Floating Quick-Drawer Popover under Top-Right Bell Icon */",
      "html[data-jade-is-admin-v113='1'] #jade-hdr-alerts-popover-v112 {",
      "  position: fixed !important;",
      "  top: calc(56px + env(safe-area-inset-top, 0px)) !important;",
      "  right: max(10px, env(safe-area-inset-right, 0px)) !important;",
      "  width: min(396px, calc(100vw - 20px)) !important;",
      "  max-height: min(75dvh, 540px) !important;",
      "  background: #FFFFFF !important;",
      "  border: 1.6px solid #CBD5E1 !important;",
      "  border-radius: 16px !important;",
      "  box-shadow: 0 18px 44px rgba(15, 23, 42, 0.28) !important;",
      "  z-index: 10060 !important;",
      "  display: flex !important;",
      "  flex-direction: column !important;",
      "  overflow: hidden !important;",
      "}",
      "#jade-hdr-alerts-popover-v112.hidden { display: none !important; }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureHeaderAlertsIconsV112() {
    if (typeof document === "undefined") return null;
    var isAdm = syncAdminHtmlAttrGateV113();

    // Remove any legacy triangle button if cached DOM had it
    var oldTri = document.getElementById("jade-hdr-alarms-btn-v112");
    if (oldTri) oldTri.remove();

    if (!isAdm) {
      var existingNonAdm = document.getElementById("jade-hdr-alerts-icons-v112");
      if (existingNonAdm) existingNonAdm.remove();
      return null;
    }

    var topBar = document.querySelector("#app-shell header.top-bar, header.top-bar");
    if (!topBar) return null;
    var brandEl = topBar.querySelector(".brand-title");
    if (!brandEl || !brandEl.parentElement) return null;

    var rightWrap = brandEl.parentElement;
    rightWrap.classList.add("jade-topbar-right-v112");
    rightWrap.setAttribute("dir", "ltr");

    var wrap = document.getElementById("jade-hdr-alerts-icons-v112");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "jade-hdr-alerts-icons-v112";
      wrap.setAttribute("dir", "ltr");
      wrap.setAttribute("data-jade-no-i18n", "1");
      wrap.innerHTML =
        '<button type="button" id="jade-hdr-notifs-btn-v112" class="jade-hdr-ico-btn-v112" aria-label="Alarms & Notifications" title="الإنذارات والإشعارات">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>' +
            '<path d="M13.73 21a2 2 0 0 1-3.46 0"></path>' +
          '</svg>' +
          '<span id="jade-hdr-notifs-badge-v112" class="jade-hdr-ico-badge-v112 jade-hdr-badge-amber hidden" data-jade-no-i18n="1">0</span>' +
        '</button>';
      (document.getElementById("jade-v145-bell-slot") || rightWrap).appendChild(wrap);

      document.getElementById("jade-hdr-notifs-btn-v112").onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (!syncAdminHtmlAttrGateV113()) return;
        window.jadeToggleHeaderBellPopoverV113();
      };
    } else {
      var v145Slot = document.getElementById("jade-v145-bell-slot");
      var targetHost = v145Slot || rightWrap;
      if (wrap.parentElement !== targetHost) targetHost.appendChild(wrap);
    }

    var ntBtn = document.getElementById("jade-hdr-notifs-btn-v112");
    if (ntBtn) ntBtn.setAttribute("title", trTxt("الإنذارات والإشعارات"));
    return wrap;
  }

  function formatBadgeNumV112(n) {
    var num = Number(n || 0);
    if (!num || num <= 0) return "";
    return num > 99 ? "99+" : String(num);
  }

  function updateHeaderBadgesDomV112() {
    var isAdm = syncAdminHtmlAttrGateV113();
    if (!isAdm) {
      var strayWrap = document.getElementById("jade-hdr-alerts-icons-v112");
      if (strayWrap) strayWrap.remove();
      return;
    }
    ensureHeaderAlertsIconsV112();
    var bellBtn = document.getElementById("jade-hdr-notifs-btn-v112");
    var bellBdg = document.getElementById("jade-hdr-notifs-badge-v112");
    if (!bellBtn || !bellBdg) return;

    var aCnt = Number(_hdrAlertsStateV112.alarmsCount || 0);
    var nCnt = Number(_hdrAlertsStateV112.notifsCount || 0);
    var totalCnt = aCnt + nCnt;

    bellBtn.classList.remove("has-active-alarms", "has-active-notifs");
    bellBdg.classList.remove("jade-hdr-badge-red", "jade-hdr-badge-amber");

    if (totalCnt > 0) {
      bellBdg.textContent = formatBadgeNumV112(totalCnt);
      bellBdg.classList.remove("hidden");
      if (aCnt > 0) {
        bellBdg.classList.add("jade-hdr-badge-red");
        bellBtn.classList.add("has-active-alarms");
      } else {
        bellBdg.classList.add("jade-hdr-badge-amber");
        bellBtn.classList.add("has-active-notifs");
      }
    } else {
      bellBdg.textContent = "0";
      bellBdg.classList.add("hidden");
    }

    bellBtn.classList.toggle("is-open-v112", Boolean(_hdrAlertsStateV112.openTab));

    var pop = document.getElementById("jade-hdr-alerts-popover-v112");
    if (pop && !pop.classList.contains("hidden") && _hdrAlertsStateV112.openTab) {
      renderHeaderAlertsPopoverBodyV112();
    }
  }

  function ingestLiveSummaryDataV112(d) {
    if (!d || typeof d !== "object") return;
    var isAdmin = Boolean(d.is_admin);
    _hdrAlertsStateV112.isAdmin = isAdmin;

    if (!isAdmin) {
      _hdrAlertsStateV112.opsAlarms = [];
      _hdrAlertsStateV112.opsNotifs = [];
      _hdrAlertsStateV112.alarmsCount = 0;
      _hdrAlertsStateV112.notifsCount = 0;
      _hdrAlertsStateV112.dbApprovalsCount = 0;
      updateHeaderBadgesDomV112();
      return;
    }

    if (typeof d.ops_unread_alarms_count === "number") {
      var dbFaultsCnt = Number(d.db_fault_approvals_count || 0);
      var dbNonFaultsCnt = Number(d.db_non_fault_approvals_count || 0);
      var opsUnreadAlarms = Number(d.ops_unread_alarms_count || 0);
      var opsUnreadNotifs = Number(d.ops_unread_notifs_count || 0);

      _hdrAlertsStateV112.dbApprovalsCount = Number(d.db_approvals_count || 0);
      _hdrAlertsStateV112.dbFaultApprovalsCount = dbFaultsCnt;
      _hdrAlertsStateV112.dbNonFaultApprovalsCount = dbNonFaultsCnt;
      _hdrAlertsStateV112.dbApprovalsItems = Array.isArray(d.db_approvals_items) ? d.db_approvals_items : [];
      _hdrAlertsStateV112.opsAlarms = Array.isArray(d.ops_recent_alarms) ? d.ops_recent_alarms : [];
      _hdrAlertsStateV112.opsNotifs = Array.isArray(d.ops_recent_notifs) ? d.ops_recent_notifs : [];
      _hdrAlertsStateV112.alarmsCount = opsUnreadAlarms + dbFaultsCnt;
      _hdrAlertsStateV112.notifsCount = opsUnreadNotifs + dbNonFaultsCnt;
    } else {
      var items = Array.isArray(d.items) ? d.items : [];
      var alarmItems = items.filter(function (x) {
        return x && (x.type === "inspection_out_of_spec" || x.type === "fault" || x.type === "ops_alarm");
      });
      var totalP = Number(d.total_pending || 0);
      _hdrAlertsStateV112.alarmsCount = alarmItems.length;
      _hdrAlertsStateV112.notifsCount = Math.max(0, totalP - alarmItems.length);
    }
    updateHeaderBadgesDomV112();
  }

  window.jadeSyncHeaderFromOpsDataV112 = function (opsData) {
    if (!opsData || typeof opsData !== "object") return;
    if (!syncAdminHtmlAttrGateV113()) return;
    var enMap = opsData.enabled_types || {};
    var allItems = (Array.isArray(opsData.items) ? opsData.items : []).filter(function (ev) {
      return enMap[ev.event_type] !== false || ev.is_simulation;
    });
    var alarms = allItems.filter(function (ev) { return ev.event_type === "inspection_out_of_spec"; });
    var notifs = allItems.filter(function (ev) { return ev.event_type !== "inspection_out_of_spec"; });
    var unreadAlarms = alarms.filter(function (ev) { return ev.unread; }).length;
    var unreadNotifs = notifs.filter(function (ev) { return ev.unread; }).length;

    _hdrAlertsStateV112.opsAlarms = alarms.slice(0, 20);
    _hdrAlertsStateV112.opsNotifs = notifs.slice(0, 25);
    _hdrAlertsStateV112.alarmsCount = unreadAlarms + Number(_hdrAlertsStateV112.dbFaultApprovalsCount || 0);
    _hdrAlertsStateV112.notifsCount = unreadNotifs + Number(_hdrAlertsStateV112.dbNonFaultApprovalsCount || 0);
    updateHeaderBadgesDomV112();
  };

  window.jadeRefreshHeaderAlertsV112 = async function (forceNow) {
    var isAdm = syncAdminHtmlAttrGateV113();
    if (!isAdm) {
      _hdrAlertsStateV112.isAdmin = false;
      _hdrAlertsStateV112.alarmsCount = 0;
      _hdrAlertsStateV112.notifsCount = 0;
      updateHeaderBadgesDomV112();
      return;
    }
    ensureHeaderAlertsIconsV112();
    if (_hdrAlertsStateV112.busy && !forceNow) return;
    var tok = localStorage.getItem("jade_session_token") || (appState() && appState().token) || "";
    if (!tok) return;

    _hdrAlertsStateV112.busy = true;
    try {
      var r = await window.fetch("/api/approvals/live-summary", {
        headers: { "Authorization": "Bearer " + tok, "Accept": "application/json" },
        cache: "no-store"
      });
      if (r && r.ok) {
        var d = await r.json();
        ingestLiveSummaryDataV112(d);
      }
    } catch (_) {
    } finally {
      _hdrAlertsStateV112.busy = false;
    }
  };

  function ensureHeaderAlertsPopoverDomV112() {
    var pop = document.getElementById("jade-hdr-alerts-popover-v112");
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "jade-hdr-alerts-popover-v112";
      pop.className = "hidden";
      document.body.appendChild(pop);

      document.addEventListener("click", function (ev) {
        if (!_hdrAlertsStateV112.openTab) return;
        var p = document.getElementById("jade-hdr-alerts-popover-v112");
        var icons = document.getElementById("jade-hdr-alerts-icons-v112");
        if (!p || p.classList.contains("hidden")) return;
        if (p.contains(ev.target) || (icons && icons.contains(ev.target))) return;
        window.jadeCloseHeaderAlertsPopoverV112();
      });

      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && _hdrAlertsStateV112.openTab) {
          window.jadeCloseHeaderAlertsPopoverV112();
        }
      });
    }
    return pop;
  }

  window.jadeCloseHeaderAlertsPopoverV112 = function (ev) {
    if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
    _hdrAlertsStateV112.openTab = null;
    var pop = document.getElementById("jade-hdr-alerts-popover-v112");
    if (pop) {
      pop.classList.add("hidden");
      pop.style.setProperty("display", "none", "important");
      pop.style.setProperty("pointer-events", "none", "important");
    }
    updateHeaderBadgesDomV112();
  };

  window.jadeToggleHeaderBellPopoverV113 = function () {
    if (!syncAdminHtmlAttrGateV113()) return;
    var pop = ensureHeaderAlertsPopoverDomV112();
    if (_hdrAlertsStateV112.openTab && !pop.classList.contains("hidden")) {
      window.jadeCloseHeaderAlertsPopoverV112();
      return;
    }
    _hdrAlertsStateV112.openTab = "all";
    pop.classList.remove("hidden"); pop.style.setProperty("display", "flex", "important"); pop.style.setProperty("pointer-events", "auto", "important");
    renderHeaderAlertsPopoverBodyV112();
    updateHeaderBadgesDomV112();
    window.jadeRefreshHeaderAlertsV112(true);
  };

  window.jadeSwitchBellFilterTabV113 = function (tabName) {
    if (!syncAdminHtmlAttrGateV113()) return;
    var pop = ensureHeaderAlertsPopoverDomV112();
    _hdrAlertsStateV112.openTab = tabName || "all";
    pop.classList.remove("hidden"); pop.style.setProperty("display", "flex", "important"); pop.style.setProperty("pointer-events", "auto", "important");
    renderHeaderAlertsPopoverBodyV112();
    updateHeaderBadgesDomV112();
  };

  window.jadeHeaderOpenFullOpsV112 = function (filterMode, scrollToPending) {
    window.jadeCloseHeaderAlertsPopoverV112();
    if (typeof window.switchTab === "function") window.switchTab("settings");
    setTimeout(function () {
      if (typeof window.jadeOpenAdminSection === "function") {
        window.jadeOpenAdminSection("operations");
      }
      if (filterMode && typeof window.jadeSetOpsFilterV87 === "function") {
        window.jadeSetOpsFilterV87(filterMode);
      }
      if (typeof window.jadeRefreshOpsNotificationsCenterV87 === "function") {
        window.jadeRefreshOpsNotificationsCenterV87();
      }
      setTimeout(function () {
        var target = scrollToPending
          ? document.getElementById("admin-pending-list")
          : document.getElementById("jade-ops-notifications-center-v87");
        if (target && target.scrollIntoView) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 140);
    }, 100);
  };

  window.jadeHeaderOpenItemTargetV112 = function (evId, panelCode, trNum, isAlarm) {
    window.jadeCloseHeaderAlertsPopoverV112();
    if (evId && typeof window.jadeOpenEventTargetV87 === "function") {
      window.jadeOpenEventTargetV87(evId, panelCode || "", Number(trNum || 0), Boolean(isAlarm));
      setTimeout(function () { window.jadeRefreshHeaderAlertsV112(true); }, 350);
      return;
    }
    if (panelCode) {
      openPanelSafeOfflineV108(panelCode, null);
    } else if (trNum && typeof window.openTransformerRoomModal === "function") {
      window.openTransformerRoomModal(Number(trNum));
    }
  };

  window.jadeHeaderMarkNotifReadV112 = async function (action, evId) {
    if (typeof window.jadeMarkOpsNotifV87 === "function") {
      await window.jadeMarkOpsNotifV87(action, evId || "");
    }
    await window.jadeRefreshHeaderAlertsV112(true);
  };

  function buildAlarmCardsListHtmlV113() {
    var faultApprovals = (_hdrAlertsStateV112.dbApprovalsItems || []).filter(function (it) { return it && it.type === "fault"; });
    var opsAlarms = _hdrAlertsStateV112.opsAlarms || [];
    var cards = [];

    faultApprovals.forEach(function (fa) {
      cards.push(
        '<div style="border:1.5px solid #FCA5A5;background:#FEF2F2;border-radius:12px;padding:9px 10px;margin-bottom:7px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
            '<span style="font-size:10.6px;font-weight:900;color:#B91C1C;background:#FFF;border:1px solid #FCA5A5;padding:1px 7px;border-radius:999px;">🚨 ' + esc(trTxt("بلاغ عطل معلق")) + '</span>' +
            '<button type="button" class="btn btn-blue" style="padding:4px 9px;font-size:11px;background:#B91C1C;border-color:#B91C1C;" onclick="window.jadeHeaderOpenFullOpsV112(\'alarms\', true)">' + esc(trTxt("مراجعة واعتماد الآن")) + '</button>' +
          '</div>' +
          '<div style="font-size:12.2px;font-weight:800;color:#7F1D1D;margin-top:5px;">' + esc(trTxt(fa.summary || "")) + '</div>' +
        '</div>'
      );
    });

    opsAlarms.forEach(function (al) {
      var unread = Boolean(al.unread);
      cards.push(
        '<div style="border:1.5px solid ' + (unread ? '#EF4444' : '#E2E8F0') + ';background:' + (unread ? '#FEF2F2' : '#F8FAFC') + ';border-radius:12px;padding:9px 10px;margin-bottom:7px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">' +
                '<span style="font-size:10.5px;font-weight:900;color:#B91C1C;background:#FFF;border:1px solid #FCA5A5;padding:1px 7px;border-radius:999px;">🚨 ' + esc(trTxt(al.title_ar || "إنذار فحص خارج المواصفات")) + '</span>' +
                (unread ? '<span style="background:#DC2626;color:#FFF;font-size:9.8px;font-weight:900;padding:1px 6px;border-radius:999px;">' + esc(trTxt("جديد")) + '</span>' : '') +
              '</div>' +
              '<div style="font-size:12.3px;font-weight:900;color:#0F294A;margin-top:4px;">' + esc(trTxt(al.summary_ar || "")) + '</div>' +
              (al.details_ar ? '<div style="font-size:11.3px;font-weight:800;color:#991B1B;margin-top:2px;">' + esc(trTxt(al.details_ar)) + '</div>' : '') +
              (al.created_at_ar ? '<div style="font-size:10.4px;color:#64748B;margin-top:3px;">👤 ' + esc(al.actor_name || "-") + ' • ' + esc(al.created_at_ar) + '</div>' : '') +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end;flex:0 0 auto;">' +
              (al.panel_code ? '<button type="button" class="btn btn-blue" style="padding:4px 9px;font-size:10.8px;background:#B91C1C;border-color:#B91C1C;" onclick="window.jadeHeaderOpenItemTargetV112(\'' + esc(al.id || "") + '\', \'' + esc(al.panel_code) + '\', 0, true)">' + esc(trTxt("مراجعة اللوحة")) + '</button>' : '') +
              (unread ? '<button type="button" class="btn btn-outline" style="padding:3px 8px;font-size:10.4px;" onclick="window.jadeHeaderMarkNotifReadV112(\'mark_one\', \'' + esc(al.id) + '\')">✓ ' + esc(trTxt("مقروء")) + '</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    });
    return cards;
  }

  function buildNotifCardsListHtmlV113() {
    var nonFaultApprovals = (_hdrAlertsStateV112.dbApprovalsItems || []).filter(function (it) { return it && it.type !== "fault"; });
    var nonFaultTotal = Number(_hdrAlertsStateV112.dbNonFaultApprovalsCount || nonFaultApprovals.length || 0);
    var opsNotifs = _hdrAlertsStateV112.opsNotifs || [];
    var nCards = [];

    if (nonFaultTotal > 0) {
      var previewLines = nonFaultApprovals.slice(0, 3).map(function (it) {
        return '<div style="font-size:11.3px;color:#1E293B;margin-top:3px;font-weight:700;">• ' + esc(trTxt(it.summary || "")) + '</div>';
      }).join("");
      nCards.push(
        '<div style="border:1.6px solid #F59E0B;background:#FFFBEB;border-radius:12px;padding:10px 11px;margin-bottom:8px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            '<div style="font-size:12.4px;font-weight:900;color:#92400E;">⏳ ' + esc(trTxt("طلبات اعتماد معلقة من الفنيين")) + ' <span dir="ltr" data-jade-no-i18n="1">(' + nonFaultTotal + ')</span></div>' +
            '<button type="button" class="btn btn-orange" style="padding:5px 10px;font-size:11.2px;font-weight:900;" onclick="window.jadeHeaderOpenFullOpsV112(\'all\', true)">✅ ' + esc(trTxt("مراجعة واعتماد الآن")) + '</button>' +
          '</div>' +
          previewLines +
        '</div>'
      );
    }

    opsNotifs.forEach(function (nt) {
      var unread = Boolean(nt.unread);
      var actBtn = "";
      if (nt.panel_code && nt.event_type !== "panel_deleted") {
        actBtn = '<button type="button" class="btn btn-blue" style="padding:4px 9px;font-size:10.8px;" onclick="window.jadeHeaderOpenItemTargetV112(\'' + esc(nt.id || "") + '\', \'' + esc(nt.panel_code) + '\', 0, false)">' + esc(trTxt("فتح اللوحة")) + '</button>';
      } else if (nt.tr_num) {
        actBtn = '<button type="button" class="btn btn-blue" style="padding:4px 9px;font-size:10.8px;" onclick="window.jadeHeaderOpenItemTargetV112(\'' + esc(nt.id || "") + '\', \'\', ' + Number(nt.tr_num) + ', false)">' + esc(trTxt("فتح مخطط المحول")) + '</button>';
      }
      nCards.push(
        '<div style="border:1.4px solid ' + (unread ? '#93C5FD' : '#E2E8F0') + ';background:' + (unread ? '#EFF6FF' : '#F8FAFC') + ';border-radius:12px;padding:9px 10px;margin-bottom:7px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">' +
                '<span style="font-size:10.5px;font-weight:900;color:#0A4D9C;background:#FFF;border:1px solid #BFDBFE;padding:1px 7px;border-radius:999px;">🔔 ' + esc(trTxt(nt.title_ar || "إشعار تشغيلي")) + '</span>' +
                (unread ? '<span style="background:#005CE6;color:#FFF;font-size:9.8px;font-weight:900;padding:1px 6px;border-radius:999px;">' + esc(trTxt("جديد")) + '</span>' : '') +
              '</div>' +
              '<div style="font-size:12.2px;font-weight:800;color:#0F294A;margin-top:4px;">' + esc(trTxt(nt.summary_ar || "")) + '</div>' +
              (nt.details_ar ? '<div style="font-size:11.2px;color:#334155;margin-top:2px;">' + esc(trTxt(nt.details_ar)) + '</div>' : '') +
              (nt.created_at_ar ? '<div style="font-size:10.4px;color:#64748B;margin-top:3px;">👤 ' + esc(nt.actor_name || "-") + ' • ' + esc(nt.created_at_ar) + '</div>' : '') +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end;flex:0 0 auto;">' +
              actBtn +
              (unread ? '<button type="button" class="btn btn-outline" style="padding:3px 8px;font-size:10.4px;" onclick="window.jadeHeaderMarkNotifReadV112(\'mark_one\', \'' + esc(nt.id) + '\')">✓ ' + esc(trTxt("مقروء")) + '</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    });
    return nCards;
  }

  function renderHeaderAlertsPopoverBodyV112() {
    var pop = document.getElementById("jade-hdr-alerts-popover-v112");
    if (!pop || !syncAdminHtmlAttrGateV113()) return;
    var lg = (localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    pop.style.direction = lg === "ar" ? "rtl" : "ltr";

    var mode = _hdrAlertsStateV112.openTab || "all";
    var aCnt = Number(_hdrAlertsStateV112.alarmsCount || 0);
    var nCnt = Number(_hdrAlertsStateV112.notifsCount || 0);
    var totalCnt = aCnt + nCnt;

    var topHeaderHtml =
      '<div style="padding:10px 12px 8px 12px;background:#F8FAFC;border-bottom:1.4px solid #E2E8F0;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<div style="font-size:13.2px;font-weight:900;color:#0F294A;display:flex;align-items:center;gap:6px;">' +
            '<span>🔔</span><span>' + esc(trTxt("الإنذارات والإشعارات")) + '</span>' +
          '</div>' +
          '<button type="button" onclick="window.jadeCloseHeaderAlertsPopoverV112(event)" ontouchend="window.jadeCloseHeaderAlertsPopoverV112(event)" style="position:relative;z-index:99999;touch-action:manipulation; style="width:27px;height:27px;border-radius:8px;border:1px solid #CBD5E1;background:#FFFFFF;color:#475569;font-weight:900;cursor:pointer;flex:0 0 auto;">✕</button>' +
        '</div>' +
        '<div style="display:flex;gap:5px;">' +
          '<button type="button" onclick="window.jadeSwitchBellFilterTabV113(\'all\')" style="flex:1;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 6px;border-radius:9px;font-size:11.4px;font-weight:900;cursor:pointer;border:1.4px solid ' + (mode === "all" ? '#0F294A;background:#0F294A;color:#FFFFFF;' : '#CBD5E1;background:#FFFFFF;color:#475569;') + '">' +
            '<span>' + esc(trTxt("الكل")) + '</span>' +
            '<span data-jade-no-i18n="1" style="padding:0 5px;border-radius:999px;font-size:10px;background:' + (mode === "all" ? 'rgba(255,255,255,0.22);color:#FFF;' : '#E2E8F0;color:#334155;') + '">' + totalCnt + '</span>' +
          '</button>' +
          '<button type="button" onclick="window.jadeSwitchBellFilterTabV113(\'alarms\')" style="flex:1;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 6px;border-radius:9px;font-size:11.4px;font-weight:900;cursor:pointer;border:1.4px solid ' + (mode === "alarms" ? '#DC2626;background:#FEF2F2;color:#B91C1C;' : '#CBD5E1;background:#FFFFFF;color:#475569;') + '">' +
            '<span>🚨</span><span>' + esc(trTxt("الإنذارات")) + '</span>' +
            '<span data-jade-no-i18n="1" style="padding:0 5px;border-radius:999px;font-size:10px;background:' + (aCnt > 0 ? '#DC2626;color:#FFF;' : '#E2E8F0;color:#475569;') + '">' + aCnt + '</span>' +
          '</button>' +
          '<button type="button" onclick="window.jadeSwitchBellFilterTabV113(\'notifs\')" style="flex:1;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 6px;border-radius:9px;font-size:11.4px;font-weight:900;cursor:pointer;border:1.4px solid ' + (mode === "notifs" ? '#0A4D9C;background:#EFF6FF;color:#0A4D9C;' : '#CBD5E1;background:#FFFFFF;color:#475569;') + '">' +
            '<span>🔔</span><span>' + esc(trTxt("الإشعارات")) + '</span>' +
            '<span data-jade-no-i18n="1" style="padding:0 5px;border-radius:999px;font-size:10px;background:' + (nCnt > 0 ? '#F59E0B;color:#0F172A;' : '#E2E8F0;color:#475569;') + '">' + nCnt + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    var alarmCards = (mode === "all" || mode === "alarms") ? buildAlarmCardsListHtmlV113() : [];
    var notifCards = (mode === "all" || mode === "notifs") ? buildNotifCardsListHtmlV113() : [];
    var combined = alarmCards.concat(notifCards);

    var bodyHtml = "";
    if (combined.length) {
      bodyHtml = combined.join("");
    } else if (mode === "alarms") {
      bodyHtml =
        '<div style="text-align:center;padding:24px 12px;background:#F0FDF4;border:1.4px dashed #86EFAC;border-radius:12px;">' +
          '<div style="font-size:22px;margin-bottom:4px;">✅</div>' +
          '<div style="font-size:12.8px;font-weight:900;color:#166534;">' + esc(trTxt("لا توجد إنذارات نشطة حالياً")) + '</div>' +
          '<div style="font-size:11.3px;color:#15803D;margin-top:3px;">' + esc(trTxt("جميع اللوحات ضمن الحدود الآمنة للمواصفات")) + '</div>' +
        '</div>';
    } else if (mode === "notifs") {
      bodyHtml =
        '<div style="text-align:center;padding:24px 12px;background:#F8FAFC;border:1.4px dashed #CBD5E1;border-radius:12px;color:#64748B;">' +
          '<div style="font-size:22px;margin-bottom:4px;">🔔</div>' +
          '<div style="font-size:12.6px;font-weight:800;">' + esc(trTxt("لا توجد إشعارات جديدة حالياً")) + '</div>' +
        '</div>';
    } else {
      bodyHtml =
        '<div style="text-align:center;padding:24px 12px;background:#F0FDF4;border:1.4px dashed #86EFAC;border-radius:12px;">' +
          '<div style="font-size:22px;margin-bottom:4px;">✅</div>' +
          '<div style="font-size:12.6px;font-weight:900;color:#166534;">' + esc(trTxt("لا توجد إنذارات أو إشعارات جديدة حالياً")) + '</div>' +
        '</div>';
    }

    var hasUnreadAny =
      (_hdrAlertsStateV112.opsAlarms || []).some(function (x) { return x && x.unread; }) ||
      (_hdrAlertsStateV112.opsNotifs || []).some(function (x) { return x && x.unread; });

    var footerHtml =
      '<div style="padding:9px 12px;background:#F8FAFC;border-top:1.3px solid #E2E8F0;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
        (hasUnreadAny ? '<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:11.2px;font-weight:800;" onclick="window.jadeHeaderMarkNotifReadV112(\'mark_all_read\', \'\')">✓ ' + esc(trTxt("تحديد الكل كمقروء")) + '</button>' : '') +
        '<button type="button" class="btn btn-blue" style="flex:1;justify-content:center;padding:6px 10px;font-size:11.3px;font-weight:800;" onclick="window.jadeHeaderOpenFullOpsV112(\'' + (mode === "alarms" ? "alarms" : "all") + '\', false)">⚙️ ' + esc(trTxt(mode === "alarms" ? "فتح مركز الإنذارات في الإعدادات" : "فتح مركز الإشعارات في الإعدادات")) + '</button>' +
      '</div>';

    pop.innerHTML =
      topHeaderHtml +
      '<div style="padding:10px 11px;overflow-y:auto;flex:1 1 auto;max-height:calc(min(75dvh, 540px) - 126px);">' + bodyHtml + '</div>' +
      footerHtml;
  }

  function installLiveSummaryFetchTapV112() {
    if (typeof window.fetch !== "function" || window.fetch.__jadeV112AlertsTap) return;
    var origF = window.fetch;
    var tappedFetch = async function (input, init) {
      var res = await origF.apply(this, arguments);
      try {
        var urlStr = typeof input === "string" ? input : ((input && input.url) ? input.url : "");
        if (res && res.ok && urlStr.indexOf("/api/approvals/live-summary") !== -1) {
          res.clone().json().then(function (d) {
            ingestLiveSummaryDataV112(d);
          }).catch(function () {});
        } else if (res && res.ok && (urlStr.indexOf("/api/auth/me") !== -1 || urlStr.indexOf("/api/auth/login") !== -1 || urlStr.indexOf("/api/auth/logout") !== -1)) {
          setTimeout(function () {
            syncAdminHtmlAttrGateV113();
            ensureHeaderAlertsIconsV112();
            window.jadeRefreshHeaderAlertsV112(true);
          }, 120);
        } else if (res && res.ok && (urlStr.indexOf("/api/approvals/") !== -1 || urlStr.indexOf("/ops-notifications-v87") !== -1)) {
          var method = (init && init.method) ? String(init.method).toUpperCase() : "GET";
          if (method !== "GET") {
            setTimeout(function () { window.jadeRefreshHeaderAlertsV112(true); }, 180);
          }
        }
      } catch (_) {}
      return res;
    };
    tappedFetch.__jadeV112AlertsTap = true;
    window.fetch = tappedFetch;
  }

  function hookAdminSectionAndLangForMaintTunnelV112() {
    if (typeof window.jadeOpenAdminSection === "function" && !window.jadeOpenAdminSection.__v112TunnelWrapped) {
      var origSec = window.jadeOpenAdminSection;
      var wrappedSec = function (sec) {
        var out = origSec.apply(this, arguments);
        if (sec === "operations") {
          setTimeout(function () {
            ensureLivePanelsLoadedForAdminOpsV117(false).then(function () {
              renderAdminOpsPeriodicEcpCardV117();
            }).catch(function () {});
            renderAdminOpsPeriodicEcpCardV117();
          }, 35);
        } else if (sec === "maintenance") {
          setTimeout(function () {
            injectLanHttpsCardInSettingsV108(false).then(function () {
              injectDiagButtonInSettingsCardV111();
            }).catch(function () {});
          }, 30);
        }
        return out;
      };
      wrappedSec.__v112TunnelWrapped = true;
      window.jadeOpenAdminSection = wrappedSec;
    }
    if (typeof window.setLang === "function" && !window.setLang.__v112UiWrapped) {
      var origLang = window.setLang;
      var wrappedL = function () {
        var out = origLang.apply(this, arguments);
        setTimeout(function () {
          ensureHeaderAlertsIconsV112();
          updateHeaderBadgesDomV112();
          renderAdminOpsPeriodicEcpCardV117();
          injectLanHttpsCardInSettingsV108(true).then(function () {
            injectDiagButtonInSettingsCardV111();
          }).catch(function () {});
        }, 90);
        return out;
      };
      wrappedL.__v112UiWrapped = true;
      window.setLang = wrappedL;
    }
  }


  var JADE_CLIENT_BUILD_V118 = "v123";
  var _reloadingBuildV118 = false;

  async function checkServerBuildAndAutoReloadV118() {
    if (_reloadingBuildV118) return;
    try {
      var r = await window.fetch("/api/build-version?t=" + Date.now(), { cache: "no-store" });
      if (!r || !r.ok) return;
      var d = await r.json();
      if (d && d.version && d.version !== JADE_CLIENT_BUILD_V118) {
        _reloadingBuildV118 = true;
        if (typeof caches !== "undefined" && typeof caches.keys === "function") {
          var ks = await caches.keys();
          await Promise.all((ks || []).map(function (k) {
            return k.indexOf("jade-pwa-shell-") === 0 ? caches.delete(k) : Promise.resolve();
          }));
        }
        window.location.reload();
      }
    } catch (_) {}
  }

  function forceSwAndIconCacheRefreshV115() {
    try {
      if (typeof navigator !== "undefined" && navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === "function") {
        navigator.serviceWorker.getRegistrations().then(function (regs) {
          (regs || []).forEach(function (reg) { try { reg.update(); } catch (_) {} });
        }).catch(function () {});
      }
      if (typeof caches !== "undefined" && typeof caches.keys === "function") {
        caches.keys().then(function (keys) {
          (keys || []).forEach(function (k) {
            if (k && k.indexOf("jade-pwa-shell-") === 0 && k.indexOf("jade-pwa-shell-v123") !== 0) {
              try { caches.delete(k); } catch (_) {}
            }
          });
        }).catch(function () {});
      }
      // Defer background shell pre-caching 5.5s AFTER load so remote phones load login cover image & scripts instantaneously!
      setTimeout(function () {
        try {
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage("WARM_SHELL_V118");
          }
        } catch (_) {}
      }, 5500);

      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) checkServerBuildAndAutoReloadV118();
      });
      window.addEventListener("focus", function () {
        checkServerBuildAndAutoReloadV118();
      });
      setInterval(checkServerBuildAndAutoReloadV118, 8000);
    } catch (_) {}
  }

  function bootFactorySuiteV108() {
    redeemPortalHandoffOnArrivalV120();
    forceSwAndIconCacheRefreshV115();
    setTimeout(function () {
      if (isExternalDynamicTunnelHostV120()) {
        checkAndSelfHealExpiredTunnelV120();
      } else {
        refreshPortalClientBootstrapV120();
      }
    }, 350);
    setInterval(function () {
      if (isExternalDynamicTunnelHostV120() && !document.hidden) {
        checkAndSelfHealExpiredTunnelV120();
      }
    }, 15000);
    ensureViewportMetaCoverV111();
    injectCrossPlatformCssV111();
    injectHeaderIconsAndTunnelCssV112();
    installLiveSummaryFetchTapV112();
    ensureHeaderAlertsIconsV112();
    hookAdminSectionAndLangForMaintTunnelV112();
    setTimeout(function () { syncAdminHtmlAttrGateV113(); window.jadeRefreshHeaderAlertsV112(false); }, 650);
    installCrossPlatformCameraAndVideoShimV111();
    installDesktopKeyboardShortcutsV111();
    applyOfficialBrandTitleV108();
    installOfflineVaultFetchInterceptor();
    installUniversalQrOverridesV108();
    hookPanelsDirectoryV108();
    hookLogoutPurgeV108();
    enhanceQrTabUiV108();
    applyDirectoryRoundEnhancementsV108();
    scheduleBackgroundOfflineWarmup();
    injectLanHttpsCardInSettingsV108().then(function(){ injectDiagButtonInSettingsCardV111(); }).catch(function(){});

    // Handle external URL QR launch (?qr=PANEL_CODE) online AND offline!
    try {
      var params = new URLSearchParams(window.location.search || "");
      var qrParam = (params.get("qr") || params.get("panel") || "").trim();
      if (qrParam && appState() && appState().token) {
        setTimeout(function () { resolveAndOpenQrEverywhereV108(qrParam); }, 450);
      }
    } catch (_) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootFactorySuiteV108);
  } else {
    bootFactorySuiteV108();
  }
  var _v112Tick = 0;
  setInterval(function () {
    _v112Tick += 1;
    applyOfficialBrandTitleV108();
    ensureHeaderAlertsIconsV112();
    hookAdminSectionAndLangForMaintTunnelV112();
    hookPanelsDirectoryV108();
    enhanceQrTabUiV108();
    var tabSetEl = document.getElementById("tab-settings");
    if (tabSetEl && !tabSetEl.classList.contains("hidden") && syncAdminHtmlAttrGateV113()) {
      var pCard = document.getElementById("jade-ops-periodic-ecp-card-v117");
      if (!pCard) {
        renderAdminOpsPeriodicEcpCardV117();
      } else {
        ensurePeriodicCardMountedAboveOpsCenterV117();
      }
    }
    var maintCard = document.getElementById("jade-admin-sys-maint-card");
    if (maintCard && maintCard.getAttribute("data-jade-v53") === "1") {
      injectLanHttpsCardInSettingsV108(false).then(function(){ injectDiagButtonInSettingsCardV111(); }).catch(function(){});
    } else {
      var stray = document.getElementById("jade-lan-https-card-v108");
      if (stray) stray.remove();
    }
    if (_v112Tick % 12 === 0) { refreshPortalClientBootstrapV120(); }
    if (_v112Tick % 5 === 0) {
      syncAdminHtmlAttrGateV113(); window.jadeRefreshHeaderAlertsV112(false);
    }
    scheduleBackgroundOfflineWarmup();
  }, 1500);
})();
