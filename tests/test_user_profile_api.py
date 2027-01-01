from __future__ import annotations

import base64
import io
from PIL import Image
from app import create_app
from app.models.accounts import User
from app.security.passwords import hash_password


def _make_sample_photo_data_uri(width: int = 900, height: int = 1200) -> str:
    im = Image.new("RGB", (width, height), (28, 95, 178))
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=90)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def test_user_profile_photo_name_and_optional_email_flow(tmp_path):
    uploads_dir = tmp_path / "uploads_v37"
    uploads_dir.mkdir(parents=True, exist_ok=True)

    import app as app_pkg
    cfgs = getattr(app_pkg, "_CONFIGS", {})
    cfg_name = "testing" if "testing" in cfgs else next(iter(cfgs), "development")
    flask_app = create_app(cfg_name)
    flask_app.config["UPLOAD_FOLDER"] = str(uploads_dir)

    with flask_app.app_context():
        from app import get_db_session
        db = get_db_session()
        if hasattr(db, "get_bind") and hasattr(User, "metadata"):
            bind = db.get_bind()
            assert "jade_cairo_panels.db" not in str(getattr(bind, "url", ""))
            User.metadata.create_all(bind=bind)
        if hasattr(db, "scalar"):
            from sqlalchemy import select
            existing = db.scalar(select(User).where(User.username == "tech_darsh11_v37"))
        else:
            existing = db.query(User).filter_by(username="tech_darsh11_v37").first()
        if existing is None:
            u = User(
                username="tech_darsh11_v37",
                display_name="Darsh11",
                role="technician",
                status="active",
                password_hash=hash_password("JadePass#2026!"),
                must_change_password=False,
            )
            db.add(u)
            db.commit()

    client = flask_app.test_client()
    login_res = client.post("/api/auth/login", json={"username": "tech_darsh11_v37", "password": "JadePass#2026!"})
    assert login_res.status_code == 200
    tok = login_res.get_json()["session_token"]
    headers = {"Authorization": f"Bearer {tok}"}

    # 1. Exact frontend payload sent by jade_rbac_ui.js (full_name + empty recovery_email + avatar_data_url)
    save_res = client.post(
        "/api/auth/profile",
        headers=headers,
        json={
            "full_name": "Darsh11",
            "recovery_email": "",
            "avatar_data_url": _make_sample_photo_data_uri(),
        },
    )
    assert save_res.status_code == 200, save_res.get_data(as_text=True)
    saved = save_res.get_json()
    assert saved["ok"] is True
    assert saved["display_name"] == "Darsh11"
    assert saved["full_name"] == "Darsh11"
    assert saved["avatar_url"].startswith("/api/auth/avatar/")
    assert saved["avatar_data_url"].startswith("data:image/webp;base64,")
    assert saved["has_avatar"] is True

    # 2. Fetch GET /api/auth/profile
    get_prof = client.get("/api/auth/profile", headers=headers)
    assert get_prof.status_code == 200
    gp = get_prof.get_json()
    assert gp["full_name"] == "Darsh11"
    assert gp["avatar_data_url"].startswith("data:image/webp;base64,")

    # 3. Fetch avatar endpoint directly (192x192 WebP)
    av_res = client.get(saved["avatar_url"])
    assert av_res.status_code == 200
    assert av_res.mimetype == "image/webp"
    with Image.open(io.BytesIO(av_res.data)) as av_im:
        assert av_im.size == (192, 192)

    # 4. Verify GET /api/auth/me returns persisted avatar_data_url & real display_name (not username!)
    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    me_data = me_res.get_json()
    assert me_data["display_name"] == "Darsh11"
    assert me_data["full_name"] == "Darsh11"
    assert me_data["avatar_data_url"].startswith("data:image/webp;base64,")

    # 5. Update full_name & recovery_email without re-sending photo -> keeps existing photo intact
    upd_res = client.post(
        "/api/auth/profile",
        headers=headers,
        json={
            "full_name": "Darsh 11",
            "recovery_email": "darsh11@jadetextile.com",
        },
    )
    assert upd_res.status_code == 200
    upd_data = upd_res.get_json()
    assert upd_data["display_name"] == "Darsh 11"
    assert upd_data["full_name"] == "Darsh 11"
    assert upd_data["recovery_email"] == "darsh11@jadetextile.com"
    assert upd_data["has_avatar"] is True

    # 6. Verify GET /api/auth/me reflects the updated display_name & recovery_email
    me_res2 = client.get("/api/auth/me", headers=headers)
    assert me_res2.status_code == 200
    me2 = me_res2.get_json()
    assert me2["display_name"] == "Darsh 11"
    assert me2["recovery_email"] == "darsh11@jadetextile.com"
    assert me2["has_avatar"] is True
