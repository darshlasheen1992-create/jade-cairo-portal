"""Automated tests for Panel Info, upstream/downstream lineage, TR isolation, and clean labels."""
from __future__ import annotations

from pathlib import Path
from app import create_app
from app.database import Base
from app.models import User
from app.security.passwords import hash_password


def test_panel_info_lineage_and_transformer_isolation(tmp_path: Path):
    db_file = tmp_path / "lineage_test.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"})
    engine = app.extensions["jade_cairo_engine"]
    sf = app.extensions["jade_cairo_session_factory"]
    Base.metadata.create_all(engine)
    with sf() as s:
        s.add(User(id="adm-lin", username="admin", display_name="Admin", role="admin", status="active", password_hash=hash_password("JadeAdmin#2026")))
        s.commit()

    client = app.test_client()
    tok = client.post("/api/auth/login", json={"username": "admin", "password": "JadeAdmin#2026"}).get_json()["session_token"]
    hdr = {"Authorization": f"Bearer {tok}"}

    assert client.post("/api/panels", json={
        "panel_number": "LV-202", "panel_code": "LV-PANEL-202", "name": "TR-6 Main",
        "panel_type": "main", "transformer_number": 6, "department": "New Factory",
        "floor": "G", "hall": "TR-6", "voltage_rating": "400V", "rated_current_a": "1443.8A",
        "main_breaker_rating": "3P / ACB / 1600A",
        "outgoing_breakers": [{"code": "-Q3", "rating": "3P / MCCB / 800A", "label": "Prod Sub", "target_panel_code": "TR6-PROD", "is_spare": False}],
    }, headers=hdr).status_code == 201

    assert client.post("/api/panels", json={
        "panel_number": "SM-1", "panel_code": "TR6-PROD", "name": "Prod Sub-Main 800A",
        "panel_type": "sub", "transformer_number": 6, "fed_from_panel_code": "LV-PANEL-202",
        "feeder_breaker_info": "-Q3 / 3P MCCB 800A", "department": "New Factory",
        "floor": "G", "hall": "H-Main", "voltage_rating": "400V", "main_breaker_rating": "3P / MCCB / 800A",
    }, headers=hdr).status_code == 201

    assert client.post("/api/panels", json={
        "panel_number": "DP-1", "panel_code": "TR6-HALL-1", "name": "Hall 1 Dist",
        "panel_type": "distribution", "transformer_number": 6, "fed_from_panel_code": "TR6-PROD",
        "feeder_breaker_info": "-Q6 / 3P MCCB 250A", "department": "New Factory",
        "floor": "G", "hall": "Hall-1", "voltage_rating": "400V", "main_breaker_rating": "3P / MCCB / 250A",
    }, headers=hdr).status_code == 201

    cross = client.post("/api/panels", json={
        "panel_code": "BAD-CROSS", "name": "Wrong", "panel_type": "sub",
        "transformer_number": 2, "fed_from_panel_code": "LV-PANEL-202",
        "department": "Cutting", "floor": "G", "hall": "H2", "voltage_rating": "400V", "main_breaker_rating": "400A",
    }, headers=hdr)
    assert cross.status_code == 400
    assert cross.get_json()["error"] == "cross_transformer_feed_forbidden"

    leaf = client.get("/api/panels/TR6-HALL-1", headers=hdr).get_json()
    assert [u["panel_code"] for u in leaf["lineage"]["upstream_chain"]] == ["LV-PANEL-202", "TR6-PROD"]

    tr6 = client.get("/api/transformers/6/network", headers=hdr).get_json()
    assert tr6["total_panels"] == 3
    engine.dispose()


def test_no_cv_word_in_ui_display():
    root = Path(__file__).resolve().parent.parent
    i18n = (root / "static/js/jade_i18n.js").read_text(encoding="utf-8")
    app_js = (root / "static/js/jade_app.js").read_text(encoding="utf-8")
    for banned in ("Panel C.V.", "Pano CV", "Open CV", "CV &rarr;"):
        assert banned not in i18n
        assert banned not in app_js



def test_four_card_panel_hub_layout_present(tmp_path: Path):
    db_file = tmp_path / "hub_ui.db"
    app = create_app("testing", test_config={"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"})
    html = app.test_client().get("/").get_data(as_text=True)
    assert any(t in html for t in ("JADE TEXTILE EGYPT PANELS", "JADE TEXTILE EGYPT. Electrical panels", "JADE TEXTILE CAIRO. ELECTRICAL PANELS."))
    assert "panel-hub-grid" in html
    assert "openPanelHubSection('specs')" in html
    assert "openPanelHubSection('feeding')" in html
    assert "openPanelHubSection('breakers')" in html
    assert "openPanelHubSection('maint')" in html
    app.extensions["jade_cairo_engine"].dispose()
