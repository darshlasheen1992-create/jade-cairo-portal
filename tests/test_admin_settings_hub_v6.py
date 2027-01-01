"""Automated tests for Upgrade v6: Organized Admin Settings Hub, Technician vs Visitor separation, and PIN-guarded Password Reset."""
from __future__ import annotations

import pathlib
from tests.test_rbac_grant_and_revoke import _setup_app_and_admin


def test_separated_technician_and_visitor_lifecycle_and_password_reset(tmp_path: pathlib.Path):
    app = _setup_app_and_admin(tmp_path)
    c = app.test_client()

    # 1. Verify Web & Flutter Admin Settings Hub & Role Separation markers exist
    root = pathlib.Path(__file__).resolve().parent.parent
    rbac_js = (root / "static" / "js" / "jade_rbac_ui.js").read_text(encoding="utf-8")
    sat_dart = (root / "flutter_app" / "lib" / "screens" / "settings_admin_tab.dart").read_text(encoding="utf-8")

    for marker in (
        "jadeOpenAdminSection",
        "إعدادات الحسابات",
        "إعدادات الحماية",
        "قائمة حسابات الفنيين",
        "قائمة حسابات الزوار",
        "jadeOpenCreateAccountByRole",
        "reset_password",
    ):
        assert marker in rbac_js, f"Missing marker in jade_rbac_ui.js: {marker}"

    for d_marker in (
        "إعدادات الحسابات",
        "إعدادات الحماية",
        "قائمة حسابات الفنيين",
        "قائمة حسابات الزوار",
        "resetManagedUserPassword",
        "configureAdminPin",
    ):
        assert d_marker in sat_dart, f"Missing marker in settings_admin_tab.dart: {d_marker}"

    # 2. Admin creates 1 Technician & 1 Visitor, verifies separation, resets password with PIN, and switches roles
    adm_tok = c.post("/api/auth/login", json={"username": "admin", "password": "AdminPass123!"}).get_json()["session_token"]
    adm_h = {"Authorization": f"Bearer {adm_tok}", "X-Admin-Pin": "1234"}

    r_tech = c.post("/api/admin/users", headers=adm_h, json={
        "username": "tech_omar",
        "display_name": "Omar Tech",
        "role": "technician",
        "temp_password": "TempPassword123!",
        "permissions": ["inspect_panel", "perform_maintenance"],
        "scopes": [{"scope_type": "transformer", "scope_value": "2"}],
        "admin_pin": "1234",
    })
    assert r_tech.status_code in (200, 201)
    tech_id = r_tech.get_json().get("id") or r_tech.get_json().get("user_id")

    r_vis = c.post("/api/admin/users", headers=adm_h, json={
        "username": "vis_hany",
        "display_name": "Hany Visitor",
        "role": "visitor",
        "temp_password": "TempPassword123!",
        "permissions": ["add_panel"],  # Must be ignored for visitor!
        "scopes": [{"scope_type": "all_factory", "scope_value": "*"}],
        "admin_pin": "1234",
    })
    assert r_vis.status_code in (200, 201)
    vis_id = r_vis.get_json().get("id") or r_vis.get_json().get("user_id")

    users = c.get("/api/admin/users", headers=adm_h).get_json()["users"]
    by_uname = {u["username"]: u for u in users}
    assert by_uname["tech_omar"]["role"] == "technician"
    assert set(by_uname["tech_omar"]["permissions"]) == {"inspect_panel", "perform_maintenance"}
    assert by_uname["vis_hany"]["role"] == "visitor"
    assert by_uname["vis_hany"]["permissions"] == []

    # 3. Tech logs in and changes password, then Admin resets Tech's password via PATCH action='reset_password'
    t0 = c.post("/api/auth/login", json={"username": "tech_omar", "password": "TempPassword123!"}).get_json()["session_token"]
    assert c.post("/api/auth/password/change", headers={"Authorization": f"Bearer {t0}"}, json={
        "current_password": "TempPassword123!", "new_password": "OmarStrongPassword9!"
    }).status_code == 200
    t_active = c.post("/api/auth/login", json={"username": "tech_omar", "password": "OmarStrongPassword9!"}).get_json()["session_token"]
    assert c.get("/api/auth/me", headers={"Authorization": f"Bearer {t_active}"}).status_code == 200

    rst = c.patch(f"/api/admin/users/{tech_id}", headers=adm_h, json={
        "action": "reset_password",
        "admin_pin": "1234",
    })
    assert rst.status_code == 200
    new_tmp_pw = rst.get_json().get("temporary_password")
    assert isinstance(new_tmp_pw, str) and len(new_tmp_pw) >= 8

    # Old active session is immediately revoked, and new login requires password change!
    assert c.get("/api/auth/me", headers={"Authorization": f"Bearer {t_active}"}).status_code == 401
    relogin = c.post("/api/auth/login", json={"username": "tech_omar", "password": new_tmp_pw}).get_json()
    assert relogin["authenticated"] is True
    assert relogin["must_change_password"] is True

    # 4. Promote Visitor -> Technician with permissions
    prom = c.patch(f"/api/admin/users/{vis_id}", headers=adm_h, json={
        "action": "update_access",
        "display_name": "Hany Promoted Tech",
        "role": "technician",
        "permissions": ["report_fault"],
        "scopes": [{"scope_type": "transformer", "scope_value": "1"}],
        "admin_pin": "1234",
    })
    assert prom.status_code == 200
    assert prom.get_json()["role"] == "technician"
    assert prom.get_json()["permissions"] == ["report_fault"]


def test_header_lang_account_no_24h_and_bottom_logout():
    root = pathlib.Path(__file__).resolve().parents[1]
    rbac_js = (root / "static" / "js" / "jade_rbac_ui.js").read_text(encoding="utf-8")
    assert "jade-header-lang-stack" in rbac_js
    assert "btn-jad-admin-logout" in rbac_js
    assert "btn-jad-user-logout" in rbac_js
    assert "syncHeaderAndGlobalChrome" in rbac_js
    assert "#offline-24h-badge" in rbac_js
