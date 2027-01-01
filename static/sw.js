/* ============================================================================
 * JADE TEXTILE CAIRO. ELECTRICAL PANELS. — Service Worker v147
 * - ZERO False "Server Offline" alerts: ONLY marks tunnel dead on real network
 *   disconnect OR genuine Ngrok 502/503/504 / text/html error page on /api/!
 * - Dedicated permanent MEDIA_CACHE (jade-pwa-media-v147) for panel & TR photos:
 *   0ms instant load once seen, 25s generous 4G download timeout, ignores ?token=.
 * - Atomic cross-version CORE_ASSETS rescue into LAST_GOOD_CACHE for jadestop mode.
 * ============================================================================ */
const SHELL_CACHE = "jade-pwa-shell-__CACHE_TAG__";
const LAST_GOOD_CACHE = "jade-pwa-last-good-v131";
const API_CACHE = "jade-pwa-api-v123";
const MEDIA_CACHE = "jade-pwa-media-v147";

const CORE_ASSETS = [
  "/",
  "/static/js/jade_turbo_engine_v142.js?v=v153_1798651911",
  "/manifest.json?v=123",
  "/static/img/jade_app_icon_192.png?v=123",
  "/static/img/jade_apple_touch_icon.png?v=123",
  "/static/css/jade_ui.css?v=v153_1798651911",
  "/static/css/jade_wizard.css?v=v153_1798651911",
  "/static/css/jade_cards_edit.css?v=v153_1798651911",
  "/static/css/jade_native_pro_v145.css?v=v153_1798651911",
  "/static/img/jade_cover_banner.jpg?v=123",
  "/static/js/jade_turbo_v127.js?v=v153_1798651911",
  "/static/js/jade_local_engine_v129.js?v=v153_1798651911",
  "/static/js/jade_offline_queue.js?v=v153_1798651911",
  "/static/js/jade_i18n.js?v=v153_1798651911",
  "/static/js/vendor/jsqr.min.js?v=v153_1798651911",
  "/static/js/jade_app.js?v=v153_1798651911",
  "/static/js/jade_wizard.js?v=v153_1798651911",
  "/static/js/jade_cards_edit.js?v=v153_1798651911",
  "/static/js/jade_touch_reorder.js?v=v153_1798651911",
  "/static/js/jade_rbac_ui.js?v=v153_1798651911",
  "/static/js/jade_i18n_full.js?v=v153_1798651911",
  "/static/js/jade_pwa_admin.js?v=v153_1798651911",
  "/static/js/jade_tr_sld.js?v=v153_1798651911",
  "/static/js/jade_feeder_tree_v65.js?v=v153_1798651911",
  "/static/js/jade_back_nav.js?v=v153_1798651911",
  "/static/js/jade_qr_pro_v73.js?v=v153_1798651911",
  "/static/js/jade_easy_panel_v86.js?v=v153_1798651911",
  "/static/js/jade_tr2_cascade_v135.js?v=v153_1798651911",
  "/static/js/jade_ops_specs_v87.js?v=v153_1798651911",
  "/static/js/jade_rbac_sync_v101.js?v=v153_1798651911",
  "/static/js/jade_factory_suite_v108.js?v=v153_1798651911",
  "/static/js/jade_banner_qr_v124.js?v=v153_1798651911",
  "/static/js/jade_login_msg_v126.js?v=v153_1798651911",
  "/static/js/jade_session_sync_v128.js?v=v153_1798651911",
  "/static/js/vendor/jsqr.min.js",
  "/static/img/jade_app_icon.png?v=123",
  "/static/img/jade_app_icon_512.png?v=123"
];

let _consecutiveNgrokDown = 0;
let _tunnelDeadUntil = 0;
let _warmingPromise = null;
let _swAuthTokenV149 = "";

function noteTunnelFailure() {
  _consecutiveNgrokDown += 1;
  // Require 2+ consecutive genuine tunnel-down responses before short-circuiting for 5s
  if (_consecutiveNgrokDown >= 5) {
    _tunnelDeadUntil = Date.now() + 2500;
  }
}
function markTunnelAlive() {
  _consecutiveNgrokDown = 0;
  _tunnelDeadUntil = 0;
}
function isTunnelKnownDead() {
  return (typeof navigator !== "undefined" && navigator.onLine === false) || Date.now() < _tunnelDeadUntil;
}

function isNgrokTunnelOfflinePage(pathname, resp) {
  if (!resp) return true;
  if (resp.headers && resp.headers.get("X-Jade-Build")) return false;
  if (resp.status === 502 || resp.status === 503 || resp.status === 504) return true;
  const ct = (resp.headers && resp.headers.get("content-type") || "").toLowerCase();
  // When Termux/Ngrok is stopped, Ngrok returns text/html (404 ERR_NGROK_3200) even for /api/*, .js, .css, and images!
  if ((pathname.startsWith("/api/") || pathname.endsWith(".js") || pathname.endsWith(".css")) && ct.includes("text/html")) {
    return true;
  }
  return false;
}

function isValidAssetResponse(pathname, resp, isNavigate) {
  if (!resp || !resp.ok) return false;
  const ct = (resp.headers.get("content-type") || "").toLowerCase();
  const hasJadeHdr = Boolean(resp.headers.get("X-Jade-Build"));

  if (isNavigate || pathname === "/") {
    return ct.includes("text/html") && (hasJadeHdr || !resp.headers.get("ngrok-error-code"));
  }
  if (pathname.endsWith(".css")) return ct.includes("text/css") && !ct.includes("text/html");
  if (pathname.endsWith(".js")) return (ct.includes("javascript") || ct.includes("ecmascript")) && !ct.includes("text/html");
  if (/\.(png|jpg|jpeg|webp|gif|svg|ico)$/i.test(pathname)) return ct.includes("image/") && !ct.includes("text/html");
  if (pathname.endsWith(".json")) return ct.includes("json") && !ct.includes("text/html");
  return !ct.includes("text/html") || hasJadeHdr;
}

function withNgrokBypassHeader(input) {
  try {
    const req = input instanceof Request ? input : new Request(input, { credentials: "same-origin" });
    const h = new Headers(req.headers || {});
    if (!h.has("ngrok-skip-browser-warning")) {
      h.set("ngrok-skip-browser-warning", "1");
    }
    let finalUrl = req.url;
    try {
      const u = new URL(req.url);
      if (! _swAuthTokenV149) {
        const qTok = (u.searchParams.get("token") || "").trim();
        if (qTok && qTok !== "undefined" && qTok !== "null") {
          _swAuthTokenV149 = qTok;
        }
      }
      if (isMediaImageRoute(u.pathname) && _swAuthTokenV149) {
        if (!h.has("Authorization")) {
          h.set("Authorization", "Bearer " + _swAuthTokenV149);
        }
        const curTok = (u.searchParams.get("token") || "").trim();
        if (!curTok || curTok === "undefined" || curTok === "null") {
          u.searchParams.set("token", _swAuthTokenV149);
          finalUrl = u.toString();
        }
      }
    } catch (_) {}
    return new Request(finalUrl, {
      method: req.method,
      headers: h,
      credentials: "same-origin",
      redirect: "follow"
    });
  } catch (_) {
    return input;
  }
}

function fetchWithTimeout(input, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("sw_timeout")), ms);
    fetch(withNgrokBypassHeader(input)).then(
      (res) => { clearTimeout(timer); resolve(res); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}

async function rescueExistingAssetsToGoodCache(goodCache) {
  try {
    const keys = await caches.keys();
    for (const k of keys) {
      if (k === API_CACHE || k === MEDIA_CACHE || k === SHELL_CACHE) continue;
      try {
        const oldCache = await caches.open(k);
        const reqs = await oldCache.keys();
        for (const r of reqs) {
          const u = new URL(r.url);
          if (u.origin !== self.location.origin) continue;
          if (u.pathname === "/" || u.pathname.startsWith("/static/") || u.pathname === "/manifest.json") {
            const existing = await goodCache.match(u.pathname);
            if (!existing) {
              const resp = await oldCache.match(r);
              if (resp && resp.ok) await goodCache.put(u.pathname, resp.clone());
            }
          }
        }
      } catch (_) {}
    }
  } catch (_) {}
}

async function warmAllCoreAssets() {
  if (_warmingPromise) return _warmingPromise;
  _warmingPromise = (async () => {
    const shellCache = await caches.open(SHELL_CACHE);
    const goodCache = await caches.open(LAST_GOOD_CACHE);
    let okCount = 0;

    const batchSize = 5;
    for (let i = 0; i < CORE_ASSETS.length; i += batchSize) {
      const slice = CORE_ASSETS.slice(i, i + batchSize);
      await Promise.all(
        slice.map(async (assetUrl) => {
          try {
            const u = new URL(assetUrl, self.location.origin);
            const existing = await shellCache.match(u.href);
            if (existing && isValidAssetResponse(u.pathname, existing, u.pathname === "/")) {
              await goodCache.put(u.pathname, existing.clone());
              okCount++;
              return;
            }
            const resp = await fetchWithTimeout(u.href, 12000);
            if (isValidAssetResponse(u.pathname, resp, u.pathname === "/")) {
              markTunnelAlive();
              await shellCache.put(u.href, resp.clone());
              await goodCache.put(u.pathname, resp.clone());
              if (u.pathname === "/") {
                await shellCache.put("/", resp.clone());
                await goodCache.put("/", resp.clone());
              }
              okCount++;
            }
          } catch (_) {}
        })
      );
    }

    if (okCount >= Math.max(5, CORE_ASSETS.length - 3)) {
      try {
        const clients = await self.clients.matchAll({ includeUncontrolled: true });
        for (const c of clients) {
          c.postMessage({ type: "JADE_OFFLINE_ARMOR_READY_V143", count: okCount, total: CORE_ASSETS.length });
        }
      } catch (_) {}
    }
    return okCount;
  })().finally(() => {
    _warmingPromise = null;
  });
  return _warmingPromise;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const goodCache = await caches.open(LAST_GOOD_CACHE);
      await rescueExistingAssetsToGoodCache(goodCache);
      await warmAllCoreAssets();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const goodCache = await caches.open(LAST_GOOD_CACHE);
      await rescueExistingAssetsToGoodCache(goodCache);

      const keep = new Set([SHELL_CACHE, API_CACHE, LAST_GOOD_CACHE, MEDIA_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys.map((k) => (!keep.has(k) ? caches.delete(k) : Promise.resolve()))
      );
      await self.clients.claim();
      warmAllCoreAssets().catch(() => {});
    })()
  );
});

self.addEventListener("message", (event) => {
  if (!event) return;
  if (event.data && typeof event.data === "object" && event.data.type === "JADE_SET_AUTH_TOKEN_V149") {
    _swAuthTokenV149 = String(event.data.token || "").trim();
    return;
  }
  if (event.data === "PURGE_AUTH_CACHE") {
    _swAuthTokenV149 = "";
    caches.delete(API_CACHE).catch(() => {});
  } else if (event.data === "WARM_SHELL_V118" || event.data === "WARM_SHELL_V143") {
    warmAllCoreAssets().catch(() => {});
  } else if (event.data === "FORCE_SKIP_WAITING_V118") {
    self.skipWaiting();
  }
});

function isMediaImageRoute(pathname) {
  return (
    pathname.startsWith("/api/media/") ||
    pathname.startsWith("/uploads/") ||
    (pathname.startsWith("/api/transformers/") && pathname.endsWith("/image")) ||
    pathname.startsWith("/api/auth/avatar/") ||
    pathname === "/api/qr-preview.png" ||
    pathname === "/api/v124/panel-qr.png" ||
    (pathname.startsWith("/api/panels/") && pathname.endsWith("/qr.png"))
  );
}

function canonicalCacheKey(url) {
  if (isMediaImageRoute(url.pathname)) {
    const code = url.searchParams.get("code") || url.searchParams.get("panel_code") || url.searchParams.get("qr");
    return code ? (url.pathname + "?code=" + encodeURIComponent(code)) : url.pathname;
  }
  const sp = new URLSearchParams(url.search);
  sp.delete("t");
  sp.delete("_t");
  sp.delete("token");
  sp.delete("thumb");
  const qs = sp.toString();
  return url.pathname + (qs ? "?" + qs : "");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (!req || req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. PANEL & TRANSFORMER PHOTOS / MEDIA / QRs: Instant 0ms Cache-First + 25s Reliable 4G Download!
  if (isMediaImageRoute(url.pathname)) {
    event.respondWith(
      (async () => {
        const mCache = await caches.open(MEDIA_CACHE);
        const mKey = canonicalCacheKey(url);
        const cachedImg = (await mCache.match(mKey)) || (await caches.match(mKey));
        if (cachedImg) {
          const ct = (cachedImg.headers.get("content-type") || "").toLowerCase();
          if (ct.startsWith("image/")) return cachedImg;
        }

        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          return cachedImg || new Response("", { status: 503 });
        }

        // Try up to 2 attempts with generous 25s timeout (NEVER blocked by _tunnelDeadUntil!)
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const live = await fetchWithTimeout(req, 25000);
            const ct = (live && live.headers.get("content-type") || "").toLowerCase();
            if (live && live.ok && ct.startsWith("image/")) {
              markTunnelAlive();
              mCache.put(mKey, live.clone()).catch(() => {});
              return live;
            }
            if (isNgrokTunnelOfflinePage(url.pathname, live)) {
              noteTunnelFailure();
              break;
            }
          } catch (_) {
            if (attempt === 0) await new Promise((r) => setTimeout(r, 600));
          }
        }
        return cachedImg || new Response("", { status: 503 });
      })()
    );
    return;
  }

  // 2. STATIC SHELL ASSETS (/static/... and /manifest.json): Instant 0ms Cache-First!
  if (url.pathname.startsWith("/static/") || url.pathname === "/manifest.json") {
    event.respondWith(
      (async () => {
        const shellCache = await caches.open(SHELL_CACHE);
        const goodCache = await caches.open(LAST_GOOD_CACHE);

        const exactHit = await shellCache.match(req);
        if (exactHit && isValidAssetResponse(url.pathname, exactHit, false)) {
          return exactHit;
        }

        const fallbackHit =
          (await shellCache.match(url.pathname, { ignoreSearch: true })) ||
          (await goodCache.match(url.pathname)) ||
          (await goodCache.match(url.pathname, { ignoreSearch: true })) ||
          (await caches.match(url.pathname, { ignoreSearch: true }));

        if (fallbackHit && isTunnelKnownDead()) {
          return fallbackHit;
        }

        try {
          const live = await fetchWithTimeout(req, fallbackHit ? 4000 : 14000);
          if (isValidAssetResponse(url.pathname, live, false)) {
            markTunnelAlive();
            shellCache.put(req, live.clone()).catch(() => {});
            goodCache.put(url.pathname, live.clone()).catch(() => {});
            return live;
          }
          if (isNgrokTunnelOfflinePage(url.pathname, live)) noteTunnelFailure();
        } catch (_) {}

        if (fallbackHit) return fallbackHit;
        return new Response("/* offline */", { status: 503 });
      })()
    );
    return;
  }

  // 3. HEARTBEAT & PING PROBES (10s timeout; NEVER false-trip offline on momentary 4G lag!)
  if (
    url.pathname === "/api/build-version" ||
    url.pathname === "/api/portal-ping-v120" ||
    url.pathname === "/api/portal-ping-v126.png" ||
    url.pathname === "/api/sync/pulse-v128" ||
    url.pathname === "/api/sync/turbo-heartbeat-v142"
  ) {
    event.respondWith(
      (async () => {
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          return new Response(JSON.stringify({ ok: false, offline: true, dead_tunnel: true }), {
            status: 503,
            headers: { "Content-Type": "application/json", "X-Jade-SW-Offline": "1" }
          });
        }
        try {
          const live = await fetchWithTimeout(req, 10000);
          if (live && !isNgrokTunnelOfflinePage(url.pathname, live)) {
            markTunnelAlive();
            return live;
          }
          noteTunnelFailure();
        } catch (_) {
          noteTunnelFailure();
        }
        return new Response(JSON.stringify({ ok: false, offline: true, dead_tunnel: true }), {
          status: 503,
          headers: { "Content-Type": "application/json", "X-Jade-SW-Offline": "1" }
        });
      })()
    );
    return;
  }

  // 4. API GET REQUESTS
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(API_CACHE);
        const cacheKey = canonicalCacheKey(url);
        const cached = (await cache.match(cacheKey)) || (await cache.match(url.pathname));

        if (cached && isTunnelKnownDead()) {
          return cached;
        }

        if (typeof navigator === "undefined" || navigator.onLine !== false) {
          try {
            const live = await fetchWithTimeout(req, cached ? 8000 : 15000);
            if (live && !isNgrokTunnelOfflinePage(url.pathname, live)) {
              markTunnelAlive();
              if (live.status === 200) {
                cache.put(cacheKey, live.clone()).catch(() => {});
              }
              return live;
            }
            noteTunnelFailure();
          } catch (_) {
            // Single timeout on slow 4G does NOT immediately mark tunnel dead if only 1 failure
            noteTunnelFailure();
          }
        }

        if (cached) return cached;
        return new Response(JSON.stringify({ ok: false, offline: true, dead_tunnel: true, error: "offline_no_cache" }), {
          status: 503,
          headers: { "Content-Type": "application/json", "X-Jade-SW-Offline": "1" }
        });
      })()
    );
    return;
  }

  // 5. HTML APP SHELL NAVIGATION (/)
  event.respondWith(
    (async () => {
      const shellCache = await caches.open(SHELL_CACHE);
      const goodCache = await caches.open(LAST_GOOD_CACHE);
      const isNav = req.mode === "navigate" || url.pathname === "/";

      const cachedShell = isNav
        ? ((await shellCache.match("/")) ||
           (await shellCache.match("/", { ignoreSearch: true })) ||
           (await goodCache.match("/")) ||
           (await goodCache.match("/", { ignoreSearch: true })) ||
           (await caches.match("/", { ignoreSearch: true })))
        : ((await shellCache.match(req)) ||
           (await goodCache.match(url.pathname)) ||
           (await caches.match(url.pathname, { ignoreSearch: true })));

      if (cachedShell && isTunnelKnownDead()) {
        return cachedShell;
      }

      try {
        const live = await fetchWithTimeout(req, cachedShell ? 3500 : 14000);
        if (isValidAssetResponse(isNav ? "/" : url.pathname, live, isNav)) {
          markTunnelAlive();
          if (isNav) {
            shellCache.put("/", live.clone()).catch(() => {});
            goodCache.put("/", live.clone()).catch(() => {});
            warmAllCoreAssets().catch(() => {});
          } else {
            shellCache.put(req, live.clone()).catch(() => {});
            goodCache.put(url.pathname, live.clone()).catch(() => {});
          }
          return live;
        }
        if (isNgrokTunnelOfflinePage(url.pathname, live)) noteTunnelFailure();
      } catch (_) {}

      if (cachedShell) return cachedShell;

      const html = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>JADE CAIRO PANELS</title>' +
        '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0a192f;color:#fff;font-family:system-ui,sans-serif;padding:20px}' +
        '.card{max-width:420px;width:100%;background:#112240;border-radius:18px;padding:24px;text-align:center}' +
        'button{width:100%;padding:13px;border:none;border-radius:12px;background:#0d6efd;color:#fff;font-size:16px;font-weight:700}</style>' +
        '</head><body><div class="card"><h2>JADE CAIRO PANELS</h2>' +
        '<p>افتح التطبيق مرة واحدة والسيرفر شغال لحفظ النسخة المحلية بالكامل.</p>' +
        '<button onclick="location.reload()">🔄 إعادة المحاولة الآن</button></div></body></html>';
      return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
    })()
  );
});
