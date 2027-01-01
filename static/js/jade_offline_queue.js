/* ============================================================================
 * JADE_CAIRO_PANELS — Local-First Offline IndexedDB Sync Queue & Receipt Engine v142
 * - Unified Smart Sync Bar for ALL accounts (Outbound Offline Queue + Inbound Server Updates)
 * - Official SQLite Server-ACK Receipt verification (_jade_receipt_v142)
 * - Stores offline camera photos & edits directly in Local Replica v129
 * ============================================================================ */
(function () {
  "use strict";

  const DB_NAME = "jade_offline_queue_db_v142";
  const LEGACY_DB_NAME = "jade_offline_queue_db";
  const DB_VERSION = 1;
  const STORE_QUEUE = "sync_queue";
  const STORE_RECEIPTS = "sync_receipts";
  const origFetch = window.fetch.bind(window);

  let _db = null;
  let _syncing = false;
  let _inboundUpdateAvailable = false;
  let _inboundTargetSig = "";

  function getSessionToken() {
    return (
      localStorage.getItem("jade_session_token") ||
      localStorage.getItem("jade_token") ||
      localStorage.getItem("auth_token") ||
      ""
    );
  }

  function openDB() {
    if (_db) return Promise.resolve(_db);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_QUEUE)) {
          db.createObjectStore(STORE_QUEUE, { keyPath: "id", autoIncrement: true });
        }
        if (!db.objectStoreNames.contains(STORE_RECEIPTS)) {
          db.createObjectStore(STORE_RECEIPTS, { keyPath: "mutationId" });
        }
      };
      req.onsuccess = async (e) => {
        _db = e.target.result;
        await migrateLegacyQueueOnce(_db);
        resolve(_db);
      };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function migrateLegacyQueueOnce(targetDb) {
    if (localStorage.getItem("jade_migrated_q_v142") === "1") return;
    localStorage.setItem("jade_migrated_q_v142", "1");
    try {
      const req = indexedDB.open(LEGACY_DB_NAME, 1);
      req.onsuccess = (ev) => {
        const oldDb = ev.target.result;
        if (!oldDb.objectStoreNames.contains("sync_queue")) {
          oldDb.close();
          return;
        }
        const tx = oldDb.transaction("sync_queue", "readonly");
        const getAll = tx.objectStore("sync_queue").getAll();
        getAll.onsuccess = () => {
          const items = getAll.result || [];
          if (items.length > 0) {
            const wtx = targetDb.transaction(STORE_QUEUE, "readwrite");
            const store = wtx.objectStore(STORE_QUEUE);
            items.forEach((it) => {
              const copy = Object.assign({}, it);
              delete copy.id;
              store.add(copy);
            });
            wtx.oncomplete = () => refreshSmartSyncBar();
          }
          oldDb.close();
        };
      };
    } catch (_) {}
  }

  function describeMutation(endpoint, method, payloadOrFields) {
    const p = String(endpoint || "").toLowerCase();
    let detail = "";
    if (payloadOrFields && typeof payloadOrFields === "object" && !Array.isArray(payloadOrFields)) {
      detail =
        payloadOrFields.name ||
        payloadOrFields.panel_name ||
        payloadOrFields.panel_code ||
        payloadOrFields.title ||
        (payloadOrFields.panel_id ? "#" + payloadOrFields.panel_id : "");
    } else if (Array.isArray(payloadOrFields)) {
      const found = payloadOrFields.find((f) =>
        ["name", "panel_name", "panel_code", "caption", "note"].includes(String(f.key || "").toLowerCase())
      );
      if (found && found.value) detail = found.value;
    }
    const suffix = detail ? ` (${String(detail).slice(0, 34)})` : "";
    if (p.includes("/inspections")) return "فحص لوحة" + suffix;
    if (p.includes("/maintenance")) return "صيانة وقائية" + suffix;
    if (p.includes("/faults")) return "بلاغ عطل" + suffix;
    if (p.includes("/diagram") || p.includes("/transformers")) return "تحديث مخطط محول" + suffix;
    if (p.includes("/media") || p.includes("/photo") || p.includes("/upload")) return "رفع صورة أوفلاين" + suffix;
    if (p.includes("/panels")) return (method === "POST" ? "إضافة لوحة جديدة" : "تعديل بيانات لوحة") + suffix;
    return "عملية تشغيلية" + suffix;
  }

  function compressImageToBlob(fileOrBlob, maxWidth = 1600, quality = 0.80) {
    return new Promise((resolve) => {
      if (!fileOrBlob || !fileOrBlob.type || !fileOrBlob.type.startsWith("image/")) {
        return resolve(fileOrBlob);
      }
      const img = new Image();
      const url = URL.createObjectURL(fileOrBlob);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => resolve(blob || fileOrBlob), "image/jpeg", quality);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(fileOrBlob);
      };
      img.src = url;
    });
  }

  function makeMutationId() {
    return "jm_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  }

  async function addRecord(entry) {
    if (!entry.mutationId) entry.mutationId = makeMutationId();
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_QUEUE, "readwrite");
      const req = tx.objectStore(STORE_QUEUE).add(entry);
      req.onsuccess = () => {
        refreshSmartSyncBar();
        resolve(req.result);
      };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function saveReceiptLog(receiptEntry) {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_RECEIPTS, "readwrite");
      tx.objectStore(STORE_RECEIPTS).put(receiptEntry);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async function getAllReceipts() {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_RECEIPTS, "readonly");
      const req = tx.objectStore(STORE_RECEIPTS).getAll();
      req.onsuccess = () => {
        const list = req.result || [];
        list.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        resolve(list);
      };
      req.onerror = () => resolve([]);
    });
  }

  async function serializeAndQueueFormData(endpoint, method, formData, extraHeaders) {
    const fields = [];
    const files = [];
    for (const [key, val] of formData.entries()) {
      if (val instanceof Blob || (val && typeof val === "object" && typeof val.size === "number" && typeof val.type === "string")) {
        const compressed = await compressImageToBlob(val);
        files.push({
          key,
          blob: compressed,
          name: val.name || `jade_cam_${Date.now()}.jpg`
        });
      } else {
        fields.push({ key, value: String(val) });
      }
    }
    const label = describeMutation(endpoint, method, fields);
    const qId = await addRecord({
      type: "multipart",
      endpoint,
      method,
      label,
      fields,
      files,
      extraHeaders: extraHeaders || {},
      timestamp: Date.now()
    });
    if (files.length > 0 && files[0].blob && window.JadeLocalEngineV129) {
      await window.JadeLocalEngineV129.storeOfflineMediaBlob("offline_" + qId, files[0].blob);
    }
    return qId;
  }

  async function enqueueJson(endpoint, method, rawBody, extraHeaders) {
    let payload = {};
    if (typeof rawBody === "string") {
      try { payload = JSON.parse(rawBody); } catch (_) { payload = { _raw: rawBody }; }
    } else if (rawBody && typeof rawBody === "object") {
      payload = rawBody;
    }
    const label = describeMutation(endpoint, method, payload);
    const qId = await addRecord({
      type: "json",
      endpoint,
      method,
      label,
      payload,
      extraHeaders: extraHeaders || {},
      timestamp: Date.now()
    });
    if (window.JadeLocalEngineV129) {
      await window.JadeLocalEngineV129.applyOfflineMutationToReplica(endpoint, method, payload);
    }
    return qId;
  }

  async function enqueuePhoto({ endpoint, method = "POST", file, fieldName = "file", note = "", noteField = "note", extraFields = {} }) {
    const fd = new FormData();
    if (file) fd.append(fieldName, file);
    if (noteField) fd.append(noteField, String(note || "").trim());
    if (extraFields && typeof extraFields === "object") {
      for (const [k, v] of Object.entries(extraFields)) fd.append(k, String(v));
    }
    return serializeAndQueueFormData(endpoint, method, fd, {});
  }

  async function getAllPending() {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_QUEUE, "readonly");
      const req = tx.objectStore(STORE_QUEUE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async function removeById(id) {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_QUEUE, "readwrite");
      tx.objectStore(STORE_QUEUE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async function isServerReachable() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const res = await origFetch("/api/portal-ping-v126.png?_t=" + Date.now(), {
        method: "GET",
        headers: { "ngrok-skip-browser-warning": "1" },
        cache: "no-store",
        signal: ctrl.signal
      });
      clearTimeout(timer);
      return Boolean(res && res.ok && res.headers.get("X-Jade-Build"));
    } catch (_) {
      return false;
    }
  }

  function replaceOfflineIdsInString(str, idMap) {
    let out = str;
    for (const [offId, realId] of Object.entries(idMap)) {
      if (out.includes(offId)) {
        out = out.split(offId).join(realId);
      }
    }
    return out;
  }

  // Intercept API writes when offline or when Termux server is stopped
  window.fetch = async function (input, init) {
    const reqUrl = typeof input === "string" ? input : (input && input.url ? input.url : "");
    const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();

    const isApiMutation =
      method !== "GET" &&
      method !== "HEAD" &&
      reqUrl.includes("/api/") &&
      !reqUrl.includes("/api/auth/login") &&
      !reqUrl.includes("/api/auth/logout") &&
      !reqUrl.includes("X-Offline-Replay");

    if (!isApiMutation) {
      return origFetch(input, init);
    }

    try {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        throw new Error("navigator_offline");
      }
      const isUpload = reqUrl.includes("/media/upload") || (typeof FormData !== "undefined" && init && init.body instanceof FormData);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), isUpload ? 35000 : 18000);
      const liveInit = Object.assign({}, init || {});
      if (!liveInit.signal) liveInit.signal = ctrl.signal;
      const resp = await origFetch(input, liveInit);
      clearTimeout(timer);

      if (resp && (resp.status >= 502 || (resp.status === 404 && !resp.headers.get("X-Jade-Build")))) {
        throw new Error("server_stopped_tunnel");
      }
      return resp;
    } catch (_) {
      const extraHeaders = {};
      if (init && init.headers) {
        if (init.headers instanceof Headers) {
          init.headers.forEach((v, k) => { extraHeaders[k] = v; });
        } else if (typeof init.headers === "object") {
          Object.assign(extraHeaders, init.headers);
        }
      }

      const body = init ? init.body : null;
      let queueId = Date.now();

      if (typeof FormData !== "undefined" && body instanceof FormData) {
        queueId = await serializeAndQueueFormData(reqUrl, method, body, extraHeaders);
      } else {
        queueId = await enqueueJson(reqUrl, method, body, extraHeaders);
      }

      showOfflineToast("⏳ تم الحفظ على الهاتف محلياً — اضغط زر (مزامنة الآن) عند توفر الاتصال لتأكيد الرفع", "#d97706");

      const offMediaId = "offline_" + queueId;
      const mockPayload = {
        ok: true,
        queued_offline: true,
        id: offMediaId,
        media_id: offMediaId,
        url: "/api/media/" + offMediaId,
        message: "Saved locally in Local-First Replica & Sync Queue"
      };

      return new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { "Content-Type": "application/json", "X-Jade-Queued": "1" }
      });
    }
  };

  async function flushQueue(opts = {}) {
    if (_syncing) return { syncedCount: 0, serverAlive: false };
    const items = await getAllPending();
    if (!items.length) {
      await refreshSmartSyncBar();
      return { syncedCount: 0, serverAlive: true };
    }

    const alive = await isServerReachable();
    if (!alive) {
      if (opts.manual) {
        showOfflineToast("⚠️ السيرفر غير متصل حالياً — بياناتك محفوظة بأمان على الهاتف ولن تضيع", "#b91c1c");
      }
      await refreshSmartSyncBar();
      return { syncedCount: 0, serverAlive: false };
    }

    _syncing = true;
    renderBarVisual("syncing", `🔄 جاري رفع وتأكيد ${items.length} عنصر مع السيرفر...`);
    let syncedCount = 0;
    let lastReceiptText = "";
    const offlineMediaIdMap = {};

    try {
      const tok = getSessionToken();

      for (const item of items) {
        try {
          const headers = Object.assign({}, item.extraHeaders || {});
          headers["ngrok-skip-browser-warning"] = "1";
          if (item.mutationId) headers["X-Client-Mutation-Id"] = item.mutationId;
          if (tok) {
            headers["Authorization"] = "Bearer " + tok;
            headers["X-Session-Token"] = tok;
          }

          const targetUrl =
            replaceOfflineIdsInString(String(item.endpoint || ""), offlineMediaIdMap) +
            (String(item.endpoint || "").includes("?") ? "&X-Offline-Replay=1" : "?X-Offline-Replay=1");

          let resp;
          if (item.type === "multipart") {
            delete headers["Content-Type"];
            delete headers["content-type"];
            const fd = new FormData();
            (item.fields || []).forEach((f) => {
              fd.append(f.key, replaceOfflineIdsInString(String(f.value || ""), offlineMediaIdMap));
            });
            (item.files || []).forEach((f) => fd.append(f.key, f.blob, f.name || "photo.jpg"));
            resp = await origFetch(targetUrl, {
              method: item.method || "POST",
              headers,
              body: fd
            });
          } else {
            headers["Content-Type"] = "application/json";
            const rawJson = replaceOfflineIdsInString(JSON.stringify(item.payload || {}), offlineMediaIdMap);
            resp = await origFetch(targetUrl, {
              method: item.method || "POST",
              headers,
              body: rawJson
            });
          }

          if (resp && resp.ok) {
            let rJson = {};
            try { rJson = await resp.clone().json(); } catch (_) {}

            const realMid = rJson && (rJson.media_id || rJson.id || rJson.panel_code);
            if (realMid && typeof realMid === "string" && !realMid.startsWith("offline_")) {
              offlineMediaIdMap["offline_" + item.id] = realMid;
              if (window.JadeLocalEngineV129) {
                await window.JadeLocalEngineV129.remapMediaBlobKey("offline_" + item.id, realMid);
              }
            }

            const srvReceipt = (rJson && rJson._jade_receipt_v142) || {};
            const serverVerified = Boolean(srvReceipt.confirmed || resp.headers.get("X-Jade-Receipt-Confirmed") === "1");
            const recId = srvReceipt.server_record_id || realMid || "تم الحفظ";
            const confTime = srvReceipt.confirmed_at_utc || new Date().toLocaleString("ar-EG");

            await saveReceiptLog({
              mutationId: item.mutationId || ("q_" + item.id),
              status: "confirmed",
              serverVerified,
              label: item.label || srvReceipt.entity_label || describeMutation(item.endpoint, item.method, item.payload),
              serverRecordId: String(recId),
              confirmedAt: confTime,
              savedAt: Date.now()
            });

            lastReceiptText = `${item.label || "البيانات"} (سجل: ${recId})`;
            await removeById(item.id);
            syncedCount++;
          } else if (
            resp &&
            resp.status >= 400 &&
            resp.status < 500 &&
            resp.status !== 401 &&
            resp.status !== 429 &&
            resp.headers.get("X-Jade-Build")
          ) {
            let errText = `HTTP ${resp.status}`;
            try {
              const ej = await resp.clone().json();
              errText = ej.error || ej.message || errText;
            } catch (_) {}

            await saveReceiptLog({
              mutationId: item.mutationId || ("rej_" + item.id),
              status: "rejected",
              serverVerified: true,
              label: item.label || describeMutation(item.endpoint, item.method, item.payload),
              serverRecordId: "مرفوض: " + errText,
              confirmedAt: new Date().toLocaleString("ar-EG"),
              savedAt: Date.now()
            });
            await removeById(item.id);
            showOfflineToast(`⚠️ رفض السيرفر عنصراً (${errText}) — راجع نافذة الإيصالات`, "#b91c1c");
          } else {
            break;
          }
        } catch (_) {
          break;
        }
      }

      if (syncedCount > 0) {
        showOfflineToast(`☁️✔ تم تأكيد رفع ${syncedCount} عنصر على السيرفر: ${lastReceiptText}`, "#15803d");
        try {
          window.dispatchEvent(new CustomEvent("jade:offline-flushed", { detail: { syncedCount } }));
        } catch (_) {}
      }
      return { syncedCount, serverAlive: true };
    } finally {
      _syncing = false;
      await refreshSmartSyncBar();
    }
  }

  // Unified manual sync button action (pushes pending offline items + pulls latest replica for all accounts)
  async function triggerManualSmartSync() {
    if (_syncing) return;
    const tok = getSessionToken();
    if (!tok) return;

    const pending = await getAllPending();
    if (pending.length > 0) {
      const res = await flushQueue({ manual: true });
      if (!res.serverAlive) return;
    }

    renderBarVisual("syncing", "🔄 جاري تحديث ومزامنة كافة بيانات النظام...");
    try {
      const alive = await isServerReachable();
      if (!alive) {
        showOfflineToast("⚠️ تعذر الوصول للسيرفر حالياً — التطبيق يعمل بكامل بياناته المحفوظة أوفلاين", "#b91c1c");
        return;
      }

      let pulledOk = false;
      if (window.JadeLocalEngineV129 && typeof window.JadeLocalEngineV129.syncFullReplicaFromServer === "function") {
        pulledOk = await window.JadeLocalEngineV129.syncFullReplicaFromServer({
          targetSig: _inboundTargetSig || undefined,
          force: true
        });
      }

      if (pulledOk) {
        _inboundUpdateAvailable = false;
        _inboundTargetSig = "";
        localStorage.setItem("jade_last_manual_sync_ts", String(Date.now()));
        if (typeof window.jadeForceOperationalRefreshV69 === "function") {
          try { await window.jadeForceOperationalRefreshV69(); } catch (_) {}
        }
        if (pending.length === 0) {
          showOfflineToast("✅ تمت المزامنة وتحديث كافة اللوحات والفحوصات بنجاح", "#15803d");
        }
      }
    } finally {
      await refreshSmartSyncBar();
    }
  }

  function setInboundUpdateAvailable(flag, targetSig) {
    _inboundUpdateAvailable = Boolean(flag);
    if (targetSig) _inboundTargetSig = String(targetSig);
    refreshSmartSyncBar();
  }

  function showOfflineToast(msg, bgHex) {
    let t = document.getElementById("jade-v142-sync-toast");
    if (!t && document.body) {
      t = document.createElement("div");
      t.id = "jade-v142-sync-toast";
      t.dir = "rtl";
      t.style.cssText =
        "position:fixed;top:16px;left:14px;right:14px;max-width:480px;margin:0 auto;z-index:100005;" +
        "color:#fff;padding:10px 14px;border-radius:12px;font-size:13px;line-height:1.45;" +
        "font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,0.32);text-align:center;";
      document.body.appendChild(t);
    }
    if (t) {
      t.style.background = bgHex || "#1e293b";
      t.textContent = msg;
      t.style.display = "block";
      clearTimeout(t._hideTimer);
      t._hideTimer = setTimeout(() => { t.style.display = "none"; }, 5000);
    }
  }

  function ensureSmartBarDOM() {
    let bar = document.getElementById("jade-smart-sync-bar-v142");
    if (bar || !document.body) return bar;

    bar = document.createElement("div");
    bar.id = "jade-smart-sync-bar-v142";
    bar.dir = "rtl";
    bar.style.cssText =
      "position:fixed;bottom:64px;left:12px;right:12px;max-width:460px;margin:0 auto;z-index:99998;" +
      "display:none;align-items:center;justify-content:space-between;gap:8px;padding:9px 13px;" +
      "border-radius:14px;color:#fff;font-size:12.5px;font-weight:700;" +
      "box-shadow:0 8px 24px rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.22);";

    bar.innerHTML = `
      <button id="jade-v142-sync-btn" type="button" style="all:unset;cursor:pointer;flex:1;display:flex;align-items:center;gap:7px;">
        <span id="jade-v142-sync-text">🔄 مزامنة البيانات</span>
      </button>
      <button id="jade-v142-receipts-btn" type="button" style="all:unset;cursor:pointer;background:rgba(0,0,0,0.26);padding:5px 10px;border-radius:9px;font-size:11.5px;white-space:nowrap;">
        الإيصالات 🧾
      </button>
    `;
    document.body.appendChild(bar);

    document.getElementById("jade-v142-sync-btn").addEventListener("click", () => triggerManualSmartSync());
    document.getElementById("jade-v142-receipts-btn").addEventListener("click", () => openReceiptsModal());
    return bar;
  }

  function renderBarVisual(mode, text) {
    const bar = ensureSmartBarDOM();
    if (bar) bar.style.display = "none";
    return;
    const palette = {
      outbound: "linear-gradient(135deg, #d97706, #b45309)", // برتقالي: عناصر أوفلاين بانتظار الرفع والتأكيد
      inbound: "linear-gradient(135deg, #0284c7, #1d4ed8)",  // أزرق: تحديثات جديدة على السيرفر لكل الحسابات
      syncing: "linear-gradient(135deg, #334155, #0f172a)"
    };
    bar.style.background = palette[mode] || palette.inbound;
    const lbl = document.getElementById("jade-v142-sync-text");
    if (lbl) lbl.textContent = text;
    bar.style.display = "flex";
  }

  async function refreshSmartSyncBar() {
    if (!document.body || _syncing) return;
    const tok = getSessionToken();
    if (!tok) {
      renderBarVisual("hidden", "");
      return;
    }

    const pending = await getAllPending();
    if (pending.length > 0) {
      renderBarVisual("outbound", `🔄 مزامنة الآن (${pending.length} عنصر أوفلاين بانتظار الرفع والتأكيد)`);
    } else if (_inboundUpdateAvailable) {
      renderBarVisual("inbound", "⬇️ مزامنة البيانات (توجد تحديثات جديدة على السيرفر)");
    } else {
      renderBarVisual("hidden", "");
    }
  }

  async function openReceiptsModal() {
    const pending = await getAllPending();
    const localReceipts = (await getAllReceipts()).slice(0, 20);

    const old = document.getElementById("jade-v142-receipts-modal");
    if (old) old.remove();

    const modal = document.createElement("div");
    modal.id = "jade-v142-receipts-modal";
    modal.dir = "rtl";
    modal.style.cssText =
      "position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:100010;display:flex;" +
      "align-items:center;justify-content:center;padding:14px;";

    const pendingHtml = pending.length
      ? pending
          .map(
            (p) =>
              `<div style="padding:8px 10px;margin-bottom:6px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12px;">
                ⏳ <b>${p.label || p.endpoint}</b><br>
                <span style="font-size:11px;opacity:0.85;">محفوظ على الهاتف — لم يُرفع للسيرفر بعد</span>
              </div>`
          )
          .join("")
      : `<div style="padding:8px;color:#15803d;font-size:12px;font-weight:600;">✅ لا توجد أي بيانات معلقة على الهاتف.</div>`;

    const receiptsHtml = localReceipts.length
      ? localReceipts
          .map((r) => {
            const isOk = r.status === "confirmed";
            return `<div style="padding:8px 10px;margin-bottom:6px;border-radius:8px;background:${isOk ? "#f0fdf4" : "#fef2f2"};border:1px solid ${isOk ? "#bbf7d0" : "#fecaca"};color:#0f172a;font-size:12px;">
              ${isOk ? "☁️✔" : "⚠️"} <b>${r.label}</b>
              ${r.serverVerified ? '<span style="background:#166534;color:#fff;padding:1px 6px;border-radius:6px;font-size:10px;margin-right:4px;">مؤكد من SQLite</span>' : ""}
              <div style="font-size:11px;color:#475569;margin-top:3px;">
                السجل: <b>${r.serverRecordId || "-"}</b> | الوقت: ${r.confirmedAt || "-"}
              </div>
            </div>`;
          })
          .join("")
      : `<div style="padding:8px;color:#64748b;font-size:12px;">لا توجد عمليات أوفلاين مرفوعة مؤخراً على هذا الجهاز.</div>`;

    modal.innerHTML = `
      <div style="background:#ffffff;color:#0f172a;width:100%;max-width:440px;max-height:82vh;overflow-y:auto;border-radius:16px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,0.4);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="margin:0;font-size:15px;font-weight:800;">🧾 حالة المزامنة وتأكيد رفع البيانات</h3>
          <button id="jade-v142-close-modal" type="button" style="border:none;background:#e2e8f0;color:#0f172a;padding:5px 11px;border-radius:8px;font-weight:700;cursor:pointer;">إغلاق</button>
        </div>
        <div style="margin-bottom:12px;">
          <button id="jade-v142-force-sync-now" type="button" style="width:100%;border:none;background:#0284c7;color:#fff;padding:9px;border-radius:10px;font-weight:700;font-size:13px;cursor:pointer;">
            🔄 فحص ومزامنة البيانات الآن مع السيرفر
          </button>
        </div>
        <div style="font-size:12.5px;font-weight:800;margin:8px 0 6px;color:#334155;">العناصر المحفوظة أوفلاين بانتظار الرفع (${pending.length}):</div>
        ${pendingHtml}
        <div style="font-size:12.5px;font-weight:800;margin:14px 0 6px;color:#334155;">إيصالات التأكيد المستلمة من السيرفر:</div>
        ${receiptsHtml}
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById("jade-v142-close-modal").onclick = () => modal.remove();
    document.getElementById("jade-v142-force-sync-now").onclick = async () => {
      modal.remove();
      await triggerManualSmartSync();
    };
  }

  window.addEventListener("jade:session-changed", () => setTimeout(refreshSmartSyncBar, 200));
  document.addEventListener("DOMContentLoaded", () => {
    refreshSmartSyncBar();
  });

  // Expose full API (backward-compatible with v128/v129 + new v142 smart controls)
  window.JadeOfflineQueue = {
    enqueuePhoto,
    enqueueJson,
    getAllPending,
    getAllReceipts,
    flushQueue,
    isServerReachable,
    triggerManualSmartSync,
    setInboundUpdateAvailable,
    openReceiptsModal,
    refreshSmartSyncBar
  };
})();
