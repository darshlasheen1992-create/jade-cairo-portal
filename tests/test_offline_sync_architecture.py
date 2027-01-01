"""Automated verification of Offline-First PWA shell, IndexedDB queue, and Server Idempotency."""
from pathlib import Path
from app import create_app
from app.database import Base
from app.models.accounts import User
from app.security.passwords import hash_password


def test_offline_assets_and_idempotent_mutation_replay(tmp_path: Path):
    db_file = tmp_path / "offline_arch.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"})
    engine = app.extensions["jade_cairo_engine"]
    session_factory = app.extensions["jade_cairo_session_factory"]
    Base.metadata.create_all(engine)

    with session_factory() as s:
        s.add(User(
            id="adm-off-1",
            username="admin",
            display_name="System Admin",
            role="admin",
            status="active",
            password_hash=hash_password("AdminPass123!"),
        ))
        s.commit()

    c = app.test_client()

    # 1. Verify HTML loads jade_offline_queue.js before jade_app.js
    html = c.get("/").get_data(as_text=True)
    pos_q = html.find("jade_offline_queue.js")
    pos_app = html.find("jade_app.js")
    assert pos_q != -1 and pos_q < pos_app

    # 2. Verify Service Worker caches jade_offline_queue.js and existing v108 suite
    sw_res = c.get("/sw.js")
    if sw_res.status_code != 200:
        sw_res = c.get("/static/sw.js")
    sw_text = sw_res.get_data(as_text=True)
    assert "jade_offline_queue.js" in sw_text
    assert "jade_factory_suite_v108.js" in sw_text
    assert "jade_factory_suite_v111.js" not in sw_text

    # 3. Verify offline queue JS implements IndexedDB + multipart photo compression + X-Client-Mutation-Id
    q_js = c.get("/static/js/jade_offline_queue.js").get_data(as_text=True)
    assert "indexedDB.open" in q_js
    assert "compressImageToBlob" in q_js
    assert "X-Client-Mutation-Id" in q_js

    # 4. Verify server idempotency prevents duplicate creation when an offline queued request is replayed
    tok = c.post("/api/auth/login", json={"username": "admin", "password": "AdminPass123!"}).get_json()["session_token"]
    headers = {
        "Authorization": f"Bearer {tok}",
        "X-Admin-Pin": "1234",
        "X-Client-Mutation-Id": "jm_test_replay_001",
    }
    panel_payload = {
        "panel_code": "OFF-TR1-01",
        "name": "Offline Synced Panel",
        "panel_type": "distribution",
        "transformer_number": 1,
        "department": "Spinning",
        "floor": "F1",
        "hall": "H1",
        "voltage_rating": "380V",
        "main_breaker_rating": "100A",
    }

    r1 = c.post("/api/panels", headers=headers, json=panel_payload)
    assert r1.status_code in (200, 201)

    # Simulate network drop & second replay of the exact same queued mutation
    r2 = c.post("/api/panels", headers=headers, json=panel_payload)
    assert r2.status_code in (200, 201)
    assert r2.headers.get("X-Jade-Idempotent-Replay") == "1"


def test_no_legacy_boot_cache_wiper_and_assets_match():
    rbac_js = Path("static/js/jade_rbac_ui.js").read_text(encoding="utf-8")
    assert "jade-pwa-shell-v66" not in rbac_js
    sw_js = Path("static/sw.js").read_text(encoding="utf-8")
    assert ("jade-pwa-shell-__CACHE_TAG__" in sw_js or "jade-pwa-shell-v" in sw_js)
    assert "jade_rbac_ui.js" in sw_js
