/* ============================================================================
 * JADE_CAIRO_PANELS v142 — Continuous Session & Smart Sync Button Coordinator
 * - Never forces logout on offline technicians (100% offline launch anytime!)
 * - First-time empty replica auto-downloads immediately on login.
 * - Subsequent updates from ANY account illuminate the Smart Sync Button across
 *   all accounts so users clearly see & confirm incoming/outgoing syncs!
 * ============================================================================ */
(function () {
  "use strict";

  const LS_TOKEN = "jade_session_token";
  const LS_ME = "jade_cached_me_v128";
  const LS_SYNC = "jade_last_sync_utc";
  const LS_REPLICA_SIG = "jade_replica_sig_v129";

  let _lastActorSig = null;
  let _syncBusy = false;

  async function refreshActorProfile(tok) {
    try {
      const r = await fetch("/api/auth/me", {
        headers: {
          "Authorization": "Bearer " + tok,
          "Accept": "application/json",
          "ngrok-skip-browser-warning": "1"
        },
        cache: "no-store"
      });
      if (!r.ok) return false;
      const me = await r.json();
      if (!me || !me.user_id) return false;
      localStorage.setItem(LS_ME, JSON.stringify(me));
      if (me.server_time_utc) localStorage.setItem(LS_SYNC, me.server_time_utc);
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        const st = window.__JADE_BRIDGE__.getState();
        if (st) st.me = me;
      }
      try {
        window.dispatchEvent(new CustomEvent("jade:me-updated-v128", { detail: { me } }));
      } catch (_) {}
      return true;
    } catch (_) {
      return false;
    }
  }

  async function checkPulseAndCoordinateSync(opts = {}) {
    if (_syncBusy) return;
    const tok = localStorage.getItem(LS_TOKEN) || "";
    if (!tok) {
      if (window.JadeOfflineQueue && window.JadeOfflineQueue.refreshSmartSyncBar) {
        window.JadeOfflineQueue.refreshSmartSyncBar();
      }
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      if (window.JadeOfflineQueue && window.JadeOfflineQueue.refreshSmartSyncBar) {
        window.JadeOfflineQueue.refreshSmartSyncBar();
      }
      return;
    }

    _syncBusy = true;
    try {
      // Only auto-flush when explicitly forced (e.g. user tapped Smart Sync Button)
      if (opts.force && window.JadeOfflineQueue && typeof window.JadeOfflineQueue.flushQueue === "function") {
        try { await window.JadeOfflineQueue.flushQueue({ manual: true }); } catch (_) {}
      }

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const resp = await fetch("/api/sync/pulse-v128", {
        method: "GET",
        headers: {
          "Authorization": "Bearer " + tok,
          "X-Session-Token": tok,
          "Accept": "application/json",
          "ngrok-skip-browser-warning": "1"
        },
        cache: "no-store",
        signal: ctrl.signal
      });
      clearTimeout(timer);

      const isGenuineServer = Boolean(resp.headers && resp.headers.get("X-Jade-Build"));

      if (resp.status === 401 && isGenuineServer) {
        let errData = {};
        try { errData = await resp.json(); } catch (_) {}
        if (errData && errData.auth_revoked === true) {
          if (window.JadeLocalEngineV129) {
            await window.JadeLocalEngineV129.clearAllLocalReplica();
          }
          if (typeof window.handleLogout === "function") {
            window.handleLogout();
          }
        }
        return;
      }

      if (!resp.ok || !isGenuineServer) return;

      const pulse = await resp.json();
      if (!pulse || !pulse.ok) return;

      if (pulse.server_time_utc) {
        localStorage.setItem(LS_SYNC, pulse.server_time_utc);
      }

      const actorChanged = _lastActorSig !== null && pulse.actor_sig !== _lastActorSig;
      _lastActorSig = pulse.actor_sig;
      if (actorChanged) {
        await refreshActorProfile(tok);
      }

      const localSig = localStorage.getItem(LS_REPLICA_SIG) || "";
      const hasNoInitialReplica = !localSig;
      const serverHasNewData = Boolean(pulse.data_sig && localSig && pulse.data_sig !== localSig);

      // Case 1: First login on this device or explicit force -> pull full offline replica immediately
      if ((hasNoInitialReplica || opts.force || actorChanged) && window.JadeLocalEngineV129) {
        const okSync = await window.JadeLocalEngineV129.syncFullReplicaFromServer({
          targetSig: pulse.data_sig,
          force: Boolean(opts.force || actorChanged)
        });
        if (okSync) {
          if (window.JadeOfflineQueue && window.JadeOfflineQueue.setInboundUpdateAvailable) {
            window.JadeOfflineQueue.setInboundUpdateAvailable(false, "");
          }
          if (typeof window.jadeForceOperationalRefreshV69 === "function") {
            await window.jadeForceOperationalRefreshV69();
          }
        }
        return;
      }

      // Case 2: Device already has an offline replica, and another account updated the server ->
      // Show the Smart Sync Button to ALL accounts!
      if (window.JadeOfflineQueue && window.JadeOfflineQueue.setInboundUpdateAvailable) {
        window.JadeOfflineQueue.setInboundUpdateAvailable(serverHasNewData, pulse.data_sig || "");
      }
    } catch (_) {
    } finally {
      _syncBusy = false;
      if (window.JadeOfflineQueue && window.JadeOfflineQueue.refreshSmartSyncBar) {
        window.JadeOfflineQueue.refreshSmartSyncBar();
      }
    }
  }

  window.jadeSyncAllChangesV128 = (opts) => checkPulseAndCoordinateSync(Object.assign({ force: true }, opts || {}));

  window.addEventListener("online", () => {
    setTimeout(() => checkPulseAndCoordinateSync({ force: false }), 600);
  });

  window.addEventListener("jade:offline-flushed", () => {
    setTimeout(() => checkPulseAndCoordinateSync({ force: true }), 250);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      checkPulseAndCoordinateSync({ force: false });
    }
  });

  setInterval(() => {
    if (!document.hidden && navigator.onLine) {
      checkPulseAndCoordinateSync({ force: false });
    }
  }, 12000);

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => checkPulseAndCoordinateSync({ force: false }), 900);
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      try { navigator.serviceWorker.controller.postMessage("WARM_SHELL_V118"); } catch (_) {}
    }
  });
})();
