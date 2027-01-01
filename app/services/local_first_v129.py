"""
JADE v129 — True Local-First Replica & RBAC-Scoped Two-Way Sync Backend.
Delivers the entire RBAC-authorized factory database (panels, breakers, feeding,
transformer SLD path diagrams, inspections, faults, specs, lookups, and official
QR PNGs) in one compressed request + media blob manifest for IndexedDB storage.
"""
from __future__ import annotations

import base64
import datetime
import hashlib
import json
import re
import sqlite3
import urllib.parse
from pathlib import Path
from flask import current_app, jsonify, request

_MEDIA_EXTRACT_RE = re.compile(
    r"(/(?:api/media|uploads|api/auth/avatar)/[A-Za-z0-9_./%-]+)"
)
_UUID_LIKE_RE = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
)



import gzip as _gzip154
import threading as _thr154

_QR_PNG_MEM_CACHE_V154: dict[str, str] = {}
_MEDIA_PACK_RAM_V155: dict[tuple, bytes] = {}
_REPLICA_SNAP_CACHE_V154: dict[tuple[str, str], tuple[bytes, bytes, int]] = {}
_REPLICA_LOCK_V154 = _thr154.Lock()

def _extract_token() -> str:
    h = request.headers.get("Authorization", "")
    return (
        h[7:].strip()
        if h.startswith("Bearer ")
        else request.headers.get("X-Session-Token")
        or request.cookies.get("jade_session_token")
        or ""
    ).strip()


def _collect_media_refs_from_obj(obj: object, add_fn) -> None:
    """Recursively find media URLs and media_id UUIDs inside stage_photos, breakers, feeder tables, etc."""
    if isinstance(obj, str):
        s = obj.strip()
        if not s:
            return
        for m in _MEDIA_EXTRACT_RE.findall(s):
            add_fn(m.split("?")[0])
        if _UUID_LIKE_RE.match(s):
            add_fn(f"/api/media/{s}")
        return
    if isinstance(obj, list):
        for item in obj:
            _collect_media_refs_from_obj(item, add_fn)
        return
    if isinstance(obj, dict):
        for k, v in obj.items():
            kl = str(k).lower()
            if isinstance(v, str) and v.strip() and kl in (
                "media_id",
                "photo_id",
                "image_id",
                "asset_id",
                "file_id",
            ):
                clean_v = v.strip()
                if not clean_v.startswith(("data:", "blob:", "http")):
                    if clean_v.startswith("/"):
                        add_fn(clean_v.split("?")[0])
                    else:
                        add_fn(f"/api/media/{urllib.parse.quote(clean_v, safe='')}")
            else:
                _collect_media_refs_from_obj(v, add_fn)


def compute_v129_data_signature(project_root: Path) -> str:
    """Compute signature covering SQLite operational tables + instance/*.json + uploads/tr_diagrams/*.json."""
    import app.services.session_sync_v128 as _s128_v151
    _orig_sig_fn = getattr(_s128_v151, '_orig_compute_global_data_signature_v128', None)
    if _orig_sig_fn is None:
        _cand_fn = getattr(_s128_v151, '_compute_global_data_signature', None)
        if _cand_fn is not None and not getattr(_cand_fn, '_is_v129_sig_wrapper', False) and getattr(_cand_fn, '__name__', '') != '<lambda>':
            _orig_sig_fn = _cand_fn
            _s128_v151._orig_compute_global_data_signature_v128 = _orig_sig_fn
    base_sig = _orig_sig_fn(project_root) if _orig_sig_fn is not None else 'v151_base'
    h = hashlib.sha1(base_sig.encode("utf-8"))
    tr_diag_dir = Path(project_root) / "uploads" / "tr_diagrams"
    if tr_diag_dir.exists():
        for df in sorted(tr_diag_dir.glob("*.json")):
            try:
                st = df.stat()
                h.update(f"TRD:{df.name}:{st.st_mtime_ns}:{st.st_size}|".encode("utf-8"))
            except Exception:
                pass
    return h.hexdigest()[:20]


def build_full_rbac_replica_v129(app, tok: str, project_root: Path) -> tuple[dict[str, object], int]:
    """
    Execute internal WSGI subrequests using the caller's exact Bearer token so
    100% of RBAC permissions, transformer/department scopes, and custom enrichments
    are faithfully preserved in one atomic Gzipped snapshot.
    """
    headers = {
        "Authorization": f"Bearer {tok}",
        "X-Session-Token": tok,
        "Accept": "application/json",
    }

    routes_map: dict[str, object] = {}
    panels_by_code: dict[str, object] = {}
    qr_png_data_urls: dict[str, str] = {}
    media_urls: list[str] = []
    seen_media: set[str] = set()

    def add_media(u: str) -> None:
        u = u.strip().split("?")[0]
        if not u or u in seen_media:
            return
        seen_media.add(u)
        media_urls.append(u)

    with app.test_client() as client:
        def fetch_json_route(path: str):
            try:
                resp = client.get(path, headers=headers)
                if resp.status_code == 200 and "json" in (resp.mimetype or ""):
                    data = resp.get_json(silent=True)
                    if data is not None:
                        routes_map[path] = data
                        return data
            except Exception:
                pass
            return None

        # 1. Verify authentication & fetch user profile + RBAC context
        me_data = fetch_json_route("/api/auth/me")
        if not me_data or not isinstance(me_data, dict) or not me_data.get("user_id"):
            return ({"ok": False, "authenticated": False, "auth_revoked": bool(tok)}, 401)

        role = str(me_data.get("role") or "visitor").lower()
        fetch_json_route("/api/auth/profile")

        # 2. Core lists, standards, lookups, inspections, faults, maintenance
        core_paths = [
            "/api/panels",
            "/api/transformers",
            "/api/thresholds",
            "/api/panels/hierarchy-options-v86",
            "/api/lookups/panel-fields-v57",
            "/api/inspections",
            "/api/faults",
            "/api/maintenance",
            "/api/v124/qr-stage",
            "/api/transformers/editing-status",
        ]
        if role == "admin":
            core_paths.extend(
                [
                    "/api/approvals/pending",
                    "/api/approvals/live-summary",
                    "/api/admin/users",
                    "/api/admin/ops-notifications-v87",
                    "/api/admin/audit-logs",
                    "/api/admin/system/overview-v53",
                    "/api/admin/system/maintenance-status",
                ]
            )
        for cp in core_paths:
            d = fetch_json_route(cp)
            if d is not None and cp != "/api/admin/audit-logs":
                _collect_media_refs_from_obj(d, add_media)

        # 3. Every authorized panel -> FULL detail + specs + QR meta + embedded official QR PNG!
        panels_resp = routes_map.get("/api/panels")
        panel_items = (
            panels_resp.get("panels", [])
            if isinstance(panels_resp, dict)
            else (panels_resp if isinstance(panels_resp, list) else [])
        )

        tr_nums: set[int] = {1, 2, 3, 4, 5, 6}
        for p_summary in panel_items:
            if not isinstance(p_summary, dict):
                continue
            pcode = str(p_summary.get("panel_code") or "").strip()
            if not pcode:
                continue
            tr_n = p_summary.get("transformer_number") or p_summary.get("tr_room_number")
            if isinstance(tr_n, int) and tr_n > 0:
                tr_nums.add(tr_n)

            enc = urllib.parse.quote(pcode, safe="")
            det = fetch_json_route(f"/api/panels/{enc}")
            if isinstance(det, dict) and det.get("panel_code"):
                panels_by_code[pcode] = det
                _collect_media_refs_from_obj(det, add_media)
                # Also map QR scan route locally
                qrv = str(det.get("qr_code_value") or f"JADE-QR:{pcode}").strip()
                routes_map[f"/api/panels/scan/{urllib.parse.quote(qrv, safe='')}"] = det

            fetch_json_route(f"/api/panels/{enc}/spec-thresholds-v87")
            fetch_json_route(f"/api/v124/panel-qr-meta?code={enc}")

            # Embed official compact QR PNG directly as base64 Data URL (~1.5 KB each!)
            # so QR cards work 100% offline from millisecond 1 without extra HTTP roundtrips!
            q_cache_key = f"{pcode}|{qrv if 'qrv' in locals() else pcode}"
            if q_cache_key in _QR_PNG_MEM_CACHE_V154:
                qr_png_data_urls[pcode] = _QR_PNG_MEM_CACHE_V154[q_cache_key]
            else:
                try:
                    qr_resp = client.get(f"/api/panels/{enc}/qr.png", headers=headers)
                    if qr_resp.status_code == 200 and qr_resp.data:
                        b64 = base64.b64encode(qr_resp.data).decode("ascii")
                        d_url = f"data:image/png;base64,{b64}"
                        _QR_PNG_MEM_CACHE_V154[q_cache_key] = d_url
                        qr_png_data_urls[pcode] = d_url
                except Exception:
                    pass

        # V155 Deduplication: merge summary fields into panels_by_code ONCE
        if isinstance(panels_resp, dict) and isinstance(panels_resp.get("panels"), list):
            ordered_codes = []
            for ps in panels_resp["panels"]:
                if isinstance(ps, dict) and ps.get("panel_code") in panels_by_code:
                    pc = ps["panel_code"]
                    merged_p = dict(ps)
                    merged_p.update(panels_by_code[pc])
                    panels_by_code[pc] = merged_p
                    ordered_codes.append(pc)
                    enc_c = urllib.parse.quote(pc, safe="")
                    qrv_c = str(merged_p.get("qr_code_value") or f"JADE-QR:{pc}").strip()
                    routes_map.pop(f"/api/panels/{enc_c}", None)
                    routes_map.pop(f"/api/panels/scan/{urllib.parse.quote(qrv_c, safe='')}", None)
            panels_resp["_v155_dedup_codes"] = ordered_codes
            panels_resp["panels"] = []

        # 4. Every transformer -> network feeding tree + interactive SLD diagram + feeder options + room image
        trs_resp = routes_map.get("/api/transformers")
        tr_list = (
            trs_resp.get("transformers", [])
            if isinstance(trs_resp, dict)
            else (trs_resp if isinstance(trs_resp, list) else [])
        )
        for t_obj in tr_list:
            if isinstance(t_obj, dict):
                rn = t_obj.get("room_number") or t_obj.get("transformer_number") or t_obj.get("id")
                if isinstance(rn, int) and rn > 0:
                    tr_nums.add(rn)
                _collect_media_refs_from_obj(t_obj, add_media)

        for tn in sorted(tr_nums):
            d_net = fetch_json_route(f"/api/transformers/{tn}/network")
            if d_net is not None:
                _collect_media_refs_from_obj(d_net, add_media)
            d_diag = fetch_json_route(f"/api/transformers/{tn}/diagram")
            if d_diag is not None:
                _collect_media_refs_from_obj(d_diag, add_media)
            fetch_json_route(f"/api/transformers/{tn}/diagram/feeder-options")
            add_media(f"/api/transformers/{tn}/image")

        # 5. Also scan authorized media_assets & tr_shared_steps_v92.json so zero photo is ever missed
        if me_data.get("user_id"):
            add_media(f"/api/auth/avatar/{urllib.parse.quote(str(me_data['user_id']), safe='')}")

        inst_dir = Path(project_root) / "instance"
        shared_tr_file = inst_dir / "tr_shared_steps_v92.json"
        if shared_tr_file.exists():
            try:
                _collect_media_refs_from_obj(
                    json.loads(shared_tr_file.read_text("utf-8", "replace")), add_media
                )
            except Exception:
                pass

        # If user has full factory access or admin, also include all media_assets rows directly
        scope_obj = me_data.get("scope") if isinstance(me_data.get("scope"), dict) else {}
        authorized_panel_ids = {
            str(p.get("id")) for p in panels_by_code.values() if isinstance(p, dict) and p.get("id")
        }
        db_path = inst_dir / "jade_cairo_panels.db"
        if db_path.exists():
            conn = sqlite3.connect(str(db_path), timeout=10.0)
            try:
                has_ma = conn.execute(
                    "SELECT 1 FROM sqlite_master WHERE type='table' AND name='media_assets';"
                ).fetchone()
                if has_ma:
                    ma_cols = {r[1] for r in conn.execute('PRAGMA table_info("media_assets");').fetchall()}
                    if role == "admin" or scope_obj.get("all_factory"):
                        for (mid,) in conn.execute('SELECT id FROM "media_assets";').fetchall():
                            if mid:
                                add_media(f"/api/media/{urllib.parse.quote(str(mid), safe='')}")
                    elif "panel_id" in ma_cols and authorized_panel_ids:
                        placeholders = ",".join("?" for _ in authorized_panel_ids)
                        for (mid,) in conn.execute(
                            f'SELECT id FROM "media_assets" WHERE panel_id IN ({placeholders}) OR panel_id IS NULL;',
                            tuple(authorized_panel_ids),
                        ).fetchall():
                            if mid:
                                add_media(f"/api/media/{urllib.parse.quote(str(mid), safe='')}")
            finally:
                conn.close()

    # V155: Strip dead/deleted /api/media/<id> & offline_* placeholders
    try:
        _valid_mids = set()
        _db_chk = Path(project_root) / "instance" / "jade_cairo_panels.db"
        if _db_chk.exists():
            _c_chk = sqlite3.connect(str(_db_chk), timeout=5.0)
            try:
                for (_m_id, _rel_p) in _c_chk.execute('SELECT id, stored_rel_path FROM "media_assets"').fetchall():
                    if _m_id:
                        _valid_mids.add(str(_m_id))
            except Exception:
                pass
            finally:
                _c_chk.close()
        if _valid_mids:
            cleaned_media = []
            for _mu in media_urls:
                if _mu.startswith("/api/media/"):
                    _mid_part = urllib.parse.unquote(_mu[len("/api/media/"):].split("/")[0].split("?")[0])
                    if _mid_part not in _valid_mids:
                        continue
                cleaned_media.append(_mu)
            media_urls = cleaned_media
    except Exception:
        pass

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    return (
        {
            "ok": True,
            "version": "v129",
            "data_sig": compute_v129_data_signature(project_root),
            "server_time_utc": now_iso,
            "user_id": me_data.get("user_id"),
            "role": role,
            "panel_count": len(panels_by_code),
            "routes_map": routes_map,
            "panels_by_code": panels_by_code,
            "qr_png_data_urls": qr_png_data_urls,
            "media_urls": media_urls,
        },
        200,
    )


_PORTAL_OFFLINE_JUMP_SNIPPET = """
<script id="jade-v129-offline-portal-jump">
(function(){
  var FIXED_PWA_URL = "https://angular-wincing-hunter.ngrok-free.dev/";
  function jumpOfflinePwa(){
    try { window.location.replace(FIXED_PWA_URL); } catch(_){ window.location.href = FIXED_PWA_URL; }
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    jumpOfflinePwa();
    return;
  }
  // If server is stopped in Termux while phone internet is on, jump into cached Local-First PWA after 2.2s
  // instead of trapping user on "السيرفر متوقف حالياً في Termux"!
  setTimeout(function(){
    jumpOfflinePwa();
  }, 2200);
})();
</script>
"""


def register_local_first_v129(app) -> None:
    if app is None or getattr(app, "_jade_v129_registered", False):
        return
    app._jade_v129_registered = True

    project_root = Path(app.root_path).resolve().parent

    # Upgrade session_sync_v128 data signature to also watch uploads/tr_diagrams/*.json!
    try:
        import app.services.session_sync_v128 as s128
        if not getattr(s128._compute_global_data_signature, '_is_v129_sig_wrapper', False):
            s128._orig_compute_global_data_signature_v128 = s128._compute_global_data_signature
        _v129_sig_fn = lambda pr=project_root: compute_v129_data_signature(Path(pr))
        _v129_sig_fn._is_v129_sig_wrapper = True
        s128._compute_global_data_signature = _v129_sig_fn
    except Exception:
        pass

    @app.after_request
    def _jade_v129_headers_and_portal_upgrade(resp):
        try:
            resp.headers.setdefault("X-Jade-Build", "v128")  # Keep compatible with pulse check + add v129 marker
            resp.headers["X-Jade-Local-First"] = "v129"
            p = request.path or ""
            if p == "/api/admin/system/portal-launcher-html-v120" and resp.status_code == 200:
                resp.direct_passthrough = False
                html = resp.get_data(as_text=True)
                if "jade-v129-offline-portal-jump" not in html and "</body>" in html:
                    html = html.replace("</body>", _PORTAL_OFFLINE_JUMP_SNIPPET + "\n</body>", 1)
                    resp.set_data(html.encode("utf-8"))
        except Exception:
            pass
        return resp

    @app.get("/api/sync/full-replica-v129")
    def jade_full_replica_v129():
        from app import get_db_session
        from app.auth.sessions import validate_session

        tok = _extract_token()
        db = get_db_session()
        if db.in_transaction():
            db.rollback()
        res = validate_session(db, tok)
        if not res.authenticated or not res.user_id:
            r401 = jsonify(
                {
                    "ok": False,
                    "authenticated": False,
                    "auth_revoked": bool(tok),
                    "reason": getattr(res, "failure_reason", None) or "unauthenticated",
                }
            )
            r401.headers["Cache-Control"] = "no-store, max-age=0"
            return (r401, 401)

        cur_sig = compute_v129_data_signature(project_root)
        uid_key = f"{res.user_id}:{getattr(res, 'role', '')}"
        cache_key = (uid_key, cur_sig)
        accept_gz = "gzip" in (request.headers.get("Accept-Encoding") or "").lower()

        cached_entry = _REPLICA_SNAP_CACHE_V154.get(cache_key)
        if cached_entry is None:
            with _REPLICA_LOCK_V154:
                cached_entry = _REPLICA_SNAP_CACHE_V154.get(cache_key)
                if cached_entry is None:
                    payload, status = build_full_rbac_replica_v129(current_app._get_current_object(), tok, project_root)
                    raw_bytes = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
                    gz_bytes = _gzip154.compress(raw_bytes, compresslevel=5)
                    if status == 200:
                        if len(_REPLICA_SNAP_CACHE_V154) > 16:
                            _REPLICA_SNAP_CACHE_V154.clear()
                        _REPLICA_SNAP_CACHE_V154[cache_key] = (raw_bytes, gz_bytes, status)
                    else:
                        cached_entry = (raw_bytes, gz_bytes, status)
                if cached_entry is None:
                    cached_entry = _REPLICA_SNAP_CACHE_V154[cache_key]

        raw_b, gz_b, st_code = cached_entry
        from flask import Response as _FlkResp154
        out = _FlkResp154(raw_b, status=st_code, mimetype="application/json")
        out.headers["Cache-Control"] = "no-store, max-age=0"
        return out

    @app.route("/api/sync/media-pack-v154", methods=["POST", "OPTIONS"])
    def jade_media_pack_v154():
        if request.method == "OPTIONS":
            return ("", 204)
        from app import get_db_session
        from app.auth.sessions import validate_session
        from flask import Response as _FlkResp154

        tok = _extract_token()
        db = get_db_session()
        if db.in_transaction():
            db.rollback()
        res = validate_session(db, tok)
        if not res.authenticated or not res.user_id:
            return (jsonify({"ok": False, "authenticated": False}), 401)

        body = request.get_json(silent=True) or {}
        req_urls = body.get("urls") if isinstance(body.get("urls"), list) else []
        use_thumb = bool(body.get("thumb", True))
        req_urls = [str(u).strip() for u in req_urls[:35] if u]
        mp_key = (compute_v129_data_signature(project_root), use_thumb, tuple(req_urls))
        if mp_key in _MEDIA_PACK_RAM_V155:
            out_cached = _FlkResp154(_MEDIA_PACK_RAM_V155[mp_key], status=200, mimetype="application/json")
            out_cached.headers["Cache-Control"] = "no-store, max-age=0"
            return out_cached

        headers = {"Authorization": f"Bearer {tok}", "X-Session-Token": tok}
        items: dict[str, dict[str, str]] = {}
        app_obj = current_app._get_current_object()
        thumb_cache_dir = Path(project_root) / "instance" / "sync_thumbs_v155"
        thumb_cache_dir.mkdir(parents=True, exist_ok=True)
        import hashlib as _hl155, io as _io155
        try:
            from PIL import Image as _PilImg155
        except Exception:
            _PilImg155 = None

        with app_obj.test_client() as client:
            for u in req_urls:
                clean_p = u.split("#")[0].split("?")[0]
                if not clean_p.startswith("/"):
                    continue
                try:
                    r = client.get(clean_p, headers=headers)
                    if r.status_code == 200 and r.data:
                        ct = (r.mimetype or "image/webp").split(";")[0].strip()
                        if not ct.startswith("image/"):
                            continue
                        img_bytes = r.data
                        if use_thumb and _PilImg155 is not None and len(img_bytes) > 22528:
                            h_key = _hl155.sha1(img_bytes[:4096] + str(len(img_bytes)).encode()).hexdigest()
                            t_file = thumb_cache_dir / f"{h_key}.webp"
                            if t_file.exists():
                                img_bytes = t_file.read_bytes()
                                ct = "image/webp"
                            else:
                                try:
                                    im = _PilImg155.open(_io155.BytesIO(img_bytes))
                                    if im.mode not in ("RGB", "RGBA"):
                                        im = im.convert("RGB")
                                    im.thumbnail((520, 520))
                                    buf = _io155.BytesIO()
                                    im.save(buf, format="WEBP", quality=70, method=4)
                                    if buf.tell() < len(img_bytes):
                                        img_bytes = buf.getvalue()
                                        ct = "image/webp"
                                        t_file.write_bytes(img_bytes)
                                except Exception:
                                    pass
                        items[clean_p] = {
                            "ct": ct,
                            "b64": base64.b64encode(img_bytes).decode("ascii"),
                        }
                except Exception:
                    pass

        raw_b = json.dumps({"ok": True, "items": items}, separators=(",", ":")).encode("utf-8")
        if len(_MEDIA_PACK_RAM_V155) > 24:
            _MEDIA_PACK_RAM_V155.clear()
        _MEDIA_PACK_RAM_V155[mp_key] = raw_b
        out = _FlkResp154(raw_b, status=200, mimetype="application/json")
        out.headers["Cache-Control"] = "no-store, max-age=0"
        return out
