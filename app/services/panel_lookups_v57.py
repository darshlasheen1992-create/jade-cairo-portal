"""JADE_CAIRO_PANELS v57 - Custom Panel Types, Locations & Departments Persistence + SQLite Constraint Upgrader."""
from __future__ import annotations

import json
import os
from pathlib import Path
import re
import sqlite3

from flask import current_app, jsonify, request

STANDARD_PANEL_TYPES_V57 = [
    "لوحة رئيسية للمحول",
    "لوحة توزيع داخل غرفة المحول",
    "لوحة توزيع خارج غرفة المحول",
    "لوحة فرعية",
]

LEGACY_TYPE_CODES = {
    "main", "sub", "distribution", "generator", "ups", "__custom__",
    "لوحة عمومي المحول", "لوحة توزيع في غرفة المحول",
}


def _project_root() -> Path:
    return Path(current_app.root_path).resolve().parent


def _lookups_file(root: Path | None = None) -> Path:
    r = root or _project_root()
    inst = r / "instance"
    inst.mkdir(parents=True, exist_ok=True)
    return inst / "saved_panel_lookups_v57.json"


def ensure_sqlite_flexible_panel_type_file(db_file: Path) -> bool:
    """Safely upgrade SQLite electrical_panels table if legacy enum CHECK constraint exists."""
    if not db_file.is_file():
        return False
    con = sqlite3.connect(str(db_file))
    try:
        row = con.execute(
            "SELECT sql FROM sqlite_master WHERE type='table' AND name='electrical_panels'"
        ).fetchone()
        if not row or not row[0]:
            return False
        orig_sql: str = row[0]
        if not re.search(r"CHECK\s*\(\s*panel_type\s+IN\s*\(", orig_sql, flags=re.I):
            return False

        idx_rows = con.execute(
            "SELECT sql FROM sqlite_master WHERE type='index' AND tbl_name='electrical_panels' AND sql IS NOT NULL"
        ).fetchall()
        trg_rows = con.execute(
            "SELECT sql FROM sqlite_master WHERE type='trigger' AND tbl_name='electrical_panels' AND sql IS NOT NULL"
        ).fetchall()
        cols = [r[1] for r in con.execute("PRAGMA table_info(electrical_panels)").fetchall()]
        if not cols:
            return False

        new_sql = re.sub(
            r"CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[\"']?electrical_panels[\"']?",
            "CREATE TABLE electrical_panels__v57_new",
            orig_sql,
            count=1,
            flags=re.I,
        )
        new_sql = re.sub(
            r"panel_type\s+VARCHAR\(\d+\)",
            "panel_type VARCHAR(120)",
            new_sql,
            flags=re.I,
        )
        new_sql = re.sub(
            r"CHECK\s*\(\s*panel_type\s+IN\s*\([^)]+\)\s*\)",
            "CHECK (length(trim(panel_type)) > 0)",
            new_sql,
            flags=re.I,
        )

        col_csv = ", ".join(f'"{c}"' for c in cols)
        con.execute("PRAGMA foreign_keys=OFF")
        con.execute("BEGIN IMMEDIATE")
        try:
            con.execute("DROP TABLE IF EXISTS electrical_panels__v57_new")
            con.execute(new_sql)
            con.execute(
                f"INSERT INTO electrical_panels__v57_new ({col_csv}) SELECT {col_csv} FROM electrical_panels"
            )
            old_cnt = con.execute("SELECT COUNT(*) FROM electrical_panels").fetchone()[0]
            new_cnt = con.execute("SELECT COUNT(*) FROM electrical_panels__v57_new").fetchone()[0]
            if old_cnt != new_cnt:
                raise RuntimeError("Row count mismatch during electrical_panels upgrade")
            con.execute("DROP TABLE electrical_panels")
            con.execute("ALTER TABLE electrical_panels__v57_new RENAME TO electrical_panels")
            for (idx_sql,) in idx_rows:
                if idx_sql:
                    con.execute(idx_sql)
            for (trg_sql,) in trg_rows:
                if trg_sql:
                    con.execute(trg_sql)
            con.execute("COMMIT")
        except Exception:
            con.execute("ROLLBACK")
            raise
        finally:
            con.execute("PRAGMA foreign_keys=ON")
        return True
    finally:
        con.close()


def load_saved_lookups(root: Path | None = None) -> dict[str, list[str]]:
    p = _lookups_file(root)
    base: dict[str, list[str]] = {
        "custom_panel_types": [],
        "halls": [],
        "departments": [],
    }
    if p.is_file():
        try:
            raw = json.loads(p.read_text("utf-8"))
            if isinstance(raw, dict):
                for k in base:
                    if isinstance(raw.get(k), list):
                        clean_list: list[str] = []
                        for item in raw[k]:
                            s = str(item or "").strip()
                            if s and s != "__custom__" and s not in clean_list:
                                if k == "custom_panel_types" and (
                                    s in STANDARD_PANEL_TYPES_V57 or s in LEGACY_TYPE_CODES
                                ):
                                    continue
                                clean_list.append(s)
                        base[k] = clean_list
        except Exception:
            pass
    return base


def save_lookup_values(
    *,
    panel_type: str | None = None,
    hall: str | None = None,
    department: str | None = None,
    root: Path | None = None,
) -> dict[str, list[str]]:
    cur = load_saved_lookups(root)
    changed = False

    pt = str(panel_type or "").strip()
    if (
        pt
        and pt != "__custom__"
        and pt not in STANDARD_PANEL_TYPES_V57
        and pt not in LEGACY_TYPE_CODES
        and pt not in cur["custom_panel_types"]
    ):
        cur["custom_panel_types"].append(pt)
        changed = True

    hl = str(hall or "").strip()
    if hl and hl != "__custom__" and hl not in cur["halls"]:
        cur["halls"].append(hl)
        changed = True

    dp = str(department or "").strip()
    if dp and dp != "__custom__" and dp not in cur["departments"]:
        cur["departments"].append(dp)
        changed = True

    if changed:
        p = _lookups_file(root)
        tmp = p.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(cur, ensure_ascii=False, indent=2), "utf-8")
        os.replace(tmp, p)
    return cur


def register_v57_lookup_routes(api_bp) -> None:
    if getattr(api_bp, "_jade_v57_lookups_registered", False):
        return
    api_bp._jade_v57_lookups_registered = True

    @api_bp.get("/lookups/panel-fields-v57")
    def get_panel_field_lookups_v57():
        root = _project_root()
        ensure_sqlite_flexible_panel_type_file(root / "instance" / "jade_cairo_panels.db")
        saved = load_saved_lookups(root)
        return (
            jsonify(
                {
                    "ok": True,
                    "standard_panel_types": STANDARD_PANEL_TYPES_V57,
                    "custom_panel_types": saved["custom_panel_types"],
                    "halls": saved["halls"],
                    "departments": saved["departments"],
                }
            ),
            200,
        )

    @api_bp.post("/lookups/panel-fields-v57")
    def post_panel_field_lookups_v57():
        payload = request.get_json(silent=True) or {}
        saved = save_lookup_values(
            panel_type=payload.get("panel_type"),
            hall=payload.get("hall"),
            department=payload.get("department"),
        )
        return (
            jsonify(
                {
                    "ok": True,
                    "standard_panel_types": STANDARD_PANEL_TYPES_V57,
                    "custom_panel_types": saved["custom_panel_types"],
                    "halls": saved["halls"],
                    "departments": saved["departments"],
                }
            ),
            200,
        )

    @api_bp.after_request
    def auto_capture_panel_lookups_v57(response):
        try:
            if (
                request.method in ("POST", "PUT", "PATCH")
                and response.status_code in (200, 201)
                and "/api/panels" in (request.path or "")
            ):
                payload = request.get_json(silent=True)
                if isinstance(payload, dict):
                    save_lookup_values(
                        panel_type=payload.get("panel_type"),
                        hall=payload.get("hall"),
                        department=payload.get("department"),
                    )
            elif (
                request.method == "POST"
                and response.status_code == 200
                and "/restore-v53" in (request.path or "")
            ):
                root = _project_root()
                ensure_sqlite_flexible_panel_type_file(root / "instance" / "jade_cairo_panels.db")
        except Exception:
            pass
        return response


