/* ============================================================================
 * JADE_CAIRO_PANELS v129 — True Local-First Database & Media Replica Engine
 * - Stores 100% of RBAC-authorized factory data locally in IndexedDB:
 *   All panels, specs, breakers, feeding links, transformer networks,
 *   interactive transformer SLD path diagrams, inspections, faults, maintenance,
 *   official QR PNG cards, AND all panel/breaker/transformer photo Blobs!
 * - Serves all GET /api/... and /uploads/... locally in <2ms when offline or
 *   when Termux server is turned OFF — zero dependency on server except sync!
 * - Applies offline edits, inspections, diagram drawings, and camera photos
 *   immediately to the local replica so closing & reopening offline keeps all edits.
 * - Hydrates all <img> tags (panel photos, breaker thumbs &thumb=1, QR cards)
 *   from local IndexedDB Blobs / QR PNGs without any MutationObserver.
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__JADE_LOCAL_ENGINE_V129__) return;
  window.__JADE_LOCAL_ENGINE_V129__ = true;

  const LS_TOKEN = "jade_session_token";
  const LS_PANELS = "jade_cached_panels";
  const LS_ME = "jade_cached_me_v128";
  const LS_TRS = "jade_cached_tr_v128";
  const LS_REPLICA_SIG = "jade_replica_sig_v129";
  const API_CACHE_NAME = "jade-pwa-api-v123";

  const DB_NAME = "jade_local_replica_v129";
  const DB_VER = 1;
  const ST_ROUTES = "routes";   // key: canonical path -> JSON object
  const ST_PANELS = "panels";   // key: panel_code -> full panel object
  const ST_QR = "qrs";          // key: panel_code -> data:image/png;base64,...
  const ST_BLOBS = "blobs";     // key: canonical media path -> Blob

  const rawBrowserFetch = window.fetch.bind(window);
  let _dbPromise = null;
  let _memRoutes = {};
  let _memPanels = {};
  let _memQrs = {};
  let _blobObjUrls = {};
  let _replicaSyncBusy = false;
  let _fastLocalOriginV153 = null;
  let _fastLocalCheckedAtV153 = 0;
  async function _detectFastSyncBaseV153() {
    if (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") return "";
    const now = Date.now();
    if (_fastLocalOriginV153 !== null && now - _fastLocalCheckedAtV153 < 60000) return _fastLocalOriginV153;
    _fastLocalCheckedAtV153 = now;
    try {
      const c = new AbortController();
      const t = setTimeout(() => c.abort(), 450);
      const r = await rawBrowserFetch("http://127.0.0.1:5000/api/sync/replica-sig-v153", { method: "GET", cache: "no-store", signal: c.signal });
      clearTimeout(t);
      if (r && r.ok) {
        _fastLocalOriginV153 = "http://127.0.0.1:5000";
        return _fastLocalOriginV153;
      }
    } catch (_) {}
    _fastLocalOriginV153 = "";
    return "";
  }

      window.__JADE_REPLICA_SYNC_BUSY__ = false;

  // --- 1. Canonical URL normalization (strips token, t, _t, thumb) ---
  function normalizeRouteKey(rawUrl) {
    try {
      const u = new URL(rawUrl, window.location.origin);
      const sp = new URLSearchParams(u.search);
      sp.delete("token");
      sp.delete("t");
      sp.delete("_t");
      const qs = sp.toString();
      return u.pathname + (qs ? "?" + qs : "");
    } catch (_) {
      return String(rawUrl || "").split("#")[0];
    }
  }

  function normalizeMediaKey(rawUrl) {
    try {
      const u = new URL(rawUrl, window.location.origin);
      if (u.pathname.startsWith("/api/media/") || u.pathname.startsWith("/uploads/") || u.pathname.endsWith("/image") || u.pathname.startsWith("/api/auth/avatar/")) {
        return u.pathname;
      }
      const sp = new URLSearchParams(u.search);
      sp.delete("token");
      sp.delete("t");
      sp.delete("_t");
      sp.delete("thumb");
      sp.delete("dl");
      const qs = sp.toString();
      return u.pathname + (qs ? "?" + qs : "");
    } catch (_) {
      return String(rawUrl || "").split("?")[0];
    }
  }

  function extractPanelCodeFromQrUrl(rawUrl) {
    try {
      const u = new URL(rawUrl, window.location.origin);
      if (u.pathname.endsWith("/qr.png") && u.pathname.startsWith("/api/panels/")) {
        const mid = u.pathname.slice("/api/panels/".length, -"/qr.png".length);
        return decodeURIComponent(mid);
      }
      if (u.pathname === "/api/v124/panel-qr.png" || u.pathname === "/api/qr-preview.png") {
        const c = u.searchParams.get("code");
        return c ? c.trim() : "";
      }
    } catch (_) {}
    return "";
  }

  // --- 2. IndexedDB Connection & Fast Memory Warmup ---
  function openReplicaDB() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(ST_ROUTES)) db.createObjectStore(ST_ROUTES);
          if (!db.objectStoreNames.contains(ST_PANELS)) db.createObjectStore(ST_PANELS);
          if (!db.objectStoreNames.contains(ST_QR)) db.createObjectStore(ST_QR);
          if (!db.objectStoreNames.contains(ST_BLOBS)) db.createObjectStore(ST_BLOBS);
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return _dbPromise;
  }

  
  async function idbPutBulkV154(storeName, entries) {
    if (!entries || !entries.length) return true;
    const db = await openReplicaDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, "readwrite");
        const st = tx.objectStore(storeName);
        for (let i = 0; i < entries.length; i++) {
          st.put(entries[i][1], entries[i][0]);
        }
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function idbGetExistingKeysSetV154(storeName) {
    const db = await openReplicaDB();
    const set = new Set();
    if (!db) return set;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, "readonly");
        const st = tx.objectStore(storeName);
        if (typeof st.getAllKeys === "function") {
          const r = st.getAllKeys();
          r.onsuccess = () => {
            const arr = r.result || [];
            for (let i = 0; i < arr.length; i++) set.add(arr[i]);
            resolve(set);
          };
          r.onerror = () => resolve(set);
        } else {
          resolve(set);
        }
      } catch (_) {
        resolve(set);
      }
    });
  }

  function b64ToBlobV154(b64, contentType) {
    try {
      const bin = atob(b64);
      const len = bin.length;
      const arr = new Uint8Array(len);
      for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: contentType || "image/webp" });
    } catch (_) {
      return null;
    }
  }

  async function idbPut(storeName, key, val) {
    const db = await openReplicaDB();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function idbGet(storeName, key) {
    const db = await openReplicaDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, "readonly");
        const r = tx.objectStore(storeName).get(key);
        r.onsuccess = () => resolve(r.result !== undefined ? r.result : null);
        r.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function idbLoadAllMap(storeName) {
    const db = await openReplicaDB();
    const out = {};
    if (!db) return out;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, "readonly");
        const st = tx.objectStore(storeName);
        const curReq = st.openCursor();
        curReq.onsuccess = (e) => {
          const cursor = e.target.result;
          if (cursor) {
            out[cursor.key] = cursor.value;
            cursor.continue();
          } else {
            resolve(out);
          }
        };
        curReq.onerror = () => resolve(out);
      } catch (_) {
        resolve(out);
      }
    });
  }

  async function clearAllLocalReplica() {
    _memRoutes = {};
    _memPanels = {};
    _memQrs = {};
    _blobObjUrls = {};
    try { localStorage.removeItem(LS_REPLICA_SIG); } catch (_) {}
    const db = await openReplicaDB();
    if (!db) return;
    try {
      const tx = db.transaction([ST_ROUTES, ST_PANELS, ST_QR, ST_BLOBS], "readwrite");
      tx.objectStore(ST_ROUTES).clear();
      tx.objectStore(ST_PANELS).clear();
      tx.objectStore(ST_QR).clear();
      tx.objectStore(ST_BLOBS).clear();
    } catch (_) {}
  }

  // Hydrate in-memory maps immediately on script load!
  const _warmupReady = (async function warmMemoryFromIdb() {
    try {
      const [rts, pnls, qrs] = await Promise.all([
        idbLoadAllMap(ST_ROUTES),
        idbLoadAllMap(ST_PANELS),
        idbLoadAllMap(ST_QR)
      ]);
      _memRoutes = rts || {};
      _memPanels = pnls || {};
      _memQrs = qrs || {};
      syncMemoryPanelsToAppState();
    } catch (_) {}
  })();

  function syncMemoryPanelsToAppState() {
    const pList = Object.values(_memPanels);
    if (!pList.length) return;
    try {
      localStorage.setItem(LS_PANELS, JSON.stringify(pList));
    } catch (_) {}
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        const st = window.__JADE_BRIDGE__.getState();
        if (st) st.panels = pList;
      }
    } catch (_) {}
  }

  // --- 3. Offline Fallback QR Sticker Canvas Generator (even for offline-created panels!) ---
  function generateFallbackQrDataUrl(panelCode) {
    if (_memQrs[panelCode]) return _memQrs[panelCode];
    try {
      // Use v108 or v124 pure-JS ISO QR matrix if loaded, otherwise clean high-contrast badge
      const canvas = document.createElement("canvas");
      canvas.width = 360;
      canvas.height = 360;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 360, 360);
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 8;
      ctx.strokeRect(14, 14, 332, 332);
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("JADE-QR", 180, 145);
      ctx.font = "bold 28px monospace";
      ctx.fillText(String(panelCode || ""), 180, 195);
      ctx.font = "16px sans-serif";
      ctx.fillStyle = "#334155";
      ctx.fillText("OFFLINE READY", 180, 245);
      return canvas.toDataURL("image/png");
    } catch (_) {
      return "";
    }
  }

  function dataUrlToBlob(dataUrl) {
    try {
      const parts = dataUrl.split(",");
      const mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/png";
      const bin = atob(parts[1] || "");
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    } catch (_) {
      return null;
    }
  }

  // --- 4. Resolve ANY GET Request from Local Replica (JSON + Media Blobs + QR PNGs) ---
  async function serveFromLocalReplica(rawUrl) {
    await _warmupReady;
    const rKey = normalizeRouteKey(rawUrl);
    const mKey = normalizeMediaKey(rawUrl);

    // A) QR PNG endpoints (/api/panels/<code>/qr.png, /api/v124/panel-qr.png?code=..., /api/qr-preview.png?code=...)
    const qrCode = extractPanelCodeFromQrUrl(rawUrl);
    if (qrCode) {
      const dUrl = _memQrs[qrCode] || (await idbGet(ST_QR, qrCode)) || generateFallbackQrDataUrl(qrCode);
      if (dUrl) {
        const b = dataUrlToBlob(dUrl);
        if (b) {
          return new Response(b, {
            status: 200,
            headers: { "Content-Type": "image/png", "X-Jade-Local-Replica": "1" }
          });
        }
      }
    }

    // B) Binary Media / Photo / Transformer Image / Avatar Blobs
    if (
      mKey.startsWith("/api/media/") ||
      mKey.startsWith("/uploads/") ||
      mKey.endsWith("/image") ||
      mKey.startsWith("/api/auth/avatar/")
    ) {
      const blob = await idbGet(ST_BLOBS, mKey);
      if (blob instanceof Blob && blob.size > 0) {
        return new Response(blob, {
          status: 200,
          headers: {
            "Content-Type": blob.type || "image/jpeg",
            "X-Jade-Local-Replica": "1"
          }
        });
      }
      return null;
    }

    // C) Exact JSON Route hit
    if (_memRoutes[rKey] !== undefined) {
      return new Response(JSON.stringify(_memRoutes[rKey]), {
        status: 200,
        headers: { "Content-Type": "application/json", "X-Jade-Local-Replica": "1" }
      });
    }
    const dbRouteHit = await idbGet(ST_ROUTES, rKey);
    if (dbRouteHit !== null) {
      _memRoutes[rKey] = dbRouteHit;
      return new Response(JSON.stringify(dbRouteHit), {
        status: 200,
        headers: { "Content-Type": "application/json", "X-Jade-Local-Replica": "1" }
      });
    }

    // D) Dynamic Panel Detail (/api/panels/<code>) or QR Scan (/api/panels/scan/<qr>)
    try {
      const u = new URL(rawUrl, window.location.origin);
      if (u.pathname.startsWith("/api/panels/scan/")) {
        const rawScan = decodeURIComponent(u.pathname.slice("/api/panels/scan/".length)).trim();
        const cleanC = rawScan.replace(/^JADE-QR:/i, "").trim().toLowerCase();
        const found = Object.values(_memPanels).find((p) =>
          p && (
            String(p.qr_code_value || "").trim().toLowerCase() === rawScan.toLowerCase() ||
            String(p.panel_code || "").trim().toLowerCase() === cleanC ||
            String(p.qr_serial_code || "").trim().toLowerCase() === rawScan.toLowerCase()
          )
        );
        if (found) {
          return new Response(JSON.stringify(found), {
            status: 200,
            headers: { "Content-Type": "application/json", "X-Jade-Local-Replica": "1" }
          });
        }
      } else if (u.pathname.startsWith("/api/panels/")) {
        const sub = u.pathname.slice("/api/panels/".length);
        if (sub && !sub.includes("/")) {
          const pcode = decodeURIComponent(sub);
          const pObj = _memPanels[pcode] || (await idbGet(ST_PANELS, pcode));
          if (pObj) {
            return new Response(JSON.stringify(pObj), {
              status: 200,
              headers: { "Content-Type": "application/json", "X-Jade-Local-Replica": "1" }
            });
          }
        } else if (sub.endsWith("/spec-thresholds-v87")) {
          return new Response(JSON.stringify({ ok: true, thresholds: {} }), {
            status: 200,
            headers: { "Content-Type": "application/json", "X-Jade-Local-Replica": "1" }
          });
        }
      } else if (u.pathname === "/api/v124/panel-qr-meta") {
        const code = (u.searchParams.get("code") || "").trim();
        const pObj = _memPanels[code] || {};
        return new Response(
          JSON.stringify({
            ok: true,
            panel_code: code,
            panel_name: pObj.panel_name || code,
            qr_value: pObj.qr_code_value || ("JADE-QR:" + code),
            transformer_number: pObj.transformer_number || 1,
            department: pObj.department || ""
          }),
          { status: 200, headers: { "Content-Type": "application/json", "X-Jade-Local-Replica": "1" } }
        );
      }
    } catch (_) {}

    return null;
  }

  // --- 5. Intercept GET fetch() seamlessly: Server when reachable, Instant Local Replica when offline/stopped ---
  const BYPASS_LOCAL_GET = [
    "/api/sync/pulse-v128",
    "/api/sync/full-replica-v129",
    "/api/sync/offline-manifest-v128",
    "/api/portal-ping",
    "/api/build-version"
  ];

  window.fetch = async function localFirstFetchV129(input, init) {
    const reqUrl = typeof input === "string" ? input : (input && input.url ? input.url : "");
    const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();

    if (method !== "GET" && method !== "HEAD") {
      return rawBrowserFetch(input, init);
    }

    const isLocalTarget =
      (reqUrl.includes("/api/") || reqUrl.includes("/uploads/")) &&
      !BYPASS_LOCAL_GET.some((bp) => reqUrl.includes(bp));

    if (!isLocalTarget) {
      return rawBrowserFetch(input, init);
    }

    // Fast path 1: Phone is offline -> 0ms instant response from IndexedDB Local Replica!
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      const localResp = await serveFromLocalReplica(reqUrl);
      if (localResp) return localResp;
    }

    // Fast path 2: Try live server with 3.8s timeout (in case Termux server is turned OFF while Wi-Fi/4G is ON!)
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 22000);
      const liveInit = Object.assign({}, init || {});
      if (!liveInit.signal) liveInit.signal = ctrl.signal;
      const resp = await rawBrowserFetch(input, liveInit);
      clearTimeout(timer);

      const isGenuineJade = Boolean(
        resp &&
        resp.ok &&
        (resp.headers.get("X-Jade-Build") || resp.headers.get("X-Jade-Local-Replica") || reqUrl.includes("/uploads/"))
      );

      if (isGenuineJade) {
        // Opportunistically update local replica in background!
        const clone = resp.clone();
        const mKey = normalizeMediaKey(reqUrl);
        const ct = (resp.headers.get("Content-Type") || "").toLowerCase();
        if (ct.startsWith("image/")) {
          clone.blob().then((b) => {
            if (b && b.size > 0) idbPut(ST_BLOBS, mKey, b);
          }).catch(() => {});
        } else if (ct.includes("application/json")) {
          const rKey = normalizeRouteKey(reqUrl);
          clone.json().then((j) => {
            if (j && !j.offline && !j.dead_tunnel) {
              _memRoutes[rKey] = j;
              idbPut(ST_ROUTES, rKey, j);
              if (j.panel_code && rKey.startsWith("/api/panels/") && !rKey.includes("/scan/")) {
                _memPanels[j.panel_code] = j;
                idbPut(ST_PANELS, j.panel_code, j);
              }
            }
          }).catch(() => {});
        }
        return resp;
      }

      // If genuine 401/403/404 from running JADE server, pass it through
      if (resp && resp.status < 500 && resp.headers.get("X-Jade-Build")) {
        return resp;
      }
    } catch (_) {}

    // Server is OFF in Termux or unreachable -> serve seamlessly from Local IndexedDB Replica!
    const fallbackResp = await serveFromLocalReplica(reqUrl);
    if (fallbackResp) return fallbackResp;

    return rawBrowserFetch(input, init);
  };

  // --- 6. Capture-Phase <img> Offline Hydrator (Panel Photos, Breaker Thumbs, QR Cards — ZERO MutationObserver!) ---
  async function hydrateBrokenImageFromReplica(imgEl) {
    if (!imgEl || imgEl.tagName !== "IMG") return;
    if (imgEl.getAttribute("data-v129-hydrated") === "1") return;

    const rawSrc = imgEl.getAttribute("src") || imgEl.currentSrc || "";
    const dataMid = (imgEl.getAttribute("data-media-id") || "").trim();

    await _warmupReady;

    // Case A: QR Image (#det-qr-img, /qr.png, /api/v124/panel-qr.png, /api/qr-preview.png)
    let qrPanelCode = extractPanelCodeFromQrUrl(rawSrc);
    if (!qrPanelCode && imgEl.id === "det-qr-img") {
      const codeEl = document.getElementById("qr-modal-code");
      qrPanelCode = (codeEl && codeEl.textContent || "").trim();
    }
    if (qrPanelCode) {
      const qrDataUrl = _memQrs[qrPanelCode] || (await idbGet(ST_QR, qrPanelCode)) || generateFallbackQrDataUrl(qrPanelCode);
      if (qrDataUrl) {
        imgEl.setAttribute("data-v129-hydrated", "1");
        imgEl.onerror = null;
        imgEl.src = qrDataUrl;
        return;
      }
    }

    // Case B: Media Photo / Breaker Photo / Stage Photo / Transformer Map
    const mKey = dataMid ? ("/api/media/" + encodeURIComponent(dataMid)) : normalizeMediaKey(rawSrc);
    if (mKey && (mKey.startsWith("/api/media/") || mKey.startsWith("/uploads/") || mKey.endsWith("/image") || mKey.startsWith("/api/auth/avatar/"))) {
      if (_blobObjUrls[mKey]) {
        imgEl.setAttribute("data-v129-hydrated", "1");
        imgEl.onerror = null;
        imgEl.src = _blobObjUrls[mKey];
        return;
      }
      const blob = await idbGet(ST_BLOBS, mKey);
      if (blob instanceof Blob && blob.size > 0) {
        const objUrl = URL.createObjectURL(blob);
        _blobObjUrls[mKey] = objUrl;
        imgEl.setAttribute("data-v129-hydrated", "1");
        imgEl.onerror = null;
        imgEl.src = objUrl;
      }
    }
  }

  // Global capture-phase error handler catches ANY <img> failing offline anywhere in the DOM!
  window.addEventListener(
    "error",
    function (ev) {
      const t = ev && ev.target;
      if (t && t.tagName === "IMG") {
        hydrateBrokenImageFromReplica(t);
      }
    },
    true
  );

  // --- 7. Optimistic Local Replica Updates When User Adds/Edits Data or Photos Offline! ---
  async function storeOfflineMediaBlob(offlineId, blob) {
    if (!offlineId || !(blob instanceof Blob)) return;
    const mKey = "/api/media/" + encodeURIComponent(offlineId);
    await idbPut(ST_BLOBS, mKey, blob);
    _blobObjUrls[mKey] = URL.createObjectURL(blob);
  }

  async function remapMediaBlobKey(oldOfflineId, newRealId) {
    if (!oldOfflineId || !newRealId) return;
    const oldKey = "/api/media/" + encodeURIComponent(oldOfflineId);
    const newKey = "/api/media/" + encodeURIComponent(newRealId);
    const blob = await idbGet(ST_BLOBS, oldKey);
    if (blob instanceof Blob) {
      await idbPut(ST_BLOBS, newKey, blob);
      _blobObjUrls[newKey] = URL.createObjectURL(blob);
    }
  }

  async function applyOfflineMutationToReplica(endpoint, method, payload) {
    await _warmupReady;
    try {
      const u = new URL(endpoint, window.location.origin);
      const p = u.pathname;
      const m = String(method || "POST").toUpperCase();

      // 1) Transformer SLD Diagram Save (/api/transformers/<num>/diagram)
      const trDiagMatch = p.match(/^\/api\/transformers\/(\d+)\/diagram$/);
      if (trDiagMatch && payload && typeof payload === "object") {
        const curDiag = _memRoutes[p] || (await idbGet(ST_ROUTES, p)) || {};
        const updatedDiag = Object.assign({}, curDiag, payload);
        if (curDiag.layout && typeof curDiag.layout === "object") {
          updatedDiag.layout = Object.assign({}, curDiag.layout, payload.layout || payload);
        }
        _memRoutes[p] = updatedDiag;
        await idbPut(ST_ROUTES, p, updatedDiag);
        return;
      }

      // 2) Panel Edit or Creation (/api/panels/<code>, /api/panels, /api/panels/create-hierarchical-v86)
      if (p === "/api/panels" || p === "/api/panels/create-hierarchical-v86") {
        if (m === "POST" && payload && payload.panel_code) {
          const code = String(payload.panel_code).trim();
          const newPanel = Object.assign(
            {
              id: "offline_panel_" + Date.now(),
              qr_code_value: "JADE-QR:" + code,
              stage_photos: {},
              outgoing_breakers: [],
              feeder_photo_table: [],
              photos: [],
              recent_inspections: [],
              recent_faults: []
            },
            payload
          );
          _memPanels[code] = newPanel;
          await idbPut(ST_PANELS, code, newPanel);
          const enc = encodeURIComponent(code);
          _memRoutes["/api/panels/" + enc] = newPanel;
          await idbPut(ST_ROUTES, "/api/panels/" + enc, newPanel);
          if (_memRoutes["/api/panels"] && Array.isArray(_memRoutes["/api/panels"].panels)) {
            _memRoutes["/api/panels"].panels.unshift(newPanel);
            await idbPut(ST_ROUTES, "/api/panels", _memRoutes["/api/panels"]);
          }
          syncMemoryPanelsToAppState();
        }
        return;
      }

      const panelMatch = p.match(/^\/api\/panels\/([^/]+)$/);
      if (panelMatch && payload && typeof payload === "object") {
        const code = decodeURIComponent(panelMatch[1]);
        if (m === "DELETE") {
          delete _memPanels[code];
          if (_memRoutes["/api/panels"] && Array.isArray(_memRoutes["/api/panels"].panels)) {
            _memRoutes["/api/panels"].panels = _memRoutes["/api/panels"].panels.filter((x) => x && x.panel_code !== code);
            await idbPut(ST_ROUTES, "/api/panels", _memRoutes["/api/panels"]);
          }
          syncMemoryPanelsToAppState();
          return;
        }
        const existing = _memPanels[code] || (await idbGet(ST_PANELS, code)) || { panel_code: code };
        const merged = Object.assign({}, existing, payload);
        _memPanels[code] = merged;
        await idbPut(ST_PANELS, code, merged);
        const rKey = "/api/panels/" + encodeURIComponent(code);
        _memRoutes[rKey] = merged;
        await idbPut(ST_ROUTES, rKey, merged);
        if (_memRoutes["/api/panels"] && Array.isArray(_memRoutes["/api/panels"].panels)) {
          const idx = _memRoutes["/api/panels"].panels.findIndex((x) => x && x.panel_code === code);
          if (idx >= 0) _memRoutes["/api/panels"].panels[idx] = Object.assign({}, _memRoutes["/api/panels"].panels[idx], merged);
          await idbPut(ST_ROUTES, "/api/panels", _memRoutes["/api/panels"]);
        }
        syncMemoryPanelsToAppState();
        return;
      }

      // 3) Inspection / Fault / Maintenance creation offline
      if ((p === "/api/inspections" || p === "/api/faults" || p === "/api/maintenance") && m === "POST" && payload) {
        const rec = Object.assign({ id: "offline_rec_" + Date.now(), created_at: new Date().toISOString(), approval_status: "pending_sync" }, payload);
        const pcode = payload.panel_code;
        if (pcode && _memPanels[pcode]) {
          const arrKey = p === "/api/inspections" ? "recent_inspections" : (p === "/api/faults" ? "recent_faults" : "recent_maintenance");
          const list = Array.isArray(_memPanels[pcode][arrKey]) ? _memPanels[pcode][arrKey].slice() : [];
          list.unshift(rec);
          _memPanels[pcode][arrKey] = list;
          await idbPut(ST_PANELS, pcode, _memPanels[pcode]);
          const rKey = "/api/panels/" + encodeURIComponent(pcode);
          _memRoutes[rKey] = _memPanels[pcode];
          await idbPut(ST_ROUTES, rKey, _memPanels[pcode]);
          syncMemoryPanelsToAppState();
        }
      }
    } catch (_) {}
  }

  // --- 8. Status Pill UI ---
  function showReplicaPill(text, autoHideMs) {
    if (!document.body) return;
    let el = document.getElementById("jade-v129-replica-pill");
    if (!text) {
      if (el) el.style.display = "none";
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.id = "jade-v129-replica-pill";
      el.style.cssText =
        "position:fixed;bottom:14px;left:14px;z-index:9999;background:rgba(15,23,42,0.95);" +
        "color:#f0f9ff;border:1px solid #38bdf8;padding:7px 13px;border-radius:18px;" +
        "font-size:11.8px;font-weight:700;pointer-events:none;box-shadow:0 3px 10px rgba(0,0,0,0.32);";
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.display = "block";
    clearTimeout(el._hideTimer);
    if (autoHideMs && autoHideMs > 0) {
      el._hideTimer = setTimeout(() => { el.style.display = "none"; }, autoHideMs);
    }
  }

  // --- 9. Full Single-Shot RBAC Replica + All Media Blobs Sync ---
  async function syncFullReplicaFromServer(opts = {}) {
    if (_replicaSyncBusy) return false;
    const tok = localStorage.getItem(LS_TOKEN) || "";
    if (!tok || (typeof navigator !== "undefined" && !navigator.onLine)) return false;

    const fastBase = await _detectFastSyncBaseV153();
    const targetSig = opts.targetSig || "";
    const savedSig = localStorage.getItem(LS_REPLICA_SIG) || "";
    const savedQuickSig = localStorage.getItem("jade_quick_sig_v153") || "";
    if (!opts.force && targetSig && savedSig === targetSig && Object.keys(_memPanels).length > 0) {
      return true;
    }
    if (!opts.force && Object.keys(_memPanels).length > 0) {
      try {
        const qCtrl = new AbortController();
        const qTmr = setTimeout(() => qCtrl.abort(), 4000);
        const qResp = await rawBrowserFetch(fastBase + "/api/sync/replica-sig-v153", {
          method: "GET",
          headers: { "Authorization": "Bearer " + tok, "X-Session-Token": tok, "ngrok-skip-browser-warning": "1" },
          cache: "no-store",
          signal: qCtrl.signal
        });
        clearTimeout(qTmr);
        if (qResp && qResp.ok) {
          const qData = await qResp.json();
          if (qData && qData.quick_sig) {
            if (savedQuickSig === qData.quick_sig && localStorage.getItem("jade_all_media_cached_v153") === "1") {
              return true; // Zero changes on server & all photos cached -> 0ms skip, no banner!
            }
            opts._fetchedQuickSig = qData.quick_sig;
          }
        }
      } catch (_) {}
    }

    _replicaSyncBusy = true;
    window.__JADE_REPLICA_SYNC_BUSY__ = true;
    const lg = (localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    try {
      if (lg === "ar") {
        showReplicaPill("⬇️ مزامنة قاعدة البيانات المحلية بالكامل على الهاتف...", 0);
      } else {
        showReplicaPill("⬇️ Syncing complete local database to phone...", 0);
      }

      // Step A: Fetch 100% of RBAC-authorized JSON data & official QR PNGs in ONE Gzipped request!
      const resp = await rawBrowserFetch((typeof fastBase === "string" ? fastBase : "") + "/api/sync/full-replica-v129", {
        method: "GET",
        headers: {
          "Authorization": "Bearer " + tok,
          "X-Session-Token": tok,
          "Accept": "application/json", "ngrok-skip-browser-warning": "1"
        },
        cache: "no-store"
      });

      if (!resp || !resp.ok) {
        showReplicaPill("", 0);
        return false;
      }

      const snap = await resp.json();
      if (!snap || !snap.ok) {
        showReplicaPill("", 0);
        return false;
      }

      const apiCache = typeof caches !== "undefined" ? await caches.open(API_CACHE_NAME) : null;

      // Bulk persist all routes, panels, and QRs in 3 single IndexedDB transactions (<25ms even for 100+ panels!)
      const routesMap = snap.routes_map || {};
      const panelsByCode = snap.panels_by_code || {};
      if (routesMap["/api/panels"] && Array.isArray(routesMap["/api/panels"]._v155_dedup_codes)) {
        routesMap["/api/panels"].panels = routesMap["/api/panels"]._v155_dedup_codes
          .map((c) => panelsByCode[c])
          .filter(Boolean);
        delete routesMap["/api/panels"]._v155_dedup_codes;
      }
      for (const [pCode, pObj] of Object.entries(panelsByCode)) {
        const encC = encodeURIComponent(pCode);
        if (!routesMap[`/api/panels/${encC}`]) routesMap[`/api/panels/${encC}`] = pObj;
        const qrv = String((pObj && pObj.qr_code_value) || `JADE-QR:${pCode}`).trim();
        const scanKey = `/api/panels/scan/${encodeURIComponent(qrv)}`;
        if (!routesMap[scanKey]) routesMap[scanKey] = pObj;
      }
      const routeEntries = [];
      for (const [rPath, rData] of Object.entries(routesMap)) {
        const cKey = normalizeRouteKey(rPath);
        _memRoutes[cKey] = rData;
        routeEntries.push([cKey, rData]);
      }
      const panelEntries = [];
      for (const [pCode, pObj] of Object.entries(panelsByCode)) {
        _memPanels[pCode] = pObj;
        panelEntries.push([pCode, pObj]);
      }
      const qrMap = snap.qr_png_data_urls || {};
      const qrEntries = [];
      for (const [pCode, dUrl] of Object.entries(qrMap)) {
        _memQrs[pCode] = dUrl;
        qrEntries.push([pCode, dUrl]);
      }
      await Promise.all([
        idbPutBulkV154(ST_ROUTES, routeEntries),
        idbPutBulkV154(ST_PANELS, panelEntries),
        idbPutBulkV154(ST_QR, qrEntries)
      ]);

      // Mirror into Service Worker CacheStorage asynchronously in background (zero UI wait!)
      if (apiCache) {
        setTimeout(async () => {
          for (const [cKey, rData] of routeEntries) {
            try {
              await apiCache.put(cKey, new Response(JSON.stringify(rData), { status: 200, headers: { "Content-Type": "application/json", "X-Jade-Local-Replica": "1" } }));
            } catch (_) {}
          }
          for (const [pCode, dUrl] of qrEntries) {
            const qrBlob = dataUrlToBlob(dUrl);
            if (qrBlob) {
              const enc = encodeURIComponent(pCode);
              for (const qPath of [`/api/panels/${enc}/qr.png`, `/api/v124/panel-qr.png?code=${enc}`, `/api/qr-preview.png?code=${enc}`]) {
                try { await apiCache.put(qPath, new Response(qrBlob, { status: 200, headers: { "Content-Type": "image/png" } })); } catch (_) {}
              }
            }
          }
        }, 50);
      }

      // Update localStorage mirrors for instant synchronous boot
      if (routesMap["/api/auth/me"]) {
        try { localStorage.setItem(LS_ME, JSON.stringify(routesMap["/api/auth/me"])); } catch (_) {}
      }
      if (routesMap["/api/transformers"] && routesMap["/api/transformers"].transformers) {
        try { localStorage.setItem(LS_TRS, JSON.stringify(routesMap["/api/transformers"].transformers)); } catch (_) {}
      }
      syncMemoryPanelsToAppState();

      // Step B: Instant Set lookup of cached blobs + Batch Media Pack download (25 photos per 1 HTTP request!)
      const mediaList = Array.isArray(snap.media_urls) ? snap.media_urls : [];
      const cachedBlobKeys = await idbGetExistingKeysSetV154(ST_BLOBS);
      const missingMedia = [];
      const seenMissingKeys = new Set();
      for (const mUrl of mediaList) {
        const mKey = normalizeMediaKey(mUrl);
        if (!mKey || seenMissingKeys.has(mKey) || cachedBlobKeys.has(mKey)) continue;
        seenMissingKeys.add(mKey);
        missingMedia.push(mKey);
      }

      let doneImgs = 0;
      const PACK_SIZE = 25;
      const baseOrigin = (typeof fastBase === "string" && fastBase) ? fastBase : "";
      const packs = [];
      for (let i = 0; i < missingMedia.length; i += PACK_SIZE) {
        packs.push(missingMedia.slice(i, i + PACK_SIZE));
      }

      let packIdx = 0;
      const PACK_WORKERS = baseOrigin ? 3 : 2;
      async function mediaPackWorker() {
        while (packIdx < packs.length) {
          if (typeof navigator !== "undefined" && !navigator.onLine) break;
          const chunkKeys = packs[packIdx++];
          let packSucceeded = false;
          const ctrl = new AbortController();
          const tmr = setTimeout(() => ctrl.abort(), 18000);
          try {
            const pr = await rawBrowserFetch(baseOrigin + "/api/sync/media-pack-v154", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + tok,
                "X-Session-Token": tok,
                "ngrok-skip-browser-warning": "1"
              },
              body: JSON.stringify({ urls: chunkKeys, thumb: true }),
              cache: "no-store",
              signal: ctrl.signal
            });
            clearTimeout(tmr);
            if (pr && pr.ok) {
              const pData = await pr.json();
              if (pData && pData.ok && pData.items) {
                packSucceeded = true;
                if (window.__JADE_TURBO_STATE_V142__) {
                  window.__JADE_TURBO_STATE_V142__.tunnelDeadUntil = 0;
                  window.__JADE_TURBO_STATE_V142__.consecutiveDeadHits = 0;
                }
                const blobEntries = [];
                for (const [kPath, meta] of Object.entries(pData.items)) {
                  const b = b64ToBlobV154(meta.b64, meta.ct);
                  if (b && b.size > 0) blobEntries.push([kPath, b]);
                }
                await idbPutBulkV154(ST_BLOBS, blobEntries);
                if (apiCache && blobEntries.length) {
                  setTimeout(async () => {
                    for (const [kPath, b] of blobEntries) {
                      try { await apiCache.put(kPath, new Response(b, { status: 200, headers: { "Content-Type": b.type || "image/webp" } })); } catch (_) {}
                    }
                  }, 80);
                }
              }
            }
          } catch (_) {
            clearTimeout(tmr);
          }

          // Fallback for any item if batch endpoint wasn't reachable
          if (!packSucceeded) {
            for (const mKey of chunkKeys) {
              try {
                const mr = await rawBrowserFetch(baseOrigin + mKey + (mKey.startsWith("/api/") ? `?token=${encodeURIComponent(tok)}&thumb=1` : ""), {
                  headers: { "Authorization": "Bearer " + tok, "X-Session-Token": tok, "ngrok-skip-browser-warning": "1" },
                  cache: "no-store"
                });
                if (mr && mr.ok) {
                  const b = await mr.blob();
                  if (b && b.size > 0) await idbPut(ST_BLOBS, mKey, b);
                }
              } catch (_) {}
            }
          }

          doneImgs += chunkKeys.length;
          if (missingMedia.length > 0) {
            const pct = Math.min(99, Math.round((doneImgs * 100) / missingMedia.length));
            showReplicaPill(
              lg === "ar"
                ? `⚡ مزامنة سريعة لصور النظام (${pct}%)...`
                : `⚡ Fast-syncing system photos (${pct}%)...`,
              0
            );
          }
        }
      }

      if (packs.length > 0) {
        await Promise.all(Array.from({ length: Math.min(PACK_WORKERS, packs.length) }, () => mediaPackWorker()));
      }

      if (snap.data_sig) {
        localStorage.setItem(LS_REPLICA_SIG, snap.data_sig);
      }
      if (opts._fetchedQuickSig) {
        localStorage.setItem("jade_quick_sig_v153", opts._fetchedQuickSig);
      } else {
        try {
          const qr2 = await rawBrowserFetch(fastBase + "/api/sync/replica-sig-v153", { headers: { "ngrok-skip-browser-warning": "1" }, cache: "no-store" });
          if (qr2 && qr2.ok) {
            const qd2 = await qr2.json();
            if (qd2 && qd2.quick_sig) localStorage.setItem("jade_quick_sig_v153", qd2.quick_sig);
          }
        } catch (_) {}
      }
      localStorage.setItem("jade_all_media_cached_v153", "1");

      if (opts.force || missingMedia.length > 0 || !savedQuickSig) showReplicaPill(
        lg === "ar"
          ? `✅ كل بيانات وصور ومخططات النظام (${Math.max(Number(snap.panel_count) || 0, Object.keys(panelsByCode).length, ((routesMap['/api/panels'] && routesMap['/api/panels'].panels) || []).length)} لوحة) محفوظة على الهاتف أوفلاين ١٠٠٪`
          : `✅ Full system (${Math.max(Number(snap.panel_count) || 0, Object.keys(panelsByCode).length, ((routesMap['/api/panels'] && routesMap['/api/panels'].panels) || []).length)} panels, diagrams & photos) saved on phone 100%`,
        3800
      );
      return true;
    } catch (_) {
      showReplicaPill("", 0);
      return false;
    } finally {
      _replicaSyncBusy = false;
    }
  }

  window.addEventListener("jade:session-changed", (ev) => {
    const tok = (ev && ev.detail && typeof ev.detail.token === "string")
      ? ev.detail.token
      : (localStorage.getItem(LS_TOKEN) || "");
    if (!tok) {
      clearAllLocalReplica();
    } else {
      setTimeout(() => syncFullReplicaFromServer({ force: false }), 300);
    }
  });

  window.jadeGetVaultPanelV128 = async function (panelCode) {
    await _warmupReady;
    return _memPanels[panelCode] || (await idbGet(ST_PANELS, panelCode));
  };

  window.JadeLocalEngineV129 = {
    syncFullReplicaFromServer,
    serveFromLocalReplica,
    storeOfflineMediaBlob,
    remapMediaBlobKey,
    applyOfflineMutationToReplica,
    hydrateBrokenImageFromReplica,
    clearAllLocalReplica
  };
})();
