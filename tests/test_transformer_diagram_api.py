from __future__ import annotations

from app import create_app
from app.models.accounts import User
from app.models.authorization import UserAccessScope
from app.models.panels import ElectricalPanel
from app.security.passwords import hash_password


def _make_panel(code: str, name: str, tr_num: int, ptype: str = "sub", dept: str = "قسم الغزل"):
    kw = dict(
        panel_code=code,
        name=name,
        panel_type=ptype,
        department=dept,
        floor="الدور الأول",
        hall="مبنى الإنتاج",
        transformer_number=tr_num,
    )
    for opt_k, opt_v in (
        ("panel_number", code),
        ("qr_code_value", f"JADE-PANEL:{code}"),
        ("voltage_rating", "380V"),
        ("main_breaker_rating", "150A"),
        ("rated_current_a", "150"),
    ):
        if hasattr(ElectricalPanel, opt_k):
            kw[opt_k] = opt_v
    return ElectricalPanel(**kw)


def test_interactive_transformer_diagram_add_box_and_rbac(tmp_path):
    uploads_dir = tmp_path / "uploads_v41"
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

        adm = User(
            username="adm_sld_v41",
            display_name="Admin SLD",
            role="admin",
            status="active",
            password_hash=hash_password("JadeAdmin#2026!"),
            must_change_password=False,
        )
        tech = User(
            username="tech_spinning_v41",
            display_name="Tech Spinning",
            role="technician",
            status="active",
            password_hash=hash_password("JadeTech#2026!"),
            must_change_password=False,
        )
        db.add_all([adm, tech])
        db.flush()

        db.add(
            UserAccessScope(
                user_id=tech.id,
                scope_type="panel_code",
                scope_value="PNL-TR1-SPIN",
                granted_by_user_id=adm.id,
            )
        )

        p1 = _make_panel("PNL-TR1-MDB", "اللوحة الرئيسية", 1, ptype="main", dept="قسم الغزل")
        p2 = _make_panel("PNL-TR1-SPIN", "لوحة الغزل", 1, ptype="sub", dept="قسم الغزل")
        p3 = _make_panel("PNL-TR1-DYE", "لوحة الصباغة السرية", 1, ptype="sub", dept="قسم الصباغة")
        db.add_all([p1, p2, p3])
        db.commit()

    client = flask_app.test_client()

    adm_tok = client.post("/api/auth/login", json={"username": "adm_sld_v41", "password": "JadeAdmin#2026!"}).get_json()["session_token"]
    tech_tok = client.post("/api/auth/login", json={"username": "tech_spinning_v41", "password": "JadeTech#2026!"}).get_json()["session_token"]

    adm_hdr = {"Authorization": f"Bearer {adm_tok}"}
    tech_hdr = {"Authorization": f"Bearer {tech_tok}"}

    # 1. Admin sees all 3 panels on TR-1 automatically (even when summary list omits transformer_number!)
    r_adm = client.get("/api/transformers/1/diagram", headers=adm_hdr)
    assert r_adm.status_code == 200
    d_adm = r_adm.get_json()
    assert d_adm["can_edit_diagram"] is True
    assert {n["panel_code"] for n in d_adm["nodes"]} == {"PNL-TR1-MDB", "PNL-TR1-SPIN", "PNL-TR1-DYE"}

    # 2. Admin adds a new Custom Distribution Box ("+ تزويد مربع") into the tree and attaches PNL-TR1-SPIN under it
    r_box = client.post(
        "/api/transformers/1/diagram/add-box",
        headers=adm_hdr,
        json={"mode": "custom_box", "title": "قاطع عمومي الغزل", "code_label": "Q0-SPIN", "rating_a": "630A", "parent_code": "TR"},
    )
    assert r_box.status_code == 200
    d_box = r_box.get_json()
    box_node = next(n for n in d_box["nodes"] if n["node_kind"] == "custom_box")
    box_id = box_node["panel_code"]

    r_save = client.post(
        "/api/transformers/1/diagram",
        headers=adm_hdr,
        json={
            "busbar_label": "1500 kVA - 380V / 220V",
            "nodes": [
                {"panel_code": box_id, "parent_code": "TR", "order": 0, "branch_label": "630A"},
                {"panel_code": "PNL-TR1-SPIN", "parent_code": box_id, "order": 1, "branch_label": "Q1 - 150A"},
                {"panel_code": "PNL-TR1-MDB", "parent_code": "TR", "order": 2, "branch_label": "400A"},
                {"panel_code": "PNL-TR1-DYE", "parent_code": "PNL-TR1-MDB", "order": 3, "branch_label": "200A"},
            ],
        },
    )
    assert r_save.status_code == 200

    # 3. Technician CANNOT add/edit boxes (403) and ONLY sees authorized PNL-TR1-SPIN + its upstream feeder box (PNL-TR1-MDB & PNL-TR1-DYE 100% hidden!)
    assert client.post("/api/transformers/1/diagram/add-box", headers=tech_hdr, json={"title": "X"}).status_code == 403
    r_tech = client.get("/api/transformers/1/diagram", headers=tech_hdr)
    assert r_tech.status_code == 200
    d_tech = r_tech.get_json()
    tech_codes = {n["panel_code"] for n in d_tech["nodes"]}
    assert "PNL-TR1-SPIN" in tech_codes
    assert box_id in tech_codes
    assert "PNL-TR1-DYE" not in tech_codes
    assert "PNL-TR1-MDB" not in tech_codes
