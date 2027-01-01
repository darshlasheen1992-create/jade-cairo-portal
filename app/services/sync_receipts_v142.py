"""
JADE v142 — Server-Verified Sync Receipts & Idempotent Offline Mutation Guard.
Prevents duplicate offline panel/inspection/fault creation on flaky connections
and returns official SQLite-backed ACK receipts to every account.
"""
from __future__ import annotations

import datetime
import json
import sqlite3
from pathlib import Path
from flask import g, jsonify, request


def _get_db_path(project_root: Path) -> Path:
    return Path(project_root) / "instance" / "jade_cairo_panels.db"


def _init_receipts_table(db_path: Path) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=10.0)
    try:
        conn.execute("PRAGMA busy_timeout=10000;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sync_mutation_receipts_v142 (
                mutation_id TEXT PRIMARY KEY,
                user_id TEXT,
                endpoint TEXT NOT NULL,
                method TEXT NOT NULL,
                entity_label TEXT,
                server_record_id TEXT,
                status_code INTEGER NOT NULL,
                response_json TEXT,
                confirmed_at_utc TEXT NOT NULL
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS ix_sync_receipts_v142_user_time "
            "ON sync_mutation_receipts_v142 (user_id, confirmed_at_utc DESC);"
        )
        conn.commit()
    finally:
        conn.close()


def _extract_token() -> str:
    h = request.headers.get("Authorization", "")
    return (
        h[7:].strip()
        if h.startswith("Bearer ")
        else request.headers.get("X-Session-Token")
        or request.cookies.get("jade_session_token")
        or ""
    ).strip()


def _classify_endpoint(path: str) -> str:
    p = (path or "").lower()
    if "/inspections" in p:
        return "فحص لوحة"
    if "/maintenance" in p:
        return "صيانة وقائية"
    if "/faults" in p:
        return "بلاغ عطل"
    if "/diagram" in p or "/transformers" in p:
        return "مخطط محول"
    if "/media" in p or "/photo" in p or "/upload" in p:
        return "صورة مرفقة"
    if "/panels" in p:
        return "بيانات لوحة"
    return "تعديل تشغيلي"


def _extract_record_id(data: object) -> str:
    if not isinstance(data, dict):
        return ""
    for key in ("panel_code", "id", "record_id", "inspection_id", "fault_id", "media_id", "code"):
        val = data.get(key)
        if val is not None and str(val).strip():
            return str(val).strip()
    for nested_key in ("panel", "inspection", "record", "fault", "maintenance", "item", "data"):
        sub = data.get(nested_key)
        if isinstance(sub, dict):
            rid = _extract_record_id(sub)
            if rid:
                return rid
    return ""



def _exec_receipt_sql(app, db_path, sql_text, params=None, fetchone=False, fetchall=False, is_write=False):
    from sqlalchemy import text as _sa_text
    eng = (getattr(app, "extensions", None) or {}).get("jade_cairo_engine")
    if eng is not None:
        with eng.begin() as conn:
            res = conn.execute(_sa_text(sql_text), params or {})
            if fetchone:
                row = res.fetchone()
                return tuple(row) if row is not None else None
            if fetchall:
                return [tuple(r) for r in res.fetchall()]
            return None
    c = sqlite3.connect(str(db_path), timeout=8.0)
    try:
        c.execute("PRAGMA busy_timeout=8000;")
        cur = c.execute(sql_text, tuple(params.values()) if isinstance(params, dict) else (params or ()))
        if is_write:
            c.commit()
        if fetchone:
            return cur.fetchone()
        if fetchall:
            return cur.fetchall()
    finally:
        c.close()

def register_sync_receipts_v142(app) -> None:
    if app is None or getattr(app, "_jade_sync_receipts_v142_registered", False):
        return
    app._jade_sync_receipts_v142_registered = True

    project_root = Path(app.root_path).resolve().parent
    cfg_url = str(app.config.get("DATABASE_URL") or app.config.get("SQLALCHEMY_DATABASE_URI") or "")
    db_path = _get_db_path(project_root)
    if "sqlite" in cfg_url and ":memory:" not in cfg_url:
        try:
            from sqlalchemy.engine import make_url
            db_file = make_url(cfg_url).database
            if db_file:
                db_path = Path(db_file) if Path(db_file).is_absolute() else (project_root / db_file).resolve()
                db_path.parent.mkdir(parents=True, exist_ok=True)
        except Exception:
            pass
    _init_receipts_table(db_path)
    try:
        _exec_receipt_sql(app, db_path, """
            CREATE TABLE IF NOT EXISTS sync_mutation_receipts_v142 (
                mutation_id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL DEFAULT '',
                endpoint TEXT NOT NULL DEFAULT '',
                method TEXT NOT NULL DEFAULT '',
                entity_label TEXT NOT NULL DEFAULT '',
                server_record_id TEXT NOT NULL DEFAULT '',
                status_code INTEGER NOT NULL DEFAULT 200,
                response_json TEXT NOT NULL DEFAULT '{}',
                confirmed_at_utc TEXT NOT NULL DEFAULT ''
            );
        """, is_write=True)
    except Exception:
        pass

    # Exclude receipt table from triggering false data_sig changes across devices
    try:
        import app.services.session_sync_v128 as s128
        if hasattr(s128, "_IGNORED_SIG_TABLES") and isinstance(s128._IGNORED_SIG_TABLES, set):
            s128._IGNORED_SIG_TABLES.add("sync_mutation_receipts_v142")
    except Exception:
        pass

    @app.before_request
    def _jade_v142_idempotency_check():
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return None
        mut_id = (request.headers.get("X-Client-Mutation-Id") or "").strip()
        if not mut_id or not request.path.startswith("/api/"):
            return None

        g._jade_v142_mutation_id = mut_id
        try:
            row = _exec_receipt_sql(
                app, db_path,
                "SELECT status_code, response_json, server_record_id, confirmed_at_utc, entity_label "
                "FROM sync_mutation_receipts_v142 WHERE mutation_id = :mid",
                {"mid": mut_id},
                fetchone=True,
            )

            if row and row[1]:
                saved_status, saved_json, rec_id, conf_at, ent_lbl = row
                payload = json.loads(saved_json)
                if isinstance(payload, dict):
                    payload["_jade_receipt_v142"] = {
                        "confirmed": True,
                        "duplicate_prevented": True,
                        "mutation_id": mut_id,
                        "entity_label": ent_lbl or _classify_endpoint(request.path),
                        "server_record_id": rec_id or "",
                        "confirmed_at_utc": conf_at,
                    }
                resp = jsonify(payload)
                resp.status_code = int(saved_status or 200)
                resp.headers["X-Jade-Receipt-Confirmed"] = "1"
                resp.headers["X-Jade-Mutation-Id"] = mut_id
                resp.headers["X-Jade-Duplicate-Safe"] = "1"
                resp.headers["X-Jade-Idempotent-Replay"] = "1"
                return resp
        except Exception:
            pass
        return None

    @app.after_request
    def _jade_v142_attach_and_store_receipt(resp):
        mut_id = getattr(g, "_jade_v142_mutation_id", None)
        if not mut_id or resp.headers.get("X-Jade-Receipt-Confirmed") == "1":
            return resp
        if not (200 <= resp.status_code < 300):
            return resp

        try:
            if "json" not in (resp.mimetype or "").lower():
                return resp
            import gzip as _gzip
            resp.direct_passthrough = False
            raw_bytes = resp.get_data()
            was_gzip = (resp.headers.get("Content-Encoding", "").lower() == "gzip")
            if was_gzip and raw_bytes[:2] == b"\x1f\x8b":
                raw_text = _gzip.decompress(raw_bytes).decode("utf-8")
            else:
                was_gzip = False
                raw_text = raw_bytes.decode("utf-8")
            data = json.loads(raw_text) if raw_text else {}
            if not isinstance(data, dict):
                return resp

            now_utc = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
            rec_id = _extract_record_id(data)
            ent_lbl = _classify_endpoint(request.path)

            user_id = ""
            try:
                tok = _extract_token()
                if tok:
                    from app import get_db_session
                    from app.auth.sessions import validate_session
                    res = validate_session(get_db_session(), tok)
                    if res and res.authenticated and res.user_id:
                        user_id = str(res.user_id)
            except Exception:
                pass

            receipt_obj = {
                "confirmed": True,
                "duplicate_prevented": False,
                "mutation_id": mut_id,
                "entity_label": ent_lbl,
                "server_record_id": rec_id,
                "confirmed_at_utc": now_utc,
                "endpoint": request.path,
            }
            data["_jade_receipt_v142"] = receipt_obj
            updated_json = json.dumps(data, ensure_ascii=False)

            try:
                from flask import g as _fg
                if "jade_cairo_db_session" in _fg:
                    _fg.jade_cairo_db_session.commit()
            except Exception:
                pass
            _exec_receipt_sql(
                app, db_path,
                """
                INSERT OR REPLACE INTO sync_mutation_receipts_v142
                (mutation_id, user_id, endpoint, method, entity_label, server_record_id, status_code, response_json, confirmed_at_utc)
                VALUES (:mid, :uid, :ep, :mth, :lbl, :rid, :sc, :rj, :cat)
                """,
                {
                    "mid": mut_id,
                    "uid": user_id,
                    "ep": request.path,
                    "mth": request.method,
                    "lbl": ent_lbl,
                    "rid": rec_id,
                    "sc": int(resp.status_code),
                    "rj": updated_json,
                    "cat": now_utc,
                },
                is_write=True,
            )

            out_bytes = updated_json.encode("utf-8")
            if was_gzip:
                out_bytes = _gzip.compress(out_bytes, compresslevel=5)
            resp.set_data(out_bytes)
            resp.headers["Content-Length"] = str(len(out_bytes))
            resp.headers["X-Jade-Receipt-Confirmed"] = "1"
            resp.headers["X-Jade-Mutation-Id"] = mut_id
        except Exception:
            pass
        return resp

    @app.get("/api/sync/receipts-v142")
    def jade_list_sync_receipts_v142():
        from app import get_db_session
        from app.auth.sessions import validate_session

        tok = _extract_token()
        db = get_db_session()
        if db.in_transaction():
            db.rollback()
        res = validate_session(db, tok)
        if not res.authenticated or not res.user_id:
            return (jsonify({"ok": False, "authenticated": False}), 401)

        is_admin = str(getattr(res, "role", "") or "").lower() == "admin"
        conn = sqlite3.connect(str(db_path), timeout=8.0)
        conn.row_factory = sqlite3.Row
        try:
            if is_admin:
                rows = conn.execute(
                    "SELECT mutation_id, user_id, endpoint, method, entity_label, server_record_id, confirmed_at_utc "
                    "FROM sync_mutation_receipts_v142 ORDER BY confirmed_at_utc DESC LIMIT 30;"
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT mutation_id, user_id, endpoint, method, entity_label, server_record_id, confirmed_at_utc "
                    "FROM sync_mutation_receipts_v142 WHERE user_id = ? OR user_id = '' ORDER BY confirmed_at_utc DESC LIMIT 20;",
                    (str(res.user_id),),
                ).fetchall()
            items = [dict(r) for r in rows]
        finally:
            conn.close()

        out = jsonify({"ok": True, "receipts": items})
        out.headers["Cache-Control"] = "no-store, max-age=0"
        return (out, 200)
