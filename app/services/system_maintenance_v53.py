"""JADE_CAIRO_PANELS v53 - Complete System Maintenance, Atomic Backup/Restore, Health & Export Engine."""
from __future__ import annotations

import csv
from datetime import datetime, timezone
import io
import json
import os
from pathlib import Path
import shutil
import sqlite3
import tempfile
import uuid
import zipfile

from flask import Response, current_app, jsonify, request, send_file
from sqlalchemy import text

from app.models.accounts import User
from app.models.operations_extended import (
    ChangeRequest,
    FaultReport,
    MediaAsset,
    OperationalAuditLog,
    PreventiveMaintenanceRecord,
    TransformerRoomMap,
)
from app.models.panels import ElectricalPanel, InspectionRecord
from app.security.admin_pin import verify_admin_pin


PROTECTED_UPLOAD_DIRS = {"avatars", "tr_diagrams", "sld", "diagrams"}
PROTECTED_UPLOAD_FILES = {".gitkeep", "profiles_meta.json"}


def _project_root() -> Path:
    return Path(current_app.root_path).resolve().parent


def _db_path(root_dir: Path | None = None) -> Path:
    root = root_dir or _project_root()
    return root / "instance" / "jade_cairo_panels.db"


def _backup_dirs(root_dir: Path | None = None) -> list[Path]:
    root = root_dir or _project_root()
    dirs: list[Path] = []
    sd_dl = Path("/sdcard/Download")
    if sd_dl.exists():
        sd_bkp = sd_dl / "JADE_PROJECT_BACKUPS"
        try:
            sd_bkp.mkdir(parents=True, exist_ok=True)
            dirs.append(sd_bkp)
        except Exception:
            pass
    internal_bkp = root / "backups"
    internal_bkp.mkdir(parents=True, exist_ok=True)
    dirs.append(internal_bkp)
    return dirs


def _primary_backup_dir(root_dir: Path | None = None) -> Path:
    return _backup_dirs(root_dir)[0]


def _auto_cfg_path(root_dir: Path | None = None) -> Path:
    root = root_dir or _project_root()
    inst = root / "instance"
    inst.mkdir(parents=True, exist_ok=True)
    return inst / "auto_backup_config.json"


def _load_auto_cfg(root_dir: Path | None = None) -> dict:
    p = _auto_cfg_path(root_dir)
    default = {
        "enabled": False,
        "interval_hours": 24,
        "keep_count": 7,
        "last_auto_backup_at": None,
    }
    if not p.exists():
        return default
    try:
        loaded = json.loads(p.read_text("utf-8"))
        if isinstance(loaded, dict):
            default.update(loaded)
    except Exception:
        pass
    default["enabled"] = bool(default.get("enabled", False))
    try:
        default["interval_hours"] = max(1, int(default.get("interval_hours", 24)))
    except Exception:
        default["interval_hours"] = 24
    try:
        default["keep_count"] = max(2, min(60, int(default.get("keep_count", 7))))
    except Exception:
        default["keep_count"] = 7
    return default


def _save_auto_cfg(cfg: dict, root_dir: Path | None = None) -> dict:
    clean = {
        "enabled": bool(cfg.get("enabled", False)),
        "interval_hours": max(1, int(cfg.get("interval_hours", 24))),
        "keep_count": max(2, min(60, int(cfg.get("keep_count", 7)))),
        "last_auto_backup_at": cfg.get("last_auto_backup_at"),
    }
    _auto_cfg_path(root_dir).write_text(json.dumps(clean, ensure_ascii=False, indent=2), "utf-8")
    return clean


def _is_protected_upload(f: Path, uploads_dir: Path) -> bool:
    if f.name in PROTECTED_UPLOAD_FILES or f.suffix.lower() == ".json":
        return True
    try:
        rel = f.relative_to(uploads_dir)
        if any(part in PROTECTED_UPLOAD_DIRS for part in rel.parts):
            return True
    except Exception:
        pass
    return False


def _filter_safe_orphans(orphans: list[Path], uploads_dir: Path) -> list[Path]:
    return [f for f in orphans if f.exists() and not _is_protected_upload(f, uploads_dir)]


def _check_pin(db, admin_user_id: str) -> tuple[bool, str]:
    payload = request.get_json(silent=True) or {}
    pin = str(
        payload.get("admin_pin")
        or request.form.get("admin_pin")
        or request.headers.get("X-Admin-Pin")
        or ""
    ).strip()
    if not pin:
        return (False, "admin_pin_required")
    res = verify_admin_pin(db, admin_id=admin_user_id, pin=pin)
    ok = res[0] if isinstance(res, tuple) else bool(res)
    if not ok:
        err = res[1] if (isinstance(res, tuple) and len(res) > 1) else "invalid_admin_pin"
        return (False, str(err))
    return (True, "")


def _log_audit(db, actor_user_id: str, action: str, entity_id: str, details: str) -> None:
    try:
        db.add(
            OperationalAuditLog(
                id=str(uuid.uuid4()),
                actor_user_id=actor_user_id,
                action=action,
                entity_type="system",
                entity_id=entity_id,
                details=details[:950],
                ip_address=request.remote_addr if request else None,
            )
        )
        db.commit()
    except Exception:
        db.rollback()


def _create_backup_archive(
    db,
    *,
    mode: str = "data",
    prefix: str = "JADE_BACKUP",
    root_dir: Path | None = None,
) -> Path:
    """Create an atomic WAL-consistent SQLite + uploads backup archive."""
    root = root_dir or _project_root()
    live_db = _db_path(root)
    target_dir = _primary_backup_dir(root)
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    tag = "FULL" if mode == "full_project" else ("SAFETY" if "SAFETY" in prefix or "RESET" in prefix else "DATA")
    out_zip = target_dir / f"{prefix}_{tag}_{ts}.zip"
    if out_zip.exists():
        out_zip = target_dir / f"{prefix}_{tag}_{ts}_{uuid.uuid4().hex[:4]}.zip"

    panels_cnt = 0
    insp_cnt = 0
    media_cnt = 0
    try:
        panels_cnt = db.query(ElectricalPanel).count()
        insp_cnt = db.query(InspectionRecord).count()
        media_cnt = db.query(MediaAsset).count()
    except Exception:
        pass

    with tempfile.TemporaryDirectory(prefix="jade_bkp_") as tmpdir:
        snap_db = Path(tmpdir) / "jade_cairo_panels.db"
        if live_db.exists():
            src_con = sqlite3.connect(str(live_db))
            dst_con = sqlite3.connect(str(snap_db))
            try:
                src_con.backup(dst_con)
            finally:
                dst_con.close()
                src_con.close()

        manifest = {
            "app": "JADE_CAIRO_PANELS",
            "schema_version": "v53",
            "mode": mode,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "panels_count": panels_cnt,
            "inspections_count": insp_cnt,
            "media_records_count": media_cnt,
        }
        manifest_path = Path(tmpdir) / "jade_backup_manifest.json"
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), "utf-8")

        skip_parts = {
            "backups",
            ".git",
            "__pycache__",
            ".pytest_cache",
            ".dart_tool",
            "build",
            ".venvs",
            "venv",
        }
        db_skip_names = {
            "jade_cairo_panels.db",
            "jade_cairo_panels.db-wal",
            "jade_cairo_panels.db-shm",
        }

        with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as zf:
            zf.write(manifest_path, arcname="jade_backup_manifest.json")
            if snap_db.exists():
                zf.write(snap_db, arcname="instance/jade_cairo_panels.db")

            if mode == "full_project":
                for p in root.rglob("*"):
                    if not p.is_file():
                        continue
                    rel = p.relative_to(root)
                    if any(part in skip_parts for part in rel.parts):
                        continue
                    if rel.parts[:1] == ("instance",) and p.name in db_skip_names:
                        continue
                    zf.write(p, arcname=rel.as_posix())
            else:
                inst_dir = root / "instance"
                if inst_dir.exists():
                    for p in inst_dir.rglob("*"):
                        if p.is_file() and p.name not in db_skip_names:
                            rel = p.relative_to(root)
                            zf.write(p, arcname=rel.as_posix())
                up_dir = root / "uploads"
                if up_dir.exists():
                    for p in up_dir.rglob("*"):
                        if p.is_file():
                            rel = p.relative_to(root)
                            zf.write(p, arcname=rel.as_posix())

    return out_zip


def _list_saved_backups(root_dir: Path | None = None) -> list[dict]:
    root = root_dir or _project_root()
    seen_names: set[str] = set()
    items: list[dict] = []
    for bdir in _backup_dirs(root):
        loc = "sdcard" if str(bdir).startswith("/sdcard") else "internal"
        if not bdir.exists():
            continue
        for f in bdir.glob("*.zip"):
            if not f.is_file() or f.name in seen_names:
                continue
            seen_names.add(f.name)
            st = f.stat()
            upper = f.name.upper()
            if "PRE_RESTORE" in upper or "SAFETY" in upper or "BEFORE_RESET" in upper:
                kind = "safety"
            elif "AUTO" in upper:
                kind = "auto"
            elif "FULL" in upper or "ADMIN_BACKUP" in upper:
                kind = "full"
            else:
                kind = "data"
            items.append(
                {
                    "filename": f.name,
                    "location": loc,
                    "path_dir": str(bdir),
                    "kind": kind,
                    "size_kb": round(st.st_size / 1024.0, 1),
                    "size_mb": round(st.st_size / 1048576.0, 2),
                    "mtime": st.st_mtime,
                    "created_at": datetime.fromtimestamp(st.st_mtime).strftime("%Y-%m-%d %H:%M:%S"),
                }
            )
    items.sort(key=lambda x: x["mtime"], reverse=True)
    for it in items:
        it.pop("mtime", None)
    return items


def _resolve_backup_file(filename: str, root_dir: Path | None = None) -> Path | None:
    clean_name = Path(filename or "").name
    if not clean_name or clean_name != filename or not clean_name.lower().endswith(".zip"):
        return None
    for bdir in _backup_dirs(root_dir):
        cand = (bdir / clean_name).resolve()
        if cand.parent == bdir.resolve() and cand.is_file():
            return cand
    return None


def _maybe_run_scheduled_backup(db, root_dir: Path | None = None) -> None:
    root = root_dir or _project_root()
    cfg = _load_auto_cfg(root)
    if not cfg.get("enabled"):
        return
    now = datetime.now(timezone.utc)
    last_raw = cfg.get("last_auto_backup_at")
    due = True
    if last_raw:
        try:
            last_dt = datetime.fromisoformat(str(last_raw))
            if last_dt.tzinfo is None:
                last_dt = last_dt.replace(tzinfo=timezone.utc)
            elapsed_h = (now - last_dt).total_seconds() / 3600.0
            due = elapsed_h >= float(cfg.get("interval_hours", 24))
        except Exception:
            due = True
    if not due:
        return
    try:
        _create_backup_archive(db, mode="data", prefix="JADE_AUTO_BACKUP", root_dir=root)
        cfg["last_auto_backup_at"] = now.isoformat()
        _save_auto_cfg(cfg, root)
        keep = max(2, int(cfg.get("keep_count", 7)))
        for bdir in _backup_dirs(root):
            autos = sorted(bdir.glob("JADE_AUTO_BACKUP_*.zip"), key=lambda p: p.stat().st_mtime, reverse=True)
            for old_f in autos[keep:]:
                try:
                    old_f.unlink()
                except Exception:
                    pass
    except Exception:
        pass


def _restore_from_zip_path(db, zip_path: Path, actor_user_id: str, root_dir: Path | None = None) -> tuple[bool, int, dict]:
    root = root_dir or _project_root()
    if not zipfile.is_zipfile(zip_path):
        return (False, 400, {"error": "invalid_zip_archive"})

    with tempfile.TemporaryDirectory(prefix="jade_restore_") as tmpdir:
        tmp = Path(tmpdir)
        with zipfile.ZipFile(zip_path, "r") as zf:
            names = zf.namelist()
            db_member = None
            for cand in ("instance/jade_cairo_panels.db", "jade_cairo_panels.db"):
                if cand in names:
                    db_member = cand
                    break
            if not db_member:
                for n in names:
                    if n.endswith("/jade_cairo_panels.db"):
                        db_member = n
                        break
            if not db_member:
                return (False, 400, {"error": "backup_missing_database_file"})

            extracted_db = tmp / "candidate.db"
            extracted_db.write_bytes(zf.read(db_member))

            # Validate SQLite integrity & essential tables before touching live system
            chk_con = sqlite3.connect(str(extracted_db))
            try:
                integ = chk_con.execute("PRAGMA integrity_check").fetchone()
                if not integ or str(integ[0]).lower() != "ok":
                    return (False, 400, {"error": "corrupt_backup_database"})
                tbls = {
                    r[0]
                    for r in chk_con.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
                }
                if "users" not in tbls or "electrical_panels" not in tbls:
                    return (False, 400, {"error": "incompatible_database_schema"})
                restored_panels = chk_con.execute("SELECT COUNT(*) FROM electrical_panels").fetchone()[0]
                restored_users = chk_con.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            finally:
                chk_con.close()

            # Take an automatic pre-restore safety snapshot first
            safety_zip = _create_backup_archive(
                db, mode="data", prefix="JADE_PRE_RESTORE_SAFETY", root_dir=root
            )

            # Close active SQLAlchemy session & pooled connections before overwriting DB
            bind = None
            try:
                bind = db.get_bind()
            except Exception:
                pass
            try:
                db.close()
            except Exception:
                pass
            if bind is not None:
                try:
                    bind.dispose()
                except Exception:
                    pass

            live_db = _db_path(root)
            live_db.parent.mkdir(parents=True, exist_ok=True)
            src_con = sqlite3.connect(str(extracted_db))
            dst_con = sqlite3.connect(str(live_db))
            try:
                src_con.backup(dst_con)
            finally:
                dst_con.close()
                src_con.close()

            # Restore uploads/ and non-DB instance/*.json files safely (preventing path traversal)
            restored_media_files = 0
            root_resolved = root.resolve()
            for member in zf.infolist():
                if member.is_dir():
                    continue
                norm_name = member.filename.replace("\\", "/").lstrip("/")
                if ".." in Path(norm_name).parts:
                    continue
                is_upload = norm_name.startswith("uploads/")
                is_inst_json = (
                    norm_name.startswith("instance/")
                    and norm_name.lower().endswith(".json")
                    and Path(norm_name).name != "auto_backup_config.json"
                )
                if not (is_upload or is_inst_json):
                    continue
                dest = (root_resolved / norm_name).resolve()
                if not str(dest).startswith(str(root_resolved) + os.sep):
                    continue
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(zf.read(member.filename))
                if is_upload:
                    restored_media_files += 1

    _log_audit(
        db,
        actor_user_id,
        "restore_system_backup",
        zip_path.name,
        f"Restored DB ({restored_panels} panels, {restored_users} users) & {restored_media_files} upload files; safety={safety_zip.name}",
    )
    return (
        True,
        200,
        {
            "ok": True,
            "restored_from": zip_path.name,
            "safety_backup": safety_zip.name,
            "restored_panels": restored_panels,
            "restored_users": restored_users,
            "restored_upload_files": restored_media_files,
        },
    )


def register_v53_maintenance_routes(api_bp, _db_fn, _actor_fn, _scan_orphan_fn) -> None:
    """Attach v53 System Maintenance & Backup endpoints idempotently to api_bp."""
    if getattr(api_bp, "_jade_v53_maint_registered", False):
        return
    api_bp._jade_v53_maint_registered = True

    def _require_admin(allow_query_token: bool = False):
        db = _db_fn()
        if allow_query_token and not request.headers.get("Authorization"):
            q_tok = (request.args.get("token") or "").strip()
            if q_tok:
                from app.auth.sessions import validate_session
                from app.security.service import load_actor_context

                sess = validate_session(db, q_tok)
                if sess is not None:
                    actor = load_actor_context(db, sess.user_id)
                    if actor and actor.role == "admin":
                        return db, actor, None
                return db, None, (jsonify({"error": "unauthorized"}), 401)
        actor, err = _actor_fn(db)
        if err:
            return db, None, err
        if actor.role != "admin":
            return db, None, (jsonify({"error": "admin_only"}), 403)
        return db, actor, None

    @api_bp.get("/admin/system/overview-v53")
    def admin_system_overview_v53():
        db, actor, err = _require_admin()
        if err:
            return err

        root = _project_root()
        _maybe_run_scheduled_backup(db, root)

        live_db = _db_path(root)
        db_bytes = 0
        for suffix in ("", "-wal", "-shm"):
            p = Path(str(live_db) + suffix)
            if p.exists():
                db_bytes += p.stat().st_size

        integrity_status = "unknown"
        if live_db.exists():
            con = sqlite3.connect(str(live_db))
            try:
                row = con.execute("PRAGMA integrity_check").fetchone()
                integrity_status = str(row[0]) if row else "unknown"
            except Exception as exc:
                integrity_status = f"error: {exc}"
            finally:
                con.close()

        panels = db.query(ElectricalPanel).all()
        archived_cnt = sum(1 for p in panels if bool((p.stage_photos or {}).get("is_archived")))
        active_cnt = len(panels) - archived_cnt
        unassigned = [
            {"panel_code": p.panel_code, "name": p.name or ""}
            for p in panels
            if p.transformer_number is None and not bool((p.stage_photos or {}).get("is_archived"))
        ]

        uploads_dir, raw_orphans, up_cnt, up_bytes = _scan_orphan_fn(db)
        safe_orphans = _filter_safe_orphans(raw_orphans, uploads_dir)
        orphan_kb = round(sum(f.stat().st_size for f in safe_orphans) / 1024.0, 1)

        try:
            du = shutil.disk_usage(root)
            disk_free_gb = round(du.free / (1024**3), 2)
            disk_total_gb = round(du.total / (1024**3), 2)
        except Exception:
            disk_free_gb = 0.0
            disk_total_gb = 0.0

        backups = _list_saved_backups(root)
        auto_cfg = _load_auto_cfg(root)

        return (
            jsonify(
                {
                    "ok": True,
                    "version": "v53",
                    "integrity": integrity_status,
                    "db_size_kb": round(db_bytes / 1024.0, 1),
                    "db_size_mb": round(db_bytes / 1048576.0, 2),
                    "disk_free_gb": disk_free_gb,
                    "disk_total_gb": disk_total_gb,
                    "total_panels": len(panels),
                    "active_panels": active_cnt,
                    "archived_panels": archived_cnt,
                    "unassigned_panels": unassigned,
                    "inspections_count": db.query(InspectionRecord).count(),
                    "faults_count": db.query(FaultReport).count(),
                    "pm_count": db.query(PreventiveMaintenanceRecord).count(),
                    "users_count": db.query(User).count(),
                    "audit_count": db.query(OperationalAuditLog).count(),
                    "tr_maps_count": db.query(TransformerRoomMap).count(),
                    "registered_media_count": db.query(MediaAsset).count(),
                    "uploads_file_count": up_cnt,
                    "uploads_size_mb": round(up_bytes / 1048576.0, 2),
                    "orphan_count": len(safe_orphans),
                    "orphan_size_kb": orphan_kb,
                    "orphan_files": [f.name for f in safe_orphans[:20]],
                    "backup_dir": str(_primary_backup_dir(root)),
                    "backups": backups[:30],
                    "auto_backup": auto_cfg,
                }
            ),
            200,
        )

    @api_bp.post("/admin/system/backup-create-v53")
    def admin_backup_create_v53():
        db, actor, err = _require_admin()
        if err:
            return err
        payload = request.get_json(silent=True) or {}
        mode = "full_project" if payload.get("mode") == "full_project" else "data"
        out_zip = _create_backup_archive(db, mode=mode, prefix="JADE_BACKUP")
        sz_mb = round(out_zip.stat().st_size / 1048576.0, 2)
        sz_kb = round(out_zip.stat().st_size / 1024.0, 1)
        _log_audit(
            db,
            actor.user_id,
            "create_system_backup",
            out_zip.name,
            f"Created {mode} backup ({sz_mb} MB) at {out_zip.parent}",
        )
        return (
            jsonify(
                {
                    "ok": True,
                    "filename": out_zip.name,
                    "saved_dir": str(out_zip.parent),
                    "mode": mode,
                    "size_mb": sz_mb,
                    "size_kb": sz_kb,
                    "download_url": f"/api/admin/system/backups/{out_zip.name}/download",
                }
            ),
            200,
        )

    @api_bp.get("/admin/system/backups/<filename>/download")
    def admin_backup_download_v53(filename: str):
        db, actor, err = _require_admin(allow_query_token=True)
        if err:
            return err
        fpath = _resolve_backup_file(filename)
        if fpath is None:
            return (jsonify({"error": "backup_not_found"}), 404)
        return send_file(
            fpath,
            mimetype="application/zip",
            as_attachment=True,
            download_name=fpath.name,
        )

    @api_bp.delete("/admin/system/backups/<filename>")
    def admin_backup_delete_v53(filename: str):
        db, actor, err = _require_admin()
        if err:
            return err
        pin_ok, pin_err = _check_pin(db, actor.user_id)
        if not pin_ok:
            return (jsonify({"error": pin_err}), 403)
        fpath = _resolve_backup_file(filename)
        if fpath is None:
            return (jsonify({"error": "backup_not_found"}), 404)
        fpath.unlink()
        _log_audit(db, actor.user_id, "delete_system_backup", filename, f"Deleted backup archive {filename}")
        return (jsonify({"ok": True, "deleted": filename}), 200)

    @api_bp.post("/admin/system/restore-v53")
    def admin_backup_restore_v53():
        db, actor, err = _require_admin()
        if err:
            return err
        pin_ok, pin_err = _check_pin(db, actor.user_id)
        if not pin_ok:
            return (jsonify({"error": pin_err}), 403)

        if "file" in request.files and request.files["file"].filename:
            up_file = request.files["file"]
            with tempfile.TemporaryDirectory(prefix="jade_up_rest_") as tmpdir:
                safe_name = Path(up_file.filename).name or "uploaded_backup.zip"
                tmp_zip = Path(tmpdir) / safe_name
                up_file.save(tmp_zip)
                ok, code, body = _restore_from_zip_path(db, tmp_zip, actor.user_id)
                return (jsonify(body), code)

        payload = request.get_json(silent=True) or {}
        fname = str(payload.get("filename") or "").strip()
        fpath = _resolve_backup_file(fname)
        if fpath is None:
            return (jsonify({"error": "backup_not_found"}), 404)
        ok, code, body = _restore_from_zip_path(db, fpath, actor.user_id)
        return (jsonify(body), code)

    @api_bp.post("/admin/system/auto-backup-config-v53")
    def admin_auto_backup_cfg_v53():
        db, actor, err = _require_admin()
        if err:
            return err
        payload = request.get_json(silent=True) or {}
        cur = _load_auto_cfg()
        cur["enabled"] = bool(payload.get("enabled", cur["enabled"]))
        if "interval_hours" in payload:
            cur["interval_hours"] = max(1, int(payload["interval_hours"]))
        if "keep_count" in payload:
            cur["keep_count"] = max(2, min(60, int(payload["keep_count"])))
        saved = _save_auto_cfg(cur)
        _log_audit(
            db,
            actor.user_id,
            "update_auto_backup_config",
            "auto_backup",
            f"enabled={saved['enabled']}, interval_hours={saved['interval_hours']}, keep={saved['keep_count']}",
        )
        return (jsonify({"ok": True, "auto_backup": saved}), 200)

    @api_bp.post("/admin/system/optimize-db-v53")
    def admin_optimize_db_v53():
        db, actor, err = _require_admin()
        if err:
            return err
        live_db = _db_path()
        before_kb = round(live_db.stat().st_size / 1024.0, 1) if live_db.exists() else 0.0
        try:
            db.commit()
        except Exception:
            db.rollback()
        con = sqlite3.connect(str(live_db))
        try:
            con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
            con.execute("VACUUM")
            con.execute("ANALYZE")
            integ = con.execute("PRAGMA integrity_check").fetchone()
            status = str(integ[0]) if integ else "ok"
        finally:
            con.close()
        after_kb = round(live_db.stat().st_size / 1024.0, 1) if live_db.exists() else 0.0
        _log_audit(
            db,
            actor.user_id,
            "optimize_database",
            "sqlite",
            f"VACUUM & ANALYZE completed ({before_kb} KB -> {after_kb} KB), integrity={status}",
        )
        return (
            jsonify(
                {
                    "ok": True,
                    "before_kb": before_kb,
                    "after_kb": after_kb,
                    "saved_kb": round(max(0.0, before_kb - after_kb), 1),
                    "integrity": status,
                }
            ),
            200,
        )

    @api_bp.post("/admin/system/cleanup-orphans-v53")
    def admin_cleanup_orphans_v53():
        db, actor, err = _require_admin()
        if err:
            return err
        pin_ok, pin_err = _check_pin(db, actor.user_id)
        if not pin_ok:
            return (jsonify({"error": pin_err}), 403)

        uploads_dir, raw_orphans, _, _ = _scan_orphan_fn(db)
        safe_orphans = _filter_safe_orphans(raw_orphans, uploads_dir)
        freed_bytes = 0
        deleted_names: list[str] = []
        for f in safe_orphans:
            try:
                sz = f.stat().st_size
                f.unlink()
                freed_bytes += sz
                deleted_names.append(f.name)
            except Exception:
                pass
        _log_audit(
            db,
            actor.user_id,
            "cleanup_orphan_media",
            "uploads",
            f"Deleted {len(deleted_names)} orphan file(s), freed {freed_bytes} bytes (protected avatars/diagrams)",
        )
        return (
            jsonify(
                {
                    "ok": True,
                    "deleted_count": len(deleted_names),
                    "deleted_files": deleted_names,
                    "freed_kb": round(freed_bytes / 1024.0, 1),
                }
            ),
            200,
        )

    @api_bp.get("/admin/system/export-csv-v53")
    def admin_export_csv_v53():
        db, actor, err = _require_admin(allow_query_token=True)
        if err:
            return err
        exp_type = (request.args.get("type") or "panels").strip().lower()
        buf = io.StringIO()
        buf.write("\ufeff")  # UTF-8 BOM for clean Arabic in Excel
        writer = csv.writer(buf)
        ts = datetime.now().strftime("%Y%m%d_%H%M")

        if exp_type == "inspections":
            fname = f"JADE_INSPECTIONS_EXPORT_{ts}.csv"
            writer.writerow(
                [
                    "التاريخ والوقت",
                    "كود اللوحة",
                    "اسم اللوحة",
                    "المحول",
                    "الحرارة (C)",
                    "أمبير L1",
                    "أمبير L2",
                    "أمبير L3",
                    "فولت L1-L2",
                    "فولت L1-L3",
                    "فولت L3-L2",
                    "فولت L1-N",
                    "فولت L2-N",
                    "فولت L3-N",
                    "إيرث L-E",
                    "إيرث N-E",
                    "الحالة العامة",
                    "ملاحظات",
                ]
            )
            panel_map = {p.id: p for p in db.query(ElectricalPanel).all()}
            rows = db.query(InspectionRecord).order_by(InspectionRecord.created_at.desc()).all()
            for r in rows:
                p = panel_map.get(r.panel_id)
                writer.writerow(
                    [
                        r.created_at.strftime("%Y-%m-%d %H:%M") if r.created_at else "",
                        p.panel_code if p else r.panel_id,
                        p.name if p else "",
                        f"TR {p.transformer_number}" if (p and p.transformer_number) else "",
                        getattr(r, "breaker_temp_c", ""),
                        getattr(r, "current_l1_a", getattr(r, "phase_a_current", "")),
                        getattr(r, "current_l2_a", getattr(r, "phase_b_current", "")),
                        getattr(r, "current_l3_a", getattr(r, "phase_c_current", "")),
                        getattr(r, "voltage_l1_l2", ""),
                        getattr(r, "voltage_l1_l3", ""),
                        getattr(r, "voltage_l3_l2", ""),
                        getattr(r, "voltage_l1_n", ""),
                        getattr(r, "voltage_l2_n", ""),
                        getattr(r, "voltage_l3_n", ""),
                        getattr(r, "earthing_l_e_v", ""),
                        getattr(r, "earthing_n_e_v", ""),
                        getattr(r, "overall_severity", getattr(r, "severity_level", "")),
                        getattr(r, "notes", ""),
                    ]
                )
        elif exp_type == "audit":
            fname = f"JADE_AUDIT_LOG_EXPORT_{ts}.csv"
            writer.writerow(["التاريخ والوقت", "معرف المستخدم", "العملية", "نوع الكيان", "المعرف", "التفاصيل", "عنوان IP"])
            rows = db.query(OperationalAuditLog).order_by(OperationalAuditLog.created_at.desc()).limit(1000).all()
            for a in rows:
                writer.writerow(
                    [
                        a.created_at.strftime("%Y-%m-%d %H:%M:%S") if a.created_at else "",
                        a.actor_user_id or "",
                        a.action or "",
                        a.entity_type or "",
                        a.entity_id or "",
                        a.details or "",
                        getattr(a, "ip_address", "") or "",
                    ]
                )
        else:
            fname = f"JADE_PANELS_INVENTORY_{ts}.csv"
            writer.writerow(
                [
                    "كود اللوحة",
                    "اسم اللوحة",
                    "المحول",
                    "نوع اللوحة",
                    "القسم",
                    "الدور",
                    "الصالة",
                    "الجهد",
                    "التيار المقنن (A)",
                    "القاطع الرئيسي",
                    "الحالة",
                    "تاريخ آخر فحص",
                    "آخر حرارة (C)",
                ]
            )
            panels = db.query(ElectricalPanel).order_by(ElectricalPanel.panel_code.asc()).all()
            for p in panels:
                last_i = (
                    db.query(InspectionRecord)
                    .filter_by(panel_id=p.id)
                    .order_by(InspectionRecord.created_at.desc())
                    .first()
                )
                is_arch = bool((p.stage_photos or {}).get("is_archived"))
                writer.writerow(
                    [
                        p.panel_code or "",
                        p.name or "",
                        f"TR {p.transformer_number}" if p.transformer_number else "غير مربوط",
                        p.panel_type or "",
                        p.department or "",
                        p.floor or "",
                        p.hall or "",
                        p.voltage_rating or "",
                        p.rated_current_a or "",
                        p.main_breaker_rating or "",
                        "مؤرشفة" if is_arch else "نشطة",
                        last_i.created_at.strftime("%Y-%m-%d %H:%M") if (last_i and last_i.created_at) else "لا يوجد",
                        getattr(last_i, "breaker_temp_c", "") if last_i else "",
                    ]
                )

        return Response(
            buf.getvalue().encode("utf-8"),
            mimetype="text/csv; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{fname}"'},
        )

    @api_bp.post("/admin/system/reset-test-data-v53")
    def admin_reset_test_data_v53():
        db, actor, err = _require_admin()
        if err:
            return err
        pin_ok, pin_err = _check_pin(db, actor.user_id)
        if not pin_ok:
            return (jsonify({"error": pin_err}), 403)
        payload = request.get_json(silent=True) or {}
        if str(payload.get("confirm_code") or "").strip().upper() != "RESET":
            return (jsonify({"error": "confirm_code_RESET_required"}), 400)

        root = _project_root()
        safety_zip = _create_backup_archive(db, mode="data", prefix="JADE_BEFORE_RESET", root_dir=root)

        del_insp = db.query(InspectionRecord).delete(synchronize_session=False)
        del_faults = db.query(FaultReport).delete(synchronize_session=False)
        del_pm = db.query(PreventiveMaintenanceRecord).delete(synchronize_session=False)
        del_cr = db.query(ChangeRequest).delete(synchronize_session=False)

        # Clear self-referencing FK on ElectricalPanel before deleting panels
        try:
            db.execute(text("UPDATE electrical_panels SET upstream_panel_id = NULL"))
        except Exception:
            pass
        del_panels = db.query(ElectricalPanel).delete(synchronize_session=False)
        del_media = (
            db.query(MediaAsset)
            .filter(MediaAsset.category != "avatar")
            .delete(synchronize_session=False)
        )
        db.commit()

        # Clean uploaded panel/inspection photos while preserving avatars/
        up_dir = root / "uploads"
        removed_files = 0
        if up_dir.exists():
            for f in up_dir.rglob("*"):
                if f.is_file() and not _is_protected_upload(f, up_dir):
                    try:
                        f.unlink()
                        removed_files += 1
                    except Exception:
                        pass

        # Reset SLD diagram custom boxes if stored as JSON in instance/
        inst_dir = root / "instance"
        if inst_dir.exists():
            for jf in inst_dir.glob("*diagram*.json"):
                try:
                    jf.unlink()
                except Exception:
                    pass
            for jf in inst_dir.glob("*sld*.json"):
                try:
                    jf.unlink()
                except Exception:
                    pass

        _log_audit(
            db,
            actor.user_id,
            "reset_factory_test_data",
            "system",
            f"Cleared {del_panels} panels, {del_insp} inspections, {removed_files} media files (kept user accounts); safety={safety_zip.name}",
        )
        return (
            jsonify(
                {
                    "ok": True,
                    "safety_backup": safety_zip.name,
                    "deleted_panels": del_panels,
                    "deleted_inspections": del_insp,
                    "deleted_faults": del_faults,
                    "deleted_pm": del_pm,
                    "deleted_change_requests": del_cr,
                    "deleted_media_records": del_media,
                    "deleted_upload_files": removed_files,
                }
            ),
            200,
        )
