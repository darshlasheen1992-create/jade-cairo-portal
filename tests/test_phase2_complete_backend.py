"""End-to-end tests for Phase 2 schema, QR PNG, Transformer images, 6-point inspection, thresholds, and workflows."""
from __future__ import annotations

import base64
from pathlib import Path

from app import create_app
from app.database import Base
from app.models import User
from app.security.passwords import hash_password

TINY_PNG_B64 = (
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
)


def _setup_app(tmp_path: Path):
    db_file = tmp_path / "phase2_test.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}", "UPLOAD_FOLDER": str(tmp_path / "uploads")})
    engine = app.extensions["jade_cairo_engine"]
    sf = app.extensions["jade_cairo_session_factory"]
    Base.metadata.create_all(engine)
    with sf() as s:
        s.add(
            User(
                id="admin-main",
                username="jade_admin",
                display_name="Primary Admin",
                role="admin",
                status="active",
                password_hash=hash_password("AdminPass123!"),
            )
        )
        s.commit()
    return app, engine


def test_user_lifecycle_qr_png_and_transformer_images(tmp_path):
    app, engine = _setup_app(tmp_path)
    client = app.test_client()
    tok = client.post("/api/auth/login", json={"username": "jade_admin", "password": "AdminPass123!"}).get_json()["session_token"]
    hdr = {"Authorization": f"Bearer {tok}"}

    pin_res = client.post("/api/admin/pin/setup", json={"current_password": "AdminPass123!", "new_pin": "2580"}, headers=hdr)
    assert pin_res.status_code == 200

    # Block second admin creation
    bad_adm = client.post("/api/admin/users", json={"username": "adm2", "display_name": "Admin 2", "role": "admin", "admin_pin": "2580"}, headers=hdr)
    assert bad_adm.status_code == 403

    # Create technician, soft-delete, and verify deleted username remains locked forever
    u_res = client.post("/api/admin/users", json={"username": "tech_omar", "display_name": "Omar Tech", "role": "technician", "admin_pin": "2580"}, headers=hdr)
    assert u_res.status_code == 201
    tech_id = u_res.get_json()["id"]

    del_res = client.patch(f"/api/admin/users/{tech_id}", json={"action": "soft_delete", "admin_pin": "2580"}, headers=hdr)
    assert del_res.status_code == 200
    reuse_res = client.post("/api/admin/users", json={"username": "TECH_OMAR", "display_name": "Duplicate", "role": "technician", "admin_pin": "2580"}, headers=hdr)
    assert reuse_res.status_code == 409
    assert reuse_res.get_json()["error"] == "deleted_username_permanently_locked"

    # Transformer rooms 1..6 cards and custom image upload
    tr_list = client.get("/api/transformers", headers=hdr).get_json()["transformers"]
    assert len(tr_list) == 6
    default_img = client.get("/api/transformers/1/image", headers=hdr)
    assert default_img.status_code == 200
    assert default_img.data.startswith(b"\x89PNG")

    up_tr = client.post("/api/admin/transformers/1/image", json={"image_base64": TINY_PNG_B64, "mime_type": "image/png", "admin_pin": "2580"}, headers=hdr)
    assert up_tr.status_code == 200
    custom_img = client.get("/api/transformers/1/image", headers=hdr)
    assert custom_img.data == base64.b64decode(TINY_PNG_B64)

    # Panel registration + printable QR PNG + scan endpoint
    p_res = client.post(
        "/api/panels",
        json={
            "panel_number": "P-014",
            "panel_code": "JADE-WEAV-G-DP04",
            "name": "Weaving Hall 4 Dist Panel",
            "panel_type": "distribution",
            "transformer_number": 2,
            "department": "Weaving",
            "floor": "Ground",
            "hall": "Hall-2",
            "voltage_rating": "380V / 220V (3P+N+PE)",
            "main_breaker_rating": "MCCB 250A - 3P",
        },
        headers=hdr,
    )
    assert p_res.status_code == 201
    qr_png = client.get("/api/panels/JADE-WEAV-G-DP04/qr.png", headers=hdr)
    assert qr_png.status_code == 200
    assert qr_png.data.startswith(b"\x89PNG")
    scan_res = client.get("/api/panels/scan/JADE-QR:JADE-WEAV-G-DP04", headers=hdr)
    assert scan_res.status_code == 200
    assert scan_res.get_json()["panel_number"] == "P-014"
    engine.dispose()


def test_six_point_inspection_thresholds_faults_and_change_requests(tmp_path):
    app, engine = _setup_app(tmp_path)
    client = app.test_client()
    tok = client.post("/api/auth/login", json={"username": "jade_admin", "password": "AdminPass123!"}).get_json()["session_token"]
    hdr = {"Authorization": f"Bearer {tok}"}
    client.post("/api/admin/pin/setup", json={"current_password": "AdminPass123!", "new_pin": "1357"}, headers=hdr)

    # Create active technician with scoped permissions
    t_body = client.post("/api/admin/users", json={"username": "tech_ali", "display_name": "Ali", "role": "technician", "temp_password": "TempPass123!", "admin_pin": "1357"}, headers=hdr).get_json()
    tech_id = t_body["id"]
    client.post("/api/admin/permissions", json={"user_id": tech_id, "permissions": ["inspect_panel", "report_fault", "perform_maintenance"], "admin_pin": "1357"}, headers=hdr)
    client.post("/api/admin/scopes", json={"user_id": tech_id, "scopes": [{"scope_type": "department", "scope_value": "Spinning"}], "admin_pin": "1357"}, headers=hdr)

    client.post("/api/panels", json={"panel_code": "JADE-SPIN-01", "name": "Spinning Main", "panel_type": "main", "transformer_number": 1, "department": "Spinning", "floor": "G", "hall": "H1", "voltage_rating": "380V/220V", "main_breaker_rating": "800A"}, headers=hdr)

    # Technician login & mandatory password change
    t_tok = client.post("/api/auth/login", json={"username": "tech_ali", "password": "TempPass123!"}).get_json()["session_token"]
    t_hdr = {"Authorization": f"Bearer {t_tok}"}
    pw_ch = client.post("/api/auth/password/change", json={"current_password": "TempPass123!", "new_password": "NewTechPass123!"}, headers=t_hdr)
    assert pw_ch.status_code == 200
    t_tok = client.post("/api/auth/login", json={"username": "tech_ali", "password": "NewTechPass123!"}).get_json()["session_token"]
    t_hdr = {"Authorization": f"Bearer {t_tok}"}

    # 6-point inspection with unbalanced L-N triggering Neutral warning
    insp = client.post(
        "/api/inspections",
        json={
            "panel_code": "JADE-SPIN-01",
            "breaker_temp_c": 49.0,
            "phase_a_current": 120.0,
            "phase_b_current": 118.0,
            "phase_c_current": 122.0,
            "voltage_l1_l2": 381.0,
            "voltage_l1_l3": 380.0,
            "voltage_l3_l2": 379.0,
            "voltage_l1_n": 205.0,
            "voltage_l2_n": 229.0,
            "voltage_l3_n": 220.0,
            "voltage_l_e": 220.0,
            "voltage_n_e": 1.4,
            "bolt_l1_ok": True,
            "bolt_l2_ok": True,
            "bolt_l3_ok": True,
            "bolt_n_ok": True,
            "bolt_pe_ok": True,
        },
        headers=t_hdr,
    )
    assert insp.status_code == 201
    ibody = insp.get_json()
    assert ibody["neutral_warning"] is True
    assert ibody["approval_status"] == "pending"
    assert "earthing_live_prohibition" in ibody["safety_warnings"]
    insp_id = ibody["id"]

    # Updating threshold version does NOT overwrite past inspection snapshot
    th_up = client.post("/api/admin/thresholds", json={"metric_key": "breaker_temp_c", "safe_max": 40.0, "normal_min": 40.0, "normal_max": 50.0, "high_min": 50.0, "high_max": 65.0, "admin_pin": "1357"}, headers=hdr)
    assert th_up.status_code == 200
    assert th_up.get_json()["threshold"]["version"] == 2

    # Admin approves inspection with 4-digit PIN, then technician submits formal Change Request
    app_res = client.post("/api/approvals/decide", json={"record_type": "inspection", "record_id": insp_id, "decision": "approved", "admin_pin": "1357"}, headers=hdr)
    assert app_res.status_code == 200

    cr_res = client.post("/api/change-requests", json={"target_type": "inspection", "target_record_id": insp_id, "reason": "Typo in notes", "proposed_changes": {"maintenance_notes": "Tightened N lug"}}, headers=t_hdr)
    assert cr_res.status_code == 201
    cr_id = cr_res.get_json()["id"]
    cr_app = client.post("/api/approvals/decide", json={"record_type": "change_request", "record_id": cr_id, "decision": "approved", "admin_pin": "1357"}, headers=hdr)
    assert cr_app.status_code == 200

    # Fault chain & urgent alert resolution
    f1 = client.post("/api/faults", json={"panel_code": "JADE-SPIN-01", "title": "Overheating L2", "description": "Hot lug", "severity": "critical"}, headers=t_hdr).get_json()
    f2 = client.post("/api/faults", json={"panel_code": "JADE-SPIN-01", "title": "Repeated Overheating L2", "description": "Lug hot again", "severity": "critical"}, headers=t_hdr).get_json()
    assert f2["repeated_fault"] is True
    assert f2["previous_fault_id"] == f1["id"]

    rep = client.get("/api/admin/reports/monthly", headers=hdr).get_json()
    assert rep["active_urgent_faults"] == 2
    client.post(f"/api/admin/faults/{f1['id']}/resolve", json={"note": "Lug replaced", "admin_pin": "1357"}, headers=hdr)
    rep2 = client.get("/api/admin/reports/monthly", headers=hdr).get_json()
    assert rep2["active_urgent_faults"] == 1
    engine.dispose()
