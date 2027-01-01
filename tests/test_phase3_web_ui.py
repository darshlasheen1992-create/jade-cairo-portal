"""Tests for Official Production Server Web UI (/) and static assets."""
from __future__ import annotations

import os
from pathlib import Path

from app import create_app


def test_official_web_ui_served_in_testing_and_production(tmp_path: Path, monkeypatch):
    db_file = tmp_path / "ui_test.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"})
    client = app.test_client()

    res = client.get("/")
    assert res.status_code == 200
    html = res.get_data(as_text=True)
    assert ("JADE TEXTILE EGYPT PANELS" in html or "JADE TEXTILE CAIRO. ELECTRICAL PANELS." in html)
    assert "tr-cards-grid" in html
    assert "modal-tr-image" in html

    css = client.get("/static/css/jade_ui.css")
    assert css.status_code == 200
    assert "#0A4D9C" in css.get_data(as_text=True)
    assert "#F37021" in css.get_data(as_text=True)

    i18n = client.get("/static/js/jade_i18n.js")
    assert i18n.status_code == 200
    js = client.get("/static/js/jade_app.js")
    assert js.status_code == 200
    assert "openTransformerRoomModal" in js.get_data(as_text=True)
    app.extensions["jade_cairo_engine"].dispose()

    monkeypatch.setenv("SECRET_KEY", "x" * 40)
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file.as_posix()}")
    prod_app = create_app("production")
    prod_res = prod_app.test_client().get("/")
    assert prod_res.status_code == 200
    prod_app.extensions["jade_cairo_engine"].dispose()



def test_atomic_account_creation_with_permissions_and_scopes(tmp_path: Path):
    from app.database import Base
    from app.models import User
    from app.security.passwords import hash_password

    db_file = tmp_path / "acc_ui.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"})
    engine = app.extensions["jade_cairo_engine"]
    sf = app.extensions["jade_cairo_session_factory"]
    Base.metadata.create_all(engine)
    with sf() as s:
        s.add(User(id="adm-1", username="admin", display_name="Admin", role="admin", status="active", password_hash=hash_password("JadeAdmin#2026")))
        s.commit()

    client = app.test_client()
    ui_res = client.get("/")
    assert "no-store" in ui_res.headers.get("Cache-Control", "")
    assert "home-admin-accounts-card" in ui_res.get_data(as_text=True)
    assert "modal-user-editor" in ui_res.get_data(as_text=True)

    tok = client.post("/api/auth/login", json={"username": "admin", "password": "JadeAdmin#2026"}).get_json()["session_token"]
    hdr = {"Authorization": f"Bearer {tok}"}
    client.post("/api/admin/pin/setup", json={"current_password": "JadeAdmin#2026", "new_pin": "1234"}, headers=hdr)

    c_res = client.post(
        "/api/admin/users",
        json={
            "username": "tech_hassan",
            "display_name": "Hassan Tech",
            "role": "technician",
            "permissions": ["inspect_panel", "report_fault"],
            "scopes": [{"scope_type": "department", "scope_value": "Weaving"}],
            "admin_pin": "1234",
        },
        headers=hdr,
    )
    assert c_res.status_code == 201
    body = c_res.get_json()
    assert body["permissions"] == ["inspect_panel", "report_fault"]
    assert body["scopes"] == [{"scope_type": "department", "scope_value": "Weaving"}]
    assert len(body["temporary_password"]) >= 8
    engine.dispose()



def test_eight_char_and_darsh_password_accepted(tmp_path: Path):
    from app.database import Base
    from app.models import User
    from app.security.passwords import hash_password

    db_file = tmp_path / "pw8_test.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"})
    engine = app.extensions["jade_cairo_engine"]
    sf = app.extensions["jade_cairo_session_factory"]
    Base.metadata.create_all(engine)
    with sf() as s:
        s.add(User(id="adm-8", username="admin", display_name="Admin", role="admin", status="active", password_hash=hash_password("JadeAdmin#2026")))
        s.commit()

    client = app.test_client()
    adm_tok = client.post("/api/auth/login", json={"username": "admin", "password": "JadeAdmin#2026"}).get_json()["session_token"]
    adm_hdr = {"Authorization": f"Bearer {adm_tok}"}
    client.post("/api/admin/pin/setup", json={"current_password": "JadeAdmin#2026", "new_pin": "1234"}, headers=adm_hdr)

    # 1. Create account with an 8-character temporary password
    u_res = client.post(
        "/api/admin/users",
        json={"username": "tech_darsh", "display_name": "Darsh", "role": "technician", "temp_password": "Temp1234", "admin_pin": "1234"},
        headers=adm_hdr,
    )
    assert u_res.status_code == 201

    # 2. Login and change password to D@rsh10211 (10 chars)
    t_tok = client.post("/api/auth/login", json={"username": "tech_darsh", "password": "Temp1234"}).get_json()["session_token"]
    ch1 = client.post(
        "/api/auth/password/change",
        json={"current_password": "Temp1234", "new_password": "D@rsh10211"},
        headers={"Authorization": f"Bearer {t_tok}"},
    )
    assert ch1.status_code == 200

    # 3. Login with D@rsh10211 and change to an exact 8-character password (Jade1234)
    t_tok2 = client.post("/api/auth/login", json={"username": "tech_darsh", "password": "D@rsh10211"}).get_json()["session_token"]
    ch2 = client.post(
        "/api/auth/password/change",
        json={"current_password": "D@rsh10211", "new_password": "Jade1234"},
        headers={"Authorization": f"Bearer {t_tok2}"},
    )
    assert ch2.status_code == 200

    # 4. Reject 7-character password
    t_tok3 = client.post("/api/auth/login", json={"username": "tech_darsh", "password": "Jade1234"}).get_json()["session_token"]
    ch_short = client.post(
        "/api/auth/password/change",
        json={"current_password": "Jade1234", "new_password": "Short12"},
        headers={"Authorization": f"Bearer {t_tok3}"},
    )
    assert ch_short.status_code == 400
    engine.dispose()
