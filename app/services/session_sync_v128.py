"""
JADE v128 — Continuous Offline-Safe Sessions, Full Auto-Preload Offline Vault
(All Panels + All Photos without opening any panel), Two-Way Multi-Account Sync,
and SQLite Concurrency Hardening.
"""
from __future__ import annotations

import datetime
import hashlib
import json
import os
import re
import secrets
import sqlite3
import threading
import time
import urllib.parse
from pathlib import Path
from flask import jsonify, request

_JSON_LOCK = threading.RLock()
_PULSE_CACHE_LOCK = threading.Lock()
_PULSE_CACHE: dict[str, object] = {"ts": 0.0, "data_sig": ""}

CONTINUOUS_SESSION_MINUTES = 5256000  # 10 years (unlimited offline & idle continuity)

_IGNORED_SIG_TABLES = {
    "user_sessions",
    "ip_rate_limit_states",
    "login_security_states",
    "admin_pin_security_states",
    "alembic_version",
    "app_kv_store_v128",
}

_EMBEDDED_MEDIA_RE = re.compile(
    r"(/(?:api/media|uploads|api/auth/avatar)/[A-Za-z0-9_./%-]+)"
)


def get_or_create_persistent_secret_key(project_root: Path) -> str:
    env_key = os.environ.get("SECRET_KEY", "").strip()
    if len(env_key.encode("utf-8")) >= 32:
        return env_key
    inst = Path(project_root) / "instance"
    inst.mkdir(parents=True, exist_ok=True)
    key_file = inst / "secret_key_v128.txt"
    if key_file.exists():
        existing = key_file.read_text("utf-8", "replace").strip()
        if len(existing.encode("utf-8")) >= 32:
            return existing
    new_key = secrets.token_hex(32)
    tmp_file = inst / "secret_key_v128.txt.tmp"
    tmp_file.write_text(new_key, encoding="utf-8")
    try:
        os.chmod(tmp_file, 0o600)
    except Exception:
        pass
    os.replace(tmp_file, key_file)
    return new_key


def atomic_write_json_v128(filepath: Path | str, data: object, db_path: Path | None = None) -> None:
    """Thread-safe atomic JSON write (.tmp -> os.replace) + SQLite mirror backup."""
    fp = Path(filepath)
    raw = json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")
    digest = hashlib.sha256(raw).hexdigest()
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    with _JSON_LOCK:
        fp.parent.mkdir(parents=True, exist_ok=True)
        tmp = fp.with_name(fp.name + ".v128.tmp")
        with open(tmp, "wb") as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, fp)

        if db_path and db_path.exists():
            try:
                conn = sqlite3.connect(str(db_path), timeout=10.0)
                conn.execute("PRAGMA busy_timeout=10000;")
                conn.execute(
                    """
                    INSERT INTO app_kv_store_v128 (store_key, json_payload, sha256, updated_at)
                    VALUES (?, ?, ?, ?)
                    ON CONFLICT(store_key) DO UPDATE SET
                        json_payload=excluded.json_payload,
                        sha256=excluded.sha256,
                        updated_at=excluded.updated_at;
                    """,
                    (fp.name, raw.decode("utf-8"), digest, now_iso),
                )
                conn.commit()
                conn.close()
            except Exception:
                pass


def _bootstrap_db_and_heal_sessions_v128(project_root: Path) -> dict[str, object]:
    db_path = Path(project_root) / "instance" / "jade_cairo_panels.db"
    stats: dict[str, object] = {
        "healed_sessions": 0,
        "extended_sessions": 0,
        "mirrored_json": 0,
        "indexes_created": 0,
        "integrity": "skipped",
    }
    if not db_path.exists():
        return stats

    conn = sqlite3.connect(str(db_path), timeout=20.0)
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        conn.execute("PRAGMA busy_timeout=15000;")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS app_kv_store_v128 (
                store_key TEXT PRIMARY KEY,
                json_payload TEXT NOT NULL,
                sha256 TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )

        desired_indexes = [
            ("ix_v128_user_sessions_user_revoked", "user_sessions", ["user_id", "revoked_at"]),
            ("ix_v128_media_assets_panel", "media_assets", ["panel_id"]),
            ("ix_v128_inspections_panel", "inspection_records", ["panel_id"]),
            ("ix_v128_faults_panel", "fault_reports", ["panel_id"]),
            ("ix_v128_change_req_status", "change_requests", ["status"]),
            ("ix_v128_user_perms_uid", "user_permissions", ["user_id"]),
        ]
        existing_tables = {
            r[0]
            for r in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';"
            ).fetchall()
        }
        for idx_name, tbl, cols in desired_indexes:
            if tbl not in existing_tables:
                continue
            tbl_cols = {r[1] for r in conn.execute(f'PRAGMA table_info("{tbl}");').fetchall()}
            if all(c in tbl_cols for c in cols):
                col_expr = ", ".join(f'"{c}"' for c in cols)
                conn.execute(f'CREATE INDEX IF NOT EXISTS "{idx_name}" ON "{tbl}" ({col_expr});')
                stats["indexes_created"] = int(stats["indexes_created"]) + 1

        # Drop legacy single-device partial UNIQUE index on user_sessions(user_id) if present,
        # and heal at most ONE latest session per active user who has no active session.
        if "user_sessions" in existing_tables and "users" in existing_tables:
            idx_rows = conn.execute(
                "SELECT name, sql FROM sqlite_master WHERE type='index' AND tbl_name='user_sessions' AND sql IS NOT NULL;"
            ).fetchall()
            for idx_nm, idx_sql in idx_rows:
                if "UNIQUE" in idx_sql.upper() and "user_id" in idx_sql and "token_hash" not in idx_sql:
                    safe_idx = idx_nm.replace('"', '""')
                    conn.execute(f'DROP INDEX IF EXISTS "{safe_idx}";')
                    stats["dropped_single_device_index"] = idx_nm

            conn.execute(
                'CREATE INDEX IF NOT EXISTS "ix_v128_user_sessions_user_revoked" ON "user_sessions" ("user_id", "revoked_at");'
            )

            now_utc = datetime.datetime.now(datetime.timezone.utc)
            far_future = (now_utc + datetime.timedelta(days=3650)).strftime("%Y-%m-%d %H:%M:%S.%f")
            now_str = now_utc.strftime("%Y-%m-%d %H:%M:%S.%f")

            cur = conn.execute(
                "UPDATE user_sessions SET expires_at = ? WHERE revoked_at IS NULL;",
                (far_future,),
            )
            stats["extended_sessions"] = cur.rowcount

            active_uids = [
                r[0]
                for r in conn.execute(
                    """
                    SELECT u.id
                    FROM users u
                    WHERE u.status = 'active'
                      AND NOT EXISTS (
                          SELECT 1 FROM user_sessions s0
                          WHERE s0.user_id = u.id AND s0.revoked_at IS NULL
                      );
                    """
                ).fetchall()
            ]
            healed_cnt = 0
            for uid in active_uids:
                cand = conn.execute(
                    """
                    SELECT id, revocation_reason
                    FROM user_sessions
                    WHERE user_id = ?
                    ORDER BY COALESCE(last_activity_at, created_at) DESC, created_at DESC
                    LIMIT 1;
                    """,
                    (uid,),
                ).fetchone()
                if cand and cand[1] in ("idle_timeout", "replaced_by_new_login"):
                    try:
                        conn.execute(
                            """
                            UPDATE user_sessions
                            SET revoked_at = NULL,
                                revocation_reason = NULL,
                                expires_at = ?,
                                last_activity_at = ?
                            WHERE id = ?;
                            """,
                            (far_future, now_str, cand[0]),
                        )
                        healed_cnt += 1
                    except sqlite3.IntegrityError:
                        pass
            stats["healed_sessions"] = healed_cnt

        inst_dir = Path(project_root) / "instance"
        now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
        for jf in sorted(inst_dir.glob("*.json")):
            if not jf.is_file() or jf.is_symlink():
                continue
            raw_txt = jf.read_text("utf-8", "replace").strip()
            if raw_txt:
                try:
                    json.loads(raw_txt)
                    sha = hashlib.sha256(raw_txt.encode("utf-8")).hexdigest()
                    conn.execute(
                        """
                        INSERT INTO app_kv_store_v128 (store_key, json_payload, sha256, updated_at)
                        VALUES (?, ?, ?, ?)
                        ON CONFLICT(store_key) DO UPDATE SET
                            json_payload=excluded.json_payload,
                            sha256=excluded.sha256,
                            updated_at=excluded.updated_at;
                        """,
                        (jf.name, raw_txt, sha, now_iso),
                    )
                    stats["mirrored_json"] = int(stats["mirrored_json"]) + 1
                except Exception:
                    pass
            else:
                row = conn.execute(
                    "SELECT json_payload FROM app_kv_store_v128 WHERE store_key = ?;", (jf.name,)
                ).fetchone()
                if row and row[0]:
                    jf.write_text(row[0], encoding="utf-8")

        conn.commit()
        chk = conn.execute("PRAGMA quick_check;").fetchone()
        stats["integrity"] = chk[0] if chk else "ok"
    finally:
        conn.close()
    return stats


def _compute_global_data_signature(project_root: Path) -> str:
    """Fast (<1.5ms) composite signature across ALL operational DB tables & instance/*.json stores."""
    now_mono = time.monotonic()
    with _PULSE_CACHE_LOCK:
        if now_mono - float(_PULSE_CACHE["ts"]) < 1.0 and _PULSE_CACHE["data_sig"]:
            return str(_PULSE_CACHE["data_sig"])

    h = hashlib.sha1()
    inst_dir = Path(project_root) / "instance"

    if inst_dir.exists():
        for jf in sorted(inst_dir.glob("*.json")):
            try:
                st = jf.stat()
                h.update(f"J:{jf.name}:{st.st_mtime_ns}:{st.st_size}|".encode("utf-8"))
            except Exception:
                pass

    db_path = inst_dir / "jade_cairo_panels.db"
    if db_path.exists():
        try:
            conn = sqlite3.connect(str(db_path), timeout=5.0)
            conn.execute("PRAGMA busy_timeout=5000;")
            tables = [
                r[0]
                for r in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;"
                ).fetchall()
                if r[0] not in _IGNORED_SIG_TABLES
            ]
            for tbl in tables:
                safe_t = tbl.replace('"', '""')
                if tbl in ("electrical_panels", "transformer_room_maps", "change_requests"):
                    for row in conn.execute(f'SELECT * FROM "{safe_t}";'):
                        h.update((tbl + ":" + repr(row) + "|").encode("utf-8", "replace"))
                else:
                    row = conn.execute(f'SELECT COUNT(*), COALESCE(MAX(rowid), 0) FROM "{safe_t}";').fetchone()
                    h.update(f"T:{tbl}:{row[0]}:{row[1]}|".encode("utf-8"))
            conn.close()
        except Exception:
            pass

    sig = h.hexdigest()[:20]
    with _PULSE_CACHE_LOCK:
        _PULSE_CACHE["ts"] = now_mono
        _PULSE_CACHE["data_sig"] = sig
    return sig


def _compute_actor_signature(project_root: Path, user_id: str) -> str:
    """Detect live role, status, permission, or scope changes made to this account by Admin."""
    h = hashlib.sha1()
    db_path = Path(project_root) / "instance" / "jade_cairo_panels.db"
    if db_path.exists():
        try:
            conn = sqlite3.connect(str(db_path), timeout=5.0)
            conn.execute("PRAGMA busy_timeout=5000;")
            u = conn.execute(
                "SELECT role, status, must_change_password, COALESCE(updated_at, ''), COALESCE(display_name, '') FROM users WHERE id = ?;",
                (user_id,),
            ).fetchone()
            h.update(f"U:{repr(u)}|".encode("utf-8"))
            for r in conn.execute(
                "SELECT permission_key FROM user_permissions WHERE user_id = ? ORDER BY permission_key;",
                (user_id,),
            ):
                h.update(f"P:{r[0]}|".encode("utf-8"))
            for r in conn.execute(
                "SELECT scope_type, scope_value FROM user_access_scopes WHERE user_id = ? ORDER BY scope_type, scope_value;",
                (user_id,),
            ):
                h.update(f"S:{r[0]}={r[1]}|".encode("utf-8"))
            conn.close()
        except Exception:
            pass
    return h.hexdigest()[:16]


def _build_offline_manifest_v128(project_root: Path, role: str) -> dict[str, object]:
    """
    Build the complete preload catalog of ALL panels, ALL panel detail endpoints,
    ALL transformer diagrams/networks, and ALL photos/QR/DataPlate assets in the system
    so the client downloads 100% of data & photos automatically without opening any panel.
    """
    db_path = Path(project_root) / "instance" / "jade_cairo_panels.db"
    panel_codes: list[str] = []
    qr_values: list[str] = []
    tr_nums: set[int] = {1, 2, 3, 4, 5, 6}
    media_urls: list[str] = []
    seen_media: set[str] = set()

    def add_media(u: str) -> None:
        u = u.strip()
        if not u or u in seen_media:
            return
        seen_media.add(u)
        media_urls.append(u)

    if db_path.exists():
        conn = sqlite3.connect(str(db_path), timeout=10.0)
        try:
            conn.execute("PRAGMA busy_timeout=10000;")
            existing_tables = {
                r[0]
                for r in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';"
                ).fetchall()
            }

            # 1. All registered electrical panels + any embedded media paths in panel columns
            if "electrical_panels" in existing_tables:
                p_cols = [r[1] for r in conn.execute('PRAGMA table_info("electrical_panels");').fetchall()]
                has_del = "deleted_at" in p_cols
                where_sql = " WHERE deleted_at IS NULL" if has_del else ""
                for row in conn.execute(f'SELECT * FROM "electrical_panels"{where_sql};').fetchall():
                    row_map = dict(zip(p_cols, row))
                    pcode = str(row_map.get("panel_code") or "").strip()
                    if pcode:
                        panel_codes.append(pcode)
                    qrv = str(row_map.get("qr_code_value") or "").strip()
                    if qrv:
                        qr_values.append(qrv)
                    elif pcode:
                        qr_values.append(f"JADE-QR:{pcode}")
                    tr_val = row_map.get("transformer_number") or row_map.get("tr_room_number")
                    if isinstance(tr_val, int) and tr_val > 0:
                        tr_nums.add(tr_val)
                    for cell in row:
                        if isinstance(cell, str) and ("/" in cell):
                            for m in _EMBEDDED_MEDIA_RE.findall(cell):
                                add_media(m)

            # 2. All media_assets IDs -> /api/media/<id>
            if "media_assets" in existing_tables:
                m_cols = [r[1] for r in conn.execute('PRAGMA table_info("media_assets");').fetchall()]
                if "id" in m_cols:
                    for (mid,) in conn.execute('SELECT id FROM "media_assets";').fetchall():
                        if mid:
                            add_media(f"/api/media/{urllib.parse.quote(str(mid), safe='')}")

            # 3. All transformer_room_maps room numbers & embedded images
            if "transformer_room_maps" in existing_tables:
                t_cols = [r[1] for r in conn.execute('PRAGMA table_info("transformer_room_maps");').fetchall()]
                for row in conn.execute('SELECT * FROM "transformer_room_maps";').fetchall():
                    rmap = dict(zip(t_cols, row))
                    rn = rmap.get("room_number") or rmap.get("tr_number") or rmap.get("id")
                    if isinstance(rn, int) and rn > 0:
                        tr_nums.add(rn)
                    for cell in row:
                        if isinstance(cell, str) and ("/" in cell):
                            for m in _EMBEDDED_MEDIA_RE.findall(cell):
                                add_media(m)

            # 4. User avatars if any
            if "users" in existing_tables:
                for (uid,) in conn.execute("SELECT id FROM users WHERE status = 'active';").fetchall():
                    if uid:
                        add_media(f"/api/auth/avatar/{urllib.parse.quote(str(uid), safe='')}")
        finally:
            conn.close()

    # 5. Scan instance/*.json (e.g. tr_shared_steps_v92.json Data Plate / shared TR photos!)
    inst_dir = Path(project_root) / "instance"
    if inst_dir.exists():
        for jf in sorted(inst_dir.glob("*.json")):
            try:
                raw_j = jf.read_text("utf-8", "replace")
                for m in _EMBEDDED_MEDIA_RE.findall(raw_j):
                    add_media(m)
            except Exception:
                pass

    # 6. Build complete JSON GET endpoints list (core + every panel + every transformer)
    json_endpoints: list[str] = [
        "/api/auth/me",
        "/api/auth/profile",
        "/api/panels",
        "/api/transformers",
        "/api/thresholds",
        "/api/panels/hierarchy-options-v86",
        "/api/lookups/panel-fields-v57",
        "/api/inspections",
        "/api/faults",
        "/api/maintenance",
        "/api/v124/qr-stage",
    ]
    if role == "admin":
        json_endpoints.extend(
            [
                "/api/approvals/pending",
                "/api/approvals/live-summary",
                "/api/admin/users",
                "/api/admin/ops-notifications-v87",
            ]
        )

    panel_detail_endpoints: list[str] = []
    for pcode in sorted(set(panel_codes)):
        enc = urllib.parse.quote(pcode, safe="")
        detail_url = f"/api/panels/{enc}"
        panel_detail_endpoints.append(detail_url)
        json_endpoints.append(detail_url)
        json_endpoints.append(f"/api/panels/{enc}/spec-thresholds-v87")
        json_endpoints.append(f"/api/v124/panel-qr-meta?code={enc}")

        # QR PNG images for offline viewing/printing inside every panel
        add_media(f"/api/panels/{enc}/qr.png")
        add_media(f"/api/v124/panel-qr.png?code={enc}")
        add_media(f"/api/qr-preview.png?code={enc}")

    for qrv in sorted(set(qr_values)):
        enc_qr = urllib.parse.quote(qrv, safe="")
        json_endpoints.append(f"/api/panels/scan/{enc_qr}")

    for tr_n in sorted(tr_nums):
        json_endpoints.append(f"/api/transformers/{tr_n}/network")
        json_endpoints.append(f"/api/transformers/{tr_n}/diagram")
        json_endpoints.append(f"/api/transformers/{tr_n}/diagram/feeder-options")
        add_media(f"/api/transformers/{tr_n}/image")

    # Deduplicate json_endpoints preserving order
    dedup_json: list[str] = []
    seen_json: set[str] = set()
    for u in json_endpoints:
        if u not in seen_json:
            seen_json.add(u)
            dedup_json.append(u)

    return {
        "ok": True,
        "version": "v128",
        "data_sig": _compute_global_data_signature(project_root),
        "panel_count": len(set(panel_codes)),
        "panel_codes": sorted(set(panel_codes)),
        "panel_detail_endpoints": panel_detail_endpoints,
        "json_endpoints": dedup_json,
        "media_urls": media_urls,
        "server_time_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }


def _extract_request_token() -> str:
    h = request.headers.get("Authorization", "")
    return (
        h[7:].strip()
        if h.startswith("Bearer ")
        else request.headers.get("X-Session-Token")
        or request.cookies.get("jade_session_token")
        or ""
    ).strip()


def register_session_sync_v128(app) -> None:
    if app is None or getattr(app, "_jade_v128_registered", False):
        return
    app._jade_v128_registered = True

    project_root = Path(app.root_path).resolve().parent
    try:
        _bootstrap_db_and_heal_sessions_v128(project_root)
    except Exception:
        pass

    @app.after_request
    def _jade_v128_stamp_headers(resp):
        try:
            resp.headers["X-Jade-Build"] = "v128"
        except Exception:
            pass
        return resp

    @app.get("/api/sync/pulse-v128")
    def jade_sync_pulse_v128():
        from app import get_db_session
        from app.auth.sessions import validate_session

        tok = _extract_request_token()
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

        data_sig = _compute_global_data_signature(project_root)
        actor_sig = _compute_actor_signature(project_root, res.user_id)
        now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()

        out = jsonify(
            {
                "ok": True,
                "authenticated": True,
                "version": "v128",
                "user_id": res.user_id,
                "role": res.role,
                "must_change_password": bool(res.must_change_password),
                "data_sig": data_sig,
                "actor_sig": actor_sig,
                "server_time_utc": now_iso,
            }
        )
        out.headers["Cache-Control"] = "no-store, max-age=0"
        return (out, 200)

    @app.get("/api/sync/offline-manifest-v128")
    def jade_offline_manifest_v128():
        from app import get_db_session
        from app.auth.sessions import validate_session

        tok = _extract_request_token()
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

        payload = _build_offline_manifest_v128(project_root, res.role or "visitor")
        out = jsonify(payload)
        out.headers["Cache-Control"] = "no-store, max-age=0"
        return (out, 200)
