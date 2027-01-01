"""Automated tests for PWA endpoints, touch drag reorder assets, RBAC UI asset, and admin maintenance routes."""
from __future__ import annotations

import json
from pathlib import Path

from app import create_app


def _make_client(tmp_path: Path):
    db_file = tmp_path / "pwa_upgrade_test.db"
    app = create_app(
        "testing",
        test_config={"DATABASE_URL": f"sqlite:///{db_file}"},
    )
    engine = app.extensions.get("jade_cairo_engine")
    models = app.extensions.get("jade_cairo_models")
    if engine is not None and models is not None:
        for obj in vars(models).values():
            meta = getattr(obj, "metadata", None)
            if meta is not None and hasattr(meta, "create_all"):
                meta.create_all(engine)
                break
    return app.test_client()


def test_pwa_service_worker_and_root_manifest(tmp_path: Path):
    client = _make_client(tmp_path)

    sw_res = client.get("/sw.js")
    assert sw_res.status_code == 200
    assert sw_res.headers.get("Service-Worker-Allowed") == "/"
    assert b"PURGE_AUTH_CACHE" in sw_res.data
    assert b"jade_rbac_ui.js" in sw_res.data

    mf_res = client.get("/manifest.json")
    assert mf_res.status_code == 200
    mf_data = json.loads(mf_res.data.decode("utf-8"))
    sizes = {ic.get("sizes") for ic in mf_data.get("icons", [])}
    assert "192x192" in sizes
    assert "512x512" in sizes

    icon_res = client.get("/static/img/jade_app_icon_192.png")
    assert icon_res.status_code == 200
    assert icon_res.data.startswith(b"\x89PNG\r\n\x1a\n")


def test_web_ui_includes_pwa_touch_drag_and_rbac_ui(tmp_path: Path):
    client = _make_client(tmp_path)
    res = client.get("/")
    assert res.status_code == 200
    html = res.data.decode("utf-8")
    assert "jade_pwa_admin.js" in html
    assert "jade_touch_reorder.js" in html
    assert "jade_rbac_ui.js" in html
    assert 'name="theme-color"' in html

    drag_js = client.get("/static/js/jade_touch_reorder.js")
    assert drag_js.status_code == 200
    assert b"jwMoveStep" in drag_js.data

    rbac_js = client.get("/static/js/jade_rbac_ui.js")
    assert rbac_js.status_code == 200
    assert b"update_access" in rbac_js.data


def test_admin_system_maintenance_requires_auth(tmp_path: Path):
    client = _make_client(tmp_path)
    assert client.get("/api/admin/system/maintenance-status").status_code in (401, 403)
    assert client.post("/api/admin/system/backup-now", json={}).status_code in (401, 403)
    assert client.post("/api/admin/system/cleanup-orphan-media", json={}).status_code in (401, 403)
