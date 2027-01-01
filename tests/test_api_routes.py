from app import create_app
from app.database import Base
from app.models.accounts import User
from app.security.passwords import hash_password


def test_health_and_login_flow(tmp_path):
    db_file = tmp_path / "api_test.db"
    app = create_app(
        "testing",
        test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"},
    )
    engine = app.extensions["jade_cairo_engine"]
    session_factory = app.extensions["jade_cairo_session_factory"]
    Base.metadata.create_all(engine)

    with session_factory() as s:
        admin = User(
            id="admin-1",
            username="admin_jade",
            display_name="Primary Admin",
            role="admin",
            status="active",
            password_hash=hash_password("StrongPass123!"),
        )
        s.add(admin)
        s.commit()

    client = app.test_client()
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.get_json()["app"] in ("JADE TEXTILE EGYPT Panels", "JADE TEXTILE CAIRO. ELECTRICAL PANELS.")

    bad = client.post("/api/auth/login", json={"username": "admin_jade", "password": "wrong"})
    assert bad.status_code == 401

    ok = client.post("/api/auth/login", json={"username": "admin_jade", "password": "StrongPass123!"})
    assert ok.status_code == 200
    token = ok.get_json()["session_token"]
    assert token

    auth_check = client.post(
        "/api/authorize",
        json={"action": "manage_accounts"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert auth_check.status_code == 200
    assert auth_check.get_json()["allowed"] is True

    engine.dispose()
