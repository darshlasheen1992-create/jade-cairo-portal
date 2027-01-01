import io
from pathlib import Path
from PIL import Image, ImageDraw
from app import create_app
from app.database import Base
from app.models.accounts import User
from app.security.passwords import hash_password


def test_large_camera_upload_auto_compressed_with_fast_thumbnail(tmp_path: Path):
    db_file = tmp_path / "comp_test.db"
    up_dir = tmp_path / "uploads"
    app = create_app(
        "testing",
        test_config={
            "DATABASE_URL": f"sqlite:///{db_file.as_posix()}",
            "UPLOAD_FOLDER": up_dir.as_posix(),
        },
    )
    engine = app.extensions["jade_cairo_engine"]
    sf = app.extensions["jade_cairo_session_factory"]
    Base.metadata.create_all(engine)

    with sf() as s:
        s.add(
            User(
                id="adm-comp-1",
                username="admin",
                display_name="Admin",
                role="admin",
                status="active",
                password_hash=hash_password("AdminPass123!"),
            )
        )
        s.commit()

    c = app.test_client()
    tok = c.post(
        "/api/auth/login",
        json={"username": "admin", "password": "AdminPass123!"},
    ).get_json()["session_token"]
    hdr = {"Authorization": f"Bearer {tok}"}

    # Simulate a large 3600x2700 mobile camera JPEG photo
    buf = io.BytesIO()
    im = Image.new("RGB", (3600, 2700), (30, 65, 120))
    draw = ImageDraw.Draw(im)
    for x in range(0, 3600, 60):
        draw.line([(x, 0), (3599 - x, 2700)], fill=(235, 195, 70), width=5)
    im.save(buf, format="JPEG", quality=95)
    raw_jpeg = buf.getvalue()
    assert len(raw_jpeg) > 1_500_000  # > 1.5 MB raw input

    res = c.post(
        "/api/media/upload",
        headers=hdr,
        data={
            "file": (io.BytesIO(raw_jpeg), "camera_raw.jpg", "image/jpeg"),
            "category": "inspection_photo",
            "entity_type": "inspection",
            "entity_id": "PNL-01",
        },
        content_type="multipart/form-data",
    )
    assert res.status_code == 201
    body = res.get_json()
    media_id = body["id"]
    assert body["compressed"] is True
    assert body["size_bytes"] < len(raw_jpeg) * 0.25  # Over 75% smaller

    # 1. Full resolution endpoint serves sharp WebP <= 1600px
    r_full = c.get(f"/api/media/{media_id}", headers=hdr)
    assert r_full.status_code == 200
    assert r_full.mimetype == "image/webp"
    with Image.open(io.BytesIO(r_full.data)) as full_im:
        assert max(full_im.size) == 1600

    # 2. Card thumbnail endpoint (?thumb=1) serves tiny fast WebP <= 360px
    r_thumb = c.get(f"/api/media/{media_id}?thumb=1", headers=hdr)
    assert r_thumb.status_code == 200
    assert r_thumb.mimetype == "image/webp"
    assert len(r_thumb.data) < len(r_full.data)
    with Image.open(io.BytesIO(r_thumb.data)) as th_im:
        assert max(th_im.size) == 360


def test_legacy_sqlite_access_scopes_constraint_auto_upgraded_on_startup(tmp_path: Path):
    import sqlite3
    from sqlalchemy import text

    legacy_db = tmp_path / "legacy_jade.db"
    con = sqlite3.connect(legacy_db)
    con.execute("CREATE TABLE users (id VARCHAR(36) PRIMARY KEY, username VARCHAR(64))")
    con.execute("INSERT INTO users (id, username) VALUES ('u-1', 'tech_legacy')")
    con.execute("""
        CREATE TABLE user_access_scopes (
            id VARCHAR(36) NOT NULL PRIMARY KEY,
            user_id VARCHAR(36) NOT NULL,
            scope_type VARCHAR(32) NOT NULL,
            scope_value VARCHAR(128) DEFAULT '*' NOT NULL,
            granted_by_user_id VARCHAR(36),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
            CONSTRAINT ck_user_access_scopes_type CHECK (
                scope_type IN ('all_factory', 'department', 'floor', 'hall', 'warehouse', 'panel_code')
            )
        )
    """)
    con.execute(
        "INSERT INTO user_access_scopes (id, user_id, scope_type, scope_value) VALUES ('s-1', 'u-1', 'department', 'Spinning')"
    )
    con.commit()
    con.close()

    # Starting the app must auto-upgrade the constraint while preserving existing rows
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{legacy_db.as_posix()}"})
    eng = app.extensions["jade_cairo_engine"]
    with eng.begin() as conn:
        conn.execute(
            text("INSERT INTO user_access_scopes (id, user_id, scope_type, scope_value) VALUES ('s-2', 'u-1', 'transformer', '3')")
        )
        rows = conn.execute(text("SELECT scope_type, scope_value FROM user_access_scopes ORDER BY id")).fetchall()
        assert rows == [("department", "Spinning"), ("transformer", "3")]
