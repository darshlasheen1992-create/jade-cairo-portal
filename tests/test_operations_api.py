from app import create_app
from app.database import Base
from app.models.accounts import User
from app.security.passwords import hash_password


def test_panel_registration_and_inspection_flow(tmp_path):
    db_file = tmp_path / "ops_test.db"
    app = create_app(
        "testing",
        test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"},
    )
    engine = app.extensions["jade_cairo_engine"]
    session_factory = app.extensions["jade_cairo_session_factory"]
    Base.metadata.create_all(engine)

    with session_factory() as s:
        admin = User(
            id="admin-ops",
            username="admin_ops",
            display_name="Admin Ops",
            role="admin",
            status="active",
            password_hash=hash_password("StrongPass123!"),
        )
        s.add(admin)
        s.commit()

    client = app.test_client()
    login_resp = client.post(
        "/api/auth/login",
        json={"username": "admin_ops", "password": "StrongPass123!"},
    )
    token = login_resp.get_json()["session_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Reject breaker ON/OFF control requests
    bad_ctrl = client.post(
        "/api/panels",
        json={
            "panel_code": "MDB-01",
            "name": "Main Panel 1",
            "panel_type": "main",
            "transformer_number": 1,
            "department": "Spinning",
            "floor": "Ground",
            "hall": "Hall A",
            "voltage_rating": "400V",
            "main_breaker_rating": "1600A",
            "breaker_control": True,
        },
        headers=headers,
    )
    assert bad_ctrl.status_code == 400

    # Create panel
    create_resp = client.post(
        "/api/panels",
        json={
            "panel_code": "MDB-01",
            "name": "Main Panel 1",
            "panel_type": "main",
            "transformer_number": 1,
            "department": "Spinning",
            "floor": "Ground",
            "hall": "Hall A",
            "voltage_rating": "400V",
            "main_breaker_rating": "1600A",
        },
        headers=headers,
    )
    assert create_resp.status_code == 201
    assert create_resp.get_json()["qr_code_value"] == "JADE-QR:MDB-01"

    # Submit inspection with high breaker temperature
    insp_resp = client.post(
        "/api/inspections",
        json={
            "panel_code": "MDB-01",
            "breaker_temp_c": 75.0,
            "voltage_220v": 221.0,
        },
        headers=headers,
    )
    assert insp_resp.status_code == 201
    assert insp_resp.get_json()["temp_status"] == "critical"
    assert insp_resp.get_json()["critical_alert"] is True

    engine.dispose()
