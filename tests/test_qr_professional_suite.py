from pathlib import Path
from tests.test_rbac_grant_and_revoke import _setup_app_and_admin


def _boot_admin_client(tmp_path: Path):
    app = _setup_app_and_admin(tmp_path)
    c = app.test_client()
    r = c.post("/api/auth/login", json={"username": "admin", "password": "AdminPass123!"})
    assert r.status_code == 200
    tok = r.get_json()["session_token"]
    return c, tok


def test_live_qr_preview_before_panel_save(tmp_path: Path):
    c, _ = _boot_admin_client(tmp_path)
    res = c.get("/api/qr-preview.png?code=LV-PANEL-99&qr=JADE-QR:LV-PANEL-99&name=لوحة+محول+1")
    assert res.status_code == 200
    assert res.mimetype == "image/png"
    assert res.data.startswith(b"\x89PNG\r\n\x1a\n")
    assert len(res.data) > 250


def test_case_insensitive_and_slash_safe_qr_resolution(tmp_path: Path):
    c, tok = _boot_admin_client(tmp_path)
    hdrs = {"Authorization": f"Bearer {tok}", "X-Admin-Pin": "1234"}

    cr = c.post("/api/panels", headers=hdrs, json={
        "panel_code": "TR1/LV-05",
        "name": "لوحة التغذية العمومية",
        "panel_type": "main",
        "transformer_number": 1,
        "department": "الغزل",
        "floor": "الدور الأول",
        "hall": "صالة 1",
        "voltage_rating": "400V",
        "main_breaker_rating": "630A",
    })
    assert cr.status_code in (200, 201)

    png_res = c.get(f"/api/panels/TR1/LV-05/qr.png?token={tok}")
    assert png_res.status_code == 200
    assert png_res.data.startswith(b"\x89PNG\r\n\x1a\n")

    scan_lower = c.get("/api/panels/scan/jade-qr:tr1/lv-05", headers=hdrs)
    assert scan_lower.status_code == 200
    assert scan_lower.get_json()["panel_code"] == "TR1/LV-05"

    scan_plain = c.get("/api/panels/scan/tr1/lv-05", headers=hdrs)
    assert scan_plain.status_code == 200
    assert scan_plain.get_json()["panel_code"] == "TR1/LV-05"
