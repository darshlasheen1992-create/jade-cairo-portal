"""End-to-end automated tests for granting & revoking permissions, transformer scopes, roles, and sessions."""
from __future__ import annotations

import inspect
import uuid
from pathlib import Path

from app import create_app
from app.models.accounts import User
from app.models.authorization import AdminPinSecurityState
from app.models.security import AdminSecuritySettings
from app.security.passwords import hash_password
from app.security.service import verify_admin_pin


def _ensure_admin_pin(db, admin_id: str, admin_password: str, pin: str) -> None:
    import app.security.admin_pin as ap_mod
    import app.security.service as svc_mod

    for mod in (svc_mod, ap_mod):
        for fn_name in ("configure_admin_pin", "set_admin_pin", "setup_admin_pin", "initialize_admin_pin"):
            fn = getattr(mod, fn_name, None)
            if callable(fn):
                params = inspect.signature(fn).parameters
                kwargs = {}
                for pname in params:
                    if pname in ("db", "db_session", "session"):
                        kwargs[pname] = db
                    elif pname in ("admin_id", "user_id", "actor_id"):
                        kwargs[pname] = admin_id
                    elif pname in ("pin", "new_pin", "raw_pin"):
                        kwargs[pname] = pin
                    elif pname in ("current_password", "password", "admin_password"):
                        kwargs[pname] = admin_password
                try:
                    fn(**kwargs)
                    db.commit()
                    chk = verify_admin_pin(db, admin_id=admin_id, pin=pin)
                    if (chk[0] if isinstance(chk, tuple) else bool(chk)):
                        return
                except Exception:
                    db.rollback()

    # Direct model fallback if helper name differs
    ph = hash_password(pin)
    st = db.get(AdminPinSecurityState, admin_id)
    if st is None:
        st = AdminPinSecurityState(user_id=admin_id, role="admin", failed_pin_attempts=0)
        db.add(st)
    for attr in ("pin_hash", "admin_pin_hash"):
        if hasattr(st, attr):
            setattr(st, attr, ph)
    for row in db.query(AdminSecuritySettings).all():
        for attr in ("pin_hash", "admin_pin_hash"):
            if hasattr(row, attr):
                setattr(row, attr, ph)
    if db.query(AdminSecuritySettings).count() == 0:
        cols = {c.name for c in AdminSecuritySettings.__table__.columns}
        init_kw = {}
        if "user_id" in cols:
            init_kw["user_id"] = admin_id
        if "admin_user_id" in cols:
            init_kw["admin_user_id"] = admin_id
        if "id" in cols and "user_id" not in cols:
            init_kw["id"] = 1
        for attr in ("pin_hash", "admin_pin_hash"):
            if attr in cols:
                init_kw[attr] = ph
        if init_kw:
            db.add(AdminSecuritySettings(**init_kw))
    db.commit()


def _setup_app_and_admin(tmp_path: Path):
    db_file = tmp_path / "rbac_grant_revoke_test.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file}"})
    engine = app.extensions["jade_cairo_engine"]
    models = app.extensions["jade_cairo_models"]
    for obj in vars(models).values():
        meta = getattr(obj, "metadata", None)
        if meta is not None and hasattr(meta, "create_all"):
            meta.create_all(engine)
            break

    sf = app.extensions["jade_cairo_session_factory"]
    db = sf()
    adm = db.query(User).filter_by(username="admin").first()
    if not adm:
        adm = User(
            id=str(uuid.uuid4()),
            username="admin",
            display_name="Primary Admin",
            role="admin",
            status="active",
            password_hash=hash_password("AdminPass123!"),
            must_change_password=False,
        )
        db.add(adm)
        db.commit()
    _ensure_admin_pin(db, admin_id=adm.id, admin_password="AdminPass123!", pin="1234")
    chk = verify_admin_pin(db, admin_id=adm.id, pin="1234")
    assert (chk[0] if isinstance(chk, tuple) else bool(chk)) is True
    db.close()
    return app


def test_grant_and_revoke_permissions_and_transformer_scopes_end_to_end(tmp_path: Path):
    app = _setup_app_and_admin(tmp_path)
    c = app.test_client()

    # 1. Admin logs in and creates two panels: TR1-P1 (TR 1) and TR2-P1 (TR 2)
    adm_login = c.post("/api/auth/login", json={"username": "admin", "password": "AdminPass123!"})
    assert adm_login.status_code == 200
    adm_tok = adm_login.get_json()["session_token"]
    adm_h = {"Authorization": f"Bearer {adm_tok}", "X-Admin-Pin": "1234"}

    assert c.post("/api/panels", headers=adm_h, json={
        "panel_code": "TR1-P1", "name": "Panel TR1", "panel_type": "distribution",
        "transformer_number": 1, "department": "Spinning", "floor": "F1",
        "hall": "H1", "voltage_rating": "380V", "main_breaker_rating": "100A"
    }).status_code in (200, 201)

    assert c.post("/api/panels", headers=adm_h, json={
        "panel_code": "TR2-P1", "name": "Panel TR2", "panel_type": "distribution",
        "transformer_number": 2, "department": "Weaving", "floor": "F1",
        "hall": "H2", "voltage_rating": "380V", "main_breaker_rating": "100A"
    }).status_code in (200, 201)

    # 2. Admin creates Technician 'tech1' with NO permissions & NO scopes initially
    cr = c.post("/api/admin/users", headers=adm_h, json={
        "username": "tech1",
        "display_name": "Technician One",
        "role": "technician",
        "temp_password": "TempPassword123!",
        "permissions": [],
        "scopes": [],
        "admin_pin": "1234",
    })
    assert cr.status_code in (200, 201)
    cr_json = cr.get_json()
    tech_id = cr_json.get("id") or cr_json.get("user_id") or (cr_json.get("user") or {}).get("id")
    assert tech_id

    # Tech logs in & completes mandatory password change
    t_tok1 = c.post("/api/auth/login", json={"username": "tech1", "password": "TempPassword123!"}).get_json()["session_token"]
    assert c.post("/api/auth/password/change", headers={"Authorization": f"Bearer {t_tok1}"}, json={
        "current_password": "TempPassword123!",
        "new_password": "StrongPassword123!"
    }).status_code == 200
    t_tok = c.post("/api/auth/login", json={"username": "tech1", "password": "StrongPassword123!"}).get_json()["session_token"]
    tech_h = {"Authorization": f"Bearer {t_tok}"}

    # 3. With 0 permissions & 0 scopes, ALL write endpoints & out-of-scope views MUST be blocked!
    r_empty = c.get("/api/panels", headers=tech_h); assert r_empty.status_code == 403 or r_empty.get_json().get("panels") == []
    assert c.get("/api/transformers/1/network", headers=tech_h).status_code == 403
    assert c.patch("/api/panels/TR1-P1", headers=tech_h, json={"name": "Hack"}).status_code == 403
    assert c.post("/api/panels/TR1-P1/monthly-inspections", headers=tech_h, json={"record": {"month_label": "2026-12"}}).status_code == 403
    assert c.post("/api/panels/TR1-P1/card-record", headers=tech_h, json={"record_type": "fault", "item": {"title": "F1"}}).status_code == 403
    assert c.post("/api/media/upload", headers=tech_h, json={"image_base64": "aGVsbG8="}).status_code == 403

    # 4. GRANT 'inspect_panel' + 'report_fault' strictly scoped to Transformer TR 1 ONLY!
    gr = c.patch(f"/api/admin/users/{tech_id}", headers=adm_h, json={
        "action": "update_access",
        "display_name": "Technician TR1",
        "role": "technician",
        "permissions": ["inspect_panel", "report_fault"],
        "scopes": [{"scope_type": "transformer", "scope_value": "1"}],
        "admin_pin": "1234",
    })
    assert gr.status_code == 200

    # /api/auth/me reflects live granted permissions & TR 1 scope immediately
    me_tr1 = c.get("/api/auth/me", headers=tech_h).get_json()
    assert set(me_tr1["permissions"]) == {"inspect_panel", "report_fault"}
    assert me_tr1["scope"]["transformers"] == ["1"]

    # Visibility isolated strictly to TR 1
    vis_codes = {p["panel_code"] for p in c.get("/api/panels", headers=tech_h).get_json().get("panels", [])}
    assert vis_codes == {"TR1-P1"}
    assert c.get("/api/transformers/1/network", headers=tech_h).status_code == 200
    assert c.get("/api/transformers/2/network", headers=tech_h).status_code == 403

    # Granular action checks on TR1-P1 vs TR2-P1
    assert c.post("/api/panels/TR1-P1/monthly-inspections", headers=tech_h, json={"record": {"month_label": "2026-12", "temp_c": "40"}}).status_code == 200
    assert c.post("/api/panels/TR1-P1/card-record", headers=tech_h, json={"record_type": "fault", "item": {"title": "Overheat"}}).status_code in (200, 201)
    assert c.post("/api/panels/TR1-P1/card-record", headers=tech_h, json={"record_type": "maintenance", "item": {"title": "PM"}}).status_code in (200, 201)
    assert c.post("/api/panels/TR1-P1/card-record", headers=tech_h, json={"record_type": "note", "item": {"title": "Unauthorized Note"}}).status_code == 403
    assert c.patch("/api/panels/TR1-P1", headers=tech_h, json={"name": "NotAllowed"}).status_code == 403
    assert c.post("/api/panels/TR2-P1/monthly-inspections", headers=tech_h, json={"record": {"month_label": "2026-12"}}).status_code == 403

    # 5. REVOKE 'inspect_panel' & 'report_fault' immediately while tech1's session is still active!
    rev = c.patch(f"/api/admin/users/{tech_id}", headers=adm_h, json={
        "action": "update_access",
        "display_name": "Technician Revoked",
        "role": "technician",
        "permissions": [],
        "scopes": [{"scope_type": "transformer", "scope_value": "1"}],
        "admin_pin": "1234",
    })
    assert rev.status_code == 200

    # Immediately blocked on the very next request without needing logout!
    assert c.post("/api/panels/TR1-P1/monthly-inspections", headers=tech_h, json={"record": {"month_label": "2026-12"}}).status_code == 403
    assert c.post("/api/panels/TR1-P1/card-record", headers=tech_h, json={"record_type": "fault", "item": {"title": "F2"}}).status_code == 403

    # 6. Demote role to 'visitor' -> strips permissions automatically; then promote back to 'technician'
    dem = c.patch(f"/api/admin/users/{tech_id}", headers=adm_h, json={
        "action": "update_access",
        "display_name": "Now Visitor",
        "role": "visitor",
        "permissions": ["add_panel"],
        "scopes": [{"scope_type": "all_factory", "scope_value": "*"}],
        "admin_pin": "1234",
    })
    assert dem.status_code == 200
    me_vis = c.get("/api/auth/me", headers=tech_h).get_json()
    assert me_vis["role"] == "visitor"
    assert me_vis["permissions"] == []

    prom = c.patch(f"/api/admin/users/{tech_id}", headers=adm_h, json={
        "action": "update_access",
        "display_name": "Promoted Tech",
        "role": "technician",
        "permissions": ["perform_maintenance"],
        "scopes": [{"scope_type": "all_factory", "scope_value": "*"}],
        "admin_pin": "1234",
    })
    assert prom.status_code == 200
    me_prom = c.get("/api/auth/me", headers=tech_h).get_json()
    assert me_prom["role"] == "technician"
    assert me_prom["permissions"] == ["perform_maintenance"]

    # 7. Suspend account -> active session immediately returns 401!
    assert c.patch(f"/api/admin/users/{tech_id}", headers=adm_h, json={"action": "suspend", "admin_pin": "1234"}).status_code == 200
    assert c.get("/api/auth/me", headers=tech_h).status_code == 401
