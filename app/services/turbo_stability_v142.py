# -*- coding: utf-8 -*-
"""
JADE_CAIRO_PANELS — v147 Ultimate Speed, Fast Photo Optimizer & Multi-Account Stability Engine
"""
from __future__ import annotations

import hashlib
import inspect
import io
import json
import os
import pathlib
import sqlite3
import threading
import time
import zlib
from collections import OrderedDict
from flask import Response, jsonify, request

JADE_BUILD_TAG = "v153_1798520789"

_LOCK = threading.RLock()
_MUTATION_SEQ = 1
_API_CACHE: "OrderedDict[tuple, tuple[float, int, bytes, bytes, str]]" = OrderedDict()
_QR_CACHE: "OrderedDict[tuple, tuple[float, bytes, str]]" = OrderedDict()
_STATIC_GZIP_CACHE: "OrderedDict[tuple[str, int], tuple[bytes, bool, str]]" = OrderedDict()
_SQLITE_TUNED = False

_MAX_API_CACHE = 512
_MAX_QR_CACHE = 450
_MAX_STATIC_CACHE = 80

_COMPRESSIBLE_MIMES = (
    "application/json",
    "text/html",
    "text/css",
    "application/javascript",
    "text/javascript",
    "image/svg+xml",
    "text/plain",
    "application/manifest+json",
)


def install_waitress_turbo_defaults_v142():
    """Upgrade waitress.serve safely using inspect.signature (16 worker threads, 200 conn limit, poll)."""
    try:
        import waitress
        if getattr(waitress.serve, "_jade_v147_wrapped", False):
            return waitress.serve
        orig_serve = waitress.serve
        sig = inspect.signature(orig_serve)
        has_varkw = any(
            p.kind == inspect.Parameter.VAR_KEYWORD for p in sig.parameters.values()
        )
        valid_params = set(sig.parameters.keys())

        def _turbo_serve(app_obj, *args, **kwargs):
            defaults = {
                "threads": 16,
                "connection_limit": 200,
                "channel_timeout": 60,
                "cleanup_interval": 15,
                "backlog": 256,
                "asyncore_use_poll": True,
            }
            for k, v in defaults.items():
                if has_varkw or k in valid_params:
                    if k == "threads":
                        try:
                            kwargs[k] = max(int(kwargs.get(k, 4)), v)
                        except Exception:
                            kwargs[k] = v
                    else:
                        kwargs.setdefault(k, v)
            return orig_serve(app_obj, *args, **kwargs)

        _turbo_serve._jade_v147_wrapped = True
        waitress.serve = _turbo_serve
        return _turbo_serve
    except Exception:
        return None


def _install_sqlite_connection_tuning() -> None:
    global _SQLITE_TUNED
    if _SQLITE_TUNED:
        return
    _SQLITE_TUNED = True

    orig_connect = sqlite3.connect

    def _tuned_connect(*args, **kwargs):
        kwargs.setdefault("timeout", 25.0)
        conn = orig_connect(*args, **kwargs)
        db_arg = str(args[0]) if args else str(kwargs.get("database", ""))
        if "mode=ro" not in db_arg:
            try:
                conn.execute("PRAGMA synchronous=NORMAL")
                conn.execute("PRAGMA busy_timeout=25000")
                conn.execute("PRAGMA temp_store=MEMORY")
                conn.execute("PRAGMA cache_size=-24576")
                conn.execute("PRAGMA mmap_size=134217728")
            except Exception:
                pass
        return conn

    sqlite3.connect = _tuned_connect

    try:
        from sqlalchemy import event
        from sqlalchemy.engine import Engine

        @event.listens_for(Engine, "connect")
        def _on_sa_connect(dbapi_conn, _conn_record):
            if isinstance(dbapi_conn, sqlite3.Connection):
                try:
                    cur = dbapi_conn.cursor()
                    cur.execute("PRAGMA journal_mode=WAL")
                    cur.execute("PRAGMA synchronous=NORMAL")
                    cur.execute("PRAGMA busy_timeout=25000")
                    cur.execute("PRAGMA temp_store=MEMORY")
                    cur.execute("PRAGMA cache_size=-32768")
                    cur.execute("PRAGMA mmap_size=134217728")
                    cur.close()
                except Exception:
                    pass
    except Exception:
        pass


def optimize_sqlite_database_v142(project_dir: pathlib.Path) -> dict:
    _install_sqlite_connection_tuning()
    db_path = project_dir / "instance" / "jade_cairo_panels.db"
    stats = {"db_exists": db_path.exists(), "indexes_checked": 0, "journal_mode": "", "synchronous": -1}
    if not db_path.exists():
        return stats

    conn = sqlite3.connect(str(db_path), timeout=25.0)
    try:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA synchronous=NORMAL")
        conn.execute("PRAGMA busy_timeout=25000")
        conn.execute("PRAGMA temp_store=MEMORY")
        conn.execute("PRAGMA cache_size=-32768")
        conn.execute("PRAGMA mmap_size=134217728")
        conn.execute("PRAGMA wal_autocheckpoint=1000")

        tables = {
            row[0]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        }

        def _cols(tbl: str) -> set[str]:
            if tbl not in tables:
                return set()
            return {r[1] for r in conn.execute(f'PRAGMA table_info("{tbl}")').fetchall()}

        index_specs = [
            ("idx_v147_panels_code", "electrical_panels", ["panel_code"]),
            ("idx_v147_panels_qr", "electrical_panels", ["qr_code"]),
            ("idx_v147_panels_tr_code", "electrical_panels", ["transformer_room", "panel_code"]),
            ("idx_v147_panels_updated", "electrical_panels", ["updated_at"]),
            ("idx_v147_sessions_tok_rev", "user_sessions", ["token", "revoked_at"]),
            ("idx_v147_sessions_uid_rev", "user_sessions", ["user_id", "revoked_at"]),
            ("idx_v148_insp_panel_created", "inspection_records", ["panel_id", "created_at"]),
            ("idx_v148_insp_status", "inspection_records", ["approval_status"]),
            ("idx_v148_maint_panel", "preventive_maintenance_records", ["panel_id", "created_at"]),
            ("idx_v147_faults_panel", "fault_reports", ["panel_id", "created_at"]),
            ("idx_v147_cr_panel", "change_requests", ["panel_id", "status"]),
            ("idx_v148_media_entity", "media_assets", ["entity_type", "entity_id"]),
            ("idx_v147_kv_updated", "app_kv_store_v128", ["updated_at"]),
        ]

        for idx_name, tbl, req_cols in index_specs:
            existing_cols = _cols(tbl)
            if existing_cols and all(c in existing_cols for c in req_cols):
                col_sql = ", ".join(f'"{c}"' for c in req_cols)
                conn.execute(f'CREATE INDEX IF NOT EXISTS "{idx_name}" ON "{tbl}" ({col_sql})')
                stats["indexes_checked"] += 1

        conn.commit()
        try:
            conn.execute("PRAGMA optimize")
            conn.execute("PRAGMA wal_checkpoint(PASSIVE)")
        except Exception:
            pass

        jm = conn.execute("PRAGMA journal_mode").fetchone()
        sy = conn.execute("PRAGMA synchronous").fetchone()
        stats["journal_mode"] = jm[0] if jm else ""
        stats["synchronous"] = sy[0] if sy else -1
    finally:
        conn.close()
    return stats


def _gzip_bytes(raw: bytes, level: int = 5) -> bytes:
    co = zlib.compressobj(level, zlib.DEFLATED, 31)
    return co.compress(raw) + co.flush()


def _make_etag(raw: bytes) -> str:
    h = hashlib.md5(raw, usedforsecurity=False).hexdigest()[:20]
    return f'W/"{h}-{len(raw)}"'


def _compute_state_fp(project_dir: pathlib.Path) -> str:
    db_dir = project_dir / "instance"
    db_mt = 0
    for fn in ("jade_cairo_panels.db-wal", "jade_cairo_panels.db"):
        fp = db_dir / fn
        try:
            st = fp.stat()
            if st.st_mtime_ns > db_mt:
                db_mt = st.st_mtime_ns + st.st_size
        except OSError:
            pass

    tr_dir = project_dir / "uploads" / "tr_diagrams"
    tr_mt = 0
    if tr_dir.is_dir():
        try:
            for entry in os.scandir(tr_dir):
                if entry.name.endswith(".json"):
                    st = entry.stat()
                    tr_mt ^= (st.st_mtime_ns + st.st_size)
        except OSError:
            pass

    return f"{_MUTATION_SEQ}:{db_mt:x}:{tr_mt:x}"


def _auth_scope_key() -> str:
    auth = request.headers.get("Authorization", "")
    tok = request.args.get("token", "")
    ck = request.cookies.get("session", "")
    raw = f"{auth}|{tok}|{ck}".encode("utf-8", "ignore")
    return hashlib.sha256(raw).hexdigest()[:20]


def _clean_query_key() -> str:
    items = [
        (k, v)
        for k, v in sorted(request.args.items())
        if k not in ("_t", "t", "_", "ts")
    ]
    return "&".join(f"{k}={v}" for k, v in items)


def _route_cache_ttl(path: str) -> float:
    """Version-invalidated RAM micro-cache TTL for read-heavy routes (instant clear on any write!)."""
    if path in (
        "/api/panels",
        "/api/transformers",
        "/api/thresholds",
        "/api/admin/thresholds",
        "/api/lookups/panel-fields-v57",
        "/api/sync/full-replica-v129",
        "/api/sync/bootstrap-fast-v142",
        "/api/v124/panel-qr-meta",
        "/api/panels/hierarchy-options-v86",
    ):
        return 45.0
    if path.startswith("/api/panels/") and not path.endswith("/qr.png"):
        # Caches individual /api/panels/<panel_code>, /api/panels/scan/<qr>, and /spec-thresholds-v87!
        return 45.0
    if path.startswith("/api/transformers/") and (
        path.endswith("/diagram")
        or path.endswith("/network")
        or path.endswith("/feeder-options")
    ):
        return 45.0
    if path == "/api/transformers/editing-status":
        return 2.5
    if path in ("/api/approvals/live-summary", "/api/admin/ops-notifications-v87"):
        return 5.0
    if path in ("/api/build-version", "/api/portal-ping-v120", "/api/health", "/api/sync/pulse-v128"):
        return 6.0
    return 0.0


def _is_qr_png_route(path: str) -> bool:
    return (
        path in ("/api/qr-preview.png", "/api/v124/panel-qr.png")
        or (path.startswith("/api/panels/") and path.endswith("/qr.png"))
    )


def _is_optimizable_media_route(path: str) -> bool:
    return (
        path.startswith("/api/media/")
        or (path.startswith("/api/transformers/") and path.endswith("/image"))
    )


def _optimize_photo_bytes_v147(raw_img: bytes, cache_file: pathlib.Path) -> tuple[bytes, str] | None:
    """Compress heavy >260KB camera photos to crisp 1280px JPEG (q=80, ~90-140KB) and cache on disk!"""
    if len(raw_img) <= 200_000:
        return None
    try:
        from PIL import Image, ImageOps
        im = Image.open(io.BytesIO(raw_img))
        im = ImageOps.exif_transpose(im)
        if im.mode not in ("RGB", "L"):
            bg = Image.new("RGB", im.size, (255, 255, 255))
            if "A" in im.getbands():
                bg.paste(im, mask=im.split()[-1])
            else:
                bg.paste(im)
            im = bg
        max_dim = 1280
        if max(im.size) > max_dim:
            im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=80, optimize=True, progressive=True)
        out_bytes = buf.getvalue()
        if out_bytes and len(out_bytes) < len(raw_img) * 0.82:
            cache_file.parent.mkdir(parents=True, exist_ok=True)
            cache_file.write_bytes(out_bytes)
            return out_bytes, "image/jpeg"
    except Exception:
        pass
    return None


def _resolve_media_asset_file_v148(project_dir: pathlib.Path, rel_p: str) -> pathlib.Path | None:
    rel_s = str(rel_p or "").strip().lstrip("/")
    if not rel_s:
        return None
    fname = pathlib.Path(rel_s).name
    candidates = [
        project_dir / rel_s,
        project_dir / "instance" / rel_s,
        project_dir / "instance" / "uploads" / rel_s,
        project_dir / "instance" / "media" / rel_s,
        project_dir / "uploads" / rel_s,
        project_dir / "static" / "uploads" / rel_s,
        pathlib.Path(str(rel_p)),
    ]
    for cand in candidates:
        try:
            if cand.is_file():
                return cand
        except OSError:
            pass
    if fname:
        for search_root in (project_dir / "instance", project_dir / "uploads"):
            if search_root.is_dir():
                for hit in search_root.rglob(fname):
                    if hit.is_file() and "media_fast_cache" not in str(hit):
                        return hit
    return None


def prewarm_media_assets_fast_cache_v148(project_dir: pathlib.Path) -> int:
    """Pre-compress all >260KB photos in media_assets (stored_rel_path) into instance/media_fast_cache_v147/."""
    count = 0
    db_file = project_dir / "instance" / "jade_cairo_panels.db"
    if not db_file.exists():
        return 0
    cache_dir = project_dir / "instance" / "media_fast_cache_v147"
    cache_dir.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(f"file:{db_file}?mode=ro", uri=True)
    try:
        tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        if "media_assets" in tables:
            cols = {r[1] for r in conn.execute('PRAGMA table_info("media_assets")').fetchall()}
            pcol = next((c for c in ("stored_rel_path", "file_path", "stored_path", "path") if c in cols), None)
            if "id" in cols and pcol:
                for mid, rel_p in conn.execute(f'SELECT id, "{pcol}" FROM media_assets').fetchall():
                    if not mid or not rel_p:
                        continue
                    slug = hashlib.sha1(f"/api/media/{mid}".encode("utf-8")).hexdigest()[:24]
                    dst = cache_dir / f"{slug}.jpg"
                    if dst.is_file():
                        count += 1
                        continue
                    src_file = _resolve_media_asset_file_v148(project_dir, str(rel_p))
                    if src_file is not None:
                        try:
                            raw_b = src_file.read_bytes()
                            if len(raw_b) > 220_000:
                                if _optimize_photo_bytes_v147(raw_b, dst):
                                    count += 1
                                else:
                                    # Still convert/store clean JPEG copy so before_request serves in <1ms
                                    from PIL import Image, ImageOps
                                    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw_b)))
                                    if im.mode not in ("RGB", "L"):
                                        bg = Image.new("RGB", im.size, (255, 255, 255))
                                        if "A" in im.getbands():
                                            bg.paste(im, mask=im.split()[-1])
                                        else:
                                            bg.paste(im)
                                        im = bg
                                    buf = io.BytesIO()
                                    im.save(buf, format="JPEG", quality=82, optimize=True, progressive=True)
                                    dst.write_bytes(buf.getvalue())
                                    count += 1
                            elif len(raw_b) > 32:
                                from PIL import Image, ImageOps
                                im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw_b)))
                                if im.mode not in ("RGB", "L"):
                                    bg = Image.new("RGB", im.size, (255, 255, 255))
                                    if "A" in im.getbands():
                                        bg.paste(im, mask=im.split()[-1])
                                    else:
                                        bg.paste(im)
                                    im = bg
                                buf = io.BytesIO()
                                im.save(buf, format="JPEG", quality=85, optimize=True, progressive=True)
                                dst.write_bytes(buf.getvalue())
                                count += 1
                        except Exception:
                            pass
    except Exception:
        pass
    finally:
        conn.close()
    return count


def bump_mutation_v142() -> None:
    global _MUTATION_SEQ
    with _LOCK:
        _MUTATION_SEQ += 1
        _API_CACHE.clear()


def register_turbo_stability_v142(app) -> None:
    """Idempotently attach v147 Ultimate Speed, Fast Photo Cache & Offline Armor to Flask app."""
    install_waitress_turbo_defaults_v142()
    if getattr(app, "_jade_v147_registered", False):
        return
    app._jade_v147_registered = True
    app._jade_v142_registered = True

    project_dir = pathlib.Path(app.root_path).resolve().parent
    media_cache_dir = project_dir / "instance" / "media_fast_cache_v147"
    media_cache_dir.mkdir(parents=True, exist_ok=True)

    try:
        optimize_sqlite_database_v142(project_dir)
        threading.Thread(target=prewarm_media_assets_fast_cache_v148, args=(project_dir,), daemon=True).start()
    except Exception:
        _install_sqlite_connection_tuning()

    @app.get("/.well-known/assetlinks.json")
    def jade_assetlinks_v147():
        al_file = project_dir / "instance" / "assetlinks_v145.json"
        if al_file.exists():
            return Response(al_file.read_bytes(), status=200, mimetype="application/json")
        return jsonify([])

    @app.get("/api/sync/turbo-heartbeat-v142")
    def turbo_heartbeat_v142():
        fp = _compute_state_fp(project_dir)
        return jsonify({
            "ok": True,
            "version": "v152",
            "build_tag": JADE_BUILD_TAG,
            "state_fp": fp,
            "ts": int(time.time() * 1000),
        })

    @app.get("/api/sync/bootstrap-fast-v142")
    def bootstrap_fast_v142():
        """Deliver all 147 panels + 6 TR diagrams + auth/me + thresholds + lookups in 1 compressed call."""
        fp = _compute_state_fp(project_dir)
        fwd_headers = {}
        if "Authorization" in request.headers:
            fwd_headers["Authorization"] = request.headers["Authorization"]
        if "Cookie" in request.headers:
            fwd_headers["Cookie"] = request.headers["Cookie"]
        tok_q = request.args.get("token", "")
        qs = f"?token={tok_q}" if tok_q else ""

        def _internal_json(sub_path: str):
            try:
                with app.test_request_context(
                    sub_path + qs,
                    method="GET",
                    headers=fwd_headers,
                    environ_base={"HTTP_X_JADE_INTERNAL_V142": "1"},
                ):
                    resp = app.full_dispatch_request()
                    if resp.status_code != 200:
                        return None, resp.status_code
                    return json.loads(resp.get_data(as_text=True)), 200
            except Exception:
                return None, 500

        panels_data, st_code = _internal_json("/api/panels")
        if st_code in (401, 403):
            return jsonify({"error": "Unauthorized"}), st_code

        me_data, _ = _internal_json("/api/auth/me")
        tr_data, _ = _internal_json("/api/transformers")
        thresh_data, _ = _internal_json("/api/thresholds")
        lookups_data, _ = _internal_json("/api/lookups/panel-fields-v57")

        diagrams = {}
        for tr_num in range(1, 7):
            d_obj, d_st = _internal_json(f"/api/transformers/{tr_num}/diagram")
            if d_st == 200 and d_obj is not None:
                diagrams[str(tr_num)] = d_obj

        payload = {
            "ok": True,
            "version": "v152",
            "build_tag": JADE_BUILD_TAG,
            "state_fp": fp,
            "ts": int(time.time() * 1000),
            "me": me_data,
            "panels": panels_data if isinstance(panels_data, list) else [],
            "transformers": tr_data if isinstance(tr_data, list) else [],
            "diagrams": diagrams,
            "thresholds": thresh_data,
            "lookups": lookups_data,
        }
        return jsonify(payload)

    @app.before_request
    def _turbo_before_request_v147():
        if request.environ.get("HTTP_X_JADE_INTERNAL_V142") == "1":
            return None

        if request.method not in ("GET", "HEAD", "OPTIONS"):
            bump_mutation_v142()
            return None

        if request.method != "GET":
            return None

        path = request.path

        # 0. Serve pre-optimized disk-cached panel photo in <1ms if already compressed!
        if path.startswith("/api/media/") and not request.args.get("raw") and not request.args.get("download"):
            _qtok = (request.args.get("token") or "").strip()
            _ahdr = (request.headers.get("Authorization") or "").strip()
            has_auth = bool((_ahdr and "undefined" not in _ahdr.lower()) or (_qtok and _qtok.lower() not in ("undefined", "null")) or request.cookies.get("session"))
            if has_auth:
                media_slug = hashlib.sha1(path.encode("utf-8")).hexdigest()[:24]
                fast_jpg = media_cache_dir / f"{media_slug}.jpg"
                if fast_jpg.is_file():
                    try:
                        img_b = fast_jpg.read_bytes()
                        etag = _make_etag(img_b)
                        if request.headers.get("If-None-Match") == etag:
                            r304 = Response(status=304)
                            r304.headers["ETag"] = etag
                            r304.headers["X-Jade-Build"] = JADE_BUILD_TAG
                            r304.headers["Cache-Control"] = "public, max-age=31536000, immutable"
                            r304.headers["X-Jade-Turbo-Skipped"] = "1"
                            return r304
                        resp = Response(img_b, status=200, mimetype="image/jpeg")
                        resp.headers["ETag"] = etag
                        resp.headers["X-Jade-Build"] = JADE_BUILD_TAG
                        resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
                        resp.headers["X-Jade-Cache"] = "MEDIA-FAST-JPG"
                        resp.headers["X-Jade-Turbo-Skipped"] = "1"
                        return resp
                    except OSError:
                        pass

        # 1. Fast QR PNG RAM cache
        if _is_qr_png_route(path):
            qkey = (path, _clean_query_key(), _auth_scope_key())
            now = time.time()
            with _LOCK:
                hit = _QR_CACHE.get(qkey)
                if hit and (now - hit[0]) < 3600.0:
                    _QR_CACHE.move_to_end(qkey)
                    png_bytes, etag = hit[1], hit[2]
                    resp = Response(png_bytes, status=200, mimetype="image/png")
                    resp.headers["ETag"] = etag
                    resp.headers["X-Jade-Build"] = JADE_BUILD_TAG
                    resp.headers["Cache-Control"] = "public, max-age=604800, stale-while-revalidate=86400"
                    resp.headers["X-Jade-Cache"] = "QR-RAM"
                    resp.headers["X-Jade-Turbo-Skipped"] = "1"
                    return resp

        # 2. Versioned Hot API RAM Micro-Cache (Always returns 200 OK pre-gzipped from RAM in 0.1ms!)
        ttl = 0.0 if path.startswith("/api/sync/") else _route_cache_ttl(path)
        if ttl > 0.0:
            fp = _compute_state_fp(project_dir)
            ckey = (fp, path, _clean_query_key(), _auth_scope_key())
            now = time.time()
            with _LOCK:
                hit = _API_CACHE.get(ckey)
                if hit and (now - hit[0]) <= ttl:
                    _API_CACHE.move_to_end(ckey)
                    _, status_code, raw_bytes, gz_bytes, etag = hit
                    accepts_gz = "gzip" in request.headers.get("Accept-Encoding", "").lower()
                    body = gz_bytes if (accepts_gz and gz_bytes) else raw_bytes
                    resp = Response(body, status=status_code, mimetype="application/json")
                    if accepts_gz and gz_bytes:
                        resp.headers["Content-Encoding"] = "gzip"
                    resp.headers["Vary"] = "Accept-Encoding"
                    resp.headers["ETag"] = etag
                    resp.headers["X-Jade-Build"] = JADE_BUILD_TAG
                    resp.headers["X-Jade-Cache"] = "API-RAM"
                    resp.headers["X-Jade-Turbo-Skipped"] = "1"
                    return resp

        # 3. Pre-Gzipped Static JS/CSS RAM Cache
        if path.startswith("/static/") and path.endswith((".js", ".css")) and app.static_folder:
            rel = path[len("/static/"):].lstrip("/")
            sf = (pathlib.Path(app.static_folder) / rel).resolve()
            static_root = pathlib.Path(app.static_folder).resolve()
            if str(sf).startswith(str(static_root)) and sf.is_file():
                try:
                    st = sf.stat()
                    skey = (str(sf), st.st_mtime_ns)
                    with _LOCK:
                        shit = _STATIC_GZIP_CACHE.get(skey)
                    if not shit:
                        raw_b = sf.read_bytes()
                        gz_b = _gzip_bytes(raw_b, level=6) if len(raw_b) >= 400 else b""
                        etag = _make_etag(raw_b)
                        is_compressed = bool(gz_b and len(gz_b) < len(raw_b))
                        shit = (gz_b if is_compressed else raw_b, is_compressed, etag)
                        with _LOCK:
                            _STATIC_GZIP_CACHE[skey] = shit
                            while len(_STATIC_GZIP_CACHE) > _MAX_STATIC_CACHE:
                                _STATIC_GZIP_CACHE.popitem(last=False)
                    payload_b, is_gz, etag = shit
                    cc = "public, max-age=31536000, immutable" if request.args.get("v") else "public, max-age=300"
                    mime = "application/javascript; charset=utf-8" if path.endswith(".js") else "text/css; charset=utf-8"
                    accepts_gz = "gzip" in request.headers.get("Accept-Encoding", "").lower()
                    if accepts_gz and is_gz:
                        resp = Response(payload_b, status=200, content_type=mime)
                        resp.headers["Content-Encoding"] = "gzip"
                    else:
                        resp = Response(sf.read_bytes(), status=200, content_type=mime)
                    resp.headers["Vary"] = "Accept-Encoding"
                    resp.headers["ETag"] = etag
                    resp.headers["X-Jade-Build"] = JADE_BUILD_TAG
                    resp.headers["Cache-Control"] = cc
                    resp.headers["X-Jade-Turbo-Skipped"] = "1"
                    return resp
                except OSError:
                    pass

        return None

    @app.after_request
    def _turbo_after_request_v147(response: Response) -> Response:
        response.headers["X-Jade-Build"] = JADE_BUILD_TAG

        if request.environ.get("HTTP_X_JADE_INTERNAL_V142") == "1":
            return response

        if request.method not in ("GET", "HEAD", "OPTIONS"):
            bump_mutation_v142()
            return response

        if response.headers.pop("X-Jade-Turbo-Skipped", None):
            return response

        path = request.path

        if path in ("/", "/sw.js", "/static/sw.js", "/manifest.json"):
            response.headers["Cache-Control"] = "no-cache, must-revalidate"
        elif _is_optimizable_media_route(path) and response.status_code == 200:
            response.headers["Cache-Control"] = "public, max-age=31536000, stale-while-revalidate=86400"
        elif path.startswith("/static/") and response.status_code == 200:
            if request.args.get("v"):
                response.headers["Cache-Control"] = "public, max-age=31536000, immutable"

        if response.status_code != 200 or request.method != "GET":
            return response

        # On-the-fly photo compression for heavy /api/media/<id> photos (even when send_file sets direct_passthrough!)
        if path.startswith("/api/media/") and not request.args.get("raw") and not request.args.get("download"):
            ctype_m = (response.content_type or "").lower()
            if ctype_m.startswith("image/") and "svg" not in ctype_m:
                try:
                    if response.status_code == 200:
                        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
                    response.direct_passthrough = False
                    raw_img = response.get_data()
                    if raw_img and len(raw_img) > 200_000:
                        media_slug = hashlib.sha1(path.encode("utf-8")).hexdigest()[:24]
                        fast_jpg = media_cache_dir / f"{media_slug}.jpg"
                        opt = _optimize_photo_bytes_v147(raw_img, fast_jpg)
                        if opt:
                            opt_bytes, opt_mime = opt
                            response.set_data(opt_bytes)
                            response.content_type = opt_mime
                            response.headers["Content-Length"] = str(len(opt_bytes))
                            response.headers["X-Jade-Photo-Opt"] = f"{len(raw_img)}->{len(opt_bytes)}"
                except Exception:
                    pass
                return response

        if _is_qr_png_route(path) and not response.direct_passthrough:
            png_bytes = response.get_data()
            if png_bytes and len(png_bytes) < 65536:
                etag = _make_etag(png_bytes)
                qkey = (path, _clean_query_key(), _auth_scope_key())
                with _LOCK:
                    _QR_CACHE[qkey] = (time.time(), png_bytes, etag)
                    while len(_QR_CACHE) > _MAX_QR_CACHE:
                        _QR_CACHE.popitem(last=False)
                response.headers["ETag"] = etag
                response.headers["Cache-Control"] = "public, max-age=604800, stale-while-revalidate=86400"
            return response

        if response.direct_passthrough:
            return response

        ctype = (response.content_type or "").lower()

        if path == "/api/sync/offline-manifest-v128" and "application/json" in ctype:
            try:
                mdata = json.loads(response.get_data(as_text=True))
                if isinstance(mdata, dict):
                    mdata["data_urls"] = [
                        "/api/sync/bootstrap-fast-v142",
                        "/api/auth/me",
                        "/api/panels",
                        "/api/transformers",
                        "/api/thresholds",
                        "/api/transformers/1/diagram",
                        "/api/transformers/2/diagram",
                        "/api/transformers/3/diagram",
                        "/api/transformers/4/diagram",
                        "/api/transformers/5/diagram",
                        "/api/transformers/6/diagram",
                    ]
                    if isinstance(mdata.get("media_urls"), list):
                        mdata["media_urls"] = [
                            u for u in mdata["media_urls"]
                            if isinstance(u, str) and "qr.png" not in u and "qr-preview.png" not in u
                        ]
                    mdata["turbo_v147"] = True
                    new_raw = json.dumps(mdata, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
                    response.set_data(new_raw)
            except Exception:
                pass

        if not any(m in ctype for m in _COMPRESSIBLE_MIMES):
            return response

        raw_bytes = response.get_data()
        if not raw_bytes:
            return response

        etag = response.headers.get("ETag") or _make_etag(raw_bytes)
        response.headers["ETag"] = etag

        gz_bytes = b""
        if len(raw_bytes) >= 512 and "Content-Encoding" not in response.headers and raw_bytes[:2] != b"\x1f\x8b":
            cand = _gzip_bytes(raw_bytes, level=5)
            if len(cand) < len(raw_bytes):
                gz_bytes = cand

        ttl = 0.0 if path.startswith("/api/sync/") else _route_cache_ttl(path)
        if ttl > 0.0 and "application/json" in ctype and len(raw_bytes) <= 6_000_000:
            fp = _compute_state_fp(project_dir)
            ckey = (fp, path, _clean_query_key(), _auth_scope_key())
            with _LOCK:
                _API_CACHE[ckey] = (time.time(), 200, raw_bytes, gz_bytes, etag)
                while len(_API_CACHE) > _MAX_API_CACHE:
                    _API_CACHE.popitem(last=False)

        accepts_gz = "gzip" in request.headers.get("Accept-Encoding", "").lower()
        if accepts_gz and gz_bytes and "Content-Encoding" not in response.headers:
            response.set_data(gz_bytes)
            response.headers["Content-Encoding"] = "gzip"
            response.headers["Content-Length"] = str(len(gz_bytes))
        response.headers["Vary"] = "Accept-Encoding"
        return response
